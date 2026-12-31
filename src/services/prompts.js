// Gets each day's prompts from the question bank's server, and knows which day's to play.
//
// A set is { day, date, perDay, prompts }: the day's number, its date, and its prompts ready to be answered.

import { preparePrompt } from "../core/answers.js";
import { dateOfDay, dayNumber, untilMidnight } from "../core/calendar.js";
import { isLocal, previewDay } from "../environment.js";
import { forget, readText, writeText } from "../lib/storage.js";

const ADDRESS = "/api/today";
const PASSWORD_KEY = "brunillion-preview";
const TWO_MINUTES = 120_000;

const sets = new Map(); // every set the server has sent, by day number
let latest = null;
let firstDate = ""; // the date of day 0
let clockError = 0; // how far off this computer's clock is, if it's badly set
let asking = false; // one request at a time, with a pause before the next

const now = () => Date.now() + clockError;
const today = () => previewDay ?? dayNumber(now(), firstDate);

function addSet({ day, perDay, prompts }) {
  if (!sets.has(day)) {
    const date = dateOfDay(day, firstDate);
    sets.set(day, { day, date, perDay, prompts: prompts.map(preparePrompt) });
  }
  latest = sets.get(day);
}

/** Gets today's set. This has to finish before anything else here is used, and it throws if it can't. */
export async function loadFirstSet() {
  const response = await fetch(ADDRESS);
  if (!response.ok) throw new Error(`The prompts didn't load (${response.status})`);
  const data = await response.json();
  firstDate = data.first;
  const difference = data.now - Date.now();
  if (Math.abs(difference) > TWO_MINUTES) clockError = difference;
  addSet(data);
}

/** The set to play now. At midnight it's still the old one, until the new prompts have arrived. */
export const currentSet = () => sets.get(today()) ?? latest;

export const timeUntilNextSet = () => untilMidnight(now());

/** Gets the new prompts if the day has changed. Call it often, so they're here soon after midnight. */
export async function checkForNewSet() {
  if (asking || sets.has(today())) return;
  asking = true;
  const askAgainAfter = (ms) => setTimeout(() => (asking = false), ms);
  try {
    const password = previewDay !== null && !isLocal ? askPassword() : "";
    if (password === null) return;
    const response = await fetch(
      previewDay === null ? ADDRESS : `${ADDRESS}?day=${previewDay + 1}`,
      password ? { headers: { "x-preview": password } } : {},
    );
    if (response.status === 401) {
      forget(PASSWORD_KEY);
      alert("That preview password didn't work. Refresh to try again.");
      return;
    }
    if (!response.ok) throw new Error(`The new prompts didn't load (${response.status})`);
    const data = await response.json();
    if (password) writeText(PASSWORD_KEY, password);
    addSet(data);
    askAgainAfter(5000);
  } catch {
    askAgainAfter(15000);
  }
}

/** Other days on the live site need a password, which is remembered once it works. Null if none is given. */
const askPassword = () => readText(PASSWORD_KEY) || window.prompt("Preview password") || null;
