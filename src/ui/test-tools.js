// A drawer of buttons for trying things out. It's only there when the address ends in ?test.

import { TIERS } from "../config.js";
import { $, make } from "../lib/dom.js";

const toggle = $("test-tools-button");
const drawer = $("test-tools");
const missedDialog = $("missed-answers");

let tierButtons = [];

/**
 * @param {object} options
 * @param {Function} options.onAnswer pretends an answer from a tier was given
 * @param {Function} options.onPause gives back whether the clock is stopped now
 * @param {Function} options.onTimeOut
 * @param {Function} options.onReset
 * @param {Function} options.missedAnswers gives the answers turned down in this browser: [text, times] pairs
 * @param {Function} options.onClearMissed
 */
export function init({ onAnswer, onPause, onTimeOut, onReset, missedAnswers, onClearMissed }) {
  toggle.addEventListener("click", () => {
    drawer.hidden = !drawer.hidden;
    toggle.setAttribute("aria-expanded", !drawer.hidden);
  });

  tierButtons = TIERS.map(({ name, pts, color }, tier) => {
    const button = makeButton(`${name} +${pts}`, () => onAnswer(tier));
    button.style.setProperty("--tier-color", color);
    return button;
  });
  const pause = makeButton("Pause timer", () => {
    pause.textContent = onPause() ? "Resume timer" : "Pause timer";
  });
  drawer.append(
    ...tierButtons,
    pause,
    makeButton("Missed answers", () => showMissed(missedAnswers())),
    makeButton("Run out of time", onTimeOut),
    makeButton("Reset", onReset),
  );

  $("missed-close").addEventListener("click", () => missedDialog.close());
  $("missed-clear").addEventListener("click", () => {
    onClearMissed();
    missedDialog.close();
  });
}

function makeButton(text, onClick) {
  const button = make("button", "", text);
  button.addEventListener("click", onClick);
  return button;
}

export function show() {
  toggle.hidden = false;
}

/** The tier buttons only work while an answer is wanted. */
export function setAnswering(isAnswering) {
  for (const button of tierButtons) button.disabled = !isAnswering;
}

function showMissed(answers) {
  const rows = answers.map(([text, times]) => make("div", "", `${text} (${times})`));
  $("missed-list").replaceChildren(...(rows.length ? rows : ["None yet."]));
  missedDialog.showModal();
}
