// The ways a floor's walls can be finished. Each one paints over the plain color.
// `bounds` is the room: { left, right, width, center, top }.

import { FLOOR_HEIGHT } from "../../core/building.js";
import { CONCRETE } from "./materials.js";

const CEILING = 13; // the ceiling and its shadow, above the wall
const WALL_HEIGHT = FLOOR_HEIGHT - CEILING;

/** Poured concrete, with the marks of the boards it was cast in. */
export function concrete({ rect }, { left, right, top }) {
  for (let x = left; x < right; x += 9) {
    rect(x, top + CEILING, 1, WALL_HEIGHT, "rgba(50,25,10,.13)");
    rect(x + 1, top + CEILING, 1, WALL_HEIGHT, "rgba(255,240,210,.1)");
  }
  for (let x = left + 14; x < right; x += 45) {
    rect(x, top + 32, 2, 2, "rgba(40,20,10,.22)");
    rect(x, top + 92, 2, 2, "rgba(40,20,10,.22)");
  }
}

export function stripes({ rect }, { left, top, width }) {
  rect(left, top + 84, width, 3, "#8a3a3e");
  rect(left, top + 89, width, 1, "#8a3a3e");
}

export function cinderBlocks({ rect }, { left, right, top, width }) {
  for (let y = CEILING; y < FLOOR_HEIGHT; y += 12) {
    rect(left, top + y, width, 1, "rgba(40,25,20,.13)");
    for (let x = left + (y % 24 > 12 ? 0 : 12); x < right; x += 24) {
      rect(x, top + y, 1, 12, "rgba(40,25,20,.11)");
    }
  }
}

/** Wood paneling as high as a table. */
export function wainscot({ rect }, { left, right, top, width }) {
  rect(left, top + 80, width, 40, "#9a6c40");
  rect(left, top + 79, width, 2, "#d0a064");
  for (let x = left + 6; x < right; x += 26) {
    rect(x, top + 86, 20, 26, "#8a5c34");
    rect(x, top + 86, 20, 1, "#6b4426");
    rect(x, top + 111, 20, 1, "#b98850");
  }
}

export function twoTone({ rect }, { left, top, width }) {
  rect(left, top + 76, width, 44, "#5fa38c");
  rect(left, top + 75, width, 1, "#dfe6d4");
}

export function squarePanels({ rect }, { left, right, top }) {
  for (let x = left + 5; x < right; x += 32) {
    for (let y = top + 18; y < top + 110; y += 32) {
      rect(x, y, 29, 29, "rgba(255,255,255,.05)");
      rect(x, y + 28, 29, 1, "rgba(20,15,40,.2)");
      rect(x + 28, y, 1, 29, "rgba(20,15,40,.16)");
    }
  }
}

/** White tiles, with a yellow and black border near the floor. */
export function tiles({ rect }, { left, right, top, width }) {
  for (let y = CEILING; y < FLOOR_HEIGHT; y += 10) {
    rect(left, top + y, width, 1, "rgba(255,255,255,.22)");
  }
  for (let x = left; x < right; x += 10) {
    rect(x, top + CEILING, 1, WALL_HEIGHT, "rgba(255,255,255,.16)");
  }
  for (let x = left; x < right; x += 12) {
    rect(x, top + 112, 6, 5, "#e8b23a");
    rect(x + 6, top + 112, 6, 5, "#3d3e4a");
  }
}

export function bricks({ rect, random }, { left, top, width }) {
  rect(left, top + CEILING, width, WALL_HEIGHT, "#8d5240"); // the mortar
  for (let y = 0; y < WALL_HEIGHT; y += 5) {
    for (let x = y % 10 ? -6 : 0; x < width; x += 12) {
      const start = Math.max(left, left + x);
      const brickWidth = Math.min(11, width - x, x + 11);
      const color = random() > 0.75 ? "#c27c5e" : "#b06a50";
      rect(start, top + CEILING + y, brickWidth, 4, color);
    }
  }
}

/** Nothing but a yellow baseboard. */
export function yellowBase({ rect }, { left, top, width }) {
  rect(left, top + 106, width, 14, "#f0b81e");
  rect(left, top + 105, width, 1, "#ffe08a");
}

export function woodSlats({ rect }, { left, right, top }) {
  for (let x = left; x < right; x += 7) {
    rect(x, top + CEILING, 5, WALL_HEIGHT, "rgba(170,110,50,.22)");
    rect(x, top + CEILING, 1, WALL_HEIGHT, "rgba(255,235,190,.2)");
  }
}

/** Dark blue with small stars, for the quiet floor. */
export function starryNight({ rect, random }, { left, top, width }) {
  for (let i = 0; i < width / 5; i++) {
    rect(left + random(width), top + 14 + random(70), 1, 1, "rgba(200,205,255,.2)");
  }
  rect(left, top + 92, width, 28, "#2f3566");
  rect(left, top + 91, width, 1, "#7f8ad0");
}

export function chairRail({ rect }, { left, top, width }) {
  rect(left, top + 82, width, 2, "#b99c78");
  rect(left, top + 114, width, 6, "#a98a66");
}

/** The lobby: a slate floor and four concrete columns. */
export function slateAndColumns({ rect }, { left, right, center, top, width }) {
  rect(left, top + 112, width, 8, "#55585f");
  for (let x = left; x < right; x += 22) rect(x, top + 112, 1, 8, "#3d4148");
  for (const offset of [-183, -47, 33, 169]) {
    const x = center + offset;
    rect(x, top + 8, 10, 112, "#b59d87");
    rect(x, top + 8, 2, 112, CONCRETE.light);
    rect(x + 8, top + 8, 2, 112, CONCRETE.dark);
  }
}

/** Pipes along the ceiling, for the basement. */
export function pipes({ rect }, { left, right, top, width }) {
  const runs = [
    { y: 14, height: 6, color: "#b8764a", highlight: "#eab085" },
    { y: 23, height: 4, color: "#7f8d8c", highlight: "#b4c1bd" },
    { y: 30, height: 3, color: "#b3303a", highlight: "#e0606a" },
  ];
  for (const { y, height, color, highlight } of runs) {
    rect(left, top + y, width, height, color);
    rect(left, top + y, width, 1, highlight);
    for (let x = left + 20 + y; x < right; x += 70) {
      rect(x, top + y - 1, 5, height + 2, highlight); // where two pipes join
    }
  }
  rect(left, top + 88, width, 32, "#a5532f");
  rect(left, top + 87, width, 1, "#f0a070");
}
