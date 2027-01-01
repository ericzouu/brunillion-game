// Where the player is, kept in this browser so closing the tab doesn't lose their place.
// Each browser gets one run a day. Nothing is remembered here, because another tab may have changed it.

import { forget, readJson, writeJson } from "../lib/storage.js";

const PLACE_KEY = "brunillion-run"; // { day, round, points, log }
const FINISHED_KEY = "brunillion-done"; // { day, points, log, name }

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

/** Whether a run of this day may be saved. Another tab may be further than the one it's played in. */
export function canSave(day, today) {
  if (finishedRun(day)) return false; // only the first run of a day counts
  const hasBegunToday = savedPlace(today) || finishedRun(today);
  return day === today || !hasBegunToday; // an old run mustn't take the place of today's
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
