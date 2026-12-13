// Emberfall Vanguard — input.js
// One job: mouse and keyboard input — clicking tiles and units, hovering for
// damage previews, and the keyboard shortcuts. It calls back into main.js
// through the handlers object, so it holds no game state itself.

import { tileFromPixel } from './render.js';

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onHover(x, y);
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    // End Turn button.
    if (x >= 816 && x <= 996 && y >= 16 && y <= 60) {
      handlers.onEndTurn();
      return;
    }
    // Play Again button on the end screen (centered over the board).
    if (handlers.isOver() && x >= 288 && x <= 528 && y >= 450 && y <= 498) {
      handlers.onRestart();
      return;
    }
    const tile = tileFromPixel(x, y);
    if (tile) handlers.onTileClick(tile.col, tile.row);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); handlers.onCycleUnit(e.shiftKey ? -1 : 1); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); handlers.onEndTurn(); }
    else if (e.key === 'Escape') { handlers.onDeselect(); }
    else if (e.key === 'a' || e.key === 'A') { handlers.onAbility(); }
    else if (e.key === 'r' || e.key === 'R') { handlers.onRestart(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      handlers.onCycleUnit(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
}
