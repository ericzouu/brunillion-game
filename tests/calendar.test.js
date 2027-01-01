import assert from "node:assert/strict";
import { test } from "node:test";

import { FIRST_DATE } from "../src/config.js";
import { dateOfDay, dayNumber, isRightTime, untilMidnight } from "../src/core/calendar.js";

const dayAt = (time) => dayNumber(Date.parse(time), FIRST_DATE);
const left = (time) => untilMidnight(Date.parse(time));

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
  assert.equal(left("2026-12-16T05:00:00Z"), "24h 0m");
  assert.equal(left("2026-12-16T23:30:00Z"), "5h 30m");
  assert.equal(left("2026-12-17T04:59:30Z"), "1m");
});

test("it still does on the nights when the clocks change", () => {
  assert.equal(left("2027-03-14T05:01:00Z"), "22h 59m"); // at 2:00 it's suddenly 3:00
  assert.equal(left("2027-03-14T07:01:00Z"), "20h 59m");
  assert.equal(left("2027-11-07T04:13:00Z"), "24h 47m"); // the hour from 1:00 comes twice
  assert.equal(left("2027-11-07T06:13:00Z"), "22h 47m");
});

test("a clock is right when it agrees with a server's reply", () => {
  const noon = Date.parse("2026-12-16T12:00:00Z");
  const date = "Wed, 16 Dec 2026 12:00:00 GMT";
  assert.ok(isRightTime(noon + 90_000, date));
  assert.ok(!isRightTime(noon + 150_000, date));
  assert.ok(!isRightTime(noon, null));

  // the reply was kept for two hours, so it's from noon or from ten
  assert.ok(isRightTime(noon, "Wed, 16 Dec 2026 10:00:00 GMT", "7200"));
  assert.ok(isRightTime(noon, date, "7200"));
  assert.ok(!isRightTime(noon, "Wed, 16 Dec 2026 11:00:00 GMT", "7200"));
});
