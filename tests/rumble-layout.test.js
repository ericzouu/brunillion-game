// Where Ratty Rumble puts the table, the donuts and the answers, in windows of every size.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  answerSpot,
  layOutTable,
  nameSpot,
  seatPlayers,
  widestAnswer,
} from "../src/rumble/layout.js";

const WIDTHS = [320, 390, 768, 1024, 1440, 2560];
const HEIGHTS = [300, 390, 568, 633, 844, 1300];
const NAME = { width: 88, height: 30 };
const ANSWER = { width: 200, height: 42 };

const ids = (count) => Array.from({ length: count }, (_, i) => i + 1);

/** Where the space for the question ends, as in the styles. */
function questionBottom(width, height) {
  if (height < 540) return 46;
  if (width >= 1100 && height <= 780) return 203;
  return width > 520 ? 281 : 188;
}

/** Lays out a game, if `details` don't say something else. */
const layOutWindow = (width, height, details = {}) =>
  layOutTable({
    width,
    height,
    screen: "play",
    headingBottom: 0,
    questionBottom: questionBottom(width, height),
    lobby: { width: 0, height: 0 },
    ...details,
  });

/** Calls `check` for every size of window, and every number of players. */
function inEveryWindow(check) {
  for (const width of WIDTHS) {
    for (const height of HEIGHTS) {
      const table = layOutWindow(width, height);
      for (let count = 2; count <= 10; count++) {
        const seats = seatPlayers(table, ids(count), 1);
        const message = `${count} players, ${width} x ${height}`;
        for (const seat of seats.values()) check(table, seat, { width, height, message });
      }
    }
  }
}

test("you sit nearest, and the others follow clockwise", () => {
  const seats = seatPlayers(layOutWindow(1440, 900), ids(4), 3);
  const [left, far, right, near] = [4, 1, 2, 3].map((id) => seats.get(id));
  assert.ok(near.y > left.y && near.y > right.y && near.y > far.y);
  assert.ok(far.y < left.y && far.y < right.y);
  assert.ok(left.x < near.x && near.x < right.x);
});

test("somebody who only watches sees the same table", () => {
  const table = layOutWindow(1440, 900);
  assert.deepEqual(seatPlayers(table, ids(3), 99), seatPlayers(table, ids(3), 1));
});

test("every donut and its name are inside the window, and below the question", () => {
  inEveryWindow((table, seat, { width, height, message }) => {
    const reach = seat.radius * 1.4 * table.pixel; // the plate is wider than the donut
    assert.ok(seat.x * table.pixel - reach >= 0, message);
    assert.ok(seat.x * table.pixel + reach <= width, message);
    assert.ok(seat.y * table.pixel - reach > questionBottom(width, height) - 1, message);
    assert.ok(nameSpot(table, seat).y + NAME.height <= height, message);
  });
});

test("on a phone held sideways, long names fit beside the lobby's box", () => {
  for (const width of [640, 667, 750, 844, 932]) {
    const lobby = { width: Math.min(340, width * 0.44), height: 290 };
    const table = layOutWindow(width, width * 0.46, { screen: "lobby", lobby });
    for (const seat of seatPlayers(table, ids(4), 1).values()) {
      const { x } = nameSpot(table, seat);
      assert.ok(x - 64 >= 0 && x + 64 <= width - lobby.width - 14, `${width} px wide`);
    }
  }
});

test("an answer never sticks out of the window", () => {
  inEveryWindow((table, seat, { width, message }) => {
    const { x } = answerSpot(table, seat, ANSWER, width);
    assert.ok(x - ANSWER.width / 2 >= 0 && x + ANSWER.width / 2 <= width, message);
  });
});

test("an answer never covers the rat's mouth, if it comes from in front of him or behind him", () => {
  const answer = { width: 200, height: 34 };
  inEveryWindow((table, seat, { width, message }) => {
    if (Math.abs(seat.x - table.x) > 1) return;
    const { x, y } = answerSpot(table, seat, answer, width);
    const isOverMiddle = Math.abs(x - table.x * table.pixel) < answer.width / 2;
    const way = y / table.pixel - table.y;
    const reach = answer.height / 2 / table.pixel;
    const isOverMouth = way + reach > -10 * table.ratSize && way - reach < 15 * table.ratSize;
    assert.ok(!isOverMiddle || !isOverMouth, message);
  });
});

test("an answer from beside the rat doesn't cover his mouth either, also above a phone's keyboard", () => {
  for (const [width, height] of [
    [390, 374],
    [412, 432],
    [360, 640],
    [390, 664],
    [390, 844],
  ]) {
    const table = layOutWindow(width, height);
    for (let count = 3; count <= 6; count++) {
      for (const seat of seatPlayers(table, ids(count), 1).values()) {
        if (Math.abs(Math.cos(seat.angle)) < 0.3) continue; // in front of him or behind him
        const box = { width: Math.min(200, widestAnswer(table, seat, width, false)), height: 34 };
        const { x, y } = answerSpot(table, seat, box, width);
        const side = Math.abs(x / table.pixel - table.x) - box.width / 2 / table.pixel;
        const way = Math.abs(y / table.pixel - table.y) - box.height / 2 / table.pixel;
        const isClear = side > 12 * table.ratSize || way > 15 * table.ratSize;
        assert.ok(isClear, `${count} players, ${width} x ${height}`);
      }
    }
  }
});

test("where there's room, it goes between the rat and the donut", () => {
  const table = layOutWindow(390, 844);
  const seats = seatPlayers(table, ids(2), 1);
  const middle = table.y * table.pixel;
  const near = answerSpot(table, seats.get(1), ANSWER, 390).y;
  const far = answerSpot(table, seats.get(2), ANSWER, 390).y;
  assert.ok(near > middle && near < seats.get(1).y * table.pixel);
  assert.ok(far < middle && far > seats.get(2).y * table.pixel);
});

test("a window that has no size yet doesn't break anything", () => {
  const table = layOutWindow(0, 0);
  assert.ok(table.width > 0 && table.height > 0);
  for (const size of Object.values(table)) assert.ok(!Number.isNaN(size));
});
