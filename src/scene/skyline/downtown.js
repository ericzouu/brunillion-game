// The farthest layer: hills across the river, downtown Providence and its landmarks.

import { createLayer } from "./layer.js";

const STREET = 60; // how far down the layer the buildings stand
const LIT_WINDOWS = ["#ffd98a", "#ffe9b4", "#f7b96c"];
const TREETOPS = ["#8d5d5c", "#a0665a", "#7c5260", "#b27a5c"];

export function paintDowntown(width, random, pick) {
  const layer = createLayer(width, 96);
  const { rect, oval } = layer;

  // two ridges
  for (let x = 0; x < width; x++) {
    rect(x, STREET - 12 - Math.sin(x / 70) * 4 - Math.sin(x / 23) * 1.5, 1, 60, "#d08f86");
    rect(x, STREET - 7 - Math.sin(x / 41 + 2) * 3, 1, 60, "#b97a80");
  }

  /** An office block. `litShare` is how many of its windows have a light on, from 0 to 1. */
  function building(x, wide, tall, wall, shade, litShare) {
    const side = Math.ceil(wide * 0.28);
    rect(x, STREET - tall, wide, tall + 40, wall);
    rect(x + wide - side, STREET - tall, side, tall + 40, shade);
    rect(x, STREET - tall, wide, 1, "#f3c6a2");
    for (let y = STREET - tall + 3; y < STREET; y += 3) {
      for (let column = x + 2; column < x + wide - 2; column += 2) {
        if (random() < litShare) rect(column, y, 1, 1, pick(LIT_WINDOWS));
      }
    }
  }

  // a row of low buildings all the way across
  let edge = -4;
  while (edge < width) {
    const wide = Math.floor(7 + random(11));
    const tall = Math.floor(4 + random(11));
    building(edge, wide, tall, pick(["#a56c76", "#b0757a", "#955f70"]), "#85546a", 0.18);
    edge += wide + random(3);
  }

  // the tall ones
  const left = Math.trunc(width * 0.16);
  building(left - 30, 13, 19, "#a8707a", "#865468", 0.3);
  building(left - 14, 10, 27, "#b57c7e", "#915e6e", 0.3);
  building(left, 19, 33, "#80536a", "#664058", 0.4);
  paintLantern(layer, left);
  building(left + 24, 24, 42, "#e3b19c", "#c08a88", 0);
  paintBands(layer, left + 24, random);
  building(left + 52, 13, 26, "#c08a86", "#9b6674", 0.35);
  building(left + 68, 17, 18, "#a56c76", "#85546a", 0.3);
  building(left + 88, 10, 23, "#b57c7e", "#915e6e", 0.3);

  paintDome(layer, Math.trunc(width * 0.5));
  paintSteeple(layer, Math.trunc(width * 0.68));

  // treetops along the river
  for (let x = 0; x < width; x += 5) {
    oval(x + random(4), STREET + 4 + random(3), 3 + random(3), 2 + random(2), pick(TREETOPS));
  }
  return layer.picture;
}

/** The stepped top of the tallest old tower, with its lantern lit. */
function paintLantern({ rect, oval }, left) {
  rect(left + 3, STREET - 39, 13, 6, "#80536a");
  rect(left + 12, STREET - 39, 4, 6, "#664058");
  rect(left + 5, STREET - 45, 9, 6, "#8b5d70");
  rect(left + 7, STREET - 50, 5, 5, "#9b6a78");
  rect(left + 8, STREET - 54, 3, 4, "#ffe08f");
  rect(left + 9, STREET - 57, 1, 3, "#664058");
  oval(left + 9, STREET - 52, 4, 4, "rgba(255,224,143,.25)");
}

/** The modern block has bands of windows from one side to the other. */
function paintBands({ rect }, left, random) {
  for (let i = 0; i < 18; i++) rect(left + 1, STREET - 39 + i * 2.3, 16, 1, "#c9958e");
  for (let i = 0; i < 9; i++) {
    rect(left + 2 + random(14), STREET - 37 + Math.floor(random(17)) * 2.3, 2, 1, "#ffe9b4");
  }
}

/** The State House, with its white marble dome. */
function paintDome({ rect, oval }, left) {
  rect(left, STREET - 10, 26, 30, "#f0d2ba");
  oval(left + 13, STREET - 13, 8, 7, "#fbe6d0");
  rect(left + 12, STREET - 24, 2, 5, "#fbe6d0");
  oval(left - 1, STREET - 11, 2, 2, "#fbe6d0");
  oval(left + 27, STREET - 11, 2, 2, "#fbe6d0");
}

/** The First Baptist Church's white steeple. */
function paintSteeple({ rect }, left) {
  rect(left, STREET - 14, 9, 24, "#f6dfc8");
  rect(left + 6, STREET - 14, 3, 24, "#d9b4a4");
  rect(left + 2, STREET - 22, 5, 8, "#f6dfc8");
  rect(left + 3, STREET - 28, 3, 6, "#f6dfc8");
  rect(left + 4, STREET - 40, 1, 12, "#fff0dc");
  rect(left + 3, STREET - 19, 2, 3, "#a56c76");
}
