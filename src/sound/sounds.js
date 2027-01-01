// The sound effects. Notes are given by their pitch in Hz.

import { playNoise, playNote } from "./synth.js";

/** The tune for an answer from each tier, from common to rare. */
const TUNES = [
  [262],
  [262, 330],
  [262, 330, 392],
  [262, 330, 392, 494],
  [262, 330, 392, 523, 659, 784],
];

/** The chime for passing each tier's line. They climb. */
const CHIMES = [330, 392, 494, 587, 740];

export function click() {
  playNote(196, { length: 0.07 });
  playNote(294, { at: 0.05, length: 0.1 });
}

/** The answer isn't on the list, or time ran out. */
export function miss() {
  playNote(175, { length: 0.16, volume: 0.25, wave: "square", slideTo: 150 });
  playNote(131, { at: 0.16, length: 0.3, volume: 0.25, wave: "square", slideTo: 98 });
}

export function heartbeat() {
  playNote(78, { length: 0.12, volume: 0.5, wave: "sine", slideTo: 48 });
  playNote(66, { at: 0.17, length: 0.14, volume: 0.38, wave: "sine", slideTo: 42 });
}

/** Bruno strains at his clothes, for a time in seconds. */
export function strain(length) {
  playNote(150, { length, volume: 0.12, wave: "sawtooth", slideTo: 320 });
}

/** They come off. */
export function rip() {
  for (let i = 0; i < 9; i++) {
    playNoise(1500 + i * 260, { at: i * 0.028, length: 0.05, volume: 0.5 });
  }
  playNoise(3200, { at: 0.02, length: 0.34, volume: 0.4 });
  playNote(392, { at: 0.3, length: 0.12 });
  playNote(523, { at: 0.42, length: 0.12 });
  playNote(784, { at: 0.54, length: 0.4 });
}

/** The elevator sets off. */
export function depart() {
  playNote(330, { length: 0.08, volume: 0.16, wave: "square", slideTo: 520 });
  playNoise(700, { at: 0.04, length: 0.16, volume: 0.4 });
  playNote(120, { at: 0.04, length: 0.22, volume: 0.4, wave: "sine", slideTo: 55 });
}

/** It goes past a tier's line. */
export function passLine(tier) {
  const pitch = CHIMES[tier];
  playNote(pitch, { length: 0.42, volume: 0.13, wave: "sine" });
  playNote(pitch * 2, { at: 0.01, length: 0.2, volume: 0.045 });
}

/** It stops with a thud and a bell, and then plays the tier's tune. */
export function arrive(tier) {
  playNote(98, { length: 0.3, volume: 0.6, wave: "sine", slideTo: 46 });
  playNoise(420, { length: 0.1, volume: 0.4 });
  playNote(1175, { at: 0.03, length: 0.5, volume: 0.16, wave: "sine" });
  playNote(880, { at: 0.15, length: 0.6, volume: 0.13, wave: "sine" });

  const tune = TUNES[tier];
  tune.forEach((pitch, i) => {
    const at = 0.08 + i * 0.085;
    const length = i === tune.length - 1 ? 0.7 : 0.2;
    playNote(pitch, { at, length });
    playNote(pitch / 2, { at, length, volume: 0.12, wave: "square" });
  });

  const isBest = tier === TUNES.length - 1;
  if (!isBest) return;
  for (let i = 0; i < 9; i++) {
    const sparkle = 1047 + Math.random() * 1100;
    playNote(sparkle, { at: 0.62 + i * 0.07, length: 0.22, volume: 0.06, wave: "sine" });
  }
}

/** The points run up. `progress` goes from 0 to 1. */
export function countPoints(progress) {
  playNote(600 + progress * 500, { length: 0.03, volume: 0.04, wave: "square" });
}

/** The run is over. It ends on a high note if Bruno reached the basement. */
export function finishRun(reachedBasement) {
  const tune = reachedBasement ? [392, 494, 587, 784] : [392, 330, 294, 262];
  tune.forEach((pitch, i) => {
    playNote(pitch, { at: i * 0.14, length: 0.5, volume: 0.18 });
    playNote(pitch / 2, { at: i * 0.14, length: 0.5, volume: 0.14 });
  });
}
