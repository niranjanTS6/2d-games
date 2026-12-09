(function (root) {
  const FC = (root.FC = root.FC || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function gridToCenter(col, row) {
    const T = FC.CONST.TILE_SIZE;
    return {
      x: col * T + T / 2,
      y: row * T + T / 2,
    };
  }

  function pixelToGrid(x, y) {
    const T = FC.CONST.TILE_SIZE;
    return {
      col: clamp(Math.floor(x / T), 0, FC.CONST.GRID_COLS - 1),
      row: clamp(Math.floor(y / T), 0, FC.CONST.GRID_ROWS - 1),
    };
  }

  function circlesOverlap(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const r = a.radius + b.radius;
    return dx * dx + dy * dy <= r * r;
  }

  function circleRectOverlap(circle, rect) {
    const closestX = clamp(circle.x, rect.x, rect.x + rect.w);
    const closestY = clamp(circle.y, rect.y, rect.y + rect.h);
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    return dx * dx + dy * dy < circle.radius * circle.radius;
  }

  function resolveCircleWallCollisions(entity, walls, arenaW, arenaH) {
    entity.x = clamp(entity.x, entity.radius, arenaW - entity.radius);
    entity.y = clamp(entity.y, entity.radius, arenaH - entity.radius);

    for (const wall of walls) {
      const closestX = clamp(entity.x, wall.x, wall.x + wall.w);
      const closestY = clamp(entity.y, wall.y, wall.y + wall.h);
      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < entity.radius * entity.radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = entity.radius - dist;
          entity.x += (dx / dist) * overlap;
          entity.y += (dy / dist) * overlap;
        } else {
          // Fallback if center is exactly inside rect
          const leftPen = entity.x - wall.x;
          const rightPen = wall.x + wall.w - entity.x;
          const topPen = entity.y - wall.y;
          const botPen = wall.y + wall.h - entity.y;
          const minPen = Math.min(leftPen, rightPen, topPen, botPen);
          if (minPen === leftPen) entity.x = wall.x - entity.radius;
          else if (minPen === rightPen) entity.x = wall.x + wall.w + entity.radius;
          else if (minPen === topPen) entity.y = wall.y - entity.radius;
          else entity.y = wall.y + wall.h + entity.radius;
        }
      }
    }

    entity.x = clamp(entity.x, entity.radius, arenaW - entity.radius);
    entity.y = clamp(entity.y, entity.radius, arenaH - entity.radius);
  }

  FC.Collision = {
    clamp,
    gridToCenter,
    pixelToGrid,
    circlesOverlap,
    circleRectOverlap,
    resolveCircleWallCollisions,
  };
})(typeof window !== "undefined" ? window : globalThis);
