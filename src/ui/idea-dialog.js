// The box for suggesting a prompt, opened from the title screen.

import { $, closeOnOutsideClick } from "../lib/dom.js";
import { tidyText } from "../lib/text.js";

const dialog = $("idea-dialog");
const form = $("idea-form");
const input = $("idea-input");
const thanks = $("idea-thanks");
const close = $("idea-close");

/**
 * @param {object} options
 * @param {Function} options.onOpen
 * @param {Function} options.onSubmit gets the suggestion
 */
export function init({ onOpen, onSubmit }) {
  $("idea-button").addEventListener("click", () => {
    onOpen();
    open();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const idea = tidyText(input.value);
    if (!idea) return;
    onSubmit(idea);
    showThanks(true);
    close.focus();
  });
  $("idea-cancel").addEventListener("click", () => dialog.close());
  close.addEventListener("click", () => dialog.close());
  closeOnOutsideClick(dialog);
}

function open() {
  input.value = "";
  showThanks(false);
  dialog.showModal();
  input.focus();
}

function showThanks(isSent) {
  form.hidden = isSent;
  thanks.hidden = !isSent;
}
