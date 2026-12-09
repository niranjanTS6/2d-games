(function (root) {
  const FC = (root.FC = root.FC || {});

  class HUDController {
    constructor(doc) {
      this.doc = doc;
      this.els = {
        levelName: doc.getElementById("hud-level-name"),
        stage: doc.getElementById("hud-stage"),
        clues: doc.getElementById("hud-clues"),
        hp: doc.getElementById("hud-hp"),
        score: doc.getElementById("hud-score"),
        timer: doc.getElementById("hud-timer"),
        guidance: doc.getElementById("hud-guidance"),
        muteBtn: doc.getElementById("btn-mute"),
        finalSlot: doc.getElementById("clue-slot-final"),
        finalVal: doc.getElementById("clue-val-final"),
        slots: [
          doc.getElementById("clue-slot-0"),
          doc.getElementById("clue-slot-1"),
          doc.getElementById("clue-slot-2"),
        ],
        slotVals: [
          doc.getElementById("clue-val-0"),
          doc.getElementById("clue-val-1"),
          doc.getElementById("clue-val-2"),
        ],
        overlays: {
          start: doc.getElementById("overlay-start"),
          level: doc.getElementById("overlay-level"),
          win: doc.getElementById("overlay-win"),
          lose: doc.getElementById("overlay-lose"),
        },
        winScore: doc.getElementById("win-score"),
        winBonus: doc.getElementById("win-bonus"),
        loseTitle: doc.getElementById("lose-title"),
        loseReason: doc.getElementById("lose-reason"),
        levelSummary: doc.getElementById("level-summary-text"),
      };
    }

    update(snapshot) {
      const { level, stageIndex, stageCount, clues, hp, maxHp, score, timeLeft, target, guidance } = snapshot;
      const collectedCount = clues.filter((c) => c.collected).length;
      const allCollected = collectedCount === clues.length;

      this.els.levelName.textContent = level.name;
      this.els.stage.textContent = `${stageIndex + 1} / ${stageCount}`;
      this.els.clues.textContent = `${collectedCount} / ${clues.length}`;
      this.els.hp.textContent = `${hp} / ${maxHp}`;
      this.els.hp.className = `metric-value ${hp <= 1 ? "accent-danger" : "accent-emerald"}`;
      this.els.score.textContent = String(Math.max(0, Math.floor(score))).padStart(4, "0");

      const sec = Math.max(0, Math.ceil(timeLeft));
      this.els.timer.textContent = `${sec}s`;
      this.els.timer.className = `metric-value ${sec <= 15 ? "accent-danger" : ""}`;

      clues.forEach((clue, idx) => {
        const slot = this.els.slots[idx];
        const val = this.els.slotVals[idx];
        if (!slot || !val) return;
        slot.classList.toggle("collected", clue.collected);
        val.textContent = clue.collected ? clue.label : "PENDING";
      });

      this.els.finalSlot.classList.toggle("unlocked", allCollected);
      this.els.finalVal.textContent = allCollected
        ? `C${target.col + 1} R${target.row + 1}`
        : "LOCKED";

      if (guidance) {
        this.els.guidance.textContent = guidance;
      }
    }

    setMuteLabel(muted) {
      if (this.els.muteBtn) {
        this.els.muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
      }
    }

    showOverlay(key, details = {}) {
      Object.entries(this.els.overlays).forEach(([name, el]) => {
        if (!el) return;
        el.classList.toggle("visible", name === key);
      });

      if (key === "win") {
        this.els.winScore.textContent = String(Math.floor(details.score || 0));
        this.els.winBonus.textContent = `+${Math.floor(details.bonus || 0)}`;
      } else if (key === "lose") {
        this.els.loseTitle.textContent = details.title || "TRANSMISSION FAILED";
        this.els.loseReason.textContent = details.reason || "Signal lost before locking coordinates.";
      } else if (key === "level" && details.summary) {
        this.els.levelSummary.textContent = details.summary;
      }
    }

    hideAllOverlays() {
      this.showOverlay(null);
    }
  }

  FC.HUDController = HUDController;
})(typeof window !== "undefined" ? window : globalThis);
