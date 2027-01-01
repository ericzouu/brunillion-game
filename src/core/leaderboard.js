// Two things the Google Sheet does with a run: it cleans up the name, and it counts the score. The page does the
// same, so players see themselves right away. feedback-sheet.gs has the originals.

const LONGEST_NAME = 16;
const LONGEST_LIST = 50;

/** A name the way the sheet saves it, or "" if nothing is left of it. */
export function cleanName(typed) {
  const name = typed
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "") // invisible
    .replace(/\s+/g, " ")
    .replace(/^[\s=+\-@']+/, "");
  return Array.from(name).slice(0, LONGEST_NAME).join("").trim();
}

/**
 * The sheet's numbers with one run in them, which the sheet may not have counted yet. It's never added twice.
 * @param numbers { scores, top, ... } from the sheet
 * @param run { points, name }. The name is "" if the player isn't on the list
 */
export function withRun(numbers, { points, name }) {
  const top = [...numbers.top];
  const isListed = top.some(([other, score]) => other === name && score === points);
  if (name && !isListed) top.push([name, points]);
  top.sort((a, b) => b[1] - a[1]); // in a tie, whoever came first stays first

  // We can't always tell if the sheet has counted this run, because others can have the same score. But there are at
  // least as many players with that score as the list has now, and at least this one.
  const listed = top.filter(([, score]) => score === points).length;
  const players = Math.max(numbers.scores[points] ?? 0, listed, 1);
  const scores = { ...numbers.scores, [points]: players };
  return { ...numbers, scores, top: top.slice(0, LONGEST_LIST) };
}
