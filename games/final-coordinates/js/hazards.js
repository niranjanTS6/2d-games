(function (root) {
  const FC = (root.FC = root.FC || {});

  function buildWalls(wallCoords = []) {
    const T = FC.CONST.TILE_SIZE;
    return wallCoords.map(({ col, row }) => ({
      col,
      row,
      x: col * T,
      y: row * T,
      w: T,
      h: T,
    }));
  }

  function createDrones(droneConfigs = []) {
    const { gridToCenter } = FC.Collision;
    return droneConfigs.map((cfg) => {
      const start = gridToCenter(cfg.from.col, cfg.from.row);
      const end = gridToCenter(cfg.to.col, cfg.to.row);
      const phase = cfg.phase || 0;
      return {
        start,
        end,
        x: start.x + (end.x - start.x) * phase,
        y: start.y + (end.y - start.y) * phase,
        t: phase,
        dir: 1,
        speed: cfg.speed || 0.55,
        radius: FC.CONST.DRONE_RADIUS,
      };
    });
  }

  function updateDrones(drones, dt) {
    for (const d of drones) {
      d.t += d.dir * d.speed * dt;
      if (d.t >= 1) {
        d.t = 1;
        d.dir = -1;
      } else if (d.t <= 0) {
        d.t = 0;
        d.dir = 1;
      }
      d.x = d.start.x + (d.end.x - d.start.x) * d.t;
      d.y = d.start.y + (d.end.y - d.start.y) * d.t;
    }
  }

  function drawDrones(ctx, drones, time) {
    for (const d of drones) {
      ctx.save();
      // Subtle patrol track
      ctx.strokeStyle = "rgba(251, 113, 133, 0.16)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(d.start.x, d.start.y);
      ctx.lineTo(d.end.x, d.end.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Drone body
      ctx.translate(d.x, d.y);
      ctx.rotate(time * 3.5);
      ctx.shadowColor = FC.CONST.COLORS.DRONE;
      ctx.shadowBlur = 12;
      ctx.fillStyle = FC.CONST.COLORS.DRONE;

      ctx.beginPath();
      const spikes = 6;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? d.radius : d.radius * 0.55;
        const a = (Math.PI * i) / spikes;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#4c0519";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function checkDroneCollision(player, drones) {
    for (const d of drones) {
      if (FC.Collision.circlesOverlap(player, d)) {
        return true;
      }
    }
    return false;
  }

  function createLaserSweeps(laserConfigs = []) {
    return laserConfigs.map((cfg) => ({
      axis: cfg.axis, // "row" or "col"
      index: cfg.index,
      period: cfg.period || 4.8,
      warnDuration: cfg.warnDuration || 1.15,
      activeDuration: cfg.activeDuration || 0.95,
      timer: cfg.phase || 0,
      state: "idle", // "idle" | "warn" | "active"
    }));
  }

  function getLaserRect(laser) {
    const T = FC.CONST.TILE_SIZE;
    const pad = 16;
    if (laser.axis === "row") {
      return {
        x: 0,
        y: laser.index * T + pad,
        w: FC.CONST.CANVAS_WIDTH,
        h: T - pad * 2,
      };
    }
    return {
      x: laser.index * T + pad,
      y: 0,
      w: T - pad * 2,
      h: FC.CONST.CANVAS_HEIGHT,
    };
  }

  function updateLaserSweeps(lasers, dt) {
    for (const laser of lasers) {
      laser.timer = (laser.timer + dt) % laser.period;
      const activeStart = laser.period - laser.activeDuration;
      const warnStart = activeStart - laser.warnDuration;

      if (laser.timer >= activeStart) {
        laser.state = "active";
      } else if (laser.timer >= warnStart) {
        laser.state = "warn";
      } else {
        laser.state = "idle";
      }
    }
  }

  function drawLaserSweeps(ctx, lasers, time) {
    const T = FC.CONST.TILE_SIZE;
    for (const laser of lasers) {
      const rect = getLaserRect(laser);
      ctx.save();

      if (laser.state === "idle") {
        ctx.strokeStyle = "rgba(251, 113, 133, 0.14)";
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        if (laser.axis === "row") {
          const cy = laser.index * T + T / 2;
          ctx.moveTo(0, cy);
          ctx.lineTo(FC.CONST.CANVAS_WIDTH, cy);
        } else {
          const cx = laser.index * T + T / 2;
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, FC.CONST.CANVAS_HEIGHT);
        }
        ctx.stroke();
      } else if (laser.state === "warn") {
        const blink = 0.25 + Math.abs(Math.sin(time * 14)) * 0.3;
        ctx.fillStyle = `rgba(251, 191, 36, ${blink})`;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      } else {
        ctx.shadowColor = "#fb7185";
        ctx.shadowBlur = 16;
        ctx.fillStyle = FC.CONST.COLORS.LASER_ACTIVE;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.fillStyle = "rgba(255, 241, 242, 0.85)";
        if (laser.axis === "row") {
          ctx.fillRect(rect.x, rect.y + rect.h * 0.35, rect.w, rect.h * 0.3);
        } else {
          ctx.fillRect(rect.x + rect.w * 0.35, rect.y, rect.w * 0.3, rect.h);
        }
      }

      ctx.restore();
    }
  }

  function checkLaserCollision(player, lasers) {
    for (const laser of lasers) {
      if (laser.state !== "active") continue;
      if (FC.Collision.circleRectOverlap(player, getLaserRect(laser))) {
        return true;
      }
    }
    return false;
  }

  FC.Hazards = {
    buildWalls,
    createDrones,
    updateDrones,
    drawDrones,
    checkDroneCollision,
    createLaserSweeps,
    getLaserRect,
    updateLaserSweeps,
    drawLaserSweeps,
    checkLaserCollision,
  };
})(typeof window !== "undefined" ? window : globalThis);
