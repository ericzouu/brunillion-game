// A figure made of round parts in three dimensions, which can be painted from any side.
//
// A place on it is [x, y, forward]: to the side, down, and out of its front. A size is the same three, from the
// middle of the part to its edge.

import { noise } from "./pixels.js";

const TILT = 0.3; // we look down at it a little

/** How far down in its picture the middle of a figure is, where 1 is the bottom. */
export const MIDDLE = 0.54;

export class Figure {
  #picture;
  #scale;
  #cos;
  #sin;
  #parts = []; // { nearness, draw }

  /**
   * @param {Pixels} picture
   * @param {number} scale how many pixels long 1 is
   * @param {number} turn which way it faces, in radians. 0 is toward us, and a quarter turn is to the right
   */
  constructor(picture, scale, turn) {
    this.#picture = picture;
    this.#scale = scale;
    this.#cos = Math.cos(turn);
    this.#sin = Math.sin(turn);
  }

  /** Where a place is in the picture, and how near it is to us. */
  #see([x, y, forward]) {
    const toward = forward * this.#cos - x * this.#sin;
    return {
      x: this.#picture.width / 2 + (x * this.#cos + forward * this.#sin) * this.#scale,
      y: this.#picture.height * MIDDLE + (y + toward * TILT) * this.#scale,
      nearness: toward - y * 0.3,
    };
  }

  /** Nearer parts cover the ones behind them. A `lift` brings a part further to the front than it really is. */
  #add(place, lift, draw) {
    const spot = this.#see(place);
    this.#parts.push({ nearness: spot.nearness + lift, draw: () => draw(spot) });
  }

  /** How wide something looks from here. */
  #widthOf([x, , forward]) {
    return Math.sqrt((x * this.#cos) ** 2 + (forward * this.#sin) ** 2) * this.#scale;
  }

  #heightOf([x, y, forward]) {
    const depth = (forward * this.#cos) ** 2 + (x * this.#sin) ** 2;
    return Math.sqrt(y * y + depth * TILT * TILT * 0.6) * this.#scale;
  }

  /** Paints every pixel of an oval. `colorAt` gets how far it is from the middle, from -1 to 1. */
  #paintOval(spot, width, height, colorAt) {
    for (let y = Math.ceil(spot.y - height); y <= spot.y + height; y++) {
      for (let x = Math.ceil(spot.x - width); x <= spot.x + width; x++) {
        const across = (x - spot.x) / width;
        const down = (y - spot.y) / height;
        const out = across * across + down * down;
        if (out <= 1) this.#picture.put(x, y, colorAt(across, down, out, x, y));
      }
    }
  }

  /**
   * A round, furry part, lit from the top left.
   * @param place its middle
   * @param size
   * @param {object} look
   * @param {string[]} look.colors from light to dark
   * @param {number} [look.shade] makes it darker, in steps from one color to the next
   * @param {number} [look.lift]
   */
  ball(place, size, { colors, shade = 0, lift = 0 }) {
    const hasManyColors = colors.length > 5;
    this.#add(place, lift, (spot) => {
      const colorAt = (across, down, out, x, y) => {
        const light = -across * 0.34 - down * 0.62 + Math.sqrt(1 - out) * 0.62;
        const fur = noise(Math.round((x - spot.x) / 2), Math.round(y - spot.y)) - 0.5;
        let step = (1 - light) * (hasManyColors ? 5.2 : 3.4) + fur * 0.468 + shade - 0.2;
        const isUnderside = out > 0.72 && across * 0.5 + down > 0.1;
        if (isUnderside) step += hasManyColors ? 1.4 : 0.8;
        return colors[Math.max(0, Math.min(colors.length - 1, Math.floor(step)))];
      };
      this.#paintOval(spot, this.#widthOf(size), this.#heightOf(size), colorAt);
    });
  }

  /** An oval without any shading. With a second color, that one is its rim. */
  patch(place, size, { color, rim = color, lift = 0 }) {
    this.#add(place, lift, (spot) => {
      const width = Math.max(0.6, this.#widthOf(size));
      const colorAt = (across, down) => (across ** 2 + down ** 2 > 0.66 ? rim : color);
      this.#paintOval(spot, width, size[1] * this.#scale, colorAt);
    });
  }

  /** A flat block, like a tooth. It always faces us. */
  block(place, [width, height], { color, lift = 0 }) {
    this.#add(place, lift, (spot) => {
      const wide = Math.max(1, Math.round(width * this.#scale));
      const high = Math.max(1, Math.round(height * this.#scale));
      const left = Math.round(spot.x - wide / 2);
      const top = Math.round(spot.y - high / 2);
      this.#picture.fill(left, top, wide, high, color);
    });
  }

  /** A hair: single pixels in a row, as [place, color] pairs. `place` decides what it covers. */
  hair(place, pixels, { lift }) {
    this.#add(place, lift, () => {
      for (const [where, color] of pixels) {
        const { x, y } = this.#see(where);
        this.#picture.put(Math.round(x), Math.round(y), color);
      }
    });
  }

  /** Paints all of it, from the back to the front. */
  paint() {
    this.#parts.sort((one, other) => one.nearness - other.nearness);
    for (const { draw } of this.#parts) draw();
  }
}
