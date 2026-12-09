(function (global) {
  const CC = (global.CC = global.CC || {});

  CC.CONST = {
    CANVAS_WIDTH: 840,
    CANVAS_HEIGHT: 560,

    // Arena box (square 500x500 so 90-degree clockwise gravity shifts are symmetric)
    ARENA: {
      x: 185,
      y: 30,
      w: 500,
      h: 500,
      cx: 435,
      cy: 280,
    },

    // Left Metronome & Crank Bay
    METRONOME_PANEL: {
      x: 12,
      y: 24,
      w: 160,
      h: 512,
      crankCx: 92,
      crankCy: 405,
      crankRadius: 56,
    },

    // Right Gravity & Gust Telemetry Bay
    RIGHT_PANEL: {
      x: 698,
      y: 24,
      w: 130,
      h: 512,
    },

    STATES: {
      START: "start",
      PLAYING: "playing",
      LEVEL_COMPLETE: "level_complete",
      WIN: "win",
      LOSE: "lose",
    },

    // 90-degree clockwise sequence: DOWN (0,1) -> LEFT (-1,0) -> UP (0,-1) -> RIGHT (1,0)
    GRAVITY_DIRS: [
      { id: "DOWN", label: "DOWN", gx: 0, gy: 1, tx: 1, ty: 0, angle: 0 },
      { id: "LEFT", label: "LEFT", gx: -1, gy: 0, tx: 0, ty: 1, angle: Math.PI * 0.5 },
      { id: "UP", label: "UP", gx: 0, gy: -1, tx: -1, ty: 0, angle: Math.PI },
      { id: "RIGHT", label: "RIGHT", gx: 1, gy: 0, tx: 0, ty: -1, angle: Math.PI * 1.5 },
    ],

    ACTIONS_PER_SHIFT: 5,

    PLAYER: {
      radius: 15,
      moveSpeed: 285,
      jumpSpeed: 470,
      gravityAccel: 1080,
      maxFallSpeed: 560,
      invulnDuration: 0.95,
    },

    COLORS: {
      bgDeep: "#060913",
      panelBg: "rgba(13, 20, 36, 0.92)",
      panelBorder: "rgba(245, 158, 11, 0.28)",
      amber: "#f59e0b",
      amberSoft: "rgba(245, 158, 11, 0.2)",
      cyan: "#38bdf8",
      cyanSoft: "rgba(56, 189, 248, 0.2)",
      emerald: "#34d399",
      emeraldSoft: "rgba(52, 211, 153, 0.22)",
      rose: "#fb7185",
      roseSoft: "rgba(251, 113, 133, 0.22)",
      violet: "#a78bfa",
      slate: "#64748b",
      textMain: "#f8fafc",
      textMuted: "#94a3b8",
    },
  };
})(globalThis);
