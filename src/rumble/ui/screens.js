// Which part of the page shows: the menu, the lobby, a game or its results.

import { $ } from "../../lib/dom.js";

const PARTS = {
  menu: ["menu"],
  lobby: ["lobby"],
  play: ["table-tag", "donuts-tag", "answer-bar"],
  over: ["results"],
};

const SETTLING = 400; // ms

let current = null;
let changedAt = -Infinity;

export function init() {
  addEventListener("click", ignoreLateClick, { capture: true });
}

/** The second half of a double click, when the first changed the screen. It isn't meant for what's there now. */
function ignoreLateClick(event) {
  const isPress = event.detail > 0; // and not a key
  if (!isPress || performance.now() - changedAt > SETTLING) return;
  event.preventDefault();
  event.stopPropagation();
}

export function showScreen(screen) {
  if (screen === current) return;
  if (current) changedAt = performance.now();
  current = screen;
  $("game").dataset.screen = screen; // the styles use it
  for (const [name, ids] of Object.entries(PARTS)) {
    for (const id of ids) $(id).hidden = name !== screen;
  }
}
