// The building is a little dim, with a warm pool of light around Bruno.

import { createCanvas, fillOval } from "../lib/canvas.js";

const SHADE = "rgba(22,10,18,.07)";

export class Lamplight {
  #shadow;

  constructor(width, height) {
    this.#shadow = createCanvas(width, height).getContext("2d");
  }

  /**
   * @param {number} x the middle of the light
   * @param {number} y
   * @param {number} roof how far down the screen the roof is. It's only dim below that
   */
  draw(context, x, y, roof) {
    const { width, height } = this.#shadow.canvas;
    const shadow = this.#shadow;
    shadow.globalCompositeOperation = "source-over";
    shadow.clearRect(0, 0, width, height);
    shadow.fillStyle = SHADE;
    shadow.fillRect(0, Math.max(0, roof), width, height);
    shadow.globalCompositeOperation = "destination-out"; // each circle takes some of the shade away
    for (const radius of [230, 200, 172, 146, 122, 100, 80, 62]) {
      fillOval(shadow, x, y, radius, radius, "rgba(0,0,0,.21)");
    }
    context.drawImage(shadow.canvas, 0, 0);

    context.globalCompositeOperation = "lighter";
    for (const radius of [104, 80, 58, 38]) {
      fillOval(context, x, y, radius, radius, "rgba(255,170,70,.0035)");
    }
    context.globalCompositeOperation = "source-over";
  }
}
