// A tiny seeded RNG (mulberry32) so a screenshot scene staged from a seed
// always plays out the same way, and every run of the game is reproducible.
export function makeSeededRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random integer in [min, max] from the seeded stream. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** A random pick from an array, from the seeded stream. */
export function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
