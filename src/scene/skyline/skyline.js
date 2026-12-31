// The view through the SciLi's windows and on either side of it: Providence at dusk, in layers.
// The horizon stays level with Bruno's eyes, and nearer roofs and trees rise past it as he goes down.

import { GROUND_DEPTH } from "../../core/building.js";
import { fillOval } from "../../lib/canvas.js";
import { clamp } from "../../lib/numbers.js";
import { seededRandom } from "../../lib/random.js";
import { CUTOUT_ABOVE } from "../campus/campus.js";
import { paintCloud, paintSky } from "../sky.js";
import { paintDowntown } from "./downtown.js";
import { createLayer } from "./layer.js";
import { FAR_STREETS, NEAR_STREETS, paintStreets } from "./streets.js";

const HAZE = "#fde2a6";

export class Skyline {
  #width;
  #height;
  #horizon;
  #sunX;
  #sky;
  #clouds;
  #layers;
  #campus;

  /**
   * @param {number} width of the window we're looking through
   * @param {number} height
   * @param {number} horizon how far down it the sky meets the land
   * @param campus a cutout of the campus, which stands on the ground outside
   */
  constructor(width, height, horizon, campus) {
    this.#width = width;
    this.#height = height;
    this.#horizon = horizon;
    this.#sunX = Math.trunc(width * 0.84);
    this.#campus = campus;

    // these share one generator, so their order matters
    const random = seededRandom(401);
    const pick = (list) => list[Math.floor(random(list.length))];
    this.#sky = paintStarrySky(width, height, horizon, this.#sunX, random, pick);
    this.#clouds = makeClouds(width, horizon, random);
    const downtown = paintDowntown(width, random, pick);
    const farStreets = paintStreets(width, FAR_STREETS, random, pick);
    const nearStreets = paintStreets(width, NEAR_STREETS, random, pick);

    // where the top of each layer is from the horizon, seen from the ground and from the roof
    this.#layers = [
      { picture: downtown, fromGround: -60, fromRoof: -56 },
      { picture: farStreets, fromGround: -36, fromRoof: 2 },
      { picture: nearStreets, fromGround: -66, fromRoof: 56 },
    ];
  }

  /** @param {number} cameraY the depth at the top of the screen */
  draw(context, cameraY, now) {
    context.drawImage(this.#sky, 0, 0);
    for (const { picture, x, y, speed } of this.#clouds) {
      const drifted = (x + (now / 1000) * speed) % (this.#width + 220);
      context.drawImage(picture, Math.round(drifted) - 180, y);
    }
    this.#drawBirds(context, now);

    // 1 on the roof, 0 near the ground
    const above = GROUND_DEPTH - cameraY - this.#height * 0.6;
    const high = clamp(above / GROUND_DEPTH, 0, 1);
    for (const { picture, fromGround, fromRoof } of this.#layers) {
      const top = this.#horizon + fromGround + (fromRoof - fromGround) * high;
      context.drawImage(picture, 0, Math.round(top));
    }

    this.#drawSunHaze(context);
    context.drawImage(this.#campus, 0, GROUND_DEPTH - CUTOUT_ABOVE - cameraY);
  }

  /** Six birds heading home. */
  #drawBirds(context, now) {
    context.fillStyle = "#4a3150";
    for (let i = 0; i < 6; i++) {
      const flown = (now / 45 + i * 13 + (i % 2) * 5) % (this.#width + 260);
      const glide = Math.sin(now / 900 + i) * 4;
      const x = Math.trunc(flown - 60);
      const y = Math.trunc(this.#horizon - 88 - (i % 3) * 5 - i + glide);
      const flap = Math.trunc(now / 170 + i) % 2;
      context.fillRect(x, y, 2, 1);
      context.fillRect(x - 2, y - 1 + flap, 2, 1);
      context.fillRect(x + 2, y - 1 + flap, 2, 1);
    }
  }

  #drawSunHaze(context) {
    context.globalCompositeOperation = "lighter";
    for (const radius of [150, 105, 66]) {
      const radiusY = Math.trunc(radius * 0.62);
      fillOval(context, this.#sunX, this.#horizon - 14, radius, radiusY, "rgba(255,170,90,.045)");
    }
    context.globalCompositeOperation = "source-over";
  }
}

function paintStarrySky(width, height, horizon, sunX, random, pick) {
  const { picture, context, rect } = createLayer(width, height + 8);
  paintSky(context, width, 0, horizon, sunX);
  rect(0, horizon, width, height, HAZE);
  for (let i = 0; i < width / 6; i++) {
    const y = random(horizon * 0.5);
    rect(random(width), y, 1, 1, pick(["#fff0d8", "#d9b9c8", "#a98fb0"]));
  }
  return picture;
}

function makeClouds(width, horizon, random) {
  const clouds = [];
  for (let i = 0; i < Math.ceil(width / 75); i++) {
    clouds.push({
      picture: paintCloud(random),
      x: random(width + 200),
      y: 12 + random(Math.max(30, horizon - 70)),
      speed: 1.2 + random(2.4),
    });
  }
  return clouds;
}
