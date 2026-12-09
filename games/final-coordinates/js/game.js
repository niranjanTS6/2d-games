(function (root) {
  const FC = (root.FC = root.FC || {});

  class GameEngine {
    constructor(canvas, hud, sound) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.hud = hud;
      this.sound = sound;
      this.particles = new FC.Sprites.ParticleSystem();

      this.keys = new Set();
      this.state = FC.CONST.STATES.START;
      this.levelIndex = 0;
      this.stageIndex = 0;
      this.score = 0;
      this.hp = FC.CONST.PLAYER_MAX_HP;
      this.timeLeft = 75;
      this.elapsed = 0;
      this.shakeTimer = 0;
      this.lastTime = 0;
      this.rafId = null;

      this.player = {
        x: 100,
        y: 100,
        radius: FC.CONST.PLAYER_RADIUS,
        angle: 0,
        moving: false,
        invulnTimer: 0,
      };

      this.walls = [];
      this.drones = [];
      this.lasers = [];
      this.clues = [];
      this.target = { col: 0, row: 0, x: 0, y: 0, radius: FC.CONST.TARGET_RADIUS };
      this.guidance = "";
    }

    startLoop() {
      if (this.rafId !== null) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    bindKey(code, isDown) {
      if (isDown) {
        this.keys.add(code);
      } else {
        this.keys.delete(code);
      }
    }

    startNewGame(startLevelIndex = 0) {
      this.score = 0;
      this.loadLevel(startLevelIndex);
    }

    loadLevel(levelIdx) {
      this.levelIndex = levelIdx;
      this.stageIndex = 0;
      const level = FC.LEVELS[this.levelIndex];
      this.hp = FC.CONST.PLAYER_MAX_HP;
      this.timeLeft = level.timeLimit;
      this.loadStage(0);
      this.state = FC.CONST.STATES.PLAYING;
      this.hud.hideAllOverlays();
      this.syncHud();
    }

    loadStage(stageIdx) {
      this.stageIndex = stageIdx;
      const level = FC.LEVELS[this.levelIndex];
      const stage = level.stages[this.stageIndex];
      const spawn = FC.Collision.gridToCenter(stage.playerStart.col, stage.playerStart.row);

      this.player.x = spawn.x;
      this.player.y = spawn.y;
      this.player.angle = 0;
      this.player.moving = false;
      this.player.invulnTimer = 0.6;

      this.walls = FC.Hazards.buildWalls(stage.walls);
      this.drones = FC.Hazards.createDrones(stage.drones);
      this.lasers = FC.Hazards.createLaserSweeps(stage.lasers);

      const clueSet = FC.Clues.createClueSet(stage);
      this.clues = clueSet.clues;
      this.target = clueSet.target;
      this.guidance = stage.tutorialPrompt;
      this.particles.clear();
    }

    getMovementVector() {
      let dx = 0;
      let dy = 0;
      if (this.keys.has("ArrowUp") || this.keys.has("KeyW")) dy -= 1;
      if (this.keys.has("ArrowDown") || this.keys.has("KeyS")) dy += 1;
      if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) dx -= 1;
      if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) dx += 1;

      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }
      return { dx, dy };
    }

    update(dt) {
      this.elapsed += dt;
      this.particles.update(dt);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

      if (this.state !== FC.CONST.STATES.PLAYING) {
        return;
      }

      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.triggerLose("TIME EXPIRED", "The triangulation window closed before you reached Final Coordinates.");
        return;
      }

      if (this.player.invulnTimer > 0) {
        this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
      }

      const { dx, dy } = this.getMovementVector();
      this.player.moving = dx !== 0 || dy !== 0;
      if (this.player.moving) {
        this.player.x += dx * FC.CONST.PLAYER_SPEED * dt;
        this.player.y += dy * FC.CONST.PLAYER_SPEED * dt;
        this.player.angle = Math.atan2(dy, dx);
      }

      FC.Collision.resolveCircleWallCollisions(
        this.player,
        this.walls,
        FC.CONST.CANVAS_WIDTH,
        FC.CONST.CANVAS_HEIGHT
      );

      FC.Hazards.updateDrones(this.drones, dt);
      FC.Hazards.updateLaserSweeps(this.lasers, dt);

      this.handleCluePickups();
      this.handleHazardHits();
      this.handleTargetExtraction();
      this.syncHud();
    }

    handleCluePickups() {
      for (const clue of this.clues) {
        if (clue.collected) continue;
        if (FC.Collision.circlesOverlap(this.player, clue)) {
          clue.collected = true;
          this.score += FC.CONST.SCORE_CLUE;
          this.particles.burst(clue.x, clue.y, clue.color, 18, 175);

          const count = this.clues.filter((c) => c.collected).length;
          if (count === this.clues.length) {
            this.sound.playLockReady();
            this.guidance = `All clues combined! Move to Final Coordinates at C${this.target.col + 1} R${this.target.row + 1}.`;
          } else {
            this.sound.playClue(count - 1);
            const remaining = this.clues.length - count;
            const candidates = FC.Clues.getCandidateCells(this.clues).length;
            this.guidance = `${clue.shortTag} clue decoded (${candidates} candidate tile${candidates === 1 ? "" : "s"}). Collect ${remaining} more clue${remaining === 1 ? "" : "s"}.`;
          }
        }
      }
    }

    handleHazardHits() {
      if (this.player.invulnTimer > 0) return;

      const hitDrone = FC.Hazards.checkDroneCollision(this.player, this.drones);
      const hitLaser = FC.Hazards.checkLaserCollision(this.player, this.lasers);

      if (hitDrone || hitLaser) {
        this.hp -= 1;
        this.player.invulnTimer = FC.CONST.INVULN_DURATION;
        this.shakeTimer = 0.28;
        this.particles.burst(this.player.x, this.player.y, FC.CONST.COLORS.DRONE, 20, 200);
        this.sound.playHit();

        if (this.hp <= 0) {
          this.hp = 0;
          this.triggerLose(
            "INTEGRITY DEPLETED",
            "Competing arena hazards destroyed your navigation rover."
          );
        }
      }
    }

    handleTargetExtraction() {
      if (!FC.Clues.allCluesCollected(this.clues)) return;
      if (!FC.Collision.circlesOverlap(this.player, this.target)) return;

      this.score += FC.CONST.SCORE_STAGE_CLEAR;
      this.particles.burst(this.target.x, this.target.y, FC.CONST.COLORS.FINAL_TARGET, 26, 220);
      this.sound.playExtract();

      const level = FC.LEVELS[this.levelIndex];
      if (this.stageIndex + 1 < level.stages.length) {
        this.loadStage(this.stageIndex + 1);
      } else {
        this.completeCurrentLevel();
      }
    }

    completeCurrentLevel() {
      const timeBonus = Math.round(this.timeLeft * FC.CONST.SCORE_TIME_MULT);
      const hpBonus = this.hp * FC.CONST.SCORE_HP_BONUS;
      this.score += timeBonus + hpBonus;

      if (this.levelIndex + 1 < FC.LEVELS.length) {
        this.state = FC.CONST.STATES.LEVEL_COMPLETE;
        this.syncHud();
        this.hud.showOverlay("level", {
          summary: `Level 1 cleared with +${timeBonus} time bonus and +${hpBonus} shield bonus. Ready for Sector Omega!`,
        });
      } else {
        this.state = FC.CONST.STATES.WIN;
        this.sound.playWin();
        this.syncHud();
        this.hud.showOverlay("win", {
          score: this.score,
          bonus: timeBonus + hpBonus,
        });
      }
    }

    triggerLose(title, reason) {
      this.state = FC.CONST.STATES.LOSE;
      this.sound.playLose();
      this.syncHud();
      this.hud.showOverlay("lose", { title, reason });
    }

    syncHud() {
      const level = FC.LEVELS[this.levelIndex];
      this.hud.update({
        level,
        stageIndex: this.stageIndex,
        stageCount: level.stages.length,
        clues: this.clues,
        hp: this.hp,
        maxHp: FC.CONST.PLAYER_MAX_HP,
        score: this.score,
        timeLeft: this.timeLeft,
        target: this.target,
        guidance: this.guidance,
      });
    }

    render() {
      const ctx = this.ctx;
      ctx.save();

      if (this.shakeTimer > 0) {
        const mag = this.shakeTimer * 20;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      FC.Sprites.drawGrid(ctx);
      FC.Clues.drawClueOverlays(ctx, this.clues, this.elapsed);
      FC.Sprites.drawWalls(ctx, this.walls);
      FC.Hazards.drawLaserSweeps(ctx, this.lasers, this.elapsed);

      for (const clue of this.clues) {
        FC.Sprites.drawClueBeacon(ctx, clue, this.elapsed);
      }

      const unlocked = FC.Clues.allCluesCollected(this.clues);
      if (this.levelIndex === 0 && this.stageIndex === 0 && unlocked) {
        ctx.save();
        ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(this.player.x, this.player.y);
        ctx.lineTo(this.target.x, this.target.y);
        ctx.stroke();
        ctx.restore();
      }

      FC.Sprites.drawFinalPortal(ctx, this.target, unlocked, this.elapsed);
      FC.Hazards.drawDrones(ctx, this.drones, this.elapsed);
      FC.Sprites.drawPlayer(ctx, this.player, this.elapsed);
      this.particles.draw(ctx);
      this.drawArenaBadge(ctx, unlocked);

      ctx.restore();
    }

    drawArenaBadge(ctx, unlocked) {
      const stage = FC.LEVELS[this.levelIndex].stages[this.stageIndex];
      const candidates = FC.Clues.getCandidateCells(this.clues).length;
      const statusText = unlocked
        ? `TARGET LOCKED: C${this.target.col + 1} R${this.target.row + 1}`
        : candidates > 0
          ? `CANDIDATES: ${candidates}`
          : "AWAITING CLUES";

      ctx.save();
      ctx.fillStyle = "rgba(7, 13, 26, 0.78)";
      ctx.strokeStyle = unlocked ? "rgba(52, 211, 153, 0.6)" : "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1;
      const boxW = 248;
      const boxH = 26;
      const x = FC.CONST.CANVAS_WIDTH - boxW - 10;
      const y = FC.CONST.CANVAS_HEIGHT - boxH - 10;
      ctx.fillRect(x, y, boxW, boxH);
      ctx.strokeRect(x, y, boxW, boxH);

      ctx.fillStyle = unlocked ? "#34d399" : "#e2e8f0";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${stage.id} • ${statusText}`, x + boxW / 2, y + boxH / 2);
      ctx.restore();
    }
  }

  FC.GameEngine = GameEngine;
})(typeof window !== "undefined" ? window : globalThis);
