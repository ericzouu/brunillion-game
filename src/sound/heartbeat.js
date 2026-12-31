// A heartbeat for the last seconds of the clock. It gets quicker as time runs out.

import { heartbeat } from "./sounds.js";

const FIRST_BEAT = 6; // seconds left

let nextBeat = FIRST_BEAT;

/** Gets ready for a new clock. */
export function resetHeartbeat() {
  nextBeat = FIRST_BEAT;
}

export function updateHeartbeat(secondsLeft) {
  if (secondsLeft > nextBeat || secondsLeft <= 0) return;
  heartbeat();
  nextBeat = secondsLeft - (0.75 + secondsLeft * 0.15);
}
