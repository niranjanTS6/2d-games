(function (root) {
  const FC = (root.FC = root.FC || {});

  function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;

    const sound = new FC.SoundEngine();
    const hud = new FC.HUDController(document);
    const engine = new FC.GameEngine(canvas, hud, sound);

    // Pre-populate Level 1 scene behind the start overlay
    engine.loadStage(0);
    engine.syncHud();
    engine.startLoop();

    const bindClick = (id, handler) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", handler);
    };

    bindClick("btn-start-game", () => engine.startNewGame(0));
    bindClick("btn-start-l2", () => engine.startNewGame(1));
    bindClick("btn-next-level", () => engine.loadLevel(1));
    bindClick("btn-replay-l1", () => engine.loadLevel(0));
    bindClick("btn-play-again", () => engine.startNewGame(0));
    bindClick("btn-retry-level", () => engine.loadLevel(engine.levelIndex));
    bindClick("btn-restart-full", () => engine.startNewGame(0));
    bindClick("btn-restart", () => {
      if (engine.state === FC.CONST.STATES.START) {
        engine.startNewGame(0);
      } else {
        engine.loadLevel(engine.levelIndex);
      }
    });

    bindClick("btn-mute", () => {
      const muted = sound.toggleMute();
      hud.setMuteLabel(muted);
    });

    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "KeyR" && engine.state !== FC.CONST.STATES.START) {
        engine.loadLevel(engine.levelIndex);
        return;
      }
      if (e.code === "KeyM") {
        const muted = sound.toggleMute();
        hud.setMuteLabel(muted);
        return;
      }
      engine.bindKey(e.code, true);
    });

    window.addEventListener("keyup", (e) => {
      engine.bindKey(e.code, false);
    });

    window.addEventListener("blur", () => {
      engine.keys.clear();
    });

    FC.activeEngine = engine;
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  }
})(typeof window !== "undefined" ? window : globalThis);
