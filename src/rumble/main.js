// Ratty Rumble. The server runs the tables. The page shows ours, and sends what the player does. All of its parts
// come together here.

import { isLocal } from "../environment.js";
import { startLoop } from "../lib/time.js";
import { savePlayerName } from "../services/player.js";
import { isMuted, setMuted, wake } from "../sound/synth.js";
import * as keyboardFit from "../ui/keyboard-fit.js";
import { SERVER_URL } from "./config.js";
import { Connection } from "./connection.js";
import { codeIn } from "./invite.js";
import { forgetTable, isOurTable, rememberTable, seatKey, shareSeat } from "./seat.js";
import { ServerClock } from "./server-clock.js";
import * as tableList from "./table-list.js";
import { TablePresenter } from "./table-presenter.js";
import { Table } from "./table.js";
import * as answerBar from "./ui/answer-bar.js";
import * as cornerButtons from "./ui/corner-buttons.js";
import * as donutPicker from "./ui/donut-picker.js";
import * as lobby from "./ui/lobby.js";
import * as menu from "./ui/menu.js";
import * as notice from "./ui/notice.js";
import * as publicTables from "./ui/public-tables.js";
import * as results from "./ui/results.js";
import * as screens from "./ui/screens.js";

const TYPING_PAUSE = 100; // ms between two messages at least. The server ends a line that says too much
const TIME_TO_ARRIVE = 500; // ms. An answer can still be on its way when the line changes
const PRESS_LASTS = 20000; // ms. An older press must not start a game all of a sudden

const clock = new ServerClock();
const presenter = new TablePresenter();
const connection = new Connection(isLocal ? `ws://${location.host}/rumble` : SERVER_URL, {
  onMessage: hear,
  onLost() {
    if (table) notice.showSoon();
    else menu.showTrouble("Can't reach the table. Trying again…");
  },
  onGiveUp() {
    if (table) menu.showInvite(table.code); // so that one press leads back
    goToMenu("Ratty Rumble can't be reached right now. Try again in a few minutes.");
  },
});

let table = null; // ours. There's none on the menu
let isNewLine = false; // the server hasn't described the table on this line yet
let seatedAt = 0; // when we got our seat on this line
let request = null; // an answer, a start or a new game that the server hasn't reacted to

let typingTimer = null;
let typingSentAt = 0;

connectPage();
start();
shareSeat(() => {
  if (!table) return;
  connection.stop();
  hear({ t: "no", why: "You opened this table in another tab." });
});

function connectPage() {
  keyboardFit.init();
  screens.init();

  menu.init({ onJoin: join });
  donutPicker.init();
  publicTables.init({ onJoin: (code) => join({ code }) });
  tableList.init({ onList: publicTables.show, onTrouble: publicTables.showTrouble });

  lobby.init({
    onStart: () => ask({ t: "start" }),
    inviteLink: () => `${location.origin}${location.pathname}?${table.code}`,
  });
  answerBar.init({ onAnswer: answer, onType: type });
  results.init({ onPlayAgain: playAgain, onLeave: leave });

  cornerButtons.init({
    onLeave() {
      if (table) leave();
      else location.href = "/";
    },
    onToggleSound() {
      wake();
      setMuted(!isMuted());
      cornerButtons.showSound(isMuted());
    },
  });
  cornerButtons.showSound(isMuted());

  // browsers don't allow sound before a click or a key, and after a refresh they want a new one
  for (const type of ["click", "keydown"]) {
    addEventListener(type, () => isMuted() || wake(), { capture: true });
  }
}

/** Goes back to the table after a refresh. Otherwise it's the menu, maybe with an invitation. */
function start() {
  const code = codeIn(location.search);
  if (code) menu.showInvite(code); // for our own table too, because the way back can take a while
  if (isOurTable(code)) join({ code });

  // a frame counts for a tenth of a second at most, so that nothing jumps after a pause
  const drawFrame = (now, elapsed) => presenter.draw(now, Math.min(0.1, elapsed), clock.now());
  startLoop(drawFrame, () => !table?.isPlaying); // nothing moves fast before a game and after it
}

// ---- getting a seat, and giving it up ----

/**
 * @param {object} wish
 * @param {"quick" | "public" | "private"} [wish.how] the kind of table to find
 * @param {string} [wish.code] of the table, if it has to be a certain one
 */
function join({ how = "", code = "" }) {
  const name = menu.typedName();
  if (name) savePlayerName(name);
  menu.showNote("Finding your table…");
  if (isOurTable(code)) how = undefined; // tells the server that we're coming back
  connection.join({ how, code, key: seatKey, name, icing: donutPicker.picked() });
}

function leave() {
  connection.leave();
  forgetWayBack();
  goToMenu();
}

/** Neither the main button nor a refresh leads to the table any more. */
function forgetWayBack() {
  forgetTable();
  history.replaceState(null, "", location.pathname);
  menu.forgetInvite();
}

/** @param {string} [reason] why we have to */
function goToMenu(reason = "") {
  table = null;
  request = null;
  notice.hide();
  cornerButtons.showLeave(false);
  tableList.start();
  presenter.showMenu();
  if (reason) menu.showTrouble(reason);
}

// ---- what the server says ----

function hear(message) {
  switch (message.t) {
    case "you":
      takeSeat(message);
      break;
    case "room":
      showRoom(message);
      break;
    case "typing":
      showTyping(message);
      break;
    case "no":
      if (table) menu.showCode(table.code); // they may want to go back, with a new seat
      forgetWayBack();
      goToMenu(message.why);
  }
}

/** We have a seat. On a new line it's the one we had before. */
function takeSeat({ id, code }) {
  isNewLine = true;
  seatedAt = performance.now();
  notice.hide();
  if (code !== table?.code) sitDownAt(code);
  table.me = id;
}

function sitDownAt(code) {
  table = new Table(code);
  rememberTable(code);
  history.replaceState(null, "", `?${code}`);
  cornerButtons.showLeave(true);
  menu.showNote("");
  tableList.stop();
  document.activeElement.blur(); // puts a phone's keyboard away
}

function showRoom(room) {
  // what the old line has told us already is on its way here too
  const isJustSeated = isNewLine && performance.now() - seatedAt < TIME_TO_ARRIVE;
  if (isJustSeated && table.isAheadOf(room)) return;

  const events = table.update(room);
  clock.hear(room.now, isNewLine);

  const isNewPhase = room.phase !== table.before?.phase;
  const isAboutUs = events.some(({ id }) => id === table.me);
  if (table.isNewTurn || isNewPhase || isAboutUs) request = null;
  presenter.show(table, events);

  if (isNewLine && request) askAgain(request);
  else if (isNewLine || table.isNewTurn) sendTyping();
  isNewLine = false;
}

/** What somebody is typing in their turn. */
function showTyping({ id, text }) {
  const player = table.player(id);
  if (!player) return; // it came too late, and the turn or the player is gone
  player.typed = text;
  presenter.showAnswers();
}

// ---- what the player does ----

/** Asks the server for something, and remembers it for a while, because the line can end before it gets there. */
function ask(message) {
  request = message;
  connection.send(message);
  setTimeout(() => {
    if (message === request) request = null;
  }, PRESS_LASTS);
}

/** Sends something again on a new line, unless it did arrive. An answer must not count twice. */
function askAgain(message) {
  setTimeout(() => {
    if (message === request) connection.send(message);
  }, TIME_TO_ARRIVE);
}

function playAgain() {
  const isStillOver = table.room.phase === "over"; // or somebody else was quicker
  if (isStillOver) ask({ t: "again" });
  presenter.closeResults();
}

function answer(text) {
  if (!table.isMyTurn) {
    answerBar.showMessage("Wait for your turn.", { isBrief: true });
    return;
  }
  clearTimeout(typingTimer); // it isn't typing any more, it's the answer
  typingTimer = null;
  ask({ t: "say", text });
  answerBar.markAsSent();
}

function type() {
  presenter.showTyping();
  sendTyping();
}

/** Shows the others what we're typing in our turn. */
function sendTyping() {
  if (!table.isMyTurn || typingTimer) return; // the timer takes the newest letters along
  const pause = typingSentAt + TYPING_PAUSE - performance.now();
  typingTimer = setTimeout(() => {
    typingTimer = null;
    typingSentAt = performance.now();
    if (table?.isMyTurn) connection.send({ t: "type", text: presenter.typedBy(table.me) });
  }, pause);
}
