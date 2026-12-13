// Emberfall Vanguard — random.js
// One job: the deterministic seeded RNG (mulberry32) every roll in the game uses,
// so the same seed always replays the same battle.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a 1-100 hit check against a percentage chance.
export function rollHit(rng, chance) {
  return rng() * 100 < chance;
}

// Pick an element from an array with the seeded RNG.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
