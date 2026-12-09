# 2D Games Arcade — niranjanTS6

A collection of single-screen 2D HTML5 Canvas & JavaScript games hosted with a portal link page for instant browser play.

## Play Online (Link Page)

- **Arcade Link Page:** `https://niranjants6.github.io/2d-games/`
- **Cadence Crank:** `https://niranjants6.github.io/2d-games/games/cadence-crank/`
- **Final Coordinates:** `https://niranjants6.github.io/2d-games/games/final-coordinates/`

## Featured New Game: Cadence Crank

**Gameplay Objective:** Master the momentum-crank metronome to match platform cadences to shifting tempos before stalling gust lulls overwhelm the stage.

### Levels
1. **Level 1 — Tutorial Room:**
   - Controlled tutorial room for mastering basic metronome alignment (`Pad A`) while stalling gust lulls are paused.
   - Once calibrated, tempos shift upward and cycling stalling gust lulls activate across `Pad B` and `Pad C`.
2. **Level 2 — Kinetic Sculpture:**
   - Complex dual-target challenge across split lanes (`Outer` and `Inner` sculpture tracks) under tighter metronome timing.
   - Gravity shifts **90° clockwise after every fifth action** (`DOWN → LEFT → UP → RIGHT`).

### Controls & Features
- **Move / Jump:** `W` `A` `S` `D` or Arrow Keys (or Left-Click inside the arena to steer/hop)
- **Crank Metronome:** `Space` / `Enter` / `K`, Left-Click the Crank Dial, or Right-Click
- **Instant Restart:** `R` key or **Restart** button in the HUD
- **Toggle Audio:** `M` key or **SFX** button in the HUD

## Arcade Classic: Final Coordinates

**Gameplay Objective:** Safely combine multiple clues (`ROW`, `COL`, and `RING` distance beacons) across a single-screen 2D grid arena to triangulate and reach the Final Coordinates portal.

### Levels
1. **Level 1 — Calibration (Structured Tutorial):** Direct coordinate band intersections and multi-clue triangulation.
2. **Level 2 — Sector Omega:** Competing patrol drones and alternating telegraphed laser sweeps.

## Verification

Run the automated Node.js verification suites:

```bash
node tests/verify-cadence-crank.mjs
node tests/verify-game.mjs
```
