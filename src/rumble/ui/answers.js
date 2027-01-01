// The box beside each donut: what that player is typing, or their latest answer.

import { $, make } from "../../lib/dom.js";
import { TIERS } from "../config.js";
import { answerSpot, widestAnswer } from "../layout.js";

const STAY = 1500; // ms. Answers to the last question stay up for a moment

const boxes = new Map(); // by player id
const answers = new Map(); // everyone's latest answer, by player id. The newest one is last

/** @param {{ text: string, tier?: number }} answer without a tier it was wrong */
export function add(id, answer) {
  answers.delete(id);
  answers.set(id, answer);
}

export const remove = (id) => answers.delete(id);
export const clear = () => answers.clear();

export const isWrong = (id) => answers.has(id) && answers.get(id).tier === undefined;

/** Takes away the answers there are now, in a moment. `onCleared` is called after that. */
export function clearSoon(onCleared) {
  const old = [...answers];
  setTimeout(() => {
    for (const [id, answer] of old) if (answers.get(id) === answer) answers.delete(id);
    onCleared();
  }, STAY);
}

/**
 * @param {object} view
 * @param {object} view.table from layout.js
 * @param {Map} view.seats from layout.js
 * @param {(id: number) => string} view.typedBy what this player is typing
 */
export function show({ table, seats, typedBy }) {
  for (const [id, box] of boxes) {
    if (seats.has(id)) continue;
    box.remove();
    boxes.delete(id);
  }

  const newest = [...answers.values()].at(-1);
  const pageWidth = $("game").clientWidth;
  for (const [id, seat] of seats) {
    const box = boxes.get(id) ?? addBox(id);
    const answer = answers.get(id);
    const typed = typedBy(id);
    box.hidden = !typed && !answer;
    if (box.hidden) continue;

    const isOld = !typed && answer !== newest;
    if (typed) showTyped(box, typed);
    else showAnswer(box, answer, isOld);
    const widest = typed ? Infinity : widestAnswer(table, seat, pageWidth, isOld);
    box.style.setProperty("--widest", Number.isFinite(widest) ? `${widest}px` : "");

    const size = { width: box.offsetWidth, height: box.offsetHeight };
    const { x, y } = answerSpot(table, seat, size, pageWidth);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
  }
}

function addBox(id) {
  const box = make("div");
  $("answers").append(box);
  boxes.set(id, box);
  return box;
}

function showTyped(box, text) {
  box.textContent = text;
  box.className = "answer typed";
}

function showAnswer(box, answer, isOld) {
  const tier = TIERS[answer.tier];
  box.textContent = answer.text;
  box.className = "answer";
  box.classList.toggle("wrong", !tier);
  box.classList.toggle("old", isOld);
  box.style.setProperty("--color", tier?.color ?? "");
}

/** The top edge of a player's box, in px, or undefined if it isn't there. */
export function topOf(id) {
  const box = boxes.get(id);
  if (!box || box.hidden) return undefined;
  return box.offsetTop - box.offsetHeight / 2; // its place is that of its middle
}
