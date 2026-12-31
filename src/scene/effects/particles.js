// Things that fly around for a second or two. Distances are in art pixels and times in seconds.

import { clamp } from "../../lib/numbers.js";

/** A square of color, or a picture, that moves and falls until its life runs out. */
export class Particle {
  constructor({
    x,
    y,
    vx = 0,
    vy = 0,
    gravity = 0,
    life,
    size = 1,
    color = "",
    picture = null,
    twinkle = 0,
  }) {
    Object.assign(this, { x, y, vx, vy, gravity, life, size, color, picture, twinkle });
  }

  update(dt) {
    this.life -= dt;
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  draw(context, cameraY, now) {
    const glint = this.twinkle ? 0.5 + 0.5 * Math.sin(now / 160 + this.twinkle) : 1;
    context.globalAlpha = fade(this.life) * glint;
    const x = Math.trunc(this.x);
    const y = Math.trunc(this.y) - cameraY;
    if (this.picture) {
      context.drawImage(this.picture, x, y);
    } else {
      context.fillStyle = this.color;
      context.fillRect(x, y, this.size, this.size);
    }
  }
}

/** A dotted ring that grows, after a delay. */
export class Ring {
  constructor({ x, y, speed, delay, life, color }) {
    Object.assign(this, { x, y, speed, delay, life, color, radius: 8, isWaiting: true });
  }

  update(dt) {
    this.isWaiting = this.delay > 0;
    if (this.isWaiting) {
      this.delay -= dt;
      return;
    }
    this.life -= dt;
    this.radius += this.speed * dt;
  }

  draw(context, cameraY) {
    if (this.isWaiting) return;
    context.globalAlpha = fade(this.life);
    context.fillStyle = this.color;
    for (let angle = 0; angle < 6.28; angle += 2.2 / this.radius) {
      const x = Math.trunc(this.x + Math.cos(angle) * this.radius);
      const y = Math.trunc(this.y + Math.sin(angle) * this.radius);
      context.fillRect(x, y - cameraY, 2, 2);
    }
  }
}

/** They fade away at the end. */
const fade = (life) => clamp(life * 1.6, 0, 1);
