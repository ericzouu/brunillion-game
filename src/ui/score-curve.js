// Everyone's scores today as a smooth hill, gold up to the player's own.

import { countBelow, countPlayers, smoothScores } from "../core/scores.js";
import { $, make } from "../lib/dom.js";

const ENOUGH_PLAYERS = 5; // one run mustn't look like a trend
const BARS = 56;

const section = $("score-curve");
const curve = $("curve");
const axis = $("curve-axis");
const marker = $("curve-marker");
const note = $("score-curve-note");

/**
 * @param scores { score: players }, or nothing if they haven't loaded
 * @param {number} points the player's own score
 * @param {number} maxPoints
 */
export function show(scores, points, maxPoints) {
  section.hidden = !scores;
  if (!scores) return;

  const players = countPlayers(scores);
  const isReady = players >= ENOUGH_PLAYERS;
  curve.hidden = !isReady;
  axis.hidden = !isReady;
  $("score-curve-size").textContent = isReady ? `${players} so far` : "";
  note.textContent = isReady
    ? describeScore(scores, points, players)
    : `The score curve appears once ${ENOUGH_PLAYERS} people have finished. ${players} so far.`;
  if (!isReady) return;

  drawBars(scores, points, maxPoints);
  drawMarker(points, maxPoints);
  const summary = `${players} players today. You scored ${points}. ${note.textContent}`;
  curve.setAttribute("aria-label", summary);
}

function drawBars(scores, points, maxPoints) {
  const heights = smoothScores(scores, maxPoints, BARS);
  const peak = Math.max(...heights);
  const bars = heights.map((height, i) => {
    const isBelow = ((i + 0.5) / BARS) * maxPoints <= points;
    const bar = make("i", isBelow ? "below" : "");
    bar.style.setProperty("--height", `${Math.round((height / peak) * 35) * 4 + 4}px`); // in steps of 4
    bar.style.animationDelay = `${i * 0.008}s`;
    return bar;
  });
  $("curve-bars").replaceChildren(...bars);
}

/** A line at the player's score. Its label moves aside near the ends so it isn't cut off. */
function drawMarker(points, maxPoints) {
  const at = (points / maxPoints) * 100;
  let shift = "-50%";
  if (at < 12) shift = "0%";
  if (at > 88) shift = "-100%";
  marker.style.left = `${at}%`;
  marker.style.setProperty("--shift", shift);
  marker.querySelector("b").textContent = `You ${points}`;
}

function describeScore(scores, points, players) {
  const isCounted = Object.hasOwn(scores, String(points)); // their own run is in there by now
  const others = players - (isCounted ? 1 : 0);
  const below = countBelow(scores, points);
  if (below === others) return "Top score so far today.";
  const percent = Math.min(99, Math.round((below / others) * 100));
  return percent ? `You beat ${percent}% of today's players.` : "Tough crowd today.";
}
