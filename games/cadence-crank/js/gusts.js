(function (global) {
  const CC = (global.CC = global.CC || {});

  function createGustLulls(specs, initiallyActive = false) {
    return specs.map((spec, idx) => {
      const t = spec.phase ?? (idx % 2 === 0 ? 0.15 : 0.85);
      const x = spec.from.x + (spec.to.x - spec.from.x) * t;
      const y = spec.from.y + (spec.to.y - spec.from.y) * t;
      return {
        id: spec.id || `gust-${idx}`,
        from: { ...spec.from },
        to: { ...spec.to },
        x,
        y,
        radius: spec.radius || 21,
        speed: spec.speed || 0.34,
        t,
        dir: spec.dir || 1,
        active: spec.alwaysActive ? true : initiallyActive,
        swirlPhase: idx * 1.3,
      };
    });
  }

  function setGustsActive(gusts, active) {
    for (const g of gusts) {
      g.active = active;
    }
  }

  function updateGusts(gusts, dt) {
    for (const g of gusts) {
      g.swirlPhase = (g.swirlPhase + dt * 3.8) % (Math.PI * 2);
      if (!g.active) continue;

      g.t += g.dir * g.speed * dt;
      if (g.t >= 1) {
        g.t = 1;
        g.dir = -1;
      } else if (g.t <= 0) {
        g.t = 0;
        g.dir = 1;
      }

      g.x = g.from.x + (g.to.x - g.from.x) * g.t;
      g.y = g.from.y + (g.to.y - g.from.y) * g.t;
    }
  }

  function checkGustCollisions(player, gusts) {
    for (const g of gusts) {
      if (!g.active) continue;
      if (CC.Collision.circlesOverlap(player, g)) {
        return g;
      }
    }
    return null;
  }

  CC.Gusts = {
    createGustLulls,
    setGustsActive,
    updateGusts,
    checkGustCollisions,
  };
})(globalThis);
