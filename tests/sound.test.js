// Checks when sounds are made, and when they're left out. The AudioContext is made up: it makes no sound, and its state
// changes when the test says so.

import assert from "node:assert/strict";
import { test } from "node:test";

import { open, openBrowser, pass } from "./browser.js";

/**
 * Opens the game's sounds.
 * @returns two lists that keep growing: everything that was `started`, and every time a volume or a pitch was `set`.
 *   And `browser.audio`, once the game has made an AudioContext
 */
async function openSounds({ hasWebAudio = true } = {}) {
  openBrowser({ time: "2026-12-20T12:00:00-05:00" });
  const started = [];
  const set = [];
  const change = () => set.push("a volume or a pitch");
  const makeSetting = () => ({
    setValueAtTime: change,
    setTargetAtTime: change,
    exponentialRampToValueAtTime: change,
    set value(level) {
      change();
    },
  });
  const makePart = () => ({
    gain: makeSetting(),
    frequency: makeSetting(),
    Q: {},
    connect: (next) => next,
    start: () => started.push("sound"),
    stop() {},
  });

  class PretendContext {
    state = "suspended"; // it takes a moment to start
    sampleRate = 10;
    currentTime = 0;
    createGain = makePart;
    createOscillator = makePart;
    createBiquadFilter = makePart;
    createBufferSource = makePart;
    createDynamicsCompressor = makePart;
    createBuffer = (channels, length) => ({ getChannelData: () => new Float32Array(length) });
    resume = () => (this.state = "running");
    suspend = () => (this.state = "suspended");
    constructor() {
      browser.audio = this;
    }
  }

  const browser = {};
  Object.assign(globalThis, {
    window: globalThis,
    AudioContext: hasWebAudio ? PretendContext : undefined,
  });
  return { synth: await open("sound/synth.js"), browser, started, set };
}

test("the sound can be paused and go on, even if nothing has been pressed yet", async () => {
  const { synth, browser } = await openSounds();
  synth.setPaused(true);
  synth.setPaused(false);
  assert.equal(browser.audio, undefined); // browsers only allow sound after a press

  synth.wake();
  synth.setPaused(true);
  assert.equal(browser.audio.state, "suspended");
  synth.setPaused(false);
  assert.equal(browser.audio.state, "running");
});

test("sounds made during a phone call aren't saved up for later", async () => {
  const { synth, browser, started } = await openSounds();
  synth.wake();
  synth.playNote(440, { length: 1 });
  assert.equal(started.length, 1);

  await pass(5);
  browser.audio.state = "interrupted";
  synth.setPaused(false); // it's told so on every frame
  synth.playNote(440, { length: 1 });
  synth.playNoise(440, { length: 1, volume: 1 });
  assert.equal(started.length, 1);

  synth.wake();
  synth.playNote(440, { length: 1 });
  assert.equal(started.length, 2);
});

test("the hum and the wind aren't set while the sound is stopped", async () => {
  const { browser, set } = await openSounds();
  const synth = await import("../src/sound/synth.js"); // the copy that ambience.js uses
  const { setHum, setWind, startWind } = await import("../src/sound/ambience.js");
  const countInAFrame = () => {
    const before = set.length;
    setHum(1);
    setWind(200);
    return set.length - before;
  };
  synth.wake();
  startWind();
  assert.ok(countInAFrame() > 0);

  await pass(5);
  browser.audio.state = "interrupted";
  assert.equal(countInAFrame(), 0);
});

test("a press brings the sound back if an iPhone couldn't start it after another app", async () => {
  const { synth, browser } = await openSounds();
  synth.wake();

  // Safari remembers a start that failed as one that worked, and so it only tries again after a stop
  let canStart = false;
  let isMarked = false;
  let isHeard = false;
  browser.audio.suspend = () => {
    isMarked = isHeard = false;
    browser.audio.state = "suspended";
  };
  browser.audio.resume = () => {
    if (!isMarked) isHeard = canStart;
    if (isMarked || isHeard) browser.audio.state = "running";
    isMarked = true;
  };
  synth.setPaused(true);
  synth.setPaused(false);
  assert.equal(isHeard, false);

  canStart = true;
  await synth.wake();
  assert.equal(isHeard, true);
});

test("the first sounds count, even though the sound takes a moment to start", async () => {
  const { synth, browser, started } = await openSounds();
  synth.wake();
  browser.audio.state = "suspended"; // still starting
  synth.playNote(440, { length: 1 });
  assert.equal(started.length, 1);

  await pass(2); // it doesn't look like it will
  synth.playNote(440, { length: 1 });
  assert.equal(started.length, 1);
});

test("the first sounds after a pause count too", async () => {
  const { synth, browser, started } = await openSounds();
  synth.wake();
  synth.setPaused(true);
  await pass(60);
  synth.setPaused(false);
  browser.audio.state = "suspended"; // still starting again
  synth.playNote(440, { length: 1 });
  assert.equal(started.length, 1);
});

test("sounds made in a hidden tab aren't saved up, even if the player left right after the first press", async () => {
  const { synth, started } = await openSounds();
  synth.wake();
  synth.setPaused(true);
  synth.playNote(440, { length: 1 });
  assert.equal(started.length, 0);
});

test("the game goes on without sound in a browser that can't make any", async () => {
  const { synth } = await openSounds({ hasWebAudio: false });
  synth.wake();
  synth.playNote(440, { length: 1 });
  synth.playNoise(440, { length: 1, volume: 1 });
  synth.setMuted(true);
  assert.equal(synth.startNoise({ filter: "lowpass", pitch: 130 }), null);
  assert.ok(synth.isMuted());
});
