// The code in an invite link to a Ratty Rumble table.

import assert from "node:assert/strict";
import { test } from "node:test";

import { codeIn } from "../src/rumble/invite.js";

test("the code is what comes after the question mark", () => {
  assert.equal(codeIn("?BCDF"), "BCDF");
  assert.equal(codeIn("?bcdf"), "BCDF");
});

test("chat apps can add something of their own", () => {
  assert.equal(codeIn("?BCDF&utm_source=chat"), "BCDF");
  assert.equal(codeIn("?fbclid=abc&BCDF"), "BCDF");
  assert.equal(codeIn("?BCDF="), "BCDF");
  assert.equal(codeIn("?BCDF."), "BCDF"); // the end of somebody's sentence
});

test("nothing else is mistaken for a code", () => {
  for (const search of ["", "?", "?test", "?BCD", "?BCDFG", "?BCDE", "?lang=BCDF", "?BCDF=1"]) {
    assert.equal(codeIn(search), "", search);
  }
});
