// Things on their way to the Google Sheet. They wait in this browser until the sheet says it has them,
// so a lost connection or a closed tab doesn't lose anything.

import { SHEET_URL } from "../config.js";
import { readJson, writeJson } from "../lib/storage.js";

/** The queues. They're separate so that one doesn't have to wait for another. */
export const RUNS = "brunillion-runs";
export const FEEDBACK = "brunillion-feedback";
export const IDEAS = "brunillion-ideas";

const LONGEST = 100;
const sending = new Set(); // the queues that are being sent right now

const read = (queue) => readJson(queue, []);
const write = (queue, items) => writeJson(queue, items.slice(-LONGEST));
const isEmpty = (queue) => !read(queue).length;

/** The sheet skips an id it has already seen, so nothing counts twice if its reply gets lost. */
export const newId = () => crypto.randomUUID?.() ?? String(Math.random()).slice(2);

/** Adds something to send. It gets an id, unless it already has one. */
export function add(queue, item) {
  write(queue, [...read(queue), { id: newId(), ...item }]);
}

/** Sends a queue, oldest first. What doesn't get through stays for the next try. True if anything was sent. */
export async function send(queue) {
  if (!SHEET_URL || sending.has(queue)) return false;
  sending.add(queue);
  let isAnySent = false;
  while (!isEmpty(queue)) {
    const [item] = read(queue);
    if (!(await sendOne(item))) break;
    isAnySent = true;
    // look again before removing it: another tab may have changed the queue
    const rest = read(queue).filter(({ id }) => id !== item.id);
    write(queue, rest);
  }
  sending.delete(queue);
  return isAnySent;
}

async function sendOne(item) {
  // sent as plain text, which Apps Script accepts, and kept alive if the page is closing
  const body = JSON.stringify(item);
  try {
    const response = await fetch(SHEET_URL, { method: "POST", body, keepalive: true });
    return response.ok && (await response.text()) === "ok";
  } catch {
    return false; // no connection
  }
}
