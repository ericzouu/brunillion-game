// Shows our table on the page, in the picture and in sound: who is there, whose turn it is, and what happens.

import { $ } from "../lib/dom.js";
import { TIERS } from "./config.js";
import { isLow, layOutTable, nameSpot, seatPlayers, wordsSpot } from "./layout.js";
import { Bite } from "./scene/bite.js";
import { Scene } from "./scene/scene.js";
import * as sounds from "./sounds.js";
import { announce } from "./ui/announcer.js";
import * as answerBar from "./ui/answer-bar.js";
import * as answers from "./ui/answers.js";
import * as floatingWords from "./ui/floating-words.js";
import * as lobby from "./ui/lobby.js";
import * as questionCard from "./ui/question-card.js";
import * as results from "./ui/results.js";
import { showScreen } from "./ui/screens.js";
import * as seatLabels from "./ui/seats.js";
import * as tableTags from "./ui/table-tags.js";
import {
  biteWords,
  gainMessage,
  GAINED_WORDS,
  lobbyNote,
  spokenNews,
  wrongMessage,
} from "./wording.js";

const BITTEN = "var(--peach)"; // the color of the words after a bite
const WORDS_AFTER_BITE = 1300; // ms

const game = $("game");
const heading = $("menu-heading");
const questionHolder = $("question-holder");
const lobbyBox = $("lobby");

export class TablePresenter {
  #scene = new Scene($("table"), $("mascot"));
  #table = null; // there's none on the menu
  #layout; // where the table is in the window, and how big
  #seats = new Map(); // where everyone sits
  #bite = null; // while the rat is eating
  #isReadingResults = false; // until the player closes them, or a new game starts

  constructor() {
    this.showMenu();
    const observer = new ResizeObserver(() => this.#arrange());
    for (const element of [game, heading, questionHolder, lobbyBox]) observer.observe(element);
  }

  get #screen() {
    if (!this.#table) return "menu";
    return this.#isReadingResults ? "over" : this.#table.room.phase;
  }

  showMenu() {
    this.#table = null;
    this.#bite = null;
    this.#isReadingResults = false;
    answers.clear();
    answerBar.reset();
    seatLabels.clear();
    questionCard.hide();
    showScreen("menu");
    this.#arrange();
  }

  /**
   * The server has described our table.
   * @param {Table} table
   * @param {object[]} events what has just happened there
   */
  show(table, events) {
    const { room, before, me } = table;
    const isJustOver = room.phase === "over" && before?.phase !== "over";
    const isNewQuestion = before?.q && room.q?.q !== before.q.q;
    this.#table = table;
    if (isJustOver) this.#isReadingResults = true;
    if (table.isPlaying) this.#isReadingResults = false;
    if (table.wasAway) this.#forgetWhatHappened();
    if (!table.isPlaying) answers.clear();
    else if (!before || table.wasAway) this.#showEarlierAnswers();

    this.#showParts();
    if (isJustOver) results.show(room, me);
    this.#arrange();
    for (const event of events) this.#play(event);
    if (table.isNewTurn) this.#startTurn();
    if (isNewQuestion) answers.clearSoon(() => this.showAnswers());
    this.showAnswers();
    announce(spokenNews(before, room, events, me));
  }

  #forgetWhatHappened() {
    this.#bite = null;
    answers.clear();
    answerBar.clearSent();
  }

  /** What was said to this question before we came, or while we were away. */
  #showEarlierAnswers() {
    const { events, asking } = this.#table.room;
    if (!asking) return;
    const isFirst = ({ kind }) => kind === "start" || kind === "fresh" || kind === "bite";
    for (const { kind, id, name, tier } of events.slice(events.findLastIndex(isFirst) + 1)) {
      if (kind === "right") answers.add(id, { text: name, tier });
    }
  }

  /** Every part of the page that shows how things are now. */
  #showParts() {
    const { room, me, isPlaying } = this.#table;
    showScreen(this.#screen);
    seatLabels.show(this.#table);
    if (room.phase === "lobby") lobby.show(room, me);
    if (isPlaying) {
      questionCard.show(room);
      tableTags.show(this.#table);
      answerBar.show(this.#table);
    } else {
      questionCard.hide();
    }
  }

  /** The player has seen enough of them. */
  closeResults() {
    this.#isReadingResults = false;
    this.#showParts();
    this.#arrange();
  }

  #startTurn() {
    const { isMyTurn } = this.#table;
    answerBar.startTurn(isMyTurn);
    if (isMyTurn) sounds.yourTurn();
  }

  // ---- what happens ----

  #play(event) {
    switch (event.kind) {
      case "start":
        answers.clear();
        answerBar.reset();
        sounds.start();
        break;
      case "right":
        this.#playRight(event);
        break;
      case "wrong":
        this.#playWrong(event);
        break;
      case "bite":
        this.#playBite(event);
        break;
      case "over":
        if (event.id === this.#table.me) sounds.win();
        else sounds.gameOver();
    }
  }

  #playRight({ id, name, tier, gained }) {
    sounds.right(tier);
    if (gained) {
      sounds.gain();
      seatLabels.flash(id);
    }
    if (id === this.#table.me) {
      answerBar.clearSent();
      answerBar.showMessage(gainMessage(gained, this.#table.self.most));
    }
    answers.add(id, { text: name, tier });
    this.showAnswers();
    const { name: big, color } = TIERS[tier];
    this.#floatWords(id, { big, small: GAINED_WORDS[gained], color });
  }

  #playWrong(event) {
    answers.add(event.id, { text: event.text || "???" });
    if (event.id !== this.#table.me) return;
    answerBar.showMessage(wrongMessage(event, this.#table.self.name));
    answerBar.shake();
    sounds.wrong();
  }

  #playBite({ id, left, missed }) {
    const table = this.#table;
    const isMe = id === table.me;
    answerBar.showOpenAnswers(missed);
    if (isMe) answerBar.clear();
    if (table.room.asking) return; // we're late, and it's the next turn already

    this.#bite = new Bite(table.player(id), this.#seats.get(id).radius, performance.now());
    sounds.bite();
    if (left === 0) sounds.out();
    setTimeout(() => {
      const player = this.#table === table && table.player(id);
      if (player) this.#floatWords(id, { ...biteWords(left, isMe, player.name), color: BITTEN });
    }, WORDS_AFTER_BITE);
  }

  /** Words float up from a donut. They stay clear of your own answer, and of the question in a low window. */
  #floatWords(id, words) {
    const isMine = id === this.#table.me;
    const isCramped = isLow(game.clientHeight);
    floatingWords.show(words, {
      ...wordsSpot(this.#layout, this.#seats.get(id)),
      above: isMine ? answers.topOf(id) : undefined,
      below: isCramped ? bottomOf(questionHolder) + 34 : undefined,
    });
  }

  /** The boxes with everyone's answers, and with what's being typed. */
  showAnswers() {
    answers.show({ table: this.#layout, seats: this.#seats, typedBy: (id) => this.typedBy(id) });
  }

  /** What a player is typing in their turn. */
  typedBy(id) {
    const { room, me } = this.#table;
    if (room.turn !== id) return "";
    if (id !== me) return this.#table.player(id).typed;
    return answers.isWrong(me) ? "" : answerBar.typedText(); // a wrong answer stays in there
  }

  /** The player typed something. */
  showTyping() {
    if (this.#table.isMyTurn) answers.remove(this.#table.me);
    this.showAnswers();
  }

  // ---- the picture ----

  /** Fits the table into the window, and puts everyone's name and answer where their donut is. */
  #arrange() {
    const { clientWidth: width, clientHeight: height } = game;
    game.classList.toggle("low", isLow(height)); // comes first, since it changes the sizes below
    this.#layout = layOutTable({
      width,
      height,
      screen: this.#screen,
      headingBottom: bottomOf(heading),
      questionBottom: bottomOf(questionHolder),
      lobby: { width: lobbyBox.offsetWidth, height: lobbyBox.offsetHeight },
    });
    this.#scene.setLayout(this.#layout);

    const { seated = [], me } = this.#table ?? {}; // nobody sits there on the menu
    const ids = seated.map(({ id }) => id);
    this.#seats = seatPlayers(this.#layout, ids, me);
    for (const [id, seat] of this.#seats) seatLabels.place(id, nameSpot(this.#layout, seat));
    this.showAnswers();
  }

  /**
   * @param {number} now
   * @param {number} elapsed seconds since the last frame
   * @param {number} serverTime
   */
  draw(now, elapsed, serverTime) {
    const table = this.#table;
    if (this.#bite?.isOver(now)) this.#bite = null;
    const hunger = table && !this.#bite ? table.hungerAt(serverTime) : 0;
    this.#scene.draw(now, elapsed, {
      screen: this.#screen,
      players: table?.seated ?? [],
      seats: this.#seats,
      turn: table?.room.turn ?? null,
      hunger,
      bite: this.#bite,
    });
    sounds.updateHeartbeat(now, hunger);
    if (this.#screen === "lobby") lobby.showNote(lobbyNote(table.room, table.me, serverTime));
  }
}

const bottomOf = (element) => element.offsetTop + element.offsetHeight;
