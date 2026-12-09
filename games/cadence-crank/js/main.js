(function (global) {
  const CC = (global.CC = global.CC || {});

  function initGame() {
    if (typeof document === "undefined") return null;

    const canvas = document.getElementById("game-canvas");
    if (!canvas) return null;

    const hud = new CC.HudController(document);
    const sound = new CC.SoundEngine();
    const engine = new CC.GameEngine(canvas, hud, sound);

    function toCanvasCoords(event) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      };
    }

    global.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      engine.keys[e.code] = true;

      if (e.code === "Space" || e.code === "Enter" || e.code === "KeyK") {
        if (!e.repeat) {
          if (engine.state === CC.CONST.STATES.START) {
            engine.startNewGame(0);
          } else if (engine.state === CC.CONST.STATES.LEVEL_COMPLETE) {
            engine.loadLevel(1);
          } else {
            engine.triggerCrank();
          }
        }
      } else if (e.code === "KeyR" && !e.repeat) {
        if (engine.state === CC.CONST.STATES.WIN) {
          engine.startNewGame(0);
        } else {
          engine.restartCurrentLevel();
        }
      } else if (e.code === "KeyM" && !e.repeat) {
        const muted = sound.toggleMute();
        hud.setMuteLabel(muted);
      }
    });

    global.addEventListener("keyup", (e) => {
      engine.keys[e.code] = false;
    });

    global.addEventListener("blur", () => {
      engine.keys = {};
    });

    canvas.addEventListener("mousedown", (e) => {
      sound.ensureContext();
      if (e.button === 0) {
        const pt = toCanvasCoords(e);
        engine.handleArenaClick(pt.x, pt.y);
      } else if (e.button === 2) {
        engine.triggerCrank();
      }
    });

    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });

    document.getElementById("btn-start-game")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.startNewGame(0);
    });
    document.getElementById("btn-start-l2")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.startNewGame(1);
    });
    document.getElementById("btn-next-level")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.loadLevel(1);
    });
    document.getElementById("btn-replay-l1")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.loadLevel(0);
    });
    document.getElementById("btn-play-again")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.startNewGame(0);
    });
    document.getElementById("btn-retry-level")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.restartCurrentLevel();
    });
    document.getElementById("btn-restart-full")?.addEventListener("click", () => {
      sound.ensureContext();
      engine.startNewGame(0);
    });
    document.getElementById("btn-restart")?.addEventListener("click", () => {
      sound.ensureContext();
      if (engine.state === CC.CONST.STATES.WIN) {
        engine.startNewGame(0);
      } else {
        engine.restartCurrentLevel();
      }
    });
    document.getElementById("btn-mute")?.addEventListener("click", () => {
      const muted = sound.toggleMute();
      hud.setMuteLabel(muted);
    });

    let lastTime = performance.now();
    function frame(now) {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      engine.update(dt);
      engine.render();
      global.requestAnimationFrame(frame);
    }

    engine.render();
    global.requestAnimationFrame(frame);
    return engine;
  }

  CC.initGame = initGame;

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initGame);
  }
})(globalThis);
