// Lullock's fixed numbers: the geometry of the moon dial, the gentle turning
// pace, how the night deepens with each settled star, and the breathing cue.
// Nothing here is a score, a timer or a fail state: there are none in Lullock.

/** The canvas is drawn in this logical space and scaled to the window. */
export const VIEW = { width: 1280, height: 720 };

/** How many ember stars ring the moon; settling all of them ends the puzzle. */
export const STAR_COUNT = 8;

/** Centre of the moon dial and the radius the ember stars sit on. */
export const DIAL = { cx: 640, cy: 372, moonRadius: 118, ringRadius: 238, starRadius: 17 };

/** The crescent turns no faster than this, so every turn feels unhurried. */
export const TURN = {
  maxSpeed: 0.55, // radians per second
  accel: 1.4, // radians per second squared, eased in and out
  alignTolerance: 0.14, // radians either side of a star counts as aligned
};

/** The night deepens one step per settled star, from dusk to deep night. */
export const DIM = {
  overlayStart: 0.0, // darkness over the scene at the first turn
  overlayEnd: 0.52, // darkness over the scene once every star is settled
  skyStart: [38, 48, 82], // dusk blue at the start
  skyEnd: [10, 13, 30], // deep night blue at the end
};

/** The closing breathing cue: three slow breaths, in and out. */
export const BREATH = {
  breaths: 3,
  inSeconds: 4,
  outSeconds: 6,
  holdSeconds: 1,
};

/** The soft hum starts here and fades to here as the stars are settled. */
export const HUM = { startGain: 0.085, endGain: 0.012 };

/** One soft chime note per settled star, rising slowly up a calm pentatonic row. */
export const CHIME_NOTES = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99];

/** Warm gold for a settled star, pale blue for one still waiting. */
export const PALETTE = {
  settled: '#f2c879',
  settledGlow: 'rgba(242, 200, 121, 0.55)',
  waiting: '#8fa3c8',
  ready: '#ffe9b8',
  moon: '#f4ead2',
  moonShadow: '#d9cba6',
  text: '#e9e4d6',
  textDim: '#b9bdd0',
};
