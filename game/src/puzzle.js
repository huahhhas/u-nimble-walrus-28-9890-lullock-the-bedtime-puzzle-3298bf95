// The puzzle itself: a ring of ember stars around a moon, and one crescent piece
// the player turns slowly and settles. No score, no timer, no fail state — only
// the count of stars settled, which is also how far the night has deepened.

import { CHIME_NOTES, DIAL, DIM, STAR_COUNT, TURN } from './config.js';
import { makeRng, range } from './random.js';

/** The smallest signed angle from `from` to `to`, in (-PI, PI]. */
export function angleDifference(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** A fresh puzzle: the crescent starts at the top, every star waiting. */
export function createPuzzle(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const base = -Math.PI / 2 + (i * Math.PI * 2) / STAR_COUNT;
    stars.push({
      angle: base + range(rng, -0.05, 0.05),
      settled: false,
      glow: 0, // 0..1, eases up while the crescent rests near this star
    });
  }
  // Faint background stars, scattered once per seed; they show as the night deepens.
  const skyStars = [];
  for (let i = 0; i < 90; i += 1) {
    skyStars.push({
      x: range(rng, 20, 1260),
      y: range(rng, 20, 700),
      r: range(rng, 0.7, 2.1),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  return {
    seed,
    stars,
    skyStars,
    angle: -Math.PI / 2, // the crescent's current angle around the dial
    speed: 0, // its current turning speed, eased toward the target speed
    settledCount: 0,
    phase: 'play', // 'play' | 'breath' | 'done'
    settleFlash: 0, // 0..1, the soft pulse right after a star is settled
    chimeIndex: 0,
  };
}

/** The next star still waiting, or null once every star is settled. */
export function nextStar(puzzle) {
  for (const star of puzzle.stars) {
    if (!star.settled) return star;
  }
  return null;
}

/** True when the crescent rests close enough to the next waiting star to settle. */
export function isAligned(puzzle) {
  const star = nextStar(puzzle);
  if (star === null) return false;
  return Math.abs(angleDifference(puzzle.angle, star.angle)) <= TURN.alignTolerance;
}

/** How far the night has deepened, 0 at the first turn, 1 once all stars are settled. */
export function dimProgress(puzzle) {
  return puzzle.settledCount / STAR_COUNT;
}

/** The darkness laid over the scene right now. */
export function currentDim(puzzle) {
  return DIM.overlayStart + (DIM.overlayEnd - DIM.overlayStart) * dimProgress(puzzle);
}

/** The chime note for the next settle, rising one calm step each time. */
export function nextChimeNote(puzzle) {
  return CHIME_NOTES[Math.min(puzzle.chimeIndex, CHIME_NOTES.length - 1)];
}

/**
 * Turn the crescent for `dt` seconds. `direction` is -1, 0 or 1; the speed eases
 * toward the gentle maximum instead of jumping, so turning never feels sudden.
 */
export function turnPuzzle(puzzle, direction, dt) {
  const target = direction * TURN.maxSpeed;
  const step = TURN.accel * dt;
  if (puzzle.speed < target) puzzle.speed = Math.min(target, puzzle.speed + step);
  else if (puzzle.speed > target) puzzle.speed = Math.max(target, puzzle.speed - step);
  puzzle.angle += puzzle.speed * dt;
  const star = nextStar(puzzle);
  for (const s of puzzle.stars) {
    const near = star === s && Math.abs(angleDifference(puzzle.angle, s.angle)) < 0.45;
    s.glow += ((near ? 1 : 0) - s.glow) * Math.min(1, dt * 4);
  }
  if (puzzle.settleFlash > 0) puzzle.settleFlash = Math.max(0, puzzle.settleFlash - dt * 0.8);
}

/**
 * Settle the crescent on the next waiting star. Returns the star, or null when
 * the crescent is not aligned. The last settle moves the session to the breathing cue.
 */
export function settlePuzzle(puzzle) {
  const star = nextStar(puzzle);
  if (star === null || !isAligned(puzzle)) return null;
  star.settled = true;
  star.glow = 1;
  puzzle.settledCount += 1;
  puzzle.chimeIndex += 1;
  puzzle.settleFlash = 1;
  if (puzzle.settledCount >= STAR_COUNT) puzzle.phase = 'breath';
  return star;
}
