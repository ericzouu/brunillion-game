import assert from "node:assert/strict";
import { mock, test } from "node:test";

import { open, openBrowser, pass, reply } from "./browser.js";
import { COLORS, SHAPES } from "./examples.js";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const MIDNIGHT = Date.parse("2026-12-17T00:00:00-05:00"); // when day 1 begins

/** What the server answers for a day, with headers that say when. */
const dayAt = (day, date) =>
  reply({ day, perDay: 2, prompts: [COLORS, SHAPES] }, { date: new Date(date).toUTCString() });

/** What a server answers on days 0 and 1, when its clock is this many ms ahead of the computer's. */
const serverAhead = (ms) => (address) => {
  const time = Date.now() + ms;
  if (address.endsWith("?clock")) return reply({ now: time });
  return dayAt(time < MIDNIGHT ? 0 : 1, time);
};

test("today's prompts arrive at the start, and new ones at midnight", async () => {
  const requests = openBrowser({ time: "2026-12-16T23:59:50-05:00", answer: serverAhead(0) });
  const prompts = await open("services/prompts.js");
  assert.equal(prompts.currentSet, null);
  assert.equal(prompts.today(), 0); // known before they're here

  prompts.checkForNewSet();
  await pass(5, prompts.checkForNewSet);
  assert.equal(prompts.currentSet.day, 0);
  assert.equal(prompts.timeUntilNextSet(), "1m");
  assert.equal(requests.length, 1);

  await pass(7, prompts.checkForNewSet);
  assert.equal(prompts.currentSet.date, "2026-12-17");
  assert.equal(prompts.timeUntilNextSet(), "24h 0m");
  assert.equal(requests.length, 2);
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

test("yesterday's prompts don't count when a computer wakes up without a connection", async () => {
  let isOffline = false;
  openBrowser({
    time: "2026-12-16T20:00:00-05:00",
    answer(address) {
      if (isOffline) throw new TypeError("No connection");
      return serverAhead(0)(address);
    },
  });
  const prompts = await open("services/prompts.js");
  prompts.checkForNewSet();
  await pass(1, prompts.checkForNewSet);
  assert.equal(prompts.hasToday(), true);

  isOffline = true;
  mock.timers.tick(12 * HOUR);
  assert.equal(prompts.today(), 1);
  await pass(10, prompts.checkForNewSet);
  assert.equal(prompts.hasToday(), false);
  assert.equal(prompts.hasFailed(), true);
  assert.equal(prompts.timeUntilNextSet(), "0m");

  isOffline = false;
  prompts.tryAgain(); // the button was pressed
  await pass(0);
  assert.equal(prompts.hasToday(), true);
  assert.equal(prompts.currentSet.day, 1);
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
  assert.equal(prompts.currentSet.day, 0);
  // without "no-store", browsers would hold the second one back while the first one hangs
  const asked = requests.map(({ cache }) => cache);
  assert.deepEqual(asked, ["no-store", "no-store"]);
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
    answer: serverAhead(-72 * HOUR),
  });
  const prompts = await open("services/prompts.js");
  prompts.checkForNewSet();
  await pass(40, prompts.checkForNewSet);
  assert.equal(prompts.today(), 0);
  assert.equal(prompts.timeUntilNextSet(), "12h 0m");
  assert.deepEqual(
    requests.map(({ address }) => address),
    ["/api/today", "/api/today?clock"],
  );
});

test("around midnight, a clock that's a minute off gets the right day too", async () => {
  const clocks = [
    { time: "2026-12-17T00:00:30-05:00", ahead: -MINUTE, day: 0, left: "1m" },
    { time: "2026-12-16T23:59:30-05:00", ahead: MINUTE, day: 1, left: "24h 0m" },
  ];
  for (const { time, ahead, day, left } of clocks) {
    const requests = openBrowser({ time, answer: serverAhead(ahead) });
    const prompts = await open("services/prompts.js");
    prompts.checkForNewSet();
    await pass(10, prompts.checkForNewSet);
    assert.equal(prompts.today(), day);
    assert.equal(prompts.hasToday(), true);
    assert.equal(prompts.timeUntilNextSet(), left);
    assert.equal(requests.length, 2); // for the prompts and the time
  }
});
