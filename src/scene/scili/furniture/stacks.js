// The library's books, and what it takes to reach them.

import { INK, METAL, METAL_DARK, PAPER, WOOD, WOOD_LIGHT } from "../materials.js";

const OLD_BINDINGS = ["#8a3a3e", "#7d3438", "#934549", "#6c4a48", "#5a5560", "#8a3a3e"];
const CART_BOOKS = ["#8a3a3e", "#4f6b7a", "#b5812f", "#5a5560", "#3f6b61"];
const PILE_BOOKS = ["#8a3a3e", "#4f6b7a", "#b5812f", "#3f6b61", "#744a78"];

/** Plain metal shelving, seen from the front. A bay is one section between two uprights. */
export const shelves = (bays) => ({
  width: bays * 46,
  draw({ rect, random, pick }, x, floor) {
    const width = bays * 46;
    rect(x, floor - 92, width, 92, "#4a3f42");
    for (let i = 0; i < 5; i++) {
      const shelf = floor - 5 - i * 18;
      rect(x, shelf, width, 2, "#7c7a80");

      // sets of books with the same binding, and a few gaps
      let bookX = x + 3;
      while (bookX < x + width - 6) {
        const setWidth = Math.floor(10 + random(22));
        const color = pick(OLD_BINDINGS);
        const tall = Math.floor(11 + random(3));
        const isGap = random() <= 0.1;
        if (!isGap) {
          const wide = Math.min(setWidth, x + width - 4 - bookX);
          rect(bookX, shelf - tall, wide, tall, color);
          for (let spine = 3; spine < wide; spine += 4) {
            rect(bookX + spine, shelf - tall, 1, tall, "rgba(0,0,0,.2)");
          }
          rect(bookX, shelf - tall + 3, wide, 1, "rgba(255,225,170,.35)");
        }
        bookX += setWidth + 1;
      }
    }
    for (let i = 0; i <= bays; i++) {
      rect(x + i * 46 - (i === bays ? 2 : 0), floor - 94, 2, 94, "#8f8d92");
    }
    rect(x, floor - 95, width, 2, "#a3a1a5");
  },
});

/** The ends of the rows, each with a card for its call numbers. */
export const rowEnds = (rows) => ({
  width: rows * 30,
  draw({ rect }, x, floor) {
    for (let i = 0; i < rows; i++) {
      const left = x + i * 30;
      rect(left + 17, floor - 88, 13, 88, "#3d3437");
      rect(left, floor - 94, 18, 94, "#8a7f78");
      rect(left, floor - 94, 2, 94, "#a89c93");
      rect(left + 5, floor - 76, 9, 11, PAPER);
      rect(left + 7, floor - 73, 5, 1, INK);
      rect(left + 7, floor - 70, 4, 1, INK);
    }
  },
});

/** A cart of books waiting to be put back. */
export const cart = {
  width: 34,
  draw({ rect, oval, random, pick }, x, floor) {
    for (const shelf of [floor - 30, floor - 16]) {
      rect(x, shelf, 34, 2, METAL);
      let bookX = x + 2;
      while (bookX < x + 30) {
        const wide = Math.floor(3 + random(3));
        const tall = Math.floor(8 + random(4));
        rect(bookX, shelf - tall, wide, tall, pick(CART_BOOKS));
        rect(bookX, shelf - tall + 2, wide, 1, "#f0d9a0");
        bookX += wide + 1;
      }
    }
    rect(x, floor - 40, 2, 37, METAL_DARK);
    rect(x + 32, floor - 40, 2, 37, METAL_DARK);
    oval(x + 4, floor - 2, 2, 2, INK);
    oval(x + 30, floor - 2, 2, 2, INK);
  },
};

export const ladder = {
  width: 18,
  draw({ rect }, x, floor) {
    for (let i = 0; i < 84; i++) {
      rect(x + 4 + i * 0.12, floor - i, 2, 1, WOOD_LIGHT);
      rect(x + 15 - i * 0.02, floor - i, 2, 1, WOOD);
    }
    for (let i = 8; i < 84; i += 11) rect(x + 5 + i * 0.1, floor - i, 10, 2, WOOD_LIGHT);
  },
};

/** Someone's pile of books on the floor. */
export const bookStack = {
  width: 22,
  draw({ rect, random, pick }, x, floor) {
    let y = floor;
    for (let i = 0; i < 5; i++) {
      const wide = Math.floor(14 + random(7));
      y -= 4;
      rect(x + random(4), y, wide, 4, pick(PILE_BOOKS));
      rect(x + 4, y + 1, wide - 5, 1, "#f0d9a0");
    }
  },
};
