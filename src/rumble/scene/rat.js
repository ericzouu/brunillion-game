// What the rat is doing: which way he faces, and how far his mouth is open.

import { reducedMotion } from "../../environment.js";
import { MIDDLE } from "../art/figure.js";
import { ratPicture } from "./pictures.js";

const GLANCES = [0, 0.9, -0.7, 1.6, 0, -1.6]; // the ways he looks around on the menu
const GLANCE_TIME = 1900; // ms

export class Rat {
  #mouth = 0;
  #facing = 0; // in radians. 0 is toward us, and a quarter turn is to the right
  #isBlinking = false;
  #shake = 0; // he trembles when he's about to bite

  /**
   * @param {number} now
   * @param {number} elapsed seconds since the last time
   * @param {object} view
   * @param {number | null} view.target the way to whoever he's after, if there is somebody
   * @param {number} view.hunger how close he is to biting, from 0 to 1
   * @param {Bite | null} view.bite
   * @param {"menu" | "lobby" | "play" | "over"} view.screen
   */
  update(now, elapsed, { target, hunger, bite, screen }) {
    const isBlinkTime = now % 3700 < 130;
    this.#mouth = 0;
    this.#shake = 0;
    this.#isBlinking = isBlinkTime;

    if (bite) {
      this.#mouth = bite.mouthAt(now);
      this.#isBlinking = bite.isChewing(now);
    } else if (target !== null) {
      this.#mouth = 0.04 + hunger * 0.96;
      this.#isBlinking = isBlinkTime && hunger < 0.6;
      if (hunger > 0.7 && !reducedMotion) this.#shake = Math.sin(now / 22) * (hunger - 0.7) * 3;
    } else if (screen === "menu") {
      this.#mouth = (Math.sin(now / 1400) + 1) * 0.45;
    }

    if (target !== null) this.#turnTo(target, elapsed);
    else if (screen === "menu") this.#turnTo(GLANCES[Math.floor(now / GLANCE_TIME) % 6], elapsed);
    else if (screen !== "play") this.#turnTo(0, elapsed);
  }

  /** Turns the short way around. */
  #turnTo(angle, elapsed) {
    const way = Math.atan2(Math.sin(angle - this.#facing), Math.cos(angle - this.#facing));
    this.#facing += reducedMotion ? way : way * Math.min(1, elapsed * 9);
  }

  picture(size, isBreathingIn) {
    return ratPicture({
      size,
      mouth: this.#mouth,
      turn: this.#facing,
      isBlinking: this.#isBlinking,
      isBreathingIn,
    });
  }

  /** Draws him in the middle of the table, and gives back where his mouth is. */
  draw(context, now, { x, y, ratSize: size }) {
    const middleX = x + this.#shake;
    const middleY = y - 6 * size;

    context.globalAlpha = 0.28;
    context.fillStyle = "#2b130a";
    context.beginPath();
    const shadowY = Math.round(middleY + 33 * size);
    context.ellipse(Math.round(middleX), shadowY, 24 * size, 9 * size, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;

    const picture = this.picture(size, Math.sin(now / 700) > 0);
    const left = Math.round(middleX - picture.width / 2);
    context.drawImage(picture, left, Math.round(middleY - picture.height * MIDDLE));

    return {
      x: middleX + Math.sin(this.#facing) * 16 * size,
      y: middleY + (6 + Math.cos(this.#facing) * 5) * size,
    };
  }
}
