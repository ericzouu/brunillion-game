// The Ratty: beige walls with a door, a plank floor, and black chairs behind a round table.

import { createCanvas } from "../../lib/canvas.js";
import { noise } from "./pixels.js";
import { paintTable } from "./table.js";

const PLANKS = ["#a57a55", "#9c724e", "#ad835c", "#956b48", "#a27750"];

/**
 * Everything that never moves.
 * @param {number} width
 * @param {number} height
 * @param {object} table its middle, { x, y }, its { radiusX, radiusY }, and the size of a { donutRadius }
 */
export function paintDiningHall(width, height, table) {
  const picture = createCanvas(width, height);
  const context = picture.getContext("2d");
  const block = (x, y, wide, high, color) => {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), Math.round(wide), Math.round(high));
  };

  const floorY = Math.round(
    Math.max(height * 0.16, Math.min(table.y - table.radiusY - 8, height * 0.36)),
  );
  const doorX = Math.round(width / 2 + width * 0.27);
  paintWall(block, width, floorY, doorX);
  paintDoor(block, doorX, floorY);
  paintFloor(block, width, height, floorY);
  paintShadow(context, table);

  const chairs = width > 260 ? [-0.62, 0, 0.62] : [-0.45, 0.45];
  for (const angle of chairs) {
    const x = table.x + Math.sin(angle) * table.radiusX * 1.05;
    const y = table.y - Math.cos(angle) * table.radiusY * 1.02;
    paintChair(context, x, y, table.donutRadius / 20);
  }

  paintTable(context, table);
  return picture;
}

function paintWall(block, width, floorY, doorX) {
  block(0, 0, width, floorY, "#b5aca0");
  for (let y = 0; y < floorY; y += 2) {
    for (let x = 0; x < width; x += 2) if (noise(x, y) > 0.82) block(x, y, 2, 2, "#b0a69a");
  }

  // panels, except where the door is
  const railY = floorY - Math.round(floorY * 0.27);
  for (let x = -30; x < width; x += 104) {
    const isBesideDoor = x + 88 < doorX - 8 || x > doorX + 46;
    if (isBesideDoor) paintPanel(block, x, 8, 86, railY - 17);
  }

  // the rail, and the board along the floor
  block(0, railY, width, 3, "#e9e4da");
  block(0, railY + 3, width, 1, "#8f8578");
  block(0, floorY - 8, width, 7, "#e4ded3");
  block(0, floorY - 8, width, 1, "#f6f2ea");
  block(0, floorY - 1, width, 1, "#6e6052");
}

/** A raised frame: light lines, each with a dark one a pixel further down and to the right. */
function paintPanel(block, left, top, width, height) {
  for (const [shift, color] of [
    [0, "#cdc5b9"],
    [1, "#9a9084"],
  ]) {
    const [x, y] = [left + shift, top + shift];
    block(x, y, width, 1, color);
    block(x, y + height, width, 1, color);
    block(x, y, 1, height, color);
    block(x + width, y, 1, height, color);
  }
}

/** It stands open, with light behind it and an exit sign above it. */
function paintDoor(block, x, floorY) {
  const top = Math.max(4, floorY - 78);
  const height = floorY - top;
  block(x - 4, top - 4, 46, height + 4, "#ece7de");
  block(x, top, 38, height, "#ffe9b8");
  for (let i = 0; i < 6; i++) block(x + 3, top + height * 0.45 + i * 5, 14, 1, "#e2b676");

  block(x + 17, top - 1, 22, height + 2, "#1d3140");
  block(x + 17, top - 1, 1, height + 2, "#0f1d28");
  block(x + 25, top + 11, 6, 13, "#9fc0c4"); // its window
  block(x + 26, top + 10, 4, 15, "#9fc0c4");
  block(x + 20, top + height * 0.5, 1, 9, "#c4ad7d");

  const hasRoomForSign = top > 16;
  if (!hasRoomForSign) return;
  block(x + 9, top - 15, 20, 8, "#f1ece2");
  block(x + 11, top - 13, 16, 4, "#c8202f");
  for (const letter of [13, 17, 22]) block(x + letter, top - 12, 2, 2, "#f1ece2");
}

/** Planks, which get wider toward us. */
function paintFloor(block, width, height, floorY) {
  for (let y = floorY, row = 0; y < height; row++) {
    const plankHeight = 5 + Math.floor(((y - floorY) / (height - floorY)) * 9);
    let x = -Math.floor(noise(row, 3) * 90);
    while (x < width) {
      const length = 60 + noise(x, row) * 80;
      block(x, y, length, plankHeight, PLANKS[Math.floor(noise(row * 7, x) * PLANKS.length)]);
      for (let i = 0; i < 5; i++) {
        const grainX = x + noise(i, x + row) * length;
        const grainY = y + 1 + Math.floor(noise(x, i + row) * (plankHeight - 1));
        block(grainX, grainY, 8 + noise(grainX, i) * 20, 1, i % 2 ? "#8c6340" : "#b58c64");
      }
      block(x + length - 1, y, 1, plankHeight, "#7a5536");
      x += length;
    }
    block(0, y + plankHeight - 1, width, 1, "#805a3a");
    y += plankHeight;
  }
}

function paintShadow(context, { x, y, radiusX, radiusY }) {
  context.globalAlpha = 0.34;
  context.fillStyle = "#2b130a";
  context.beginPath();
  const top = y + radiusY * 0.34 + 14;
  context.ellipse(x + 4, top, radiusX * 1.03, radiusY * 1.02, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
}

/** @param {number} scale 1 is 56 pixels tall */
function paintChair(context, x, y, scale) {
  const block = (left, top, width, height, color) => {
    const wide = Math.max(1, Math.round(width * scale));
    const high = Math.max(1, Math.round(height * scale));
    context.fillStyle = color;
    context.fillRect(Math.round(x + left * scale), Math.round(y + top * scale), wide, high);
  };
  for (const post of [-15, 12]) {
    block(post, -46, 3, 56, "#1c1a1d");
    block(post, -46, 1, 56, "#45414a");
  }
  for (let bar = 0; bar < 4; bar++) {
    block(-13, -44 + bar * 10, 26, 5, "#232025");
    block(-13, -44 + bar * 10, 26, 1, "#4d4853");
  }
}
