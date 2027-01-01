// Checks the loop that draws every frame, on a made-up screen. The clock of a run goes by it too.

import assert from "node:assert/strict";
import { test } from "node:test";
import { startLoop } from "../src/lib/time.js";

/** Runs the loop for a second, and returns how many seconds each frame was told had passed. */
function runForASecond({ repaints, isCalm }) {
  let repaint;
  globalThis.requestAnimationFrame = (callback) => (repaint = callback);
  const frames = [];
  startLoop(
    (now, elapsed) => frames.push(elapsed),
    () => isCalm,
  );
  const start = performance.now();
  for (let i = 1; i <= repaints; i++) repaint(start + (i * 1000) / repaints);
  return frames;
}

test("a calm scene is drawn 30 times a second, even on a faster screen, and a moving one at every repaint", () => {
  assert.equal(runForASecond({ repaints: 60, isCalm: true }).length, 30);
  assert.equal(runForASecond({ repaints: 120, isCalm: true }).length, 30);
  assert.equal(runForASecond({ repaints: 120, isCalm: false }).length, 120);
});

test("no time gets lost between calm frames", () => {
  const frames = runForASecond({ repaints: 60, isCalm: true });
  const total = frames.reduce((sum, elapsed) => sum + elapsed, 0);
  assert.ok(Math.abs(total - 1) < 0.01, `${total} seconds instead of 1`);
});
