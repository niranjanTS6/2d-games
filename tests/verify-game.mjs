import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const GAME_JS_DIR = path.join(ROOT, "games", "final-coordinates", "js");

const sandbox = {
  globalThis: null,
  Math,
  console,
  performance: { now: () => 0 },
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const loadOrder = [
  "constants.js",
  "audio.js",
  "collision.js",
  "sprites.js",
  "clues.js",
  "hazards.js",
  "levels.js",
  "hud.js",
  "game.js",
  "main.js",
];

for (const file of loadOrder) {
  const code = fs.readFileSync(path.join(GAME_JS_DIR, file), "utf8");
  vm.runInContext(code, sandbox, { filename: file });
}

const { FC } = sandbox;
assert.ok(FC, "FC namespace should be initialized");
assert.equal(FC.LEVELS.length, 2, "Game must have exactly 2 playable levels");

// 1. Validate level stages, clue triangulation uniqueness, and non-overlapping spawns
for (const level of FC.LEVELS) {
  assert.ok(level.stages.length >= 2, `Level ${level.id} must have at least 2 stages`);
  for (const stage of level.stages) {
    const wallSet = new Set(stage.walls.map((w) => `${w.col},${w.row}`));
    assert.ok(
      !wallSet.has(`${stage.playerStart.col},${stage.playerStart.row}`),
      `Stage ${stage.id}: playerStart must not overlap wall`
    );
    assert.ok(
      !wallSet.has(`${stage.target.col},${stage.target.row}`),
      `Stage ${stage.id}: target must not overlap wall`
    );
    for (const cp of stage.cluePositions) {
      assert.ok(
        !wallSet.has(`${cp.col},${cp.row}`),
        `Stage ${stage.id}: clue at ${cp.col},${cp.row} must not overlap wall`
      );
    }

    const { clues, target } = FC.Clues.createClueSet(stage);
    assert.equal(clues.length, 3, `Stage ${stage.id} must generate 3 clues`);
    assert.equal(FC.Clues.getCandidateCells(clues).length, 0, "0 clues -> 0 candidates");

    // Collect clues one by one
    clues[0].collected = true;
    const afterOne = FC.Clues.getCandidateCells(clues);
    assert.ok(afterOne.length >= FC.CONST.GRID_COLS, `Stage ${stage.id}: ROW clue narrows to row(s)`);

    clues[1].collected = true;
    const afterTwo = FC.Clues.getCandidateCells(clues);
    assert.ok(
      afterTwo.length >= 1 && afterTwo.length <= 4,
      `Stage ${stage.id}: ROW+COL should leave 1-4 intersections`
    );

    clues[2].collected = true;
    const afterAll = FC.Clues.getCandidateCells(clues);
    assert.equal(
      afterAll.length,
      1,
      `Stage ${stage.id}: combining all 3 clues must pinpoint exactly 1 final location`
    );
    assert.equal(
      afterAll[0].col,
      target.col,
      `Stage ${stage.id}: combined clue col must match target`
    );
    assert.equal(
      afterAll[0].row,
      target.row,
      `Stage ${stage.id}: combined clue row must match target`
    );
  }
}

// 2. Verify Level 2 layers competing hazard patterns (drones + lasers)
const level2 = FC.LEVELS[1];
for (const stage of level2.stages) {
  assert.ok(stage.drones.length >= 2, `Level 2 stage ${stage.id} needs patrol drones`);
  assert.ok(stage.lasers.length >= 2, `Level 2 stage ${stage.id} needs laser sweeps`);
}

// 3. Collision checks
assert.equal(
  FC.Collision.circlesOverlap({ x: 100, y: 100, radius: 15 }, { x: 120, y: 100, radius: 10 }),
  true
);
assert.equal(
  FC.Collision.circlesOverlap({ x: 100, y: 100, radius: 15 }, { x: 140, y: 100, radius: 10 }),
  false
);

const walls = FC.Hazards.buildWalls([{ col: 2, row: 2 }]);
const entity = { x: 2 * 70 + 35, y: 2 * 70 - 5, radius: 18 };
FC.Collision.resolveCircleWallCollisions(entity, walls, 840, 560);
assert.ok(entity.y <= 2 * 70 - entity.radius + 0.01, "Entity should be pushed out of top of wall");

// 4. Laser cycle & collision checks
const lasers = FC.Hazards.createLaserSweeps([
  { axis: "row", index: 3, period: 4.0, warnDuration: 1.0, activeDuration: 1.0, phase: 0 },
]);
FC.Hazards.updateLaserSweeps(lasers, 0.5);
assert.equal(lasers[0].state, "idle");
FC.Hazards.updateLaserSweeps(lasers, 2.0); // t = 2.5 -> warn
assert.equal(lasers[0].state, "warn");
assert.equal(
  FC.Hazards.checkLaserCollision({ x: 200, y: 3 * 70 + 35, radius: 18 }, lasers),
  false,
  "Warning laser must not damage player"
);
FC.Hazards.updateLaserSweeps(lasers, 1.0); // t = 3.5 -> active
assert.equal(lasers[0].state, "active");
assert.equal(
  FC.Hazards.checkLaserCollision({ x: 200, y: 3 * 70 + 35, radius: 18 }, lasers),
  true,
  "Active laser must collide with player inside lane"
);

// 5. Drone patrol checks
const drones = FC.Hazards.createDrones([
  { from: { col: 1, row: 1 }, to: { col: 3, row: 1 }, speed: 2.0, phase: 0.9 },
]);
FC.Hazards.updateDrones(drones, 0.2);
assert.equal(drones[0].dir, -1, "Drone should reverse direction upon reaching endpoint");

// 6. GameEngine state machine checks (Level 1 -> Level 2 -> Win, plus Lose states)
const noop = () => {};
const mockCtx = new Proxy({}, { get: () => noop });
const mockCanvas = { getContext: () => mockCtx };
const overlaysShown = [];
const mockHud = {
  update: noop,
  hideAllOverlays: noop,
  showOverlay: (name, details) => overlaysShown.push({ name, details }),
};
const mockSound = new FC.SoundEngine();

const engine = new FC.GameEngine(mockCanvas, mockHud, mockSound);
engine.startNewGame(0);
assert.equal(engine.state, FC.CONST.STATES.PLAYING);
assert.equal(engine.levelIndex, 0);

// Complete Level 1 stages
for (let s = 0; s < FC.LEVELS[0].stages.length; s++) {
  for (const clue of engine.clues) {
    engine.player.x = clue.x;
    engine.player.y = clue.y;
    engine.handleCluePickups();
  }
  assert.equal(FC.Clues.allCluesCollected(engine.clues), true);
  engine.player.x = engine.target.x;
  engine.player.y = engine.target.y;
  engine.handleTargetExtraction();
}
assert.equal(engine.state, FC.CONST.STATES.LEVEL_COMPLETE);

// Advance to Level 2 and complete
engine.loadLevel(1);
assert.equal(engine.state, FC.CONST.STATES.PLAYING);
for (let s = 0; s < FC.LEVELS[1].stages.length; s++) {
  for (const clue of engine.clues) {
    engine.player.x = clue.x;
    engine.player.y = clue.y;
    engine.handleCluePickups();
  }
  engine.player.x = engine.target.x;
  engine.player.y = engine.target.y;
  engine.handleTargetExtraction();
}
assert.equal(engine.state, FC.CONST.STATES.WIN);
assert.ok(engine.score > 0, "Win state should accumulate score");

// Verify timer expiration triggers lose state
engine.loadLevel(0);
engine.update(100);
assert.equal(engine.state, FC.CONST.STATES.LOSE);
assert.equal(overlaysShown.at(-1).name, "lose");

console.log("All Final Coordinates verification checks passed!");
