(function (root) {
  const FC = (root.FC = root.FC || {});

  function manhattan(c1, r1, c2, r2) {
    return Math.abs(c1 - c2) + Math.abs(r1 - r2);
  }

  function createClueSet(stageConfig) {
    const { target, cluePositions, anchor, exactAxis } = stageConfig;
    const { CLUE_RADIUS, CLUE_TYPES, COLORS } = FC.CONST;
    const { gridToCenter } = FC.Collision;

    const altRow = stageConfig.altRow !== undefined ? stageConfig.altRow : (target.row + 3) % FC.CONST.GRID_ROWS;
    const altCol = stageConfig.altCol !== undefined ? stageConfig.altCol : (target.col + 4) % FC.CONST.GRID_COLS;

    const rows = exactAxis ? [target.row] : [target.row, altRow].sort((a, b) => a - b);
    const cols = exactAxis ? [target.col] : [target.col, altCol].sort((a, b) => a - b);

    const anchorPos = anchor || { col: 1, row: 1 };
    const targetDist = manhattan(target.col, target.row, anchorPos.col, anchorPos.row);

    const rowCenter = gridToCenter(cluePositions[0].col, cluePositions[0].row);
    const colCenter = gridToCenter(cluePositions[1].col, cluePositions[1].row);
    const ringCenter = gridToCenter(cluePositions[2].col, cluePositions[2].row);

    const clues = [
      {
        id: 0,
        type: CLUE_TYPES.ROW,
        shortTag: "ROW",
        color: COLORS.CLUE_ROW,
        col: cluePositions[0].col,
        row: cluePositions[0].row,
        x: rowCenter.x,
        y: rowCenter.y,
        radius: CLUE_RADIUS,
        collected: false,
        rows,
        label: rows.map((r) => `R${r + 1}`).join(" / "),
      },
      {
        id: 1,
        type: CLUE_TYPES.COL,
        shortTag: "COL",
        color: COLORS.CLUE_COL,
        col: cluePositions[1].col,
        row: cluePositions[1].row,
        x: colCenter.x,
        y: colCenter.y,
        radius: CLUE_RADIUS,
        collected: false,
        cols,
        label: cols.map((c) => `C${c + 1}`).join(" / "),
      },
      {
        id: 2,
        type: CLUE_TYPES.RING,
        shortTag: "RNG",
        color: COLORS.CLUE_RING,
        col: cluePositions[2].col,
        row: cluePositions[2].row,
        x: ringCenter.x,
        y: ringCenter.y,
        radius: CLUE_RADIUS,
        collected: false,
        anchor: anchorPos,
        distance: targetDist,
        label: `D=${targetDist} @ C${anchorPos.col + 1}R${anchorPos.row + 1}`,
      },
    ];

    return {
      target: {
        col: target.col,
        row: target.row,
        ...gridToCenter(target.col, target.row),
        radius: FC.CONST.TARGET_RADIUS,
      },
      clues,
    };
  }

  function getCandidateCells(clues) {
    const collected = clues.filter((c) => c.collected);
    if (collected.length === 0) return [];

    const rowClue = collected.find((c) => c.type === FC.CONST.CLUE_TYPES.ROW);
    const colClue = collected.find((c) => c.type === FC.CONST.CLUE_TYPES.COL);
    const ringClue = collected.find((c) => c.type === FC.CONST.CLUE_TYPES.RING);

    const matches = [];
    for (let r = 0; r < FC.CONST.GRID_ROWS; r++) {
      if (rowClue && !rowClue.rows.includes(r)) continue;
      for (let c = 0; c < FC.CONST.GRID_COLS; c++) {
        if (colClue && !colClue.cols.includes(c)) continue;
        if (ringClue && manhattan(c, r, ringClue.anchor.col, ringClue.anchor.row) !== ringClue.distance) {
          continue;
        }
        matches.push({ col: c, row: r });
      }
    }
    return matches;
  }

  function allCluesCollected(clues) {
    return clues.every((c) => c.collected);
  }

  FC.Clues = {
    manhattan,
    createClueSet,
    getCandidateCells,
    allCluesCollected,
  };
})(typeof window !== "undefined" ? window : globalThis);
