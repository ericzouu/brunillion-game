// Finished runs, which count toward rarity and the leaderboard.
//
// The sheet can't add a name to a run later, so a finished run is held in this browser until the player
// gives a name or says no. Then it's sent.

import { SHEET_URL } from "../config.js";
import { isLocal, isTesting } from "../environment.js";
import { forget, readJson, writeJson } from "../lib/storage.js";
import * as outbox from "./outbox.js";
import * as stats from "./stats.js";

const HELD_KEY = "brunillion-held"; // { counted, run }

/** Test runs go through the same steps, but they aren't sent. */
const isCounted = !isTesting && !isLocal;

const heldRun = () => readJson(HELD_KEY);

/** The date of the run that's waiting for a name, or null. */
export const heldDate = () => heldRun()?.run?.date ?? null;

/** Holds a finished run: { date, score, answers: [{ prompt, answer }] }. */
export function hold(run) {
  if (!SHEET_URL) return;
  release(); // an earlier one that never got an answer
  writeJson(HELD_KEY, { counted: isCounted, run: { id: outbox.newId(), type: "Run", ...run } });
}

/** Sends the run that's waiting, with a name for the leaderboard or without. */
export function release(name = "") {
  const held = heldRun();
  if (!held) return;
  forget(HELD_KEY);
  if (!held.counted) return;
  outbox.add(outbox.RUNS, { ...held.run, name });
  send();
}

/** Sends finished runs, once the sheet has shown that it can count them, then gets the new numbers. */
export async function send() {
  if (outbox.isEmpty(outbox.RUNS)) return;
  if (!stats.counts) await stats.refresh();
  if (!stats.counts) return;
  await outbox.send(outbox.RUNS);
  await stats.refresh();
}
