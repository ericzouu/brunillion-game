// Checks the loop that draws every frame, on a made-up screen. The clock of a run goes by it too.

import assert from "node:assert/strict";
import { test } from "node:test";
import { startLoop, waitForFrame } from "../src/lib/time.js";

/**
 * Runs the loop for a second, and returns how many seconds each frame was told had passed.
 * The tab is hidden until the last repaint if `isHidden` is true.
 */
function runForASecond({ repaints, isCalm, isHidden = false }) {
  let repaint;
  globalThis.requestAnimationFrame = (callback) => (repaint = callback);
  globalThis.document = { hidden: isHidden };
  const frames = [];
  startLoop(
    (now, elapsed) => frames.push(elapsed),
    () => isCalm,
  );
  const start = performance.now();
  for (let i = 1; i <= repaints; i++) {
    if (i === repaints) document.hidden = false;
    repaint(start + (i * 1000) / repaints);
  }
  return frames;
}

test("a calm scene is drawn 30 times a second, even on a faster screen, and a moving one at every repaint", () => {
  assert.equal(runForASecond({ repaints: 60, isCalm: true }).length, 30);
  assert.equal(runForASecond({ repaints: 120, isCalm: true }).length, 30);
  assert.equal(runForASecond({ repaints: 120, isCalm: false }).length, 120);
});

test("waiting for a frame takes until the player is back in the tab", async () => {
  let repaint;
  globalThis.requestAnimationFrame = (callback) => (repaint = callback);
  globalThis.document = { hidden: true };
  let isSeen = false;
  const waiting = waitForFrame().then(() => (isSeen = true));

  repaint(); // some browsers do this now and then in a hidden tab
  await new Promise(setImmediate);
  assert.equal(isSeen, false);

  document.hidden = false;
  repaint();
  await waiting;
});

test("no time gets lost between calm frames", () => {
  const frames = runForASecond({ repaints: 60, isCalm: true });
  const total = frames.reduce((sum, elapsed) => sum + elapsed, 0);
  assert.ok(Math.abs(total - 1) < 0.01, `${total} seconds instead of 1`);
});

test("nothing happens in a hidden tab, but the time still counts once it's back", () => {
  for (const isCalm of [true, false]) {
    const frames = runForASecond({ repaints: 5, isCalm, isHidden: true });
    assert.equal(frames.length, 1);
    assert.ok(Math.abs(frames[0] - 1) < 0.01, `${frames[0]} seconds instead of 1`);
  }
});
