// Ratty Rumble's settings. Its rules are in brunillion-bank, next to the questions.

import { TIERS as DAILY_TIERS } from "../config.js";

/**
 * The server that runs the tables. At its plain address it also sends the list of them, and Vercel hands out copies of
 * that. With "?play" it can't mistake a player for somebody who wants the list.
 */
export const SERVER_URL = "wss://brunillion-bank.vercel.app/api/rumble?play";

/** The daily game's tiers, in lighter colors that are easy to read on top of the table. */
const COLORS = ["#d9c8b2", "#6fd0c9", "#ff7d76", "#c5a2f7", "#f4b528"];
export const TIERS = DAILY_TIERS.map(({ name }, i) => ({ name, color: COLORS[i] }));

/** The donuts to choose from. Their icings are in art/donut.js, in the same order. */
export const FLAVORS = [
  "Strawberry",
  "Chocolate",
  "Vanilla",
  "Blueberry",
  "Matcha",
  "Ube",
  "Orange",
  "Cherry",
  "Lemon",
  "Maple",
];
