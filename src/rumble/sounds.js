// The sounds at the table. Notes are given by their pitch in Hz.

import { playNoise, playNote } from "../sound/synth.js";

const WIN = [392, 494, 587, 784, 988];

/** A tune for each tier: a rarer answer gets more of these. */
const RIGHT = [330, 415, 494, 587, 784];

/** Plays notes one after the other, `step` seconds apart. */
function playTune(pitches, { at = 0, step, ...note }) {
  pitches.forEach((pitch, i) => playNote(pitch, { at: at + i * step, ...note }));
}

export function start() {
  playNote(330, { length: 0.1, volume: 0.15 });
  playNote(494, { at: 0.12, length: 0.2, volume: 0.15 });
}

export const right = (tier) =>
  playTune(RIGHT.slice(0, tier + 1), { step: 0.07, length: 0.22, volume: 0.18 });

/** A bar is full. It comes right after the tune for the answer. */
export const gain = () =>
  playTune([523, 659, 784, 1047], {
    at: 0.25,
    step: 0.08,
    length: 0.3,
    volume: 0.16,
    wave: "sine",
  });

export const wrong = () => playNote(165, { length: 0.16, wave: "square", slideTo: 130 });

export function yourTurn() {
  playNote(523, { length: 0.1, volume: 0.16 });
  playNote(784, { at: 0.09, length: 0.2, volume: 0.16 });
}

/** He draws a breath, snaps, and chews. */
export function bite() {
  playNote(300, { length: 0.3, volume: 0.14, wave: "sawtooth", slideTo: 700 });
  playNote(90, { at: 0.4, length: 0.25, volume: 0.5, wave: "sine", slideTo: 45 });
  playNoise(500, { at: 0.4, length: 0.12, volume: 1.2 });
  for (let i = 1; i < 5; i++) {
    playNoise(900, { at: 0.4 + i * 0.27, length: 0.12, volume: 0.5 });
  }
}

/** Somebody's last bite. */
export const out = () =>
  playTune([392, 330, 262, 196], { at: 0.9, step: 0.14, length: 0.3, volume: 0.16 });

export function win() {
  playTune(WIN, { step: 0.12, length: 0.5, volume: 0.17 });
  const octaveLower = WIN.map((pitch) => pitch / 2);
  playTune(octaveLower, { step: 0.12, length: 0.5, volume: 0.1 });
}

/** Somebody else won. */
export const gameOver = () => playNote(262, { length: 0.5, volume: 0.15 });

let nextBeat = 0;

/** A heartbeat while the rat is close to biting. It gets quicker as he opens his mouth. */
export function updateHeartbeat(now, hunger) {
  if (hunger <= 0.55 || now < nextBeat) return;
  nextBeat = now + 950 - hunger * 520;
  playNote(76, { length: 0.11, volume: 0.5, wave: "sine", slideTo: 48 });
  playNote(64, { at: 0.15, length: 0.12, volume: 0.35, wave: "sine", slideTo: 42 });
}
