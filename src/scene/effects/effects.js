// Bursts and trails: quiet for a common answer, bigger for a rare one.

import { TORN_JEANS, TORN_SHIRT, JEANS, SHIRT } from "../../art/clothes.js";
import { DONUT } from "../../art/donut.js";
import { TIERS } from "../../config.js";
import { reducedMotion } from "../../environment.js";
import { pickAny, spread } from "../../lib/random.js";
import { Particle, Ring } from "./particles.js";

export const SPRINKLES = ["#f58bb0", "#ffe08a", "#7fd8e8", "#9be08a", "#fff3dc"];

/** How many of each go off when an answer lands, from the most common tier to the rarest. */
const BURSTS = [
  { sparks: 0, rings: 0, motes: 0, donuts: 0 },
  { sparks: 16, rings: 1, motes: 0, donuts: 0 },
  { sparks: 36, rings: 2, motes: 0, donuts: 0 },
  { sparks: 46, rings: 3, motes: 60, donuts: 0 },
  { sparks: 90, rings: 4, motes: 30, donuts: 70 },
];

const random = Math.random;

export class Effects {
  #particles = [];

  get areGone() {
    return this.#particles.length === 0;
  }

  clear() {
    this.#particles = [];
  }

  update(dt) {
    this.#particles = this.#particles.filter(({ life }) => life > 0);
    for (const particle of this.#particles) particle.update(dt);
  }

  draw(context, cameraY, now) {
    for (const particle of this.#particles) particle.draw(context, cameraY, now);
    context.globalAlpha = 1;
  }

  /**
   * An answer has landed.
   * @param {number} tier
   * @param {number} x where Bruno stopped
   * @param {number} y
   * @param view the part of the scene that's on screen: { top, width, height }
   */
  celebrate(tier, x, y, view) {
    if (reducedMotion) return;
    const { color } = TIERS[tier];
    const { sparks, rings, motes, donuts } = BURSTS[tier];
    const anywhere = () => random() * view.width;

    for (let i = 0; i < sparks; i++) {
      const angle = random() * 6.28;
      const speed = 40 + random() * 40 * tier;
      this.#add({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        gravity: 90,
        life: 0.8 + random() * 0.9,
        size: Math.trunc(1 + random() * 2.4),
        color: i % 4 ? color : "#fff3dc",
      });
    }
    for (let i = 0; i < rings; i++) {
      const ring = new Ring({ x, y, speed: 110 + tier * 22, delay: i * 0.16, life: 1.3, color });
      this.#particles.push(ring);
    }
    // small lights that float up slowly
    for (let i = 0; i < motes; i++) {
      this.#add({
        x: anywhere(),
        y: view.top + random() * view.height,
        vx: spread(7),
        vy: -4 - random() * 10,
        life: 1.6 + random() * 1.4,
        size: 2,
        twinkle: random() * 6,
        color,
      });
    }
    // donuts, and then sprinkles, raining from above the screen
    for (let i = 0; i < donuts; i++) {
      this.#add({
        x: anywhere(),
        y: view.top - random() * view.height,
        vx: spread(10),
        vy: 80 + random() * 70,
        gravity: 70,
        life: 2.8,
        picture: DONUT,
      });
    }
    for (let i = 0; i < donuts; i++) {
      this.#add({
        x: anywhere(),
        y: view.top - random() * view.height,
        vx: spread(14),
        vy: 60 + random() * 60,
        gravity: 60,
        life: 2.8,
        size: 2,
        color: SPRINKLES[i % SPRINKLES.length],
      });
    }
  }

  /** The elevator breaks through a tier's line. */
  breakLine(tier, x, y) {
    if (reducedMotion) return;
    for (let i = 0; i < 10 + tier * 5; i++) {
      this.#add({
        x: x + spread(30 + tier * 10),
        y,
        vx: spread(40),
        vy: -30 - random() * (40 + tier * 20),
        gravity: 60,
        life: 0.6 + random() * 0.6,
        size: 1 + Math.trunc(random() * 2),
        color: TIERS[tier].color,
      });
    }
  }

  /** Sprinkles stream up behind the elevator, thicker the faster it falls. */
  trail(tier, x, y, speed, dt) {
    if (reducedMotion) return;
    for (let i = 0; i < 3; i++) {
      if (random() >= (speed / 150) * dt * 60) continue;
      this.#add({
        x: x + spread(30),
        y: y - random() * 70,
        vx: spread(14),
        vy: -18 - random() * 26,
        gravity: -14,
        life: 0.7 + random() * 1.1,
        size: 1 + Math.trunc(random() * 2),
        color: i ? pickAny(SPRINKLES) : TIERS[tier].color,
      });
    }
  }

  /** Off come Bruno's shirt and jeans, in two pieces and a cloud of scraps. */
  scatterClothes(x, y) {
    const flying = { gravity: 190, life: 2.2 };
    this.#add({ picture: TORN_SHIRT, x: x - 12, y: y - 6, vx: -95, vy: -120, ...flying });
    this.#add({ picture: TORN_JEANS, x, y: y + 6, vx: 100, vy: -95, ...flying });
    for (let i = 0; i < 46; i++) {
      const cloth = i % 2 ? SHIRT : JEANS;
      this.#add({
        x: x + spread(12),
        y: y + spread(12),
        vx: spread(130),
        vy: -30 - random() * 120,
        gravity: 170,
        life: 0.9 + random() * 0.8,
        size: Math.trunc(2 + random() * 3),
        color: cloth[Math.trunc(1 + random() * 3)],
      });
    }
  }

  #add(details) {
    this.#particles.push(new Particle(details));
  }
}
