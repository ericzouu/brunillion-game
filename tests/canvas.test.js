// Checks where pictures are kept.

import assert from "node:assert/strict";
import { test } from "node:test";
import { createCanvas } from "../src/lib/canvas.js";

test("a picture is kept in ordinary memory, so it's still there after the graphics driver restarts", () => {
  let options;
  const getContext = (type, given) => (options ??= given);
  globalThis.document = { createElement: () => ({ getContext }) };
  createCanvas(1, 1).getContext("2d");
  assert.equal(options.willReadFrequently, true);
});
