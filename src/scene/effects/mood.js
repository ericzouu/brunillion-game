// Light over the whole screen: streaks at speed, darkness closing in around a deep answer, a glow around the
// elevator, the lights going down behind a result, and a flash for the best answer.

import { TIERS } from "../../config.js";
import { reducedMotion } from "../../environment.js";
import { fillOval } from "../../lib/canvas.js";

/** How dark it gets around a ride once it has passed each tier's line. */
const DARKNESS = [0, 0.12, 0.4, 0.68, 0.5];

export class Mood {
  /** How far the lights are down behind a result, from 0 to 1. */
  dusk = 0;

  #darkness = 0;
  #reached = -1; // the rarest tier the ride has passed
  #flash = 0; // how bright it is this frame, from 0 to 1
  #flashLeft = 0;

  /** Fills the screen with gold for a moment. */
  flash() {
    if (!reducedMotion) this.#flashLeft = 1;
  }

  /**
   * @param {number} reached the rarest tier the ride has passed, or -1
   * @param {boolean} isShowingResult
   */
  update(dt, reached, isShowingResult) {
    this.#reached = reached;
    const darkness = DARKNESS[Math.max(0, reached)];
    this.#darkness += (darkness - this.#darkness) * Math.min(1, dt * 3);
    const dusk = isShowingResult ? 1 : 0;
    this.dusk += (dusk - this.dusk) * Math.min(1, dt * (isShowingResult ? 11 : 4));
    this.#flash = this.#flashLeft;
    this.#flashLeft = Math.max(0, this.#flashLeft - dt * 1.4);
  }

  /**
   * Draws everything that goes behind the particles.
   * @param {number} x the elevator's middle, on screen
   * @param {number} y its floor
   * @param {number} speed how fast it's falling
   */
  drawBehind(context, x, y, speed, now) {
    if (speed > 70 && !reducedMotion) drawStreaks(context, speed, now);
    if (this.#darkness > 0.01) drawDarkness(context, x, y - 40, this.#darkness);
    if (this.#reached > 0) drawGlow(context, x, y - 56, this.#reached, now);
    if (this.dusk > 0.01) cover(context, `rgba(5,19,18,${this.dusk * 0.9})`);
  }

  drawInFront(context) {
    if (this.#flash > 0) cover(context, `rgba(255,214,110,${this.#flash * 0.4})`);
  }
}

function cover(context, fill) {
  context.fillStyle = fill;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}

/** Thin lines rushing up past him, brighter in the shaft. */
function drawStreaks(context, speed, now) {
  const { width, height } = context.canvas;
  const count = Math.trunc(Math.min(26, speed / 14));
  for (let i = 0; i < count; i++) {
    const x = (i * 97 + 13) % width;
    const length = 8 + speed * (0.1 + (i % 4) * 0.03);
    const risen = (now * (0.35 + (i % 5) * 0.09) + i * 61) % (height + length);
    const isInShaft = Math.abs(x - width / 2) < 34;
    const strength = Math.min(0.3, speed / 900) * (isInShaft ? 1.6 : 0.6);
    context.fillStyle = `rgba(255,240,205,${strength})`;
    context.fillRect(x, Math.trunc(height - risen), 1, Math.trunc(length));
  }
}

function drawDarkness(context, x, y, darkness) {
  const { width, height } = context.canvas;
  const edge = Math.min(1, darkness * 1.35);
  const gradient = context.createRadialGradient(x, y, 50, x, y, Math.max(width, height) * 0.6);
  gradient.addColorStop(0, "rgba(14,6,14,0)");
  gradient.addColorStop(1, `rgba(14,6,14,${edge})`);
  cover(context, gradient);
}

function drawGlow(context, x, y, tier, now) {
  const alpha = Math.round(7.4 + tier * 2.4 + Math.sin(now / 200) * 2);
  const color = TIERS[tier].color + alpha.toString(16).padStart(2, "0");
  context.globalCompositeOperation = "lighter";
  for (const radius of [40, 64, 92, 124]) {
    fillOval(context, x, y, radius + (tier + 1) * 8, Math.trunc(radius * 0.7), color);
  }
  context.globalCompositeOperation = "source-over";
}
