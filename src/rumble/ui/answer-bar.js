// The box for your answer, and the two lines above it: a message to you, and whose turn it is.

import { $, make, replay } from "../../lib/dom.js";
import { openAnswersMessage, placeholder } from "../wording.js";

const ONE_LINE = 35; // px. A message with two lines is taller than this

const form = $("answer-form");
const input = $("answer-input");
const message = $("answer-message");

let isBrief = false; // the message is only about this turn
let sent = null; // your last answer, while the box still holds it

/**
 * @param {object} options
 * @param {Function} options.onAnswer gets what was typed
 * @param {Function} options.onType
 */
export function init({ onAnswer, onType }) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = typedText().trim();
    if (text) onAnswer(text);
    input.focus(); // so that a phone's keyboard stays open after a press on the button
  });
  input.addEventListener("input", () => {
    sent = null;
    onType();
  });
}

export const typedText = () => input.value;

/** @param {Table} table */
export function show(table) {
  const { room, self, isMyTurn } = table;
  const isWatching = self.bites === 0;
  if (isWatching) input.value = "";
  input.disabled = isWatching;
  $("answer-button").disabled = isWatching;
  input.placeholder = placeholder(self, isMyTurn, $("game").clientWidth);

  const line = $("turn-line");
  if (isMyTurn) line.replaceChildren(make("b", "", "You're up"));
  else if (room.turn) line.replaceChildren(make("b", "", table.player(room.turn).name), " is up");
  else line.replaceChildren(room.q ? "The rat is eating" : ""); // not before the first question
}

/** Somebody's turn has begun. */
export function startTurn(isMine) {
  if (isMine || isBrief) showMessage("");
  if (isMine) input.focus();
}

/** @param {{ isBrief?: boolean }} [options] a brief message goes away with the next turn, and others with yours */
export function showMessage(text, options = {}) {
  message.textContent = text;
  isBrief = options.isBrief ?? false;
}

/** The most common answers that nobody has said, as many of them as fit on one line. */
export function showOpenAnswers(names) {
  for (let length = names.length; length >= 0; length--) {
    showMessage(openAnswersMessage(names.slice(0, length)), { isBrief: true });
    if (message.offsetHeight < ONE_LINE) return;
  }
}

/** Selects what was sent, so that the next letter starts a new answer. */
export function markAsSent() {
  sent = input.value;
  input.select();
}

/** Empties the box after a right answer, unless the player is typing the next one already. */
export function clearSent() {
  if (sent !== null) clear();
}

export function clear() {
  input.value = "";
  sent = null;
}

/** For a new game. */
export function reset() {
  clear();
  showMessage("");
}

export const shake = () => replay(form, "wrong");
