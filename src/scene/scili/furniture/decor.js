// Small things that could be on any floor.

import { write } from "../lettering.js";
import { INK, PAPER, WOOD_DARK } from "../materials.js";
import { paintStandingStudent } from "./parts.js";

const POT = "#c97a4a";
const POT_RIM = "#e0945f";
const LEAF = { base: "#4b7a3c", light: "#6a9a4c", dark: "#39612f" };

export const plant = {
  width: 18,
  draw({ rect, oval, pick }, x, floor) {
    rect(x + 4, floor - 12, 10, 12, POT);
    rect(x + 3, floor - 14, 12, 3, POT_RIM);
    for (let i = 0; i < 9; i++) {
      const leafX = x + 9 + Math.cos(i) * 7;
      const leafY = floor - 25 + Math.sin(i * 2.3) * 9;
      oval(leafX, leafY, 3, 4, pick([LEAF.base, LEAF.light, LEAF.dark]));
    }
  },
};

export const hangingPlant = {
  width: 20,
  draw({ rect, oval, random, pick }, x, floor) {
    rect(x + 9, floor - 112, 1, 14, INK);
    rect(x + 4, floor - 99, 12, 7, POT);
    rect(x + 3, floor - 100, 14, 2, POT_RIM);
    for (let i = 0; i < 10; i++) {
      const leafX = x + 2 + random(16);
      oval(leafX, floor - 101 + random(4), 3, 2, pick([LEAF.base, LEAF.light]));
      if (i < 5) rect(leafX, floor - 92, 1, 6 + random(16), LEAF.base); // trailing down
    }
  },
};

export const rug = (width, color, pattern) => ({
  width,
  draw({ rect }, x, floor) {
    rect(x, floor - 3, width, 3, color);
    for (let i = 2; i < width - 2; i += 6) rect(x + i, floor - 2, 3, 1, pattern);
  },
});

export const backpack = (color) => ({
  width: 14,
  draw({ rect, oval }, x, floor) {
    oval(x + 7, floor - 7, 6, 7, color);
    rect(x + 3, floor - 8, 8, 5, "rgba(0,0,0,.2)");
    rect(x + 5, floor - 16, 4, 2, INK);
    rect(x + 4, floor - 11, 6, 1, "rgba(255,255,255,.35)");
  },
});

export const recyclingBin = {
  width: 12,
  draw({ rect }, x, floor) {
    rect(x, floor - 16, 11, 16, "#4f7f9a");
    rect(x, floor - 17, 11, 2, "#7fb0c8");
    rect(x + 3, floor - 11, 5, 5, PAPER);
    rect(x + 2, floor - 19, 4, 3, PAPER);
  },
};

export const clock = {
  width: 14,
  draw({ rect, oval }, x, floor) {
    oval(x + 7, floor - 92, 7, 7, INK);
    oval(x + 7, floor - 92, 5, 5, PAPER);
    rect(x + 7, floor - 96, 1, 5, INK);
    rect(x + 7, floor - 92, 4, 1, "#b3303a");
  },
};

/** A string of flags. */
export const flags = {
  width: 130,
  draw({ rect }, x, floor) {
    const designs = [
      ["#b3303a", "#fff", "#2f8a57"],
      ["#3f5f9a", "#fff", "#c8303a"],
      ["#e0a22c", "#b3303a", "#e0a22c"],
      ["#fff", "#c8303a", "#fff"],
      ["#2f8a57", "#e0c12c", "#3f5f9a"],
    ];
    for (let i = 0; i < 13; i++) {
      const left = x + i * 10;
      const y = floor - 104 + Math.sin((i / 12) * Math.PI) * 9;
      rect(left, y - 2, 10, 1, INK);
      designs[i % designs.length].forEach((color, stripe) => {
        rect(left + 1 + stripe * 2.6, y, 3, 8, color);
      });
    }
  },
};

/** A picture frame on the wall. */
const framed = (width, height, paintPicture) => ({
  width,
  draw(brush, x, floor) {
    const top = floor - 96;
    brush.rect(x, top, width, height, WOOD_DARK);
    brush.rect(x + 1, top + 1, width - 2, height - 2, PAPER);
    paintPicture(brush, x + 2, top + 2, width - 4, height - 4);
  },
});

export const poster = (background, spot) =>
  framed(26, 34, ({ rect, oval }, x, y, width, height) => {
    rect(x, y, width, height, background);
    oval(x + width / 2, y + height * 0.42, 7, 7, spot);
    rect(x + 3, y + height - 7, width - 6, 2, PAPER);
    rect(x + 5, y + height - 4, width - 10, 1, PAPER);
  });

export const periodicTable = framed(58, 34, ({ rect }, x, y) => {
  const colors = ["#e0a22c", "#b3303a", "#4f8577", "#3f5f86", "#744a78"];
  for (let column = 0; column < 18; column++) {
    for (let row = 0; row < 6; row++) {
      // the top rows are only full at the sides
      const isElement =
        row > 2 || column === 0 || column === 17 || (row > 0 && (column === 1 || column > 11));
      if (!isElement) continue;
      const color = colors[Math.floor(column / 4 + row * 0.4) % colors.length];
      rect(x + column * 3, y + 1 + row * 4.6, 2, 4, color);
    }
  }
});

/** Someone standing about. */
export const student = {
  width: 20,
  draw(brush, x, floor) {
    paintStandingStudent(brush, x + 9, floor);
  },
};

/** A sign asking for quiet, over a floor lamp. */
export const quietSign = {
  width: 40,
  draw(brush, x, floor) {
    const { rect } = brush;
    rect(x, floor - 80, 36, 20, PAPER);
    rect(x, floor - 80, 36, 2, "#b3303a");
    write(brush, "SHH", x + 7, floor - 75, INK, 2);

    rect(x + 16, floor - 50, 2, 50, "#e0b25c");
    rect(x + 11, floor - 2, 12, 2, "#b5812f");
    rect(x + 9, floor - 58, 16, 9, "#f7dfa0");
  },
};
