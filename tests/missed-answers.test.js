import assert from "node:assert/strict";
import { test } from "node:test";

import { openBrowser } from "./browser.js";

openBrowser({ time: "2026-12-16T12:00:00-05:00" });
const { missedAnswers, saveMissedAnswer } = await import("../src/services/missed-answers.js");

test("counts how often an answer was turned down, and keeps the newest ones", () => {
  for (let i = 0; i < 500; i++) {
    saveMissedAnswer("Name a shape", `Shape ${i}`);
    saveMissedAnswer("Name a shape", " BLOB ");
  }
  const all = missedAnswers();
  assert.equal(all.length, 300);
  assert.deepEqual(all[0], ["Name a shape / blob", 500]);
  const names = all.map(([name]) => name);
  assert.ok(names.includes("Name a shape / shape 499"));
  assert.ok(!names.includes("Name a shape / shape 200"));
});
