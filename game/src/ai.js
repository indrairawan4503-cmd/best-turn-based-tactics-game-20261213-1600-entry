// Emberfall Vanguard — ai.js
// One job: the enemy turn. Each ember horde unit acts on a simple, honest
// heuristic: attack the weakest target in range, otherwise walk toward the
// nearest player unit and attack if it can, then end its turn.

import { moveRange, attackableTargets, findPath } from './world.js';
import { resolveAttack, previewAttack } from './units.js';

// One enemy unit's full turn: move, then attack if possible.
export function takeEnemyTurn(state, rng, unit) {
  if (!unit.alive) return;
  // Already in range? Strike the weakest target it can hit.
  let targets = attackableTargets(state, unit);
  if (targets.length === 0) {
    // Walk toward the nearest living player unit, as far as the move allows.
    const foes = state.units.filter((u) => u.alive && u.side === 'player');
    if (foes.length === 0) return;
    let best = null;
    let bestDist = Infinity;
    for (const foe of foes) {
      const d = Math.abs(foe.col - unit.col) + Math.abs(foe.row - unit.row);
      if (d < bestDist) { bestDist = d; best = foe; }
    }
    const reach = moveRange(state, unit.col, unit.row, unit.move);
    let dest = null;
    let destDist = Infinity;
    for (const key of reach.keys()) {
      const [c, r] = key.split(',').map(Number);
      const d = Math.abs(best.col - c) + Math.abs(best.row - r);
      if (d < destDist) { destDist = d; dest = [c, r]; }
    }
    if (dest) {
      const path = findPath(state, unit.col, unit.row, dest[0], dest[1]);
      if (path && path.length > 1) {
        unit.col = dest[0];
        unit.row = dest[1];
        state.log.push(`${unit.name} stalks toward ${best.name}.`);
      }
    }
    targets = attackableTargets(state, unit);
  }
  if (targets.length > 0) {
    // Weakest first; break ties by the best damage preview.
    targets.sort((a, b) => a.hp - b.hp || previewAttack(state, unit, b).dmg - previewAttack(state, unit, a).dmg);
    resolveAttack(state, rng, unit, targets[0]);
  }
  unit.hasMoved = true;
  unit.hasActed = true;
}

// Run the whole enemy phase, one unit at a time in speed order.
export function runEnemyPhase(state, rng) {
  const foes = state.units
    .filter((u) => u.alive && u.side === 'enemy')
    .sort((a, b) => b.speed - a.speed);
  for (const foe of foes) takeEnemyTurn(state, rng, foe);
}
