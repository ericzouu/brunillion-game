import assert from "node:assert/strict";
import { test } from "node:test";

import { openBrowser, reply, settle } from "./browser.js";

let isDown = false;
const requests = openBrowser({
  time: "2026-12-20T12:00:00-05:00",
  answer(address) {
    const asksForNumbers = address.includes("?");
    if (asksForNumbers) return reply({ v: 1, past: {}, today: {}, scores: {}, top: [] });
    return reply(isDown ? "error" : "ok");
  },
});
const runs = await import("../src/services/runs.js");
const stats = await import("../src/services/stats.js");
stats.follow({ date: "2026-12-20", prompts: [] });

/** What the sheet got since the last look: runs, and questions about the numbers. */
const sent = () =>
  requests.splice(0).map(({ body }) => (body ? `${body.name} ${body.score}` : "numbers"));

test("a finished run waits for a name, and once it's sent the numbers are asked for", async () => {
  runs.hold({ date: "2026-12-20", score: 410, answers: [] });
  await settle();
  assert.equal(runs.heldDate(), "2026-12-20");
  assert.deepEqual(sent(), []);

  runs.release("Ada");
  await settle();
  assert.equal(runs.heldDate(), null);
  assert.deepEqual(sent(), ["Ada 410", "numbers"]);
  runs.release("Ada"); // there's nothing left to send
  await settle();
  assert.deepEqual(sent(), []);
});

test("a run that never got a name is sent without one when the next one ends", async () => {
  runs.hold({ date: "2026-12-20", score: 410, answers: [] });
  runs.hold({ date: "2026-12-21", score: 530, answers: [] });
  await settle();
  assert.deepEqual(sent(), [" 410", "numbers"]);
  assert.equal(runs.heldDate(), "2026-12-21");
  runs.release();
  await settle();
  assert.deepEqual(sent(), [" 530", "numbers"]);
});

test("while the sheet takes nothing, it isn't asked for numbers either", async () => {
  isDown = true;
  runs.hold({ date: "2026-12-20", score: 410, answers: [] });
  runs.release("Ada");
  await settle();
  assert.deepEqual(sent(), ["Ada 410"]);

  isDown = false;
  runs.send();
  await settle();
  assert.deepEqual(sent(), ["Ada 410", "numbers"]);
});
