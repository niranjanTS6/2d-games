(function (global) {
  const CC = (global.CC = global.CC || {});

  class HudController {
    constructor(doc) {
      this.doc = doc;
      this.els = {
        levelName: doc.getElementById("hud-level-name"),
        tempo: doc.getElementById("hud-tempo"),
        targets: doc.getElementById("hud-targets"),
        gravity: doc.getElementById("hud-gravity"),
        gust: doc.getElementById("hud-gust"),
        score: doc.getElementById("hud-score"),
        timer: doc.getElementById("hud-timer"),
        momentum: doc.getElementById("tele-momentum"),
        actions: doc.getElementById("tele-actions"),
        streak: doc.getElementById("tele-streak"),
        guidance: doc.getElementById("hud-guidance"),
        muteBtn: doc.getElementById("btn-mute"),
        winScore: doc.getElementById("win-score"),
        winPerfects: doc.getElementById("win-perfects"),
        winBonus: doc.getElementById("win-bonus"),
        loseTitle: doc.getElementById("lose-title"),
        loseReason: doc.getElementById("lose-reason"),
        levelSummary: doc.getElementById("level-summary-text"),
        overlays: {
          start: doc.getElementById("overlay-start"),
          level: doc.getElementById("overlay-level"),
          win: doc.getElementById("overlay-win"),
          lose: doc.getElementById("overlay-lose"),
        },
      };
    }

    hideAllOverlays() {
      Object.values(this.els.overlays).forEach((el) => {
        if (el) el.classList.remove("visible");
      });
    }

    showOverlay(name, details = {}) {
      this.hideAllOverlays();
      const target = this.els.overlays[name];
      if (!target) return;

      if (name === "win") {
        if (this.els.winScore) this.els.winScore.textContent = String(details.score ?? 0);
        if (this.els.winPerfects) this.els.winPerfects.textContent = String(details.perfects ?? 0);
        if (this.els.winBonus) this.els.winBonus.textContent = `+${details.bonus ?? 0}`;
      } else if (name === "lose") {
        if (this.els.loseTitle && details.title) this.els.loseTitle.textContent = details.title;
        if (this.els.loseReason && details.reason) this.els.loseReason.textContent = details.reason;
      } else if (name === "level" && this.els.levelSummary && details.summary) {
        this.els.levelSummary.textContent = details.summary;
      }

      target.classList.add("visible");
    }

    setMuteLabel(muted) {
      if (this.els.muteBtn) {
        this.els.muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
      }
    }

    update(snapshot) {
      if (this.els.levelName) this.els.levelName.textContent = snapshot.levelSubtitle;
      if (this.els.tempo) this.els.tempo.textContent = `${Math.round(snapshot.targetBpm)} BPM`;
      if (this.els.targets) {
        this.els.targets.textContent = `${snapshot.lockedPads} / ${snapshot.totalPads}`;
      }
      if (this.els.gravity) {
        this.els.gravity.textContent = snapshot.gravityLabel;
      }
      if (this.els.gust) {
        this.els.gust.textContent = `${Math.round(snapshot.gustPressure)}%`;
        this.els.gust.className =
          snapshot.gustPressure >= 75
            ? "metric-value accent-rose"
            : snapshot.gustPressure >= 45
            ? "metric-value accent-amber"
            : "metric-value accent-emerald";
      }
      if (this.els.score) {
        this.els.score.textContent = String(Math.floor(snapshot.score)).padStart(4, "0");
      }
      if (this.els.timer) {
        const secs = Math.max(0, Math.ceil(snapshot.timeRemaining));
        this.els.timer.textContent = `${secs}s`;
        this.els.timer.className = secs <= 15 ? "metric-value accent-rose" : "metric-value";
      }
      if (this.els.momentum) {
        this.els.momentum.textContent = `${snapshot.momentum.toFixed(1)}x`;
      }
      if (this.els.actions) {
        this.els.actions.textContent = snapshot.gravityRotates
          ? `${snapshot.actionsSinceShift} / ${snapshot.actionsPerShift}`
          : "FIXED (L1)";
      }
      if (this.els.streak) {
        this.els.streak.textContent = String(snapshot.streak);
      }
      if (this.els.guidance && snapshot.guidance) {
        this.els.guidance.textContent = snapshot.guidance;
      }
    }
  }

  CC.HudController = HudController;
})(globalThis);
