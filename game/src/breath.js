// The closing breathing cue: three slow breaths, each in for four seconds, a short
// rest, then out for six. The state machine only moves forward; it cannot be
// rushed, skipped or failed.

import { BREATH } from './config.js';

/** A fresh breathing cue, waiting at the start of the first breath in. */
export function createBreath() {
  return {
    phase: 'in', // 'in' | 'hold' | 'out' | 'done'
    t: 0, // seconds inside the current phase
    count: 0, // breaths fully finished
  };
}

/**
 * Advance the cue by `dt` seconds. Returns true the moment the last breath ends.
 * The cue is driven by the same clock as the game, so a slow frame never skips a breath.
 */
export function stepBreath(breath, dt) {
  if (breath.phase === 'done') return true;
  breath.t += dt;
  const limit =
    breath.phase === 'in' ? BREATH.inSeconds : breath.phase === 'hold' ? BREATH.holdSeconds : BREATH.outSeconds;
  if (breath.t < limit) return false;
  breath.t = 0;
  if (breath.phase === 'in') breath.phase = 'hold';
  else if (breath.phase === 'hold') breath.phase = 'out';
  else {
    breath.count += 1;
    breath.phase = breath.count >= BREATH.breaths ? 'done' : 'in';
  }
  return breath.phase === 'done';
}
