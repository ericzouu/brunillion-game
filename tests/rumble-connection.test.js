// Ratty Rumble's line to the server, on a pretend network with a pretend clock.

import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import { Connection } from "../src/rumble/connection.js";

const SECOND = 1000;
const SEAT = { how: "quick", code: "", key: "abc", name: "Ann", icing: 3 };
const YOU = { t: "you", id: 7, code: "BCDF" };
const TAKEN = { t: "no", why: "You opened this table in another tab." };

let lines; // every WebSocket that was opened, in order
let page; // the page's own events, by name

class FakeWebSocket {
  static OPEN = 1;
  readyState = 0;
  sent = [];
  #beats = null;

  constructor() {
    lines.push(this);
  }

  send(text) {
    this.sent.push(JSON.parse(text));
  }

  close() {
    this.readyState = 2;
    this.goQuiet();
  }

  // what the network and the server do
  open() {
    this.readyState = 1;
    this.onopen();
  }

  /** A server that says how long a line lasts also sends beats on it. */
  say(message) {
    this.onmessage({ data: JSON.stringify(message) });
    if (message.lasts) this.#beats = setInterval(() => this.say({ t: "beat" }), 4 * SECOND);
  }

  /** Nothing comes through any more, and nobody says so. */
  goQuiet() {
    clearInterval(this.#beats);
  }

  drop() {
    this.readyState = 3;
    this.goQuiet();
    this.onclose();
  }
}

globalThis.WebSocket = FakeWebSocket;
globalThis.addEventListener = (name, listener) => (page[name] = listener);
globalThis.document = { hidden: false, addEventListener: globalThis.addEventListener };

beforeEach(() => {
  lines = [];
  page = {};
  mock.timers.reset();
  mock.timers.enable({
    apis: ["setInterval", "setTimeout", "Date"],
    now: new Date("2027-01-01"),
  });
});

/** Walks in small steps, because the pretend clock jumps to the end before it runs any timers. */
function wait(ms) {
  for (let passed = 0; passed < ms; passed += 250) mock.timers.tick(250);
}

const isClosed = (line) => line.readyState > 1;
const joins = (line) => line.sent.filter(({ t }) => t === "join");

function connect() {
  const heard = [];
  const connection = new Connection("wss://server", {
    onMessage: (message) => heard.push(message),
    onLost: () => heard.push("lost"),
    onGiveUp: () => heard.push("gave up"),
  });
  return { connection, heard };
}

/** Joins a table, and gets a seat there. */
function sitDown({ lasts } = {}) {
  const game = connect();
  game.connection.join(SEAT);
  lines[0].open();
  lines[0].say({ ...YOU, lasts });
  game.heard.length = 0;
  return game;
}

test("doesn't connect before the player wants a seat", () => {
  connect();
  wait(60 * SECOND);
  assert.equal(lines.length, 0);
});

test("asks for a seat as soon as the line is open", () => {
  const { connection, heard } = connect();
  connection.join(SEAT);
  lines[0].open();
  lines[0].say(YOU);
  assert.deepEqual(lines[0].sent, [{ t: "join", ...SEAT }]);
  assert.deepEqual(heard, [YOU]);
});

test("a second choice on the menu replaces the first", () => {
  const { connection } = connect();
  connection.join(SEAT);
  connection.join({ ...SEAT, how: "private" });
  lines[0].open();
  assert.equal(lines.length, 1);
  assert.deepEqual(
    joins(lines[0]).map(({ how }) => how),
    ["private"],
  );
});

test("stops when the server says no", () => {
  const { connection, heard } = connect();
  connection.join(SEAT);
  lines[0].open();
  lines[0].say({ t: "no", why: "That table is full." });
  wait(60 * SECOND);
  assert.deepEqual(heard, [{ t: "no", why: "That table is full." }]);
  assert.ok(isClosed(lines[0]));
  assert.equal(lines.length, 1);
});

// ---- moving to a new line ----

test("moves in time, and lets go of the old line only once it has the seat on the new one", () => {
  const { connection, heard } = sitDown({ lasts: 200 * SECOND });
  wait(199 * SECOND);
  assert.equal(lines.length, 1);

  wait(SECOND);
  lines[1].open();
  connection.send({ t: "say", text: "pretzels" });
  assert.deepEqual(lines[0].sent.at(-1), { t: "say", text: "pretzels" });
  assert.ok(!isClosed(lines[0]));

  lines[1].say(YOU);
  connection.send({ t: "say", text: "bagels" });
  assert.deepEqual(lines[1].sent.at(-1), { t: "say", text: "bagels" });
  assert.ok(isClosed(lines[0]));
  assert.ok(!heard.includes("lost"));
});

test("goes on as before on the new line, and moves again when it's time", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  lines[1].say({ ...YOU, lasts: 200 * SECOND });
  lines[1].say({ t: "room", now: 1 });
  assert.deepEqual(heard.at(-1), { t: "room", now: 1 });

  wait(200 * SECOND);
  lines[2].open();
  lines[2].say(YOU);
  assert.ok(isClosed(lines[1]));
});

test("asks for the same seat when it moves, and not for any table", () => {
  sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  assert.deepEqual(lines[1].sent, [{ t: "join", code: "BCDF", key: "abc", name: "Ann", icing: 3 }]);
});

test("isn't told that it opened the table twice when it was moving", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  lines[0].say(TAKEN); // the server can say this before the new line has its seat, or after
  lines[1].say(YOU);
  lines[0].say(TAKEN);
  assert.ok(!heard.some(({ t }) => t === "no"));
  assert.ok(!isClosed(lines[1]));
});

test("believes it when somebody really opened the table in another tab", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  lines[0].say(TAKEN);
  wait(300 * SECOND);
  assert.deepEqual(heard, [TAKEN]);
  assert.equal(lines.length, 1); // and doesn't fight over the seat
});

test("stays on the old line when the new one can't get the seat, and tries again a little later", () => {
  const { connection, heard } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  lines[1].say({ t: "no", why: "Ratty Rumble is having trouble." });
  connection.send({ t: "start" });
  assert.ok(!isClosed(lines[0]));
  assert.deepEqual(lines[0].sent.at(-1), { t: "start" });
  assert.ok(isClosed(lines[1]));

  wait(4 * SECOND);
  assert.equal(lines.length, 2);
  wait(SECOND);
  lines[2].drop(); // this one doesn't even open
  wait(5 * SECOND);
  lines[3].open();
  lines[3].say(YOU);
  assert.deepEqual(heard, [YOU]);
  assert.ok(isClosed(lines[0]));
});

test("the new line takes over when the old one ends before the move is done", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[0].drop();
  lines[1].open();
  lines[1].say(YOU);
  assert.deepEqual(heard, ["lost", YOU]);
  assert.equal(lines.length, 2);
});

test("comes back at once when the new line breaks after it has taken the seat", () => {
  sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  lines[0].say(TAKEN);
  lines[1].drop();
  wait(SECOND);
  assert.equal(lines.length, 3);
});

test("isn't sent away when the new line has taken the seat and then goes quiet", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  wait(10 * SECOND); // the page has let go of the new line by now, but the server doesn't know
  lines[0].say(TAKEN);
  wait(SECOND);
  lines[2].open();
  lines[2].say(YOU);
  assert.deepEqual(heard, ["lost", YOU]);
});

test("ends the line it was about to move to when it's sent away", () => {
  sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[0].say({ t: "no", why: "That table closed." });
  assert.equal(lines.length, 2);
  assert.ok(lines.every(isClosed));
});

test("doesn't listen to a line it has let go of", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  lines[1].say(YOU);
  lines[0].say({ t: "room", now: 1 });
  assert.deepEqual(heard, [YOU]);
});

// ---- losing the line ----

test("comes back to its seat by itself when the line breaks", () => {
  const { heard } = sitDown();
  lines[0].drop();
  wait(SECOND);
  lines[1].open();
  lines[1].say(YOU);
  assert.deepEqual(joins(lines[1]), [
    { t: "join", code: "BCDF", key: "abc", name: "Ann", icing: 3 },
  ]);
  assert.deepEqual(heard, ["lost", YOU]);
});

test("waits longer after every failure, and starts over after a line that lasted", () => {
  sitDown();
  const pauseAfterDrop = () => {
    const before = lines.length;
    let waited = 0;
    lines.at(-1).drop();
    while (lines.length === before && waited < 60 * SECOND) {
      wait(250);
      waited += 250;
    }
    return waited;
  };
  wait(10 * SECOND);
  const pauses = Array.from({ length: 7 }, pauseAfterDrop);
  assert.deepEqual(pauses, [250, 500, 1000, 2000, 4000, 8000, 8000]);

  lines.at(-1).open();
  lines.at(-1).say(YOU);
  assert.equal(pauseAfterDrop(), 8000); // let in and thrown out again
  lines.at(-1).open();
  lines.at(-1).say(YOU);
  wait(6 * SECOND);
  assert.equal(pauseAfterDrop(), 250);
});

test("tries again on time in a hidden tab, where browsers hold back timers that repeat", (t) => {
  t.mock.method(globalThis, "setInterval", () => {});
  sitDown();
  for (const tried of [1, 2, 3]) {
    lines.at(-1).drop();
    wait(SECOND);
    assert.equal(lines.length, tried + 1);
  }
});

test("gives up after a few minutes, and can be asked again", () => {
  const { connection, heard } = connect();
  connection.join(SEAT);
  let seconds = 0;
  while (!heard.includes("gave up") && seconds < 210) {
    if (!isClosed(lines.at(-1))) lines.at(-1).drop();
    wait(SECOND);
    seconds++;
  }
  assert.ok(seconds > 150 && seconds < 210, `took ${seconds} s`);

  const tried = lines.length;
  wait(60 * SECOND);
  assert.equal(lines.length, tried);
  connection.join(SEAT);
  assert.equal(lines.length, tried + 1);
});

test("replaces a line that takes too long to open, and is more patient with the next one", () => {
  const { connection } = connect();
  connection.join(SEAT);
  wait(6 * SECOND);
  assert.equal(lines.length, 1);
  wait(SECOND);
  assert.ok(isClosed(lines[0]));
  assert.equal(lines.length, 2);
  wait(8 * SECOND);
  assert.ok(!isClosed(lines[1]));
  wait(2 * SECOND);
  assert.ok(isClosed(lines[1]));
});

test("tries at once when the network or the player is back", () => {
  sitDown();
  for (let i = 0; i < 8; i++) {
    lines.at(-1).drop();
    wait(8 * SECOND);
  }
  for (const event of ["online", "visibilitychange"]) {
    lines.at(-1).drop();
    const tried = lines.length;
    page[event]();
    assert.equal(lines.length, tried + 1, event);
  }
});

test("moves to a new line when the network has changed, since the old one may be dead", () => {
  const { heard } = sitDown();
  page.online();
  assert.equal(lines.length, 2);
  assert.ok(!isClosed(lines[0])); // but it may also be fine
  lines[1].open();
  lines[1].say(YOU);
  assert.ok(isClosed(lines[0]));
  assert.deepEqual(heard, [YOU]);
});

// ---- a line that goes quiet ----

test("answers every beat, so that the server knows it's still there", () => {
  sitDown();
  lines[0].say({ t: "beat" });
  assert.deepEqual(lines[0].sent.at(-1), { t: "beat" });
});

test("notices a dead line within about ten seconds", () => {
  const { heard } = sitDown({ lasts: 200 * SECOND });
  wait(60 * SECOND);
  assert.equal(lines.length, 1);
  lines[0].goQuiet();
  wait(11 * SECOND);
  assert.deepEqual(heard, ["lost"]);
  assert.equal(lines.length, 2);
});

test("notices it just as fast when a line dies before its first beat", () => {
  sitDown({ lasts: 200 * SECOND });
  lines[0].goQuiet();
  wait(11 * SECOND);
  assert.equal(lines.length, 2);
});

test("notices it at once after the device has slept", () => {
  sitDown({ lasts: 200 * SECOND });
  mock.timers.setTime(Date.now() + 60 * SECOND); // no timer runs meanwhile
  page.visibilitychange();
  wait(250);
  assert.equal(lines.length, 2);
});

test("a server that doesn't send beats may stay quiet, even after one that did", () => {
  sitDown({ lasts: 200 * SECOND });
  lines[0].drop();
  wait(SECOND);
  lines[1].open();
  lines[1].say(YOU);
  wait(120 * SECOND);
  assert.equal(lines.length, 2);
});

// ---- leaving ----

test("says goodbye and stays away after leaving", () => {
  const { connection, heard } = sitDown();
  connection.leave();
  assert.deepEqual(lines[0].sent.at(-1), { t: "leave" });
  lines[0].drop();
  wait(60 * SECOND);
  assert.equal(lines.length, 1);
  assert.deepEqual(heard, []);
});

test("leaving in the middle of a move ends both lines", () => {
  const { connection } = sitDown({ lasts: 200 * SECOND });
  wait(200 * SECOND);
  lines[1].open();
  connection.leave();
  assert.ok(lines.every(isClosed));
  const farewells = lines.map(({ sent }) => sent.at(-1));
  assert.deepEqual(farewells, [{ t: "leave" }, { t: "leave" }]); // either of them can have the seat
  lines[1].say(YOU);
  wait(60 * SECOND);
  assert.equal(lines.length, 2);
});
