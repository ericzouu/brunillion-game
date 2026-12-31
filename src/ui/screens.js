// Which parts of the page show, and the fade between the title screen and the game.

import { $, replay } from "../lib/dom.js";
import { wait } from "../lib/time.js";

const FADE_TIME = 320; // ms, a little longer than in the styles

/** The phases of a run that each part shows in. */
const PARTS = {
  "prompt-card": ["ready", "ask"],
  countdown: ["ready"],
  "answer-bar": ["ask"],
  "next-button": ["land"],
  "results-page": ["over"],
};

export function showPhase(phase) {
  for (const [id, phases] of Object.entries(PARTS)) $(id).hidden = !phases.includes(phase);
  $("game").dataset.phase = phase; // the styles animate some parts by phase
}

/** Swaps the title screen for the game. */
export function showGame() {
  $("title-screen").hidden = true;
  $("game").hidden = false;
}

/** Covers the page. It's done once nothing can be seen. */
export function fadeOut() {
  $("fade").classList.add("on");
  return wait(FADE_TIME);
}

export const fadeIn = () => $("fade").classList.remove("on");

/** Makes the readouts and the result jump, for when the elevator stops. */
export const jolt = () => replay($("game"), "jolt");
export const stopJolt = () => $("game").classList.remove("jolt");
