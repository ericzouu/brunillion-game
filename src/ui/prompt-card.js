// The card with the prompt on it, and the countdown under it while there's time to read.

import { $ } from "../lib/dom.js";

/** @param {string} label like "Prompt 3 of 7" */
export function show(label, question) {
  $("prompt-label").textContent = label;
  $("prompt-text").textContent = question;
}

export function showCountdown(seconds) {
  $("countdown-seconds").textContent = Math.max(0, Math.ceil(seconds));
}
