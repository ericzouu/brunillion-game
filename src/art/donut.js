// The donut: Bruno holds one, trays of them wait in the basement, and they rain down for the best answer.

import { createCanvas } from "../lib/canvas.js";

const SIZE = 11;
const SPRINKLES = [
  [3, 2, "#fff"],
  [7, 2, "#ffe08a"],
  [8, 5, "#7fd8e8"],
  [2, 6, "#ffe08a"],
  [5, 8, "#fff"],
  [7, 8, "#9be08a"],
];

function colorAt(x, y, distance) {
  if (distance > 4.7) return "#a8602c"; // the dough showing around the edge
  if (distance < 2.2) return "#c94f7c"; // the rim of the hole
  if (x + y < 8) return "#ffb3cd"; // icing, lit from the top left
  return x + y > 14 ? "#dd6a96" : "#f58bb0";
}

function paintDonut() {
  const picture = createCanvas(SIZE, SIZE);
  const context = picture.getContext("2d");
  const dot = (x, y, color) => {
    context.fillStyle = color;
    context.fillRect(x, y, 1, 1);
  };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const distance = Math.hypot(x - 5, y - 5);
      if (distance <= 5.4 && distance >= 1.5) dot(x, y, colorAt(x, y, distance));
    }
  }
  for (const [x, y, color] of SPRINKLES) dot(x, y, color);
  return picture;
}

export const DONUT = paintDonut();
