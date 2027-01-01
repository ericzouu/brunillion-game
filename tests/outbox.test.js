import assert from "node:assert/strict";
import { test } from "node:test";

import { open, openBrowser, reply } from "./browser.js";

/** Opens the outbox with a sheet that turns some things down, which the test can change. */
async function openOutbox() {
  const sheet = { refuses: () => false };
  const answer = () => reply(sheet.refuses(requests.at(-1).body) ? "error" : "ok");
  const requests = openBrowser({ time: "2026-12-16T12:00:00-05:00", answer });
  const outbox = await open("services/outbox.js");
  const sent = () => requests.splice(0).map(({ body }) => body.prompt);
  return { outbox, sheet, sent };
}

test("everything in a queue is sent once, oldest first", async () => {
  const { outbox, sent } = await openOutbox();
  outbox.add(outbox.IDEAS, { prompt: "first" });
  outbox.add(outbox.IDEAS, { prompt: "second" });
  const isSent = outbox.send(outbox.IDEAS);
  assert.equal(await outbox.send(outbox.IDEAS), false); // it's being sent already
  assert.equal(await isSent, true);
  assert.deepEqual(sent(), ["first", "second"]);

  assert.equal(await outbox.send(outbox.IDEAS), false);
  assert.deepEqual(sent(), []);
});

test("what doesn't get through stays for the next try, and so does everything after it", async () => {
  const { outbox, sheet, sent } = await openOutbox();
  for (const prompt of ["first", "second", "third"]) outbox.add(outbox.IDEAS, { prompt });
  sheet.refuses = ({ prompt }) => prompt === "second";
  assert.equal(await outbox.send(outbox.IDEAS), true);
  assert.equal(await outbox.send(outbox.IDEAS), false);
  assert.deepEqual(sent(), ["first", "second", "second"]);

  sheet.refuses = () => false;
  assert.equal(await outbox.send(outbox.IDEAS), true);
  assert.deepEqual(sent(), ["second", "third"]);
});

test("a lost connection doesn't lose anything", async () => {
  const { outbox, sheet, sent } = await openOutbox();
  outbox.add(outbox.IDEAS, { prompt: "first" });
  sheet.refuses = () => {
    throw new TypeError("No connection");
  };
  assert.equal(await outbox.send(outbox.IDEAS), false);

  sheet.refuses = () => false;
  assert.equal(await outbox.send(outbox.IDEAS), true);
  assert.deepEqual(sent(), ["first", "first"]);
});

test("one queue that's stuck doesn't hold up another", async () => {
  const { outbox, sheet, sent } = await openOutbox();
  sheet.refuses = ({ type }) => type === "Run";
  outbox.add(outbox.RUNS, { type: "Run" });
  outbox.add(outbox.IDEAS, { prompt: "an idea" });
  assert.equal(await outbox.send(outbox.RUNS), false);
  assert.equal(await outbox.send(outbox.IDEAS), true);
  assert.deepEqual(sent(), [undefined, "an idea"]);
});
