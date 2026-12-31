import assert from "node:assert/strict";
import { test } from "node:test";

import { dateOfDay, dayNumber, untilMidnight } from "../src/core/calendar.js";

const FIRST_DATE = "2026-12-16";
const dayAt = (time) => dayNumber(Date.parse(time), FIRST_DATE);

test("the day changes at midnight in Providence", () => {
  assert.equal(dayAt("2026-12-16T05:00:00Z"), 0);
  assert.equal(dayAt("2026-12-17T04:59:59Z"), 0);
  assert.equal(dayAt("2026-12-17T05:00:00Z"), 1);
});

test("it still does in summer, when the clocks are an hour ahead", () => {
  assert.equal(dayAt("2027-07-01T04:00:00Z") - dayAt("2027-07-01T03:59:59Z"), 1);
});

test("a day number and its date match", () => {
  assert.equal(dateOfDay(0, FIRST_DATE), FIRST_DATE);
  assert.equal(dateOfDay(16, FIRST_DATE), "2027-01-01");
  assert.equal(dayAt("2027-01-01T12:00:00Z"), 16);
});

test("counts down to midnight", () => {
  const left = (time) => untilMidnight(Date.parse(time));
  assert.equal(left("2026-12-16T05:00:00Z"), "24h 0m");
  assert.equal(left("2026-12-16T23:30:00Z"), "5h 30m");
  assert.equal(left("2026-12-17T04:59:30Z"), "1m");
});
