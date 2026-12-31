// The button that turns the sound off and on.

import { $ } from "../lib/dom.js";

const SPEAKER = "M0 5h3v4H0zM3 4h2v6H3zM5 2h2v10H5zM7 0h2v14H7z";
const WAVES = "M11 5h2v4h-2zM14 2h2v10h-2z";
const CROSS = "M11 4h2v2h-2zM15 4h2v2h-2zM13 6h2v2h-2zM11 8h2v2h-2zM15 8h2v2h-2z";

const button = $("sound-button");

export function init({ onToggle }) {
  button.addEventListener("click", onToggle);
}

export function show(isMuted) {
  button.title = isMuted ? "Sound off" : "Sound on";
  button.setAttribute("aria-pressed", !isMuted);
  button.querySelector("path").setAttribute("d", SPEAKER + (isMuted ? CROSS : WAVES));
}
