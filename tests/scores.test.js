import assert from "node:assert/strict";
import { test } from "node:test";

import {
  countBelow,
  countPlayers,
  ordinal,
  placeOf,
  rankFor,
  shareText,
  smoothScores,
} from "../src/core/scores.js";

const SCORES = { 100: 2, 250: 3, 400: 1 }; // how many players got each score

test("counts the players above and below a score", () => {
  assert.equal(countPlayers(SCORES), 6);
  assert.equal(countBelow(SCORES, 250), 2);
  assert.equal(placeOf(SCORES, 400), 1);
  assert.equal(placeOf(SCORES, 250), 2); // everyone with this score shares second place
  assert.equal(placeOf(SCORES, 100), 5);
});

test("a rank starts exactly at its score", () => {
  assert.equal(rankFor(0).title, "Still on the roof");
  assert.equal(rankFor(79).title, "Still on the roof");
  assert.equal(rankFor(80).title, "Elevator regular");
  assert.equal(rankFor(700).title, "One in a Brunillion");
});

test("writes places the way people say them", () => {
  const places = [1, 2, 3, 4, 11, 12, 13, 21, 102, 111].map(ordinal);
  const expected = "1st 2nd 3rd 4th 11th 12th 13th 21st 102nd 111th";
  assert.equal(places.join(" "), expected);
});

test("the curve is highest where most players are", () => {
  const curve = smoothScores({ 350: 10, 650: 1 }, 700, 7);
  assert.equal(curve.length, 7);
  assert.equal(curve.indexOf(Math.max(...curve)), 3);
});

test("a copied result has a square for each prompt", () => {
  const log = [{ name: "Cub" }, { name: "One in a Brunillion" }, { name: "Out of time" }];
  const text = shareText({ points: 110, maxPoints: 700, depth: 0, log });
  assert.equal(text, "BRUNILLION 110/700\nBruno got to the roof\n\u{1F7EB}\u{1F7E8}\u2B1B");
});
