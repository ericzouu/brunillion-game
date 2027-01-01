// Ratty Rumble's idea of what time it is on the server.

import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import { ServerClock } from "../src/rumble/server-clock.js";

const AHEAD = 5000; // the server's clock, compared to ours
let now;

beforeEach(() => {
  now = 0;
  mock.restoreAll();
  mock.method(performance, "now", () => now);
});

/** A message arrives this many ms after the server sent it. */
function hear(clock, delay, isNewLine = false) {
  now += 1000;
  clock.hear(now - delay + AHEAD, isNewLine);
}

test("the quickest message is the one to go by", () => {
  const clock = new ServerClock();
  hear(clock, 200, true);
  hear(clock, 20);
  hear(clock, 1300); // one that got stuck somewhere doesn't turn the clock back
  assert.equal(clock.now(), now + AHEAD - 20);
});

test("it goes on between two messages", () => {
  const clock = new ServerClock();
  hear(clock, 0, true);
  now += 250;
  assert.equal(clock.now(), now + AHEAD);
});

test("a new line can lead to a server with another clock", () => {
  const clock = new ServerClock();
  hear(clock, 0, true);
  now += 1000;
  clock.hear(now - 3000, true);
  assert.equal(clock.now(), now - 3000);
});
