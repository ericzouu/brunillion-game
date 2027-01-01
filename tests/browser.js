// Just enough of a browser to run the services in. The tests decide what time it is and what servers answer.

import { mock } from "node:test";

/**
 * Opens a page. Import the services after this, because they look at its address right away.
 * Its warnings end up in console.warn.mock.calls.
 * @param {object} options
 * @param {string} options.time
 * @param {(address: string) => Response} options.answer replies to each request, or throws if there's no connection
 * @param {string} [options.page] the page's address
 * @returns a list that keeps growing: { address, cache, body } for each request
 */
export function openBrowser({ time, answer, page = "https://www.brunillion.io/" }) {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.parse(time) });
  mock.method(performance, "now", () => Date.now());
  mock.method(console, "warn", () => {});

  const saved = new Map();
  const requests = [];
  Object.assign(globalThis, {
    location: new URL(page),
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, text) => saved.set(key, text),
      removeItem: (key) => saved.delete(key),
    },
    async fetch(address, options = {}) {
      const { cache, body } = options;
      requests.push({ address, cache, body: body && JSON.parse(body) });
      return answer(address);
    },
  });
  return requests;
}

let copies = 0;

/** A copy of a module that hasn't done anything yet. */
export const open = (path) => import(`../src/${path}?copy=${++copies}`);

export const reply = (data, { status = 200, ...headers } = {}) =>
  new Response(typeof data === "string" ? data : JSON.stringify(data), { status, headers });

/** Lets time go by, and calls `everySecond` like the page does. */
export async function pass(seconds, everySecond = () => {}) {
  await settle();
  for (let i = 0; i < seconds; i++) {
    mock.timers.tick(1000);
    everySecond();
    await settle();
  }
}

/** Lets everything that's ready happen. */
export const settle = () => new Promise((resolve) => setImmediate(resolve));
