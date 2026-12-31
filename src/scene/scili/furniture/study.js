// Places to work or sit down.

import { INK, METAL, METAL_DARK, PAPER, WOOD, WOOD_DARK, WOOD_LIGHT } from "../materials.js";
import { paintChair, paintSeatedStudent, paintStandingStudent, paintTable } from "./parts.js";

export const computer = {
  width: 52,
  draw(brush, x, floor) {
    const { random, pick } = brush;
    paintChair(brush, x + 2, floor, pick(["#4f8577", "#c97530", "#3f5f86"]));
    if (random() > 0.5) paintSeatedStudent(brush, x + 9, floor);
    paintTable(brush, x + 18, floor, 34);
    paintScreen(brush, x + 27, floor);
  },
};

function paintScreen({ rect, random, pick }, x, floor) {
  rect(x, floor - 43, 20, 15, INK);
  rect(x + 1, floor - 42, 18, 12, pick(["#7fc4d6", "#f3d28a", "#9fd0a4"]));
  for (let i = 0; i < 4; i++) {
    rect(x + 3, floor - 40 + i * 3, 5 + random(10), 1, "rgba(30,30,50,.55)");
  }
  rect(x + 8, floor - 28, 4, 2, METAL);
  rect(x + 5, floor - 26, 10, 1, METAL);
}

export const seminarTable = {
  width: 92,
  draw(brush, x, floor) {
    const { rect, random } = brush;
    for (const offset of [4, 34, 64]) {
      paintChair(brush, x + offset, floor, "#4f8577");
      if (random() > 0.6) paintSeatedStudent(brush, x + offset + 7, floor);
    }
    rect(x, floor - 25, 92, 4, WOOD_LIGHT);
    rect(x, floor - 21, 92, 1, WOOD_DARK);
    rect(x + 10, floor - 20, 3, 20, WOOD_DARK);
    rect(x + 79, floor - 20, 3, 20, WOOD_DARK);
    for (const offset of [20, 46, 72]) rect(x + offset, floor - 27, 9, 2, PAPER);
  },
};

/** A desk with walls round it and a lamp, for not being talked to. */
export const carrel = {
  width: 46,
  draw(brush, x, floor) {
    const { rect, oval, random } = brush;
    paintChair(brush, x + 2, floor, "#744a78");
    if (random() > 0.3) paintSeatedStudent(brush, x + 9, floor);
    rect(x + 18, floor - 48, 28, 48, WOOD);
    rect(x + 18, floor - 48, 2, 48, WOOD_LIGHT);
    rect(x + 20, floor - 46, 24, 19, WOOD_DARK);
    rect(x + 16, floor - 26, 30, 3, WOOD_LIGHT);
    rect(x + 34, floor - 40, 2, 14, "#e0b25c");
    rect(x + 29, floor - 42, 12, 4, "#4f8577");
    oval(x + 35, floor - 35, 6, 3, "rgba(255,226,140,.6)");
    rect(x + 22, floor - 29, 9, 3, PAPER);
  },
};

/** Two chairs with a partition between them. */
export const cubby = {
  width: 66,
  draw(brush, x, floor) {
    const { rect } = brush;
    for (const offset of [4, 48]) {
      rect(x + offset, floor - 32, 12, 14, "#2f2b36");
      rect(x + offset + 1, floor - 16, 12, 3, "#2f2b36");
      rect(x + offset + 6, floor - 13, 2, 11, METAL);
      rect(x + offset + 1, floor - 2, 11, 2, INK);
    }
    paintSeatedStudent(brush, x + 11, floor);
    rect(x + 16, floor - 44, 34, 44, "#f4f0e6");
    rect(x + 16, floor - 46, 34, 3, "#d0a468");
    rect(x + 16, floor - 44, 2, 44, "#fff");
    rect(x + 46, floor - 44, 4, 44, "#cfc8ba");
    rect(x + 22, floor - 26, 22, 1, "#cfc8ba");
  },
};

export const bench = {
  width: 58,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 22, 58, 22, "#f4f0e6");
    rect(x, floor - 22, 58, 2, "#fff");
    rect(x + 44, floor - 20, 14, 20, "#cfc8ba");
    paintSeatedStudent(brush, x + 14, floor - 14);
    paintSeatedStudent(brush, x + 34, floor - 14);
  },
};

export const redArmchair = {
  width: 40,
  draw(brush, x, floor) {
    const { rect, random } = brush;
    rect(x + 3, floor - 30, 34, 14, "#b8262f");
    rect(x + 3, floor - 30, 34, 2, "#e8525a");
    rect(x, floor - 22, 6, 18, "#8f1c26");
    rect(x + 34, floor - 22, 6, 18, "#8f1c26");
    rect(x + 4, floor - 16, 32, 10, "#d8303a");
    for (const offset of [4, 34]) rect(x + offset, floor - 4, 2, 4, METAL);
    if (random() > 0.5) paintSeatedStudent(brush, x + 18, floor);
  },
};

/** A long table with three red chairs. */
export const redTable = {
  width: 84,
  draw(brush, x, floor) {
    const { rect, random } = brush;
    for (const offset of [2, 32, 66]) {
      rect(x + offset, floor - 33, 13, 12, "#d8303a");
      rect(x + offset, floor - 33, 13, 1, "#ff7a72");
      rect(x + offset, floor - 17, 14, 3, "#d8303a");
      rect(x + offset - 1, floor - 33, 1, 33, "#c3c6cc");
      rect(x + offset + 13, floor - 17, 1, 17, "#c3c6cc");
    }
    paintSeatedStudent(brush, x + 10, floor);
    if (random() > 0.4) paintSeatedStudent(brush, x + 40, floor);
    rect(x + 14, floor - 27, 56, 3, "#2f2b36");
    rect(x + 18, floor - 24, 2, 24, METAL_DARK);
    rect(x + 64, floor - 24, 2, 24, METAL_DARK);
    rect(x + 36, floor - 31, 12, 4, "#f4f0e6");
    rect(x + 38, floor - 33, 8, 2, "#e8762a");
  },
};

export const booth = {
  width: 60,
  draw(brush, x, floor) {
    const { rect, random, pick } = brush;
    const color = pick(["#d8582f", "#e0a22c", "#4f8577"]);
    // the two backs, and the seats between them
    for (const offset of [0, 46]) {
      rect(x + offset, floor - 44, 14, 44, color);
      rect(x + offset, floor - 44, 14, 2, "rgba(255,255,255,.3)");
      rect(x + offset + (offset ? -8 : 10), floor - 18, 12, 18, color);
    }
    rect(x + 18, floor - 28, 24, 3, PAPER);
    rect(x + 29, floor - 25, 2, 25, METAL_DARK);
    if (random() > 0.3) paintSeatedStudent(brush, x + 14, floor);
    rect(x + 28, floor - 34, 10, 6, INK);
  },
};

/** A group study room. */
export const glassRoom = {
  width: 76,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 92, 76, 92, "rgba(160,210,215,.22)");
    for (const offset of [0, 37, 74]) rect(x + offset, floor - 92, 2, 92, METAL);
    rect(x, floor - 92, 76, 2, METAL);
    for (let i = 0; i < 24; i++) {
      rect(x + 8 + i, floor - 40 - i, 2, 1, "rgba(255,255,255,.3)");
    }
    paintTable(brush, x + 18, floor, 40);
    paintSeatedStudent(brush, x + 14, floor);
    paintStandingStudent(brush, x + 66, floor);
  },
};

/** A white table with two seats in the given color. Someone may be standing beside it. */
export const whiteTable = (color, { visitor = false } = {}) => ({
  width: 58,
  draw(brush, x, floor) {
    const { rect, random } = brush;
    const seat = (offset) => {
      rect(x + offset, floor - 28, 12, 10, color);
      rect(x + offset, floor - 28, 12, 1, "rgba(255,255,255,.35)");
      rect(x + offset, floor - 16, 13, 2, color);
      rect(x + offset + 5, floor - 14, 2, 12, METAL);
      rect(x + offset + 1, floor - 2, 10, 1, METAL);
    };
    seat(0);
    seat(45);
    if (random() > 0.25) paintSeatedStudent(brush, x + 8, floor);
    rect(x + 14, floor - 26, 30, 3, "#f4f0e6");
    rect(x + 14, floor - 23, 30, 1, "#b9b2a4");
    rect(x + 28, floor - 22, 2, 20, METAL);
    rect(x + 22, floor - 2, 14, 2, METAL);
    rect(x + 24, floor - 31, 11, 5, "#5b6070");
    rect(x + 25, floor - 30, 9, 3, "#a9d6e0");
    if (visitor && random() > 0.4) paintStandingStudent(brush, x + 54, floor);
  },
});
