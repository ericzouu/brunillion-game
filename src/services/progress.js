// Where the player is, kept in this browser so closing the tab doesn't lose their place.
// Each browser gets one run a day. Nothing is remembered here, because another tab may have changed it.
// Test runs are kept apart, so they don't touch the player's own.

import { isTesting } from "../environment.js";
import { forget, readJson, writeJson } from "../lib/storage.js";

const PLACE_KEY = isTesting ? "brunillion-run-test" : "brunillion-run"; // { day, round, points, log }
const FINISHED_KEY = isTesting ? "brunillion-done-test" : "brunillion-done"; // { day, points, log, name }

/** The run that was left part way through this day's prompts, or null. */
export function savedPlace(day) {
  const place = readJson(PLACE_KEY);
  const fits = place?.day === day && place.round > 0 && place.log?.length === place.round;
  return fits ? place : null;
}

/** This player's finished run of this day, or null. */
export function finishedRun(day) {
  const run = readJson(FINISHED_KEY);
  return run?.day === day && Array.isArray(run.log) ? run : null;
}

/** How many of this day's prompts have been scored, in whichever tab. */
const countScored = (day) => (finishedRun(day) ?? savedPlace(day))?.log.length ?? 0;

/**
 * Whether a tab has fallen behind another one. It plays this day, and has scored this many of its prompts.
 * The other one has scored more of them, or has begun today's.
 */
export function isBehind(day, scored, today) {
  const hasBegunToday = day !== today && countScored(today) > 0;
  return hasBegunToday || countScored(day) > scored;
}

export const savePlace = (place) => writeJson(PLACE_KEY, place);

/** Saves a run that's over. There's no place to go back to in it. */
export function saveFinished(run) {
  if (savedPlace(run.day)) forget(PLACE_KEY); // another tab may have a place in a later day's run
  writeJson(FINISHED_KEY, run);
}

/** Makes the day playable again. Only the test tools use this. */
export function forgetToday() {
  forget(PLACE_KEY);
  forget(FINISHED_KEY);
}
