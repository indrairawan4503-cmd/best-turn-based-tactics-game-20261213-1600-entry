// Emberfall Vanguard — units.js
// One job: units — creating them from the class table, the three player
// abilities (Guard / Mark / Ignite), and resolving an attack with its
// damage preview, hit chance, cover and ridge rules.

import {
  CLASSES, DEPLOY_PLAYER, DEPLOY_ENEMY,
  BURN_DAMAGE, EMBER_DAMAGE, MARK_BONUS, RIDGE_BONUS,
  GUARD_REDUCTION, COVER_PENALTY,
} from './config.js';
import { isRidge, isEmberfield, isBurning, targetInCover, setBurning } from './world.js';

let nextId = 1;

export function makeUnit(classKey, col, row, displayName) {
  const c = CLASSES[classKey];
  return {
    id: nextId++,
    classKey,
    name: displayName || c.name,
    className: c.name,
    side: c.side,
    col, row,
    hp: c.hp, maxHp: c.hp,
    move: c.move, range: c.range, dmg: c.dmg, hit: c.hit, speed: c.speed,
    color: c.color, dark: c.dark,
    ability: c.ability, abilityName: c.abilityName, blurb: c.blurb,
    alive: true,
    hasMoved: false,
    hasActed: false,
    guarding: false,
    marked: false,
  };
}

export function freshState() {
  nextId = 1;
  const units = [];
  for (const [cls, c, r, name] of DEPLOY_PLAYER) units.push(makeUnit(cls, c, r, name));
  for (const [cls, c, r, name] of DEPLOY_ENEMY) units.push(makeUnit(cls, c, r, name));
  return {
    units,
    round: 1,
    phase: 'player', // 'player' | 'enemy' | 'over'
    burning: new Map(),
    log: ['The ember horde pours through the burning pass. Hold the ridge!'],
    winner: null, // 'player' | 'enemy'
    selectedId: null,
    lastAttack: null, // {attacker, target, dmg, hit, chance, reason} for the feedback line
    floaters: [], // {col,row,text,color,ttl} damage numbers drawn on the board
  };
}

// Turn order: fastest first; ties go to the player's side, then by id.
export function turnOrder(state) {
  return [...state.units]
    .filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || (a.side === 'player' ? -1 : 1) || a.id - b.id);
}

// Is a unit adjacent to a guarding Bladewarden ally? Those allies take less damage.
export function shieldedByGuard(state, unit) {
  return state.units.some(
    (u) => u.alive && u.side === unit.side && u.guarding && u.id !== unit.id
      && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) === 1,
  );
}

// The full damage preview for attacker -> target, before the dice roll.
// Returns {dmg, chance, blocked, reason} — blocked when a wall sits in the way.
export function previewAttack(state, attacker, target) {
  const dist = Math.abs(target.col - attacker.col) + Math.abs(target.row - attacker.row);
  if (dist > attacker.range) return { dmg: 0, chance: 0, blocked: true, reason: 'Out of range' };
  let dmg = attacker.dmg;
  let chance = attacker.hit;
  let reason = '';
  if (isRidge(attacker.col, attacker.row)) {
    dmg += RIDGE_BONUS;
    reason = 'High ridge +1 dmg';
  }
  if (target.marked) {
    dmg += MARK_BONUS;
    reason = reason ? `${reason} · Marked +2 dmg` : 'Marked +2 dmg';
  }
  if (attacker.range > 1 && targetInCover(target.col, target.row)) {
    chance -= COVER_PENALTY;
    reason = reason ? `${reason} · Target in full cover` : 'Target in full cover';
  }
  if (target.guarding) {
    dmg = Math.max(1, dmg - GUARD_REDUCTION);
    reason = reason ? `${reason} · Guard -2 dmg` : 'Guard -2 dmg';
  } else if (shieldedByGuard(state, target)) {
    dmg = Math.max(1, dmg - GUARD_REDUCTION);
    reason = reason ? `${reason} · Shielded by Guard` : 'Shielded by Guard';
  }
  return { dmg, chance: Math.max(5, Math.min(95, chance)), blocked: false, reason };
}

// Resolve one attack. Returns {hit, dmg, reason} and writes the feedback line.
export function resolveAttack(state, rng, attacker, target) {
  const preview = previewAttack(state, attacker, target);
  if (preview.blocked) return { hit: false, dmg: 0, reason: preview.reason };
  const hit = rng() * 100 < preview.chance;
  attacker.hasActed = true;
  attacker.hasMoved = true;
  if (!hit) {
    const why = targetInCover(target.col, target.row) && attacker.range > 1
      ? `Missed — ${target.name} in full cover behind a stone wall (${preview.chance}% hit)`
      : `Missed — ${preview.chance}% hit chance, the shot went wide`;
    state.lastAttack = { attacker: attacker.name, target: target.name, dmg: 0, hit: false, chance: preview.chance, reason: why };
    state.log.push(why);
    state.floaters.push({ col: target.col, row: target.row, text: 'MISS', color: '#c8c8c8', ttl: 60 });
    return { hit: false, dmg: 0, reason: why };
  }
  target.hp -= preview.dmg;
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    target.marked = false;
  }
  const line = `${attacker.name} hits ${target.name} for ${preview.dmg} damage${preview.reason ? ` (${preview.reason})` : ''}${target.alive ? '' : ' — slain!'}`;
  state.lastAttack = { attacker: attacker.name, target: target.name, dmg: preview.dmg, hit: true, chance: preview.chance, reason: line };
  state.log.push(line);
  state.floaters.push({ col: target.col, row: target.row, text: `-${preview.dmg}`, color: '#ffd23e', ttl: 60 });
  return { hit: true, dmg: preview.dmg, reason: line };
}

// --- Abilities ---------------------------------------------------------------

// Bladewarden Guard: stance for the rest of the round. The guarding unit takes
// -2 damage and adjacent allies are shielded for -2 as well.
export function useGuard(state, unit) {
  if (unit.hasActed) return false;
  unit.guarding = true;
  unit.hasActed = true;
  unit.hasMoved = true;
  state.log.push(`${unit.name} takes a Guard Stance — shield raised, allies beside them protected.`);
  return true;
}

// Longbow Mark: pick a visible enemy within range; it takes +2 damage from
// every ally until the end of the round.
export function useMark(state, unit, target) {
  if (unit.hasActed || !target || target.side === unit.side) return false;
  const dist = Math.abs(target.col - unit.col) + Math.abs(target.row - unit.row);
  if (dist > unit.range) return false;
  target.marked = true;
  unit.hasActed = true;
  unit.hasMoved = true;
  state.log.push(`${unit.name} marks ${target.name} — every ally now deals +2 damage to it.`);
  state.floaters.push({ col: target.col, row: target.row, text: 'MARKED', color: '#7ec850', ttl: 70 });
  return true;
}

// Emberchanter Ignite: set an emberfield tile within 3 tiles alight for 2 rounds.
// Units ending a turn on a burning tile take damage.
export function useIgnite(state, unit, col, row) {
  if (unit.hasActed) return false;
  const dist = Math.abs(col - unit.col) + Math.abs(row - unit.row);
  if (dist > 3 || !isEmberfield(col, row) || isBurning(state, col, row)) return false;
  setBurning(state, col, row, 2);
  unit.hasActed = true;
  unit.hasMoved = true;
  state.log.push(`${unit.name} ignites the emberfield at (${col + 1},${row + 1}) — the ground itself burns now.`);
  return true;
}

// End-of-turn hazard damage: emberfields and burning tiles bite units standing on them.
export function applyHazards(state) {
  for (const u of state.units) {
    if (!u.alive) continue;
    let dmg = 0;
    let what = '';
    if (isBurning(state, u.col, u.row)) { dmg = BURN_DAMAGE; what = 'burning ground'; }
    else if (isEmberfield(u.col, u.row)) { dmg = EMBER_DAMAGE; what = 'emberfield'; }
    if (dmg > 0) {
      u.hp -= dmg;
      state.floaters.push({ col: u.col, row: u.row, text: `-${dmg}`, color: '#ff6b35', ttl: 60 });
      if (u.hp <= 0) {
        u.hp = 0; u.alive = false;
        state.log.push(`${u.name} is consumed by the ${what} and falls.`);
      } else {
        state.log.push(`${u.name} takes ${dmg} damage from the ${what}.`);
      }
    }
  }
}

// Clear per-round flags at the start of a new round.
export function newRound(state) {
  state.round += 1;
  for (const u of state.units) {
    u.hasMoved = false;
    u.hasActed = false;
    u.guarding = false;
    u.marked = false;
  }
}

// Who won, if anyone: null while the battle runs.
export function checkWinner(state) {
  const players = state.units.some((u) => u.alive && u.side === 'player');
  const enemies = state.units.some((u) => u.alive && u.side === 'enemy');
  if (!enemies) return 'player';
  if (!players) return 'enemy';
  return null;
}
