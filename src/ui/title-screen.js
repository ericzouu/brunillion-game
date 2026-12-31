// The title screen's menu.

import { $ } from "../lib/dom.js";

const play = $("play-button");
const menu = document.querySelector(".menu");

export function init({ onPlay }) {
  play.addEventListener("click", onPlay);
}

export function setPlayLabel(text) {
  play.textContent = text;
}

/** The run has been started, so it can't be started again. */
export function disablePlay() {
  play.disabled = true;
}

/** The day's prompts didn't arrive, so there's nothing to play. The button tries again. */
export function showLoadError() {
  play.textContent = "Couldn't load. Try again";
  play.addEventListener("click", () => location.reload());
}

/** Fades the words and buttons away. The campus stays. */
export const leave = () => $("title-screen").classList.add("leaving");

/** Where the menu starts, down from the top of the window. */
export const menuTop = () => menu.offsetTop;
