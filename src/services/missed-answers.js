// Answers the game turned down in this browser, so real ones can be added to the question bank.
// The test tools list them.

import { forget, readJson, writeJson } from "../lib/storage.js";

const KEY = "brunillion-missed"; // { "prompt / answer": times }, with the newest last
const MOST = 300;

/** [text, times] pairs, most common first. */
export const missedAnswers = () => Object.entries(readJson(KEY, {})).sort(([, a], [, b]) => b - a);

export function saveMissedAnswer(question, text) {
  const entry = `${question} / ${text.trim().toLowerCase().slice(0, 60)}`;
  const { [entry]: times = 0, ...others } = readJson(KEY, {});
  const newest = Object.entries({ ...others, [entry]: times + 1 }).slice(-MOST);
  writeJson(KEY, Object.fromEntries(newest));
}

export const forgetMissedAnswers = () => forget(KEY);
