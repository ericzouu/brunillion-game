// The page at the end of a run: the score and its rank, and a line for each prompt.
// The rest of the page has modules of its own: the name form, score curve, leaderboard and recap.

import { rankFor } from "../core/scores.js";
import { $, make } from "../lib/dom.js";

const page = $("results-page");
const copy = $("copy-button");
const playAgain = $("play-again-button");
const nextSetNote = $("next-set-note");

let lastTop = 0; // how far down the page was when it last scrolled

/**
 * @param {object} options
 * @param {Function} options.shareText gives the text to copy
 * @param {Function} options.onPlayAgain
 * @param {Function} options.onScroll gets how far the page moved, in pixels
 */
export function init({ shareText, onPlayAgain, onScroll }) {
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareText());
      copy.textContent = "Copied";
    } catch {
      copy.textContent = "Couldn't copy";
    }
  });
  playAgain.addEventListener("click", onPlayAgain);

  page.addEventListener("scroll", () => {
    onScroll(page.scrollTop - lastTop);
    lastTop = page.scrollTop;
  });
}

/**
 * @param {object} run
 * @param {number} run.points
 * @param {number} run.maxPoints
 * @param {string} run.floor where Bruno stopped
 * @param {boolean} run.reachedBasement
 * @param run.log how each prompt went
 */
export function show({ points, maxPoints, floor, reachedBasement, log }) {
  const rank = rankFor(points);
  $("final-floor").textContent = floor;
  $("final-points").textContent = points;
  $("max-points").textContent = `/${maxPoints}`;
  $("rank").textContent = rank.title;
  $("rank-note").textContent = reachedBasement ? "Bruno reached the donuts." : rank.note;
  $("run-log").replaceChildren(...log.map(makeLane));
  copy.textContent = "Copy result";
  lastTop = 0; // it goes back to the top without taking Bruno along
  page.scrollTop = 0;
  page.focus(); // so that the arrow keys scroll it
}

/** A line that hangs down further the rarer the answer was. */
function makeLane({ pts, color }, i) {
  const line = make("i");
  line.style.animationDelay = `${i * 0.13}s`;
  line.append(make("b", "", String(pts)));

  const lane = make("div", "lane");
  lane.style.setProperty("--tier-color", color);
  lane.style.setProperty("--depth", `${Math.max(3, pts)}%`);
  lane.append(line, make("span", "", String(i + 1)));
  return lane;
}

/** How far down the page has been scrolled. */
export const scrollTop = () => page.scrollTop;

/** @param {string} time until the next prompts, like "5h 12m" */
export function showWait(time) {
  playAgain.hidden = true;
  nextSetNote.textContent = `New prompts in ${time}`;
}

export function offerNewPrompts() {
  playAgain.hidden = false;
  nextSetNote.textContent = "New prompts are ready.";
}
