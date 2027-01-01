import assert from "node:assert/strict";
import { test } from "node:test";

import { preparePrompt } from "../src/core/answers.js";
import { ENOUGH_ANSWERS, tallyFor, tierFor, updateRarity } from "../src/core/rarity.js";
import { COLORS } from "./examples.js";

const TOP_TIER = 4;

test("keeps our guess until enough people have answered", () => {
  assert.equal(tierFor(3, ENOUGH_ANSWERS - 1, ENOUGH_ANSWERS - 1), 3);
  assert.equal(tierFor(3, ENOUGH_ANSWERS, ENOUGH_ANSWERS), 0);
});

test("moves an answer when people give it more or less often than we guessed", () => {
  assert.equal(tierFor(0, 0, 1000), 3);
  assert.equal(tierFor(2, 500, 1000), 0);
  assert.equal(tierFor(1, 80, 1000), 1); // about what we guessed
});

test("never moves the top answer, or anything else into its place", () => {
  assert.equal(tierFor(TOP_TIER, 900, 1000), TOP_TIER);
  assert.equal(tierFor(3, 0, 100_000), TOP_TIER - 1);
});

test("adds up what players said under a prompt's older wordings", () => {
  const prompt = { q: "New wording", was: "Old wording|Older wording" };
  const counts = {
    "New wording": { Red: 1 },
    "Old wording": { Red: 2, Blue: 3 },
    "Something else": { Red: 100 },
  };
  assert.deepEqual([...tallyFor(prompt, counts)], [["Red", 3], ["Blue", 3]]); // prettier-ignore
  assert.equal(tallyFor(prompt, undefined).size, 0);
});

test("updates every answer on a prompt", () => {
  const prompt = preparePrompt(COLORS);
  const tier = (name) => prompt.answers.find((answer) => answer.name === name).tier;
  updateRarity(prompt, { [COLORS.q]: { Orange: 60, Red: 40, Mauve: 5000 } });
  assert.equal(tier("Orange"), 0);
  assert.equal(tier("Blue"), 1);
  assert.equal(tier("Indigo"), TOP_TIER);

  updateRarity(prompt, {}); // with no numbers, it's back to the guesses
  assert.equal(tier("Orange"), 3);
});
