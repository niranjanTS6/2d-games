(function (global) {
  const CC = (global.CC = global.CC || {});

  class GameEngine {
    constructor(canvas, hud, sound) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.hud = hud;
      this.sound = sound;

      this.state = CC.CONST.STATES.START;
      this.levelIndex = 0;
      this.level = CC.LEVELS[0];
      this.metronome = new CC.Metronome();

      this.pads = [];
      this.gusts = [];
      this.solids = [];
      this.particles = [];
      this.popups = [];

      this.player = {
        x: 225,
        y: 505,
        vx: 0,
        vy: 0,
        radius: CC.CONST.PLAYER.radius,
        grounded: false,
      };

      this.keys = {};
      this.mouseTarget = null;
      this.mouseTargetTimer = 0;
      this.gravityIndex = 0;
      this.actionsSinceShift = 0;
      this.gravityShiftFlash = 0;
      this.currentWave = 1;
      this.gustsActive = false;
      this.gustPressure = 0;
      this.invulnTimer = 0;

      this.score = 0;
      this.perfectCount = 0;
      this.streak = 0;
      this.timeRemaining = 85;
      this.elapsed = 0;
      this.guidance = "";
    }

    getGravityDir() {
      return CC.CONST.GRAVITY_DIRS[this.gravityIndex];
    }

    startNewGame(startLevelIndex = 0) {
      this.score = 0;
      this.perfectCount = 0;
      this.streak = 0;
      this.loadLevel(startLevelIndex);
    }

    loadLevel(index) {
      this.levelIndex = index;
      this.level = CC.LEVELS[index];
      this.state = CC.CONST.STATES.PLAYING;
      this.currentWave = 1;
      this.gravityIndex = this.level.initialGravityIndex || 0;
      this.actionsSinceShift = 0;
      this.gravityShiftFlash = 0;
      this.gustPressure = 0;
      this.gustsActive = this.level.gustStartWave <= 1;
      this.invulnTimer = 0;
      this.timeRemaining = this.level.timeLimit;
      this.mouseTarget = null;
      this.particles = [];
      this.popups = [];
      this.streak = 0;

      this.solids = this.level.solids.map((s) => ({ ...s }));
      this.pads = CC.Platforms.createCadencePads(this.level.pads);
      this.gusts = CC.Gusts.createGustLulls(this.level.gusts, this.gustsActive);

      this.metronome.reset({
        initialBpm: this.level.initialBpm,
        perfectWindow: this.level.perfectWindow,
        goodWindow: this.level.goodWindow,
      });

      this.player = {
        x: this.level.playerStart.x,
        y: this.level.playerStart.y,
        vx: 0,
        vy: 0,
        radius: CC.CONST.PLAYER.radius,
        grounded: false,
      };

      this.guidance =
        this.level.id === 1
          ? "Tutorial: Stand on PAD A and press SPACE (or Click Dial) when the needle hits center."
          : "Level 2: Sync OUTER A & INNER B across split lanes! Gravity shifts 90\u00b0 CW every 5th action.";

      this.hud.hideAllOverlays();
      this.syncHud();
    }

    restartCurrentLevel() {
      this.loadLevel(this.levelIndex);
    }

    spawnParticles(x, y, color, count = 10) {
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 45 + Math.random() * 125;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 2.5,
          color,
          life: 0.4 + Math.random() * 0.25,
          maxLife: 0.65,
        });
      }
    }

    spawnPopup(x, y, text, color) {
      this.popups.push({
        x,
        y,
        text,
        color,
        life: 0.9,
        maxLife: 0.9,
      });
    }

    registerAction() {
      if (!this.level.gravityRotates) return false;
      this.actionsSinceShift += 1;
      if (this.actionsSinceShift >= CC.CONST.ACTIONS_PER_SHIFT) {
        this.actionsSinceShift = 0;
        this.gravityIndex = (this.gravityIndex + 1) % CC.CONST.GRAVITY_DIRS.length;
        this.gravityShiftFlash = 1.0;
        const nextDir = this.getGravityDir();
        this.sound.playGravityShift();
        this.spawnParticles(this.player.x, this.player.y, CC.CONST.COLORS.cyan, 14);
        this.spawnPopup(
          CC.CONST.ARENA.cx,
          CC.CONST.ARENA.y + 42,
          `GRAVITY \u2192 ${nextDir.label} (90\u00b0 CW)`,
          CC.CONST.COLORS.cyan
        );
        this.guidance = `Gravity shifted 90\u00b0 clockwise to ${nextDir.label}! Adapt your split-lane path.`;
        return true;
      }
      return false;
    }

    tryJump() {
      if (this.state !== CC.CONST.STATES.PLAYING) return false;
      if (!this.player.grounded) return false;

      const g = this.getGravityDir();
      const jumpSpeed = 540;
      if (g.gx !== 0) {
        this.player.vx = -g.gx * jumpSpeed;
      } else {
        this.player.vy = -g.gy * jumpSpeed;
      }
      this.player.grounded = false;
      this.sound.playJump();
      this.spawnParticles(this.player.x, this.player.y, "#94a3b8", 6);
      this.registerAction();
      this.syncHud();
      return true;
    }

    triggerCrank() {
      if (this.state !== CC.CONST.STATES.PLAYING) return null;

      const evalResult = this.metronome.evaluateCrank();
      const activePad = CC.Platforms.findActivePadUnderPlayer(this.player, this.pads);
      this.sound.playCrankResult(evalResult.grade);

      if (!activePad) {
        if (evalResult.grade === "miss") {
          this.gustPressure = Math.min(100, this.gustPressure + this.level.missPenalty * 0.5);
        }
        this.spawnPopup(this.player.x, this.player.y - 22, "STAND ON A PAD", CC.CONST.COLORS.amber);
        this.registerAction();
        this.checkLoseConditions();
        this.syncHud();
        return { grade: evalResult.grade, onPad: false };
      }

      const padResult = CC.Platforms.applyCrankToPad(
        activePad,
        evalResult.grade,
        this.metronome.targetBpm
      );

      if (padResult.hit) {
        this.streak += 1;
        if (evalResult.grade === "perfect") {
          this.perfectCount += 1;
        }
        const basePoints = evalResult.grade === "perfect" ? 150 : 95;
        this.score += Math.round(basePoints * this.metronome.momentum);

        const vent =
          evalResult.grade === "perfect" ? this.level.gustVentPerfect : this.level.gustVentGood;
        if (this.gustsActive) {
          this.gustPressure = Math.max(0, this.gustPressure - vent);
        }

        const popColor =
          evalResult.grade === "perfect" ? CC.CONST.COLORS.emerald : CC.CONST.COLORS.cyan;
        this.spawnParticles(this.player.x, this.player.y, popColor, 12);
        this.spawnPopup(
          this.player.x,
          this.player.y - 24,
          evalResult.grade === "perfect" ? "PERFECT!" : "GOOD!",
          popColor
        );

        if (padResult.lockedNow) {
          this.sound.playPlatformLock();
          this.score += 200;
          this.spawnPopup(
            activePad.x + activePad.w / 2,
            activePad.y - 14,
            `${activePad.label} SYNCED!`,
            CC.CONST.COLORS.emerald
          );
          this.handleProgressionAfterLock();
        }
      } else {
        this.streak = 0;
        if (this.gustsActive) {
          this.gustPressure = Math.min(100, this.gustPressure + this.level.missPenalty);
        }
        this.spawnParticles(this.player.x, this.player.y, CC.CONST.COLORS.rose, 8);
        this.spawnPopup(this.player.x, this.player.y - 24, "OFF-BEAT!", CC.CONST.COLORS.rose);
      }

      if (this.state === CC.CONST.STATES.PLAYING) {
        this.registerAction();
        this.checkLoseConditions();
      }
      this.syncHud();
      return { grade: evalResult.grade, onPad: true, padResult };
    }

    handleProgressionAfterLock() {
      if (CC.Platforms.allPadsLocked(this.pads)) {
        this.completeLevel();
        return;
      }

      const wave1 = CC.Platforms.getWaveStats(this.pads, 1);
      if (this.currentWave === 1 && wave1.complete) {
        this.currentWave = 2;
        CC.Platforms.activateWave(this.pads, 2);
        const nextBpm = this.level.waveTempos[2];
        this.metronome.setTargetTempo(nextBpm);
        this.sound.playTempoShift();
        this.spawnPopup(
          CC.CONST.ARENA.cx,
          CC.CONST.ARENA.y + 72,
          `TEMPO SHIFT \u2192 ${nextBpm} BPM!`,
          CC.CONST.COLORS.amber
        );

        if (!this.gustsActive && this.level.gustStartWave <= 2) {
          this.gustsActive = true;
          CC.Gusts.setGustsActive(this.gusts, true);
          this.guidance =
            "Tempo shifted & stalling gust lulls are now cycling! Jump over vortices and sync Pads B & C.";
        } else {
          this.guidance = `Wave 2 active at ${nextBpm} BPM! Sync the remaining split-lane targets.`;
        }
        return;
      }

      const activeWaveStats = CC.Platforms.getWaveStats(this.pads, this.currentWave);
      const midTempo =
        (this.level.midWaveTempos && this.level.midWaveTempos[this.currentWave]) ||
        (this.currentWave === 2 ? this.level.midWaveTempo : null);

      if (activeWaveStats.locked === 1 && midTempo) {
        if (this.metronome.setTargetTempo(midTempo)) {
          this.sound.playTempoShift();
          this.spawnPopup(
            CC.CONST.ARENA.cx,
            CC.CONST.ARENA.y + 72,
            `TEMPO SHIFT \u2192 ${midTempo} BPM!`,
            CC.CONST.COLORS.amber
          );
          this.guidance = `Tempo shifted to ${midTempo} BPM! Sync the remaining target in this wave.`;
        }
      }
    }

    completeLevel() {
      const timeBonus = Math.max(0, Math.round(this.timeRemaining * 15));
      this.score += timeBonus;

      if (this.levelIndex < CC.LEVELS.length - 1) {
        this.state = CC.CONST.STATES.LEVEL_COMPLETE;
        this.sound.playPlatformLock();
        this.hud.showOverlay("level", {
          summary:
            "Controlled tutorial room mastered! Level 2 activates dual targets across split lanes, tighter timing, and 90\u00b0 clockwise gravity shifts every 5th action.",
        });
      } else {
        this.state = CC.CONST.STATES.WIN;
        this.sound.playVictory();
        this.hud.showOverlay("win", {
          score: this.score,
          perfects: this.perfectCount,
          bonus: timeBonus,
        });
      }
    }

    triggerLose(title, reason) {
      if (this.state !== CC.CONST.STATES.PLAYING) return;
      this.state = CC.CONST.STATES.LOSE;
      this.sound.playDefeat();
      this.hud.showOverlay("lose", { title, reason });
      this.syncHud();
    }

    checkLoseConditions() {
      if (this.state !== CC.CONST.STATES.PLAYING) return;
      if (this.gustPressure >= 100) {
        this.gustPressure = 100;
        this.triggerLose(
          "GUST LULL OVERWHELM",
          "Stalling gust lulls overwhelmed the kinetic stage before all cadences were locked."
        );
      } else if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.triggerLose(
          "TEMPO WINDOW EXPIRED",
          "Time ran out before every platform cadence matched the shifting tempos."
        );
      }
    }

    handleArenaClick(canvasX, canvasY) {
      if (this.state !== CC.CONST.STATES.PLAYING) return;
      const mp = CC.CONST.METRONOME_PANEL;
      if (
        CC.Collision.pointInCircle(canvasX, canvasY, mp.crankCx, mp.crankCy, mp.crankRadius + 10) ||
        CC.Collision.pointInRect(canvasX, canvasY, mp)
      ) {
        this.triggerCrank();
        return;
      }

      const arena = CC.CONST.ARENA;
      if (CC.Collision.pointInRect(canvasX, canvasY, arena)) {
        this.mouseTarget = {
          x: CC.Collision.clamp(canvasX, arena.x + 18, arena.x + arena.w - 18),
          y: CC.Collision.clamp(canvasY, arena.y + 18, arena.y + arena.h - 18),
        };
        this.mouseTargetTimer = 2.2;
      }
    }

    updateMovement(dt) {
      const g = this.getGravityDir();
      const { moveSpeed, gravityAccel, maxFallSpeed } = CC.CONST.PLAYER;

      // Determine horizontal/vertical movement input along tangent axis
      const left = !!(this.keys["ArrowLeft"] || this.keys["KeyA"]);
      const right = !!(this.keys["ArrowRight"] || this.keys["KeyD"]);
      const up = !!(this.keys["ArrowUp"] || this.keys["KeyW"]);
      const down = !!(this.keys["ArrowDown"] || this.keys["KeyS"]);

      if (left || right || up || down) {
        this.mouseTarget = null;
      }

      let tangentInput = 0;
      let jumpPressed = !!(this.keys["ShiftLeft"] || this.keys["ShiftRight"] || this.keys["KeyJ"]);

      if (g.id === "DOWN") {
        tangentInput = (right ? 1 : 0) - (left ? 1 : 0);
        if (up) jumpPressed = true;
      } else if (g.id === "UP") {
        tangentInput = (right ? 1 : 0) - (left ? 1 : 0);
        if (down) jumpPressed = true;
      } else if (g.id === "LEFT") {
        tangentInput = (down ? 1 : 0) - (up ? 1 : 0);
        if (right) jumpPressed = true;
      } else if (g.id === "RIGHT") {
        tangentInput = (down ? 1 : 0) - (up ? 1 : 0);
        if (left) jumpPressed = true;
      }

      // Mouse click-to-move steering when no keyboard movement is pressed
      if (this.mouseTarget && tangentInput === 0) {
        this.mouseTargetTimer -= dt;
        const dx = this.mouseTarget.x - this.player.x;
        const dy = this.mouseTarget.y - this.player.y;
        const tangDelta = g.gy !== 0 ? dx : dy;
        const antiGravDelta = -(dx * g.gx + dy * g.gy);

        if (Math.abs(tangDelta) > 10) {
          tangentInput = tangDelta > 0 ? 1 : -1;
        }
        if (antiGravDelta > 38 && this.player.grounded) {
          jumpPressed = true;
        }
        if (Math.hypot(dx, dy) < 16 || this.mouseTargetTimer <= 0) {
          this.mouseTarget = null;
        }
      }

      // Apply tangent velocity & gravity acceleration
      if (g.gy !== 0) {
        this.player.vx = tangentInput * moveSpeed;
        this.player.vy = CC.Collision.clamp(
          this.player.vy + g.gy * gravityAccel * dt,
          -maxFallSpeed,
          maxFallSpeed
        );
      } else {
        this.player.vy = tangentInput * moveSpeed;
        this.player.vx = CC.Collision.clamp(
          this.player.vx + g.gx * gravityAccel * dt,
          -maxFallSpeed,
          maxFallSpeed
        );
      }

      if (jumpPressed && this.player.grounded) {
        this.tryJump();
      }

      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;

      CC.Collision.resolvePlayerCollisions(this.player, this.solids, CC.CONST.ARENA, g);
    }

    update(dt) {
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.elapsed += clampedDt;

      // Update particles & popups even during overlays for smooth polish
      this.particles = this.particles.filter((p) => {
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.life -= clampedDt;
        return p.life > 0;
      });
      this.popups = this.popups.filter((pop) => {
        pop.y -= 28 * clampedDt;
        pop.life -= clampedDt;
        return pop.life > 0;
      });

      if (this.state !== CC.CONST.STATES.PLAYING) return;

      this.timeRemaining = Math.max(0, this.timeRemaining - clampedDt);
      this.invulnTimer = Math.max(0, this.invulnTimer - clampedDt);
      this.gravityShiftFlash = Math.max(0, this.gravityShiftFlash - clampedDt * 2.2);

      const beatTriggered = this.metronome.update(clampedDt);
      if (beatTriggered) {
        this.sound.playMetronomeTick(this.metronome.beatCount % 4 === 0);
      }

      this.updateMovement(clampedDt);
      CC.Platforms.updatePads(this.pads, clampedDt, this.metronome.targetBpm);
      CC.Gusts.updateGusts(this.gusts, clampedDt);

      if (this.gustsActive) {
        this.gustPressure = Math.min(100, this.gustPressure + this.level.gustPassiveRate * clampedDt);
        if (this.invulnTimer <= 0) {
          const hitGust = CC.Gusts.checkGustCollisions(this.player, this.gusts);
          if (hitGust) {
            this.invulnTimer = CC.CONST.PLAYER.invulnDuration;
            this.gustPressure = Math.min(100, this.gustPressure + this.level.gustHitPenalty);
            this.streak = 0;
            this.sound.playGustHit();
            this.spawnParticles(this.player.x, this.player.y, CC.CONST.COLORS.rose, 14);
            this.spawnPopup(this.player.x, this.player.y - 24, "GUST STALL!", CC.CONST.COLORS.rose);
          }
        }
      }

      this.updateTutorialGuidance();
      this.checkLoseConditions();
      this.syncHud();
    }

    updateTutorialGuidance() {
      if (this.level.id !== 1 || this.currentWave !== 1) return;
      const padA = this.pads[0];
      if (!padA || padA.locked) return;
      const onPadA = CC.Platforms.isPlayerNearPad(this.player, padA);
      if (!onPadA) {
        this.guidance =
          "Tutorial: Move right onto PAD A to begin basic metronome alignment (gust lulls paused).";
      } else if (padA.hits === 0) {
        this.guidance =
          "On PAD A! Strike SPACE or Click CRANK as the pendulum needle enters the green center.";
      } else {
        this.guidance =
          "Aligned! Land 1 more on-beat crank on PAD A before shifting tempos & gust lulls start.";
      }
    }

    syncHud() {
      const lockedPads = this.pads.filter((p) => p.locked).length;
      const g = this.getGravityDir();
      this.hud.update({
        levelSubtitle: this.level.subtitle,
        targetBpm: this.metronome.targetBpm,
        lockedPads,
        totalPads: this.pads.length,
        gravityLabel: this.level.gravityRotates
          ? `${g.label} (${this.actionsSinceShift}/${CC.CONST.ACTIONS_PER_SHIFT})`
          : g.label,
        gustPressure: this.gustPressure,
        score: this.score,
        timeRemaining: this.timeRemaining,
        momentum: this.metronome.momentum,
        gravityRotates: this.level.gravityRotates,
        actionsSinceShift: this.actionsSinceShift,
        actionsPerShift: CC.CONST.ACTIONS_PER_SHIFT,
        streak: this.streak,
        guidance: this.guidance,
      });
    }

    render() {
      const ctx = this.ctx;
      const g = this.getGravityDir();
      const activePad = CC.Platforms.findActivePadUnderPlayer(this.player, this.pads);
      const actionsRemaining = this.level.gravityRotates
        ? CC.CONST.ACTIONS_PER_SHIFT - this.actionsSinceShift
        : null;

      CC.Sprites.drawBackground(ctx, this.level, this.elapsed, g);
      CC.Sprites.drawSolids(ctx, this.solids, this.elapsed);
      CC.Sprites.drawCadencePads(ctx, this.pads, this.metronome.targetBpm);
      CC.Sprites.drawGustLulls(ctx, this.gusts);
      CC.Sprites.drawMouseWaypoint(ctx, this.mouseTarget, this.elapsed);
      CC.Sprites.drawPlayer(ctx, this.player, g, this.invulnTimer, actionsRemaining);
      CC.Sprites.drawParticles(ctx, this.particles);
      CC.Sprites.drawGravityShiftFlash(ctx, this.gravityShiftFlash);

      CC.Sprites.drawMetronomePanel(ctx, this.metronome, activePad);
      CC.Sprites.drawRightTelemetryPanel(
        ctx,
        this.level,
        g,
        this.actionsSinceShift,
        this.gustPressure,
        this.gustsActive,
        this.pads
      );

      // Floating feedback popups
      ctx.save();
      ctx.textAlign = "center";
      ctx.font = "800 13px 'Segoe UI', sans-serif";
      for (const pop of this.popups) {
        ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.restore();
    }
  }

  CC.GameEngine = GameEngine;
})(globalThis);
