// What's on the table: a plate for every donut, and the napkin holder.

import { Pixels } from "./pixels.js";

export function paintPlate(radius) {
  const radiusY = Math.round(radius * 0.78);
  const middleX = radius + 2;
  const middleY = radiusY + 2;
  const picture = new Pixels(radius * 2 + 5, radiusY * 2 + 6);
  const distance = (x, y) => Math.hypot((x - middleX) / radius, (y - middleY) / radiusY);

  picture.paint((x, y) => {
    const out = distance(x, y);
    if (out > 1) return distance(x, y - 2) <= 1 ? "#a9a7a5" : null; // its thickness
    if (out > 0.93) return "#ffffff";
    if (out > 0.68) return y < middleY ? "#dfe2e4" : "#f4f3ef";
    return out > 0.62 ? "#c3c8cc" : "#eceae5";
  });
  picture.outline("#4a2a18");
  return picture.toCanvas();
}

/** @param {number} size 1 is 40 pixels wide */
export function paintNapkins(size) {
  const picture = new Pixels(40 * size, 34 * size);
  const block = (x, y, width, height, color) => {
    const [left, top] = [x, y].map((length) => Math.round(length * size));
    const [wide, high] = [width, height].map((length) => Math.ceil(length * size));
    picture.fill(left, top, wide, high, color);
  };

  // the napkins sticking out
  block(10, 3, 15, 9, "#c99a68");
  block(12, 1, 11, 4, "#dcb282");
  block(10, 8, 15, 2, "#a97a4b");

  // the black box, with a card on its front
  block(3, 9, 32, 20, "#1f1d21");
  block(3, 9, 32, 2, "#4c4853");
  block(7, 13, 20, 13, "#e9e6de");
  block(10, 15, 14, 1, "#8d887d");
  block(12, 18, 10, 1, "#8d887d");
  block(15, 21, 4, 4, "#c8202f");
  block(16, 22, 2, 2, "#e9e6de");
  block(29, 11, 4, 17, "#8f8a83");

  picture.outline("#120c0e");
  return picture.toCanvas();
}
