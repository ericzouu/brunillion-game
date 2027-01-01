// What everyone answered and scored on the day being played.
//
// The Google Sheet counts it, which takes a few seconds to ask for. The question bank's server keeps a copy of
// its numbers that arrives right away, so that's asked first. feedback-sheet.gs is the other end of the sheet.

import { SHEET_URL } from "../config.js";
import { wordingsOf } from "../core/rarity.js";
import { getReply } from "../lib/early-replies.js";
import { now } from "./prompts.js";

const ADDRESS = "/api/stats";

// the copy is usually half a minute old at most, but it can be hours old if nobody has played for a while. All in ms
const OLD = 60_000;
const ASK_AGAIN_AFTER = 5000; // asking for an old copy gets a new one made, and by then it's ready

/**
 * The newest numbers that have arrived, or null. An older version of the sheet's script leaves out `scores`,
 * `top` and `ideas`.
 *   at            when they were counted, in ms
 *   today, past   { wording: { answer: players } }, for today and for all the days before
 *   scores        { score: players }
 *   top           [[name, score], ...], best first
 *   ideas         true if the sheet can save prompt ideas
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

/** Gets newer numbers. While the copy is old, it asks a few more times. */
export async function refresh(moreTries = 3) {
  if (!SHEET_URL || !set) return;
  const asked = set;
  const data = (await askServer(asked)) ?? (await askSheet(asked));
  use(data, asked);
  const isOld = data && now() - data.at > OLD;
  if (isOld && moreTries) setTimeout(refresh, ASK_AGAIN_AFTER, moreTries - 1);
}

/** Gets exact numbers, for when this player's own run has just been added to them. */
export async function refreshFromSheet() {
  if (!set) return;
  const asked = set;
  use(await askSheet(asked), asked);
}

/** Keeps new numbers, unless what we have is just as new. They're null if they couldn't be loaded. */
function use(data, asked) {
  if (asked !== set) return; // the day changed while we waited
  failed = data?.v !== 1;
  if (!failed) {
    if (counts?.at >= data.at) return;
    counts = { ...data, past: counts?.past ?? data.past };
  }
  notify();
}

/** Null if the server can't tell. It only knows about days that have begun, and an older version about none. */
async function askServer({ date }) {
  try {
    // without a date it's about today, and that one is on its way already
    for (const address of [ADDRESS, `${ADDRESS}?date=${date}`]) {
      const response = await getReply(address);
      if (!response.ok) break;
      const data = await response.json();
      if (data.date === date) return data;
    }
  } catch {
    // no connection
  }
  return null;
}

/** Null if the sheet can't be reached. */
async function askSheet({ date, prompts }) {
  const at = Math.max(now(), (counts?.at ?? 0) + 1); // newer than what we have, even if our clock is slow
  // what was answered on earlier days doesn't change any more, so it's only asked for once
  const wordings = counts ? [] : prompts.flatMap(wordingsOf);
  const query = `date=${date}&prompts=${encodeURIComponent(JSON.stringify(wordings))}`;
  try {
    const response = await fetch(`${SHEET_URL}?${query}`);
    return { ...(await response.json()), at };
  } catch {
    return null;
  }
}
