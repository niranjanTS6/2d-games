(function (root) {
  const FC = (root.FC = root.FC || {});

  FC.LEVELS = [
    {
      id: 1,
      name: "LEVEL 1 • CALIBRATION",
      subtitle: "Structured Tutorial: Combine clues to isolate the final location.",
      timeLimit: 75,
      stages: [
        {
          id: "1A",
          title: "Tutorial: Axis Intersect",
          exactAxis: true,
          playerStart: { col: 1, row: 6 },
          target: { col: 8, row: 4 },
          anchor: { col: 1, row: 1 },
          cluePositions: [
            { col: 2, row: 2 },
            { col: 5, row: 6 },
            { col: 9, row: 1 },
          ],
          walls: [
            { col: 4, row: 3 },
            { col: 4, row: 4 },
            { col: 7, row: 2 },
          ],
          drones: [
            { from: { col: 6, row: 1 }, to: { col: 6, row: 5 }, speed: 0.35, phase: 0.2 },
          ],
          lasers: [],
          tutorialPrompt:
            "Step 1: Collect the cyan ROW, amber COL, and violet RING clues while dodging the patrol drone.",
        },
        {
          id: "1B",
          title: "Calibration: Multi-Band Lock",
          exactAxis: false,
          playerStart: { col: 1, row: 1 },
          target: { col: 9, row: 5 },
          altRow: 2,
          altCol: 3,
          anchor: { col: 10, row: 6 },
          cluePositions: [
            { col: 2, row: 6 },
            { col: 6, row: 1 },
            { col: 10, row: 3 },
          ],
          walls: [
            { col: 5, row: 2 },
            { col: 5, row: 3 },
            { col: 7, row: 5 },
            { col: 8, row: 3 },
          ],
          drones: [
            { from: { col: 3, row: 4 }, to: { col: 3, row: 7 }, speed: 0.45, phase: 0.0 },
            { from: { col: 8, row: 1 }, to: { col: 11, row: 1 }, speed: 0.45, phase: 0.5 },
          ],
          lasers: [],
          tutorialPrompt:
            "ROW & COL now narrow down to 4 intersections — use the RING distance clue to isolate the 1 true target!",
        },
      ],
    },
    {
      id: 2,
      name: "LEVEL 2 • SECTOR OMEGA",
      subtitle: "Competing Hazard Patterns: Adapt routes under crossfire sweeps.",
      timeLimit: 85,
      stages: [
        {
          id: "2A",
          title: "Crossfire Grid",
          exactAxis: false,
          playerStart: { col: 0, row: 4 },
          target: { col: 10, row: 2 },
          altRow: 6,
          altCol: 4,
          anchor: { col: 9, row: 0 },
          cluePositions: [
            { col: 2, row: 1 },
            { col: 5, row: 6 },
            { col: 8, row: 4 },
          ],
          walls: [
            { col: 3, row: 2 },
            { col: 3, row: 3 },
            { col: 6, row: 4 },
            { col: 6, row: 5 },
            { col: 9, row: 3 },
          ],
          drones: [
            { from: { col: 4, row: 0 }, to: { col: 4, row: 7 }, speed: 0.58, phase: 0.1 },
            { from: { col: 7, row: 1 }, to: { col: 11, row: 1 }, speed: 0.62, phase: 0.5 },
          ],
          lasers: [
            { axis: "row", index: 2, period: 4.6, phase: 0.4 },
            { axis: "col", index: 7, period: 4.6, phase: 2.7 },
          ],
          tutorialPrompt:
            "Alert: Laser sweeps telegraph amber before firing. Time your crossings to combine all 3 clues!",
        },
        {
          id: "2B",
          title: "Final Triangulation",
          exactAxis: false,
          playerStart: { col: 1, row: 6 },
          target: { col: 6, row: 1 },
          altRow: 5,
          altCol: 10,
          anchor: { col: 5, row: 0 },
          cluePositions: [
            { col: 1, row: 1 },
            { col: 10, row: 6 },
            { col: 8, row: 3 },
          ],
          walls: [
            { col: 3, row: 1 },
            { col: 3, row: 2 },
            { col: 4, row: 5 },
            { col: 7, row: 4 },
            { col: 9, row: 2 },
          ],
          drones: [
            { from: { col: 2, row: 3 }, to: { col: 9, row: 3 }, speed: 0.62, phase: 0.2 },
            { from: { col: 5, row: 2 }, to: { col: 5, row: 7 }, speed: 0.65, phase: 0.7 },
            { from: { col: 10, row: 0 }, to: { col: 10, row: 5 }, speed: 0.6, phase: 0.4 },
          ],
          lasers: [
            { axis: "row", index: 1, period: 4.5, phase: 0.0 },
            { axis: "row", index: 5, period: 4.5, phase: 1.5 },
            { axis: "col", index: 6, period: 4.5, phase: 3.0 },
          ],
          tutorialPrompt:
            "Final Lock: Evade intersecting sweeps & sentinels to reach the triangulated coordinates!",
        },
      ],
    },
  ];
})(typeof window !== "undefined" ? window : globalThis);
