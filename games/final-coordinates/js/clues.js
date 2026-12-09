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

  function drawClueOverlays(ctx, clues, time) {
    const T = FC.CONST.TILE_SIZE;
    const W = FC.CONST.CANVAS_WIDTH;
    const H = FC.CONST.CANVAS_HEIGHT;

    const rowClue = clues.find((c) => c.type === FC.CONST.CLUE_TYPES.ROW && c.collected);
    const colClue = clues.find((c) => c.type === FC.CONST.CLUE_TYPES.COL && c.collected);
    const ringClue = clues.find((c) => c.type === FC.CONST.CLUE_TYPES.RING && c.collected);

    ctx.save();

    if (rowClue) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.11)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 1.5;
      for (const r of rowClue.rows) {
        ctx.fillRect(0, r * T, W, T);
        ctx.strokeRect(0.5, r * T + 0.5, W - 1, T - 1);
      }
    }

    if (colClue) {
      ctx.fillStyle = "rgba(251, 191, 36, 0.11)";
      ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
      ctx.lineWidth = 1.5;
      for (const c of colClue.cols) {
        ctx.fillRect(c * T, 0, T, H);
        ctx.strokeRect(c * T + 0.5, 0.5, T - 1, H - 1);
      }
    }

    if (ringClue) {
      const anchorCenter = FC.Collision.gridToCenter(ringClue.anchor.col, ringClue.anchor.row);
      ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
      ctx.fillStyle = "rgba(167, 139, 250, 0.22)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(anchorCenter.x, anchorCenter.y, 10 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ddd6fe";
      ctx.font = "700 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`D=${ringClue.distance}`, anchorCenter.x, anchorCenter.y);
    }

    // Highlight exact candidate cells matching all collected clues so far
    const candidates = getCandidateCells(clues);
    const locked = allCluesCollected(clues);
    for (const cell of candidates) {
      const x = cell.col * T;
      const y = cell.row * T;
      ctx.strokeStyle = locked ? "rgba(52, 211, 153, 0.9)" : "rgba(248, 250, 252, 0.45)";
      ctx.lineWidth = locked ? 2.5 : 1.5;
      ctx.setLineDash(locked ? [] : [5, 4]);
      ctx.strokeRect(x + 4, y + 4, T - 8, T - 8);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  FC.Clues = {
    manhattan,
    createClueSet,
    getCandidateCells,
    allCluesCollected,
    drawClueOverlays,
  };
})(typeof window !== "undefined" ? window : globalThis);
