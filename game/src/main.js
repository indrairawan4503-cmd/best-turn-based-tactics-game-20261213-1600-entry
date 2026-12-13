// Emberfall Vanguard — main.js
// One job: the game loop and the turn state machine — selection, movement,
// attacks, abilities, the enemy phase, win/lose detection and restart.
// It wires render.js, input.js, units.js, ai.js and audio.js together.

import { SEED } from './config.js';
import { makeRng } from './random.js';
import { moveRange, attackableTargets, findPath, isBurning } from './world.js';
import {
  freshState, turnOrder, previewAttack, resolveAttack,
  useGuard, useMark, useIgnite, applyHazards, newRound, checkWinner,
} from './units.js';
import { runEnemyPhase } from './ai.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const rng = makeRng(SEED);
let state = freshState();

const ui = {
  frame: 0,
  selected: null,
  moveTiles: null,
  attackTiles: null,
  hoverTarget: null,
  preview: null,
  abilityMode: null, // null | 'mark' | 'ignite'
};

function refreshSelection() {
  const u = ui.selected;
  if (!u || !u.alive || u.hasMoved) {
    ui.moveTiles = null;
    ui.attackTiles = null;
    return;
  }
  ui.moveTiles = u.hasMoved ? new Map() : moveRange(state, u.col, u.row, u.move);
  ui.attackTiles = u.hasActed ? [] : attackableTargets(state, u);
}

function select(unit) {
  if (!unit || unit.side !== 'player' || !unit.alive) return;
  ui.selected = unit;
  ui.abilityMode = null;
  refreshSelection();
  sfx.select();
}

function deselect() {
  ui.selected = null;
  ui.moveTiles = null;
  ui.attackTiles = null;
  ui.preview = null;
  ui.hoverTarget = null;
  ui.abilityMode = null;
}

function unitAt(col, row) {
  return state.units.find((u) => u.alive && u.col === col && u.row === row) || null;
}

function cycleUnit(dir) {
  if (state.phase !== 'player' || state.winner) return;
  const ready = state.units.filter((u) => u.alive && u.side === 'player' && !u.hasActed);
  if (ready.length === 0) return;
  const cur = ready.indexOf(ui.selected);
  const next = ready[(cur + dir + ready.length) % ready.length];
  select(next);
}

function endPlayerTurn() {
  if (state.phase !== 'player' || state.winner) return;
  deselect();
  state.phase = 'enemy';
  state.log.push(`— Round ${state.round}: the ember horde moves —`);
  sfx.turn();
  // Enemy phase runs after a short beat so the player sees the phase change.
  setTimeout(() => {
    runEnemyPhase(state, rng);
    applyHazards(state);
    const winner = checkWinner(state);
    if (winner) return endBattle(winner);
    newRound(state);
    state.phase = 'player';
    state.log.push(`— Round ${state.round}: your turn —`);
  }, 450);
}

function endBattle(winner) {
  state.winner = winner;
  state.phase = 'over';
  deselect();
  if (winner === 'player') {
    state.log.push('Victory! The ember horde is broken.');
    sfx.victory();
  } else {
    state.log.push('Defeat. The Vanguard has fallen.');
    sfx.defeat();
  }
}

function restart() {
  state = freshState();
  deselect();
  state.log.push('A new battle begins in the burning pass.');
}

function onTileClick(col, row) {
  if (state.phase !== 'player' || state.winner) return;
  const clicked = unitAt(col, row);

  // Ability targeting first.
  if (ui.abilityMode === 'mark' && ui.selected) {
    if (clicked && clicked.side === 'enemy' && useMark(state, ui.selected, clicked)) {
      sfx.ability();
      ui.abilityMode = null;
      refreshSelection();
      maybeEndCheck();
    }
    return;
  }
  if (ui.abilityMode === 'ignite' && ui.selected) {
    if (useIgnite(state, ui.selected, col, row)) {
      sfx.ability();
      ui.abilityMode = null;
      refreshSelection();
      maybeEndCheck();
    }
    return;
  }

  // Clicking one of your own units selects it.
  if (clicked && clicked.side === 'player') {
    select(clicked);
    return;
  }

  if (!ui.selected) return;
  const sel = ui.selected;

  // Clicking an enemy in attack range attacks it.
  if (clicked && clicked.side === 'enemy') {
    const targets = attackableTargets(state, sel);
    if (targets.includes(clicked)) {
      const wasHit = resolveAttack(state, rng, sel, clicked);
      if (wasHit.hit) sfx.hit(); else sfx.miss();
      deselect();
      maybeEndCheck();
    }
    return;
  }

  // Clicking a blue tile moves there.
  if (ui.moveTiles && ui.moveTiles.has(`${col},${row}`) && !sel.hasMoved) {
    const path = findPath(state, sel.col, sel.row, col, row);
    if (path) {
      sel.col = col;
      sel.row = row;
      sel.hasMoved = true;
      sfx.move();
      // A move onto a burning tile hurts at once; emberfields wait for end of turn.
      if (isBurning(state, col, row)) {
        sel.hp -= 2;
        state.floaters.push({ col, row, text: '-2', color: '#ff6b35', ttl: 60 });
        state.log.push(`${sel.name} steps onto burning ground and takes 2 damage.`);
        if (sel.hp <= 0) { sel.hp = 0; sel.alive = false; }
      }
      refreshSelection();
      maybeEndCheck();
    }
  }
}

function maybeEndCheck() {
  const winner = checkWinner(state);
  if (winner) endBattle(winner);
}

function onHover(x, y) {
  if (state.phase !== 'player' || state.winner) { ui.preview = null; ui.hoverTarget = null; return; }
  const col = Math.floor((x - 24) / 64);
  const row = Math.floor((y - 96) / 64);
  ui.preview = null;
  ui.hoverTarget = null;
  if (col < 0 || row < 0 || col >= 12 || row >= 9) return;
  const hovered = unitAt(col, row);
  if (hovered && hovered.side === 'enemy' && ui.selected && !ui.selected.hasActed) {
    const targets = attackableTargets(state, ui.selected);
    if (targets.includes(hovered)) {
      const p = previewAttack(state, ui.selected, hovered);
      ui.preview = { attacker: ui.selected.name, target: hovered.name, dmg: p.dmg, chance: p.chance, reason: p.reason };
      ui.hoverTarget = hovered;
    }
  }
}

function onAbility() {
  const u = ui.selected;
  if (!u || state.phase !== 'player' || state.winner || u.hasActed) return;
  if (u.ability === 'guard') {
    if (useGuard(state, u)) { sfx.ability(); refreshSelection(); }
  } else if (u.ability === 'mark') {
    ui.abilityMode = 'mark';
    state.log.push(`${u.name}: Mark armed — click an enemy in range.`);
  } else if (u.ability === 'ignite') {
    ui.abilityMode = 'ignite';
    state.log.push(`${u.name}: Ignite armed — click an emberfield within 3 tiles.`);
  }
}

attachInput(canvas, {
  onHover,
  onTileClick,
  onEndTurn: endPlayerTurn,
  onRestart: restart,
  onDeselect: deselect,
  onCycleUnit: cycleUnit,
  onAbility,
  isOver: () => !!state.winner,
});

// Deterministic screenshot scenes (?shot=1..4) run before the first frame.
if (shot) {
  applyShot(state, ui, Number(shot), { select, endPlayerTurn, rng });
  ui.frame = 0;
}

function loop() {
  for (const f of state.floaters) f.ttl -= 1;
  state.floaters = state.floaters.filter((f) => f.ttl > 0);
  drawGame(ctx, state, ui);
  ui.frame += 1;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
