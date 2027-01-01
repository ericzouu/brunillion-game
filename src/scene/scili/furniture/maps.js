// The map collection, and Rhode Island.

import { INK, PAPER, WOOD, WOOD_DARK, WOOD_LIGHT } from "../materials.js";
import { paintStandingStudent, paintTable } from "./parts.js";

const SEA = "#a9cfd0";
const LAND = "#b9a062";

// where each one's middle is on the map, and its size
const CONTINENTS = [
  [12, 12, 9, 7],
  [17, 25, 5, 8],
  [33, 10, 7, 5],
  [35, 21, 6, 9],
  [47, 11, 10, 7],
  [53, 28, 5, 3],
];

/** Wide, shallow drawers for flat maps. */
export const mapDrawers = {
  width: 48,
  draw({ rect }, x, floor) {
    rect(x, floor - 34, 48, 34, WOOD);
    for (let i = 0; i < 6; i++) {
      rect(x + 2, floor - 32 + i * 5, 44, 4, WOOD_LIGHT);
      rect(x + 20, floor - 30 + i * 5, 8, 1, INK);
    }
    rect(x, floor - 35, 48, 2, WOOD_LIGHT);
  },
};

/** A map of the world, over a set of drawers. */
export const wallMap = {
  width: 64,
  draw(brush, x, floor) {
    const { rect, oval } = brush;
    rect(x, floor - 92, 64, 44, WOOD_DARK);
    rect(x + 2, floor - 90, 60, 40, SEA);
    for (const [across, down, radiusX, radiusY] of CONTINENTS) {
      const left = x + across;
      const y = floor - 90 + down;
      oval(left, y, radiusX, Math.floor(radiusY * 0.7), LAND);
      oval(left - 1, y - 1, Math.floor(radiusX * 0.7), Math.floor(radiusY * 0.4), "#d1bb7c");
    }
    for (let i = 10; i < 60; i += 12) rect(x + i, floor - 90, 1, 40, "rgba(60,90,110,.25)");
    mapDrawers.draw(brush, x + 8, floor);
  },
};

export const globe = {
  width: 22,
  draw({ rect, oval }, x, floor) {
    rect(x + 10, floor - 20, 2, 18, WOOD_DARK);
    rect(x + 5, floor - 3, 12, 3, WOOD_DARK);
    oval(x + 11, floor - 29, 10, 10, "#5c9fb0");
    oval(x + 8, floor - 32, 4, 3, LAND);
    oval(x + 14, floor - 26, 4, 4, LAND);
    oval(x + 7, floor - 34, 2, 1, "#bfe3e6");
    for (let angle = -1.4; angle < 1.6; angle += 0.07) {
      rect(x + 11 + Math.cos(angle) * 12, floor - 29 + Math.sin(angle) * 12, 1, 1, "#e0b25c");
    }
  },
};

/** A bin of rolled maps. */
export const mapRolls = {
  width: 26,
  draw({ rect, random, pick }, x, floor) {
    rect(x + 2, floor - 22, 22, 22, WOOD_DARK);
    rect(x + 2, floor - 22, 22, 2, WOOD);
    for (let i = 0; i < 6; i++) {
      rect(x + 4 + i * 3.2, floor - 34 - random(12), 3, 24, pick([PAPER, "#e6d3a8", "#cfe0dc"]));
    }
    rect(x + 2, floor - 14, 22, 2, WOOD);
  },
};

/** Rhode Island, with a pin in Providence. */
export const rhodeIslandMap = {
  width: 60,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 94, 48, 52, WOOD_DARK);
    rect(x + 2, floor - 92, 44, 48, SEA);
    for (let i = 0; i < 40; i++) {
      const y = floor - 88 + i;
      const coast = i > 28 ? (i - 28) * 0.9 : 0; // the state narrows toward the sea
      rect(x + 9, y, 22 + Math.sin(i / 6) * 3 - coast, 1, "#e0c177");
      if (i > 14) rect(x + 23 + Math.sin(i / 3) * 2, y, 5, 1, SEA); // the bay
    }
    rect(x + 27, floor - 77, 2, 2, "#c8202f");
    paintTable(brush, x + 4, floor, 44);
    paintStandingStudent(brush, x + 54, floor);
  },
};
