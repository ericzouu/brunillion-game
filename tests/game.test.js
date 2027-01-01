import assert from "node:assert/strict";
import { test } from "node:test";

import { ANSWER_SECONDS, READING_SECONDS } from "../src/config.js";
import { Game } from "../src/core/game.js";
import { COLORS, makeSet, SHAPES } from "./examples.js";

/** A game that has just started, and a list of everything it says. */
function startGame(set = makeSet()) {
  const events = [];
  const game = new Game({
    onPhase: (phase) => events.push(phase),
    onClock: () => {},
    onMiss: (text) => events.push(`miss: ${text}`),
    onSuggest: (text, name) => events.push(`suggest: ${name}`),
    onScore: () => events.push(`scored: ${game.points}`),
  });
  game.set = set;
  game.start();
  return { game, events };
}

/** Waits until answers are accepted, then gives one. */
function answer(game, text) {
  game.tick(READING_SECONDS, "");
  game.submit(text);
}

/** Answers a prompt and moves on to the next one. */
function play(game, text) {
  answer(game, text);
  game.land();
  game.next();
}

test("a whole run", () => {
  const { game, events } = startGame();
  play(game, "Red");
  play(game, "Trapezoid");
  game.tick(READING_SECONDS, "");
  game.tick(ANSWER_SECONDS, ""); // the bonus prompt has no answer
  game.next();

  assert.deepEqual(events, [
    ...["ready", "ask", "scored: 10", "ride", "land"],
    ...["ready", "ask", "scored: 95", "ride", "land"],
    ...["ready", "ask", "scored: 95", "land"], // no points, so no ride
    "over",
  ]);
  assert.equal(game.points, 10 + 85);
  assert.deepEqual(
    game.log.map(({ said, name, pts }) => [said, name, pts]),
    [
      ["Red", "Cub", 10],
      ["Trapezoid", "Deep cut", 85],
      ["Trick question", "Trick question", 0],
    ],
  );
});

test("a wrong answer doesn't end the prompt", () => {
  const { game, events } = startGame();
  answer(game, "elephant");
  assert.equal(events.at(-1), "miss: elephant");
  assert.equal(game.phase, "ask");
  game.submit("Blue");
  assert.equal(game.phase, "ride");
});

test("a close answer has to be confirmed", () => {
  const { game, events } = startGame();
  answer(game, "yelow");
  assert.equal(events.at(-1), "suggest: Yellow");
  assert.equal(game.phase, "ask");
  game.submit("Yellow");
  assert.equal(game.result.said, "Yellow");
  assert.equal(game.points, 60);
});

test("nothing is accepted before the clock starts, or when the box is empty", () => {
  const { game } = startGame();
  game.submit("Red");
  assert.equal(game.phase, "ready");
  answer(game, "  ");
  assert.equal(game.phase, "ask");
});

test("an answer that's still in the box counts when time runs out", () => {
  const { game } = startGame();
  game.tick(READING_SECONDS, "");
  game.tick(ANSWER_SECONDS, "indgo");
  assert.equal(game.result.said, "Indigo");
  assert.equal(game.points, 100);
});

test("running out of time scores nothing", () => {
  const { game } = startGame();
  game.tick(READING_SECONDS, "");
  game.tick(ANSWER_SECONDS - 1, "elephant");
  assert.equal(game.phase, "ask");
  game.tick(1, "elephant");
  assert.equal(game.phase, "land");
  assert.equal(game.result.name, "Out of time");
  assert.equal(game.points, 0);
});

test("a saved run carries on where it was left", () => {
  const { game } = startGame();
  play(game, "Red");
  const { round, points, log } = game;

  const later = startGame().game;
  later.resume({ round, points, log });
  assert.equal(later.promptLabel, "Prompt 2 of 2");
  play(later, "Circle");
  assert.equal(later.points, 20);
  assert.equal(later.log.length, 2);
  assert.equal(later.promptLabel, "Bonus prompt");
});

test("a finished run can be shown again, even if its bonus prompt has been taken out", () => {
  const { game } = startGame();
  play(game, "Red");
  play(game, "Circle");
  game.tick(READING_SECONDS, "");
  game.tick(ANSWER_SECONDS, "");
  const { points, log } = game;

  const later = startGame(makeSet([COLORS, SHAPES])).game;
  later.showFinished({ points, log });
  assert.equal(later.phase, "over");
  assert.deepEqual(
    later.log.map(({ said }) => said),
    ["Red", "Circle"],
  );
});

test("a run that's left as soon as a prompt is scored doesn't go on", () => {
  const phases = [];
  const game = new Game({
    onPhase: (phase) => phases.push(phase),
    onClock: () => {},
    onScore: () => game.leave(),
  });
  game.set = makeSet();
  game.start();
  answer(game, "Red");
  assert.deepEqual(phases, ["ready", "ask", "leaving"]);
});

test("a prompt can have its own message for an answer", () => {
  const cheer = { Bear: "Good choice" };
  const { game } = startGame(makeSet([{ q: "Name an animal", tiers: ["Bear; Fox"], cheer }]));
  answer(game, "Bear");
  assert.equal(game.result.note, "Good choice");
});
