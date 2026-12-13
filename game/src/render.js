// Emberfall Vanguard — render.js
// One job: everything the player sees — the board, terrain, range overlays,
// unit silhouettes, the turn-order bar, the unit card, the battle log and
// the victory / defeat screen. No game logic lives here.

import { TILE, COLS, ROWS, BOARD_X, BOARD_Y } from './config.js';
import { tileAt, isBurning } from './world.js';
import { turnOrder, previewAttack } from './units.js';

const W = 1280;
const H = 800;
const PANEL_X = 816;
const PANEL_W = 440;

function px(col) { return BOARD_X + col * TILE; }
function py(row) { return BOARD_Y + row * TILE; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// --- unit silhouettes: each class reads differently at a glance -------------
function drawUnitShape(ctx, u, cx, cy, r, frame) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = u.color;
  ctx.strokeStyle = u.dark;
  ctx.lineWidth = 3;
  if (u.classKey === 'bladewarden') {
    // Shield: tall rounded plate with a sword slash across it.
    roundRect(ctx, -r * 0.85, -r, r * 1.7, r * 2, 8);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e8f0ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.6); ctx.lineTo(r * 0.5, -r * 0.6); ctx.stroke();
  } else if (u.classKey === 'longbow') {
    // Bow: an arc with a taut string, arrow nocked.
    ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.7, Math.PI * 0.7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f2f7e8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.lineTo(0, r * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.2, 0); ctx.lineTo(r * 1.1, 0); ctx.stroke();
  } else if (u.classKey === 'emberchanter') {
    // Flame: a teardrop with a glowing core.
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.bezierCurveTo(r * 0.9, -r * 0.2, r * 0.7, r * 0.8, 0, r * 0.8);
    ctx.bezierCurveTo(-r * 0.7, r * 0.8, -r * 0.9, -r * 0.2, 0, -r * 1.1);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(0, r * 0.25, r * 0.35, 0, Math.PI * 2); ctx.fill();
  } else if (u.classKey === 'cinderbrute') {
    // Brute: a heavy square slab with two horns.
    ctx.fillRect(-r * 0.9, -r * 0.8, r * 1.8, r * 1.6);
    ctx.strokeRect(-r * 0.9, -r * 0.8, r * 1.8, r * 1.6);
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.6); ctx.lineTo(-r * 1.3, -r * 1.2); ctx.lineTo(-r * 0.4, -r * 0.8);
    ctx.moveTo(r * 0.9, -r * 0.6); ctx.lineTo(r * 1.3, -r * 1.2); ctx.lineTo(r * 0.4, -r * 0.8);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-r * 0.45, -r * 0.25, r * 0.3, r * 0.3);
    ctx.fillRect(r * 0.15, -r * 0.25, r * 0.3, r * 0.3);
  } else if (u.classKey === 'ashspitter') {
    // Spitter: a diamond with a spitting maw.
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b1030';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
  } else {
    // Ember wisp: a small flickering orb with a tail.
    const wob = Math.sin(frame / 12 + u.id) * 2;
    ctx.beginPath(); ctx.arc(wob, 0, r * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(wob, -r * 0.1, r * 0.35, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// --- the board ----------------------------------------------------------------
function drawBoard(ctx, state, ui) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = px(col);
      const y = py(row);
      const t = tileAt(col, row);
      // Base ground: checker of scorched stone.
      ctx.fillStyle = (col + row) % 2 === 0 ? '#2a2f3a' : '#262b34';
      ctx.fillRect(x, y, TILE, TILE);
      if (t === 'E') {
        // Emberfield: glowing cracked ground.
        ctx.fillStyle = '#4a2410';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#ff7a1a';
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 44); ctx.lineTo(x + 26, y + 22); ctx.lineTo(x + 34, y + 40);
        ctx.lineTo(x + 46, y + 18); ctx.lineTo(x + 54, y + 42);
        ctx.stroke();
        ctx.fillStyle = '#ffb347';
        ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('EMBER', x + TILE / 2, y + TILE - 6);
      } else if (t === 'R') {
        // High ridge: raised pale stone with a peak mark.
        ctx.fillStyle = '#4b5568';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#aebfd8';
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 46); ctx.lineTo(x + 32, y + 18); ctx.lineTo(x + 50, y + 46);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#dbe7f5';
        ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('RIDGE +1', x + TILE / 2, y + TILE - 6);
      } else if (t === 'W') {
        // Stone wall: a block that towers over the tile.
        ctx.fillStyle = '#5b6472';
        ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
        ctx.fillStyle = '#7d8898';
        ctx.fillRect(x + 3, y + 3, TILE - 6, 14);
        ctx.strokeStyle = '#333a45'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
        ctx.beginPath(); ctx.moveTo(x + 3, y + 34); ctx.lineTo(x + TILE - 3, y + 34); ctx.stroke();
      } else if (t === '~') {
        ctx.fillStyle = '#1c1f26';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      }
      // Burning overlay: animated flame wash on ignited emberfields.
      if (isBurning(state, col, row)) {
        const flick = 0.45 + 0.15 * Math.sin(ui.frame / 8 + col + row);
        ctx.fillStyle = `rgba(255, 110, 20, ${flick})`;
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#ffe08a';
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('BURNING', x + TILE / 2, y + TILE - 6);
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    }
  }

  // Range overlays: blue move tiles, red attack tiles — translucent, board stays readable.
  if (ui.moveTiles) {
    for (const key of ui.moveTiles.keys()) {
      const [c, r] = key.split(',').map(Number);
      ctx.fillStyle = 'rgba(79, 143, 247, 0.35)';
      ctx.fillRect(px(c) + 2, py(r) + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(140, 190, 255, 0.9)';
      ctx.strokeRect(px(c) + 3.5, py(r) + 3.5, TILE - 7, TILE - 7);
    }
  }
  if (ui.attackTiles) {
    for (const u of ui.attackTiles) {
      ctx.fillStyle = 'rgba(229, 72, 77, 0.4)';
      ctx.fillRect(px(u.col) + 2, py(u.row) + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2;
      ctx.strokeRect(px(u.col) + 3, py(u.row) + 3, TILE - 6, TILE - 6);
    }
  }
  // Hovered / preview target gets a bright ring.
  if (ui.hoverTarget) {
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
    ctx.strokeRect(px(ui.hoverTarget.col) + 4, py(ui.hoverTarget.row) + 4, TILE - 8, TILE - 8);
  }
  // Selected unit gets a white corner frame.
  if (ui.selected) {
    const x = px(ui.selected.col);
    const y = py(ui.selected.row);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    const L = 14;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + TILE, y, -1, 1], [x, y + TILE, 1, -1], [x + TILE, y + TILE, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * L); ctx.stroke();
    }
  }

  // Units.
  for (const u of state.units) {
    if (!u.alive) continue;
    const cx = px(u.col) + TILE / 2;
    const cy = py(u.row) + TILE / 2;
    // Side ring: blue for the Vanguard, red for the horde.
    ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.fillStyle = u.side === 'player' ? 'rgba(79,143,247,0.25)' : 'rgba(229,72,77,0.25)';
    ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? '#4f8ff7' : '#e5484d';
    ctx.lineWidth = 2; ctx.stroke();
    drawUnitShape(ctx, u, cx, cy, 17, ui.frame);
    // Mark + guard badges.
    if (u.marked) {
      text(ctx, '◎', cx + 20, cy - 16, 16, '#7ec850', '800');
    }
    if (u.guarding) {
      // Small drawn shield badge (no emoji: headless fonts may lack it).
      ctx.fillStyle = '#9ecbff';
      ctx.beginPath(); ctx.arc(cx + 22, cy - 20, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'G', cx + 22, cy - 16, 11, '#12233d', '800', 'center');
    }
    // Name + HP bar.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(cx - 26, cy + 20, 52, 16);
    text(ctx, u.name, cx, cy + 31, 10, '#ffffff', '700', 'center');
    ctx.fillStyle = '#20242c';
    ctx.fillRect(cx - 26, cy + 38, 52, 5);
    ctx.fillStyle = u.hp / u.maxHp > 0.5 ? '#5ec85e' : u.hp / u.maxHp > 0.25 ? '#ffb347' : '#e5484d';
    ctx.fillRect(cx - 26, cy + 38, 52 * (u.hp / u.maxHp), 5);
    text(ctx, `${u.hp}/${u.maxHp}`, cx, cy + 52, 9, '#e8e8e8', '700', 'center');
  }

  // Damage floaters.
  for (const f of state.floaters) {
    const alpha = Math.max(0, f.ttl / 60);
    ctx.globalAlpha = alpha;
    text(ctx, f.text, px(f.col) + TILE / 2, py(f.row) + 18 - (60 - f.ttl) * 0.4, 20, f.color, '800', 'center');
    ctx.globalAlpha = 1;
  }
}

// --- side panel ---------------------------------------------------------------
function drawPanel(ctx, state, ui) {
  ctx.fillStyle = '#1d2129';
  ctx.fillRect(PANEL_X, 88, PANEL_W, 592);
  ctx.strokeStyle = '#3a4150'; ctx.lineWidth = 1;
  ctx.strokeRect(PANEL_X + 0.5, 88.5, PANEL_W, 592);

  // Turn order.
  text(ctx, 'TURN ORDER', PANEL_X + 16, 112, 13, '#9aa5b5', '800');
  const order = turnOrder(state);
  order.forEach((u, i) => {
    const y = 130 + i * 24;
    const acted = u.hasActed || u.hasMoved;
    // Highlight the selected unit's row, not the fastest — activation is free.
    ctx.fillStyle = ui.selected && u.id === ui.selected.id ? 'rgba(79,143,247,0.3)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(PANEL_X + 8, y - 15, PANEL_W - 16, 21);
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(PANEL_X + 24, y - 5, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${u.name} — ${u.className}`, PANEL_X + 38, y, 13, acted ? '#7d8590' : '#f0f0f0', '600');
    text(ctx, `${u.hp} HP${acted ? ' · done' : ''}`, PANEL_X + PANEL_W - 16, y, 12, acted ? '#7d8590' : '#c8c8c8', '600', 'right');
  });

  // Selected unit card.
  const cardY = 130 + order.length * 24 + 12;
  ctx.fillStyle = '#262b34';
  ctx.fillRect(PANEL_X + 8, cardY, PANEL_W - 16, 132);
  if (ui.selected) {
    const u = ui.selected;
    text(ctx, `${u.name} · ${u.className}`, PANEL_X + 20, cardY + 22, 15, '#ffffff', '700');
    text(ctx, `HP ${u.hp}/${u.maxHp}   Move ${u.move}   Range ${u.range}   Dmg ${u.dmg}   Hit ${u.hit}%`, PANEL_X + 20, cardY + 44, 12, '#c8c8c8');
    // Wrap the blurb to two lines so it never runs past the panel edge.
    const words = u.blurb.split(' ');
    const lines = [''];
    for (const w of words) {
      const last = lines[lines.length - 1];
      if ((last + ' ' + w).trim().length > 56) lines.push(w);
      else lines[lines.length - 1] = (last + ' ' + w).trim();
    }
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, PANEL_X + 20, cardY + 64 + i * 16, 12, '#9ecbff'));
    const status = u.guarding ? 'Guarding (−2 dmg taken)' : u.marked ? 'MARKED (+2 dmg from allies)' : u.hasActed ? 'Has acted this round' : 'Ready to act';
    text(ctx, status, PANEL_X + 20, cardY + 100, 12, u.guarding ? '#9ecbff' : u.hasActed ? '#7d8590' : '#7ec850', '700');
    text(ctx, `Ability: ${u.abilityName}  [A]`, PANEL_X + 20, cardY + 116, 12, '#ffd23e', '700');
  } else {
    text(ctx, 'Click one of your blue-ringed units to command it.', PANEL_X + 20, cardY + 30, 13, '#9aa5b5');
    text(ctx, 'Blue tiles: move.  Red tiles: attack.  [Tab] cycles units.', PANEL_X + 20, cardY + 54, 12, '#9aa5b5');
    text(ctx, '[Space] ends the turn.  [Esc] deselects.', PANEL_X + 20, cardY + 76, 12, '#9aa5b5');
  }

  // Damage preview.
  const prevY = cardY + 146;
  ctx.fillStyle = '#262b34';
  ctx.fillRect(PANEL_X + 8, prevY, PANEL_W - 16, 56);
  if (ui.preview) {
    const p = ui.preview;
    text(ctx, `DAMAGE PREVIEW — ${p.attacker} → ${p.target}`, PANEL_X + 20, prevY + 22, 13, '#ffd23e', '800');
    text(ctx, `${p.dmg} dmg · ${p.chance}% hit${p.reason ? ` · ${p.reason}` : ''}`, PANEL_X + 20, prevY + 44, 13, '#ffffff', '700');
  } else if (state.lastAttack) {
    const la = state.lastAttack;
    text(ctx, la.hit ? `LAST SHOT: ${la.attacker} hit ${la.target} for ${la.dmg}` : `LAST SHOT: ${la.attacker} missed ${la.target}`, PANEL_X + 20, prevY + 22, 13, la.hit ? '#7ec850' : '#e5484d', '700');
    text(ctx, la.reason, PANEL_X + 20, prevY + 44, 11, '#9aa5b5');
  } else {
    text(ctx, 'Hover an enemy in red range to preview damage.', PANEL_X + 20, prevY + 30, 12, '#9aa5b5');
  }

  // Battle log.
  const logY = prevY + 70;
  text(ctx, 'BATTLE LOG', PANEL_X + 16, logY + 16, 13, '#9aa5b5', '800');
  const lines = state.log.slice(-4);
  lines.forEach((line, i) => {
    text(ctx, line.length > 62 ? line.slice(0, 62) + '…' : line, PANEL_X + 16, logY + 36 + i * 16, 12, i === lines.length - 1 ? '#ffffff' : '#9aa5b5');
  });
}

// --- header, footer, end screen ------------------------------------------------
function drawChrome(ctx, state, ui) {
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, W, 80);
  text(ctx, 'EMBERFALL VANGUARD', 24, 34, 26, '#ffb347', '800');
  text(ctx, 'A turn-based tactics battle in the burning pass', 24, 58, 13, '#9aa5b5');
  const players = state.units.filter((u) => u.alive && u.side === 'player').length;
  const enemies = state.units.filter((u) => u.alive && u.side === 'enemy').length;
  text(ctx, `ROUND ${state.round}  ·  Vanguard ${players} vs Horde ${enemies}`, 800, 34, 16, '#ffffff', '800', 'right');
  text(ctx, state.phase === 'player' ? 'Your turn — command the Vanguard' : state.phase === 'enemy' ? 'The ember horde moves…' : 'Battle over', 800, 58, 13, '#9aa5b5', '600', 'right');
  // End Turn button.
  if (state.phase === 'player') {
    ctx.fillStyle = '#ff9a2e';
    roundRect(ctx, 816, 16, 180, 44, 8); ctx.fill();
    text(ctx, 'END TURN  [Space]', 906, 44, 15, '#1d1503', '800', 'center');
  }
  // Footer hints.
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 690, W, 110);
  text(ctx, 'Click a unit → blue tiles move, red tiles attack · Hover an enemy to preview damage · [Tab] next unit · [A] ability · [Space] end turn · [R] restart', 24, 716, 13, '#9aa5b5');
  text(ctx, 'Terrain: EMBER fields burn (1 dmg/turn) · RIDGE grants +1 attack damage · STONE WALLS block movement and ranged shots · marked foes take +2 from every ally', 24, 740, 13, '#9aa5b5');
  text(ctx, 'Objective: break the ember horde — defeat all 5 enemies. If every Vanguard falls, the pass is lost.', 24, 764, 13, '#7ec850');
}

function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(10, 12, 16, 0.82)';
  ctx.fillRect(0, 0, W, H);
  const win = state.winner === 'player';
  // Centered over the board only, so the side panel stays readable behind it.
  ctx.fillStyle = '#1d2129';
  roundRect(ctx, 108, 220, 600, 330, 14); ctx.fill();
  ctx.strokeStyle = win ? '#7ec850' : '#e5484d'; ctx.lineWidth = 3;
  roundRect(ctx, 108, 220, 600, 330, 14); ctx.stroke();
  text(ctx, win ? 'VICTORY!' : 'DEFEAT', 408, 300, 44, win ? '#7ec850' : '#e5484d', '800', 'center');
  text(ctx, win ? 'The ember horde is broken. The burning pass holds.' : 'The Vanguard has fallen. The pass is lost to the horde.', 408, 340, 16, '#e8e8e8', '600', 'center');
  const players = state.units.filter((u) => u.alive && u.side === 'player').length;
  const enemies = state.units.filter((u) => u.alive && u.side === 'enemy').length;
  text(ctx, `Vanguard standing: ${players} of 5   ·   Horde remaining: ${enemies} of 5`, 408, 380, 15, '#c8c8c8', '600', 'center');
  text(ctx, `Battle ended on round ${state.round}.`, 408, 410, 14, '#9aa5b5', '600', 'center');
  ctx.fillStyle = '#ff9a2e';
  roundRect(ctx, 288, 450, 240, 48, 8); ctx.fill();
  text(ctx, 'PLAY AGAIN  [R]', 408, 481, 16, '#1d1503', '800', 'center');
}

// --- main entry -----------------------------------------------------------------
export function drawGame(ctx, state, ui) {
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, W, H);
  drawChrome(ctx, state, ui);
  drawBoard(ctx, state, ui);
  drawPanel(ctx, state, ui);
  if (state.winner) drawEndScreen(ctx, state);
  // Small "shot" caption for deterministic screenshots is added by shots.js, not here.
}

export function tileFromPixel(x, y) {
  const col = Math.floor((x - BOARD_X) / TILE);
  const row = Math.floor((y - BOARD_Y) / TILE);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}
