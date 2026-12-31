// Answers the game turned down in this browser, so real ones can be added to the question bank.
// The test tools list them.

import { forget, readJson, writeJson } from "../lib/storage.js";

const KEY = "brunillion-missed"; // { "prompt / answer": times }

/** [text, times] pairs, most common first. */
export const missedAnswers = () => Object.entries(readJson(KEY, {})).sort(([, a], [, b]) => b - a);

export function saveMissedAnswer(question, text) {
  const all = readJson(KEY, {});
  const entry = `${question} / ${text.trim().toLowerCase().slice(0, 60)}`;
  all[entry] = (all[entry] || 0) + 1;
  writeJson(KEY, all);
}

export const forgetMissedAnswers = () => forget(KEY);
