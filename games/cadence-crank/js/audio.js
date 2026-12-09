(function (global) {
  const CC = (global.CC = global.CC || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx && typeof window !== "undefined") {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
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

    tone(freq, duration, type = "sine", volume = 0.08, delay = 0, endFreq = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playMetronomeTick(accent = false) {
      this.tone(accent ? 980 : 720, 0.045, "triangle", accent ? 0.055 : 0.035);
    }

    playJump() {
      this.tone(240, 0.11, "sine", 0.05, 0, 420);
    }

    playCrankResult(grade) {
      if (grade === "perfect") {
        this.tone(587.33, 0.1, "triangle", 0.09);
        this.tone(880, 0.14, "sine", 0.08, 0.04);
      } else if (grade === "good") {
        this.tone(493.88, 0.1, "triangle", 0.075);
        this.tone(659.25, 0.11, "sine", 0.06, 0.04);
      } else {
        this.tone(175, 0.16, "sawtooth", 0.07, 0, 110);
      }
    }

    playPlatformLock() {
      this.tone(523.25, 0.12, "triangle", 0.09, 0);
      this.tone(659.25, 0.12, "triangle", 0.09, 0.07);
      this.tone(1046.5, 0.22, "sine", 0.1, 0.14);
    }

    playTempoShift() {
      this.tone(330, 0.16, "sine", 0.07, 0, 660);
      this.tone(660, 0.14, "triangle", 0.06, 0.1);
    }

    playGravityShift() {
      this.tone(420, 0.22, "sawtooth", 0.055, 0, 210);
      this.tone(630, 0.18, "triangle", 0.07, 0.08, 840);
    }

    playGustHit() {
      this.tone(150, 0.2, "sawtooth", 0.09, 0, 75);
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.tone(f, 0.24, "triangle", 0.09, idx * 0.09);
      });
    }

    playDefeat() {
      [340, 270, 210, 150].forEach((f, idx) => {
        this.tone(f, 0.2, "sawtooth", 0.07, idx * 0.1);
      });
    }
  }

  CC.SoundEngine = SoundEngine;
})(globalThis);
