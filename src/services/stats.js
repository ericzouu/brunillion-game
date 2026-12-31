// What everyone answered and scored today, from the Google Sheet. feedback-sheet.gs is the other end.

import { wordingsOf } from "../core/rarity.js";
import { SHEET_URL } from "../config.js";

/**
 * The sheet's numbers, or null until they arrive. An older version of its script leaves out the last three.
 *   today, past   { wording: { answer: players } }, for today and for all the days before
 *   scores        { score: players }
 *   top           [[name, score], ...], best first
 *   ideas         true if it can save prompt ideas
 */
export let counts = null;

/** The last try to load them failed. */
export let failed = !SHEET_URL;

let set = null;
let notify = () => {};

/** Calls `listener` when new numbers arrive, or when they fail to. */
export function onChange(listener) {
  notify = listener;
}

/** Follows another day's set. The old numbers are dropped, and `refresh` gets the new ones. */
export function follow(newSet) {
  set = newSet;
  counts = null;
}

export async function refresh() {
  if (!SHEET_URL) return;
  const asked = set;
  try {
    const wordings = asked.prompts.flatMap(wordingsOf);
    const query = `date=${asked.date}&prompts=${encodeURIComponent(JSON.stringify(wordings))}`;
    const response = await fetch(`${SHEET_URL}?${query}`);
    const data = await response.json();
    if (data.v !== 1 || asked !== set) return; // the day changed while we waited
    counts = data;
    failed = false;
  } catch {
    failed = true; // no connection, or an older script: rarity stays at our own guesses
  }
  notify();
}
