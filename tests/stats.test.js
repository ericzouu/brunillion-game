import assert from "node:assert/strict";
import { test } from "node:test";

import { open, openBrowser, pass, reply } from "./browser.js";

const NOON = "2026-12-20T12:00:00-05:00";
const TODAY = "2026-12-20";
const SET = { date: TODAY, prompts: [{ q: "Name a shape", was: "Name any shape" }] };

/** What comes back for a date. `age` is in seconds. */
const numbers = (date, age, more) =>
  reply({
    v: 1,
    date,
    at: Date.now() - age * 1000,
    past: {},
    today: {},
    scores: {},
    top: [],
    ...more,
  });

const isSheet = (address) => address.startsWith("https://script.google.com/");
const askedSheet = (requests) => requests.filter(({ address }) => isSheet(address));

async function openStats(answer) {
  const requests = openBrowser({ time: NOON, answer });
  const stats = await open("services/stats.js");
  return { requests, stats };
}

test("the numbers come from the bank's server, and the sheet is left alone", async () => {
  const { requests, stats } = await openStats(() => numbers(TODAY, 10));
  await stats.refresh(); // it doesn't know yet which day to ask about
  stats.follow(SET);
  await stats.refresh();
  await pass(30);
  assert.equal(stats.counts.date, TODAY);
  assert.deepEqual(
    requests.map(({ address }) => address),
    ["/api/stats"],
  );
});

test("around midnight it asks for the day that's being played", async () => {
  const { stats } = await openStats((address) =>
    numbers(address.includes("date=") ? TODAY : "2026-12-21", 10),
  );
  stats.follow(SET);
  await stats.refresh();
  assert.equal(stats.counts.date, TODAY);
});

test("the sheet is asked when the bank's server can't tell", async () => {
  const noConnection = () => {
    throw new TypeError("No connection");
  };
  const troubles = [
    () => reply("Not found", { status: 404 }), // an older version
    () => reply("The sheet didn't answer", { status: 503 }),
    () => numbers("2026-12-21", 10), // it doesn't know about this day
    noConnection,
  ];
  for (const trouble of troubles) {
    const { requests, stats } = await openStats((address) =>
      isSheet(address)
        ? reply({ v: 1, past: {}, today: {}, scores: { 90: 4 }, top: [] })
        : trouble(),
    );
    stats.follow(SET);
    await stats.refresh();
    assert.equal(stats.counts.scores[90], 4);
    const query = new URL(askedSheet(requests)[0].address).searchParams;
    assert.equal(query.get("date"), TODAY);
    assert.deepEqual(JSON.parse(query.get("prompts")), ["Name a shape", "Name any shape"]);
  }
});

test("it says so when there are no numbers to be had", async () => {
  const { stats } = await openStats(() => reply("Trouble", { status: 503 }));
  let calls = 0;
  stats.onChange(() => calls++);
  stats.follow(SET);
  await stats.refresh();
  assert.equal(stats.failed, true);
  assert.equal(stats.counts, null);
  assert.equal(calls, 1);
});

test("an old copy is used right away, and then asked for again a few times", async () => {
  let age = 7200;
  const { requests, stats } = await openStats(() => numbers(TODAY, age));
  stats.follow(SET);
  await stats.refresh();
  assert.ok(stats.counts);
  await pass(60);
  assert.equal(requests.length, 4); // it stays old, so we give up

  requests.length = 0;
  stats.refresh();
  await pass(1);
  age = 3;
  await pass(60);
  assert.equal(requests.length, 2);
});

test("it asks again a few times if nothing comes, because a computer that wakes up isn't online at once", async () => {
  let isOnline = false;
  const { stats } = await openStats(() => {
    if (!isOnline) throw new TypeError("No connection");
    return numbers(TODAY, 10);
  });
  stats.follow(SET);
  await stats.refresh();
  assert.ok(stats.failed);

  await pass(3);
  isOnline = true;
  await pass(10);
  assert.equal(stats.counts.date, TODAY);
  assert.ok(!stats.failed);
});

test("older numbers never take the place of newer ones", async () => {
  let age = 10;
  const { stats } = await openStats(() => numbers(TODAY, age, { scores: { [age]: 1 } }));
  let calls = 0;
  stats.onChange(() => calls++);
  stats.follow(SET);
  await stats.refresh();
  await stats.refresh(); // the same ones again
  age = 40;
  await stats.refresh();
  assert.deepEqual(stats.counts.scores, { 10: 1 });
  assert.equal(calls, 1); // so there's nothing new to show
  age = 0;
  await stats.refresh();
  assert.deepEqual(stats.counts.scores, { 0: 1 });
});

test("a new day starts without the old one's numbers, even if they arrive late", async () => {
  const { stats } = await openStats(() => numbers(TODAY, 10));
  stats.follow(SET);
  await stats.refresh();
  const late = stats.refresh();
  stats.follow({ date: "2026-12-21", prompts: [] });
  await late;
  assert.equal(stats.counts, null);
});

test("exact numbers come from the sheet, which isn't asked about earlier days again", async () => {
  const past = { "Name a shape": { Circle: 50 } };
  const age = -60; // this computer's clock is a minute slow
  const { requests, stats } = await openStats((address) =>
    isSheet(address)
      ? reply({ v: 1, past: {}, today: {}, scores: { 90: 5 }, top: [] })
      : numbers(TODAY, age, { past }),
  );
  stats.follow(SET);
  await stats.refresh();
  await stats.refreshFromSheet();
  assert.equal(stats.counts.scores[90], 5);
  assert.deepEqual(stats.counts.past, past);
  assert.match(askedSheet(requests)[0].address, /&prompts=%5B%5D$/);
});
