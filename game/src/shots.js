// Emberfall Vanguard — shots.js
// One job: the four deterministic screenshot scenes (?shot=1..4). Each scene
// is a fixed, hand-placed game state rendered by the game's own renderer —
// no randomness, no animation, so the same URL always gives the same frame.
//
//   1 cover  — mid-battle: move range + attack range + damage preview + turn order
//   2 start  — deployment, round 1, first unit selected
//   3 ability — Emberchanter ignites emberfields; a marked foe stands in the fire
//   4 end    — victory screen after the horde is broken

import { previewAttack } from './units.js';
import { setBurning } from './world.js';

function find(state, name) {
  return state.units.find((u) => u.name === name);
}

function place(state, name, col, row, hp = null) {
  const u = find(state, name);
  u.col = col;
  u.row = row;
  if (hp !== null) u.hp = hp;
  return u;
}

function shotCover(state, ui, helpers) {
  state.round = 3;
  // Vanguard pushes up the pass; the horde holds the ridge line.
  // Serah guards at (4,5) so the burning emberfield at (5,5) stays visible.
  place(state, 'Serah', 4, 5);
  place(state, 'Dain', 4, 6, 12);
  place(state, 'Mira', 5, 7);
  place(state, 'Kess', 6, 6);
  place(state, 'Pyra', 4, 7, 8);
  place(state, 'Ghor', 6, 4, 9);
  place(state, 'Mulk', 7, 5, 11);
  place(state, 'Vex', 8, 3);
  place(state, 'Zira', 8, 5, 6);
  place(state, 'Flick', 7, 3, 5);
  // The combo in progress: Ghor is marked, Serah is guarding the line.
  const ghor = find(state, 'Ghor');
  ghor.marked = true;
  const serah = find(state, 'Serah');
  serah.guarding = true;
  const dain = find(state, 'Dain');
  dain.hasActed = true;
  dain.hasMoved = true;
  // A burning emberfield from Pyra's earlier Ignite.
  setBurning(state, 5, 5, 2);
  state.log.push('Round 3 — Mira marks Ghor: every ally deals +2 to him.');
  state.log.push('Serah holds Guard Stance on the ridge line.');
  state.log.push('Pyra set the emberfield alight — the ground burns.');
  // Select the Longbow so her move (blue) and attack (red) ranges show,
  // and preview her shot on the marked brute.
  const mira = find(state, 'Mira');
  helpers.select(mira);
  const p = previewAttack(state, mira, ghor);
  ui.preview = { attacker: 'Mira', target: 'Ghor', dmg: p.dmg, chance: p.chance, reason: p.reason };
  ui.hoverTarget = ghor;
}

function shotStart(state, ui, helpers) {
  state.round = 1;
  state.log.push('Round 1 — your turn. Click a Vanguard unit to command it.');
  helpers.select(find(state, 'Serah'));
}

function shotAbility(state, ui, helpers) {
  state.round = 2;
  place(state, 'Pyra', 4, 6);
  place(state, 'Serah', 3, 5);
  place(state, 'Mira', 2, 7);
  place(state, 'Dain', 3, 7, 13);
  place(state, 'Kess', 5, 7);
  place(state, 'Ghor', 6, 5, 10);
  place(state, 'Mulk', 6, 6, 8);
  place(state, 'Vex', 8, 3, 6);
  place(state, 'Zira', 7, 4);
  place(state, 'Flick', 8, 5, 4);
  // Pyra's Ignite: two emberfields alight, Mulk caught standing in the fire.
  setBurning(state, 5, 5, 2);
  setBurning(state, 6, 6, 2);
  const mulk = find(state, 'Mulk');
  state.floaters.push({ col: 6, row: 6, text: '-2', color: '#ff6b35', ttl: 60 });
  // Mira's Mark on Vex: the combo — marked foes take +2 from every ally.
  const vex = find(state, 'Vex');
  vex.marked = true;
  const mira = find(state, 'Mira');
  mira.hasActed = true;
  mira.hasMoved = true;
  state.log.push('Pyra ignites the emberfield at (6,6) — the ground itself burns now.');
  state.log.push('Mulk ends its turn in the fire and takes 2 damage.');
  state.log.push('Mira marks Vex — every ally now deals +2 damage to it.');
  const pyra = find(state, 'Pyra');
  helpers.select(pyra);
}

function shotEnd(state, ui, helpers) {
  state.round = 4;
  place(state, 'Serah', 6, 4, 10);
  place(state, 'Dain', 5, 5, 7);
  place(state, 'Mira', 6, 6, 11);
  place(state, 'Kess', 4, 5, 9);
  place(state, 'Pyra', 5, 4, 6);
  for (const name of ['Ghor', 'Mulk', 'Vex', 'Zira', 'Flick']) {
    const u = find(state, name);
    u.alive = false;
    u.hp = 0;
  }
  state.log.push('Round 4 — Kess looses the final arrow. Vex falls.');
  state.log.push('Victory! The ember horde is broken.');
  state.winner = 'player';
  state.phase = 'over';
}

export function applyShot(state, ui, n, helpers) {
  if (n === 1) shotCover(state, ui, helpers);
  else if (n === 2) shotStart(state, ui, helpers);
  else if (n === 3) shotAbility(state, ui, helpers);
  else if (n === 4) shotEnd(state, ui, helpers);
}
