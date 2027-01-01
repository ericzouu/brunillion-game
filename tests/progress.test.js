import assert from "node:assert/strict";
import { test } from "node:test";

import { openBrowser } from "./browser.js";

openBrowser({ time: "2026-12-16T12:00:00-05:00" });
const progress = await import("../src/services/progress.js");

const log = [{ said: "Red", name: "Cub", pts: 10, color: "#b9a894" }];

test("a run can be picked up where it was left, but only on its own day", () => {
  progress.savePlace({ day: 0, round: 1, points: 10, log });
  assert.equal(progress.savedPlace(0).points, 10);
  assert.equal(progress.savedPlace(1), null);
});

test("a finished run is the only thing to go back to", () => {
  progress.savePlace({ day: 0, round: 1, points: 10, log });
  progress.saveFinished({ day: 0, points: 10, log, name: "" });
  assert.equal(progress.savedPlace(0), null);
  assert.equal(progress.finishedRun(0).points, 10);
  assert.equal(progress.finishedRun(1), null);
});

test("only the first run of a day is saved, and an old one never takes the place of today's", () => {
  progress.forgetToday();
  assert.equal(progress.canSave(1, 1), true);
  assert.equal(progress.canSave(0, 1), true);

  progress.savePlace({ day: 1, round: 1, points: 10, log });
  assert.equal(progress.canSave(1, 1), true);
  assert.equal(progress.canSave(0, 1), false);

  progress.saveFinished({ day: 1, points: 10, log, name: "" });
  assert.equal(progress.canSave(1, 1), false);
  assert.equal(progress.canSave(0, 1), false);
});

test("giving yesterday's run a name leaves today's place alone", () => {
  progress.savePlace({ day: 1, round: 1, points: 10, log });
  progress.saveFinished({ day: 0, points: 10, log, name: "Ada" });
  assert.equal(progress.savedPlace(1).points, 10);
});

test("a visit still works when nothing can be saved", () => {
  const blocked = () => {
    throw new Error("Storage is blocked");
  };
  globalThis.localStorage = { getItem: blocked, setItem: blocked, removeItem: blocked };
  assert.equal(progress.finishedRun(0), null);
  progress.saveFinished({ day: 0, points: 10, log, name: "" });
  assert.equal(progress.finishedRun(0).points, 10);
  progress.forgetToday();
  assert.equal(progress.finishedRun(0), null);
});
