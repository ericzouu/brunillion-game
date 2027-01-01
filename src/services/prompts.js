// Gets each day's prompts from the question bank's server, and knows which day's to play.
//
// A set is { day, date, perDay, prompts }: the day's number, its date, and its prompts ready to be answered.

import { FIRST_DATE } from "../config.js";
import { preparePrompt } from "../core/answers.js";
import { dateOfDay, dayNumber, isRightTime, untilMidnight } from "../core/calendar.js";
import { isLocal, previewDay } from "../environment.js";
import { getReply } from "../lib/early-replies.js";
import { forget, readText, writeText } from "../lib/storage.js";

const ADDRESS = "/api/today";
const PASSWORD_KEY = "brunillion-preview";

// when today's prompts don't arrive, we try again soon a few times, and then less often. Times are in ms
const TOO_LONG = 15_000;
const SOON = 2000;
const LATER = 30_000;
const A_FEW_TRIES = 3;

/** The set to play, or null until the first one arrives. At midnight it's the old one until the new one is here. */
export let currentSet = null;

let preview = previewDay; // dropped if its password is wrong
let clockError = 0; // how far off this computer's clock is, if it's badly set
let isAsking = false;
let failures = 0; // tries in a row that didn't get today's prompts
let askAgainAt = 0;
let notify = () => {};

/** The time, even if this computer's clock is badly set. */
export const now = () => Date.now() + clockError;

/** The number of the day to play. It's known before its prompts arrive. */
export const today = () => preview ?? dayNumber(now(), FIRST_DATE);

/** Today's prompts are here. */
export const hasToday = () => currentSet?.day === today();

/** Like "5h 12m". It stays at "0m" while the next prompts are late. */
export const timeUntilNextSet = () => (hasToday() ? untilMidnight(now()) : "0m");

/** Today's prompts still aren't here after a few tries. */
export const hasFailed = () => !hasToday() && failures >= A_FEW_TRIES;

/** Calls `listener` when prompts arrive, or when they fail to. */
export function onChange(listener) {
  notify = listener;
}

/** Gets today's prompts if they aren't here. Call it often, so new ones arrive soon after midnight. */
export async function checkForNewSet() {
  if (isAsking || hasToday() || performance.now() < askAgainAt) return;
  isAsking = true;
  try {
    await inTime(ask());
  } catch (error) {
    console.warn(error); // no connection, trouble at the server, or a mistake in the prompts
  }
  isAsking = false;

  failures = hasToday() ? 0 : failures + 1;
  askAgainAt = performance.now() + (failures < A_FEW_TRIES ? SOON : LATER);
  notify();
}

/** Tries again right away. */
export function tryAgain() {
  failures = 0;
  askAgainAt = 0;
  checkForNewSet();
}

/** Fails if something takes too long, so that we can try again. */
function inTime(work) {
  const error = new Error("The prompts took too long");
  return Promise.race([work, new Promise((_, fail) => setTimeout(fail, TOO_LONG, error))]);
}

async function ask() {
  const response = await (preview === null ? askServer() : askPreview());
  if (!response.ok) throw new Error(`The prompts didn't load (${response.status})`);
  addSet(await response.json());
  await checkClock(response);
}

/**
 * With "no-store", the browser never uses a copy it saved, which could be yesterday's. And a request that hangs
 * doesn't hold up the next one.
 */
const askServer = (query = "") => getReply(ADDRESS + query, { cache: "no-store" });

/** Other days on the live site need a password, which is remembered once it works. */
async function askPreview() {
  const password = isLocal ? "" : readText(PASSWORD_KEY) || window.prompt("Preview password") || "";
  const headers = { "x-preview": password };
  const response = await fetch(`${ADDRESS}?day=${preview + 1}`, { headers });
  if (response.ok && password) writeText(PASSWORD_KEY, password);
  if (response.status === 401) {
    alert("That preview password didn't work. Refresh to try again.");
    forget(PASSWORD_KEY);
    preview = null; // today's prompts don't need one
  }
  return response;
}

function addSet({ day, perDay, prompts }) {
  if (day <= currentSet?.day) return; // we have it already, or a later one
  const date = dateOfDay(day, FIRST_DATE);
  currentSet = { day, date, perDay, prompts: prompts.map(preparePrompt) };
}

/** Compares this computer's clock with the server's. If it's off, we ask for the exact time. */
async function checkClock({ headers }) {
  const isRight = isRightTime(Date.now(), headers.get("date"), headers.get("age"));
  if (isRight) clockError = 0;
  // a right clock can still be two minutes off, and around midnight that can make it another day
  if (!isRight || !hasToday()) clockError = (await askTime()) - Date.now();
}

async function askTime() {
  const response = await askServer("?clock");
  const { now: time } = await response.json();
  return time;
}
