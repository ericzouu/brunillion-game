import assert from "node:assert/strict";
import { test } from "node:test";

import { open, openBrowser, pass, reply, settle } from "./browser.js";

test("a wrong password for another day brings today's prompts", async () => {
  const requests = openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    page: "https://www.brunillion.io/?test&day=5",
    answer(address) {
      if (address.includes("day=5")) return reply("Preview password needed", { status: 401 });
      return reply({ day: 0, perDay: 0, prompts: [] }, { date: new Date().toUTCString() });
    },
  });
  Object.assign(globalThis, { alert() {}, window: { prompt: () => "a guess" } });

  const prompts = await open("services/prompts.js");
  prompts.checkForNewSet();
  await pass(3, prompts.checkForNewSet);
  const asked = requests.map(({ address }) => address);
  assert.deepEqual(asked, ["/api/today?day=5", "/api/today"]);
  assert.equal(prompts.currentSet.day, 0);
});

test("a run with the test tools isn't sent", async () => {
  const requests = openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    page: "https://www.brunillion.io/?test",
    answer: () => reply("ok"),
  });
  const runs = await open("services/runs.js");
  runs.hold({ date: "2026-12-16", score: 410, answers: [] });
  runs.release("Ada");
  await settle();
  assert.deepEqual(requests, []);
  assert.equal(runs.heldDate(), null);
});

test("test runs leave the player's own alone", async () => {
  openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    page: "https://www.brunillion.io/?test",
    answer: () => reply("ok"),
  });
  const own = ["brunillion-run", "brunillion-done", "brunillion-held"];
  for (const key of own) localStorage.setItem(key, "the player's own");

  const progress = await open("services/progress.js");
  const runs = await open("services/runs.js");
  progress.savePlace({ day: 0, round: 1, points: 10, log: [{}] });
  progress.saveFinished({ day: 0, points: 10, log: [{}], name: "" });
  runs.hold({ date: "2026-12-16", score: 10, answers: [] });
  runs.release();
  progress.forgetToday();
  for (const key of own) assert.equal(localStorage.getItem(key), "the player's own");
});
