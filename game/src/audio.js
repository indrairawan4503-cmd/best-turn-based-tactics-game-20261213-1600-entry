// Emberfall Vanguard — audio.js
// One job: tiny synthesized sound effects through WebAudio only — no audio
// files, no network. A short blip for a move, a thud for a hit, a low buzz
// for a miss, a chime for victory.

let ctx = null;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function blip(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch (e) { /* audio is decoration; never break the game */ }
}

export const sfx = {
  select() { blip(660, 0.07, 'triangle', 0.05); },
  move() { blip(320, 0.12, 'sine', 0.06, 520); },
  hit() { blip(180, 0.18, 'square', 0.07, 90); },
  miss() { blip(140, 0.22, 'sawtooth', 0.05, 90); },
  ability() { blip(520, 0.25, 'triangle', 0.07, 940); },
  turn() { blip(440, 0.1, 'sine', 0.05); blip(587, 0.14, 'sine', 0.05); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.07), i * 110)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'sine', 0.06), i * 130)); },
};
