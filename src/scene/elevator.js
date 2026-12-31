// The elevator: how far down it is, the ride it's on, and its doors.

import { TIERS } from "../config.js";
import { TOP_STOP } from "../core/building.js";
import { reducedMotion } from "../environment.js";

/** How sharply a ride for each tier builds up speed, from common to rare. */
const PUSH = [1.8, 2.3, 3, 3.4, 3.7];

/**
 * How long a ride takes, in ms. Everything up to Rare takes the same time, so only the speed tells you how good
 * the answer was. The deepest ones keep falling a little longer.
 */
const rideTime = (points) => Math.max(3450, 1380 + 34.5 * points);

/** The latest that Bruno gets in after a ride has started, and how long the doors stay open at the end. */
const LAST_CALL = 700;
const DOORS_STAY_OPEN = 900;

/** One smooth swoop from 0 to 1, slow at both ends. */
function swoop(progress, push) {
  return progress < 0.5 ? 0.5 * (2 * progress) ** push : 1 - 0.5 * (2 * (1 - progress)) ** push;
}

export class Elevator {
  /** How far its floor is below the roof. It's 0 while Bruno is still on the roof. */
  depth = 0;

  /** How fast it's falling, smoothed out, in art pixels a second. */
  speed = 0;

  /** The ride it's on, or the one that just ended. Null once that's been cleared for the next prompt. */
  ride = null;

  /** 0 is closed and 1 is open. */
  doors = 0;

  get isMoving() {
    return this.ride !== null && !this.ride.isOver;
  }

  /** Bruno is behind the glass, so he isn't drawn anywhere else. */
  get hasBruno() {
    return this.isMoving && this.ride.hasBruno;
  }

  /** Where the car is drawn. It waits at its top stop while Bruno is on the roof. */
  get carDepth() {
    return Math.max(this.depth, TOP_STOP);
  }

  /** Puts it at a depth, with nothing going on. */
  place(depth) {
    this.depth = depth;
    this.ride = null;
  }

  /** Forgets the last ride. */
  clearRide() {
    this.ride = null;
  }

  /**
   * Sets off.
   * @param {object} trip
   * @param {number} trip.tier how rare the answer was
   * @param {number} trip.to the depth to stop at
   * @param {number} trip.perPoint how deep one point goes
   * @param {Function} trip.onArrive
   */
  depart({ tier, to, perPoint, onArrive }) {
    this.depth = this.carDepth;
    this.ride = {
      tier,
      to,
      perPoint,
      onArrive,
      from: this.depth,
      startedAt: performance.now(),
      duration: reducedMotion ? 1 : rideTime(TIERS[tier].pts),
      hasBruno: reducedMotion,
      isOver: false,
      doorsCloseAt: 0,
      reached: -1, // the rarest tier whose line it has passed
      passedAt: [], // when it passed each tier's line
    };
  }

  /** Moves the car, and lets the ride know when it arrives. */
  update(now, dt) {
    const before = this.depth;
    if (this.isMoving) this.#move(now);
    const falling = this.isMoving && dt > 0 ? (this.depth - before) / dt : 0;
    this.speed += (falling - this.speed) * Math.min(1, dt * 22);
  }

  #move(now) {
    const { ride } = this;
    const progress = Math.min(1, (now - ride.startedAt) / ride.duration);
    const share = swoop(Math.max(0, progress), PUSH[ride.tier]);
    this.depth = ride.from + (ride.to - ride.from) * share;
    if (progress < 1) return;
    ride.isOver = true;
    ride.doorsCloseAt = performance.now() + DOORS_STAY_OPEN;
    ride.onArrive();
  }

  /** How deep this ride would have gone for an answer from this tier. A line marks it. */
  lineDepth(tier) {
    return this.ride.from + TIERS[tier].pts * this.ride.perPoint;
  }

  hasReached(tier) {
    return this.depth >= this.lineDepth(tier) - 0.5;
  }

  /** Calls `onPass(tier)` for every line it has gone past since last time. */
  passLines(onPass) {
    const { ride } = this;
    if (!ride) return;
    while (ride.reached < ride.tier && this.hasReached(ride.reached + 1)) {
      ride.reached++;
      ride.passedAt[ride.reached] = performance.now();
      onPass(ride.reached);
    }
  }

  /** Takes Bruno in once he's close enough, and slides the doors. */
  updateDoors(now, dt, distanceToBruno) {
    const { ride } = this;
    if (this.isMoving && !ride.hasBruno) {
      ride.hasBruno = distanceToBruno < 6 || now - ride.startedAt > LAST_CALL;
    }
    const isBoarding = this.isMoving && !ride.hasBruno;
    const isLettingOut = ride?.isOver && now < ride.doorsCloseAt;
    const goal = isBoarding || isLettingOut ? 1 : 0;
    this.doors += (goal - this.doors) * Math.min(1, dt * 14);
  }
}
