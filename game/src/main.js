// Lullock's wiring: the title screen, the slow puzzle, and the breathing cue,
// driven by one animation frame loop. The session is one puzzle only — no score,
// no timer, no fail state — and it ends on three slow breaths, then goodnight.

import { createAudio, playChime, quietAudio, setHumLevel, startAudio } from './audio.js';
import { createBreath, stepBreath } from './breath.js';
import { createInput } from './input.js';
import { createPuzzle, dimProgress, isAligned, nextChimeNote, settlePuzzle, turnPuzzle } from './puzzle.js';
import { drawBreath, drawDone, drawScene, drawTitle, fitCanvas } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;

const audio = createAudio();
const input = createInput(canvas);

let screen = 'title'; // 'title' | 'play' | 'breath' | 'done'
let puzzle = createPuzzle(seed);
let breath = null;
let lastStatus = '';

/** The one-line status screen readers hear when the session changes. */
function announce(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  status.textContent = text;
}

function beginSession() {
  startAudio(audio);
  screen = 'play';
  // The same keypress that began the session must not also settle a star.
  input.settlePressed = false;
  announce(`Lullock. Turn the crescent to the next star and settle it. ${puzzle.settledCount} of 8 stars settled.`);
}

function beginBreath() {
  breath = createBreath();
  screen = 'breath';
  quietAudio(audio);
  announce('All eight stars are settled. Now three slow breaths: breathe in, breathe out.');
}

function settle() {
  const note = nextChimeNote(puzzle);
  const settled = settlePuzzle(puzzle);
  if (settled === null) return;
  playChime(audio, note);
  setHumLevel(audio, dimProgress(puzzle));
  if (puzzle.phase === 'breath') beginBreath();
  else {
    announce(
      `Star settled. ${puzzle.settledCount} of 8 stars settled. The room grows a little darker and the hum a little quieter.`,
    );
  }
}

function restart() {
  puzzle = createPuzzle(seed);
  breath = null;
  screen = 'title';
  lastStatus = '';
  announce('Lullock. A fresh night, ready when you are.');
}

// A ?shot= staging parameter sets a scene for screenshots; a real player never sees it.
const shot = params.get('shot');
let shotReady = false;
if (shot) {
  const staged = stageShot(shot, seed);
  screen = staged.screen;
  puzzle = staged.puzzle;
  breath = staged.breath;
  if (screen === 'breath') announce('Breathe in…');
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;

  if (screen === 'title' && input.beginPressed) beginSession();
  input.beginPressed = false;

  if (screen === 'play') {
    // A drag turns the crescent directly; the keys turn it at its gentle pace.
    // Either way the star glow and settle flash still ease through turnPuzzle.
    if (input.dragDelta) {
      puzzle.angle += input.dragDelta;
      input.dragDelta = 0;
    }
    turnPuzzle(puzzle, input.dragging ? 0 : input.turn, dt);
    if (input.settlePressed && isAligned(puzzle)) settle();
  }
  input.settlePressed = false;

  if (screen === 'breath' && breath !== null) {
    if (stepBreath(breath, dt)) {
      screen = 'done';
      announce('Goodnight. The session is over — close your eyes and sleep.');
    }
  }

  if (screen === 'done' && input.restartPressed) restart();
  input.restartPressed = false;

  const ctx = fitCanvas(canvas);
  ctx.clearRect(0, 0, 1280, 720);
  if (screen === 'title') drawTitle(ctx, puzzle, time);
  else if (screen === 'breath' && breath !== null) {
    drawScene(ctx, puzzle, screen, time);
    drawBreath(ctx, breath, time);
  } else if (screen === 'done') drawDone(ctx, time);
  else drawScene(ctx, puzzle, screen, time);

  // Screenshots wait on this flag: it is set once a frame has actually been drawn.
  if (shot && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', () => fitCanvas(canvas));
requestAnimationFrame(frame);
