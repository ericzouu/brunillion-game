// How an answer did: its tier, what it's worth and a comment, with the button that moves on.

import { paintBadge } from "../art/badges.js";
import { IN_MEMORY } from "../lib/canvas.js";
import { $, replay } from "../lib/dom.js";

const FADE_TIME = 560; // ms, as long as it takes in the styles
const NO_TIER_COLOR = "#a9c4ba";

const card = $("result-card");
const badge = $("result-badge");
const next = $("next-button");

export function init({ onNext }) {
  next.addEventListener("click", onNext);
  // over the button the wheel wouldn't scroll the card, and that's where the last click left the mouse
  next.addEventListener("wheel", ({ deltaY }) => card.scrollBy(0, deltaY));
}

/**
 * @param {object} result
 * @param {string} result.name the tier's name, or something like "Out of time"
 * @param {number} result.tier -1 if it didn't score
 * @param {string} result.said the answer, or "" if there wasn't one
 * @param {number} result.pts
 * @param {string} result.note
 * @param {string} [result.color]
 * @param {string} nextLabel what the button says
 */
export function show({ name, tier, said, pts, note, color = NO_TIER_COLOR }, nextLabel) {
  showBadge(tier);
  card.style.setProperty("--tier-color", color);
  $("result-name").textContent = name;
  $("result-answer").textContent = said ? `\u201c${said}\u201d` : "";
  $("result-points").textContent = `+${pts} pts`;
  $("result-note").textContent = note;
  card.classList.remove("leaving");
  card.scrollTop = 0;
  replay(card, "showing");

  next.textContent = nextLabel;
  focusNext();
}

function showBadge(tier) {
  const isScored = tier >= 0;
  badge.style.display = isScored ? "" : "none";
  if (!isScored) return;
  const picture = paintBadge(tier);
  badge.width = picture.width; // this clears the last one too
  badge.height = picture.height;
  badge.getContext("2d", IN_MEMORY).drawImage(picture, 0, 0);
}

export const focusNext = () => next.focus({ preventScroll: true });

/** Fades it out while the next prompt comes up. */
export function leave() {
  if (!card.classList.contains("showing")) return;
  card.classList.add("leaving");
  setTimeout(hide, FADE_TIME);
}

export const hide = () => card.classList.remove("showing", "leaving");
