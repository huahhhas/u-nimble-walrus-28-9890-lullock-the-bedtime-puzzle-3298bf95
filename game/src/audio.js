// The sound of Lullock, made in code with WebAudio: a soft two-tone hum that
// plays under the whole session and fades as the night deepens, and one gentle
// chime each time a star is settled. No audio files, no network, nothing sudden.

import { HUM } from './config.js';

/** A fresh sound engine; nothing sounds until `start()` runs on a user gesture. */
export function createAudio() {
  return {
    context: null,
    humGain: null,
    humNodes: [],
    started: false,
    muted: false,
  };
}

/** Build the hum after the player begins: two detuned sines through a lowpass filter. */
export function startAudio(audio) {
  if (audio.started) return;
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctx) return;
  const context = new Ctx();
  const humGain = context.createGain();
  humGain.gain.value = 0;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.connect(humGain);
  humGain.connect(context.destination);
  const nodes = [];
  for (const [frequency, gain] of [[110, 0.5], [164.81, 0.32], [220, 0.18]]) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frequency;
    osc.detune.value = frequency === 164.81 ? 4 : -3;
    const voice = context.createGain();
    voice.gain.value = gain;
    osc.connect(voice);
    voice.connect(filter);
    osc.start();
    nodes.push(osc);
  }
  audio.context = context;
  audio.humGain = humGain;
  audio.humNodes = nodes;
  audio.started = true;
  humGain.gain.linearRampToValueAtTime(HUM.startGain, context.currentTime + 2.5);
}

/** Ease the hum toward the level the night's depth calls for. */
export function setHumLevel(audio, progress) {
  if (!audio.started || !audio.context || !audio.humGain) return;
  const level = HUM.startGain + (HUM.endGain - HUM.startGain) * progress;
  audio.humGain.gain.setTargetAtTime(level, audio.context.currentTime, 1.2);
}

/** One soft chime: a sine note with a slow fade, plus its quiet fifth above it. */
export function playChime(audio, frequency) {
  if (!audio.started || !audio.context) return;
  const context = audio.context;
  const now = context.currentTime;
  for (const [note, gain] of [[frequency, 0.16], [frequency * 1.5, 0.05]]) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = note;
    const voice = context.createGain();
    voice.gain.setValueAtTime(0, now);
    voice.gain.linearRampToValueAtTime(gain, now + 0.05);
    voice.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    osc.connect(voice);
    voice.connect(context.destination);
    osc.start(now);
    osc.stop(now + 3.4);
  }
}

/** Let the hum fall away entirely once the breathing cue begins. */
export function quietAudio(audio) {
  if (!audio.started || !audio.context || !audio.humGain) return;
  audio.humGain.gain.setTargetAtTime(0.004, audio.context.currentTime, 2.0);
}
