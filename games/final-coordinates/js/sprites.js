(function (root) {
  const FC = (root.FC = root.FC || {});

  class ParticleSystem {
    constructor() {
      this.particles = [];
    }

    burst(x, y, color, count = 14, speed = 150) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const mag = speed * (0.45 + Math.random() * 0.65);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: 0.4 + Math.random() * 0.35,
          maxLife: 0.75,
          size: 2.5 + Math.random() * 3,
          color,
        });
      }
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    clear() {
      this.particles.length = 0;
    }
  }

  function drawGrid(ctx) {
    const { CANVAS_WIDTH, CANVAS_HEIGHT, TILE_SIZE, GRID_COLS, GRID_ROWS, COLORS } = FC.CONST;

    ctx.fillStyle = COLORS.BG;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.strokeStyle = COLORS.GRID_LINE;
    ctx.lineWidth = 1;

    for (let c = 0; c <= GRID_COLS; c++) {
      const x = c * TILE_SIZE;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }

    for (let r = 0; r <= GRID_ROWS; r++) {
      const y = r * TILE_SIZE;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Subtle coordinate labels on border tiles
    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = "600 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    for (let c = 0; c < GRID_COLS; c++) {
      ctx.fillText(`C${c + 1}`, c * TILE_SIZE + 5, 4);
    }
    for (let r = 1; r < GRID_ROWS; r++) {
      ctx.fillText(`R${r + 1}`, 5, r * TILE_SIZE + 4);
    }
  }

  function drawWalls(ctx, walls) {
    const { WALL_FILL, WALL_BORDER } = FC.CONST.COLORS;
    for (const w of walls) {
      ctx.save();
      ctx.fillStyle = WALL_FILL;
      ctx.strokeStyle = WALL_BORDER;
      ctx.lineWidth = 2;
      ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
      ctx.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);

      // Diagonal hazard trim inside barrier
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w.x + 8, w.y + 8);
      ctx.lineTo(w.x + w.w - 8, w.y + w.h - 8);
      ctx.moveTo(w.x + w.w - 8, w.y + 8);
      ctx.lineTo(w.x + 8, w.y + w.h - 8);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlayer(ctx, player, time) {
    if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Outer glow
    ctx.shadowColor = FC.CONST.COLORS.PLAYER;
    ctx.shadowBlur = 14;

    // Thruster flame when moving
    if (player.moving) {
      const flicker = 4 + Math.sin(time * 35) * 3;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(-14, -5);
      ctx.lineTo(-22 - flicker, 0);
      ctx.lineTo(-14, 5);
      ctx.closePath();
      ctx.fill();
    }

    // Rover chassis
    ctx.fillStyle = FC.CONST.COLORS.PLAYER;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();

    // Inner core
    ctx.fillStyle = FC.CONST.COLORS.PLAYER_CORE;
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawClueBeacon(ctx, clue, time) {
    if (clue.collected) return;

    const bob = Math.sin(time * 4 + clue.col) * 3;
    const pulse = 1 + Math.sin(time * 5) * 0.1;

    ctx.save();
    ctx.translate(clue.x, clue.y + bob);

    // Beacon aura ring
    ctx.strokeStyle = clue.color;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, clue.radius * 1.25 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating crystal diamond
    ctx.globalAlpha = 1;
    ctx.rotate(time * 1.8);
    ctx.shadowColor = clue.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = clue.color;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();

    ctx.rotate(-time * 1.8);
    ctx.fillStyle = "#040914";
    ctx.font = "800 9px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clue.shortTag, 0, 0.5);

    ctx.restore();
  }

  function drawFinalPortal(ctx, target, unlocked, time) {
    ctx.save();
    ctx.translate(target.x, target.y);

    if (!unlocked) {
      // Subtle locked outline only when locked? Wait: do NOT spoil the exact final location before clues are combined!
      // Instead, only draw the portal once all clues are collected (or draw faint scan radar only after unlocking).
      ctx.restore();
      return;
    }

    const pulse = 1 + Math.sin(time * 6) * 0.12;
    ctx.shadowColor = FC.CONST.COLORS.FINAL_TARGET;
    ctx.shadowBlur = 18;

    // Outer rotating ring
    ctx.strokeStyle = FC.CONST.COLORS.FINAL_TARGET;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, target.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair lines
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(-12, 0);
    ctx.moveTo(12, 0);
    ctx.lineTo(30, 0);
    ctx.moveTo(0, -30);
    ctx.lineTo(0, -12);
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 30);
    ctx.stroke();

    // Inner beacon
    ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
    ctx.beginPath();
    ctx.arc(0, 0, target.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ecfdf5";
    ctx.font = "800 10px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("LOCK", 0, 0.5);

    ctx.restore();
  }

  FC.Sprites = {
    ParticleSystem,
    drawGrid,
    drawWalls,
    drawPlayer,
    drawClueBeacon,
    drawFinalPortal,
  };
})(typeof window !== "undefined" ? window : globalThis);
