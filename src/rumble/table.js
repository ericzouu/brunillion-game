// What we know about our table. The server sends a whole new description after every change, together with the
// last few things that happened, so there's nothing to keep up to date here.

import { clamp } from "../lib/numbers.js";

const MOST_NEWS = 3; // events. When there are more at once we've been away, and they aren't news any more

/** What happened in this phase. A game begins with a `start`, the results with an `over`, and a lobby has no events. */
function ofThisPhase(events, phase) {
  if (phase === "lobby") return [];
  const first = events.findLastIndex(({ kind }) => kind === "start" || kind === "over");
  return events.slice(Math.max(0, first));
}

export class Table {
  me = null; // our id at this table
  room = null; // the server's newest description
  before = null; // and the one before it
  isNewTurn = false; // somebody's turn has just begun
  wasAway = false; // so much has happened in between that only the new description counts
  #newestEvent = 0; // they're numbered

  constructor(code) {
    this.code = code;
  }

  /**
   * Two lines aren't equally fast. What a new one says first can be older than the last thing the old one said. Wrong
   * answers don't matter here: each of them is told only once, and has a number in between.
   * @param {object} room a description
   */
  isAheadOf(room) {
    return Math.max(0, ...room.events.map(({ n }) => n)) < Math.floor(this.#newestEvent);
  }

  /** Takes a new description, and gives back what has just happened. */
  update(room) {
    const events = this.room ? room.events.filter(({ n }) => n > this.#newestEvent) : [];
    this.#newestEvent = Math.max(this.#newestEvent, ...room.events.map(({ n }) => n));
    this.before = this.room;
    this.room = room;

    // the turn can come back to the same player while we're away
    const hasPassed = events.some(({ kind }) => kind !== "wrong");
    this.isNewTurn = room.turn !== null && (hasPassed || room.turn !== this.before?.turn);

    // a server that has just taken us in doesn't know yet what has been typed in this turn
    if (room.turn !== null && !this.isNewTurn && !events.length) {
      this.player(room.turn).typed ||= this.before.players.find(({ id }) => id === room.turn).typed;
    }

    const news = ofThisPhase(events, room.phase); // we may have missed the end of a game
    this.wasAway = news.length > MOST_NEWS;
    return this.wasAway ? [] : news;
  }

  get isPlaying() {
    return this.room?.phase === "play";
  }

  get isMyTurn() {
    return this.isPlaying && this.room.turn === this.me;
  }

  get self() {
    return this.player(this.me);
  }

  player(id) {
    return this.room.players.find((player) => player.id === id);
  }

  /** Everyone with a donut on the table. Whoever sits down during a game waits for the next one. */
  get seated() {
    return this.room.players.filter(({ late }) => !late);
  }

  /** How far the rat has opened his mouth on this turn, from 0 to 1. He bites at 1. */
  hungerAt(time) {
    const { turn, opens, bites } = this.room;
    return turn ? clamp((time - opens) / (bites - opens), 0, 1) : 0;
  }
}
