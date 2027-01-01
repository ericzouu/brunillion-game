// The menu: your name, and the ways to get to a table.

import { $ } from "../../lib/dom.js";
import { playerName } from "../../services/player.js";

const nameInput = $("name-input");
const playButton = $("play-button");
const codeInput = $("code-input");
const note = $("menu-note");

const PLAY_LABEL = playButton.textContent;

let invitedTo = ""; // the table that the main button leads to. Without one it's any table

/** @param {{ onJoin: Function }} options gets how to find a table, or the code of one */
export function init({ onJoin }) {
  nameInput.value ||= playerName(); // they may have started to type while the page was still loading

  const play = () => onJoin(invitedTo ? { code: invitedTo } : { how: "quick" });
  playButton.addEventListener("click", play);
  nameInput.addEventListener("keydown", ({ key }) => {
    if (key === "Enter" && invitedTo) play(); // without an invitation they may want another button
  });

  $("host-public-button").addEventListener("click", () => onJoin({ how: "public" }));
  $("host-private-button").addEventListener("click", () => onJoin({ how: "private" }));
  $("code-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const code = codeInput.value.trim();
    if (code.length === 4) onJoin({ code });
    else showTrouble("A table code has four letters.");
  });

  $("rules-button").addEventListener("click", () => $("rules").showModal());
}

export const typedName = () => nameInput.value.trim();
export const isInvited = () => invitedTo !== "";

/** The main button leads to this table now, since that's what the player came for. */
export function showInvite(code) {
  invitedTo = code;
  playButton.textContent = `Join table ${code}`;
  showCode(code);
  showNote(`You're invited to table ${code}. Add your name and press Join.`);
}

export function forgetInvite() {
  invitedTo = "";
  playButton.textContent = PLAY_LABEL;
}

/** Fills in a table's code, so that one press leads there. */
export function showCode(code) {
  codeInput.value = code;
}

export function showNote(text) {
  note.textContent = text;
}

/** Says what went wrong. On a phone, or under a long list of tables, that would be out of sight. */
export function showTrouble(text) {
  if (text === note.textContent) return; // they know, and may be looking at something else by now
  showNote(text);
  note.scrollIntoView({ block: "center" });
}
