(function (root) {
  const FC = (root.FC = root.FC || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx && typeof root.AudioContext !== "undefined") {
        this.ctx = new root.AudioContext();
      } else if (!this.ctx && typeof root.webkitAudioContext !== "undefined") {
        this.ctx = new root.webkitAudioContext();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(freq, duration, type = "sine", volume = 0.12, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playClue(index = 0) {
      const base = 440 + index * 110;
      this.playTone(base, 0.12, "triangle", 0.14, 0);
      this.playTone(base * 1.25, 0.16, "sine", 0.12, 0.07);
    }

    playLockReady() {
      this.playTone(523.25, 0.12, "triangle", 0.13, 0);
      this.playTone(659.25, 0.12, "triangle", 0.13, 0.08);
      this.playTone(783.99, 0.22, "sine", 0.15, 0.16);
    }

    playExtract() {
      this.playTone(587.33, 0.12, "sine", 0.14, 0);
      this.playTone(880, 0.24, "triangle", 0.16, 0.09);
    }

    playHit() {
      this.playTone(170, 0.18, "sawtooth", 0.14, 0);
      this.playTone(115, 0.24, "square", 0.11, 0.06);
    }

    playWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        this.playTone(freq, 0.22, "triangle", 0.14, idx * 0.09);
      });
    }

    playLose() {
      [330, 277.18, 220, 164.81].forEach((freq, idx) => {
        this.playTone(freq, 0.24, "sawtooth", 0.11, idx * 0.11);
      });
    }
  }

  FC.SoundEngine = SoundEngine;
})(typeof window !== "undefined" ? window : globalThis);
