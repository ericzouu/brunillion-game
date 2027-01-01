// What the language, first-generation and teaching centers have on their floors.

import { write } from "../lettering.js";
import { INK, METAL, PAPER } from "../materials.js";
import { paintSeatedStudent, paintStandingStudent } from "./parts.js";
import { whiteTable } from "./study.js";

const CORK_SPECKS = ["#b5854a", "#dcb27a"];

/** The Center for Language Studies: a yellow wall with speech bubbles, a banner and a round blue sofa. */
export const yellowWall = {
  width: 104,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 106, 104, 106, "#f0b81e");
    rect(x, floor - 106, 2, 106, "#ffd95a");

    // speech bubbles, two of them filled in
    const outline = (left, top, wide, tall) => {
      const y = floor - 98 + top;
      rect(x + left, y, wide, 1, "#fff3c4");
      rect(x + left, y + tall, wide, 1, "#fff3c4");
      rect(x + left, y, 1, tall, "#fff3c4");
      rect(x + left + wide, y, 1, tall + 1, "#fff3c4");
    };
    outline(10, 6, 24, 10);
    outline(38, 4, 28, 12);
    outline(18, 20, 14, 26);
    outline(32, 20, 10, 12);
    outline(32, 34, 10, 12);
    outline(48, 22, 20, 18);
    outline(12, 50, 16, 8);
    outline(34, 50, 30, 8);
    rect(x + 51, floor - 70, 14, 9, PAPER);
    rect(x + 14, floor - 74, 10, 7, PAPER);

    // the banner on its stand
    rect(x + 76, floor - 100, 22, 84, "#262a4d");
    rect(x + 76, floor - 100, 22, 2, "#f0b81e");
    rect(x + 83, floor - 92, 8, 10, PAPER);
    rect(x + 86, floor - 92, 2, 10, "#b3303a");
    rect(x + 83, floor - 88, 8, 2, "#b3303a");
    write(brush, "CLS", x + 78, floor - 72, "#8f93c4", 1.6);
    rect(x + 74, floor - 16, 26, 2, METAL);

    // the sofa
    for (let row = 0; row < 22; row++) {
      const half = Math.round(25 * Math.sqrt(1 - ((row - 11) / 12.5) ** 2));
      const color = row < 5 ? "#4b86e0" : row < 16 ? "#2a62c4" : "#1d4796";
      rect(x + 36 - half, floor - 22 + row, half * 2, 1, color);
    }
    paintSeatedStudent(brush, x + 28, floor - 8);
    paintSeatedStudent(brush, x + 46, floor - 8);
  },
};

/** The U-FLi Center: an orange wall of notes. */
export const orangeWall = {
  width: 86,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 106, 86, 106, "#e8762a");
    rect(x, floor - 106, 2, 106, "#ff9a4e");
    const notes = [
      [8, 84, "#fff3dc"],
      [22, 90, "#ffd95a"],
      [36, 82, "#fff3dc"],
      [50, 92, "#a9d6e0"],
      [64, 84, "#ffd95a"],
      [14, 70, "#a9d6e0"],
      [44, 68, "#fff3dc"],
      [60, 70, "#ffd1e0"],
    ];
    for (const [left, height, color] of notes) {
      rect(x + left, floor - height, 10, 10, color);
      rect(x + left + 2, floor - height + 3, 6, 1, "#8a5a3a");
      rect(x + left + 2, floor - height + 6, 4, 1, "#8a5a3a");
    }
    whiteTable("#e2502e").draw(brush, x + 14, floor);
  },
};

export const easel = {
  width: 34,
  draw({ rect, random, pick }, x, floor) {
    for (let i = 0; i < 64; i++) {
      rect(x + 16 - i * 0.22, floor - 64 + i, 1, 1, INK);
      rect(x + 17 + i * 0.22, floor - 64 + i, 1, 1, INK);
    }
    rect(x + 3, floor - 62, 28, 36, PAPER);
    rect(x + 3, floor - 62, 28, 4, "#4f8577");
    for (let i = 0; i < 5; i++) {
      rect(x + 7, floor - 53 + i * 5, 10 + random(10), 2, pick(["#e2502e", "#744a78", "#3f5f86"]));
    }
  },
};

export const corkBoards = {
  width: 52,
  draw({ rect, random, pick }, x, floor) {
    for (const left of [x, x + 26]) {
      rect(left, floor - 78, 20, 76, "#f2ede2");
      rect(left + 2, floor - 74, 16, 44, "#c9995a");
      for (let i = 0; i < 30; i++) {
        rect(left + 2 + random(15), floor - 74 + random(43), 1, 1, pick(CORK_SPECKS));
      }
      rect(left + 7, floor - 62, 6, 8, PAPER);
      rect(left + 18, floor - 78, 2, 76, "#c9c1b2");
    }
  },
};

/** A television on the wall, over a row of cabinets. */
export const television = {
  width: 66,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 90, 62, 38, "#f2ede2");
    rect(x + 18, floor - 88, 42, 26, "#17161d");
    rect(x + 20, floor - 86, 12, 1, "rgba(255,255,255,.25)");
    rect(x + 3, floor - 86, 12, 14, PAPER);
    rect(x + 5, floor - 83, 8, 1, "#744a78");
    for (let i = 0; i < 4; i++) rect(x + i * 15, floor - 28, 14, 28, i % 2 ? "#d9a85c" : "#c9954a");
    rect(x, floor - 30, 62, 3, "#2f2b36");
    rect(x + 6, floor - 38, 14, 8, "#b08a5c");
    paintStandingStudent(brush, x + 50, floor);
  },
};
