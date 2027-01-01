// Everything behind the page: the campus on the title screen, and the SciLi, its elevator and Bruno during a run.
// Each frame moves everything first, and then paints it in layers from back to front.

import { TIERS } from "../config.js";
import { reducedMotion } from "../environment.js";
import { isWide, SCALE } from "../lib/layout.js";
import { clamp } from "../lib/numbers.js";
import { Bruno } from "./bruno.js";
import { drawCampus, drawCampusFromInside, MOST_SKY, paintCampus } from "./campus/campus.js";
import { Camera } from "./camera.js";
import { Crumbs } from "./effects/crumbs.js";
import { Effects } from "./effects/effects.js";
import { Mood } from "./effects/mood.js";
import { paintElevatorCar } from "./elevator-car.js";
import { Elevator } from "./elevator.js";
import { Lamplight } from "./lamplight.js";
import { drawTower, paintTower } from "./scili/tower.js";
import { Skyline } from "./skyline/skyline.js";

/** How far down the screen the elevator's floor settles, and where it's aimed during a ride. */
const eyeLevel = () => (isWide() ? 0.78 : 0.74);
const RIDING_LEVEL = 0.68;

/** How far down a window of this height the sky meets the land. */
const horizonIn = (height) => Math.max(1, Math.trunc(height * eyeLevel() - 70));

export class Scene {
  /**
   * While Bruno only floats and nothing flies around, hardly anything in the scene moves faster than 30 of its pixels
   * a second. So it doesn't have to be drawn more often than that.
   */
  isCalm = false;

  #art; // the drawing context of the canvas
  #camera = new Camera();
  #elevator = new Elevator();
  #bruno;
  #crumbs = new Crumbs();
  #effects = new Effects();
  #mood = new Mood();

  // The scenery, and the window it was painted for. Only the campus is there before a run starts.
  #campus;
  #skyline;
  #tower;
  #lamplight;
  #painted = { width: 0, height: 0, wide: false };

  #onPass = () => {};

  /**
   * @param {HTMLCanvasElement} canvas fills the window
   * @param {HTMLCanvasElement} brunoCanvas Bruno's own layer
   */
  constructor(canvas, brunoCanvas) {
    this.#art = canvas.getContext("2d", { alpha: false }); // it covers everything behind it
    this.#bruno = new Bruno(brunoCanvas);
  }

  /** How far down the building Bruno is. */
  get depth() {
    return this.#elevator.depth;
  }

  /** How fast the elevator is falling. */
  get speed() {
    return this.#elevator.speed;
  }

  /** The elevator's middle and its floor, in the page's pixels. */
  get elevatorOnScreen() {
    return {
      x: (this.#width / 2) * SCALE,
      y: (this.#elevator.depth - this.#camera.y) * SCALE,
    };
  }

  /** What the signs on the page need to line up with the building. */
  get signs() {
    return {
      cameraY: this.#camera.y,
      height: this.#height * SCALE,
      shaftX: this.#shaftX * SCALE,
      elevator: this.#elevator,
      dusk: this.#mood.dusk,
    };
  }

  get #width() {
    return this.#art.canvas.width;
  }

  get #height() {
    return this.#art.canvas.height;
  }

  get #shaftX() {
    return Math.trunc(this.#width / 2);
  }

  /** Fits the window. The scenery is painted again if the width has changed, or if it isn't high enough anymore. */
  resize() {
    const { canvas } = this.#art;
    // at least 1, because a page in a frame or in another app can start before it has a size
    canvas.width = Math.max(1, canvas.clientWidth / SCALE);
    canvas.height = Math.max(1, canvas.clientHeight / SCALE);
    this.isCalm = false; // that wiped the canvas, so it can't wait
    this.#art.imageSmoothingEnabled = false; // smoothing takes long, and pixels should stay square anyway

    const { width, height } = canvas;
    const wide = isWide(); // the horizon depends on it
    const painted = this.#painted;
    if (width === painted.width && wide === painted.wide && height <= painted.height) return;
    this.#painted = { width, height, wide };
    this.#campus = paintCampus(width, height);
    if (this.#tower) this.#paintBuilding();
    else this.#camera.cut(); // the lawn goes with the menu, and there's no scenery painted for the way there
  }

  #paintBuilding() {
    const { width, height } = this.#painted;
    this.#skyline = new Skyline(width, height, horizonIn(height));
    this.#tower = paintTower(width);
    this.#lamplight ??= new Lamplight(); // it's the same in any window
  }

  // ---- what can happen ----

  /** Bruno grows and strains at his clothes, for a duration in ms. */
  strainAtClothes(duration) {
    this.#bruno.isShowingOff = true;
    this.#bruno.strain(duration);
  }

  /** His shirt and jeans fly off. */
  tearOffClothes() {
    this.#bruno.isDressed = false;
    this.#bruno.wave(1500);
    this.#camera.shake(8);
    this.#effects.scatterClothes(this.#bruno.x, this.#bruno.y - 26);
  }

  /** Cuts to a depth inside the SciLi, with nothing going on. */
  cutTo(depth) {
    if (!this.#tower) this.#paintBuilding(); // no sooner, so that the title screen opens faster
    this.#elevator.place(depth);
    this.#camera.cut();
    this.#crumbs.clear();
    this.#effects.clear();
    this.#bruno.cut();
    this.#bruno.stopWaving();
    this.#bruno.isShowingOff = false;
    this.#bruno.isDressed = false;
    this.isCalm = false; // so that the new place shows at once
  }

  /**
   * Bruno dives into the elevator, and it goes down.
   * @param {object} trip what the elevator's `depart` takes, and `onPass(tier)` for each tier's line on the way
   */
  startRide({ onPass, onArrive, ...trip }) {
    this.#onPass = onPass;
    this.#elevator.depart({
      ...trip,
      onArrive: () => {
        this.#bruno.wave(3600);
        onArrive();
      },
    });
  }

  /** Puts the last ride away, or stops one that's still going. */
  clearRide() {
    this.#elevator.clearRide();
  }

  shake(duration) {
    this.#camera.shake(duration);
  }

  /** Sets off the effects for an answer from this tier. */
  celebrate(tier) {
    const view = { top: this.#camera.y, width: this.#width, height: this.#height };
    this.#effects.celebrate(tier, this.#width / 2, this.#elevator.depth - 50, view);
    if (tier === TIERS.length - 1) this.#mood.flash();
  }

  /** Moves Bruno with the results page as it scrolls, as if he were printed on it. */
  scrollBruno(distance) {
    this.#bruno.y -= distance / SCALE;
    this.isCalm = false; // so that he keeps up with it
  }

  // ---- every frame ----

  /** This goes before `draw`, because a ride that ends here changes what there is to draw. */
  moveElevator(now, dt) {
    this.#elevator.update(now, dt);
  }

  /**
   * @param {number} now ms
   * @param {number} dt seconds since the last frame
   * @param {object} view
   * @param {"title" | "beside prompt" | "corner" | "beside result" | "results"} view.spot where Bruno waits
   * @param {number} view.menuTop where the title screen's menu starts, in the page's pixels
   * @param {number} view.scrolled how far down the results page is, in the page's pixels
   */
  draw(now, dt, view) {
    this.#update(now, dt, view);
    if (view.spot === "title") this.#paintOutside(now);
    else this.#paintInside(now);
    this.#paintEffects(now);
    this.#bruno.draw(now, this.#camera, !this.#elevator.hasBruno);
    this.isCalm =
      !this.#elevator.isMoving &&
      !this.#camera.isMoving &&
      !this.#bruno.isBusy(now) &&
      this.#crumbs.areGone &&
      this.#effects.areGone;
  }

  #update(now, dt, view) {
    this.#aimCamera(dt, view);
    this.#moveBruno(now, dt, view);
    this.#camera.updateShake(dt);
    this.#crumbs.update(dt);

    const elevator = this.#elevator;
    const middle = this.#width / 2;
    this.#mood.update(dt, elevator.ride?.reached ?? -1, view.spot === "beside result");
    elevator.passLines((tier) => {
      this.#onPass(tier);
      this.#effects.breakLine(tier, middle, elevator.lineDepth(tier));
    });
    if (elevator.isMoving) {
      this.#effects.trail(elevator.ride.tier, middle, elevator.depth, elevator.speed, dt);
    }
    this.#effects.update(dt);
  }

  #aimCamera(dt, { spot, menuTop }) {
    const height = this.#height;
    if (spot === "title") {
      // the grass sits just above the menu
      const skyHeight = clamp((menuTop - 38) / SCALE, height * 0.42, height * MOST_SKY);
      this.#camera.follow(-skyHeight, 5.5, dt);
    } else if (this.#elevator.isMoving) {
      this.#camera.follow(this.#elevator.depth - height * RIDING_LEVEL, 3.6, dt);
    } else {
      this.#camera.follow(this.#elevator.depth - height * eyeLevel(), 5.5, dt);
    }
  }

  #moveBruno(now, dt, view) {
    const bruno = this.#bruno;
    const elevator = this.#elevator;
    const isInside = elevator.hasBruno;
    const boarding = { x: this.#shaftX, y: elevator.depth - 5, eagerness: isInside ? 1000 : 11 };
    const spot = {
      ...(elevator.isMoving ? boarding : this.#spotOnScreen(view)),
      isOutside: view.spot === "title",
      isRiding: elevator.isMoving,
      isInside,
    };
    bruno.update(now, dt, spot, this.#width);

    const shedsCrumb = bruno.isWaving(now) && Math.random() < dt * 15;
    if (shedsCrumb) this.#crumbs.drop(bruno.donutX, bruno.y - 34);
    elevator.updateDoors(now, dt, bruno.distanceTo(boarding.x, boarding.y));
  }

  /** Where Bruno waits. Everywhere but on the lawn, he keeps his place on the screen while the scene moves. */
  #spotOnScreen({ spot, scrolled }) {
    const wide = isWide();
    const middle = this.#width / 2;
    const down = (share) => this.#camera.y + this.#height * share;
    switch (spot) {
      case "title":
        return { x: middle, y: 0, eagerness: 9 };
      case "beside prompt":
        return {
          x: middle + Math.min(middle - 40, 150),
          y: down(wide ? 0.52 : 0.56),
          eagerness: 2.8,
        };
      case "beside result":
        return {
          x: middle - Math.min(middle - 26, 168),
          y: down(wide ? 0.4 : 0.24),
          eagerness: 2.8,
        };
      case "results": {
        const top = this.#camera.y + (wide ? 98 : 92);
        return {
          x: middle + Math.min(middle - 34, 118),
          y: top - scrolled / SCALE,
          eagerness: 2.8,
        };
      }
      default: {
        const side = Math.min(middle - 24, wide ? 178 : 999);
        return { x: middle - side, y: down(wide ? 0.74 : 0.72), eagerness: 3.4 };
      }
    }
  }

  // ---- painting ----

  #paintOutside(now) {
    drawCampus(this.#art, this.#campus, this.#camera, reducedMotion ? 0 : now);
    this.#crumbs.draw(this.#art, Math.round(this.#camera.y));
  }

  #paintInside(now) {
    const art = this.#art;
    const elevator = this.#elevator;
    const cameraY = Math.round(this.#camera.y);
    const sceneryTime = reducedMotion ? 0 : now;

    this.#skyline.draw(art, horizonIn(this.#height), cameraY, sceneryTime);
    drawCampusFromInside(art, this.#campus, this.#camera);
    drawTower(art, this.#tower, this.#camera, sceneryTime);
    const car = {
      x: this.#shaftX + this.#camera.shakeX,
      y: Math.round(elevator.carDepth) - cameraY,
      cableTop: Math.max(-2, 8 - cameraY),
      doors: elevator.doors,
      hasBruno: elevator.hasBruno,
    };
    paintElevatorCar(art, car, now);
    this.#crumbs.draw(art, cameraY);

    const lightY = Math.round(this.#bruno.bobbingY) - 16 - cameraY;
    this.#lamplight.draw(art, Math.round(this.#bruno.x), lightY, -cameraY);
  }

  #paintEffects(now) {
    const art = this.#art;
    const { depth, speed } = this.#elevator;
    const cameraY = Math.round(this.#camera.y);
    this.#mood.drawBehind(art, this.#width / 2, depth - cameraY, speed, now);
    this.#effects.draw(art, cameraY, now);
    this.#mood.drawInFront(art);
  }
}
