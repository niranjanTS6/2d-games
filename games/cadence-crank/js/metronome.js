(function (global) {
  const CC = (global.CC = global.CC || {});

  class Metronome {
    constructor(config = {}) {
      this.bpm = config.initialBpm || 76;
      this.targetBpm = this.bpm;
      this.perfectWindow = config.perfectWindow || 0.24;
      this.goodWindow = config.goodWindow || 0.46;
      this.angle = 0;
      this.pendulum = 0;
      this.beatCount = 0;
      this.lastBeatIndex = 0;
      this.beatFlash = 0;
      this.tempoShiftFlash = 0;
      this.momentum = 1.0;
      this.crankAngle = 0;
      this.crankSpinVel = 0;
    }

    reset(config = {}) {
      this.bpm = config.initialBpm || 76;
      this.targetBpm = this.bpm;
      this.perfectWindow = config.perfectWindow || 0.24;
      this.goodWindow = config.goodWindow || 0.46;
      this.angle = 0;
      this.pendulum = 0;
      this.beatCount = 0;
      this.lastBeatIndex = 0;
      this.beatFlash = 0;
      this.tempoShiftFlash = 0;
      this.momentum = 1.0;
      this.crankAngle = 0;
      this.crankSpinVel = 0;
    }

    setTargetTempo(newBpm) {
      if (newBpm !== this.targetBpm) {
        this.targetBpm = newBpm;
        this.tempoShiftFlash = 1.0;
        return true;
      }
      return false;
    }

    update(dt) {
      // Smoothly transition actual pendulum BPM toward shifted target BPM
      if (Math.abs(this.targetBpm - this.bpm) > 0.2) {
        this.bpm += (this.targetBpm - this.bpm) * Math.min(1, dt * 6);
      } else {
        this.bpm = this.targetBpm;
      }

      const beatPeriod = 60 / Math.max(40, this.bpm);
      const omega = Math.PI / beatPeriod;
      this.angle += omega * dt;
      this.pendulum = Math.sin(this.angle);

      const currentBeatIndex = Math.floor(this.angle / Math.PI);
      let beatTriggered = false;
      if (currentBeatIndex > this.lastBeatIndex) {
        this.lastBeatIndex = currentBeatIndex;
        this.beatCount += 1;
        this.beatFlash = 1.0;
        beatTriggered = true;
      }

      this.beatFlash = Math.max(0, this.beatFlash - dt * 4.5);
      this.tempoShiftFlash = Math.max(0, this.tempoShiftFlash - dt * 1.4);

      // Spin crank handle smoothly with momentum
      this.crankAngle += (this.crankSpinVel + this.momentum * 1.2) * dt;
      this.crankSpinVel = Math.max(0, this.crankSpinVel - dt * 14);

      return beatTriggered;
    }

    evaluateCrank() {
      const offset = Math.abs(this.pendulum);
      if (offset <= this.perfectWindow) {
        this.momentum = Math.min(2.5, Number((this.momentum + 0.25).toFixed(2)));
        this.crankSpinVel = 10;
        return { grade: "perfect", offset };
      }
      if (offset <= this.goodWindow) {
        this.momentum = Math.min(2.5, Number((this.momentum + 0.12).toFixed(2)));
        this.crankSpinVel = 7;
        return { grade: "good", offset };
      }
      this.momentum = Math.max(1.0, Number((this.momentum - 0.3).toFixed(2)));
      this.crankSpinVel = 2;
      return { grade: "miss", offset };
    }
  }

  CC.Metronome = Metronome;
})(globalThis);
