// The instrument behind every sound in the game. It's all made here with the Web Audio API, so there are no
// audio files to load.

import { readText, writeText } from "../lib/storage.js";

const MUTED_KEY = "brunillion-muted";
const VOLUME = 0.5;
const SILENCE = 0.0001; // a volume can't glide to 0

let audio = null; // the AudioContext, once the player has done something. Browsers don't allow sound before that
let startedAt; // when that was, or when it last went on after a pause, in ms
let output; // everything plays through this
let noise; // two seconds of static
let muted = readText(MUTED_KEY) === "1";
let paused = false;

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  writeText(MUTED_KEY, muted ? "1" : "0");
  if (audio) glide(output.gain, muted ? 0 : VOLUME, 0.02);
}

/** Turns the sound on. Call this when the player clicks or presses something. */
export async function wake() {
  if (!window.AudioContext) return; // some browsers can't make sound, and the game works without
  if (!audio) {
    createAudio();
  } else if (audio.state === "suspended") {
    // After a visit to another app, an iPhone can fail to start the sound and still take it for started. Then it only
    // tries again once the sound has been stopped.
    await audio.suspend();
  }
  if (audio.state !== "running") audio.resume(); // iPhones also interrupt it for phone calls
}

/** Stops every sound where it is, or lets them go on. */
export function setPaused(value) {
  if (!audio || paused === value) return;
  paused = value;
  if (paused) {
    audio.suspend();
  } else {
    audio.resume();
    startedAt = performance.now();
  }
}

function createAudio() {
  audio = new AudioContext();
  startedAt = performance.now();
  output = createGain(muted ? 0 : VOLUME);
  output.connect(audio.createDynamicsCompressor()).connect(audio.destination);

  noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

function createGain(value) {
  const gain = audio.createGain();
  gain.gain.value = value;
  return gain;
}

/**
 * Whether a sound made now can be heard now. While the sound is stopped, by a phone call for example, its clock stands
 * still, and everything made in the meantime would play at once afterwards. It takes a moment to start, so the first
 * second counts too.
 */
export const canPlay = () =>
  audio && !paused && (audio.state === "running" || performance.now() - startedAt < 1000);

/** Moves a setting, like a volume or a pitch, smoothly to a new value. `time` is in seconds. */
export function glide(setting, value, time) {
  setting.setTargetAtTime(value, audio.currentTime, time);
}

/**
 * Plays one note.
 * @param {number} pitch in Hz
 * @param {object} note
 * @param {number} [note.at] seconds from now
 * @param {number} note.length seconds
 * @param {number} [note.volume] from 0 to 1
 * @param {OscillatorType} [note.wave]
 * @param {number} [note.slideTo] the pitch it ends on
 */
export function playNote(
  pitch,
  { at = 0, length, volume = 0.2, wave = "triangle", slideTo = pitch },
) {
  if (!canPlay()) return;
  const start = audio.currentTime + at;
  const end = start + length;

  const oscillator = audio.createOscillator();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(pitch, start);
  oscillator.frequency.exponentialRampToValueAtTime(slideTo, end);

  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(SILENCE, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

  oscillator.connect(envelope).connect(output);
  oscillator.start(start);
  oscillator.stop(end + 0.02);
}

/**
 * Plays a short burst of static, like a scrape.
 * @param {number} tone the pitch it's centered on, in Hz
 * @param {object} burst
 * @param {number} [burst.at] seconds from now
 * @param {number} burst.length seconds
 * @param {number} burst.volume from 0 to 1
 */
export function playNoise(tone, { at = 0, length, volume }) {
  if (!canPlay()) return;
  const start = audio.currentTime + at;
  const end = start + length;

  const source = audio.createBufferSource();
  source.buffer = noise;

  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(volume, start);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

  source
    .connect(createFilter("bandpass", tone, 0.9))
    .connect(envelope)
    .connect(output);
  source.start(start, Math.random()); // from a random place in the static, so no two are the same
  source.stop(end + 0.02);
}

function createFilter(type, frequency, sharpness) {
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = sharpness;
  return filter;
}

/** A volume control for a group of sounds, or null if there's no sound yet. */
export function createBus() {
  if (!audio) return null;
  const bus = createGain(1);
  bus.connect(output);
  return bus;
}

/**
 * Starts filtered static that keeps playing, or gives null if there's no sound yet.
 * It's silent until its `volume` is turned up. `volume` and `pitch` can be moved with `glide`.
 */
export function startNoise({ filter, pitch, sharpness = 1, bus = output }) {
  if (!audio) return null;
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const tone = createFilter(filter, pitch, sharpness);
  source.connect(tone);
  return startVoice(source, tone, tone.frequency, bus);
}

/** Starts a low note that keeps playing. It works like `startNoise`. */
export function startDrone({ pitch, bus = output }) {
  if (!audio) return null;
  const oscillator = audio.createOscillator();
  oscillator.type = "triangle";
  oscillator.frequency.value = pitch;
  return startVoice(oscillator, oscillator, oscillator.frequency, bus);
}

function startVoice(source, lastNode, pitch, bus) {
  const gain = createGain(0);
  lastNode.connect(gain).connect(bus);
  source.start();
  const stopAfter = (seconds) => source.stop(audio.currentTime + seconds);
  return { volume: gain.gain, pitch, stopAfter };
}
