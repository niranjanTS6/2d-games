(function (global) {
  const CC = (global.CC = global.CC || {});

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function circlesOverlap(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const rSum = (a.radius || 0) + (b.radius || 0);
    return dx * dx + dy * dy <= rSum * rSum;
  }

  function circleRectOverlap(circle, rect) {
    const qx = clamp(circle.x, rect.x, rect.x + rect.w);
    const qy = clamp(circle.y, rect.y, rect.y + rect.h);
    const dx = circle.x - qx;
    const dy = circle.y - qy;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  function pointInCircle(px, py, cx, cy, r) {
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy <= r * r;
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function resolvePlayerCollisions(player, solids, arena, gravityDir) {
    player.grounded = false;
    const r = player.radius;
    const gx = gravityDir.gx;
    const gy = gravityDir.gy;

    // Resolve against solid platform / sculpture blocks
    for (const block of solids) {
      const qx = clamp(player.x, block.x, block.x + block.w);
      const qy = clamp(player.y, block.y, block.y + block.h);
      let dx = player.x - qx;
      let dy = player.y - qy;
      const distSq = dx * dx + dy * dy;

      if (distSq >= r * r) continue;

      let nx = 0;
      let ny = 0;
      let overlap = 0;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
        overlap = r - dist;
      } else {
        // Center is inside block; push out along shallowest face
        const leftPen = player.x - block.x;
        const rightPen = block.x + block.w - player.x;
        const topPen = player.y - block.y;
        const bottomPen = block.y + block.h - player.y;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) {
          nx = -1;
          overlap = leftPen + r;
        } else if (minPen === rightPen) {
          nx = 1;
          overlap = rightPen + r;
        } else if (minPen === topPen) {
          ny = -1;
          overlap = topPen + r;
        } else {
          ny = 1;
          overlap = bottomPen + r;
        }
      }

      player.x += nx * overlap;
      player.y += ny * overlap;

      const vn = player.vx * nx + player.vy * ny;
      if (vn < 0) {
        player.vx -= vn * nx;
        player.vy -= vn * ny;
      }

      const alignWithFloor = nx * gx + ny * gy;
      if (alignWithFloor < -0.55) {
        player.grounded = true;
      }
    }

    // Clamp to Arena boundaries and detect floor grounding on outer walls
    if (player.x < arena.x + r) {
      player.x = arena.x + r;
      if (player.vx < 0) player.vx = 0;
      if (gx < -0.5) player.grounded = true;
    } else if (player.x > arena.x + arena.w - r) {
      player.x = arena.x + arena.w - r;
      if (player.vx > 0) player.vx = 0;
      if (gx > 0.5) player.grounded = true;
    }

    if (player.y < arena.y + r) {
      player.y = arena.y + r;
      if (player.vy < 0) player.vy = 0;
      if (gy < -0.5) player.grounded = true;
    } else if (player.y > arena.y + arena.h - r) {
      player.y = arena.y + arena.h - r;
      if (player.vy > 0) player.vy = 0;
      if (gy > 0.5) player.grounded = true;
    }
  }

  CC.Collision = {
    clamp,
    circlesOverlap,
    circleRectOverlap,
    pointInCircle,
    pointInRect,
    resolvePlayerCollisions,
  };
})(globalThis);
