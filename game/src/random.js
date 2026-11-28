// A tiny seeded random source, so the same seed always lays the same night sky:
// the faint background stars and each ember star's small offset from its ring slot.

/** A mulberry32 generator: small, deterministic, and plenty for placing stars. */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) drawn from `rng`. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
