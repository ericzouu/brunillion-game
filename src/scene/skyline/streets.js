// The nearer layers: streets of College Hill, with gabled houses, brick blocks and trees in turning leaf.

import { createLayer } from "./layer.js";

/**
 * Every length in a street is a multiple of `size`, so a nearer street has a bigger one.
 * Leaves go from dark to light. Walls and roofs are [color, a second color for the shade or the ridges].
 */
export const FAR_STREETS = {
  rows: 9,
  size: 19,
  litShare: 0.5, // of the windows
  leaves: [
    ["#7f4f52", "#9c6052", "#bd7a56", "#dca064"],
    ["#86564a", "#b06c48", "#d08f50", "#f0bc70"],
    ["#56605a", "#6f7c5e", "#8f9a66", "#b9bb78"],
  ],
  walls: [
    ["#bf7563", "#98566a"],
    ["#ecc9a6", "#c39a94"],
    ["#a55a5a", "#82425a"],
    ["#c8b7c4", "#9c8aa6"],
  ],
  roofs: [
    ["#5a6486", "#7480a2"],
    ["#944a54", "#ad5f62"],
    ["#4f6f82", "#6b8d9c"],
  ],
};

export const NEAR_STREETS = {
  rows: 11,
  size: 36,
  litShare: 0.55,
  leaves: [
    ["#5f3540", "#8a4636", "#b5622f", "#dd8c3a"],
    ["#6a3c34", "#a35a2c", "#cf8630", "#f2b748"],
    ["#33463f", "#4a6644", "#6c8a4a", "#9db35c"],
    ["#642f38", "#943a34", "#bf5536", "#e07a48"],
  ],
  walls: [
    ["#a84a3e", "#7f3440"],
    ["#c9755a", "#9b4e50"],
    ["#f0d3ac", "#c29d92"],
    ["#8fa3b4", "#6c7c96"],
  ],
  roofs: [
    ["#42507a", "#5a6a98"],
    ["#84363f", "#a04a4c"],
    ["#3c6274", "#558092"],
  ],
};

/** @param {number} height how much of them shows, from the top */
export function paintStreets(width, height, streets, random, pick) {
  const { rows, size, leaves } = streets;
  const layer = createLayer(width, height);
  const { rect, oval } = layer;

  // the hillside behind them
  for (let x = 0; x < width; x++) {
    rect(x, size * 1.5 + Math.sin(x / (size * 2.1)) * size * 0.16, 1, height, leaves[0][0]);
  }

  for (let row = 0; row < rows; row++) {
    const y = size * 1.6 + row * size * 1.45;
    for (let x = -random(size * 2); x < width; x += size * (1.9 + random(1.7))) {
      if (random() > 0.34) paintHouse(layer, x, y, streets, random, pick);

      const beside = x + size * (1.7 + random(0.8));
      const big = size * (0.42 + random(0.3));
      paintTree(layer, beside, y - size * 0.05, big, pick(leaves), random);
      if (random() > 0.55) {
        const inFront = x + size * random(1.4);
        const small = size * (0.3 + random(0.2));
        paintTree(layer, inFront, y + size * 0.25, small, pick(leaves), random);
      }
    }

    // street lamps
    for (let x = random(40); x < width; x += 50 + random(60)) {
      rect(x, y - size * 0.1, 1, size * 0.5, "#4d3848");
      rect(x - 1, y - size * 0.16, 3, 2, "#ffeeb8");
      oval(x, y - size * 0.12, 4, 4, "rgba(255,226,150,.22)");
    }
  }
  return layer.picture;
}

/** @param y where the ground is */
function paintHouse({ rect }, x, y, { size, litShare, walls, roofs }, random, pick) {
  const wide = Math.floor(size * (1.3 + random(0.9)));
  const tall = Math.floor(size * (0.75 + random(0.3)));
  const roofHeight = Math.floor(size * 0.55);
  const [wall, shade] = pick(walls);
  const [slate, ridge] = pick(roofs);
  const wallTop = y - tall;
  const roofTop = wallTop - roofHeight;

  rect(x, wallTop, wide, tall + size * 0.5, wall);
  rect(x + wide * 0.72, wallTop, wide * 0.28, tall + size * 0.5, shade);

  for (let i = 0; i < roofHeight; i++) {
    const inset = (roofHeight - i) * 0.75;
    const color = i === 0 ? "#f0b48c" : i % 3 ? slate : ridge;
    rect(x - 2 + inset, roofTop + i, wide + 4 - inset * 2, 1, color);
  }
  rect(x - 2, wallTop, wide + 4, 1, "#e9c3a4");

  const chimney = x + wide * (0.2 + random(0.5));
  rect(chimney, roofTop - size * 0.14, size * 0.13, size * 0.4, shade);
  const capHeight = Math.max(1, size * 0.05);
  rect(chimney - 1, roofTop - size * 0.17, size * 0.13 + 2, capHeight, "#e9c3a4");

  const pane = Math.max(1, Math.floor(size * 0.13));
  const gap = Math.max(3, Math.floor(size * 0.3));
  const isDetailed = size > 24; // window frames only show up close
  for (let paneY = wallTop + gap * 0.5; paneY < y - pane; paneY += gap * 1.15) {
    for (let paneX = x + gap * 0.45; paneX < x + wide - pane - 1; paneX += gap) {
      const isLit = random() < litShare;
      if (isDetailed) rect(paneX - 1, paneY - 1, pane + 2, pane * 1.5 + 2, "#e9c3a4");
      rect(paneX, paneY, pane, pane * 1.5, isLit ? "#ffd98a" : "#5a3f58");
      if (isDetailed && isLit) rect(paneX, paneY, pane, 1, "#fff0bf");
    }
  }
}

/** A round tree: a dark base, the body, then clumps of leaves in the sun. */
function paintTree({ rect, oval }, x, y, size, [dark, base, light, glint], random) {
  for (let i = -2; i <= 2; i++) {
    const drop = Math.abs(i) * size * 0.16;
    oval(x + i * size * 0.36, y + drop, size * 0.5, size * 0.46, dark);
  }
  for (let i = -2; i <= 2; i++) {
    const drop = Math.abs(i) * size * 0.16;
    oval(x + i * size * 0.34 - 1, y - size * 0.12 + drop, size * 0.42, size * 0.36, base);
  }
  for (let i = 0; i < 4; i++) {
    const clumpX = x - size * 0.5 + random(size * 0.9);
    const clumpY = y - size * 0.4 + random(size * 0.4);
    oval(clumpX, clumpY, size * 0.2, size * 0.15, light);
  }
  for (let i = 0; i < size * 1.3; i++) {
    const leafX = x - size * 0.85 + random(size * 1.6);
    const leafY = y - size * 0.5 + random(size * 0.9);
    const leafWidth = 1 + random(2);
    rect(leafX, leafY, leafWidth, 1, [dark, light, glint][Math.floor(random(3))]);
  }
}
