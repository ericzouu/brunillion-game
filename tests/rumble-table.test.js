// What the page remembers of a Ratty Rumble table between two descriptions from the server.

import assert from "node:assert/strict";
import { test } from "node:test";

import { Table } from "../src/rumble/table.js";
import { makeRoom, PLAYING } from "./rumble-examples.js";

/** Sits down at a table and looks at it. */
function sitDown(room) {
  const table = new Table("BCDF");
  table.me = 1;
  table.update(room);
  return table;
}

const right = (n, id) => ({ n, kind: "right", id, name: "Tea", tier: 0, gained: null });
const wrong = (n, id) => ({ n, kind: "wrong", id, text: "soup", used: null, name: null });
const bite = (n, id) => ({ n, kind: "bite", id, left: 1, missed: [] });
const over = (n, id) => ({ n, kind: "over", id });
const start = (n) => ({ n, kind: "start" });

test("what happened before we sat down isn't news", () => {
  const table = new Table("BCDF");
  const events = table.update(makeRoom({ ...PLAYING, events: [right(1, 2), right(2, 3)] }));
  assert.deepEqual(events, []);
});

test("everything that happens is told once", () => {
  const table = sitDown(makeRoom({ ...PLAYING, events: [right(1, 2)] }));
  const events = table.update(makeRoom({ ...PLAYING, events: [right(1, 2), right(2, 3)] }));
  assert.deepEqual(events, [right(2, 3)]);
  assert.deepEqual(table.update(table.room), []);
});

test("after a long absence, only how things are now counts", () => {
  const table = sitDown(makeRoom(PLAYING));
  const missed = [right(1, 1), right(2, 2), right(3, 3), bite(4, 1)];
  assert.deepEqual(table.update(makeRoom({ ...PLAYING, events: missed })), []);
  assert.ok(table.wasAway);

  table.update(makeRoom({ ...PLAYING, events: [...missed, right(5, 2)] }));
  assert.ok(!table.wasAway);
});

test("when we miss the end of a game, what happened in it isn't news any more", () => {
  const newsIn = (room) => sitDown(makeRoom(PLAYING)).update(makeRoom(room));
  const missed = [right(1, 2), bite(2, 2), over(3, 1)];
  assert.deepEqual(newsIn({ phase: "over", events: missed }), [over(3, 1)]);
  assert.deepEqual(newsIn({ phase: "lobby", events: missed }), []);

  const next = [...missed, start(4)]; // the next game has begun, but there's no question yet
  assert.deepEqual(newsIn({ phase: "play", events: next }), [start(4)]);
  assert.deepEqual(newsIn({ ...PLAYING, events: [...next, right(5, 3)] }), [start(4), right(5, 3)]);
});

test("a turn is new until something else happens in it", () => {
  const table = sitDown(makeRoom({ ...PLAYING, turn: 2 }));
  assert.ok(table.isNewTurn);
  table.update(makeRoom({ ...PLAYING, turn: 2, events: [wrong(1, 2)] }));
  assert.ok(!table.isNewTurn);
  table.update(makeRoom({ ...PLAYING, turn: 1, events: [wrong(1, 2), right(2, 2)] }));
  assert.ok(table.isNewTurn);
  assert.ok(table.isMyTurn);
});

test("the turn can go around the whole table while we're away", () => {
  const table = sitDown(makeRoom({ ...PLAYING, turn: 1 }));
  table.update(makeRoom({ ...PLAYING, turn: 1, events: [right(1, 1), right(2, 2), right(3, 3)] }));
  assert.ok(table.isNewTurn);
});

test("it's nobody's turn while the rat is eating", () => {
  const table = sitDown(makeRoom({ ...PLAYING, turn: 1 }));
  table.update(makeRoom({ ...PLAYING, turn: null, asking: false, events: [bite(1, 1)] }));
  assert.ok(!table.isNewTurn);
  assert.ok(!table.isMyTurn);
});

test("whoever sits down during a game has no donut until the next one", () => {
  const room = makeRoom(PLAYING);
  room.players[2].late = true;
  assert.deepEqual(
    sitDown(room).seated.map(({ name }) => name),
    ["Ann", "Bo"],
  );
});

test("the rat's mouth opens from the start of a turn until he bites", () => {
  const table = sitDown(makeRoom({ ...PLAYING, turn: 2, opens: 1000, bites: 5000 }));
  assert.equal(table.hungerAt(500), 0);
  assert.equal(table.hungerAt(2000), 0.25);
  assert.equal(table.hungerAt(9000), 1);
  table.update(makeRoom({ ...PLAYING, turn: null, opens: 1000, bites: 5000 }));
  assert.equal(table.hungerAt(2000), 0);
});

test("a new line can be slower than the old one, and tell us again what we know already", () => {
  const table = sitDown(makeRoom({ ...PLAYING, events: [right(1, 2), right(2, 3)] }));
  assert.ok(table.isAheadOf(makeRoom({ ...PLAYING, events: [right(1, 2)] })));
  assert.ok(!table.isAheadOf(makeRoom({ ...PLAYING, events: [right(1, 2), right(2, 3)] })));
});

test("half-typed answers stay when a server that doesn't know them describes the table", () => {
  const table = sitDown(makeRoom(PLAYING)); // it's Bo's turn
  table.player(2).typed = "hot choc";
  table.update(makeRoom(PLAYING));
  assert.equal(table.player(2).typed, "hot choc");

  table.update(makeRoom({ ...PLAYING, events: [wrong(1, 2)] }));
  assert.equal(table.player(2).typed, "", "that was the answer");
});
