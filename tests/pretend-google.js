// A pretend Google Sheet, with the parts of Apps Script that feedback-sheet.gs uses. So tests can run that file
// just as it is. It copies what can go wrong in the real one:
//   - Text that looks like a number, a date or a formula turns into one, as if someone had typed it. It only
//     stays text in a cell that's set to plain text, or with an apostrophe in front.
//   - Cells outside a tab can't be read or written. Only appendRow adds a row by itself. The real one also adds rows
//     when a script writes below the last one, as the live Sheet shows, but Google doesn't promise that anywhere.
//   - A Sheet is full at 10 million cells, and empty ones count. Since September 2026 the real one takes 20 million,
//     but not more than 100 MB, and it isn't known how Google measures those.
//   - A tab that someone turned into a table doesn't let a script say what its cells are for.
//   - Writes wait until the script reads something, calls flush, or ends. Then they all happen at once.
//   - A script can be stopped at any call, and it's not known if the last writes got through.
//   - The cache has limits, and can forget everything at any time.
// Nobody has compared it with the real one cell by cell, so it's a help and not a proof.

import { createHash } from "node:crypto";

import { dateOfDay, dayNumber } from "../src/core/calendar.js";

const TIME_ZONE = "America/New_York";
const LONGEST_TEXT = 50_000;
const MINUTE = 60_000;

const isBlank = (value) => value === undefined || value === "";

export class PretendGoogle {
  /**
   * @param code what's in feedback-sheet.gs
   * @param now the time to start at, in ms
   */
  constructor(code, now) {
    this.code = code;
    this.now = now; // tests move this forward
    this.tabs = new Map();
    this.mostCells = 10_000_000;
    this.canSort = true; // if not, sorting changes nothing
    this.cache = new Map();
    this.properties = {};
    this.complaints = []; // what a script should never do. This should stay empty
    this.lastError = null; // what the script last gave to console.error
    this.stopAt = Infinity; // which call of the next request never comes back
    this.keepsLastWrites = false; // what happens to the writes that were waiting when the script was stopped
    this.onCall = () => {}; // runs at each call, so a test can do something else in the middle of a request
    this.counts = { calls: 0, cellsRead: 0, cellsWritten: 0 };
    this.request = null; // what's running now
    this.lockedBy = null; // the request that holds the lock

    const google = this;
    /** The script's Date, which goes by the pretend time. */
    this.Date = class extends Date {
      constructor(...given) {
        super(...(given.length ? given : [google.now]));
      }
      static now() {
        return google.now;
      }
    };
    const services = { ...this.#services(), Date: this.Date };
    const load = new Function(...Object.keys(services), `${code}\nreturn { doGet, doPost };`);
    this.script = load(...Object.values(services));
  }

  /** Another one with the same rows, so a test can try many things from the same start. */
  copy() {
    const copy = new PretendGoogle(this.code, this.now);
    for (const [name, tab] of this.tabs) copy.tabs.set(name, tab.copy(copy));
    copy.complaints = this.complaints;
    return copy;
  }

  /** Asks for numbers, like the game does. It's null if the script was stopped. */
  get(parameter) {
    const text = this.#run(() => this.script.doGet({ parameter }));
    return text && JSON.parse(text);
  }

  /** Sends something to save, like the game does. It's null if the script was stopped. */
  post(item) {
    return this.#run(() => this.script.doPost({ postData: { contents: JSON.stringify(item) } }));
  }

  /** What one piece of work costs: { calls, cellsRead, cellsWritten }. */
  measure(work) {
    const before = { ...this.counts };
    work();
    return Object.fromEntries(Object.entries(this.counts).map(([of, n]) => [of, n - before[of]]));
  }

  /** The rows of a tab that have something in them, with the headings on top. */
  rowsOf(name) {
    return this.tabs.get(name).rows.filter((row) => !row.every(isBlank));
  }

  /** Puts rows in a tab at once, as if they had been there for years, with a thousand empty ones below. */
  fill(name, rows) {
    const tab = this.tabs.get(name);
    tab.rows = [tab.rows[0], ...rows, ...Array.from({ length: 1000 }, () => [])];
  }

  /** The date in Providence. */
  get today() {
    return dayOf(this.now);
  }

  get cellCount() {
    return [...this.tabs.values()].reduce((sum, { rows, width }) => sum + rows.length * width, 0);
  }

  // ---- requests, calls and writes ----

  #run(work) {
    const outer = this.request;
    const request = { calls: 0, writes: [], isStopped: false };
    this.request = request;
    try {
      const { text } = work();
      return request.isStopped ? null : text; // whatever it says, nobody hears it
    } catch (error) {
      if (!request.isStopped) throw error;
      return null;
    } finally {
      if (!request.isStopped || this.keepsLastWrites) this.#write();
      if (this.lockedBy === request) this.lockedBy = null;
      this.request = outer;
    }
  }

  /** A call that waits for an answer. Google first does the writes that are still waiting. */
  ask() {
    this.call();
    this.#write();
  }

  call() {
    const { request } = this;
    this.counts.calls++;
    request.calls++;
    this.onCall(request.calls);
    if (request.calls === this.stopAt) request.isStopped = true;
    if (request.isStopped) throw new Error("The script was stopped");
  }

  /** A write. It waits, so it isn't counted as a call of its own. */
  write(cells, work) {
    if (this.request.isStopped) throw new Error("The script was stopped");
    this.counts.cellsWritten += cells;
    if (this.lockedBy !== this.request) this.complaints.push("wrote without the lock");
    this.request.writes.push(work);
  }

  #write() {
    for (const work of this.request.writes.splice(0)) work();
  }

  /** Throws if this many more cells don't fit in the Sheet. */
  checkRoom(more) {
    if (this.cellCount + more > this.mostCells) throw new Error("The Sheet is full");
  }

  /** What's in a cell after this was typed there. */
  typed(text) {
    if (text[0] === "'") return text.slice(1);
    if (/^-?[\d,]*\.?\d+%?$/.test(text)) return parseFloat(text.replaceAll(",", ""));
    if (/^(true|false)$/i.test(text)) return text.toLowerCase() === "true";
    if (/^\d\d?:\d\d(:\d\d)?( ?[ap]m)?$/i.test(text)) return new this.Date(`1899-12-30T12:00:00Z`);
    if (/^(\d{4}-\d\d?-\d\d?|\d\d?[/-]\d\d?([/-]\d{2,4})?|[a-z]{3,9} \d\d?)$/i.test(text)) {
      const time = Date.parse(text);
      if (time) return new this.Date(startOfDay(new Date(time).toISOString().slice(0, 10)));
    }
    if (/^[=+-]/.test(text)) {
      this.complaints.push(`ran a formula: ${text}`);
      return "#ERROR!";
    }
    return text;
  }

  // ---- what the script can use ----

  #services() {
    const google = this;
    return {
      SpreadsheetApp: {
        getActiveSpreadsheet: () => ({
          getSheetByName(name) {
            google.call();
            return google.tabs.get(name) ?? null;
          },
          insertSheet(name) {
            google.ask();
            if (google.tabs.has(name)) throw new Error(`There's already a tab named ${name}`);
            const tab = new PretendTab(google, 1000, 26); // the size of every new tab
            google.checkRoom(tab.rows.length * tab.width);
            google.tabs.set(name, tab);
            return tab;
          },
        }),
        flush: () => google.ask(),
      },

      LockService: {
        getScriptLock: () => ({
          waitLock() {
            google.call();
            if (google.lockedBy && google.lockedBy !== google.request)
              throw new Error("Lock timeout");
            google.lockedBy = google.request;
          },
          releaseLock() {
            if (google.lockedBy !== google.request || google.request.isStopped) return;
            // whoever gets the lock next wouldn't see them
            if (google.request.writes.length) google.complaints.push("opened the lock too early");
            google.lockedBy = null;
          },
        }),
      },

      CacheService: {
        getScriptCache: () => ({
          get(key) {
            google.call();
            const entry = google.cache.get(key);
            return entry && entry.until > google.now ? entry.text : null;
          },
          put(key, text, seconds) {
            google.call();
            if (key.length > 250) throw new Error("Argument too large: key");
            if (Buffer.byteLength(text) > 100 * 1024) throw new Error("Argument too large: value");
            if (seconds > 6 * 60 * 60) throw new Error("The cache keeps nothing that long");
            google.cache.set(key, { text, until: google.now + seconds * 1000 });
          },
          remove(key) {
            google.call();
            google.cache.delete(key);
          },
        }),
      },

      PropertiesService: {
        getScriptProperties: () => ({ getProperty: (name) => google.properties[name] ?? null }),
      },

      Utilities: {
        formatDate(time, zone, pattern) {
          if (zone !== TIME_ZONE || pattern !== "yyyy-MM-dd") throw new Error("Not pretended");
          return dayOf(time);
        },
        parseDate(text, zone, pattern) {
          if (zone !== TIME_ZONE || pattern !== "yyyy-MM-dd") throw new Error("Not pretended");
          return new google.Date(startOfDay(text));
        },
        computeDigest: (algorithm, text) => [...createHash(algorithm).update(text).digest()],
        base64Encode: (bytes) => Buffer.from(bytes).toString("base64"),
        DigestAlgorithm: { MD5: "md5" },
        Charset: { UTF_8: "utf8" },
      },

      ContentService: { createTextOutput: (text) => ({ text }) },
      console: { error: (error) => (google.lastError = error) },
    };
  }
}

/** A tab. `rows` has the value of each cell, and a row can be shorter than the tab is wide. */
class PretendTab {
  constructor(google, height, width) {
    this.google = google;
    this.width = width;
    this.rows = Array.from({ length: height }, () => []);
    this.isText = []; // which cells are set to plain text, in rows
    this.notes = []; // notes on cells, in rows
    this.charts = [];
    this.hasFormula = false; // one for a whole column, which makes every row count as used
    this.isTable = false;
  }

  copy(google) {
    const tab = new PretendTab(google, 0, this.width);
    for (const part of ["rows", "isText", "notes"]) tab[part] = this[part].map((row) => [...row]);
    tab.charts = [...this.charts];
    tab.hasFormula = this.hasFormula;
    tab.isTable = this.isTable;
    return tab;
  }

  getLastRow() {
    this.google.ask();
    return this.#lastRow();
  }

  #lastRow() {
    if (this.hasFormula) return this.rows.length;
    return this.rows.findLastIndex((row) => !row.every(isBlank)) + 1;
  }

  getLastColumn() {
    this.google.ask();
    const last = (row) => row.findLastIndex((value) => !isBlank(value)) + 1;
    return this.rows.reduce((most, row) => Math.max(most, last(row)), 0);
  }

  getMaxRows() {
    this.google.ask();
    return this.rows.length;
  }

  getMaxColumns() {
    this.google.ask();
    return this.width;
  }

  getRange(row, column, height = 1, width = 1) {
    if (!(row >= 1 && column >= 1 && height >= 1 && width >= 1)) {
      throw new Error("A range has at least one row and one column");
    }
    if (row + height - 1 > this.rows.length || column + width - 1 > this.width) {
      throw new Error("The coordinates of the range are outside the dimensions of the sheet.");
    }
    return new PretendRange(this, row, column, height, width);
  }

  appendRow(values) {
    this.google.ask();
    const row = this.#lastRow() + 1;
    if (row > this.rows.length) this.#addRows(1);
    this.getRange(row, 1, 1, values.length).setValues([values]);
  }

  insertRowsAfter(row, count) {
    this.google.ask();
    if (row !== this.rows.length) throw new Error("Not pretended");
    this.#addRows(count);
  }

  #addRows(count) {
    this.google.checkRoom(count * this.width);
    for (let i = 0; i < count; i++) this.rows.push([]);
  }

  deleteColumns(first, count) {
    this.google.ask();
    if (!(first >= 2 && count >= 1 && first + count - 1 <= this.width)) {
      throw new Error("Those columns are out of bounds.");
    }
    this.width -= count;
    for (const row of this.rows) row.splice(first - 1, count);
  }

  getCharts() {
    this.google.ask();
    return this.charts;
  }

  setFrozenRows() {
    this.google.write(0, () => {});
  }
}

class PretendRange {
  constructor(tab, row, column, height, width) {
    Object.assign(this, { tab, row, column, height, width });
    this.google = tab.google;
  }

  /** Calls `work` for each cell, and gives the results in rows. */
  #map(work) {
    const rows = [];
    for (let i = 0; i < this.height; i++) {
      const cells = [];
      for (let j = 0; j < this.width; j++) cells.push(work(this.row + i, this.column + j, i, j));
      rows.push(cells);
    }
    return rows;
  }

  getValues() {
    this.google.ask();
    this.google.counts.cellsRead += this.height * this.width;
    return this.#map((row, column) => {
      const value = this.tab.rows[row - 1][column - 1] ?? "";
      return value instanceof Date ? new this.google.Date(value) : value;
    });
  }

  getNotes() {
    this.google.ask();
    this.google.counts.cellsRead += this.height * this.width;
    return this.#map((row, column) => this.tab.notes[row - 1]?.[column - 1] ?? "");
  }

  setValues(values) {
    if (values.length !== this.height || values.some((row) => row.length !== this.width)) {
      throw new Error("The data doesn't match the size of the range.");
    }
    if (values.flat().some((value) => String(value).length > LONGEST_TEXT)) {
      throw new Error("Your input contains more than the maximum of 50000 characters in a cell.");
    }
    this.google.write(this.height * this.width, () =>
      this.#map((row, column, i, j) => this.#put(row, column, values[i][j])),
    );
    return this;
  }

  setValue(value) {
    return this.setValues([[value]]);
  }

  #put(row, column, value) {
    const isText = this.tab.isText[row - 1]?.[column - 1];
    if (isText && /^[='+-]/.test(value)) {
      this.google.complaints.push(`nobody checked what Google does with ${value} in a text cell`);
    }
    const isTyped = typeof value === "string" && !isText;
    this.tab.rows[row - 1][column - 1] = isTyped ? this.google.typed(value) : value;
  }

  setNumberFormat(format) {
    if (this.tab.isTable) {
      throw new Error("You can't set the number format of cells in a typed column.");
    }
    this.google.write(0, () =>
      this.#map((row, column) => {
        this.tab.isText[row - 1] ??= [];
        this.tab.isText[row - 1][column - 1] = format === "@";
      }),
    );
    return this;
  }

  /** Sorts the rows by one column. Numbers and dates come before text, and blank cells last. */
  sort(column) {
    if (this.column !== 1) throw new Error("Not pretended");
    this.google.write(this.height * this.width, () => {
      if (this.google.canSort) sortRows(this, column);
    });
    return this;
  }
}

function sortRows({ tab, row, height, width }, column) {
  const kind = (value) => (isBlank(value) ? 2 : typeof value === "string" ? 1 : 0);
  const rows = tab.rows.slice(row - 1, row - 1 + height);
  const sorted = rows.toSorted((one, other) => {
    const [a, b] = [one[column - 1], other[column - 1]];
    return kind(a) - kind(b) || (isBlank(a) ? 0 : a < b ? -1 : a > b ? 1 : 0);
  });
  rows.forEach((cells, i) => {
    const moved = Array.from({ length: width }, (_, j) => sorted[i][j]);
    const toTheRight = cells.slice(width); // that isn't in the range, so it stays
    tab.rows[row - 1 + i] = [...moved, ...toTheRight];
  });
}

// ---- days in Providence ----

const FIRST_DAY = "2000-01-01"; // any day will do
const dayOf = (time) => dateOfDay(dayNumber(time, FIRST_DAY), FIRST_DAY);

/** When a day began there, in ms. */
export function startOfDay(date) {
  const earliest = Date.parse(date);
  // that's midnight in London, and it's 4 or 5 hours later there
  const isMidnight = (time) => dayOf(time) === date && dayOf(time - MINUTE) < date;
  return [4, 5].map((hours) => earliest + hours * 60 * MINUTE).find(isMidnight);
}
