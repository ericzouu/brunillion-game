// Where the player is, kept in this browser so closing the tab doesn't lose their place.
// Each browser gets one run a day.

import { forget, readJson, writeJson } from "../lib/storage.js";

const PLACE_KEY = "brunillion-run"; // { day, round, points, log }
const FINISHED_KEY = "brunillion-done"; // { day, points, log, name }

let finished = readJson(FINISHED_KEY);

/** The run that was left part way through this set, or null. */
export function savedPlace(set) {
  const place = readJson(PLACE_KEY);
  const fits =
    place?.day === set.day &&
    place.round > 0 &&
    place.round < set.prompts.length &&
    place.log?.length === place.round;
  return fits ? place : null;
}

export const savePlace = (place) => writeJson(PLACE_KEY, place);
export const forgetPlace = () => forget(PLACE_KEY);

/** This player's finished run of this set, or null. */
export function finishedRun(set) {
  const fits =
    finished?.day === set.day && Array.isArray(finished.log) && finished.log.length >= set.perDay;
  return fits ? finished : null;
}

export function saveFinished(run) {
  finished = run;
  writeJson(FINISHED_KEY, finished);
}

export function forgetFinished() {
  finished = null;
  forget(FINISHED_KEY);
}
