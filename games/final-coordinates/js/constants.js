(function (root) {
  const FC = (root.FC = root.FC || {});

  FC.CONST = {
    CANVAS_WIDTH: 840,
    CANVAS_HEIGHT: 560,
    TILE_SIZE: 70,
    GRID_COLS: 12,
    GRID_ROWS: 8,

    PLAYER_RADIUS: 18,
    PLAYER_SPEED: 235,
    PLAYER_MAX_HP: 3,
    INVULN_DURATION: 1.25,

    CLUE_RADIUS: 17,
    DRONE_RADIUS: 17,
    TARGET_RADIUS: 24,

    SCORE_CLUE: 150,
    SCORE_STAGE_CLEAR: 400,
    SCORE_TIME_MULT: 12,
    SCORE_HP_BONUS: 100,

    STATES: {
      START: "start",
      PLAYING: "playing",
      LEVEL_COMPLETE: "level_complete",
      WIN: "win",
      LOSE: "lose",
    },

    CLUE_TYPES: {
      ROW: "row",
      COL: "col",
      RING: "ring",
    },

    COLORS: {
      BG: "#070d1a",
      GRID_LINE: "rgba(56, 189, 248, 0.14)",
      GRID_ACCENT: "rgba(56, 189, 248, 0.35)",
      WALL_FILL: "#172542",
      WALL_BORDER: "#334155",
      PLAYER: "#38bdf8",
      PLAYER_CORE: "#e0f2fe",
      CLUE_ROW: "#38bdf8",
      CLUE_COL: "#fbbf24",
      CLUE_RING: "#a78bfa",
      FINAL_TARGET: "#34d399",
      DRONE: "#fb7185",
      LASER_WARN: "rgba(251, 191, 36, 0.35)",
      LASER_ACTIVE: "rgba(251, 113, 133, 0.78)",
      TEXT_MUTED: "rgba(148, 163, 184, 0.65)",
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
