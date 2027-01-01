// A picture painted one pixel at a time. The pixels are written into memory and put on a canvas in one go at the
// end, because drawing each of them on a canvas takes many times longer.

import { createCanvas } from "../../lib/canvas.js";

const packedColors = new Map();

/** A color like "#c8202f" as the one number that stands for it in the picture's memory. */
function pack(color) {
  if (!packedColors.has(color)) {
    const [red, green, blue] = [1, 3, 5].map((start) =>
      parseInt(color.slice(start, start + 2), 16),
    );
    const bytes = Uint8Array.of(red, green, blue, 255);
    packedColors.set(color, new Uint32Array(bytes.buffer)[0]);
  }
  return packedColors.get(color);
}

export class Pixels {
  #image;
  #colors;

  constructor(width, height) {
    this.width = Math.ceil(width);
    this.height = Math.ceil(height);
    this.#image = new ImageData(this.width, this.height);
    this.#colors = new Uint32Array(this.#image.data.buffer); // one number for each pixel, 0 where it's clear
  }

  put(x, y, color) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.#colors[y * this.width + x] = pack(color);
  }

  fill(left, top, width, height, color) {
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) this.put(x, y, color);
    }
  }

  /** Calls `colorAt(x, y)` for every pixel. It gives the pixel's color, or nothing to leave it as it is. */
  paint(colorAt) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const color = colorAt(x, y);
        if (color) this.put(x, y, color);
      }
    }
  }

  /** Draws a line around everything that's painted so far. */
  outline(color) {
    const before = this.#colors.slice();
    const isPainted = (x, y) => x >= 0 && x < this.width && before[y * this.width + x] > 0;
    this.paint((x, y) => {
      if (isPainted(x, y)) return null;
      const isEdge =
        isPainted(x - 1, y) || isPainted(x + 1, y) || isPainted(x, y - 1) || isPainted(x, y + 1);
      return isEdge ? color : null;
    });
  }

  toCanvas() {
    const canvas = createCanvas(this.width, this.height);
    canvas.getContext("2d").putImageData(this.#image, 0, 0);
    return canvas;
  }
}

/** A number from 0 to 1 that looks random, and is always the same for the same spot. */
export function noise(x, y) {
  const number = Math.sin(x * 12.99 + y * 78.23) * 43758.5;
  return number - Math.floor(number);
}
