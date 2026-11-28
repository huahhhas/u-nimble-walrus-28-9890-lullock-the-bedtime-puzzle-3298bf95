// The screenshot scenes behind ?shot=start|mid|breath. Each one plays the real
// rules forward from a fresh puzzle for a fixed number of settles, steered by a
// simple autopilot that turns the crescent toward the next star and settles it,
// so every frame is what a real session looks like and the same seed always
// gives the same frame.

import { STAR_COUNT } from './config.js';
import { createPuzzle, isAligned, settlePuzzle, turnPuzzle, angleDifference } from './puzzle.js';
import { createBreath, stepBreath } from './breath.js';

const SAMPLE = 1 / 60;
const MAX_SECONDS = 600;

/** Turn the crescent toward `target` for one step, at the puzzle's own gentle pace. */
function autopilotStep(puzzle, target) {
  const diff = angleDifference(puzzle.angle, target);
  const direction = Math.abs(diff) < 0.02 ? 0 : diff > 0 ? 1 : -1;
  turnPuzzle(puzzle, direction, SAMPLE);
}

/** Play forward until `settles` stars are settled, then return the puzzle. */
function playToSettles(seed, settles) {
  const puzzle = createPuzzle(seed);
  let elapsed = 0;
  while (puzzle.settledCount < settles && elapsed < MAX_SECONDS) {
    const star = puzzle.stars[puzzle.settledCount];
    autopilotStep(puzzle, star.angle);
    if (isAligned(puzzle)) settlePuzzle(puzzle);
    elapsed += SAMPLE;
  }
  return puzzle;
}

/**
 * Set the game to the named scene (start, mid or breath; any other name is start)
 * and return the screen to draw and a breathing cue when the scene needs one.
 */
export function stageShot(name, seed) {
  if (name === 'mid') {
    return { screen: 'play', puzzle: playToSettles(seed, 6), breath: null };
  }
  if (name === 'breath') {
    const puzzle = playToSettles(seed, STAR_COUNT);
    const breath = createBreath();
    // Halfway through the first slow breath in, so the cue reads at a glance.
    for (let t = 0; t < 2; t += SAMPLE) stepBreath(breath, SAMPLE);
    return { screen: 'breath', puzzle, breath };
  }
  // Start: bright dusk, the first star settled so the crescent's job is visible.
  return { screen: 'play', puzzle: playToSettles(seed, 1), breath: null };
}
