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

  FC.Hazards = {
    buildWalls,
    createDrones,
    updateDrones,
    drawDrones,
    checkDroneCollision,
  };
})(typeof window !== "undefined" ? window : globalThis);
