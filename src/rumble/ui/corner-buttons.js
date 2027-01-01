// The buttons in the top corners: one goes back, and the other turns the sound off and on.

import { $ } from "../../lib/dom.js";

const leaveButton = $("leave-button");
const soundButton = $("sound-button");

export function init({ onLeave, onToggleSound }) {
  leaveButton.addEventListener("click", onLeave);
  soundButton.addEventListener("click", onToggleSound);
}

export function showLeave(isAtTable) {
  leaveButton.textContent = isAtTable ? "Leave" : "Back";
}

export function showSound(isMuted) {
  soundButton.textContent = isMuted ? "Sound off" : "Sound on";
  soundButton.setAttribute("aria-pressed", !isMuted);
}
