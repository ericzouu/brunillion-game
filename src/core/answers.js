// Works out which answer a player meant. Typos, nicknames and words in a different order still count.

/** Words that don't tell one answer from another: "the Ratty" is "Ratty". */
const FILLER_WORDS = new Set([
  "the",
  "library",
  "restaurant",
  "hall",
  "dorm",
  "dormitory",
  "quad",
  "quadrangle",
]);

/** Little words that are left out when the order of the words doesn't matter. */
const JOINING_WORDS = new Set(["and", "of", "in", "at", "for", "a", "an", "on", "to"]);

/** More slips than any match allows. */
const TOO_FAR = 9;

/**
 * Splits a text into plain lowercase words, without accents, punctuation or filler words.
 * `skip` lists more words to leave out, separated by spaces.
 */
function wordsOf(text, skip = "") {
  const skipped = skip.split(" ");
  const words = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // accents
    .replace(/&/g, " and ")
    .replace(/['\u2019.!]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const kept = words.filter((word) => !FILLER_WORDS.has(word) && !skipped.includes(word));
  return kept.length ? kept : words;
}

/** The words run together, so spaces and punctuation don't matter: "Jo's" and "jos" are the same. */
export const keyOf = (text, skip) => wordsOf(text, skip).join("");

/**
 * The same words in any order, such as "Economics, Philosophy, Politics".
 * People's names keep their order: Ray Charles isn't Charles Ray.
 */
function unorderedKey(words, isPerson) {
  const main = words.filter((word) => !JOINING_WORDS.has(word));
  const all = main.length ? main : [...words];
  return (isPerson ? all : all.sort()).join(" ");
}

/** Points a key at an answer, or at nothing once two answers share it. */
function claim(map, key, answer) {
  map.set(key, map.has(key) && map.get(key) !== answer ? null : answer);
}

/**
 * Reads a prompt from the question bank.
 *
 * The bank gives five lists, from common to rare. "; " separates answers and "|" separates spellings:
 *   { q: "Name a primary color", tiers: ["Red; Blue|Azure", ...] }
 * It can also have `skip` (words to ignore), `not` (answers to turn down) and `people` (last names count).
 */
export function preparePrompt(data) {
  const answers = data.tiers.flatMap((list, tier) =>
    list.split(";").map((entry) => {
      const spellings = entry.split("|").map((spelling) => spelling.trim());
      // the tier can move with real numbers, the guess stays
      return { name: spellings[0], spellings, tier, guess: tier };
    }),
  );
  return { ...data, answers };
}

/** Everything that's needed to look up what someone typed. */
function indexAnswers({ answers, not = "", people, skip }) {
  const byKey = new Map();
  const byWords = []; // [words, answer] for every spelling with two or more words
  const byUnorderedKey = new Map();
  const turnedDown = new Set(not.split(";").map((text) => keyOf(text, skip)));
  const byLastName = new Map();

  for (const answer of answers) {
    for (const spelling of answer.spellings) {
      const words = wordsOf(spelling, skip);
      byKey.set(words.join(""), answer);
      if (words.length > 1) {
        byWords.push([words, answer]);
        claim(byUnorderedKey, unorderedKey(words, people), answer);
      }
    }
    if (people && answer.guess < 3) {
      const lastWord = answer.name
        .replace(/ Jr\.$/, "")
        .split(" ")
        .pop();
      const lastName = keyOf(lastWord);
      if (lastName.length > 3) claim(byLastName, lastName, answer);
    }
  }

  for (const [lastName, answer] of byLastName) {
    if (answer && !byKey.has(lastName)) byKey.set(lastName, answer);
  }
  return { byKey, byWords, byUnorderedKey, turnedDown };
}

/** Edits needed to turn one text into the other. Swapping two neighbors counts as one. */
function distance(a, b) {
  const edits = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) edits[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const replaced = edits[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      edits[i][j] = Math.min(edits[i - 1][j] + 1, edits[i][j - 1] + 1, replaced);
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      if (swapped) edits[i][j] = Math.min(edits[i][j], edits[i - 2][j - 2] + 1);
    }
  }
  return edits[a.length][b.length];
}

const sameLetters = (a, b) => [...a].sort().join() === [...b].sort().join();

/** How many slips a whole answer forgives. Long names forgive more, and so does a right first letter. */
function slipsAllowed(typed, name) {
  const sameStart = typed[0] === name[0];
  if (sameStart && name.length >= 14) return 3;
  if (name.length >= 9) return 2;
  if (sameStart && name.length === 8 && Math.abs(name.length - typed.length) < 2) return 2;
  if (name.length >= 5) return 1;
  // four letters: only an extra letter or two swapped, or Cake would be Coke
  if (sameStart && name.length === 4 && (typed.length === 5 || sameLetters(typed, name))) return 1;
  return 0;
}

/** How many slips one word of a longer answer forgives. */
function slipsAllowedInWord(word) {
  if (word.length >= 8) return 2;
  return word.length >= 4 ? 1 : 0;
}

/** "Jockappella" and "Jockapela" both become "jockapela". */
const withoutDoubles = (text) => text.replace(/([a-z])\1+/g, "$1");

/** How many slips turn what was typed into this name, or TOO_FAR if it's more than allowed. */
function slips(typed, name, allowed) {
  const digits = (text) => text.replace(/\D/g, "");
  const differentNumbers = digits(typed) && digits(name) && digits(typed) !== digits(name);
  if (differentNumbers) return TOO_FAR; // CS19 isn't a slip for CS15

  if (Math.abs(name.length - typed.length) <= allowed) {
    const edits = distance(typed, name);
    if (edits <= allowed) return edits;
  }

  // doubled letters are the easiest thing to get wrong, so try again without them
  if (typed[0] !== name[0] || name.length < 8) return TOO_FAR;
  const a = withoutDoubles(typed);
  const b = withoutDoubles(name);
  if (b.length < 6 || Math.abs(a.length - b.length) > allowed) return TOO_FAR;
  const edits = distance(a, b);
  return edits <= allowed ? edits + 0.5 : TOO_FAR;
}

/** Finds the entry with the fewest slips. A tie between two different answers is no match. */
function closest(entries, countSlips, most) {
  let fewest = TOO_FAR;
  let found = null;
  for (const [spelling, answer] of entries) {
    const count = countSlips(spelling);
    if (count > most || count > fewest) continue;
    found = count === fewest && found !== answer ? null : answer;
    fewest = count;
  }
  return { found, matched: fewest < TOO_FAR };
}

function match(prompt, text) {
  // made for the first answer, since a whole day of them would hold up the title screen on a slow phone
  prompt.index ??= indexAnswers(prompt);
  const { byKey, byWords, byUnorderedKey, turnedDown } = prompt.index;

  const typed = wordsOf(text, prompt.skip);
  const key = typed.join("");
  if (!key || turnedDown.has(key)) return null;
  if (byKey.has(key)) return byKey.get(key);

  if (typed.length > 1) {
    const reordered = byUnorderedKey.get(unorderedKey(typed, prompt.people));
    if (reordered) return reordered;
  }

  const whole = closest(byKey, (name) => slips(key, name, slipsAllowed(key, name)), 3);
  if (whole.matched || typed.length < 2) return whole.found;

  // Longer answers forgive a slip in each word, so "kendrik lamarr" still finds Kendrick Lamar.
  // The words must line up one to one, which keeps "Psychology" from passing as "War Psychology".
  const sameLength = byWords.filter(([words]) => words.length === typed.length);
  const slipsInAll = (words) =>
    words.reduce((sum, word, i) => sum + slips(typed[i], word, slipsAllowedInWord(word)), 0);
  return closest(sameLength, slipsInAll, 4).found;
}

/** The answer that was meant, or null if nothing on the prompt's list is close enough. */
export function findAnswer(prompt, text) {
  const answer = match(prompt, text);
  if (answer || !prompt.skip) return answer;

  // a misspelled word that this prompt ignores, like "jounral", is ignored too
  const skipped = prompt.skip.split(" ").filter((word) => word.length > 4);
  const isMisspelledSkip = (word) =>
    word.length > 4 && skipped.some((other) => distance(word, other) === 1);
  const words = wordsOf(text, prompt.skip);
  const kept = words.filter((word) => !isMisspelledSkip(word));
  return kept.length && kept.length < words.length ? match(prompt, kept.join(" ")) : null;
}

/** Typed just like the name, apart from capitals. Anything else is shown back to the player to confirm. */
export function isExact(typed, name) {
  const plain = (text) =>
    text
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"');
  return plain(typed) === plain(name);
}
