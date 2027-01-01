// Bruno out of the elevator. He glides to wherever he's needed, bobbing as he goes, and leans into it when he moves.
// He has a canvas of his own, in front of the scene and the answer bar.

import { BEAR_SIZE, bearPicture } from "../art/bear.js";
import { reducedMotion } from "../environment.js";
import { IN_MEMORY } from "../lib/canvas.js";
import { SCALE } from "../lib/layout.js";
import { clamp } from "../lib/numbers.js";

/** He looks like he's on his way somewhere above this speed, in art pixels a second. */
const MOVING = 14;
const STEPS = [-1, 0, 1, 0];

export class Bruno {
  /** His middle, across the screen and down from the roof. */
  x = 0;
  y = 0;

  isDressed = true;

  /** Large, and hopping: for the moment before his clothes come off. */
  isShowingOff = false;

  #layer;
  #picture = null; // what's on his layer now
  #isPlaced = false;
  #velocityX = 0;
  #velocityY = 0;
  #facesLeft = false;
  #bob = 0;
  #size = 1;
  #lean = 0; // in degrees
  #wavesUntil = 0;
  #strainsUntil = 0;

  constructor(canvas) {
    this.#layer = canvas.getContext("2d", IN_MEMORY);
  }

  /** Where he looks like he is, with his bobbing. */
  get bobbingY() {
    return this.y - this.#bob;
  }

  /** Behind his head, where the donut is when he waves it. */
  get donutX() {
    return this.x + (this.#facesLeft ? 10 : -10);
  }

  /** Goes straight to his next spot instead of gliding there. */
  cut() {
    this.#isPlaced = false;
  }

  /** Waves his donut. @param {number} duration in ms */
  wave(duration) {
    this.#wavesUntil = performance.now() + duration;
  }

  /** Trembles with effort. @param {number} duration in ms */
  strain(duration) {
    this.#strainsUntil = performance.now() + duration;
  }

  stopWaving() {
    this.#wavesUntil = 0;
  }

  isWaving(now) {
    return !reducedMotion && now < this.#wavesUntil;
  }

  /** On his way somewhere, waving or showing off, and not only floating. */
  isBusy(now) {
    return this.#isMoving || this.isWaving(now) || this.isShowingOff;
  }

  get #isMoving() {
    return Math.hypot(this.#velocityX, this.#velocityY) > MOVING;
  }

  distanceTo(x, y) {
    return Math.hypot(x - this.x, y - this.y);
  }

  /**
   * Moves him toward his spot.
   * @param {object} spot
   * @param {number} spot.x
   * @param {number} spot.y
   * @param {number} spot.eagerness how quickly he gets there
   * @param {boolean} spot.isOutside he stands on the lawn, and floats everywhere else
   * @param {boolean} spot.isRiding he's on his way into the elevator, or in it
   * @param {boolean} spot.isInside he's in it
   * @param {number} screenWidth in art pixels
   */
  update(now, dt, spot, screenWidth) {
    this.#move(dt, spot);

    if (Math.abs(this.#velocityX) > 10) this.#facesLeft = this.#velocityX < 0;
    else this.#facesLeft = !spot.isOutside && this.x > screenWidth * 0.55; // toward the middle

    this.#bob = this.#bobAt(now, spot);

    const size = this.#sizeFor(spot);
    this.#size += (size - this.#size) * Math.min(1, dt * 8);
    this.#lean += (this.#leanFor() - this.#lean) * (reducedMotion ? 1 : Math.min(1, dt * 7));
  }

  #move(dt, { x, y, eagerness }) {
    if (!this.#isPlaced || reducedMotion) {
      this.x = x;
      this.y = y;
      this.#isPlaced = true;
    }
    const share = 1 - Math.exp(-dt * eagerness);
    const moveX = (x - this.x) * share;
    const moveY = (y - this.y) * share;
    this.x += moveX;
    this.y += moveY;
    if (dt > 0) {
      this.#velocityX = moveX / dt;
      this.#velocityY = moveY / dt;
    }
  }

  #bobAt(now, { isOutside, isInside }) {
    if (reducedMotion || isInside) return 0;
    if (!isOutside) return Math.sin(now / 440) * 3.4 + Math.sin(now / 1130) * 2.2; // two waves, so it never quite repeats
    if (!this.isShowingOff) return 2 + Math.sin(now / 480) * 2;
    return 10 + (now < this.#strainsUntil ? 0 : Math.abs(Math.sin(now / 150)) * 14);
  }

  #sizeFor({ isRiding }) {
    if (isRiding) return 0.88;
    return this.isShowingOff ? 1.7 : 1;
  }

  /** He leans the way he's heading. */
  #leanFor() {
    if (!this.#isMoving) return 0;
    const heading = Math.atan2(this.#velocityY, Math.abs(this.#velocityX) + 1) * 57; // in degrees
    return clamp(heading, -30, 50);
  }

  /** Shows him on his layer. */
  draw(now, camera, isVisible) {
    const { style } = this.#layer.canvas;
    style.visibility = isVisible ? "visible" : "hidden";
    if (!isVisible) return;

    this.#show(this.#pose(now));
    const tremble = now < this.#strainsUntil ? Math.sin(now / 18) * 2 : 0;
    const left = (this.x - BEAR_SIZE / 2 + camera.shakeX + tremble) * SCALE;
    const top = (this.bobbingY - BEAR_SIZE / 2 - 11 - camera.y) * SCALE;
    style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px) scale(${this.#size.toFixed(3)})`;
  }

  #pose(now) {
    const isMoving = this.#isMoving;
    const stride = STEPS[Math.trunc(now / 90) % STEPS.length];
    const chest = Math.sin(now / 560) > 0 ? 1 : 0;
    const swing = Math.trunc(now / 110) % 2 ? 1 : -1;
    return {
      pitch: Math.round(this.#lean / 10) * 10, // in steps, so there are few poses to paint
      step: isMoving && !reducedMotion ? stride : 0,
      breath: isMoving || reducedMotion ? 0 : chest,
      blink: !reducedMotion && now % 4100 < 130,
      flip: this.#facesLeft,
      wave: this.isWaving(now) ? swing : 0,
      dressed: this.isDressed,
    };
  }

  #show(pose) {
    const picture = bearPicture(pose);
    if (picture === this.#picture) return;
    this.#layer.clearRect(0, 0, BEAR_SIZE, BEAR_SIZE);
    this.#layer.drawImage(picture, 0, 0);
    this.#picture = picture;
  }
}
