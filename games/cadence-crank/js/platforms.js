(function (global) {
  const CC = (global.CC = global.CC || {});

  function createCadencePads(specs) {
    return specs.map((spec) => ({
      id: spec.id,
      label: spec.label,
      lane: spec.lane || "main",
      wave: spec.wave || 1,
      x: spec.x,
      y: spec.y,
      w: spec.w,
      h: spec.h,
      initialBpm: spec.initialBpm || 60,
      currentBpm: spec.initialBpm || 60,
      requiredHits: spec.requiredHits || 2,
      hits: 0,
      locked: false,
      active: spec.wave === 1,
      pulsePhase: 0,
      flash: 0,
      lastGrade: null,
    }));
  }

  function activateWave(pads, waveNumber) {
    let activated = 0;
    for (const pad of pads) {
      if (pad.wave === waveNumber && !pad.locked) {
        pad.active = true;
        activated += 1;
      }
    }
    return activated;
  }

  function isPlayerNearPad(player, pad, tolerance = 14) {
    const expanded = {
      x: pad.x - tolerance,
      y: pad.y - tolerance,
      w: pad.w + tolerance * 2,
      h: pad.h + tolerance * 2,
    };
    return CC.Collision.circleRectOverlap(player, expanded);
  }

  function findActivePadUnderPlayer(player, pads) {
    for (const pad of pads) {
      if (pad.active && !pad.locked && isPlayerNearPad(player, pad)) {
        return pad;
      }
    }
    return null;
  }

  function applyCrankToPad(pad, grade, targetBpm) {
    if (!pad || !pad.active || pad.locked) {
      return { hit: false, lockedNow: false };
    }

    pad.flash = 1.0;
    pad.lastGrade = grade;

    if (grade === "miss") {
      return { hit: false, lockedNow: false };
    }

    pad.hits = Math.min(pad.requiredHits, pad.hits + 1);
    const ratio = pad.hits / pad.requiredHits;
    pad.currentBpm = Math.round(pad.initialBpm + (targetBpm - pad.initialBpm) * ratio);

    if (pad.hits >= pad.requiredHits) {
      pad.locked = true;
      pad.active = false;
      pad.currentBpm = targetBpm;
      return { hit: true, lockedNow: true };
    }

    return { hit: true, lockedNow: false };
  }

  function updatePads(pads, dt, targetBpm) {
    for (const pad of pads) {
      const displayBpm = pad.locked ? targetBpm : pad.currentBpm;
      const freq = displayBpm / 60;
      pad.pulsePhase = (pad.pulsePhase + dt * freq * Math.PI * 2) % (Math.PI * 2);
      pad.flash = Math.max(0, pad.flash - dt * 3.2);
    }
  }

  function getWaveStats(pads, waveNumber) {
    const wavePads = pads.filter((p) => p.wave === waveNumber);
    const lockedCount = wavePads.filter((p) => p.locked).length;
    return {
      total: wavePads.length,
      locked: lockedCount,
      complete: wavePads.length > 0 && lockedCount === wavePads.length,
    };
  }

  function allPadsLocked(pads) {
    return pads.length > 0 && pads.every((p) => p.locked);
  }

  CC.Platforms = {
    createCadencePads,
    activateWave,
    isPlayerNearPad,
    findActivePadUnderPlayer,
    applyCrankToPad,
    updatePads,
    getWaveStats,
    allPadsLocked,
  };
})(globalThis);
