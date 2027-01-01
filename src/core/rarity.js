// Turns what players really answered into rarity.
//
// The sheet keeps a tally of answers for each day. When a prompt comes back, everything players said on
// earlier days sets its rarity. Today's answers never change today's points, so 9am and 9pm score the same.

/** Answers a prompt needs before real numbers replace our guesses. */
export const ENOUGH_ANSWERS = 40;

/** The smallest share of answers that keeps an answer in each tier, from common to rare. */
export const TIER_SHARES = [0.12, 0.05, 0.02, 0.007, 0];

/** Roughly the share an answer in each tier gets. It counts as this many made-up answers. */
export const GUESSED_SHARES = [0.18, 0.08, 0.03, 0.012, 0.003];
const GUESS_WEIGHT = 50;

const TOP_TIER = 4;

/** The prompt's wording, and any older ones it was counted under. */
export const wordingsOf = (prompt) => [prompt.q, ...(prompt.was ? prompt.was.split("|") : [])];

/** How many players gave each answer to a prompt, from the sheet's { wording: { answer: players } }. */
export function tallyFor(prompt, countsByWording) {
  const tally = new Map();
  for (const wording of wordingsOf(prompt)) {
    for (const [answer, players] of Object.entries(countsByWording?.[wording] ?? {})) {
      tally.set(answer, (tally.get(answer) ?? 0) + players);
    }
  }
  return tally;
}

/** The tier an answer belongs in, given the bank's guess and how many of the answers it got. */
export function tierFor(guess, players, total) {
  // every prompt has one top answer, chosen by hand, so real numbers only move the others
  if (guess === TOP_TIER || total < ENOUGH_ANSWERS) return guess;
  const share = (GUESS_WEIGHT * GUESSED_SHARES[guess] + players) / (GUESS_WEIGHT + total);
  const tier = TIER_SHARES.findIndex((smallest) => share >= smallest);
  return Math.min(TOP_TIER - 1, tier);
}

/** Moves a prompt's answers to the tiers that earlier days' answers put them in. */
export function updateRarity(prompt, pastCounts) {
  const tally = tallyFor(prompt, pastCounts);
  const players = (answer) => tally.get(answer.name) ?? 0;
  const total = prompt.answers.reduce((sum, answer) => sum + players(answer), 0);
  for (const answer of prompt.answers) answer.tier = tierFor(answer.guess, players(answer), total);
}
