// The readouts along the top during a run: the floor, the points, and a square for each prompt.

import { $, make, setText } from "../lib/dom.js";
import { clamp } from "../lib/numbers.js";

const COUNT_TIME = 520; // ms

let points = 0;
let count = null; // the points while they run up: { from, to, startedAt, lastTick, onTick }

export function showFloor(name) {
  setText($("floor"), name);
}

/**
 * Fills in the squares.
 * @param {object} progress
 * @param {number} progress.round the prompt we're on, from 0
 * @param {number} progress.total how many prompts there are
 * @param {string} progress.label like "Prompt 3 of 7"
 * @param progress.log the answers so far, for their colors
 */
export function showProgress({ round, total, label, log }) {
  const squares = Array.from({ length: total }, (_, i) => {
    const square = make("i");
    square.classList.toggle("done", i < round);
    square.classList.toggle("current", i === round);
    if (log[i]) square.style.setProperty("--tier-color", log[i].color);
    return square;
  });
  $("progress-squares").replaceChildren(...squares);
  $("progress-label").textContent = label;
}

export function showPoints(value) {
  points = value;
  count = null;
  $("points").textContent = points;
}

/** Runs the points up to a new score. `onTick(progress)` is called every few points, from 0 to 1. */
export function countPointsTo(value, onTick) {
  count = { from: points, to: value, startedAt: performance.now(), lastTick: 0, onTick };
}

/** Whether the points are running up. */
export const isCounting = () => count !== null;

/** Moves the points along, if they're running up. */
export function update(now) {
  if (!count) return;
  const progress = clamp((now - count.startedAt) / COUNT_TIME, 0, 1);
  const eased = 1 - (1 - progress) ** 3; // fast, then slower
  points = Math.round(count.from + (count.to - count.from) * eased);
  $("points").textContent = points;

  if (progress === 1) {
    count = null;
  } else if (points >= count.lastTick + 4) {
    count.lastTick = points;
    count.onTick(progress);
  }
}
