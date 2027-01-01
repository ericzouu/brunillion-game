// What we can tell about this visit from the page's address and the player's settings.

const query = new URLSearchParams(location.search);

/** Running on a developer's own computer. */
export const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

/** ?test shows the test tools. */
export const isTesting = query.has("test");

/** ?test&day=3 plays day 3. Days are numbered from 0 everywhere else, so that's day 2 here. */
export const previewDay = isTesting && Number(query.get("day")) > 0 ? query.get("day") - 1 : null;

/** The player has asked their device for less movement. */
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
