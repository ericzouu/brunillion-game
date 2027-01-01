import assert from "node:assert/strict";
import { test } from "node:test";

import { open, openBrowser, pass, reply } from "./browser.js";
import { COLORS, SHAPES } from "./examples.js";

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;

/** What the server answers for a day, with headers that say when. */
const dayAt = (day, date) =>
  reply({ day, perDay: 2, prompts: [COLORS, SHAPES] }, { date: new Date(date).toUTCString() });

test("today's prompts arrive at the start, and new ones at midnight", async () => {
  let day = 0;
  const requests = openBrowser({
    time: "2026-12-16T23:59:50-05:00",
    answer: () => dayAt(day, Date.now()),
  });
  const prompts = await open("services/prompts.js");
  assert.equal(prompts.currentSet, null);
  assert.equal(prompts.currentDay(), 0); // known before they're here

  prompts.checkForNewSet();
  await pass(5, prompts.checkForNewSet);
  assert.equal(prompts.currentSet.day, 0);
  assert.equal(prompts.timeUntilNextSet(), "1m");
  assert.equal(requests.length, 1);

  const old = prompts.currentSet;
  await pass(12, prompts.checkForNewSet);
  assert.equal(prompts.currentSet, old); // the server still has the old ones, and they can be played for now
  assert.equal(prompts.hasFailed(), false);
  assert.equal(prompts.timeUntilNextSet(), "0m");
  day = 1;
  await pass(30, prompts.checkForNewSet);
  assert.equal(prompts.currentSet.date, "2026-12-17");
  assert.equal(prompts.timeUntilNextSet(), "24h 0m");
});

test("it says so when nothing arrives after a few tries, and keeps trying less often", async () => {
  let isDown = true;
  const requests = openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    answer: () => (isDown ? reply("Trouble", { status: 503 }) : dayAt(0, Date.now())),
  });
  const prompts = await open("services/prompts.js");
  let calls = 0;
  prompts.onChange(() => calls++);
  prompts.checkForNewSet();
  await pass(2, prompts.checkForNewSet);
  assert.equal(prompts.hasFailed(), false);
  await pass(3, prompts.checkForNewSet);
  assert.equal(prompts.hasFailed(), true);
  assert.equal(requests.length, 3);
  assert.equal(calls, 3);

  await pass(60, prompts.checkForNewSet);
  assert.equal(requests.length, 5);

  isDown = false;
  prompts.tryAgain(); // the button was pressed
  assert.equal(prompts.hasFailed(), false);
  await pass(0);
  assert.equal(prompts.currentSet.day, 0);
});

test("a request that hangs is given up, and the next one brings the prompts", async () => {
  const hangs = new Promise(() => {});
  const requests = openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    answer: () => (requests.length === 1 ? hangs : dayAt(0, Date.now())),
  });
  const prompts = await open("services/prompts.js");
  prompts.checkForNewSet();
  await pass(10, prompts.checkForNewSet);
  assert.equal(requests.length, 1);
  await pass(10, prompts.checkForNewSet);
  assert.equal(requests.length, 2);
  assert.equal(prompts.currentSet.day, 0);
});

test("a mistake in the prompts can be found in the console", async () => {
  openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    answer: () => reply({ day: 0, perDay: 1, prompts: [{ q: "Name a shape", tier: ["Circle"] }] }),
  });
  const prompts = await open("services/prompts.js");
  await prompts.checkForNewSet();
  const [error] = console.warn.mock.calls[0].arguments;
  assert.ok(error instanceof TypeError);
});

test("a computer with a badly set clock gets the right day", async () => {
  const requests = openBrowser({
    time: "2026-12-19T12:00:00-05:00",
    answer(address) {
      const time = Date.now() - THREE_DAYS;
      return address.endsWith("?clock") ? reply({ now: time }) : dayAt(0, time);
    },
  });
  const prompts = await open("services/prompts.js");
  prompts.checkForNewSet();
  await pass(40, prompts.checkForNewSet);
  assert.equal(prompts.currentDay(), 0);
  assert.equal(prompts.timeUntilNextSet(), "12h 0m");
  assert.deepEqual(
    requests.map(({ address }) => address),
    ["/api/today", "/api/today?clock"],
  );
});
