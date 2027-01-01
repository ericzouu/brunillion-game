// The title screen's menu.

import { $ } from "../lib/dom.js";

const play = $("play-button");
const menu = document.querySelector(".menu");

export function init({ onPlay }) {
  play.addEventListener("click", onPlay);
}

/** What the play button says, and whether it can be pressed. */
export function setPlay(label, { isEnabled }) {
  play.textContent = label;
  play.disabled = !isEnabled;
}

/** Whether the player is looking at it, and not at another tab or a box that's open over it. */
export const isInView = () => !document.hidden && !document.querySelector("dialog[open]");

/** Fades the words and buttons away. The campus stays. */
export const leave = () => $("title-screen").classList.add("leaving");

/** Where the menu starts, down from the top of the window. */
export const menuTop = () => menu.offsetTop;
