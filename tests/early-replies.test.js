import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInThisContext } from "node:vm";

import { openBrowser, reply } from "./browser.js";

const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("what the page's head asks for is used, and isn't asked for twice", async () => {
  const requests = openBrowser({
    time: "2026-12-16T12:00:00-05:00",
    // this is good for both the prompts and the numbers
    answer: () =>
      reply(
        { day: 0, perDay: 0, prompts: [], v: 1, date: "2026-12-16" },
        { date: new Date().toUTCString() },
      ),
  });
  const [, script] = page.match(/<script>(.+?)<\/script>/s);
  globalThis.window = globalThis;
  runInThisContext(script);

  const prompts = await import("../src/services/prompts.js");
  const stats = await import("../src/services/stats.js");
  await prompts.checkForNewSet();
  stats.follow(prompts.currentSet);
  await stats.refresh();
  assert.ok(stats.counts);
  const asked = () => requests.splice(0).map(({ address, cache }) => ({ address, cache }));
  assert.deepEqual(asked(), [
    { address: "/api/today", cache: "no-store" }, // a copy that the browser saved could be yesterday's
    { address: "/api/stats", cache: undefined }, // with "no-store", Vercel might ask the sheet first
  ]);

  await stats.refresh(); // newer numbers need a new request
  assert.deepEqual(asked(), [{ address: "/api/stats", cache: undefined }]);
});
