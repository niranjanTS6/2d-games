import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(import.meta.dirname, "..");
const GAME_JS_DIR = path.join(ROOT, "games", "cadence-crank", "js");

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
  "metronome.js",
  "platforms.js",
  "gusts.js",
  "levels.js",
  "sprites.js",
  "hud.js",
  "game.js",
  "main.js",
];

for (const file of loadOrder) {
  const code = fs.readFileSync(path.join(GAME_JS_DIR, file), "utf8");
  vm.runInContext(code, sandbox, { filename: file });
}

const { CC } = sandbox;
assert.ok(CC, "CC namespace should be initialized");
assert.equal(CC.LEVELS.length, 2, "Game must have exactly 2 playable levels");

// 1. Validate level timing, dual targets, and split lanes
const l1 = CC.LEVELS[0];
const l2 = CC.LEVELS[1];
assert.equal(l1.gravityRotates, false, "Level 1 tutorial must keep gravity fixed");
assert.equal(l2.gravityRotates, true, "Level 2 must rotate gravity");
assert.ok(
  l2.perfectWindow < l1.perfectWindow && l2.goodWindow < l1.goodWindow,
  "Level 2 must enforce tighter metronome timing"
);

const l2Wave1 = l2.pads.filter((p) => p.wave === 1);
const l2Wave2 = l2.pads.filter((p) => p.wave === 2);
assert.equal(l2Wave1.length, 2, "Level 2 Wave 1 must have dual targets");
assert.equal(l2Wave2.length, 2, "Level 2 Wave 2 must have dual targets");
assert.ok(
  new Set(l2Wave1.map((p) => p.lane)).size === 2,
  "Level 2 Wave 1 dual targets must span split lanes (outer + inner)"
);

// 2. Collision & 4-orientation gravity resolution checks
const arena = CC.CONST.ARENA;
for (const dir of CC.CONST.GRAVITY_DIRS) {
  const player = { x: arena.cx, y: arena.cy, vx: 0, vy: 0, radius: 15, grounded: false };
  if (dir.id === "DOWN") player.y = arena.y + arena.h;
  if (dir.id === "LEFT") player.x = arena.x;
  if (dir.id === "UP") player.y = arena.y;
  if (dir.id === "RIGHT") player.x = arena.x + arena.w;

  CC.Collision.resolvePlayerCollisions(player, [], arena, dir);
  assert.equal(player.grounded, true, `Player must ground on outer wall when gravity is ${dir.id}`);
}

// 3. Engine progression & 90-degree clockwise gravity shift every 5th action
const noop = () => {};
const mockCtx = new Proxy({}, { get: () => noop });
const mockCanvas = { getContext: () => mockCtx };
const overlaysShown = [];
const mockHud = {
  update: noop,
  hideAllOverlays: noop,
  setMuteLabel: noop,
  showOverlay: (name, details) => overlaysShown.push({ name, details }),
};
const mockSound = new CC.SoundEngine();

const engine = new CC.GameEngine(mockCanvas, mockHud, mockSound);
engine.startNewGame(0);
assert.equal(engine.state, CC.CONST.STATES.PLAYING);
assert.equal(engine.gustsActive, false, "Level 1 must pause gust lulls during initial tutorial pad");

// Lock Level 1 Pad A -> triggers Wave 2 tempo shift & cycling gust lulls
const padA = engine.pads[0];
engine.player.x = padA.x + padA.w / 2;
engine.player.y = padA.y;
for (let i = 0; i < padA.requiredHits; i += 1) {
  engine.metronome.pendulum = 0;
  engine.triggerCrank();
}
assert.equal(padA.locked, true, "Pad A should lock after required on-beat cranks");
assert.equal(engine.gustsActive, true, "Gust lulls must begin cycling after Pad A locks");
assert.equal(engine.metronome.targetBpm, l1.waveTempos[2], "Tempo should shift on Wave 2");

// Lock Pad B & Pad C -> Level 1 Complete
for (const pad of engine.pads.slice(1)) {
  engine.player.x = pad.x + pad.w / 2;
  engine.player.y = pad.y;
  for (let i = 0; i < pad.requiredHits; i += 1) {
    engine.metronome.pendulum = 0;
    engine.triggerCrank();
  }
}
assert.equal(engine.state, CC.CONST.STATES.LEVEL_COMPLETE, "Completing Level 1 pads triggers level_complete");

// 4. Level 2: Verify 90-degree clockwise gravity rotation every 5th action
engine.loadLevel(1);
assert.equal(engine.getGravityDir().id, "DOWN");
const expectedCycle = ["LEFT", "UP", "RIGHT", "DOWN"];
for (const expectedDir of expectedCycle) {
  for (let a = 0; a < 4; a += 1) {
    engine.registerAction();
    assert.notEqual(engine.getGravityDir().id, expectedDir, "Gravity should only shift on the 5th action");
  }
  engine.registerAction();
  assert.equal(engine.getGravityDir().id, expectedDir, `5th action must rotate gravity CW to ${expectedDir}`);
}

// Complete Level 2 dual targets -> WIN
for (const pad of engine.pads) {
  engine.player.x = pad.x + pad.w / 2;
  engine.player.y = pad.y + pad.h / 2;
  for (let i = 0; i < pad.requiredHits; i += 1) {
    engine.metronome.pendulum = 0;
    engine.triggerCrank();
  }
}
assert.equal(engine.state, CC.CONST.STATES.WIN, "Locking all Level 2 dual targets triggers WIN");
assert.ok(engine.score > 0, "Win state must accumulate score");

// 5. Lose states & instant restart
engine.loadLevel(1);
engine.gustPressure = 99.9;
for (let i = 0; i < 4; i += 1) engine.update(0.05);
assert.equal(engine.state, CC.CONST.STATES.LOSE, "100% gust lull pressure triggers LOSE");
assert.equal(overlaysShown.at(-1).name, "lose");

engine.restartCurrentLevel();
assert.equal(engine.state, CC.CONST.STATES.PLAYING, "Instant restart restores PLAYING state");
assert.equal(engine.gustPressure, 0, "Instant restart resets gust pressure");

engine.timeRemaining = 0.04;
engine.update(0.05);
assert.equal(engine.state, CC.CONST.STATES.LOSE, "Timer expiration triggers LOSE");

// 6. Verify root portal link page references both games
const portalHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert.ok(portalHtml.includes("./games/cadence-crank/index.html"), "Portal must link to Cadence Crank");
assert.ok(portalHtml.includes("./games/final-coordinates/index.html"), "Portal must link to Final Coordinates");

console.log("All Cadence Crank verification checks passed!");
