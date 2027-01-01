// A made-up Ratty Rumble table for the tests, described the way the server does it.

const PLAYER = {
  ...{ icing: 0, bites: 2, most: 2, bar: 0, pieces: [], typed: "" },
  ...{ on: true, late: false, best: -1, said: 0, place: 0 },
};

/** A private table with Ann, Bo and Cy. Ann opened it. */
export const makeRoom = (details = {}) => ({
  t: "room",
  code: "BCDF",
  open: false,
  phase: "lobby",
  host: 1,
  turn: null,
  starts: 0,
  winner: null,
  asking: false,
  q: null,
  round: 0,
  opens: 0,
  bites: 0,
  events: [],
  full: 100,
  most: 10,
  players: ["Ann", "Bo", "Cy"].map((name, i) => ({ ...PLAYER, id: i + 1, name })),
  ...details,
});

/** In a game, when it's Bo's turn. */
export const PLAYING = {
  phase: "play",
  asking: true,
  turn: 2,
  q: { q: "Name a hot drink" },
  round: 1,
};
