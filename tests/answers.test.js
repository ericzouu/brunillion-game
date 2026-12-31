import assert from "node:assert/strict";
import { test } from "node:test";

import { findAnswer, isExact, preparePrompt } from "../src/core/answers.js";
import { COLORS } from "./examples.js";

/** The name of the answer that a text finds, or null. */
const find = (data, text) => findAnswer(preparePrompt(data), text)?.name ?? null;

/** A prompt with all of these as its most common answers. */
const withAnswers = (answers, more) => ({ q: "Name one", tiers: [answers], ...more });

test("ignores capitals, accents, punctuation and spaces", () => {
  assert.equal(find(COLORS, "RED"), "Red");
  assert.equal(find(COLORS, "  réd! "), "Red");
  assert.equal(find(withAnswers("Jo's Café"), "jos cafe"), "Jo's Café");
  assert.equal(find(withAnswers("Ice Cream"), "icecream"), "Ice Cream");
});

test("takes other spellings, and gives the main name back", () => {
  assert.equal(find(COLORS, "crimson"), "Red");
});

test("leaves out filler words and the words a prompt says to skip", () => {
  assert.equal(find(COLORS, "the red"), "Red");
  assert.equal(find(COLORS, "red color"), "Red");
  assert.equal(find(COLORS, "red colour"), "Red"); // a misspelled one too
});

test("forgives more typos in longer names, and none in very short ones", () => {
  assert.equal(find(COLORS, "yelow"), "Yellow");
  assert.equal(find(COLORS, "rad"), null);
  assert.equal(find(withAnswers("Marshmallow"), "marshmelow"), "Marshmallow");
  assert.equal(find(withAnswers("Mississippi"), "misisipi"), "Mississippi"); // doubled letters
});

test("forgives a typo in each word of a longer answer", () => {
  assert.equal(
    find(withAnswers("Orange Marmalade Toast"), "ornge marmelade tost"),
    "Orange Marmalade Toast",
  );
});

test("doesn't pick between two answers that are just as close", () => {
  assert.equal(find(withAnswers("Bolton; Colton"), "dolton"), null);
  assert.equal(find(withAnswers("Bolton; Colton"), "bolton"), "Bolton");
});

test("never mistakes one number for another", () => {
  assert.equal(find(withAnswers("Highway 15; Highway 95"), "highway 95"), "Highway 95");
  assert.equal(find(withAnswers("Highway 15"), "highway 19"), null);
});

test("takes the words in any order", () => {
  const sandwich = withAnswers("Peanut Butter and Jelly");
  assert.equal(find(sandwich, "jelly & peanut butter"), "Peanut Butter and Jelly");
});

test("takes a last name, unless two people share it", () => {
  const people = { people: true };
  assert.equal(find(withAnswers("Ada Rivers; Ben Stone", people), "rivers"), "Ada Rivers");
  assert.equal(find(withAnswers("Ada Rivers; Ben Rivers", people), "rivers"), null);
  assert.equal(find(withAnswers("Ada Rivers"), "rivers"), null);
});

test("keeps the order of people's names", () => {
  assert.equal(find(withAnswers("Dean James", { people: true }), "james dean"), null);
  assert.equal(find(withAnswers("Dean James"), "james dean"), "Dean James");
});

test("turns down the answers a prompt rules out", () => {
  const bears = withAnswers("Brown Bear", { not: "Brown Beer" });
  assert.equal(find(bears, "brown baer"), "Brown Bear");
  assert.equal(find(bears, "brown beer"), null);
});

test("finds nothing when nothing is close", () => {
  assert.equal(find(COLORS, "elephant"), null);
  assert.equal(find(COLORS, "?!"), null);
  assert.equal(find({ q: "Name nothing", tiers: [] }, "anything"), null);
});

test("knows when an answer was typed in full", () => {
  assert.ok(isExact(" ice  cream ", "Ice Cream"));
  assert.ok(isExact("Jo\u2019s", "Jo's"));
  assert.ok(!isExact("icecream", "Ice Cream"));
});
