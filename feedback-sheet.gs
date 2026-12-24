/**
 * Keeps Brunillion's data in a Google Sheet:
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
 *  5. Paste it into FEEDBACK_URL near the top of the script in index.html.
 *
 * To let the review task read new feedback and ideas (optional): Project Settings > Script properties > Add script property,
 * with the name REVIEW_KEY and a long random value. Without it, nobody can read them through this address.
 *
 * After editing this file, use Deploy > Manage deployments > Edit > New version,
 * which keeps the same address.
 */
const HEADERS = ["When", "Type", "Prompt", "Answer", "Current category", "Suggested category", "Brown email", "Id", "Name"];
const CATEGORIES = ["Cub", "Scholar", "Rare", "Deep cut", "One in a Brunillion"];
const TYPES = {
  "Wrong category": { current: CATEGORIES, suggested: CATEGORIES.concat("Not a valid answer") },
  "Missing answer": { current: ["Not on the list"], suggested: CATEGORIES.concat("Not sure") },
};

const ANSWER_HEADERS = ["Date", "Prompt", "Answer", "Players"];
const IDEA_HEADERS = ["When", "Prompt", "Id"];
const RUN_HEADERS = ["When", "Date", "Score", "Id", "Name"];
const TOP = 50; // how many runs the leaderboard lists
// names containing any of these are left off the leaderboard; add your own in lowercase letters
const BLOCKED = ["nigg", "faggot", "kike", "chink", "tranny", "retard", "cunt", "rapist", "hitler", "nazi"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.type === "Run") return reply(addRun(d, lock));
    if (d.type === "Prompt idea") return reply(addIdea(d, lock));
    if (d.type === "Review") return reply(review(d));
    // anyone can find this address, so only accept what the game itself sends
    const type = Object.prototype.hasOwnProperty.call(TYPES, d.type) ? TYPES[d.type] : null;
    if (!type || type.current.indexOf(d.current) < 0 || type.suggested.indexOf(d.suggested) < 0 || !d.prompt || !d.answer || !d.id) return reply("ok");
    lock.waitLock(10000);
    const sheet = tab("Feedback", HEADERS), name = playerName(d.name);
    // a retry after a lost reply carries the same id, so it isn't counted twice
    const recent = Math.min(200, sheet.getLastRow() - 1);
    if (recent > 0) {
      const ids = sheet.getRange(sheet.getLastRow() - recent + 1, HEADERS.indexOf("Id") + 1, recent, 1).getValues();
      if (ids.some(function (r) { return String(r[0]) === cell(d.id, 60); })) return reply("ok");
    }
    sheet.appendRow([new Date(), d.type, cell(d.prompt, 200), cell(d.answer, 100), d.current, d.suggested, email(d.email), cell(d.id, 60), name && "'" + name]);
    return reply("ok");
  } catch (err) {
    return reply("error");
  } finally {
    lock.releaseLock();
  }
}

// a prompt a player suggested
function addIdea(d, lock) {
  const id = String(d.id || "").slice(0, 60), text = typeof d.prompt === "string" ? d.prompt.replace(/\s+/g, " ").trim() : "";
  if (!/^[\w.-]+$/.test(id) || !text || text.length > 150) return "ok";
  lock.waitLock(10000);
  const sheet = tab("Ideas", IDEA_HEADERS), last = sheet.getLastRow(), recent = Math.min(200, last - 1);
  const heads = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]; // by heading: an Ideas tab from before also has a Credit column, which stays blank
  if (recent > 0 && sheet.getRange(last - recent + 1, heads.indexOf("Id") + 1, recent, 1).getValues().some(function (r) { return String(r[0]) === id; })) return "ok";
  const row = { When: new Date(), Prompt: "'" + text, Id: id }; // the quote keeps it as plain text
  sheet.appendRow(heads.map(function (h) { return row[h] || ""; }));
  return "ok";
}

// feedback and ideas newer than the times given, for the review task. Names and emails are left out.
function review(d) {
  const key = PropertiesService.getScriptProperties().getProperty("REVIEW_KEY");
  if (!key || key.length < 20 || d.key !== key) return "no";
  const since = function (name, headers, columns, after) {
    const sheet = tab(name, headers), n = sheet.getLastRow() - 1; if (n < 1) return [];
    const heads = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0], at = columns.map(function (c) { return heads.indexOf(c); });
    return sheet.getRange(2, 1, n, heads.length).getValues().filter(function (r) { return r[0] instanceof Date && r[0].getTime() > (Number(after) || 0); }).slice(0, 300) // oldest first; the rest come next time
      .map(function (r) { return [r[0].getTime()].concat(at.map(function (i) { return String(r[i]); })); });
  };
  return JSON.stringify({ v: 1, feedback: since("Feedback", HEADERS, ["Type", "Prompt", "Answer", "Current category", "Suggested category"], d.feedback), ideas: since("Ideas", IDEA_HEADERS, ["Prompt"], d.ideas) });
}

// one finished run: add each answer to that day's tally
function addRun(d, lock) {
  const now = new Date(), id = String(d.id || "").slice(0, 60);
  // runs can arrive late from a phone that was offline, but not from the future or long ago
  const fits = /^\d{4}-\d\d-\d\d$/.test(d.date) && d.date <= localDate(now) && d.date >= localDate(new Date(now.getTime() - 7 * 864e5));
  const plain = function (v, max) { return typeof v === "string" && v.length > 0 && v.length <= max && !/^[=+\-@'\t\r]/.test(v); };
  if (!fits || !plain(id, 60) || !Array.isArray(d.answers) || d.answers.length !== 7 || !(d.score >= 0 && d.score <= 700)) return "ok";
  if (!d.answers.every(function (a) { return a && plain(a.prompt, 200) && plain(a.answer, 100); })) return "ok";
  lock.waitLock(20000);
  const runs = tab("Runs", RUN_HEADERS), last = runs.getLastRow(), recent = Math.min(500, last - 1);
  if (recent > 0 && runs.getRange(last - recent + 1, 4, recent, 1).getValues().some(function (r) { return String(r[0]) === id; })) return "ok";
  writeText(runs, last + 1, [[now, d.date, Math.round(d.score), id, playerName(d.name)]], 2);

  const sheet = tab("Answers", ANSWER_HEADERS), rows = readAnswers(sheet), fresh = [], at = {};
  rows.forEach(function (r, i) { if (r[0] === d.date) at[r[1] + "\n" + r[2]] = i; });
  d.answers.forEach(function (a) {
    const k = a.prompt + "\n" + a.answer;
    if (Object.prototype.hasOwnProperty.call(at, k)) sheet.getRange(at[k] + 2, 4).setValue(rows[at[k]][3] + 1);
    else fresh.push([d.date, a.prompt, a.answer, 1]);
  });
  if (fresh.length) writeText(sheet, rows.length + 2, fresh, 1);
  SpreadsheetApp.flush();
  CacheService.getScriptCache().removeAll(["today " + d.date, "scores " + d.date, "top " + d.date]);
  return "ok";
}

// The game asks for ?date=2026-12-16&prompts=["Name a Brown library",...] and gets that day's tally and scores so far, plus
// the total from every day before it for those prompts. All prompts together would soon be too big to cache or to send.
// "top" is the leaderboard: [name, score] pairs, best first, and whoever got there first wins a tie.
// "ideas" tells the game this script can save suggested prompts.
// "past" doesn't change during a day, so everyone who plays that day is scored the same way.
function doGet(e) {
  const ask = (e && e.parameter) || {}, date = String(ask.date || "");
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return reply(JSON.stringify({ v: 1, past: {}, today: {} }));
  let prompts = null; try { prompts = JSON.parse(ask.prompts); } catch (err) {} // a page opened before the game asked by prompt gets them all
  if (!Array.isArray(prompts)) prompts = null;
  const cache = CacheService.getScriptCache(), pastKey = "past " + date + " " + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(prompts), Utilities.Charset.UTF_8));
  let today = cache.get("today " + date), past = cache.get(pastKey);
  if (!today || !past) {
    const now = {}, before = {};
    readAnswers(tab("Answers", ANSWER_HEADERS)).forEach(function (r) {
      const into = r[0] === date ? now : r[0] < date ? before : null;
      if (!into || into === before && prompts && prompts.indexOf(r[1]) < 0) return;
      const p = into[r[1]] || (into[r[1]] = {}); p[r[2]] = (p[r[2]] || 0) + r[3];
    });
    today = JSON.stringify(now); past = JSON.stringify(before);
    try { cache.put("today " + date, today, 30); cache.put(pastKey, past, 600); } catch (err) {} // too big to cache is fine
  }
  let scores = cache.get("scores " + date), top = cache.get("top " + date);
  if (!scores || !top) {
    const tally = {}, list = [], runs = tab("Runs", RUN_HEADERS), n = runs.getLastRow() - 1; // score: how many players got it
    if (n > 0) runs.getRange(2, 2, n, 4).getValues().forEach(function (r) {
      if ((r[0] instanceof Date ? localDate(r[0]) : String(r[0])) !== date) return;
      const score = Number(r[1]), name = playerName(r[3]); tally[score] = (tally[score] || 0) + 1; if (name) list.push([name, score]); // unnamed runs count, but are not listed
    });
    list.sort(function (a, b) { return b[1] - a[1]; });
    scores = JSON.stringify(tally); top = JSON.stringify(list.slice(0, TOP));
    cache.put("scores " + date, scores, 30); cache.put("top " + date, top, 30);
  }
  return reply('{"v":1,"past":' + past + ',"today":' + today + ',"scores":' + scores + ',"top":' + top + ',"ideas":1}');
}

// what a player typed as their leaderboard name, made safe to show and to keep in a sheet; "" means no name
function playerName(value) {
  const text = (typeof value === "string" || typeof value === "number" ? String(value) : "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "").replace(/\s+/g, " ").replace(/^[\s=+\-@']+/, "");
  const letters = text.toLowerCase().replace(/[013457@$!]/g, function (c) { return { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" }[c]; }).replace(/[^a-z]/g, "");
  return BLOCKED.some(function (w) { return letters.indexOf(w) >= 0; }) ? "" : Array.from(text).slice(0, 16).join("").trim();
}

function tab(name, headers) {
  const book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(name) || book.insertSheet(name);
  if (sheet.getLastRow() === 0) { sheet.appendRow(headers); sheet.setFrozenRows(1); }
  else if (String(sheet.getRange(1, headers.length).getValue()) === "") sheet.getRange(1, headers.length).setValue(headers[headers.length - 1]); // a column added since the tab was made
  return sheet;
}

function readAnswers(sheet) {
  const n = sheet.getLastRow() - 1;
  return n < 1 ? [] : sheet.getRange(2, 1, n, 4).getValues().map(function (r) { return [r[0] instanceof Date ? localDate(r[0]) : String(r[0]), String(r[1]), String(r[2]), Number(r[3]) || 0]; });
}

// dates and answers like "10:04" must stay as text, or the sheet turns them into times
function writeText(sheet, row, values, firstTextColumn) {
  sheet.getRange(row, firstTextColumn, values.length, values[0].length - firstTextColumn + 1).setNumberFormat("@");
  const numberColumn = firstTextColumn === 1 ? 4 : 3;
  sheet.getRange(row, numberColumn, values.length, 1).setNumberFormat("0");
  sheet.getRange(row, 1, values.length, values[0].length).setValues(values);
}

function localDate(d) { return Utilities.formatDate(d, "America/New_York", "yyyy-MM-dd"); }

// optional and typed by the player, so it isn't proof of who they are
function email(value) {
  const text = String(value || "").trim().slice(0, 80);
  return /^[^@\s]+@([a-z0-9-]+\.)*brown\.edu$/i.test(text) ? cell(text, 80) : "";
}

// plain text only, so nothing sent in can run as a spreadsheet formula
function cell(value, max) {
  const text = String(value).slice(0, max);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function reply(text) {
  return ContentService.createTextOutput(text);
}
