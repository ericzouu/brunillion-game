// Who keeps the seat when a tab is duplicated.

import assert from "node:assert/strict";
import { test } from "node:test";

/** Opens the page in a tab. A duplicated one starts with a copy of what the other has saved. */
async function openTab(channels, saved = {}) {
  globalThis.window = globalThis;
  globalThis.sessionStorage = {
    getItem: (name) => saved[name] ?? null,
    setItem: (name, text) => (saved[name] = text),
  };
  globalThis.BroadcastChannel = class {
    constructor() {
      channels.push(this);
    }
    postMessage(data) {
      for (const channel of channels) if (channel !== this) channel.onmessage({ data });
    }
  };
  const seat = await import(
    `../src/rumble/seat.js?tab=${channels.length}-${Object.keys(saved).length}`
  );
  return { ...seat, saved };
}

test("when a tab is duplicated, the new one keeps the seat, and other tabs don't mind", async () => {
  const channels = [];
  const taken = [];
  const first = await openTab(channels);
  first.shareSeat(() => taken.push("first"));
  const other = await openTab(channels); // not a copy, so it's another player
  other.shareSeat(() => taken.push("other"));
  assert.deepEqual(taken, []);

  const copy = await openTab(channels, { ...first.saved });
  assert.equal(copy.seatKey, first.seatKey);
  copy.shareSeat(() => taken.push("copy"));
  assert.deepEqual(taken, ["first"]);
});
