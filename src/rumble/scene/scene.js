// The picture behind the page: the dining hall, the table, the donuts and the rat. It's painted small and then
// enlarged, so every pixel stays crisp.

import { IN_MEMORY } from "../../lib/canvas.js";
import { DOUGH } from "../art/donut.js";
import { paintDiningHall } from "../art/dining-hall.js";
import { donutPicture, napkinsPicture, platePicture } from "./pictures.js";
import { Rat } from "./rat.js";

/** What's left on the plate of somebody who is out, from the middle of it. */
const LAST_CRUMBS = [
  [-5, 1],
  [2, -2],
  [5, 3],
  [-1, 4],
  [-3, -3],
];

export class Scene {
  #context;
  #mascot;
  #table = null; // from layout.js
  #hall; // the part of the picture that never moves
  #rat = new Rat();

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLCanvasElement} mascot for the rat on a small menu, which covers the table
   */
  constructor(canvas, mascot) {
    this.#context = canvas.getContext("2d");
    this.#mascot = mascot;
  }

  /** Takes the sizes that layout.js worked out. */
  setLayout(table) {
    const isSame = JSON.stringify(table) === JSON.stringify(this.#table);
    if (isSame) return; // painting the hall takes too long to do it for nothing
    this.#table = table;
    this.#hall = paintDiningHall(table.width, table.height, table);

    const { canvas } = this.#context;
    canvas.width = table.width;
    canvas.height = table.height;
    canvas.style.width = `${table.width * table.pixel}px`;
    canvas.style.height = `${table.height * table.pixel}px`;
    this.#context.imageSmoothingEnabled = false;
  }

  /**
   * @param {number} now
   * @param {number} elapsed seconds since the last frame
   * @param {object} view
   * @param {"menu" | "lobby" | "play" | "over"} view.screen
   * @param {object[]} view.players everyone with a donut on the table
   * @param {Map} view.seats where they sit, from layout.js
   * @param {number | null} view.turn whose turn it is
   * @param {number} view.hunger how close the rat is to biting them, from 0 to 1
   * @param {Bite | null} view.bite
   */
  draw(now, elapsed, view) {
    const { seats, turn, bite } = view;
    const victim = seats.get(bite?.id ?? turn);
    this.#rat.update(now, elapsed, { ...view, target: victim ? this.#wayTo(victim) : null });

    this.#context.drawImage(this.#hall, 0, 0);
    this.#drawNapkins([...seats.values()]);
    if (!this.#table.isInView) {
      this.#drawMascot();
      return;
    }
    const mouth = this.#drawTable(now, view);
    if (bite && victim) bite.drawCrumbs(this.#context, now, victim, mouth);
  }

  /** The rat and the donuts, from the back to the front. Gives back where his mouth is. */
  #drawTable(now, view) {
    let mouth;
    const drawRat = () => (mouth = this.#rat.draw(this.#context, now, this.#table));
    const things = view.players.map((player) => {
      const seat = view.seats.get(player.id);
      return { y: seat.y, draw: () => this.#drawDonut(now, player, seat, view) };
    });
    things.push({ y: this.#table.y + 8, draw: drawRat });
    things.sort((one, other) => one.y - other.y);
    for (const { draw } of things) draw();
    return mouth;
  }

  /** The way from the rat to a donut, across the table as it really is and not as flat as it looks. */
  #wayTo({ x, y }) {
    const table = this.#table;
    return Math.atan2(x - table.x, ((y - table.y) * table.radiusX) / table.radiusY);
  }

  /** The holder stands on the table if there's space for it. */
  #drawNapkins(seats) {
    const { x: middleX, y: middleY, radiusX, radiusY, donutRadius } = this.#table;
    if (radiusX <= 95) return;
    const x = middleX - radiusX * 0.4;
    const y = middleY - radiusY * 0.2;
    const isFree = seats.every(
      (seat) => Math.abs(seat.x - x) > seat.radius * 3 || Math.abs(seat.y - y) > seat.radius * 3.7,
    );
    if (isFree) this.#drawAround(napkinsPicture(Math.max(0.6, donutRadius / 21)), x, y);
  }

  #drawMascot() {
    const picture = this.#rat.picture(0.5, false);
    this.#mascot.width = picture.width; // this also clears it
    this.#mascot.height = picture.height;
    this.#mascot.getContext("2d", IN_MEMORY).drawImage(picture, 0, 0);
  }

  #drawDonut(now, player, { x, y, radius }, { turn, hunger, bite }) {
    const context = this.#context;
    const isUp = turn === player.id;
    if (isUp) this.#drawGlow(now, x, y, radius, hunger);

    const isStillWhole = bite?.id === player.id && !bite.haveTeethClosed(now);
    const bites = player.bites + (isStillWhole ? 1 : 0);

    context.globalAlpha = player.on || player.bites === 0 ? 1 : 0.5; // somebody who lost their connection
    this.#drawAround(platePicture(Math.round(radius * 1.4)), x, y);
    if (bites > 0) {
      const size = Math.round(radius * Math.min(1.3, 1 + (player.most - 2) * 0.09));
      const hop = isUp ? Math.abs(Math.sin(now / 260)) * 2 : 0;
      this.#drawAround(donutPicture(player.icing, size, bites / player.most), x, y - 2 - hop);
    } else {
      context.fillStyle = DOUGH[1];
      for (const [right, down] of LAST_CRUMBS) {
        context.fillRect(Math.round(x + right), Math.round(y + down), 1, 1);
      }
    }
    context.globalAlpha = 1;
  }

  /**
   * The light under the donut whose turn it is. It goes from gold to red as the rat opens his mouth, because from
   * some seats you only see his back.
   */
  #drawGlow(now, x, y, radius, hunger) {
    const context = this.#context;
    context.globalAlpha = 0.5 + Math.sin(now / 160) * 0.2;
    context.fillStyle = `rgb(255, ${Math.round(213 - hunger * 165)}, ${Math.round(106 - hunger * 60)})`;
    context.beginPath();
    const [width, height] = [radius * 1.4 + 4, radius * 1.1 + 4];
    context.ellipse(Math.round(x), Math.round(y), width, height, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  #drawAround(picture, x, y) {
    const left = Math.round(x - picture.width / 2);
    this.#context.drawImage(picture, left, Math.round(y - picture.height / 2));
  }
}
