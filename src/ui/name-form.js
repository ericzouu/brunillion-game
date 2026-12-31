// Asks for a name for the leaderboard after a run. Saying no is fine.

import { $ } from "../lib/dom.js";
import { tidyText } from "../lib/text.js";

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
    const name = tidyText(input.value);
    if (!name) {
      input.focus();
      return;
    }
    input.blur();
    hide();
    confirmation.textContent = `You're in, ${name}. Your score can take a few seconds to show up.`;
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

export function hide() {
  form.hidden = true;
}
