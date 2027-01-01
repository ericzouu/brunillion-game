// Which part of the scene is on screen. The camera trails whatever it follows: at full speed Bruno sinks down the
// screen, and he floats back up as he slows.

import { reducedMotion } from "../environment.js";

export class Camera {
  /** The depth at the top of the screen. Above the roof it's negative. */
  y = 0;

  /** How far sideways the building is knocked this frame, while it shakes. */
  shakeX = 0;

  /** Whether it's gliding or shaking. */
  isMoving = false;

  #isPlaced = false;
  #shakeLeft = 0; // in 60ths of a second

  /** Goes straight to its next goal instead of gliding there. */
  cut() {
    this.#isPlaced = false;
  }

  /** @param {number} rate how eagerly it catches up with the goal */
  follow(goal, rate, dt) {
    const jumps = !this.#isPlaced || reducedMotion;
    this.y = jumps ? goal : this.y + (goal - this.y) * (1 - Math.exp(-dt * rate));
    this.#isPlaced = true;
    this.isMoving = this.#shakeLeft > 0 || Math.abs(goal - this.y) > 0.5;
  }

  /** @param {number} duration in 60ths of a second */
  shake(duration) {
    if (!reducedMotion) this.#shakeLeft = duration;
  }

  updateShake(dt) {
    const isShaking = this.#shakeLeft > 0;
    this.shakeX = isShaking ? Math.round(Math.random() * 4 - 2) : 0;
    if (isShaking) this.#shakeLeft -= dt * 60;
  }
}
