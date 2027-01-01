// The lobby and the basement: the front desk, and things to eat.

import { DONUT } from "../../../art/donut.js";
import { write } from "../lettering.js";
import { INK, METAL, PAPER, WOOD, WOOD_DARK } from "../materials.js";
import { paintSeatedStudent, paintStandingStudent, paintTable } from "./parts.js";

const SNACKS = ["#ffd56a", "#7fd8e8", "#f58bb0", "#9be08a", "#f08a48"];

/** The desk, and the gate you swipe through. */
export const frontDesk = {
  width: 84,
  draw(brush, x, floor) {
    const { rect, pick, light } = brush;
    paintStandingStudent(brush, x + 22, floor);
    rect(x + 6, floor - 92, 20, 14, PAPER);
    for (let i = 0; i < 6; i++) {
      const row = Math.floor(i / 3);
      const color = pick(["#e8762a", "#4f8577", "#c22f78"]);
      rect(x + 8 + (i % 3) * 6, floor - 90 + row * 6, 5, 4, color);
    }
    rect(x, floor - 36, 56, 36, "#4a2320");
    rect(x, floor - 36, 56, 3, "#6d3a32");
    rect(x + 18, floor - 33, 1, 33, "#33160f");
    rect(x + 37, floor - 33, 1, 33, "#33160f");
    rect(x + 40, floor - 40, 8, 4, "#4f8577");

    // the gate
    for (const offset of [62, 80]) {
      rect(x + offset, floor - 60, 4, 60, "#e6e2d8");
      rect(x + offset, floor - 60, 1, 60, "#fff");
    }
    rect(x + 62, floor - 63, 22, 4, "#e6e2d8");
    light(x + 72, floor - 61, "#7dff9a", 2);
  },
};

export const purpleChairs = {
  width: 56,
  draw(brush, x, floor) {
    const { rect, oval, random } = brush;
    for (const offset of [0, 34]) {
      oval(x + offset + 10, floor - 22, 10, 8, "#5f2f78");
      oval(x + offset + 10, floor - 18, 8, 6, "#7d4399");
      rect(x + offset + 9, floor - 12, 2, 12, METAL);
      rect(x + offset + 5, floor - 1, 10, 1, METAL);
    }
    if (random() > 0.3) paintSeatedStudent(brush, x + 9, floor - 4);
    rect(x + 22, floor - 18, 12, 2, "#f4f0e6");
    rect(x + 27, floor - 16, 2, 16, METAL);
  },
};

export const cafe = {
  width: 104,
  draw(brush, x, floor) {
    const { rect, oval, random, light } = brush;
    // the menu
    rect(x, floor - 92, 104, 22, INK);
    write(brush, "CAFE", x + 8, floor - 88, "#f4b528", 3);
    for (let i = 0; i < 4; i++) rect(x + 62, floor - 88 + i * 4, 18 + random(18), 1, PAPER);
    paintStandingStudent(brush, x + 70, floor);

    // the counter
    rect(x, floor - 32, 104, 32, WOOD);
    for (let i = 0; i < 104; i += 8) rect(x + i, floor - 30, 1, 30, WOOD_DARK);
    rect(x - 2, floor - 35, 108, 4, "#e6d6ba");

    // pastries on two shelves
    rect(x + 8, floor - 52, 22, 17, "#cfe3e3");
    rect(x + 8, floor - 44, 22, 1, METAL);
    const pastries = [
      [11, 38],
      [18, 38],
      [25, 38],
      [12, 46],
      [20, 46],
    ];
    for (const [across, height] of pastries) {
      oval(x + across, floor - height, 2, 2, "#e88aa5");
      rect(x + across, floor - height, 1, 1, "#8a4a2a");
    }

    // the coffee machine
    rect(x + 38, floor - 50, 18, 15, METAL);
    rect(x + 40, floor - 48, 14, 4, "#c8202f");
    rect(x + 45, floor - 41, 3, 6, PAPER);
    light(x + 52, floor - 44, "#7dff9a", 1);
  },
};

export const vendingMachine = {
  width: 36,
  draw({ rect, pick, light }, x, floor) {
    rect(x, floor - 76, 36, 76, "#b3303a");
    rect(x, floor - 76, 2, 76, "#d8525a");
    rect(x + 4, floor - 71, 21, 52, "#2a2c3a");
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 4; column++) {
        rect(x + 6 + column * 5, floor - 68 + row * 10, 3, 6, pick(SNACKS));
      }
    }
    for (let row = 0; row < 5; row++) rect(x + 4, floor - 61 + row * 10, 21, 1, METAL);
    rect(x + 28, floor - 60, 5, 8, "#ffe9b0");
    rect(x + 28, floor - 48, 5, 12, INK);
    rect(x + 6, floor - 14, 18, 6, INK);
    light(x + 29, floor - 58, "#7dff9a", 0);
  },
};

/** What Bruno came for. */
export const donuts = {
  width: 86,
  draw(brush, x, floor) {
    const { rect, stamp } = brush;
    paintTable(brush, x, floor, 86);
    rect(x + 2, floor - 30, 82, 5, "#f7c6d2");
    // stacked in a pyramid
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 7 - row; i++) {
        stamp(DONUT, x + 5 + row * 5.5 + i * 11, floor - 40 - row * 8);
      }
    }
  },
};
