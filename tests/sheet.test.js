// Runs feedback-sheet.gs in a pretend Google Sheet.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";

import { PretendGoogle, startOfDay } from "./pretend-google.js";

const script = readFileSync(new URL("../feedback-sheet.gs", import.meta.url), "utf8");
const TODAY = "2027-02-10";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** A date some days after another one, or before it. */
const addDays = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

const started = [];

/** A new, empty Sheet with the script in it. */
function startGoogle(date = TODAY, hour = 12) {
  const google = new PretendGoogle(script, startOfDay(date) + hour * HOUR);
  started.push(google);
  return google;
}

afterEach(() => {
  for (const google of started.splice(0)) assert.deepEqual(google.complaints, []);
});

const PROMPTS = Array.from({ length: 84 }, (_, i) => `Name a made-up thing, number ${i}`);

/** The seven prompts of a day. They come back after twelve days. */
function promptsOf(date) {
  const first = ((Date.parse(date) / DAY) % 12) * 7;
  return PROMPTS.slice(first, first + 7);
}

let count = 0;

/** A finished run, the way the game sends it. Everyone gives the same answer to all seven prompts. */
function makeRun({ date = TODAY, answer = "Red", ...more } = {}) {
  const answers = promptsOf(date).map((prompt) => ({ prompt, answer }));
  return { type: "Run", id: `run-${++count}`, date, score: 350, name: "", answers, ...more };
}

const ask = (google, date = TODAY, prompts = PROMPTS) =>
  google.get({ date, prompts: JSON.stringify(prompts) });

/** Counts in the plainest way, to compare the script's numbers with. */
function countPlainly(runs, date = TODAY, prompts = PROMPTS) {
  const countAnswers = (some) => {
    const counts = {};
    for (const { prompt, answer } of some.flatMap(({ answers }) => answers)) {
      counts[prompt] ??= {};
      counts[prompt][answer] = (counts[prompt][answer] ?? 0) + 1;
    }
    return counts;
  };
  const sameDay = runs.filter((run) => run.date === date);
  const scores = {};
  for (const { score } of sameDay) scores[score] = (scores[score] ?? 0) + 1;
  const top = sameDay.filter(({ name }) => name).map(({ name, score }) => [name, score]);
  // a prompt can't have been played in the nine days before, so those don't count
  const past = Object.entries(countAnswers(runs.filter((run) => run.date < addDays(date, -9))));
  return {
    v: 1,
    past: Object.fromEntries(past.filter(([prompt]) => prompts.includes(prompt))),
    today: countAnswers(sameDay),
    scores,
    top: top.sort((a, b) => b[1] - a[1]).slice(0, 50),
    ideas: 1,
  };
}

/** The day that the totals go up to, from their heading. */
const totalsGoUpTo = (google) => google.rowsOf("Answer totals")[0][2].slice(-10);

/** The last thirty days before today, as a number of days ago. */
const LAST_MONTH = Array.from({ length: 30 }, (_, i) => 30 - i);

/** Lets three people play on some earlier days, and gives their runs. Then it's midnight, and today begins. */
function playBefore(google, daysAgo) {
  const runs = [];
  const answerAt = { 1: "Red", 9: "Blue", 20: "Red" }; // by the hour
  for (const days of daysAgo) {
    const date = addDays(TODAY, -days);
    for (const [hour, answer] of Object.entries(answerAt)) {
      const run = makeRun({ date, answer, score: 10 * (count % 71), name: `P${count}` });
      google.now = startOfDay(date) + hour * HOUR;
      assert.equal(google.post(run), "ok");
      runs.push(run);
    }
  }
  google.now = startOfDay(TODAY);
  return runs;
}

// ---- runs ----

test("a run is counted, and its name is on the leaderboard", () => {
  const google = startGoogle();
  const runs = [
    makeRun({ name: "Ann", score: 200 }),
    makeRun({ score: 300 }), // without a name it isn't listed
    makeRun({ name: "Bob", score: 300, answer: "Blue" }),
    makeRun({ name: "Cy", score: 200 }), // whoever came first is higher in a tie
  ];
  assert.deepEqual(ask(google).top, []); // Google keeps this reply for a while, but a new run shows at once
  for (const run of runs) assert.equal(google.post(run), "ok");
  const prompt = promptsOf(TODAY)[0];
  const reply = ask(google);
  assert.deepEqual(reply.today[prompt], { Red: 3, Blue: 1 });
  assert.deepEqual(reply.scores, { 200: 2, 300: 2 });
  assert.deepEqual(reply.top, [
    ["Bob", 300],
    ["Ann", 200],
    ["Cy", 200],
  ]);
  assert.deepEqual(reply, countPlainly(runs));
  assert.equal(google.rowsOf("Answers").length, 1 + 14); // whoever gives the same answer shares a row
});

test("the leaderboard has the fifty best runs", () => {
  const google = startGoogle();
  const runs = Array.from({ length: 60 }, (_, i) => makeRun({ name: "Ann", score: 10 * i }));
  for (const run of runs) google.post(run);
  const { top } = ask(google);
  assert.deepEqual([top.length, top[0]], [50, ["Ann", 590]]);
});

test("a run that's sent again counts once, even after days and thousands of other runs", () => {
  const google = startGoogle(TODAY, 1);
  const run = makeRun({ name: "Ann" });
  google.post(run);
  google.post(run);
  const [, first] = google.rowsOf("Runs");
  const other = [new google.Date(google.now), TODAY, 350, "another-run", ""];
  google.fill("Runs", [first, ...Array(5000).fill(other)]);
  google.now += 5 * DAY;
  assert.equal(google.post(run), "ok");
  const { today, scores } = ask(google);
  assert.deepEqual(today, countPlainly([run]).today);
  assert.deepEqual(scores, { 350: 5001 });
});

test("a run can come up to a week late, and counts for the day it was played", () => {
  const google = startGoogle();
  const weekAgo = addDays(TODAY, -7);
  const late = makeRun({ date: weekAgo, name: "Ann" });
  const tooLate = makeRun({ date: addDays(TODAY, -8) });
  const fromTheFuture = makeRun({ date: addDays(TODAY, 1) });
  for (const run of [late, tooLate, fromTheFuture]) assert.equal(google.post(run), "ok");
  assert.deepEqual(ask(google, weekAgo), countPlainly([late], weekAgo));
  assert.equal(google.rowsOf("Runs").length, 2); // the headings and one run

  // after thousands of other rows, that day's are too far up to look for. So the next late run adds its own
  const [, ...rows] = google.rowsOf("Answers");
  google.fill("Answers", [...rows, ...Array(2000).fill([TODAY, PROMPTS[0], "Red", 1])]);
  const later = makeRun({ date: weekAgo, name: "Bob" });
  google.post(later);
  assert.equal(google.rowsOf("Answers").length, 1 + 7 + 2000 + 7);
  assert.deepEqual(ask(google, weekAgo), countPlainly([late, later], weekAgo));
});

test("every number is right through weeks of runs, late runs, repeats and a forgetful cache", () => {
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (list) => list[Math.floor(chance() * list.length)];
  const google = startGoogle(TODAY, 0);
  const runs = [];

  while (google.today < addDays(TODAY, 40)) {
    google.now += chance() * 5 * HOUR;
    const daysLate = chance() < 0.2 ? Math.floor(chance() * 8) : 0;
    const run = makeRun({
      date: addDays(google.today, -daysLate),
      answer: pick(["Red", "Blue", "9:15", "1912", "3/4", "TRUE"]),
      name: pick(["", "Ann", "Bob", "12345"]),
      score: pick([0, 100, 200]),
    });
    google.post(run);
    runs.push(run);
    if (chance() < 0.2) google.post(pick(runs.slice(-60)));
    if (chance() < 0.1) google.cache.clear();
    const date = addDays(google.today, -Math.floor(chance() * 9));
    const prompts = promptsOf(date);
    assert.deepEqual(ask(google, date, prompts), countPlainly(runs, date, prompts));
  }
  assert.ok(totalsGoUpTo(google) > addDays(TODAY, 10));
  assert.deepEqual(ask(google, google.today), countPlainly(runs, google.today));
});

// ---- as fast after ten years ----

/** A Sheet that 100 people a day have played in for some days. Half of them typed a name. */
function startAfter(days) {
  const yesterday = addDays(TODAY, -1);
  const google = startGoogle(yesterday, 8);
  google.post(makeRun({ date: yesterday })); // makes the tabs
  const runs = [];
  const answers = [];
  for (let i = days; i > 0; i--) {
    const date = addDays(TODAY, -i);
    const when = new google.Date(startOfDay(date) + 12 * HOUR);
    for (let n = 0; n < 100; n++) runs.push([when, date, 350, "an-old-run", n % 2 ? "Ann" : ""]);
    for (const prompt of promptsOf(date)) {
      for (let n = 0; n < 12; n++) answers.push([date, prompt, `Answer ${n}`, 1 + (n % 2)]);
    }
  }
  google.fill("Runs", runs);
  google.fill("Answers", answers);
  // the owner put a chart in one tab and a note in the other, so they keep an empty column
  Object.assign(google.tabs.get("Runs"), { width: 6, charts: ["a chart"] });
  Object.assign(google.tabs.get("Answers"), { width: 5, notes: [["", "", "", "", "a note"]] });
  google.now += DAY;
  google.post(makeRun()); // brings the totals up to date
  return google;
}

test("saving and reading cost as much after ten years as after two", () => {
  const [after2Years, after10Years] = [730, 3650].map((days) => {
    const google = startAfter(days);
    const save = google.measure(() => assert.equal(google.post(makeRun()), "ok"));
    google.cache.clear();
    const read = google.measure(() => ask(google));
    google.post(makeRun({ date: addDays(TODAY, -7) })); // a late one doesn't mean that the tab was sorted
    google.now += DAY;
    const firstOfTheDay = google.measure(() => google.post(makeRun({ date: google.today })));
    assert.ok(save.cellsRead < firstOfTheDay.cellsRead / 5); // the others don't do the morning's work
    return { save, read, firstOfTheDay };
  });
  assert.deepEqual(after10Years, after2Years);
});

test("asking again costs next to nothing, with or without prompts", () => {
  const google = startAfter(30);
  ask(google);
  assert.equal(google.measure(() => ask(google)).cellsRead, 0);
  const again = google.measure(() => assert.deepEqual(ask(google, TODAY, []).past, {}));
  assert.deepEqual(again, { calls: 1, cellsRead: 0, cellsWritten: 0 }); // a look in the cache
});

test("numbers that are too big for Google's cache still arrive", () => {
  const google = startGoogle();
  google.post(makeRun());
  const [prompt] = PROMPTS;
  const rows = Array.from({ length: 2000 }, (_, i) => [
    TODAY,
    prompt,
    `${i}`.padStart(100, "a"),
    1,
  ]);
  google.fill("Answers", rows);
  assert.equal(Object.keys(ask(google).today[prompt]).length, 2000);
});

// ---- the totals ----

test("the totals come back by themselves if someone deletes or changes the tab", () => {
  const name = "Answer totals";
  const damages = [
    (google) => google.tabs.delete(name),
    (google) => google.fill(name, []),
    (google) => {
      google.tabs.get(name).rows[0] = ["My", "own", "table"];
      google.fill(name, Array(900).fill([promptsOf(TODAY)[0], "Red", 5]));
    },
  ];
  const start = startGoogle();
  const runs = playBefore(start, LAST_MONTH);
  const run = makeRun();
  for (const damage of damages) {
    const google = start.copy();
    damage(google);
    assert.deepEqual(ask(google), countPlainly(runs)); // right at once, it only takes longer
    google.now += 8 * HOUR;
    google.post(run);
    assert.equal(totalsGoUpTo(google), addDays(TODAY, -23));
    google.cache.clear();
    assert.deepEqual(ask(google), countPlainly([...runs, run]));
  }
  // the script can't write in a tab without its third column, but the numbers are right all the same
  for (const row of start.tabs.get(name).rows) row.splice(2);
  start.tabs.get(name).width = 2;
  assert.deepEqual(ask(start), countPlainly(runs));
});

test("the totals wait until the rows they're made from are in order", () => {
  const google = startGoogle();
  const runs = playBefore(google, LAST_MONTH);
  sortTab(google, "Answers", 2, 1);
  for (const [day, canSort] of [false, false, false, true].entries()) {
    google.canSort = canSort;
    google.now = startOfDay(addDays(TODAY, day)) + 8 * HOUR;
    runs.push(makeRun({ date: google.today }));
    google.post(runs.at(-1));
  }
  assert.deepEqual(ask(google, google.today), countPlainly(runs, google.today));
});

test("no day counts twice if days stay open for longer later on", () => {
  const start = startGoogle();
  const runs = playBefore(start, LAST_MONTH);
  start.code = script.replace("DAYS_OPEN = 14", "DAYS_OPEN = 21");
  const google = start.copy();
  for (let day = 0; day < 9; day++) {
    google.now = startOfDay(addDays(TODAY, day)) + 8 * HOUR;
    runs.push(makeRun({ date: google.today }));
    google.post(runs.at(-1));
    assert.deepEqual(ask(google, google.today), countPlainly(runs, google.today));
  }
  assert.equal(totalsGoUpTo(google), addDays(google.today, -30)); // they waited, and then went on
});

// ---- when things go wrong ----

test("no run is lost or counted twice, wherever the script is stopped", () => {
  const start = startGoogle();
  const earlier = playBefore(start, [30, 24, 12, 1]); // the totals have the first, and get the second next
  // the first run of the morning does the most work, and a late one counts for a day that's further up
  const tries = [{ hour: 8 }, { hour: 20 }, { hour: 20, date: addDays(TODAY, -3) }];
  for (const { hour, date = TODAY } of tries) {
    for (const keepsLastWrites of [true, false]) {
      let reply = null;
      for (let stopAt = 1; reply === null; stopAt++) {
        const google = start.copy();
        google.now += hour * HOUR;
        const runs = [...earlier, makeRun({ date, name: "Ann", answer: "Green" })];
        Object.assign(google, { stopAt, keepsLastWrites });
        reply = google.post(runs.at(-1));
        google.stopAt = Infinity;
        assert.equal(google.post(runs.at(-1)), "ok"); // without a reply, the game sends it again

        const where = `stopped at call ${stopAt}`;
        google.now += HOUR;
        assert.deepEqual(ask(google, date), countPlainly(runs, date), where);
        // and so are the totals that are made from it later
        google.now += 30 * DAY;
        runs.push(makeRun({ date: google.today }));
        google.post(runs.at(-1));
        assert.deepEqual(ask(google, google.today), countPlainly(runs, google.today), where);
      }
    }
  }
});

test("a run is saved even if there's no room for the totals, and then the Sheet makes room", () => {
  const [firstOfMonth, nextDay] = ["2027-03-01", "2027-03-02"];
  const google = startGoogle(firstOfMonth, 1);
  const runs = [firstOfMonth, firstOfMonth, nextDay].map((date) => makeRun({ date }));
  google.post(runs[0]);
  google.mostCells = google.cellCount;
  google.now += 8 * HOUR;
  assert.equal(google.post(runs[1]), "ok");
  assert.equal(google.lastError.message, "The Sheet is full");
  google.now += DAY;
  assert.equal(google.post(runs[2]), "ok");
  assert.equal(google.tabs.has("Answer totals"), true);
  assert.deepEqual(ask(google, google.today), countPlainly(runs, google.today));
});

test("a run waits if someone has turned a tab into a table, and isn't saved halfway", () => {
  for (const name of ["Runs", "Answers"]) {
    const google = startGoogle();
    const runs = ["Red", "Blue"].map((answer) => makeRun({ answer }));
    google.post(runs[0]);
    const tab = google.tabs.get(name);
    tab.isTable = true;
    assert.equal(google.post(runs[1]), "error");
    assert.deepEqual(ask(google), countPlainly([runs[0]]));

    tab.isTable = false;
    assert.equal(google.post(runs[1]), "ok");
    assert.deepEqual(ask(google), countPlainly(runs));
  }
});

test("two requests at the same moment don't upset each other", () => {
  const start = startGoogle();
  const runs = playBefore(start, [24, 15, 12, 1]);
  start.now += 8 * HOUR;
  const run = makeRun({ name: "Ann", answer: "A new answer" });
  const [before, after] = [countPlainly(runs), countPlainly([...runs, run])];

  const save = (google) => google.post(run);
  const read = (google) => {
    const { past, today, top } = ask(google);
    assert.deepEqual(past, before.past);
    // each of these has all of the new run, or nothing of it yet
    assert.deepEqual(today, Object.keys(today).length ? after.today : before.today);
    assert.deepEqual(top, top.length ? after.top : before.top);
  };
  /** Does one thing, and the other in the middle of it, at each place where that's possible. */
  const doBoth = (first, second) => {
    for (let at = 1; ; at++) {
      const google = start.copy();
      let isBoth = false;
      google.onCall = (call) => {
        if (call !== at) return;
        google.onCall = () => {};
        isBoth = true;
        second(google);
      };
      first(google);
      if (!isBoth) return; // the first one doesn't have that many calls
      google.now += HOUR;
      assert.deepEqual(ask(google), after);
    }
  };
  doBoth(save, read);
  doBoth(read, save);
  doBoth(save, save);
});

// ---- what the owner does in the Sheet ----

test("a cleared name leaves the leaderboard, and a deleted row isn't counted", () => {
  const google = startGoogle();
  const [ann, bob, cy] = ["Ann", "Bob", "Cy"].map((name) => makeRun({ name }));
  for (const run of [ann, bob, cy]) google.post(run);
  const { rows } = google.tabs.get("Runs");
  rows[1][4] = "";
  rows.splice(2, 1);
  const { top, scores } = ask(google);
  assert.deepEqual(top, [["Cy", 350]]);
  assert.deepEqual(scores, { 350: 2 });
});

test("a run still counts if the cells with its day became real dates", () => {
  const google = startGoogle();
  const run = makeRun({ name: "Ann" });
  google.post(run);
  const date = new google.Date(startOfDay(TODAY));
  google.tabs.get("Runs").rows[1][1] = date;
  for (let row = 1; row <= 7; row++) google.tabs.get("Answers").rows[row][0] = date;
  assert.deepEqual(ask(google), countPlainly([run]));
});

/** Sorts a tab by one of its columns, up (1) or down (-1). Or only a part of it, from one row to another. */
function sortTab(google, tab, column, direction, from = 0, to = Infinity) {
  const rows = google.rowsOf(tab).slice(1);
  const part = rows.slice(from, to);
  const isEmpty = (row) => row[column] === undefined || row[column] === "";
  const filled = part.filter((row) => !isEmpty(row));
  filled.sort(({ [column]: a }, { [column]: b }) => direction * (a < b ? -1 : a > b ? 1 : 0));
  const sorted = [...filled, ...part.filter(isEmpty)]; // Google puts empty cells last, up or down
  google.fill(tab, [...rows.slice(0, from), ...sorted, ...rows.slice(to)]);
}

test("rows that someone sorted are back in order the next morning", () => {
  const start = startGoogle();
  const runs = [...playBefore(start, LAST_MONTH), makeRun()];
  const noteAbout = (row) => `a note about ${row.slice(0, 4)}`;
  for (const [tab, width] of Object.entries({ Runs: 5, Answers: 4 })) {
    start.tabs.get(tab).width = 7;
    for (const row of start.rowsOf(tab).slice(1)) row[6] = noteAbout(row);
    for (let column = 0; column < width; column++) {
      for (const direction of [1, -1]) {
        const google = start.copy();
        sortTab(google, tab, column, direction);
        google.now += 8 * HOUR;
        google.post(runs.at(-1));
        assert.deepEqual(ask(google), countPlainly(runs), `${tab}, column ${column + 1}`);
        // what the owner wrote next to a row is still next to it
        const withNote = google.rowsOf(tab).filter((row) => row[6]);
        for (const row of withNote) assert.equal(row[6], noteAbout(row));
      }
    }
  }
});

test("a long tab is back in order too, even if its last rows look right", () => {
  const start = startAfter(300);
  const [yesterday, nextDay] = [addDays(TODAY, -1), addDays(TODAY, 1)];
  const run = makeRun({ date: nextDay });
  const replyAfter = (change) => {
    const google = start.copy();
    change(google);
    google.now = startOfDay(nextDay) + 8 * HOUR;
    google.post(run);
    return ask(google, yesterday);
  };
  const usual = replyAfter(() => {});
  // rows with the same name or number of players keep their order, so only the ones further up give it away
  assert.deepEqual(
    replyAfter((google) => sortTab(google, "Runs", 4, -1)),
    usual,
  );
  assert.deepEqual(
    replyAfter((google) => sortTab(google, "Answers", 3, -1)),
    usual,
  );
  // the same with only a part of it, from a month ago to eleven days ago. There are 84 rows for each day
  assert.deepEqual(
    replyAfter((google) => sortTab(google, "Answers", 3, -1, -30 * 84, -11 * 84)),
    usual,
  );
  // and sorted by notes of the owner's own, which only three rows have
  assert.deepEqual(
    replyAfter((google) => {
      const rows = google.rowsOf("Answers").filter(([date]) => date === yesterday);
      for (const row of rows.slice(0, 3)) row[4] = "a note";
      sortTab(google, "Answers", 4, 1);
    }),
    usual,
  );
});

test("a tab that nobody sorted isn't taken for a sorted one", () => {
  // In a long tab, the script looks at the newest 12,000 rows, and at parts of 1,000 rows further up. With 157 days
  // the last part has to be shorter. If it went too far, some rows would come up twice and seem out of order.
  assert.equal(startAfter(157).lastError, null);
});

test("what the owner writes below the rows changes nothing", () => {
  const start = startGoogle();
  const runs = playBefore(start, LAST_MONTH);
  const yesterday = addDays(TODAY, -1);
  // Google makes a real date of "1/16"
  const [longAgo, dayBefore] = [-35, -1].map((n) => new start.Date(startOfDay(addDays(TODAY, n))));
  const notes = [["Total 2026", "", "", 355], ["junk from Jan 16"], [355], [longAgo]];
  for (const note of [...notes, [dayBefore, "junk"], ["junk from", dayBefore]]) {
    for (const tab of ["Runs", "Answers"]) {
      const google = start.copy();
      google.tabs.get(tab).rows[google.rowsOf(tab).length] = [...note];
      assert.deepEqual(ask(google, yesterday), countPlainly(runs, yesterday), `${tab}: ${note}`);
      google.now += 8 * HOUR;
      google.post(makeRun());
      assert.equal(google.lastError, null);
      assert.equal(totalsGoUpTo(google), addDays(TODAY, -23));
      google.cache.clear();
      assert.deepEqual(ask(google, yesterday), countPlainly(runs, yesterday), `${tab}: ${note}`);
    }
  }
});

test("feedback and ideas wait while the headings are gone", () => {
  const google = startGoogle();
  const idea = { type: "Prompt idea", id: "1", prompt: "Name a made-up thing" };
  google.post(idea);
  const { rows } = google.tabs.get("Ideas");
  const headings = rows.shift();
  assert.equal(google.post({ ...idea, id: "2" }), "error"); // so the game keeps it
  rows.unshift(headings);
  assert.equal(google.post({ ...idea, id: "2" }), "ok");
  assert.equal(google.rowsOf("Ideas").length, 3);
});

test("empty columns go away once a month, but not if the owner has something there", () => {
  const google = startGoogle("2027-02-28", 1);
  google.post(makeRun({ date: google.today }));
  google.post({ type: "Prompt idea", id: "1", prompt: "Name a made-up thing" });
  google.tabs.get("Runs").rows[1][7] = "a note of my own";
  google.tabs.get("Answers").notes[3] = ["", "", "", "", "", "a note on a cell"];
  google.tabs.get("Ideas").charts.push("a chart");
  const widths = ["2027-02-28", "2027-03-01"].map((date) => {
    google.now = startOfDay(date) + 8 * HOUR;
    google.post(makeRun({ date }));
    return Object.fromEntries([...google.tabs].map(([name, { width }]) => [name, width]));
  });
  assert.deepEqual(widths, [
    { Runs: 26, Answers: 26, Ideas: 26, "Answer totals": 26 },
    { Runs: 8, Answers: 26, Ideas: 26, "Answer totals": 3 },
  ]);
  assert.equal(google.rowsOf("Runs")[1][7], "a note of my own");
});

// ---- filling up ----

test("a tab gets more rows when all of them are used", () => {
  const google = startGoogle();
  const runs = ["Red", "Blue", "Green"].map((answer) => makeRun({ answer }));
  for (const run of runs) {
    for (const [name, tab] of google.tabs) tab.rows = google.rowsOf(name); // no empty ones left
    assert.equal(google.post(run), "ok");
  }
  assert.deepEqual(ask(google), countPlainly(runs));
});

test("a formula for a whole column doesn't fill up the Sheet", () => {
  const google = startGoogle();
  const runs = ["Red", "Blue", "Green"].map((answer) => makeRun({ answer }));
  google.post(runs[0]);
  for (const name of ["Runs", "Answers"]) google.tabs.get(name).hasFormula = true;
  google.post(runs[1]);
  google.post(runs[2]);
  const heights = ["Runs", "Answers"].map((name) => google.tabs.get(name).rows.length);
  assert.deepEqual(heights, [1000 + 2, 1000 + 14]); // only the rows of those two runs are new
  assert.deepEqual(ask(google), countPlainly(runs));
});

test("when a day has had too much, the rest isn't saved, and the game hears that", () => {
  const google = startGoogle(TODAY, 23);
  const idea = { type: "Prompt idea", prompt: "Name a made-up thing" };
  google.post(makeRun());
  google.post({ ...idea, id: "first" });
  const when = new google.Date(google.now);
  google.fill("Runs", Array(3000).fill([when, TODAY, 350, "a-run", ""]));
  google.fill("Ideas", Array(1000).fill([when, "Name a made-up thing", "an-idea"]));

  for (const item of [makeRun(), { ...idea, id: "second" }]) {
    assert.equal(google.post(item), "full");
    const nextDay = google.copy();
    nextDay.now += 2 * HOUR;
    assert.equal(nextDay.post(item), "ok");
  }
});

// ---- junk, and odd answers ----

test("junk can't change what today's answers are worth", () => {
  const google = startGoogle();
  playBefore(google, LAST_MONTH);
  const prompts = promptsOf(TODAY);
  const { past } = ask(google, TODAY, prompts);
  assert.deepEqual(past[prompts[0]], { Red: 4, Blue: 2 }); // from twelve and twenty-four days ago

  const answers = prompts.map((prompt) => ({ prompt, answer: "Junk" }));
  for (let days = 0; days <= 7; days++) {
    google.post(makeRun({ date: addDays(TODAY, -days), answers }));
  }
  google.cache.clear();
  const after = ask(google, TODAY, prompts);
  assert.deepEqual(after.today[prompts[0]], { Junk: 1 });
  assert.deepEqual(after.past, past);
});

test("answers that look like times, dates or numbers stay the way they are", () => {
  const google = startGoogle();
  google.properties.REVIEW_KEY = "a key that is long enough";
  const odd = ["9:15", "3/4", "007", "1912", "50%", "TRUE", "May 5", "2026-12-16"];
  const runs = odd.map((answer) => makeRun({ answer, name: answer }));
  for (const run of runs) google.post(run);
  assert.deepEqual(ask(google), countPlainly(runs));

  odd.push("'90s", "=1+1", "+1", "-1"); // feedback keeps these too
  const wrong = { type: "Missing answer", current: "Not on the list", suggested: "Cub" };
  for (const [i, answer] of odd.entries()) {
    assert.equal(google.post({ ...wrong, id: `feedback-${i}`, prompt: "=2+2", answer }), "ok");
  }
  const { feedback } = JSON.parse(
    google.post({ type: "Review", key: google.properties.REVIEW_KEY }),
  );
  const answers = feedback.map((row) => row[3]);
  assert.deepEqual(answers, odd);
});

test("an answer that could run as a formula isn't counted, but its run is", () => {
  const google = startGoogle();
  google.post(makeRun({ answer: "=1+1" }));
  assert.equal(google.lastError, null); // although there's no answer to add up yet
  const run = makeRun({ name: "=Ann" });
  const [first, ...rest] = run.answers;
  google.post({ ...run, answers: [{ ...first, answer: "=IMPORTXML(1)" }, ...rest] });
  const reply = ask(google);
  assert.deepEqual(reply.scores, { 350: 2 });
  assert.deepEqual(reply.top, [["Ann", 350]]);
  assert.equal(Object.keys(reply.today).length, 6);
});

test("names are cleaned up before they're on the leaderboard", () => {
  const google = startGoogle();
  const long = `${"C".repeat(16)} Hitler`; // what isn't shown isn't checked either, or that could take minutes
  const names = ["An\u200bn", " @Bob  B. ", long, "Zoë", 12345];
  for (const name of names) google.post(makeRun({ name }));
  const shown = ask(google).top.map(([name]) => name);
  assert.deepEqual(shown, ["Ann", "Bob B.", "C".repeat(16), "Zoë", "12345"]);
});

test("a name with a blocked word is left off the leaderboard, but not if it's there by chance", () => {
  const google = startGoogle();
  const blocked = ["Hitler", "H1tler", "Hítler", "hit ler", "I'm h.i.t.l.e.r", "NeoHitlers"];
  const fine = ["Anna Zimmerman", "anna_zimmerman", "Hána Zimmer"];
  for (const name of [...blocked, ...fine]) google.post(makeRun({ name }));
  const shown = ask(google).top.map(([name]) => name);
  assert.deepEqual(shown, fine);
});

test("feedback never keeps an email address, even if a page from before sends one", () => {
  const google = startGoogle();
  const wrong = {
    type: "Wrong category",
    current: "Cub",
    suggested: "Rare",
    email: "ann@brown.edu",
  };
  const post = (id) => google.post({ ...wrong, id, prompt: "Name a made-up thing", answer: "Red" });
  const withoutTimes = () => google.rowsOf("Feedback").map((row) => row.slice(1));
  const row = ["Wrong category", "Name a made-up thing", "Red", "Cub", "Rare"];
  post("1");
  assert.deepEqual(withoutTimes().slice(1), [[...row, "1", ""]]);

  // a tab from before has a column for it, which stays as it was
  const { rows } = google.tabs.get("Feedback");
  rows[0].splice(6, 0, "Brown email");
  rows[1].splice(6, 0, "bob@brown.edu");
  post("1"); // its reply got lost
  post("2");
  assert.deepEqual(withoutTimes().slice(1), [
    [...row, "bob@brown.edu", "1", ""],
    [...row, "", "2", ""],
  ]);
});

test("words that JavaScript uses itself don't upset the numbers", () => {
  const google = startGoogle();
  const words = ["__proto__", "constructor", "toString"];
  for (const word of words) {
    google.post(makeRun({ answer: word }));
    google.post(makeRun({ answers: Array(7).fill({ prompt: word, answer: "Red" }) }));
  }
  google.post(makeRun());
  const { today } = ask(google);
  const { Red, ...others } = today[PROMPTS.find((prompt) => prompt in today)];
  assert.equal(Red, 1);
  assert.deepEqual(Object.values(others), [1, 1, 1]);
  assert.deepEqual(Object.keys(today).sort(), [...promptsOf(TODAY), ...words].sort());
});

test("what the game wouldn't send isn't kept", () => {
  const google = startGoogle();
  const junk = [
    { type: "Something else" },
    makeRun({ id: "" }),
    makeRun({ id: "=1+1" }),
    makeRun({ score: 701 }),
    makeRun({ date: [TODAY] }),
    makeRun({ date: "2027-02-30" }),
    makeRun({ answers: [] }),
    makeRun({ answer: "a".repeat(101) }),
    { type: "Prompt idea", id: "1", prompt: "a".repeat(151) },
    { type: "Missing answer", id: "1", prompt: "a", answer: "b", current: "=1", suggested: "Cub" },
  ];
  for (const item of junk) assert.equal(google.post(item), "ok");
  assert.equal(google.post(null), "error");
  assert.equal(google.tabs.size, 0);
});

// ---- the game and the review ----

test("the past is about the prompts that were asked for, or all of them for an older game", () => {
  const google = startGoogle();
  const runs = playBefore(google, LAST_MONTH);
  const prompts = promptsOf(TODAY);
  assert.deepEqual(ask(google, TODAY, prompts), countPlainly(runs, TODAY, prompts));
  assert.deepEqual(google.get({ date: TODAY }), countPlainly(runs));
});

test("a day up to two weeks ago gets its numbers, and anything else an empty reply", () => {
  const google = startGoogle();
  const runs = playBefore(google, LAST_MONTH);
  google.now += 8 * HOUR;
  google.post(makeRun()); // brings the totals up to date
  const twoWeeksAgo = addDays(TODAY, -14);
  assert.deepEqual(ask(google, twoWeeksAgo), countPlainly(runs, twoWeeksAgo));
  for (const date of [addDays(TODAY, -15), "2027-02-30", "x", undefined]) {
    assert.deepEqual(google.get({ date, prompts: "[]" }), { v: 1, past: {}, today: {} });
  }
});

test("the review gets what came in since it last looked, and only with the key", () => {
  const google = startGoogle();
  const name = "Ann"; // which the review doesn't get
  const wrong = { type: "Wrong category", current: "Cub", suggested: "Rare", name };
  google.post({ ...wrong, id: "1", prompt: "Name a made-up thing", answer: "Red" });
  const between = google.now;
  google.now += 1000;
  const idea = { type: "Prompt idea", id: "2", prompt: " Name  another thing " };
  google.post(idea);
  google.post(idea); // its reply got lost
  const look = (since, key) => google.post({ type: "Review", key, feedback: since, ideas: since });
  assert.equal(look(0, null), "no"); // there's no key yet
  google.properties.REVIEW_KEY = "too short";
  assert.equal(look(0, "too short"), "no");
  const key = "a key that is long enough";
  google.properties.REVIEW_KEY = key;
  assert.equal(look(0, "another key, just as long"), "no");
  const first = [between, "Wrong category", "Name a made-up thing", "Red", "Cub", "Rare"];
  const second = [google.now, "Name another thing"];
  assert.deepEqual(JSON.parse(look(0, key)), { v: 1, feedback: [first], ideas: [second] });
  assert.deepEqual(JSON.parse(look(between, key)), { v: 1, feedback: [], ideas: [second] });
  const [, [when, ...rest]] = google.rowsOf("Feedback"); // the owner sees who sent it
  assert.deepEqual([when.getTime(), ...rest], [...first, "1", name]);
});

test("an Ideas tab from before keeps its extra column", () => {
  const google = startGoogle();
  google.post({ type: "Prompt idea", id: "1", prompt: "Name a made-up thing" });
  const { rows } = google.tabs.get("Ideas");
  rows[0] = ["When", "Prompt", "Credit", "Id"];
  rows[1] = [rows[1][0], "Name a made-up thing", "Ann", "1"];
  google.post({ type: "Prompt idea", id: "1", prompt: "Name a made-up thing" });
  google.post({ type: "Prompt idea", id: "2", prompt: "Name another thing" });
  const ideas = google.rowsOf("Ideas").slice(1);
  const withoutTimes = ideas.map((row) => row.slice(1));
  assert.deepEqual(withoutTimes, [
    ["Name a made-up thing", "Ann", "1"],
    ["Name another thing", "", "2"],
  ]);
});
