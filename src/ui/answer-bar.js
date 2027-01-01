// The answer box along the bottom, with its timer and the message above it.

import { ANSWER_SECONDS } from "../config.js";
import { $, make, setText } from "../lib/dom.js";

const LOW = 5; // seconds left when it all turns red
const HONEY_HEIGHT = 42; // in a full jar, in pixels

const input = $("answer-input");
const message = $("answer-message");

export function init({ onSubmit }) {
  $("answer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    onSubmit(input.value);
  });
  input.addEventListener("input", clearMessage);
}

/** Gets it ready for a new prompt. */
export function open() {
  clearMessage();
  input.value = "";
  input.focus();
}

/** What's in the box, sent or not. */
export const typedText = () => input.value;

/** The timer is a jar of honey running out, and a line under the box that gets shorter. */
export function showTime(secondsLeft) {
  const share = Math.max(0, secondsLeft / ANSWER_SECONDS);
  const seconds = Math.max(0, Math.ceil(secondsLeft));
  setText($("seconds-left"), seconds);
  $("honey").style.height = `${share * HONEY_HEIGHT}px`;
  $("fuse").style.width = `${share * 100}%`;
  $("answer-bar").classList.toggle("low", seconds <= LOW);
}

function clearMessage() {
  message.className = "";
  message.textContent = "";
}

/** Says the answer isn't on the list, and selects it so typing replaces it. */
export function showMiss(text) {
  message.className = "";
  message.textContent = `${quote(text)} isn't on our list. Try again.`;
  input.select();
}

/** Puts the answer we think they meant in the box, for them to confirm. */
export function showSuggestion(typed, name) {
  message.className = "suggestion";
  message.replaceChildren(
    make("s", "", quote(typed)),
    " \u2192 ",
    make("b", "", `\u201c${name}\u201d`),
    make("small", "", "Press Go again to confirm, or keep typing"),
  );
  input.value = name;
  input.focus();
}

/** The start of what they typed, in quotation marks. */
const quote = (text) => `\u201c${text.trim().slice(0, 28)}\u201d`;
