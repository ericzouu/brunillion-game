// Works out which answer a player meant. Typos, nicknames and words in a different order still count.

/**
 * Words that don't tell one answer from another: "the Ratty" is "Ratty".
 * "Teh" is one of them, because a word that short forgives no slips.
 */
const FILLER_WORDS = "the teh library restaurant hall dorm dormitory quad quadrangle";

/** Little words. They're left out when the order of the words doesn't matter. */
const JOINING_WORDS = new Set(["and", "of", "in", "at", "for", "a", "an", "on", "to"]);

/** Words with a shorter way to write them: "Act Two" and "Act II" are also "Act 2". */
const SHORT_FORMS = new Map(
  `one 1, two 2, three 3, four 4, five 5, six 6, seven 7, eight 8, nine 9, ten 10,
   i 1, ii 2, iii 3, iv 4, street st, avenue ave, first 1st, second 2nd, third 3rd,
   fourth 4th, fifth 5th, sixth 6th, seventh 7th, eighth 8th, ninth 9th, tenth 10th`
    .split(/,\s+/)
    .map((pair) => pair.split(" ")),
);

/** More slips than any match allows. */
const TOO_FAR = 9;

/** All the words to leave out. `skip` lists the ones that a prompt adds, separated by spaces. */
const leftOutWords = (skip = "") => `${FILLER_WORDS} ${skip}`.split(" ");

/** Splits a text into plain lowercase words, without accents, punctuation or the words to leave out. */
function wordsOf(text, leftOut) {
  const words =
    text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f'\u2019.!]/g, "") // accents, and marks that don't end a word
      .replace(/&/g, " and ")
      .match(/[a-z0-9]+/g) ?? [];
  const kept = words.filter((word) => !leftOut.includes(word));
  // "the hall" and "in the hall" stay whole, or there would be nothing left to go by
  return kept.some((word) => !JOINING_WORDS.has(word)) ? kept : words;
}

/** The words run together, so spaces and punctuation don't matter: "Jo's" and "jos" are the same. */
export const keyOf = (text, skip) => wordsOf(text, leftOutWords(skip)).join("");

/** A looser key, with short forms and without "the" or "a" in front: "The Act Two" is "act2". */
function looseKey(words) {
  const isArticle = words.length > 1 && /^(the|an?)$/.test(words[0]);
  if (!isArticle && !words.some((word) => SHORT_FORMS.has(word))) return words.join("");
  const main = isArticle ? words.slice(1) : words;
  return main.map((word) => SHORT_FORMS.get(word) ?? word).join("");
}

/** What a text can be the plural of: "kites" of "kite", "wishes" of "wish" and "ponies" of "pony". */
const singulars = (text) => [
  text.replace(/([a-z][a-rt-z])s$/, "$1"), // "fuss" isn't a plural
  text.replace(/(ch|sh|s|x|..o)es$/, "$1"),
  text.replace(/(..)ies$/, "$1y"),
];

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
  const leftOut = leftOutWords(skip);
  const keyFor = (text) => wordsOf(text, leftOut).join("");
  const turnedDown = new Set(not.split(";").map((text) => looseKey(wordsOf(text, leftOut))));
  const byKey = new Map();
  const looseKeys = new Map(); // other ways to write an answer, as long as no spelling has the same key
  const byWords = []; // [words, answer] for every spelling with two or more words
  const byUnorderedKey = new Map();

  for (const answer of answers) {
    for (const spelling of answer.spellings) {
      const words = wordsOf(spelling, leftOut);
      const key = words.join("");
      const loose = looseKey(words);
      byKey.set(key, answer);
      if (loose !== key) claim(looseKeys, loose, answer);
      if (words.length > 1) {
        byWords.push([words, answer]);
        claim(byUnorderedKey, unorderedKey(words, people), answer);
      }
    }
    if (people) {
      // the last name is enough for the better known ones
      const names = answer.name.replace(" Jr.", "").split(" ");
      const lastName = answer.guess < 3 ? keyFor(names.at(-1)) : "";
      if (lastName.length > 3) claim(looseKeys, lastName, answer);

      // a middle name isn't needed, unless the first is only a letter: Jo Rivers isn't J. Ada Rivers
      const canDropMiddle = names.length > 2 && names[0].replace(".", "").length > 1;
      if (canDropMiddle) claim(looseKeys, keyFor(`${names[0]} ${names.at(-1)}`), answer);
    }
  }

  for (const [key, answer] of looseKeys) {
    if (answer && !byKey.has(key) && !turnedDown.has(key)) byKey.set(key, answer);
    else looseKeys.delete(key);
  }
  return { byKey, looseKeys, byWords, byUnorderedKey, turnedDown, leftOut };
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

/** "Libary" is one slip away from "library". */
const isOneSlip = (a, b) => Math.abs(a.length - b.length) < 2 && distance(a, b) === 1;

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
  const differentNumbers = /\d/.test(typed) && /\d/.test(name) && digits(typed) !== digits(name);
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

/** The answer that these words stand for, or null. */
function match(prompt, typed) {
  const { byKey, looseKeys, byWords, byUnorderedKey, turnedDown, leftOut } = prompt.index;
  const key = typed.join("");
  const loose = looseKey(typed);
  if (!key || turnedDown.has(loose)) return null;
  const exact = [key, loose, ...singulars(key)].find((text) => byKey.has(text));
  if (exact) return byKey.get(exact);

  // Words to leave out are only here if nothing else was typed. Then the last word that's an answer counts:
  // "in the hall" is "Hall".
  const nothingElse = typed.some((word) => leftOut.includes(word));
  const itself = nothingElse && typed.filter((word) => byKey.has(word)).at(-1);
  if (itself) return byKey.get(itself);
  if (nothingElse && typed.some((word) => JOINING_WORDS.has(word))) return null; // "the hall a" is half an answer

  if (typed.length > 1) {
    const reordered = byUnorderedKey.get(unorderedKey(typed, prompt.people));
    if (reordered) return reordered;
  }

  // a loose key loses a tie: "comet" is "Comet I", though it's just as close to "comet2"
  const slipsInKey = (name) =>
    slips(key, name, slipsAllowed(key, name)) + (looseKeys.has(name) ? 0.1 : 0);
  const whole = closest(byKey, slipsInKey, 3);
  if (whole.matched || typed.length < 2) return whole.found;

  // Longer answers forgive a slip in each word, so "kendrik lamarr" still finds Kendrick Lamar.
  // The words must line up one to one, which keeps "Psychology" from passing as "War Psychology".
  const sameLength = byWords.filter(([words]) => words.length === typed.length);
  const slipsInAll = (words) =>
    words.reduce((sum, word, i) => sum + slips(typed[i], word, slipsAllowedInWord(word)), 0);
  return closest(sameLength, slipsInAll, 4).found;
}

/**
 * Leaves out misspelled words that don't matter, like "libary". It looks for the long ones first, because
 * a short one like "hal" can be a slip for "hall", but also a word of the answer, or somebody's name.
 */
function withoutMisspelled(words, leftOut, isPerson) {
  for (const shortest of isPerson ? [5] : [5, 4]) {
    const others = leftOut.filter((other) => other.length >= shortest);
    const kept = words.filter((word) => !others.some((other) => isOneSlip(word, other)));
    if (kept.length < words.length) return kept;
  }
  return words;
}

/** The answer that was meant, or null if nothing on the prompt's list is close enough. */
export function findAnswer(prompt, text) {
  // made for the first answer, since a whole day of them would hold up the title screen on a slow phone
  prompt.index ??= indexAnswers(prompt);
  const { leftOut, turnedDown } = prompt.index;

  const typed = wordsOf(text, leftOut);
  const answer = match(prompt, typed);
  if (answer || turnedDown.has(looseKey(typed))) return answer;

  // try again with "ABCD0100" as "ABCD 0100", and without misspelled words to leave out, like "libary"
  const spaced = wordsOf(text.replace(/([a-z])(\d)/gi, "$1 $2"), leftOut);
  const words = withoutMisspelled(spaced, leftOut, prompt.people);
  return words.join("") === typed.join("") ? null : match(prompt, words);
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
