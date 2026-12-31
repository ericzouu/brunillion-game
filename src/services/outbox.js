// Things on their way to the Google Sheet. They wait in this browser until the sheet says it has them,
// so a lost connection or a closed tab doesn't lose anything.

import { SHEET_URL } from "../config.js";
import { readJson, writeJson } from "../lib/storage.js";

/** The queues. They're separate because runs and ideas have to wait until the sheet can take them. */
export const FEEDBACK = "brunillion-feedback";
export const RUNS = "brunillion-runs";
export const IDEAS = "brunillion-ideas";

const LONGEST = 100;
const sending = new Set();

const read = (queue) => readJson(queue, []);
const write = (queue, items) => writeJson(queue, items.slice(-LONGEST));

/** The sheet skips an id it has already seen, so nothing counts twice if its reply gets lost. */
export const newId = () => crypto.randomUUID?.() ?? String(Math.random()).slice(2);

export const isEmpty = (queue) => !read(queue).length;

/** Adds something to send. It gets an id, unless it already has one. */
export function add(queue, item) {
  write(queue, [...read(queue), { id: newId(), ...item }]);
}

/** Sends a queue, oldest first. Whatever doesn't get through stays for next time. */
export async function send(queue) {
  if (!SHEET_URL || sending.has(queue)) return;
  sending.add(queue);
  try {
    while (!isEmpty(queue)) {
      const [item] = read(queue);
      // sent as plain text, which Apps Script accepts, and kept alive if the page is closing
      const body = JSON.stringify(item);
      const response = await fetch(SHEET_URL, { method: "POST", body, keepalive: true });
      if (!response.ok || (await response.text()) !== "ok") break;
      // look again before removing it: another tab may have changed the queue
      const rest = read(queue).filter(({ id }) => id !== item.id);
      write(queue, rest);
    }
  } catch {
    // no connection
  } finally {
    sending.delete(queue);
  }
}
