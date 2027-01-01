// The box at a table whose game hasn't started: its code, who we're waiting for, and the invite link.

import { $, setText } from "../../lib/dom.js";
import { wait } from "../../lib/time.js";

const note = $("lobby-note");
const startButton = $("start-button");
const copyButton = $("copy-button");
const COPY_LABEL = copyButton.textContent;

/**
 * @param {object} options
 * @param {Function} options.onStart
 * @param {() => string} options.inviteLink
 */
export function init({ onStart, inviteLink }) {
  startButton.addEventListener("click", onStart);
  copyButton.addEventListener("click", async () => {
    const link = inviteLink();
    try {
      await navigator.clipboard.writeText(link);
      copyButton.textContent = "Copied";
    } catch {
      copyButton.textContent = link; // at least they can read it
    }
    await wait(2000);
    copyButton.textContent = COPY_LABEL;
  });
}

export function show(room, me) {
  $("lobby-kind").textContent = room.open ? "Public table" : "Private table";
  $("lobby-code").textContent = room.code;
  startButton.hidden = room.host !== me;
  const connected = room.players.filter(({ on }) => on);
  startButton.disabled = connected.length < 2; // the server wouldn't begin either
}

export const showNote = (text) => setText(note, text);
