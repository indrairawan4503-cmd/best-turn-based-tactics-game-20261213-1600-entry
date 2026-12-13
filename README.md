# Emberfall Vanguard

[![Best Turn-Based Tactics Game](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/indrairawan4503-cmd/best-turn-based-tactics-game-20261213-1600-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/indrairawan4503-cmd/best-turn-based-tactics-game-20261213-1600-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game: command the Emberfall Vanguard — five heroes holding
a burning mountain pass against the ember horde. A 12×9 grid, three hero classes
with abilities that combine (Guard, Mark, Ignite), terrain that changes the plan
(emberfields, high ridges, stone walls), a turn-order bar, damage previews with
hit chances and miss reasons, and a battle that ends in victory or defeat.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step.

- **Click a unit** to select it — blue tiles are where it can move, red tiles
  are enemies it can attack.
- **Click a blue tile** to move. **Click a red-ringed enemy** to attack.
- **Hover an enemy** in range to preview damage and hit chance before you commit.
- **Press A** to use the selected unit's ability: Bladewarden's Guard Stance,
  Longbow's Mark Target, Emberchanter's Ignite Emberfield.
- **Tab / arrow keys** cycle units, **Space** ends the turn, **Esc** deselects,
  **R** restarts after the battle ends.

## The battle

- **Bladewarden** (melee) — Guard Stance: takes −2 damage and shields adjacent allies.
- **Longbow** (ranged) — Mark Target: a marked foe takes +2 damage from every ally.
- **Emberchanter** (mage) — Ignite: sets an emberfield alight; burning tiles hurt
  units ending their turn there.
- **Terrain** — emberfields burn (1 damage per turn), high ridges grant +1 attack
  damage, stone walls block movement and ranged shots, and a target hugging a
  wall is in full cover (−25% hit chance).
- **The horde** — Cinder Brutes, Ashspitters and Ember Wisps take real turns:
  they close in, pick the weakest target, and attack. Defeat all five to win.

## Files

- `game/src/config.js` — tuning, map layout, unit classes
- `game/src/random.js` — seeded RNG (deterministic battles)
- `game/src/world.js` — grid, terrain, movement, line of sight
- `game/src/units.js` — units, abilities, combat resolution
- `game/src/ai.js` — the ember horde's turns
- `game/src/render.js` — canvas drawing: board, overlays, panels
- `game/src/input.js` — mouse and keyboard input
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=1..4`)
- `game/src/audio.js` — synthesized WebAudio effects
- `game/src/main.js` — game loop and turn state machine
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes the dossier

MIT licensed. Original names, art and code — no commercial game was copied.
