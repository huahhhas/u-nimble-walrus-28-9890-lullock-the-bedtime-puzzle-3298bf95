// Keyboard and mouse input. The arrow keys (or A and D) turn the crescent at its
// gentle pace; dragging around the dial turns it by hand; Space, Enter or a click
// settles it on a star. Nothing here is fast: holding a key never speeds the turn
// past the puzzle's own calm maximum.

import { DIAL } from './config.js';

/** The input state main.js reads each frame: -1, 0 or 1 turning, plus one-shot actions. */
export function createInput(canvas) {
  const input = {
    turn: 0, // -1 left, 0 still, 1 right
    settlePressed: false, // set once per Space / Enter / click, read then cleared
    beginPressed: false, // set once per click or key on the title screen
    restartPressed: false, // set once per R after the session ends
    dragging: false,
  };
  const keys = new Set();

  function recomputeTurn() {
    const left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    const right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    input.turn = (right ? 1 : 0) - (left ? 1 : 0);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  // The dial angle of a pointer position, so a drag can turn the crescent by hand.
  function pointerAngle(event) {
    const p = canvasPoint(event);
    return Math.atan2(p.y - DIAL.cy, p.x - DIAL.cx);
  }

  let dragLastAngle = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      input.settlePressed = true;
      input.beginPressed = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyR') {
      input.restartPressed = true;
      return;
    }
    keys.add(event.key);
    recomputeTurn();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key);
    recomputeTurn();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    input.turn = 0;
    input.dragging = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    input.dragging = true;
    dragLastAngle = pointerAngle(event);
    input.beginPressed = true;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const now = pointerAngle(event);
    let delta = now - dragLastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    // A drag turns the crescent directly, but never faster than the calm maximum:
    // a fast flick still only moves it a gentle step per frame.
    const maxStep = 0.55 / 60;
    input.dragDelta = Math.max(-maxStep, Math.min(maxStep, delta));
    dragLastAngle = now;
  });
  canvas.addEventListener('pointerup', (event) => {
    input.dragging = false;
    // A tap (not a drag) settles the crescent where it rests.
    if (Math.abs(input.dragDelta ?? 0) < 0.002) input.settlePressed = true;
    input.dragDelta = 0;
  });
  canvas.addEventListener('pointercancel', () => {
    input.dragging = false;
    input.dragDelta = 0;
  });

  return input;
}
