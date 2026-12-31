/**
 * Keeps Brunillion's data in a Google Sheet, with one tab for each kind:
 *  - Feedback: answers in the wrong category, and correct answers the game rejected,
 *    with the leaderboard name if the player typed one.
 *  - Answers: how many players gave each answer, per day. The game reads this to show and set rarity.
 *  - Ideas: prompts that players suggest. No names are kept with them.
 *  - Runs: one row per finished run, with the score and the leaderboard name if the player typed one.
 *    To take a name off the leaderboard, clear its Name cell. To take a run off, delete its row.
 *
 * @OnlyCurrentDoc  (asks for access to this one spreadsheet, not all of them)
 *
 * Setup (about two minutes):
 *  1. Make a new Google Sheet, then choose Extensions > Apps Script.
 *  2. Replace what's there with this whole file and save.
 *  3. Choose Deploy > New deployment > Web app.
 *     Execute as: Me.   Who has access: Anyone.
 *  4. Approve the permission prompt. Google warns that it hasn't verified the app, which is
 *     normal for your own script: check the developer is you, then choose "Go to ... (unsafe)".
 *     Then copy the web app address (it ends in /exec).
 *  5. Paste it into SHEET_URL in src/config.js.
 *
 * To let the review task read new feedback and ideas (optional): Project Settings > Script properties >
 * Add script property, with the name REVIEW_KEY and a long random value. Without it, nobody can read them
 * through this address.
 *
 * After editing this file, use Deploy > Manage deployments > Edit > New version,
 * which keeps the same address.
 */

const TIERS = ["Cub", "Scholar", "Rare", "Deep cut", "One in a Brunillion"];

/** What the two kinds of feedback can say about an answer: where it is now, and where it should be. */
const FEEDBACK_CHOICES = {
  "Wrong category": { current: TIERS, suggested: [...TIERS, "Not a valid answer"] },
  "Missing answer": { current: ["Not on the list"], suggested: [...TIERS, "Not sure"] },
};

/** How many runs the leaderboard lists. */
const LEADERBOARD_SIZE = 50;

/** Names with any of these in them are left off the leaderboard. Add your own in lowercase letters. */
const BLOCKED_WORDS = [
  "nigg",
  "faggot",
  "kike",
  "chink",
  "tranny",
  "retard",
  "cunt",
  "rapist",
  "hitler",
  "nazi",
];

/** The sheet's tabs. They're made the first time they're needed. */
const TABS = {
  feedback: {
    name: "Feedback",
    columns: [
      "When",
      "Type",
      "Prompt",
      "Answer",
      "Current category",
      "Suggested category",
      "Brown email",
      "Id",
      "Name",
    ],
  },
  answers: { name: "Answers", columns: ["Date", "Prompt", "Answer", "Players"] },
  ideas: { name: "Ideas", columns: ["When", "Prompt", "Id"] },
  runs: { name: "Runs", columns: ["When", "Date", "Score", "Id", "Name"] },
};

const DAY_MS = 24 * 60 * 60 * 1000;

// ---- saving what the game sends ----

/**
 * Saves whatever arrives, by its type, and replies "ok" once it's safe to forget. Anyone can find this
 * address, so each kind only accepts what the game itself sends. The rest gets an "ok" too, but isn't kept.
 */
function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    const item = JSON.parse(event.postData.contents);
    switch (item.type) {
      case "Wrong category":
      case "Missing answer":
        return reply(addFeedback(item, lock));
      case "Prompt idea":
        return reply(addIdea(item, lock));
      case "Run":
        return reply(addRun(item, lock));
      case "Review":
        return reply(review(item));
      default:
        return reply("ok");
    }
  } catch (error) {
    return reply("error");
  } finally {
    lock.releaseLock();
  }
}

function addFeedback(item, lock) {
  const choices = FEEDBACK_CHOICES[item.type];
  const isValid =
    choices.current.includes(item.current) &&
    choices.suggested.includes(item.suggested) &&
    item.prompt &&
    item.answer &&
    item.id;
  if (!isValid) return "ok";

  lock.waitLock(10000);
  const sheet = openTab(TABS.feedback);
  const id = safeText(item.id, 60);
  if (isAlreadySaved(id, sheet, TABS.feedback.columns, 200)) return "ok";

  const name = playerName(item.name);
  sheet.appendRow([
    new Date(),
    item.type,
    safeText(item.prompt, 200),
    safeText(item.answer, 100),
    item.current,
    item.suggested,
    brownEmail(item.email),
    id,
    name && `'${name}`,
  ]);
  return "ok";
}

function addIdea(item, lock) {
  const id = String(item.id || "").slice(0, 60);
  const prompt = typeof item.prompt === "string" ? item.prompt.replace(/\s+/g, " ").trim() : "";
  if (!/^[\w.-]+$/.test(id) || !prompt || prompt.length > 150) return "ok";

  lock.waitLock(10000);
  const sheet = openTab(TABS.ideas);
  // an Ideas tab from before also has a Credit column, which stays blank
  const headings = headingsOf(sheet);
  if (isAlreadySaved(id, sheet, headings, 200)) return "ok";

  const row = { When: new Date(), Prompt: `'${prompt}`, Id: id }; // the quote keeps it as plain text
  sheet.appendRow(headings.map((heading) => row[heading] || ""));
  return "ok";
}

/** Saves a finished run, and adds each of its answers to that day's counts. */
function addRun(item, lock) {
  const now = new Date();
  const id = String(item.id || "").slice(0, 60);
  if (!isValidRun(item, id, now)) return "ok";

  lock.waitLock(20000);
  const sheet = openTab(TABS.runs);
  if (isAlreadySaved(id, sheet, TABS.runs.columns, 500)) return "ok";

  const row = [now, item.date, Math.round(item.score), id, playerName(item.name)];
  writeRows(sheet, sheet.getLastRow() + 1, [row], { textFrom: 2, numbersIn: 3 });
  countAnswers(item.date, item.answers);

  SpreadsheetApp.flush();
  const { today, scores, top } = cacheKeys(item.date);
  CacheService.getScriptCache().removeAll([today, scores, top]);
  return "ok";
}

function isValidRun({ date, score, answers }, id, now) {
  // runs can arrive late from a phone that was offline, but not from the future or long ago
  const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
  const isRecent = isDate(date) && date <= localDate(now) && date >= localDate(weekAgo);
  const isPlain = (text, longest) =>
    typeof text === "string" &&
    text.length > 0 &&
    text.length <= longest &&
    !/^[=+\-@'\t\r]/.test(text);

  return (
    isRecent &&
    isPlain(id, 60) &&
    score >= 0 &&
    score <= 700 &&
    Array.isArray(answers) &&
    answers.length === 7 &&
    answers.every((given) => given && isPlain(given.prompt, 200) && isPlain(given.answer, 100))
  );
}

/** Adds one player to each of these answers, on a new row if nobody has given it that day. */
function countAnswers(date, answers) {
  const sheet = openTab(TABS.answers);
  const rows = readAnswers(sheet);
  const keyOf = ({ prompt, answer }) => `${prompt}\n${answer}`;
  const indexes = new Map();
  rows.forEach((row, index) => {
    if (row.date === date) indexes.set(keyOf(row), index);
  });

  const newRows = [];
  for (const given of answers) {
    const index = indexes.get(keyOf(given));
    if (index === undefined) newRows.push([date, given.prompt, given.answer, 1]);
    else sheet.getRange(index + 2, 4).setValue(rows[index].players + 1);
  }
  if (newRows.length) {
    writeRows(sheet, rows.length + 2, newRows, { textFrom: 1, numbersIn: 4 });
  }
}

// ---- reading it back ----

/**
 * Gives the game the numbers for a day. It asks for ?date=2026-12-16&prompts=["Name a Brown library",...].
 *   today   how many players gave each answer so far
 *   past    the same for every day before it, but only for the prompts asked about. This doesn't change
 *           during a day, so everyone who plays that day is scored the same way
 *   scores  how many players got each score
 *   top     the leaderboard
 *   ideas   tells the game that this script can save suggested prompts
 */
function doGet(event) {
  const { date = "", prompts } = (event && event.parameter) || {};
  if (!isDate(date)) return reply(JSON.stringify({ v: 1, past: {}, today: {} }));
  const { today, past } = readAnswerCounts(date, parseList(prompts));
  const { scores, top } = readScores(date);
  return reply(`{"v":1,"past":${past},"today":${today},"scores":${scores},"top":${top},"ideas":1}`);
}

/** Both are JSON. All prompts together would soon be too big to send, but no list means all of them. */
function readAnswerCounts(date, prompts) {
  const cache = CacheService.getScriptCache();
  const todayKey = cacheKeys(date).today;
  const pastKey = `past ${date} ${digest(JSON.stringify(prompts))}`;
  const cachedToday = cache.get(todayKey);
  const cachedPast = cache.get(pastKey);
  if (cachedToday && cachedPast) return { today: cachedToday, past: cachedPast };

  const counts = { today: {}, past: {} };
  for (const row of readAnswers(openTab(TABS.answers))) {
    const isPast = row.date < date && (!prompts || prompts.includes(row.prompt));
    if (row.date === date) addCount(counts.today, row);
    else if (isPast) addCount(counts.past, row);
  }

  const today = JSON.stringify(counts.today);
  const past = JSON.stringify(counts.past);
  try {
    cache.put(todayKey, today, 30);
    cache.put(pastKey, past, 600);
  } catch (error) {
    // too big to cache, which only makes this slower
  }
  return { today, past };
}

function addCount(counts, { prompt, answer, players }) {
  if (!counts[prompt]) counts[prompt] = {};
  counts[prompt][answer] = (counts[prompt][answer] || 0) + players;
}

/** Both are JSON. The leaderboard has [name, score] pairs, best first. */
function readScores(date) {
  const cache = CacheService.getScriptCache();
  const keys = cacheKeys(date);
  const cachedScores = cache.get(keys.scores);
  const cachedTop = cache.get(keys.top);
  if (cachedScores && cachedTop) return { scores: cachedScores, top: cachedTop };

  const players = {};
  const named = []; // runs without a name count, but aren't listed
  const sheet = openTab(TABS.runs);
  const count = sheet.getLastRow() - 1;
  const rows = count > 0 ? sheet.getRange(2, 1, count, 5).getValues() : [];
  for (const [, day, points, , typedName] of rows) {
    if (dateText(day) !== date) continue;
    const score = Number(points);
    const name = playerName(typedName);
    players[score] = (players[score] || 0) + 1;
    if (name) named.push([name, score]);
  }
  named.sort((a, b) => b[1] - a[1]); // whoever got there first stays first in a tie

  const scores = JSON.stringify(players);
  const top = JSON.stringify(named.slice(0, LEADERBOARD_SIZE));
  cache.put(keys.scores, scores, 30);
  cache.put(keys.top, top, 30);
  return { scores, top };
}

/** Gives the review task the feedback and ideas since it last looked, without any names or emails. */
function review(item) {
  const key = PropertiesService.getScriptProperties().getProperty("REVIEW_KEY");
  if (!key || key.length < 20 || item.key !== key) return "no";
  const columns = ["Type", "Prompt", "Answer", "Current category", "Suggested category"];
  return JSON.stringify({
    v: 1,
    feedback: rowsAfter(item.feedback, TABS.feedback, columns),
    ideas: rowsAfter(item.ideas, TABS.ideas, ["Prompt"]),
  });
}

/** [time, ...columns] for every row newer than a time, oldest first. After 300, the rest come next time. */
function rowsAfter(time, tab, columns) {
  const sheet = openTab(tab);
  const count = sheet.getLastRow() - 1;
  if (count < 1) return [];

  const headings = headingsOf(sheet);
  const indexes = columns.map((column) => headings.indexOf(column));
  return sheet
    .getRange(2, 1, count, headings.length)
    .getValues()
    .filter(([when]) => when instanceof Date && when.getTime() > (Number(time) || 0))
    .slice(0, 300)
    .map((row) => [row[0].getTime(), ...indexes.map((index) => String(row[index]))]);
}

// ---- the sheet's tabs ----

function openTab({ name, columns }) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(name) || book.insertSheet(name);
  const lastHeading = () => sheet.getRange(1, columns.length);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(columns);
    sheet.setFrozenRows(1);
  } else if (String(lastHeading().getValue()) === "") {
    lastHeading().setValue(columns[columns.length - 1]); // a column added since the tab was made
  }
  return sheet;
}

const headingsOf = (sheet) => sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

/** Looks for an id in the newest rows. The game sends something again if our reply got lost. */
function isAlreadySaved(id, sheet, columns, rowsToCheck) {
  const lastRow = sheet.getLastRow();
  const count = Math.min(rowsToCheck, lastRow - 1);
  if (count < 1) return false;
  const ids = sheet.getRange(lastRow - count + 1, columns.indexOf("Id") + 1, count, 1).getValues();
  return ids.some(([value]) => String(value) === id);
}

function readAnswers(sheet) {
  const count = sheet.getLastRow() - 1;
  if (count < 1) return [];
  const rows = sheet.getRange(2, 1, count, 4).getValues();
  return rows.map(([date, prompt, answer, players]) => ({
    date: dateText(date),
    prompt: String(prompt),
    answer: String(answer),
    players: Number(players) || 0,
  }));
}

/** Writes rows with one column of numbers and the rest as text, or answers like "10:04" would become times. */
function writeRows(sheet, firstRow, rows, { textFrom, numbersIn }) {
  const width = rows[0].length;
  sheet.getRange(firstRow, textFrom, rows.length, width - textFrom + 1).setNumberFormat("@");
  sheet.getRange(firstRow, numbersIn, rows.length, 1).setNumberFormat("0");
  sheet.getRange(firstRow, 1, rows.length, width).setValues(rows);
}

// ---- cleaning up what players typed ----

/** A leaderboard name that's safe to show and to keep in a sheet, or "" for no name. */
function playerName(value) {
  const typed = typeof value === "string" || typeof value === "number" ? String(value) : "";
  const name = typed
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "") // invisible
    .replace(/\s+/g, " ")
    .replace(/^[\s=+\-@']+/, "");
  if (isBlocked(name)) return "";
  return Array.from(name).slice(0, 16).join("").trim();
}

function isBlocked(name) {
  const lookalikes = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };
  const letters = name
    .toLowerCase()
    .replace(/[013457@$!]/g, (character) => lookalikes[character])
    .replace(/[^a-z]/g, "");
  return BLOCKED_WORDS.some((word) => letters.includes(word));
}

/** An address at brown.edu, or "". It's optional and typed by the player, so it doesn't prove who they are. */
function brownEmail(value) {
  const email = String(value || "")
    .trim()
    .slice(0, 80);
  return /^[^@\s]+@([a-z0-9-]+\.)*brown\.edu$/i.test(email) ? safeText(email, 80) : "";
}

/** Plain text only, so nothing sent in can run as a spreadsheet formula. */
function safeText(value, longest) {
  const text = String(value).slice(0, longest);
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

// ---- small helpers ----

const reply = (text) => ContentService.createTextOutput(text);

const isDate = (text) => /^\d{4}-\d\d-\d\d$/.test(text);

/** The date in Providence, like "2026-12-16". */
const localDate = (time) => Utilities.formatDate(time, "America/New_York", "yyyy-MM-dd");

/** A date from the sheet, which may have turned it from text into a real date. */
const dateText = (value) => (value instanceof Date ? localDate(value) : String(value));

const cacheKeys = (date) => ({
  today: `today ${date}`,
  scores: `scores ${date}`,
  top: `top ${date}`,
});

/** A list sent as JSON, or null if there isn't one. */
function parseList(json) {
  try {
    const list = JSON.parse(json);
    return Array.isArray(list) ? list : null;
  } catch (error) {
    return null;
  }
}

/** Cache keys can't be longer than 250 characters, and a list of prompts is. */
function digest(text) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.MD5,
    text,
    Utilities.Charset.UTF_8,
  );
  return Utilities.base64Encode(bytes);
}
