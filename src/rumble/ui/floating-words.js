// The words that float up from a donut when something happens to it.

import { $, make } from "../../lib/dom.js";
import { clamp } from "../../lib/numbers.js";

const LENGTH = 1750; // ms, a little longer than in the styles

/**
 * @param {object} words
 * @param {string} words.big
 * @param {string} [words.small] goes under it
 * @param {string} words.color
 * @param {object} spot where they start, in px
 * @param {number} spot.x their middle
 * @param {number} spot.y
 * @param {number} [spot.above] puts them above this line instead
 * @param {number} [spot.below] keeps them below this one
 */
export function show({ big, small, color }, { x, y, above, below = 0 }) {
  if (document.hidden) return; // they'd all be there at once when the player comes back
  const words = make("div", "floating-words", big);
  words.style.setProperty("--color", color);
  if (small) words.append(make("small", "", small));
  const game = $("game");
  game.append(words);

  const halfWidth = words.offsetWidth / 2 + 8;
  const halfHeight = words.offsetHeight / 2;
  const middle = above === undefined ? y : above - halfHeight;
  words.style.left = `${clamp(x, halfWidth, game.clientWidth - halfWidth)}px`;
  words.style.top = `${Math.max(middle, below + halfHeight)}px`;
  setTimeout(() => words.remove(), LENGTH);
}
