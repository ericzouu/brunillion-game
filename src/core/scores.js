// What a finished score means: its rank, its place among today's players, and the text to share.

import { TIERS } from "../config.js";
import { floorName } from "./building.js";

const RANKS = [
  { from: 0, title: "Still on the roof", note: "The stairs would have been faster." },
  { from: 80, title: "Elevator regular", note: "You say what everyone says." },
  { from: 220, title: "Stacks scholar", note: "You know your way around campus." },
  { from: 360, title: "Basement bound", note: "Barely anyone thinks like you." },
  { from: 500, title: "Deep in the stacks", note: "Seriously good run." },
  { from: 620, title: "One in a Brunillion", note: "Bruno owes you a donut." },
];

export const rankFor = (points) => RANKS.filter((rank) => points >= rank.from).pop();

/** Turns the sheet's { score: players } into [score, players] pairs. */
const pairs = (scores) =>
  Object.entries(scores).map(([score, players]) => [Number(score), players]);

const countWhere = (scores, test) =>
  pairs(scores).reduce((sum, [score, players]) => sum + (test(score) ? players : 0), 0);

export const countPlayers = (scores) => countWhere(scores, () => true);
export const countBelow = (scores, points) => countWhere(scores, (score) => score < points);

/** Equal scores share a place. */
export const placeOf = (scores, points) => 1 + countWhere(scores, (score) => score > points);

/** Everyone's scores as a smooth line: `steps` heights from 0 to `maxPoints`, each spread out a little. */
export function smoothScores(scores, maxPoints, steps) {
  const SPREAD = 48;
  const all = pairs(scores);
  return Array.from({ length: steps }, (_, i) => {
    const x = ((i + 0.5) / steps) * maxPoints;
    const nearby = ([score, players]) => players * Math.exp(-(((x - score) / SPREAD) ** 2) / 2);
    return all.reduce((sum, pair) => sum + nearby(pair), 0);
  });
}

/** 1st, 2nd, 3rd, 11th, 21st. */
export function ordinal(n) {
  const isTeen = n % 100 > 10 && n % 100 < 14;
  const ending = isTeen ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return n + ending;
}

/** The result as text to paste in a chat, with one square for each of the day's prompts. */
export function shareText({ points, maxPoints, depth, log }) {
  const floor = floorName(depth);
  const squares = log.map(
    ({ name }) => TIERS.find((tier) => tier.name === name)?.square ?? "\u2B1B",
  );
  return [
    `BRUNILLION ${points}/${maxPoints}`,
    `Bruno got to ${floor === "Roof" ? "the roof" : floor}`,
    squares.join(""),
  ].join("\n");
}
