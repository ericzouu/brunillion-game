/**
 * Keeps Brunillion's data in a Google Sheet, with one tab for each kind:
 *  - Feedback: answers in the wrong category, and correct answers the game rejected,
 *    with the leaderboard name if the player typed one.
 *  - Answers: how many players gave each answer, per day. The game reads this to show and set rarity.
 *    If an answer has two rows for the same day, they add up.
 *  - Ideas: prompts that players suggest. No names are kept with them.
 *  - Runs: one row per finished run, with the score and the leaderboard name if the player typed one.
 *    To take a name off the leaderboard, clear its Name cell. To take a run off, delete its row.
 *  - Answer totals: what the rows in Answers add up to, except for the last three weeks. The script makes
 *    this tab by itself and adds a day to it every morning, so it never has to read years of rows.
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
 *  5. Paste it into SHEET_URL in src/config.js, and in api/stats.js of brunillion-bank.
 *
 * To let the review task read new feedback and ideas (optional): Project Settings > Script properties >
 * Add script property, with the name REVIEW_KEY and a long random value. Without it, nobody can read them
 * through this address.
 *
 * To update, first write down what you changed in the script editor yourself, if anything, such as a blocked word
 * or a limit. Replace everything there with the new version of this file, make those changes again, and save. Choose
 * Deploy > Manage deployments and then the pencil. Under Version, pick New version, and choose Deploy. The address
 * stays the same, and the Sheet needs nothing. To go back, pick the earlier version there instead.
 *
 * Good to know:
 *  - Keep the names of the tabs, the headings and the order of the columns. In Runs and Answers you can change
 *    or delete rows, but don't add any.
 *  - To see the rows in another order, use Data > Create filter view. The script only reads the newest rows,
 *    at the bottom. If you sort a tab, some numbers are missing until the script puts the rows back in order,
 *    the next morning.
 *  - You can add columns on the right for your own notes. On the first day of a month, the script takes away
 *    the ones that are still empty, because Google counts empty cells too. It can't do that in a tab with a chart,
 *    or with a note (Insert > Note) on one of those cells. In Runs or Answers that fills up the Sheet about three
 *    times as fast, so give charts a tab of their own.
 *  - Don't turn a tab into a table (Format > Convert to table), even if Google suggests it. Then runs may not be
 *    saved any more. To undo it, choose "Revert to unformatted data" in the menu beside the table's name.
 *    "Delete table" would delete the rows too.
 *  - If someone sends junk, delete its rows from Runs and Answers. Ten days after its date, which may be a week
 *    ago already, it can change what answers are worth. After three weeks it's in Answer totals too.
 *  - The script makes each day's totals from those of the day before. So if you correct a row of Answers that's
 *    older than three weeks, correct Answer totals too. Or delete that tab, and the script adds up all of Answers
 *    again the next morning. Until then the game may have to do without older answers.
 *  - The heading of Answer totals says up to which day it goes. If that stays the same for days while people
 *    play, the script's work in the morning keeps failing. Look in Answers for a filter that hides rows, for
 *    merged cells, or for a row that you added, and take it away. Until then some numbers can be missing, and they
 *    take longer to load every week.
 *  - A Sheet can have 20 million cells or 100 MB. With 300 players a day, that should be enough for five years or
 *    more. Then delete the oldest rows of Runs and Answers. From then on, never delete Answer totals: nothing else
 *    has what those rows added up to.
 *  - If the storage of your Google account is full, nothing can be saved any more. Mail and photos count too.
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

/**
 * The sheet's tabs. They're made the first time they're needed.
 *
 * Anyone can find this address and send junk, so there's a limit to the rows that a day can add. Each run can add
 * seven more to Answers. What didn't fit is sent again on the player's next visit, and a run has a week for that.
 * If real players ever reach the limit, raise it. It doesn't stop all harm: after a few days of junk, the numbers
 * may not load until someone deletes those rows.
 */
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
      "Id",
      "Name",
    ],
    dailyLimit: 1000,
  },
  answers: { name: "Answers", columns: ["Date", "Prompt", "Answer", "Players"] },
  ideas: { name: "Ideas", columns: ["When", "Prompt", "Id"], dailyLimit: 1000 },
  runs: { name: "Runs", columns: ["When", "Date", "Score", "Id", "Name"], dailyLimit: 3000 },
  totals: { name: "Answer totals", columns: ["Prompt", "Answer", "Players"] },
};

/** Runs can arrive this many days late, from a phone that was offline. */
const DAYS_LATE = 7;

/**
 * So a row in Answers can be this many days older than one above it. The extra day is for a run that had to wait
 * until after midnight.
 */
const DAYS_BEHIND = DAYS_LATE + 1;

/** doGet gives the numbers for a day until this many days later. */
const DAYS_OPEN = 14;

/**
 * The bank keeps a prompt away for at least this many days after it was played. So if Answers has one of today's
 * prompts on a day in between, somebody made that up. It mustn't change what today's answers are worth.
 */
const DAYS_AWAY = 9;

const TIME_ZONE = "America/New_York"; // Providence
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// ---- saving what the game sends ----

/**
 * Saves whatever arrives, by its type, and replies "ok" once it's safe to forget. After any other reply, the
 * game keeps it and sends it again on the next visit. Anyone can find this address, so each kind only accepts
 * what the game itself sends. The rest gets an "ok" too, but isn't kept.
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
    console.error(error); // Google may show it under Executions in the script editor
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
    isId(item.id);
  if (!isValid) return "ok";

  const row = {
    Type: item.type,
    Prompt: String(item.prompt).slice(0, 200),
    Answer: String(item.answer).slice(0, 100),
    "Current category": item.current,
    "Suggested category": item.suggested,
    Id: item.id,
    Name: playerName(item.name),
  };
  return addOnce(TABS.feedback, row, lock);
}

function addIdea(item, lock) {
  const prompt = typeof item.prompt === "string" ? item.prompt.replace(/\s+/g, " ").trim() : "";
  if (!isId(item.id) || !prompt || prompt.length > 150) return "ok";
  return addOnce(TABS.ideas, { Prompt: prompt, Id: item.id }, lock);
}

/** Adds a row, unless it's already there. */
function addOnce(tab, row, lock) {
  lock.waitLock(20000);
  const now = new Date();
  const { sheet, last } = openTab(tab);
  // a tab from before can also have a column called Credit or Brown email. Those stay blank
  const headings = headingsOf(sheet);
  if (!headings.includes("When")) throw new Error(`The headings of ${tab.name} are gone`);

  const newest = [...newestFirst({ sheet, last }, headings.length, tab.dailyLimit)];
  const ids = newest.map(({ cells }) => String(cells[headings.indexOf("Id")]));
  if (ids.includes(row.Id)) return "ok";
  const midnight = startOf(localDate(now));
  const savedToday = newest.filter(({ cells: [when] }) => when >= midnight);
  if (savedToday.length >= tab.dailyLimit) return "full";

  // the apostrophe keeps it as plain text, or "9:15" would become a time and "=1+1" a formula
  const asText = (text) => (text ? `'${text}` : "");
  sheet.appendRow(headings.map((heading) => (heading === "When" ? now : asText(row[heading]))));
  SpreadsheetApp.flush();
  return "ok";
}

/** Saves a finished run, and adds each of its answers to that day's counts. */
function addRun(run, lock) {
  if (!isValidRun(run)) return "ok";

  lock.waitLock(20000);
  const now = new Date();
  const today = localDate(now);
  const runs = openTab(TABS.runs);
  // if we already have this run, it was saved after its own day began
  const saved = [...runsSince(run.date, runs)];
  if (saved.some(({ id }) => id === run.id)) return "ok";
  const midnight = startOf(today);
  const savedToday = saved.filter(({ when }) => when >= midnight);
  if (savedToday.length >= TABS.runs.dailyLimit) return "full";

  writeRun(run, now, runs);
  CacheService.getScriptCache().remove(dayKey(run.date));

  const morning = midnight + 5 * HOUR_MS; // few people play then
  const isFirst = now >= morning && !savedToday.some(({ when }) => when >= morning);
  if (isFirst) tidyUp(today);
  return "ok";
}

function isValidRun({ id, date, score, answers }) {
  // runs can arrive late from a phone that was offline, but not from the future or long ago
  const today = localDate(new Date());
  const isRecent = isDate(date) && date <= today && date >= daysBefore(today, DAYS_LATE);
  const isText = (text, longest) =>
    typeof text === "string" && text.length > 0 && text.length <= longest;

  return (
    isRecent &&
    isId(id) &&
    score >= 0 &&
    score <= 700 &&
    Array.isArray(answers) &&
    answers.length === 7 &&
    answers.every((given) => given && isText(given.prompt, 200) && isText(given.answer, 100))
  );
}

/**
 * Writes down a run, and one more player for each of its answers. Before the first value is written, everything
 * has been read and all cells are ready. Otherwise a run could end up without its answers if something goes wrong:
 * a read in between makes Google save the first half on its own, and a tab can refuse to get cells ready.
 */
function writeRun(run, now, runs) {
  const answers = openTab(TABS.answers);
  const keyOf = ({ prompt, answer }) => JSON.stringify([prompt, answer]);
  // Even with thousands of players, a day has fewer rows than this. A late run may not find its day's rows any
  // more. Then it gets new ones, which add up all the same.
  const rowFor = new Map();
  for (const row of answersSince(run.date, answers, 2000)) {
    if (row.date === run.date) rowFor.set(keyOf(row), row);
  }

  const oldRows = [];
  const newRows = [];
  for (const given of run.answers) {
    const row = rowFor.get(keyOf(given));
    const isSafe = isPlain(given.prompt) && isPlain(given.answer);
    if (row) oldRows.push(row);
    else if (isSafe) newRows.push([run.date, given.prompt, given.answer, 1]);
  }
  const row = [now, run.date, Math.round(run.score), run.id, playerName(run.name)];
  const runCells = cellsFor([row], runs, { textFrom: 2, numbersIn: 3 });
  const answerCells = newRows.length && cellsFor(newRows, answers, { textFrom: 1, numbersIn: 4 });

  runCells.setValues([row]);
  for (const { at, players } of oldRows) answers.sheet.getRange(at, 4).setValue(players + 1);
  if (answerCells) answerCells.setValues(newRows);
  SpreadsheetApp.flush();
}

// ---- once a day ----

/**
 * Keeps the script fast and the Sheet small. It comes with the first run after 5 in the morning, once that one is
 * saved. So no run is lost if something goes wrong here, and there's another try the next morning.
 */
function tidyUp(today) {
  const steps = [() => restoreOrder(TABS.runs, HOUR_MS), () => updateTotals(today)];
  if (today.endsWith("-01")) {
    // once a month is enough, and looking for notes in a long tab takes a while
    for (const tab of Object.values(TABS)) steps.push(() => removeEmptyColumns(tab));
  }
  for (const step of steps) {
    try {
      step();
      SpreadsheetApp.flush();
    } catch (error) {
      console.error(error);
    }
  }
}

/**
 * Puts a tab's rows back in order, oldest first, in case someone sorted it. Whoever reads a tab starts at the
 * last row and stops at one that's too old. So no row can be much older than those above it. `mostBehind` says
 * how much, in ms. It has to be what runsSince and answersSince allow.
 */
function restoreOrder(tab, mostBehind) {
  const { sheet, last } = openTab(tab);
  if (isInOrder(sheet, last, mostBehind)) return;
  sheet.getRange(2, 1, last - 1, sheet.getMaxColumns()).sort(1);
  // rows that are hidden by a filter may stay where they are
  if (!isInOrder(sheet, last, mostBehind)) throw new Error(`${tab.name} is still not in order`);
}

/**
 * Checks the newest 12,000 rows, which have everything that's still read with 300 players a day. They can look
 * right in a sorted tab: after sorting by name, they may all have the same name, or none, and those keep their
 * order. So this also checks a thousand rows at up to ten places above them. The first is the very top, because
 * that's where the rows with a name are if most have none. Checking all of a tab would take longer every year.
 */
function isInOrder(sheet, last, mostBehind) {
  if (last < 2) return true;
  const newest = Math.max(2, last - 11999);
  const apart = Math.max(1000, Math.ceil(newest / 10));
  const parts = []; // the first row of each, and how many it has
  for (let row = 2; row < newest; row += apart) parts.push([row, Math.min(1000, newest - row)]);
  parts.push([newest, last - newest + 1]);

  let latest = -Infinity;
  for (const [row, height] of parts) {
    for (const cells of sheet.getRange(row, 1, height, 4).getValues()) {
      const time = timeOf(cells);
      if (time < latest - mostBehind) return false;
      if (time > latest) latest = time;
    }
  }
  return true;
}

/**
 * Writes down what Answers adds up to, up to three weeks ago. The heading says up to which day. It's written
 * together with the numbers, so they always match, and no day can be left out or counted twice.
 */
function updateTotals(today) {
  // A row in the wrong place could be missed, and then the totals would leave it out for good. So if this fails,
  // they have to wait.
  restoreOrder(TABS.answers, DAYS_BEHIND * DAY_MS);

  // The oldest day that doGet gives needs all days before this one, and no other ones. No run comes this late.
  const date = daysBefore(today, DAYS_OPEN + DAYS_AWAY);
  const counts = countBefore(date);
  const rows = [["Prompt", "Answer", `Players before ${date}`]];
  for (const prompt of Object.keys(counts)) {
    for (const answer of Object.keys(counts[prompt])) {
      rows.push([prompt, answer, counts[prompt][answer]]);
    }
  }
  const { sheet, last } = openTab(TABS.totals);
  while (rows.length < last) rows.push(["", "", ""]); // there were more before
  cellsFor(rows, { sheet, last: 0 }, { textFrom: 1, numbersIn: 3 }).setValues(rows);
}

/**
 * Takes away the empty columns on the right. A new tab has 26, and Google counts empty cells too. It leaves the
 * tab alone if there's a note on one of those cells, or a chart, which could lie on top of them.
 */
function removeEmptyColumns(tab) {
  const { sheet } = findTab(tab);
  if (!sheet) return;
  const used = Math.max(sheet.getLastColumn(), tab.columns.length);
  const empty = sheet.getMaxColumns() - used;
  if (empty < 1 || sheet.getCharts().length) return;
  const notes = sheet.getRange(1, used + 1, sheet.getMaxRows(), empty).getNotes();
  if (!notes.flat().some(Boolean)) sheet.deleteColumns(used + 1, empty);
}

// ---- reading it back ----

/**
 * Gives the game the numbers for a day. It asks for ?date=2026-12-16&prompts=["Name a Brown library",...].
 *   today   how many players gave each answer so far
 *   past    the same for earlier days, except for the nine just before it (see DAYS_AWAY). It's only about the
 *           prompts asked about, since all of them are too much to send. This doesn't change during a day, so
 *           everyone who plays that day is scored the same way
 *   scores  how many players got each score
 *   top     the leaderboard
 *   ideas   tells the game that this script can save suggested prompts
 * For a day more than two weeks ago the reply is empty, because its rows would take too long to find. The bank's
 * server only asks about the last eight days. A preview of an older day has no leaderboard.
 */
function doGet(event) {
  const { date = "", prompts } = (event && event.parameter) || {};
  const isOpen = isDate(date) && date >= daysBefore(localDate(new Date()), DAYS_OPEN);
  if (!isOpen) return reply(JSON.stringify({ v: 1, past: {}, today: {} }));

  const { today, scores, top } = remember(dayKey(date), 30, () => countDay(date));
  const asked = parseList(prompts);
  const asksNothing = asked && !asked.length;
  const pastKey = `past ${date} ${digest(prompts || "")}`;
  const countPast = () => countBefore(daysBefore(date, DAYS_AWAY), asked);
  const past = asksNothing ? {} : remember(pastKey, 6 * 60 * 60, countPast);
  return reply(JSON.stringify({ v: 1, past, today, scores, top, ideas: 1 }));
}

/**
 * Gives the result of some work, and keeps it for this many seconds. Google doesn't take more than 6 hours, and it
 * can forget things earlier.
 */
function remember(key, seconds, work) {
  const cache = CacheService.getScriptCache();
  const known = cache.get(key);
  if (known) return JSON.parse(known);
  const result = work();
  try {
    cache.put(key, JSON.stringify(result), seconds);
  } catch (error) {
    // too big to keep, which only makes this slower
  }
  return result;
}

/** The leaderboard has [name, score] pairs, best first. */
function countDay(date) {
  const today = Object.create(null);
  for (const row of answersSince(date, findTab(TABS.answers))) {
    if (row.date === date) addCount(today, row);
  }

  const scores = {};
  const named = []; // runs without a name count, but aren't listed
  for (const run of runsSince(date, findTab(TABS.runs))) {
    if (run.date !== date) continue;
    scores[run.score] = (scores[run.score] || 0) + 1;
    const name = playerName(run.name);
    if (name) named.push([name, run.score]);
  }
  named.reverse().sort((a, b) => b[1] - a[1]); // whoever got there first stays first in a tie
  return { today, scores, top: named.slice(0, LEADERBOARD_SIZE) };
}

/** How many players gave each answer before a day. Without a list of prompts, it counts all of them. */
function countBefore(date, prompts) {
  const asked = prompts && new Set(prompts);
  const counts = Object.create(null);
  for (const row of answersBefore(date)) {
    if (!asked || asked.has(row.prompt)) addCount(counts, row);
  }
  return counts;
}

/** What was answered before a day: most of it from the totals, and the last weeks from Answers itself. */
function* answersBefore(date) {
  const totals = readTotals();
  // this only happens for a while after DAYS_OPEN or DAYS_AWAY was raised. The days in between would count twice
  if (totals.before > date) throw new Error("Answer totals already goes past that day");
  yield* totals.rows;
  for (const row of answersSince(totals.before, findTab(TABS.answers))) {
    if (row.date < date) yield row;
  }
}

/** Adds to { prompt: { answer: players } }. They start really empty, since {} already has a "constructor". */
function addCount(counts, { prompt, answer, players }) {
  if (!counts[prompt]) counts[prompt] = Object.create(null);
  counts[prompt][answer] = (counts[prompt][answer] || 0) + players;
}

/** The totals, and the day they go up to. If the tab is gone or damaged, that day is long ago. */
function readTotals() {
  const none = { before: "2000-01-01", rows: [] };
  const { sheet, last } = findTab(TABS.totals);
  if (last < 2 || sheet.getMaxColumns() < 3) return none;
  const [headings, ...cells] = sheet.getRange(1, 1, last, 3).getValues();
  if (sheet.getLastRow() !== last) return readTotals(); // a run that just came in brought them up to date
  const before = String(headings[2]).slice(-10); // it says "Players before 2026-12-16"
  if (!isDate(before)) return none;
  const rows = cells.map(([prompt, answer, players]) => ({
    prompt,
    answer,
    players: toCount(players),
  }));
  return { before, rows };
}

/** The rows of Answers for a day and every day after it, newest first. It looks at `most` rows at most. */
function* answersSince(date, answers, most) {
  const tooOld = Date.parse(date) - DAYS_BEHIND * DAY_MS;
  for (const { at, cells } of newestFirst(answers, 4, most)) {
    if (timeOf(cells) < tooOld) return;
    const [day, prompt, answer, players] = cells;
    const row = { at, date: dateText(day), prompt, answer, players: toCount(players) };
    if (row.players && row.date >= date) yield row;
  }
}

/** The runs saved since a day began, newest first. A row without an id is a note from the owner. */
function* runsSince(date, runs) {
  const tooOld = startOf(date) - HOUR_MS; // two runs that came at midnight can be in the wrong order
  for (const { cells } of newestFirst(runs, 5)) {
    if (timeOf(cells) < tooOld) return;
    const [when, day, score, id, name] = cells;
    if (id) yield { when, date: dateText(day), score: Number(score), id: String(id), name };
  }
}

/**
 * When a row of Runs or Answers is from, in ms. For anything that the owner wrote below the rows it's NaN, which
 * is never too old or out of order. Only the script's own rows have a date first and something in the fourth
 * cell: the id or the number of players.
 */
function timeOf([day, , , fourth]) {
  const isFromScript = fourth && (day instanceof Date || isDate(day));
  return isFromScript ? new Date(day).getTime() : NaN;
}

/**
 * The rows of a tab, newest first, each with its number. They're read in steps, so whoever stops early doesn't
 * wait for the whole tab. That's why a tab with years of rows is as fast as a new one.
 */
function* newestFirst({ sheet, last }, width, most = Infinity) {
  const top = Math.max(2, last - most + 1); // row 1 has the headings
  let end = last;
  for (let step = 2000; end >= top; step = Math.min(step * 2, 50000)) {
    const first = Math.max(top, end - step + 1);
    const rows = sheet.getRange(first, 1, end - first + 1, width).getValues();
    for (let i = rows.length - 1; i >= 0; i--) yield { at: first + i, cells: rows[i] };
    end = first - 1;
  }
}

/** Gives the review task the feedback and ideas since it last looked, without any names. */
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
  const { sheet, last } = findTab(tab);
  if (last < 2) return [];

  const headings = headingsOf(sheet);
  const indexes = columns.map((column) => headings.indexOf(column));
  return sheet
    .getRange(2, 1, last - 1, headings.length)
    .getValues()
    .filter(([when]) => when instanceof Date && when.getTime() > (Number(time) || 0))
    .slice(0, 300)
    .map((row) => [row[0].getTime(), ...indexes.map((index) => String(row[index]))]);
}

// ---- the sheet's tabs ----

/** A tab, and the number of its last row. That's 0 if there's no such tab. */
function findTab({ name }) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  return { sheet, last: sheet ? sheet.getLastRow() : 0 };
}

/** The same, but if the tab is gone or empty, it's made first. */
function openTab(tab) {
  const found = findTab(tab);
  if (found.last) return found;
  const sheet = found.sheet || SpreadsheetApp.getActiveSpreadsheet().insertSheet(tab.name);
  sheet.appendRow(tab.columns);
  sheet.setFrozenRows(1);
  return { sheet, last: 1 };
}

const headingsOf = (sheet) => sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

/**
 * Gets the cells below a tab's last row ready for new rows. One column is for numbers and the others are for text,
 * or answers like "9:15" would become times.
 *
 * If the tab is too short, it gets longer. So far Google also does that by itself, but it doesn't promise that. This
 * adds no spare rows: a formula for a whole column would fill them, so they'd count as used, and every run would need
 * more.
 */
function cellsFor(rows, { sheet, last }, { textFrom, numbersIn }) {
  const width = rows[0].length;
  const height = sheet.getMaxRows();
  const missing = last + rows.length - height;
  if (missing > 0) sheet.insertRowsAfter(height, missing);
  sheet.getRange(last + 1, textFrom, rows.length, width - textFrom + 1).setNumberFormat("@");
  sheet.getRange(last + 1, numbersIn, rows.length, 1).setNumberFormat("0");
  return sheet.getRange(last + 1, 1, rows.length, width);
}

// ---- cleaning up what players typed ----

/** A leaderboard name that's safe to show and to keep in a sheet, or "" for no name. */
function playerName(value) {
  const typed = typeof value === "string" || typeof value === "number" ? String(value) : "";
  const cleaned = typed
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "") // invisible
    .replace(/\s+/g, " ")
    .replace(/^[\s=+\-@']+/, "");
  // it's cut short first, because a very long one would take minutes to check
  const name = Array.from(cleaned).slice(0, 16).join("").trim();
  return isBlocked(name) ? "" : name;
}

function isBlocked(name) {
  const lookalikes = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };
  const words = name
    .normalize("NFKD") // makes "í" an i and an accent
    .replace(/[\u0300-\u036f]/g, "") // takes the accents away
    .toLowerCase()
    .replace(/[013457@$!]/g, (character) => lookalikes[character])
    .split(/[^a-z]+/);
  // a blocked word can be spread over several, like "hit ler", but then it has to begin where one of them does.
  // "Anna Zimmerman" only has one by chance
  return BLOCKED_WORDS.some((blocked) =>
    words.some((word, i) => word.includes(blocked) || words.slice(i).join("").startsWith(blocked)),
  );
}

/** The game's ids are letters, digits and dashes. It sends the same one again if our reply got lost. */
const isId = (text) => typeof text === "string" && /^\w[\w.-]{0,59}$/.test(text);

/**
 * Whether text can go in a cell that's set to plain text. If it starts with one of these characters, Google could
 * still run it as a formula.
 */
const isPlain = (text) => !/^[=+\-@'\t\r]/.test(text);

// ---- small helpers ----

const reply = (text) => ContentService.createTextOutput(text);

/** The date in Providence, like "2026-12-16". */
const localDate = (time) => Utilities.formatDate(time, TIME_ZONE, "yyyy-MM-dd");

/** When a day begins in Providence, in ms. */
const startOf = (date) => Utilities.parseDate(date, TIME_ZONE, "yyyy-MM-dd").getTime();

const daysBefore = (date, days) =>
  new Date(Date.parse(date) - days * DAY_MS).toISOString().slice(0, 10);

/** Whether this is a real date, written like "2026-12-16". */
const isDate = (text) => !isNaN(Date.parse(text)) && daysBefore(text, 0) === text;

/** A date from the sheet, which may have turned it from text into a real date. */
const dateText = (value) => (value instanceof Date ? localDate(value) : String(value));

const toCount = (value) => Number(value) || 0;

const dayKey = (date) => `day ${date}`;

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
