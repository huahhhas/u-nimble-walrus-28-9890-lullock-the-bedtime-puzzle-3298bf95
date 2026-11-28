// Everything Lullock shows, drawn on one canvas: the dusk sky, the moon dial with
// its ring of ember stars, the crescent the player turns, and the closing
// breathing cue. The palette stays low-contrast and readable as the night deepens.

import { BREATH, DIAL, DIM, PALETTE, STAR_COUNT, VIEW } from './config.js';
import { angleDifference, currentDim, dimProgress, isAligned, nextStar } from './puzzle.js';

/** Blend two rgb colours by `t` (0 = first, 1 = second). */
function mixColor(a, b, t) {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** Fit the 1280x720 scene into the window, letterboxed, and return the scale. */
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
  return ctx;
}

/** The sky: a vertical gradient that slides from dusk blue to deep night. */
function drawSky(ctx, puzzle, time) {
  const dim = dimProgress(puzzle);
  const top = mixColor(DIM.skyStart, DIM.skyEnd, dim);
  const bottom = mixColor([58, 66, 104], [16, 19, 40], dim);
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Faint stars fade in as the night deepens, twinkling very slowly.
  for (const star of puzzle.skyStars) {
    const alpha = 0.12 + 0.55 * dim * (0.7 + 0.3 * Math.sin(time * 0.4 + star.twinkle));
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** A four-point star, the shape every ember star is drawn in. */
function drawStarShape(ctx, x, y, r, rotation) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = rotation + (i * Math.PI) / 4;
    const radius = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** The moon at the dial's centre, soft and low-contrast, with a sleepy face. */
function drawMoon(ctx, puzzle) {
  const dim = dimProgress(puzzle);
  const { cx, cy, moonRadius } = DIAL;
  const glow = ctx.createRadialGradient(cx, cy, moonRadius * 0.4, cx, cy, moonRadius * 2.1);
  glow.addColorStop(0, 'rgba(244, 234, 210, 0.16)');
  glow.addColorStop(1, 'rgba(244, 234, 210, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, moonRadius * 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.globalAlpha = 1 - dim * 0.25;
  ctx.beginPath();
  ctx.arc(cx, cy, moonRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Two closed eyes and a small smile: the moon is asleep, and so will you be.
  ctx.strokeStyle = PALETTE.moonShadow;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const dx of [-38, 38]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy - 8, 16, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy + 34, 22, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

/** The ring of ember stars, each waiting, glowing when near, or settled in gold. */
function drawRing(ctx, puzzle, time) {
  const { cx, cy, ringRadius, starRadius } = DIAL;
  ctx.strokeStyle = 'rgba(233, 228, 214, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  const target = nextStar(puzzle);
  for (const star of puzzle.stars) {
    const x = cx + Math.cos(star.angle) * ringRadius;
    const y = cy + Math.sin(star.angle) * ringRadius;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.9 + star.angle * 3);
    if (star.settled) {
      ctx.save();
      ctx.shadowColor = PALETTE.settledGlow;
      ctx.shadowBlur = 22 + 8 * pulse;
      ctx.fillStyle = PALETTE.settled;
      drawStarShape(ctx, x, y, starRadius + 2, time * 0.05);
      ctx.fill();
      ctx.restore();
    } else {
      const ready = target === star && isAligned(puzzle);
      const glow = star.glow;
      if (glow > 0.03) {
        ctx.save();
        ctx.shadowColor = ready ? PALETTE.ready : 'rgba(180, 200, 240, 0.5)';
        ctx.shadowBlur = 14 + 14 * glow;
        ctx.fillStyle = ready ? PALETTE.ready : PALETTE.waiting;
        ctx.globalAlpha = 0.35 + 0.65 * glow;
        drawStarShape(ctx, x, y, starRadius * (0.8 + 0.25 * glow), time * 0.05);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = PALETTE.waiting;
      ctx.lineWidth = 2;
      drawStarShape(ctx, x, y, starRadius, 0);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

/** The crescent piece the player turns, resting on the ring. */
function drawCrescent(ctx, puzzle) {
  const { cx, cy, ringRadius } = DIAL;
  const x = cx + Math.cos(puzzle.angle) * ringRadius;
  const y = cy + Math.sin(puzzle.angle) * ringRadius;
  const r = 26;
  ctx.save();
  ctx.shadowColor = 'rgba(255, 233, 184, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.ready;
  // One path, two arcs, even-odd fill: the disc minus the offset bite is a crescent,
  // drawn without erasing anything underneath it.
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + 11, y - 6, r * 0.92, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
  // A soft ring marks the crescent's place even where the bite cuts in.
  ctx.strokeStyle = 'rgba(255, 233, 184, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r + 3, 0, Math.PI * 2);
  ctx.stroke();
}

/** The gentle text that frames the session: title, progress, and the one hint. */
function drawText(ctx, puzzle, screen) {
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 34px Georgia, serif';
  ctx.fillText('Lullock', 48, 62);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('a bedtime puzzle — turn the crescent, settle the stars, drift to sleep', 48, 90);
  // Eight small dots, one per star: the only progress the game ever shows.
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const x = 1180 - (STAR_COUNT - 1 - i) * 22;
    ctx.beginPath();
    ctx.arc(x, 52, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < puzzle.settledCount ? PALETTE.settled : 'rgba(185, 189, 208, 0.35)';
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`stars settled · ${puzzle.settledCount} of ${STAR_COUNT}`, 1232, 84);
  if (screen === 'play') {
    ctx.textAlign = 'center';
    ctx.font = '17px Georgia, serif';
    const aligned = isAligned(puzzle);
    ctx.fillStyle = aligned ? PALETTE.ready : PALETTE.textDim;
    ctx.fillText(
      aligned ? 'the star is warm — press Space or click to settle it' : '← → turn the crescent · Space to settle · nothing to hurry for',
      VIEW.width / 2,
      690,
    );
  }
}

/** The full puzzle scene: sky, moon, ring, crescent, text, and the deepening dark. */
export function drawScene(ctx, puzzle, screen, time) {
  drawSky(ctx, puzzle, time);
  drawMoon(ctx, puzzle);
  drawRing(ctx, puzzle, time);
  drawCrescent(ctx, puzzle);
  if (puzzle.settleFlash > 0) {
    ctx.save();
    ctx.globalAlpha = puzzle.settleFlash * 0.25;
    ctx.strokeStyle = PALETTE.settled;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(DIAL.cx, DIAL.cy, DIAL.ringRadius + 30 * (1 - puzzle.settleFlash), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // The night itself: a dark veil that thickens one step per settled star.
  // It lies under the text, so the words stay readable while the scene dims.
  const dim = currentDim(puzzle);
  if (dim > 0) {
    ctx.fillStyle = `rgba(6, 8, 20, ${dim})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawText(ctx, puzzle, screen);
}

/** The title screen: the moon asleep, and one calm invitation to begin. */
export function drawTitle(ctx, puzzle, time) {
  drawSky(ctx, puzzle, time);
  drawMoon(ctx, puzzle);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 64px Georgia, serif';
  ctx.fillText('Lullock', VIEW.width / 2, 210);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('the bedtime puzzle that dims you to sleep', VIEW.width / 2, 248);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.text;
  const breathe = 0.75 + 0.25 * Math.sin(time * 0.8);
  ctx.globalAlpha = breathe;
  ctx.fillText('click, or press Space, to begin the wind-down', VIEW.width / 2, 620);
  ctx.globalAlpha = 1;
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('turn the crescent · settle eight stars · no score, no timer, no hurry', VIEW.width / 2, 652);
}

/** The closing breathing cue, drawn by breath.js's state: a circle that swells and rests. */
export function drawBreath(ctx, breath, time) {
  const progress = breath.phase === 'in' ? breath.t / BREATH.inSeconds : breath.phase === 'out' ? 1 - breath.t / BREATH.outSeconds : breath.phase === 'hold' ? 1 : 0;
  const radius = 70 + 90 * progress;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(8, 10, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = ctx.createRadialGradient(640, 330, 10, 640, 330, radius + 60);
  glow.addColorStop(0, 'rgba(242, 200, 121, 0.28)');
  glow.addColorStop(1, 'rgba(242, 200, 121, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(640, 330, radius + 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ready;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 330, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 40px Georgia, serif';
  ctx.fillText(breath.phase === 'in' ? 'breathe in…' : breath.phase === 'out' ? 'breathe out…' : '…rest…', 640, 342);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`slow breath ${breath.count + 1} of ${BREATH.breaths} — the night is done, and so are you`, 640, 520);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('in through the nose · out slow through the mouth · nothing else to do', 640, 552);
  ctx.restore();
}

/** The goodnight screen after the last breath. */
export function drawDone(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 8, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 54px Georgia, serif';
  ctx.fillText('Goodnight.', VIEW.width / 2, 320);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('eight stars settled · the room is dark · the hum is quiet', VIEW.width / 2, 364);
  const breathe = 0.75 + 0.25 * Math.sin(time * 0.8);
  ctx.globalAlpha = breathe;
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('press R to begin again, or close your eyes and sleep', VIEW.width / 2, 470);
  ctx.restore();
}
