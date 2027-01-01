// Sprinkles that come off the donut while Bruno waves it. They drop faster than the other effects and don't fade.

import { pickAny } from "../../lib/random.js";
import { SPRINKLES } from "./effects.js";

const GRAVITY = 0.22;

export class Crumbs {
  #crumbs = []; // speeds and lives count in 60ths of a second

  get areGone() {
    return this.#crumbs.length === 0;
  }

  clear() {
    this.#crumbs = [];
  }

  drop(x, y) {
    this.#crumbs.push({
      x,
      y,
      vx: Math.random() * 2 - 1,
      vy: -1 - Math.random(),
      life: 40,
      color: pickAny(SPRINKLES),
    });
  }

  update(dt) {
    const ticks = dt * 60; // so they fall at the same speed on any screen
    for (const crumb of this.#crumbs) {
      crumb.life -= ticks;
      crumb.x += crumb.vx * ticks;
      crumb.y += crumb.vy * ticks;
      crumb.vy += GRAVITY * ticks;
    }
    this.#crumbs = this.#crumbs.filter(({ life }) => life > 0);
  }

  draw(context, cameraY) {
    for (const { x, y, color } of this.#crumbs) {
      context.fillStyle = color;
      context.fillRect(Math.trunc(x), Math.trunc(y) - cameraY, 2, 2);
    }
  }
}
