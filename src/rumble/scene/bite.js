// The rat bites. He snaps at a donut, and the piece flies into his mouth in crumbs.

import { DOUGH, ICINGS } from "../art/donut.js";

const LENGTH = 2300; // ms
const TEETH_CLOSE = 400;
const CRUMBS = 26;
const FLIGHT = 420;

export class Bite {
  #startedAt;
  #crumbs;

  /**
   * @param {object} player who gets bitten
   * @param {number} radius of the donut
   * @param {number} now
   */
  constructor(player, radius, now) {
    this.id = player.id;
    this.#startedAt = now;
    this.#crumbs = Array.from({ length: CRUMBS }, (_, i) => ({
      x: 2 + Math.random() * radius * 0.8, // from the middle of the donut
      y: Math.random() * 8 - 6,
      leavesAt: TEETH_CLOSE + Math.random() * 160,
      staysOnPlate: i % 5 === 0,
      color: [...ICINGS[player.icing], ...DOUGH][i % 5],
    }));
  }

  isOver(now) {
    return now - this.#startedAt > LENGTH;
  }

  /** Until his teeth close, the donut still looks the way it did. */
  haveTeethClosed(now) {
    return now - this.#startedAt >= TEETH_CLOSE;
  }

  /** How far his mouth is open: wide, shut, a little, and then he chews. */
  mouthAt(now) {
    const time = now - this.#startedAt;
    if (time < 380) return 1;
    if (time < 470) return 0.1;
    if (time < 800) return 0.55;
    return time < 2000 ? (Math.sin(time / 55) + 1) * 0.13 : 0;
  }

  /** He closes his eyes while he chews. */
  isChewing(now) {
    const time = now - this.#startedAt;
    return time > 850 && time < 2000;
  }

  /** @param {{ x: number, y: number }} mouth where the crumbs fly to */
  drawCrumbs(context, now, donut, mouth) {
    if (!this.haveTeethClosed(now)) return;
    const time = now - this.#startedAt;
    for (const crumb of this.#crumbs) {
      const along = Math.max(0, time - crumb.leavesAt) / FLIGHT; // 1 when it's there
      let x = donut.x + crumb.x;
      let y = donut.y + crumb.y;
      if (crumb.staysOnPlate) {
        if (time > crumb.leavesAt + 1200) continue;
        y += Math.min(1, along) * 6;
      } else {
        if (along > 1) continue;
        x += (mouth.x - x) * along;
        y += (mouth.y - y) * along - Math.sin(along * Math.PI) * 12;
      }
      context.fillStyle = crumb.color;
      context.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
  }
}
