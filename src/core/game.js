// The rules of a run. Nothing in here knows how the game looks or sounds.
//
// Every prompt goes through four phases, and then the run is over:
//
//   ready   the prompt is up, so it can be read before the clock starts
//   ask     the clock is running and answers are accepted
//   ride    the answer's points are taking Bruno down. This is skipped if there weren't any
//   land    the result is showing, until the player moves on
//   over    every prompt is done
//
// Before any of that the phase is "start", the title screen. It's "leaving" while a finished run fades out to make
// way for a new one, and when the page is about to load again.

import { ANSWER_SECONDS, READING_SECONDS, TIERS } from "../config.js";
import { findAnswer, isExact } from "./answers.js";

const OUT_OF_TIME = { name: "Out of time", pts: 0, note: "Bruno stays put" };
const TRICK_QUESTION = { name: "Trick question", pts: 0, note: "There isn't one" };
const NO_TIER_COLOR = "#6f9a8c";

export class Game {
  phase = "start";
  set = null; // the day being played: { day, perDay, prompts }
  round = 0; // which prompt we're on, from 0
  points = 0;
  log = []; // one { said, name, pts, color } for every prompt so far. Saved runs use these names
  result = null; // how the last prompt went: a tier's fields, plus { tier, said, note }
  clock = 0; // seconds left to read or to answer
  paused = false; // stops the answer clock, for testing

  #listener;

  /**
   * @param listener Told what happens, so it can decide what to show:
   *   onPhase(phase), onClock(secondsLeft), onMiss(text), onSuggest(text, name), and onScore() as soon as
   *   a prompt's points are in.
   */
  constructor(listener) {
    this.#listener = listener;
  }

  get prompts() {
    return this.set.prompts;
  }

  get prompt() {
    return this.prompts[this.round];
  }

  /** Undefined on the last prompt. */
  get nextPrompt() {
    return this.prompts[this.round + 1];
  }

  get maxPoints() {
    return this.set.perDay * 100;
  }

  /** "Prompt 3 of 7", or "Bonus prompt" for the extra one some days have. */
  get promptLabel() {
    const isBonus = this.round >= this.set.perDay;
    return isBonus ? "Bonus prompt" : `Prompt ${this.round + 1} of ${this.set.perDay}`;
  }

  /** Starts from the first prompt. */
  start() {
    this.round = 0;
    this.points = 0;
    this.log = [];
    this.#read();
  }

  /** Carries on with a run that was left part way. */
  resume({ round, points, log }) {
    Object.assign(this, { round, points, log });
    this.#read();
  }

  /** Goes straight to the end of a run that was finished earlier. A bonus prompt in it may be gone by now. */
  showFinished({ points, log }) {
    const round = this.prompts.length;
    Object.assign(this, { round, points, log: log.slice(0, round) });
    this.#enter("over");
  }

  /** Counts the clock down. `typed` is what's in the answer box, in case time runs out. */
  tick(seconds, typed) {
    const reading = this.phase === "ready";
    const answering = this.phase === "ask" && !this.paused;
    if (!reading && !answering) return;

    this.clock -= seconds;
    this.#listener.onClock(this.clock);
    if (this.clock > 0) return;
    if (reading) this.#ask();
    else this.#timeUp(typed);
  }

  submit(text) {
    if (this.phase !== "ask" || !text.trim()) return;
    const answer = findAnswer(this.prompt, text);
    if (!answer) this.#listener.onMiss(text);
    else if (isExact(text, answer.name)) this.#accept(answer);
    else this.#listener.onSuggest(text, answer.name);
  }

  /** The ride is over. */
  land() {
    this.#enter("land");
  }

  next() {
    if (this.phase !== "land") return;
    this.round++;
    if (this.round < this.prompts.length) this.#read();
    else this.#enter("over");
  }

  /** Puts everything away, before the screen fades out or the page loads again. */
  leave() {
    this.#enter("leaving");
  }

  /** Ends the prompt with an answer from this tier. Only the test tools use it. */
  pretendAnswer(tier) {
    if (this.phase === "ask") this.#finish(TIERS[tier]);
  }

  #enter(phase) {
    this.phase = phase;
    this.#listener.onPhase(phase);
  }

  #read() {
    this.clock = READING_SECONDS;
    this.#enter("ready");
  }

  #ask() {
    this.clock = ANSWER_SECONDS;
    this.#enter("ask");
  }

  /** A real answer in the box still counts, even one we'd have asked the player to confirm. */
  #timeUp(typed) {
    const answer = typed.trim() && findAnswer(this.prompt, typed);
    if (answer) this.#accept(answer);
    else this.#finish(this.prompt.bonus ? TRICK_QUESTION : OUT_OF_TIME);
  }

  #accept(answer) {
    // a prompt can have its own message for an answer, called its cheer
    const cheers = this.prompt.cheer ?? {};
    const cheer = Object.hasOwn(cheers, answer.name) ? cheers[answer.name] : "";
    this.#finish(TIERS[answer.tier], answer.name, cheer);
  }

  #finish(outcome, said = "", cheer = "") {
    const { name, pts, color = NO_TIER_COLOR, note } = outcome;
    this.prompt.scored = true; // its answers keep the rarity they had, even if new numbers arrive
    this.points += pts;
    this.log.push({ said: said || name, name, pts, color });
    this.result = { ...outcome, tier: TIERS.indexOf(outcome), said, note: cheer || note };
    this.#listener.onScore();
    if (this.phase === "leaving") return; // the listener left, because another tab was first
    this.#enter(pts ? "ride" : "land");
  }
}
