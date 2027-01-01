// What Ratty Rumble's page says.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  biteWords,
  lobbyNote,
  openAnswersMessage,
  scoreNote,
  spokenNews,
  winnerTitle,
  wrongMessage,
} from "../src/rumble/wording.js";
import { makeRoom, PLAYING } from "./rumble-examples.js";

test("the lobby says what we're waiting for", () => {
  const room = makeRoom();
  const alone = { players: room.players.slice(0, 1) };
  assert.equal(lobbyNote(makeRoom(alone), 1, 0), "Send friends the code.");
  assert.equal(
    lobbyNote(makeRoom({ ...alone, open: true }), 1, 0),
    "Waiting for someone to sit down.",
  );
  assert.equal(lobbyNote(room, 1, 0), "3 at the table.");
  assert.equal(lobbyNote(room, 2, 0), "3 at the table. Waiting for Ann to start.");
  assert.equal(lobbyNote(makeRoom({ starts: 9500 }), 1, 2000), "3 at the table. Starts in 8s.");
  assert.equal(lobbyNote(makeRoom({ starts: 9500 }), 1, 9900), "3 at the table. Starts in 0s.");
});

test("it says why an answer doesn't count", () => {
  const miss = { text: "soup", name: null, used: null };
  const repeat = { text: "teas", name: "Tea", used: "Bo" };
  assert.equal(wrongMessage(miss, "Ann"), "“soup” isn't on the list.");
  assert.equal(wrongMessage(repeat, "Ann"), "Already said by Bo.");
  assert.equal(wrongMessage(repeat, "Bo"), "You already said that.");

  const long = { ...miss, text: "the soup that my grandmother makes" }; // it would need a second line on a phone
  assert.equal(wrongMessage(long, "Ann"), "That isn't on the list.");
});

test("the server keeps rude words to itself, and so do we", () => {
  assert.equal(
    wrongMessage({ text: "", name: null, used: null }, "Ann"),
    "That isn't on the list.",
  );
});

test("lists read like a sentence", () => {
  assert.equal(openAnswersMessage([]), "");
  assert.equal(openAnswersMessage(["Tea"]), "Still open: Tea");
  assert.equal(openAnswersMessage(["Tea", "Cocoa"]), "Still open: Tea or Cocoa");
  assert.equal(openAnswersMessage(["Tea", "Cocoa", "Coffee"]), "Still open: Tea, Cocoa or Coffee");
});

test("a bite says how many are left", () => {
  assert.deepEqual(biteWords(2, false, "Bo"), { big: "Chomp!", small: "2 bites left" });
  assert.deepEqual(biteWords(1, true, "Ann"), { big: "He got you", small: "1 bite left" });
  assert.deepEqual(biteWords(0, false, "Bo"), { big: "Bo is out", small: "" });
});

test("the results can do without a winner who has left", () => {
  const room = makeRoom({ phase: "over", winner: 2 });
  assert.equal(winnerTitle(room, 2), "You won!");
  assert.equal(winnerTitle(room, 1), "Bo won");
  assert.equal(winnerTitle({ ...room, winner: 9 }, 1), "Game over");
});

test("the best answer only counts if it wasn't a common one", () => {
  assert.equal(scoreNote({ said: 0, best: -1 }), "0 answers");
  assert.equal(scoreNote({ said: 1, best: 0 }), "1 answer");
  assert.equal(scoreNote({ said: 7, best: 2 }), "7 answers, best Rare");
});

test("players who can't see the table are told what happens there", () => {
  const before = makeRoom(PLAYING);
  const said = { n: 1, kind: "right", id: 2, name: "Tea", tier: 1, gained: null };
  const bitten = { n: 2, kind: "bite", id: 1, left: 1, missed: [] };
  assert.equal(spokenNews(null, before, [], 1), "Name a hot drink. Bo is up.");
  assert.equal(
    spokenNews(before, makeRoom({ ...PLAYING, turn: 1 }), [said], 1),
    "Bo said Tea, Scholar. You're up.",
  );
  assert.equal(
    spokenNews(before, makeRoom({ ...PLAYING, turn: null }), [bitten], 1),
    "The rat bit you, 1 left.",
  );
  assert.equal(spokenNews(before, before, [], 1), "");
});

test("they're also told who comes and goes before a game", () => {
  const all = makeRoom();
  const two = makeRoom({ players: all.players.slice(0, 2) });
  assert.equal(spokenNews(null, all, [], 1), "Private table B C D F. 3 at the table.");
  assert.equal(spokenNews(two, all, [], 1), "Cy sat down.");
  assert.equal(spokenNews(all, two, [], 1), "Cy left.");
});
