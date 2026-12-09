(function (global) {
  const CC = (global.CC = global.CC || {});

  function drawGear(ctx, cx, cy, outerR, innerR, teeth, angle, strokeColor, fillColor) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    const step = (Math.PI * 2) / (teeth * 2);
    for (let i = 0; i < teeth * 2; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = i * step;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackground(ctx, level, time, gravityDir) {
    const { CANVAS_WIDTH, CANVAS_HEIGHT, ARENA, COLORS } = CC.CONST;
    ctx.fillStyle = COLORS.bgDeep;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle rotating clockwork gears behind the arena
    drawGear(
      ctx,
      ARENA.cx,
      ARENA.cy,
      190,
      174,
      18,
      time * 0.12,
      "rgba(245, 158, 11, 0.08)",
      "rgba(245, 158, 11, 0.02)"
    );
    drawGear(
      ctx,
      ARENA.cx - 140,
      ARENA.cy - 130,
      78,
      68,
      10,
      -time * 0.25,
      "rgba(56, 189, 248, 0.08)",
      null
    );
    drawGear(
      ctx,
      ARENA.cx + 145,
      ARENA.cy + 130,
      84,
      74,
      12,
      time * 0.22,
      "rgba(52, 211, 153, 0.08)",
      null
    );

    // Arena frame
    ctx.save();
    ctx.fillStyle = "rgba(10, 16, 30, 0.86)";
    ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

    // Subtle grid lines
    ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
    ctx.lineWidth = 1;
    for (let x = ARENA.x + 50; x < ARENA.x + ARENA.w; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA.y);
      ctx.lineTo(x, ARENA.y + ARENA.h);
      ctx.stroke();
    }
    for (let y = ARENA.y + 50; y < ARENA.y + ARENA.h; y += 50) {
      ctx.beginPath();
      ctx.moveTo(ARENA.x, y);
      ctx.lineTo(ARENA.x + ARENA.w, y);
      ctx.stroke();
    }

    // Split-lane track highlight in Level 2
    if (level.id === 2) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(ARENA.x + 28, ARENA.y + 28, ARENA.w - 56, ARENA.h - 56);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.16)";
      ctx.strokeRect(ARENA.x + 96, ARENA.y + 96, ARENA.w - 192, ARENA.h - 192);
      ctx.setLineDash([]);
    }

    // Wind drift streaks aligned to gravity
    ctx.strokeStyle = "rgba(56, 189, 248, 0.11)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i += 1) {
      const seed = (i * 73 + time * 85) % 440;
      const laneOffset = 45 + i * 56;
      let sx = ARENA.x + laneOffset;
      let sy = ARENA.y + seed;
      if (gravityDir.id === "LEFT") {
        sx = ARENA.x + ARENA.w - seed;
        sy = ARENA.y + laneOffset;
      } else if (gravityDir.id === "UP") {
        sx = ARENA.x + laneOffset;
        sy = ARENA.y + ARENA.h - seed;
      } else if (gravityDir.id === "RIGHT") {
        sx = ARENA.x + seed;
        sy = ARENA.y + laneOffset;
      }
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + gravityDir.gx * 24, sy + gravityDir.gy * 24);
      ctx.stroke();
    }

    // Outer arena border
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    ctx.restore();
  }

  function drawMetronomePanel(ctx, metronome, activePad) {
    const panel = CC.CONST.METRONOME_PANEL;
    const { COLORS } = CC.CONST;

    ctx.save();
    ctx.fillStyle = COLORS.panelBg;
    ctx.strokeStyle = COLORS.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 12);
    ctx.fill();
    ctx.stroke();

    const cx = panel.x + panel.w / 2;

    // Header
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("METRONOME", cx, panel.y + 24);

    // BPM Display
    const shiftGlow = metronome.tempoShiftFlash;
    ctx.fillStyle = shiftGlow > 0.1 ? COLORS.cyan : COLORS.amber;
    ctx.font = "800 26px 'Segoe UI', sans-serif";
    ctx.fillText(`${Math.round(metronome.targetBpm)}`, cx, panel.y + 56);
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText("TARGET BPM", cx, panel.y + 72);

    // Pendulum Arc Gauge
    const pivotX = cx;
    const pivotY = panel.y + 232;
    const armLen = 114;
    const maxAngle = 0.72;

    // Outer arc
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, armLen, -Math.PI / 2 - maxAngle, -Math.PI / 2 + maxAngle);
    ctx.stroke();

    // Good sweet-spot arc
    const goodAngle = Math.asin(Math.min(0.95, metronome.goodWindow)) * maxAngle;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, armLen, -Math.PI / 2 - goodAngle, -Math.PI / 2 + goodAngle);
    ctx.stroke();

    // Perfect sweet-spot arc
    const perfAngle = Math.asin(Math.min(0.95, metronome.perfectWindow)) * maxAngle;
    ctx.strokeStyle = COLORS.emerald;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, armLen, -Math.PI / 2 - perfAngle, -Math.PI / 2 + perfAngle);
    ctx.stroke();

    // Center beat notch
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY - armLen - 10);
    ctx.lineTo(pivotX, pivotY - armLen + 10);
    ctx.stroke();

    // Swinging Pendulum Arm
    const needleTheta = -Math.PI / 2 + metronome.pendulum * maxAngle;
    const tipX = pivotX + Math.cos(needleTheta) * armLen;
    const tipY = pivotY + Math.sin(needleTheta) * armLen;
    const inSweet = Math.abs(metronome.pendulum) <= metronome.goodWindow;

    ctx.strokeStyle = inSweet ? COLORS.emerald : COLORS.amber;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.fillStyle = inSweet ? COLORS.emerald : "#f8fafc";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 8 + metronome.beatFlash * 3, 0, Math.PI * 2);
    ctx.fill();

    // Pivot cap
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = COLORS.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Status prompt
    ctx.fillStyle = activePad ? COLORS.emerald : COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText(activePad ? `ON ${activePad.label}` : "MOVE TO A PAD", cx, panel.y + 266);

    // Momentum Crank Dial (clickable button)
    const crankX = panel.crankCx;
    const crankY = panel.crankCy;
    const crankR = panel.crankRadius;

    drawGear(
      ctx,
      crankX,
      crankY,
      crankR,
      crankR - 9,
      14,
      metronome.crankAngle,
      activePad ? COLORS.amber : "rgba(148, 163, 184, 0.45)",
      "rgba(245, 158, 11, 0.1)"
    );

    // Inner crank core
    ctx.fillStyle = inSweet && activePad ? "rgba(52, 211, 153, 0.25)" : "rgba(15, 23, 42, 0.9)";
    ctx.strokeStyle = inSweet && activePad ? COLORS.emerald : COLORS.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(crankX, crankY, crankR - 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crank handle knob
    const hx = crankX + Math.cos(metronome.crankAngle) * (crankR - 22);
    const hy = crankY + Math.sin(metronome.crankAngle) * (crankR - 22);
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.textMain;
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.fillText("CRANK", crankX, crankY + 4);

    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText("SPACE / CLICK", cx, crankY + crankR + 22);
    ctx.fillStyle = COLORS.cyan;
    ctx.fillText(`MOMENTUM ${metronome.momentum.toFixed(1)}x`, cx, crankY + crankR + 40);

    ctx.restore();
  }

  function drawRightTelemetryPanel(ctx, level, gravityDir, actionsSinceShift, gustPressure, gustsActive, pads) {
    const panel = CC.CONST.RIGHT_PANEL;
    const { COLORS, ACTIONS_PER_SHIFT } = CC.CONST;
    const cx = panel.x + panel.w / 2;

    ctx.save();
    ctx.fillStyle = COLORS.panelBg;
    ctx.strokeStyle = COLORS.panelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(panel.x, panel.y, panel.w, panel.h, 12);
    ctx.fill();
    ctx.stroke();

    // Gravity Compass
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GRAVITY", cx, panel.y + 24);

    const compY = panel.y + 70;
    ctx.strokeStyle = level.gravityRotates ? COLORS.cyan : "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, compY, 28, 0, Math.PI * 2);
    ctx.stroke();

    // Arrow inside compass pointing along gravityDir
    ctx.save();
    ctx.translate(cx, compY);
    ctx.rotate(gravityDir.angle);
    ctx.fillStyle = level.gravityRotates ? COLORS.cyan : COLORS.amber;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(-9, -4);
    ctx.lineTo(-3, -4);
    ctx.lineTo(-3, -15);
    ctx.lineTo(3, -15);
    ctx.lineTo(3, -4);
    ctx.lineTo(9, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = COLORS.textMain;
    ctx.font = "800 11px 'Segoe UI', sans-serif";
    ctx.fillText(gravityDir.label, cx, compY + 44);

    // 5-Action Shift Pips
    if (level.gravityRotates) {
      const pipStartX = cx - 32;
      for (let i = 0; i < ACTIONS_PER_SHIFT; i += 1) {
        const filled = i < actionsSinceShift;
        ctx.fillStyle = filled ? COLORS.amber : "rgba(148, 163, 184, 0.25)";
        ctx.beginPath();
        ctx.arc(pipStartX + i * 16, compY + 62, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = COLORS.textMuted;
      ctx.font = "600 9px 'Segoe UI', sans-serif";
      ctx.fillText("90\u00b0 CW EVERY 5TH", cx, compY + 79);
    } else {
      ctx.fillStyle = COLORS.textMuted;
      ctx.font = "600 9px 'Segoe UI', sans-serif";
      ctx.fillText("FIXED (TUTORIAL)", cx, compY + 64);
    }

    // Gust Lull Vertical Gauge
    const gaugeY = panel.y + 188;
    const gaugeH = 148;
    const gaugeW = 28;
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText("GUST LULL", cx, gaugeY - 10);

    ctx.fillStyle = "rgba(6, 9, 19, 0.85)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx - gaugeW / 2, gaugeY, gaugeW, gaugeH);
    ctx.strokeRect(cx - gaugeW / 2, gaugeY, gaugeW, gaugeH);

    const fillRatio = Math.max(0, Math.min(1, gustPressure / 100));
    const fillH = gaugeH * fillRatio;
    const gustColor =
      gustPressure >= 75 ? COLORS.rose : gustPressure >= 45 ? COLORS.amber : COLORS.emerald;
    ctx.fillStyle = gustColor;
    ctx.fillRect(cx - gaugeW / 2 + 2, gaugeY + gaugeH - fillH, gaugeW - 4, fillH);

    ctx.fillStyle = gustsActive ? COLORS.textMain : COLORS.textMuted;
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.fillText(`${Math.round(gustPressure)}%`, cx, gaugeY + gaugeH + 18);
    ctx.font = "600 9px 'Segoe UI', sans-serif";
    ctx.fillText(gustsActive ? "CYCLING" : "PAUSED", cx, gaugeY + gaugeH + 32);

    // Pad Sync List
    const listY = panel.y + 394;
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.fillText("PLATFORMS", cx, listY);

    pads.forEach((pad, idx) => {
      const py = listY + 18 + idx * 24;
      ctx.fillStyle = pad.locked
        ? COLORS.emerald
        : pad.active
        ? COLORS.amber
        : "rgba(148, 163, 184, 0.45)";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      const statusText = pad.locked ? "SYNCED" : pad.active ? `${pad.hits}/${pad.requiredHits}` : "WAIT";
      ctx.fillText(`${pad.label}: ${statusText}`, cx, py);
    });

    ctx.restore();
  }

  function drawSolids(ctx, solids, time) {
    ctx.save();
    for (const s of solids) {
      if (s.isCore) {
        const cx = s.x + s.w / 2;
        const cy = s.y + s.h / 2;
        ctx.fillStyle = "#162038";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
        ctx.lineWidth = 2;
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.strokeRect(s.x, s.y, s.w, s.h);
        drawGear(ctx, cx, cy, 22, 16, 8, time * 1.4, "rgba(245, 158, 11, 0.8)", "rgba(245, 158, 11, 0.16)");
      } else {
        ctx.fillStyle = "#18243e";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(s.x, s.y, s.w, s.h, 5);
        ctx.fill();
        ctx.stroke();

        // Kinetic brass trim dots
        ctx.fillStyle = "rgba(245, 158, 11, 0.45)";
        ctx.beginPath();
        ctx.arc(s.x + 8, s.y + s.h / 2, 2.5, 0, Math.PI * 2);
        ctx.arc(s.x + s.w - 8, s.y + s.h / 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawCadencePads(ctx, pads, targetBpm) {
    const { COLORS } = CC.CONST;
    ctx.save();

    for (const pad of pads) {
      const cx = pad.x + pad.w / 2;
      const cy = pad.y + pad.h / 2;
      const pulse = 0.5 + 0.5 * Math.sin(pad.pulsePhase);

      if (pad.locked) {
        ctx.fillStyle = "rgba(52, 211, 153, 0.25)";
        ctx.strokeStyle = COLORS.emerald;
        ctx.lineWidth = 2.5;
      } else if (pad.active) {
        const glow = 0.2 + pulse * 0.28 + pad.flash * 0.3;
        ctx.fillStyle = `rgba(245, 158, 11, ${glow.toFixed(2)})`;
        ctx.strokeStyle = pad.flash > 0.2 && pad.lastGrade === "miss" ? COLORS.rose : COLORS.amber;
        ctx.lineWidth = 2.5 + pulse * 1.2;
      } else {
        ctx.fillStyle = "rgba(148, 163, 184, 0.08)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
      }

      ctx.beginPath();
      ctx.roundRect(pad.x, pad.y, pad.w, pad.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Active cadence aura ring
      if (pad.active && !pad.locked) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.25 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(
          pad.x - 4 - pulse * 4,
          pad.y - 4 - pulse * 4,
          pad.w + 8 + pulse * 8,
          pad.h + 8 + pulse * 8,
          8
        );
        ctx.stroke();
      }

      // Label & BPM cadence badge
      ctx.fillStyle = pad.locked ? COLORS.emerald : pad.active ? "#fef3c7" : COLORS.textMuted;
      ctx.font = "800 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      const textY = pad.h > pad.w ? pad.y - 8 : pad.y - 7;
      const badge = pad.locked
        ? `${pad.label} \u2713`
        : pad.active
        ? `${pad.label} (${pad.currentBpm}\u2192${targetBpm})`
        : `${pad.label}`;
      ctx.fillText(badge, cx, Math.max(44, textY));
    }

    ctx.restore();
  }

  function drawGustLulls(ctx, gusts) {
    ctx.save();
    for (const g of gusts) {
      if (!g.active) {
        // Faint preview ring while dormant in tutorial Phase 1
        ctx.strokeStyle = "rgba(167, 139, 250, 0.16)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        continue;
      }

      const grad = ctx.createRadialGradient(g.x, g.y, 2, g.x, g.y, g.radius + 6);
      grad.addColorStop(0, "rgba(251, 113, 133, 0.72)");
      grad.addColorStop(0.55, "rgba(167, 139, 250, 0.48)");
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius + 6, 0, Math.PI * 2);
      ctx.fill();

      // Swirling vortex arcs
      ctx.strokeStyle = "#fda4af";
      ctx.lineWidth = 2;
      for (let arm = 0; arm < 3; arm += 1) {
        const a = g.swirlPhase + (arm * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.radius * 0.68, a, a + 1.25);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawPlayer(ctx, player, gravityDir, invulnTimer, actionsRemaining = null) {
    const { COLORS } = CC.CONST;
    if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(player.x, player.y);

    // Telegraph ring when 1 action remains before 90-degree gravity rotation
    if (actionsRemaining === 1) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Outer kinetic aura
    ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    // Runner body
    ctx.fillStyle = "#0ea5e9";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brass gyro core
    ctx.fillStyle = COLORS.amber;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Gravity-oriented foot indicator
    ctx.fillStyle = player.grounded ? COLORS.emerald : COLORS.amber;
    ctx.beginPath();
    ctx.arc(gravityDir.gx * 9, gravityDir.gy * 9, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    ctx.save();
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMouseWaypoint(ctx, mouseTarget, time) {
    if (!mouseTarget) return;
    ctx.save();
    const pulse = 6 + Math.sin(time * 8) * 2;
    ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mouseTarget.x, mouseTarget.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawGravityShiftFlash(ctx, flashAlpha) {
    if (flashAlpha <= 0.01) return;
    const { ARENA } = CC.CONST;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.85, flashAlpha).toFixed(2)})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(ARENA.x + 2, ARENA.y + 2, ARENA.w - 4, ARENA.h - 4);
    ctx.restore();
  }

  CC.Sprites = {
    drawBackground,
    drawMetronomePanel,
    drawRightTelemetryPanel,
    drawSolids,
    drawCadencePads,
    drawGustLulls,
    drawPlayer,
    drawParticles,
    drawMouseWaypoint,
    drawGravityShiftFlash,
  };
})(globalThis);
