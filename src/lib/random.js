// Two kinds of chance: the same every time for the scenery, and really random for everything that moves.

/** Makes a generator of numbers from 0 up to `max`. The same seed always gives the same numbers. */
export function seededRandom(seed) {
  let state = seed;
  return (max = 1) => {
    state = (state * 16807) % 2147483647;
    return (state / 2147483647) * max;
  };
}

/** A random number between -`reach` and `reach`. */
export const spread = (reach) => Math.random() * reach * 2 - reach;

export const pickAny = (list) => list[Math.floor(Math.random() * list.length)];
