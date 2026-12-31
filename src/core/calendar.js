// Days and times in Providence, where the prompts change at midnight, wherever the player is.

const DAY_MS = 24 * 60 * 60 * 1000;

const PROVIDENCE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function providenceTime(timestamp) {
  const parts = PROVIDENCE.formatToParts(timestamp).map(({ type, value }) => [type, Number(value)]);
  return Object.fromEntries(parts);
}

/** Days from `firstDate` (like "2026-12-16") to this moment, so the first day is 0. */
export function dayNumber(timestamp, firstDate) {
  const { year, month, day } = providenceTime(timestamp);
  return Math.round((Date.UTC(year, month - 1, day) - Date.parse(firstDate)) / DAY_MS);
}

/** The date of a day number, like "2026-12-31". */
export function dateOfDay(day, firstDate) {
  return new Date(Date.parse(firstDate) + day * DAY_MS).toISOString().slice(0, 10);
}

/** Time left until the next midnight, like "5h 12m". */
export function untilMidnight(timestamp) {
  const { hour, minute, second } = providenceTime(timestamp);
  const minutes = Math.ceil((86400 - hour * 3600 - minute * 60 - second) / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}
