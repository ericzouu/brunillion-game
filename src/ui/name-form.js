// Asks for a name for the leaderboard after a run. Saying no is fine.

import { cleanName } from "../core/leaderboard.js";
import { $ } from "../lib/dom.js";

const form = $("name-form");
const input = $("name-input");
const confirmation = $("name-confirmation");

/**
 * @param {object} options
 * @param {Function} options.onJoin gets the name
 * @param {Function} options.onDecline
 */
export function init({ onJoin, onDecline }) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = cleanName(input.value);
    if (!name) {
      input.focus();
      return;
    }
    hide();
    confirmation.textContent = `You're in, ${name}.`;
    confirmation.hidden = false;
    onJoin(name);
  });
  $("name-decline").addEventListener("click", () => {
    hide();
    onDecline();
  });
}

/** @param {string} name the one they used last time */
export function show(name) {
  input.value = name;
  form.hidden = false;
  confirmation.hidden = true;
}

/** Takes the form away. If it has the focus, the page gets that, so that the arrow keys still scroll it. */
export function hide() {
  if (form.contains(document.activeElement)) $("results-page").focus();
  form.hidden = true;
}
