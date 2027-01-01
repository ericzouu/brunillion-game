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

test("leaves out a misspelled filler word, but not a right word that looks like one", () => {
  const places = withAnswers("Comet Hall; Halo Library");
  assert.equal(find(places, "comet hal"), "Comet Hall");
  assert.equal(find(places, "teh comet"), "Comet Hall");
  assert.equal(find(places, "halo libary"), "Halo Library");
  assert.equal(find(places, "cmoet hal"), "Comet Hall"); // with a typo too
  assert.equal(find(places, "comet hole"), null); // two slips are too many
  assert.equal(find(withAnswers("Ada Rivers", { people: true }), "hal rivers"), null);
});

test("takes a word to leave out that's an answer itself", () => {
  const sky = withAnswers("Comet; Halo", { skip: "comet halo" });
  assert.equal(find(sky, "the comet"), "Comet");
  assert.equal(find(sky, "in the comet"), "Comet");
  assert.equal(find(sky, "halo comet"), "Comet"); // the last one counts
  assert.equal(find(sky, "orb comet"), null);
  assert.equal(find(withAnswers("On; Off", { skip: "comet" }), "comet on"), "On"); // a little word can be one too
  assert.equal(find(withAnswers("Halos", { skip: "halo" }), "halo a"), null); // only half an answer
});

test("doesn't mind 'the' or 'a' in front", () => {
  assert.equal(find(withAnswers("The Orb", { skip: "orb" }), "orb"), "The Orb");
  assert.equal(find(withAnswers("Orb"), "an orb"), "Orb");
  assert.equal(find(withAnswers("Orb; An Orb"), "orb"), "Orb"); // unless that's another answer
  assert.equal(find(withAnswers("A; B"), "a"), "A"); // or nothing would be left
});

test("takes a code without its space", () => {
  const codes = withAnswers("ABCD 0100; ABCD 0200", { skip: "abcd" });
  assert.equal(find(codes, "ABCD0200"), "ABCD 0200");
  assert.equal(find(codes, "ABCD0300"), null);
  assert.equal(find(withAnswers("XY 0100|XY0100", { skip: "xy" }), "xz0100"), "XY 0100"); // a slip
});

test("takes the plural of an answer", () => {
  const things = withAnswers("Orb; Wish; Box; Hero; Pony; Fus; Fuse");
  assert.equal(find(things, "orbs"), "Orb");
  assert.equal(find(things, "wishes"), "Wish");
  assert.equal(find(things, "boxes"), "Box");
  assert.equal(find(things, "heroes"), "Hero");
  assert.equal(find(things, "ponies"), "Pony");
  assert.equal(find(things, "fuses"), "Fuse"); // not "Fus"
  assert.equal(find(things, "fuss"), null);
});

test("takes numbers and streets written another way", () => {
  const comets = withAnswers("Comet I; Comet II; Fifth Comet");
  assert.equal(find(comets, "comet 2"), "Comet II");
  assert.equal(find(comets, "comet two"), "Comet II");
  assert.equal(find(comets, "cmoet 2"), "Comet II"); // with a typo too
  assert.equal(find(comets, "5th comet"), "Fifth Comet");
  assert.equal(find(comets, "comet"), "Comet I");
  assert.equal(find(withAnswers("Moon Street"), "moon st"), "Moon Street");
  assert.equal(find(withAnswers("Moon Avenue"), "moon ave"), "Moon Avenue");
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

test("doesn't need a middle name, unless two people share the rest", () => {
  const people = { people: true };
  assert.equal(find(withAnswers("Ada May Rivers", people), "ada rivers"), "Ada May Rivers");
  assert.equal(find(withAnswers("Ada May Rivers; Ada Belle Rivers", people), "ada rivers"), null);
  assert.equal(find(withAnswers("J. Ada Rivers", people), "jo rivers"), null);
});

test("keeps the order of people's names", () => {
  assert.equal(find(withAnswers("Dean James", { people: true }), "james dean"), null);
  assert.equal(find(withAnswers("Dean James"), "james dean"), "Dean James");
});

test("turns down the answers a prompt rules out", () => {
  const bears = withAnswers("Brown Bear", { not: "Brown Beer" });
  assert.equal(find(bears, "brown baer"), "Brown Bear");
  assert.equal(find(bears, "brown beer"), null);
  assert.equal(find(bears, "a brown beer"), null);

  // not written another way either
  const street = withAnswers("Moon Street", { not: "Noon Street" });
  assert.equal(find(street, "noon st"), null);

  // not even without a word that looks like one to skip, or as a name without its middle name
  const moon = withAnswers("Moon", { skip: "comet", not: "Moon Comets" });
  assert.equal(find(moon, "moon comets"), null);
  const people = withAnswers("Ada May Rivers", { people: true, not: "Ada Rivers" });
  assert.equal(find(people, "ada rivrs"), null);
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
