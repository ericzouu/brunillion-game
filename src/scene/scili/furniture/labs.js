// Computers, robots and science.

import { INK, METAL, METAL_DARK } from "../materials.js";
import { paintTable } from "./parts.js";

const GLASS = "#e4f1f1";
const EYE = "#6fd3ff";

export const serverRack = {
  width: 28,
  draw({ rect, random, pick, light }, x, floor) {
    rect(x, floor - 78, 28, 78, "#26262f");
    rect(x, floor - 78, 1, 78, METAL);
    for (let i = 0; i < 9; i++) {
      rect(x + 3, floor - 74 + i * 8, 22, 6, "#3d3e4a");
      for (let column = 0; column < 4; column++) {
        rect(x + 14 + column * 2, floor - 72 + i * 8, 1, 2, "#14141a");
      }
      light(x + 5, floor - 72 + i * 8, pick(["#7dff9a", "#ffcf5c", "#6fd3ff"]), random(6));
    }
  },
};

export const robot = {
  width: 34,
  draw({ rect, oval, light }, x, floor) {
    rect(x + 8, floor - 12, 18, 8, METAL_DARK);
    for (const offset of [10, 17, 24]) oval(x + offset, floor - 4, 4, 4, INK);
    rect(x + 9, floor - 34, 16, 22, "#e6e2d8");
    rect(x + 9, floor - 34, 3, 22, "#fff");
    rect(x + 22, floor - 34, 3, 22, "#b4afa3");
    rect(x + 13, floor - 28, 8, 6, "#3f5f86");
    rect(x + 15, floor - 39, 4, 5, METAL);
    rect(x + 7, floor - 53, 20, 14, "#e6e2d8");
    rect(x + 9, floor - 50, 16, 8, "#1d2430");
    for (const eye of [12, 13, 20, 21]) light(x + eye, floor - 47, EYE, 0);
    rect(x + 16, floor - 58, 1, 5, METAL);
    oval(x + 16, floor - 59, 1, 1, "#c8202f");
    rect(x + 25, floor - 32, 8, 3, METAL);
    rect(x + 31, floor - 36, 3, 5, METAL_DARK);
    rect(x + 2, floor - 32, 7, 3, METAL);
    rect(x + 1, floor - 30, 3, 8, METAL_DARK);
  },
};

/** A robot arm sorting blocks. */
export const robotArm = {
  width: 52,
  draw(brush, x, floor) {
    const { rect, oval } = brush;
    paintTable(brush, x, floor, 52);
    rect(x + 8, floor - 31, 14, 6, METAL_DARK);
    rect(x + 13, floor - 50, 4, 20, "#e08a2c");
    for (let i = 0; i < 18; i++) rect(x + 14 + i, floor - 52 + i * 0.4, 4, 4, "#f0a23c");
    oval(x + 15, floor - 50, 3, 3, INK);
    rect(x + 32, floor - 44, 2, 7, METAL);
    rect(x + 29, floor - 38, 2, 5, METAL);
    rect(x + 35, floor - 38, 2, 5, METAL);
    rect(x + 30, floor - 32, 6, 6, "#b3303a");
    rect(x + 42, floor - 31, 6, 5, "#3f5f86");
  },
};

export const robotDog = {
  width: 30,
  draw({ rect, light }, x, floor) {
    rect(x + 4, floor - 18, 20, 8, "#e8b23a");
    rect(x + 4, floor - 18, 20, 2, "#ffd56a");
    rect(x + 22, floor - 24, 8, 8, "#3d3e4a");
    light(x + 27, floor - 21, EYE, 2);
    for (const leg of [5, 10, 17, 21]) {
      rect(x + leg, floor - 10, 2, 5, "#3d3e4a");
      rect(x + leg + (leg % 2 ? 1 : -1), floor - 5, 2, 5, "#3d3e4a");
    }
    rect(x + 1, floor - 21, 4, 1, INK);
  },
};

/** Hangs from the ceiling. */
export const drone = {
  width: 26,
  draw({ rect, light }, x, floor) {
    rect(x + 12, floor - 112, 1, 12, "#6b6470");
    rect(x + 6, floor - 100, 14, 5, "#3d3e4a");
    rect(x + 10, floor - 95, 6, 3, "#6fd3ff");
    for (const offset of [0, 18]) {
      rect(x + offset + 3, floor - 102, 1, 3, INK);
      rect(x + offset, floor - 103, 8, 1, METAL);
    }
    light(x + 19, floor - 99, "#ff5a4a", 1);
  },
};

export const beakers = {
  width: 40,
  draw(brush, x, floor) {
    const { rect } = brush;
    paintTable(brush, x, floor, 40);
    const liquids = ["#8fd06a", "#f05c8a", "#5cb8e0"];
    liquids.forEach((color, i) => {
      const left = x + 6 + i * 11;
      rect(left + 2, floor - 38, 3, 5, GLASS);
      for (let row = 0; row < 8; row++) {
        const isFull = row > 3;
        rect(left + 3 - row * 0.5, floor - 33 + row, 1 + row, 1, isFull ? color : GLASS);
      }
    });
  },
};

/** A whiteboard on legs, and what's on it. */
const whiteboard = (paintContents) => ({
  width: 70,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 88, 70, 46, METAL);
    rect(x + 2, floor - 86, 66, 42, "#f6f2e8");
    paintContents(brush, x, floor);
    rect(x + 4, floor - 43, 62, 2, METAL_DARK);
    rect(x + 12, floor - 42, 2, 42, METAL_DARK);
    rect(x + 56, floor - 42, 2, 42, METAL_DARK);
  },
});

export const barChart = whiteboard(({ rect }, x, floor) => {
  const bars = [
    [10, "#b3303a"],
    [18, "#e0a22c"],
    [14, "#4f8577"],
    [26, "#3f5f86"],
    [31, "#744a78"],
  ];
  bars.forEach(([tall, color], i) => rect(x + 10 + i * 9, floor - 48 - tall, 6, tall, color));
  rect(x + 7, floor - 48, 52, 1, INK);
});

export const scatterPlot = whiteboard(({ rect, random, pick }, x, floor) => {
  for (let i = 0; i < 40; i++) {
    const across = random(54);
    const y = floor - 50 - across * 0.5 - random(9);
    rect(x + 8 + across, y, 2, 2, pick(["#3f5f86", "#c8202f"]));
  }
  rect(x + 7, floor - 48, 56, 1, INK);
  rect(x + 7, floor - 84, 1, 36, INK);
});

/** A title and four lines of writing. */
export const lectureNotes = whiteboard(({ rect, random }, x, floor) => {
  rect(x + 8, floor - 80, 34, 3, "#b3303a");
  for (let i = 0; i < 4; i++) rect(x + 8, floor - 72 + i * 6, 24 + random(24), 2, METAL);
});
