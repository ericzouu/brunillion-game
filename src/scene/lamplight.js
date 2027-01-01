// The building is a little dim, with a warm pool of light around Bruno.

import { createCanvas, fillOval } from "../lib/canvas.js";
import { addGlow, paintGlow } from "./glow.js";

const SHADE = "rgba(22,10,18,.07)";
const REACH = 230; // how far his light goes
const SIZE = (REACH + 1) * 2;

export class Lamplight {
  #shade = paintShade();
  #warmth = paintGlow(
    [104, 80, 58, 38].map((radius) => [radius, radius]),
    "rgba(255,170,70,.0035)",
  );

  /**
   * @param {number} x the middle of the light
   * @param {number} y
   * @param {number} roof how far down the screen the roof is. It's only dim below that
   */
  draw(context, x, y, roof) {
    const { width, height } = context.canvas;
    const left = x - REACH;
    const top = y - REACH;

    context.save();
    context.beginPath();
    context.rect(0, Math.max(0, roof), width, height);
    context.clip();
    context.drawImage(this.#shade, left, top, SIZE, SIZE);
    // the same shade everywhere the picture doesn't reach
    context.fillStyle = SHADE;
    context.fillRect(0, 0, width, top);
    context.fillRect(0, top + SIZE, width, height - top - SIZE);
    context.fillRect(0, top, left, SIZE);
    context.fillRect(left + SIZE, top, width - left - SIZE, SIZE);
    context.restore();

    addGlow(context, this.#warmth, x, y);
  }
}

/**
 * A square of shade where each circle takes some away, until there's hardly any left in the middle. It's painted at
 * half its size. It's too soft for that to show.
 */
function paintShade() {
  const picture = createCanvas(SIZE / 2, SIZE / 2);
  const context = picture.getContext("2d");
  context.fillStyle = SHADE;
  context.fillRect(0, 0, SIZE / 2, SIZE / 2);
  context.globalCompositeOperation = "destination-out";
  for (const radius of [REACH / 2, 100, 86, 73, 61, 50, 40, 31]) {
    fillOval(context, REACH / 2, REACH / 2, radius, radius, "rgba(0,0,0,.21)");
  }
  return picture;
}
