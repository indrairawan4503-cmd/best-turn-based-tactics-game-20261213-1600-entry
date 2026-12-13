// Emberfall Vanguard — world.js
// One job: the board itself — terrain lookup, passability, move-range flood fill,
// line of sight for ranged shots, and the burning-tile state.

import { COLS, ROWS, MAP } from './config.js';

export function tileAt(col, row) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return '#';
  return MAP[row][col];
}

export function isWall(col, row) {
  const t = tileAt(col, row);
  return t === 'W' || t === '~' || t === '#';
}

export function isRidge(col, row) {
  return tileAt(col, row) === 'R';
}

export function isEmberfield(col, row) {
  return tileAt(col, row) === 'E';
}

export function inBounds(col, row) {
  return col >= 0 && row >= 0 && col < COLS && row < ROWS;
}

// A tile is walkable when it is inside the board, not a wall, and no unit stands on it.
export function walkable(state, col, row) {
  if (!inBounds(col, row) || isWall(col, row)) return false;
  return !state.units.some((u) => u.alive && u.col === col && u.row === row);
}

// Breadth-first flood fill from (col,row) up to `range` steps.
// Returns a Map keyed "col,row" -> steps used.
export function moveRange(state, col, row, range) {
  const seen = new Map();
  const queue = [[col, row, 0]];
  seen.set(`${col},${row}`, 0);
  while (queue.length > 0) {
    const [c, r, d] = queue.shift();
    if (d >= range) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      const key = `${nc},${nr}`;
      if (seen.has(key)) continue;
      if (!walkable(state, nc, nr)) continue;
      seen.set(key, d + 1);
      queue.push([nc, nr, d + 1]);
    }
  }
  seen.delete(`${col},${row}`);
  return seen;
}

// Shortest path (list of tiles) from start to goal, avoiding walls and units
// (the goal tile itself may hold the moving unit's own start). Null when unreachable.
export function findPath(state, fromCol, fromRow, toCol, toRow) {
  const key = (c, r) => `${c},${r}`;
  const prev = new Map();
  const queue = [[fromCol, fromRow]];
  prev.set(key(fromCol, fromRow), null);
  while (queue.length > 0) {
    const [c, r] = queue.shift();
    if (c === toCol && r === toRow) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (prev.has(key(nc, nr))) continue;
      if (!walkable(state, nc, nr) && !(nc === toCol && nr === toRow)) continue;
      prev.set(key(nc, nr), [c, r]);
      queue.push([nc, nr]);
    }
  }
  if (!prev.has(key(toCol, toRow))) return null;
  const path = [];
  let cur = [toCol, toRow];
  while (cur) {
    path.unshift(cur);
    cur = prev.get(key(cur[0], cur[1]));
  }
  return path;
}

// Tiles a unit can attack from its position: every tile within Chebyshev-ish
// Manhattan range that holds a live enemy, with line of sight for ranged units.
export function attackableTargets(state, unit) {
  const out = [];
  for (const foe of state.units) {
    if (!foe.alive || foe.side === unit.side) continue;
    const dist = Math.abs(foe.col - unit.col) + Math.abs(foe.row - unit.row);
    if (dist > unit.range || dist < 1) continue;
    if (unit.range > 1 && !hasLineOfSight(unit.col, unit.row, foe.col, foe.row)) continue;
    out.push(foe);
  }
  return out;
}

// Straight-line sight: a ranged shot is blocked when the segment between the
// two tiles passes through a stone wall tile. Uses a simple DDA walk.
export function hasLineOfSight(c0, r0, c1, r1) {
  const steps = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)) * 2 + 1;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const c = Math.round(c0 + (c1 - c0) * t);
    const r = Math.round(r0 + (r1 - r0) * t);
    if ((c === c0 && r === r0) || (c === c1 && r === r1)) continue;
    if (isWall(c, r)) return false;
  }
  return true;
}

// Is the target hugging a stone wall? Adjacent wall = full cover vs ranged shots.
export function targetInCover(col, row) {
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (tileAt(col + dc, row + dr) === 'W') return true;
  }
  return false;
}

// Burning tiles live on the state: a Map "col,row" -> rounds left.
export function setBurning(state, col, row, rounds = 2) {
  state.burning.set(`${col},${row}`, rounds);
}

export function isBurning(state, col, row) {
  return state.burning.has(`${col},${row}`);
}

export function tickBurning(state) {
  for (const [key, left] of [...state.burning.entries()]) {
    if (left <= 1) state.burning.delete(key);
    else state.burning.set(key, left - 1);
  }
}
