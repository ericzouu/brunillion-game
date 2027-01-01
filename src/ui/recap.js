// "Your answers" on the results page. Each prompt opens to show every answer that would have counted.

import { TIERS } from "../config.js";
import { $, make } from "../lib/dom.js";

const ENOUGH_FOR_PERCENT = 20; // below this many players, a share is shown as a count
const LONGEST_LIST = 80; // a tier with more answers than this is cut short
const SHORT_LIST = 60;

const list = $("recap");

/**
 * @param prompts
 * @param log how each prompt went
 */
export function show(prompts, log) {
  list.replaceChildren(...log.map((entry, i) => makeItem(prompts[i].q, entry)));
}

function makeItem(question, { said, pts, color }) {
  const summary = make("summary");
  summary.append(
    make("small", "", question),
    make("span", "", said),
    make("b", "", `+${pts}`),
    make("small", "share"),
  );
  const item = make("details");
  item.style.setProperty("--tier-color", color);
  item.append(summary, make("div", "all-answers"));
  return item;
}

/**
 * Fills in the answers and how many of today's players gave them.
 * @param prompts
 * @param log how each prompt went
 * @param {Map<string, number>[]} tallies for each prompt, how many players gave each answer
 */
export function showAnswers(prompts, log, tallies) {
  [...list.children].forEach((item, i) => {
    const { said, pts, name: outcome } = log[i];
    const players = tallies[i];
    const shares = sharesOf(players);
    item.querySelector(".share").textContent = describeShare(shares.get(said), outcome);

    const isGiven = (name) => players.has(name) || name === said;
    const rows = TIERS.map((tier, index) => {
      // the player's own answer stays where it scored, even if its tier has changed since
      const answers = prompts[i].answers.filter((answer) =>
        answer.name === said ? tier.pts === pts : answer.tier === index,
      );
      const names = answers.map(({ name }) => name);
      return makeTier(tier, names, shares, isGiven);
    });
    item.querySelector(".all-answers").replaceChildren(...rows.filter(Boolean));
  });
}

/** The share of players who gave each answer, like "3 of 12" or "25%". It's empty until two have played. */
function sharesOf(players) {
  const total = [...players.values()].reduce((sum, count) => sum + count, 0);
  if (total < 2) return new Map();
  return new Map([...players].map(([name, count]) => [name, describeCount(count, total)]));
}

function describeCount(count, total) {
  if (total < ENOUGH_FOR_PERCENT) return `${count} of ${total}`;
  const percent = (count / total) * 100;
  return percent < 1 ? "under 1%" : `${Math.round(percent)}%`;
}

/** "3 of 12 players said this", or "25% of players said this". It's empty if there's no share to show. */
function describeShare(share, outcome) {
  if (!share) return "";
  const who = share.endsWith("%") ? `${share} of players` : `${share} players`;
  const did = outcome === "Out of time" ? "ran out of time" : "said this";
  return `${who[0].toUpperCase()}${who.slice(1)} ${did}`;
}

/** One tier's answers, or null if it has none. A list that's cut short keeps the ones that players gave. */
function makeTier(tier, names, shares, isGiven) {
  if (!names.length) return null;
  const isLong = names.length > LONGEST_LIST;
  const shown = isLong ? names.filter((name, i) => i < SHORT_LIST || isGiven(name)) : names;
  const hidden = names.length - shown.length;

  const withShare = (name) => (shares.has(name) ? `${name} (${shares.get(name)})` : name);
  const text = shown.map(withShare).join(", ") + (hidden ? `, and ${hidden} more` : "");

  const row = make("p");
  row.style.setProperty("--tier-color", tier.color);
  row.append(make("b", "", `${tier.name} ${tier.pts}`), text);
  return row;
}
