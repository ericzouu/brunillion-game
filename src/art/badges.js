// The badge shown with each tier: a paw, a mortarboard, a gem, a book and a crowned donut.

import { TIERS } from "../config.js";
import { pixelArt } from "../lib/canvas.js";
import { DONUT } from "./donut.js";

// a: the tier's color, b: lighter, c: darker
const PATTERNS = [
  [
    "...aa..aa...",
    "..abbaabba..",
    "..abbaabba..",
    "aa.aa..aa.aa",
    "abba....abba",
    "abba.aa.abba",
    ".aa.abba.aa.",
    "...abbbba...",
    "..abbbbbba..",
    "..abbbbbba..",
    "...aa..aa...",
  ],
  [
    ".......a.......",
    ".....aabaa.....",
    "...aabbbbbaa...",
    ".aabbbbbbbbbaa.",
    "aabbbbbbbbbbbaa",
    "..aabbbbbbbaa.c",
    "...caabbbaac..c",
    "...cccaaaccc..c",
    "...ccccccccc..c",
    "....ccccccc..cc",
    ".............cc",
  ],
  [
    "..aaaaaaaaa..",
    ".abbbcbbbcba.",
    "abbbcbbbbbcba",
    "aaaaaaaaaaaaa",
    ".abbcbbbcbba.",
    "..abbcbcbba..",
    "...abbcbba...",
    "....abbba....",
    ".....aba.....",
    "......a......",
  ],
  [
    ".aaaaa...aaaaa.",
    "abbbbba.abbbbba",
    "abcccbbabbcccba",
    "abbbbbbabbbbbba",
    "abcccbbabbcccba",
    "abbbbbbabbbbbba",
    "abcccbbabbcccba",
    "abbbbbbabbbbbba",
    ".aaaaaabaaaaaa.",
    "......aaa......",
  ],
  [
    "a....a....a",
    "aa..aba..aa",
    "abaabbbaaba",
    "aaaaaaaaaaa",
    ...Array(11).fill("..........."), // room for the donut
  ],
];

/** Mixes a "#rrggbb" color with white (255) or black (0). */
function mix(color, level, amount) {
  const channels = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  const mixed = channels.map((channel) => Math.round(channel * (1 - amount) + level * amount));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

/** A small picture for this tier. */
export function paintBadge(tier) {
  const { color } = TIERS[tier];
  const badge = pixelArt(PATTERNS[tier], {
    a: color,
    b: mix(color, 255, 0.55),
    c: mix(color, 0, 0.45),
  });
  if (tier === TIERS.length - 1) badge.getContext("2d").drawImage(DONUT, 0, 4);
  return badge;
}
