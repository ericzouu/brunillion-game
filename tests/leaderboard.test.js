import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

import { TIERS } from "../src/config.js";
import { cleanName, withRun } from "../src/core/leaderboard.js";

const sheet = {}; // the sheet's own script, which the page has to agree with
const script = readFileSync(new URL("../feedback-sheet.gs", import.meta.url), "utf8");
const settings = runInNewContext(`${script}; ({ LEADERBOARD_SIZE, TIERS })`, sheet);
const sheetSize = settings.LEADERBOARD_SIZE;

const NUMBERS = { scores: { 120: 3, 340: 2, 530: 1 }, top: [["Ada", 530], ["Sam", 340]] }; // prettier-ignore

test("a new run is counted, and listed if it has a name", () => {
  const unnamed = withRun(NUMBERS, { points: 410, name: "" });
  assert.equal(unnamed.scores[410], 1);
  assert.deepEqual(unnamed.top, NUMBERS.top);

  const named = withRun(NUMBERS, { points: 410, name: "Lin" });
  assert.equal(named.scores[410], 1);
  assert.deepEqual(named.top, [["Ada", 530], ["Lin", 410], ["Sam", 340]]); // prettier-ignore
});

test("a run that's in the numbers already isn't added again", () => {
  assert.deepEqual(withRun(NUMBERS, { points: 530, name: "Ada" }), NUMBERS);
  assert.deepEqual(withRun(NUMBERS, { points: 120, name: "" }), NUMBERS);
});

test("two players with the same score are both counted", () => {
  const { scores, top } = withRun(NUMBERS, { points: 530, name: "Grace" });
  assert.equal(scores[530], 2);
  assert.deepEqual(top.slice(0, 2), [["Ada", 530], ["Grace", 530]]); // prettier-ignore
});

test("a full list keeps its best runs, and is as long as the sheet's", () => {
  const top = Array.from({ length: sheetSize }, (_, i) => [`Player ${i}`, 600 - i]);
  const scores = Object.fromEntries(top.map(([, score]) => [score, 1]));
  const names = (run) => withRun({ scores, top }, run).top.map(([name]) => name);
  assert.equal(names({ points: 100, name: "Kai" }).includes("Kai"), false);
  assert.equal(names({ points: 700, name: "Kai" })[0], "Kai");
  assert.equal(names({ points: 700, name: "Kai" }).length, sheetSize);
});

test("the sheet cleans up names the same way", () => {
  const names = [
    "Ada",
    "  Grace   Hopper ",
    "\u0141ukasz",
    "=SUM(A1)",
    "+-@' Sam",
    "a\tb\u200bc\u00a0d",
    "a name that's far too long",
    "fifteen letters and more",
    "\u{1F43B}".repeat(20),
    "\u202e\u2066",
    "",
  ];
  for (const name of names) assert.equal(cleanName(name), sheet.playerName(name), name);
});

test("the sheet knows the tiers by the same names, so it takes feedback about all of them", () => {
  assert.deepEqual(
    [...settings.TIERS],
    TIERS.map(({ name }) => name),
  );
});
