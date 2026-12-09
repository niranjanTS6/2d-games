# 2D Games Arcade — niranjanTS6

A collection of single-screen 2D HTML5 Canvas &amp; JavaScript games hosted with a portal link page for instant browser play.

## Play Online (Link Page)

- **Arcade Link Page:** `https://niranjants6.github.io/2d-games/`
- **Direct Game Link:** `https://niranjants6.github.io/2d-games/games/final-coordinates/`

## Featured Game: Final Coordinates

**Description:** Combine multiple clues to determine a final location.

**Gameplay Objective:** Safely combine multiple clues (`ROW`, `COL`, and `RING` distance beacons) across a single-screen 2D grid arena to triangulate and reach the Final Coordinates portal.

### Levels
1. **Level 1 — Calibration (Structured Tutorial):**
   - Stage 1A introduces direct coordinate band intersections with a gentle patrol drone and dynamic guidance prompts.
   - Stage 1B challenges you to combine multi-row/column bands with a distance ring clue to isolate the unique final tile.
2. **Level 2 — Sector Omega (Competing Hazard Pattern):**
   - Layers patrolling sentinel drones and alternating telegraphed horizontal/vertical laser sweeps over the arena, requiring route adaptation while combining clues.

### Controls &amp; Features
- **Move:** `W` `A` `S` `D` or Arrow Keys
- **Restart Level:** `R` key or **Restart** button in the HUD
- **Toggle Audio:** `M` key or **SFX** button in the HUD
- **HUD State Tracking:** Live level/stage indicator, clues combined (`0/3`), shield integrity, score, countdown timer, and clue decoder strip
- **Win / Lose States:** Full victory summary with time &amp; shield bonuses, plus loss handling for depleted shields or expired time

## Verification

Run the automated Node.js verification suite:

```bash
node tests/verify-game.mjs
```
