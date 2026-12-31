// What Bruno wears on the title screen, until the run starts and it all comes off.

import { pixelArt } from "../lib/canvas.js";

// light to dark
export const SHIRT = ["#ff8078", "#ee5354", "#d4353f", "#b32431", "#8f1826", "#6d101c", "#4d0a14"];
export const JEANS = ["#8fb2dd", "#6b93c8", "#4f78b0", "#3c6096", "#2d4a78", "#21375c", "#172844"];

export const TORN_SHIRT = pixelArt(
  [
    "...oo.....oo....",
    "..oaaoo.ooaao...",
    ".oaaaaooaaaaaoo.",
    "oaaaaaaaaaaaabbo",
    "obaaaawwwaaabbbo",
    ".oooaawaawaabooo",
    "...oaawwwaabo...",
    "...oaawaawabo...",
    "...oaawwwaabo...",
    "...oaaaaaabbo...",
    "...obaobabobo...",
    "....o.o.oo.o....",
  ],
  { o: "#4d0a14", a: "#d4353f", b: "#a31f2d", w: "#fff3dc" },
);

export const TORN_JEANS = pixelArt(
  [
    "ooooooooooo",
    "obbybbbbcco",
    "oaaaaaaabco",
    "oaaaaaaabco",
    "oaaaooaabco",
    "oaaao.oabco",
    "oaaao.oabco",
    "oaaao.oabco",
    "obaao.oabbo",
    "oaboo.obaoo",
    ".oo....oo..",
  ],
  { o: "#172844", a: "#4f78b0", b: "#6b93c8", c: "#2d4a78", y: "#f4b528" },
);
