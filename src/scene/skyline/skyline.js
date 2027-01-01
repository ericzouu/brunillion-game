// The view through the SciLi's windows and on either side of it: Providence at dusk, in layers.
// The horizon stays level with Bruno's eyes, and nearer roofs and trees rise past it as he goes down.

import { GROUND_DEPTH } from "../../core/building.js";
import { createCanvas } from "../../lib/canvas.js";
import { clamp } from "../../lib/numbers.js";
import { seededRandom } from "../../lib/random.js";
import { addGlow, paintGlow } from "../glow.js";
import { paintCloud, paintSky } from "../sky.js";
import { paintDowntown } from "./downtown.js";
import { createLayer } from "./layer.js";
import { FAR_STREETS, NEAR_STREETS, paintStreets } from "./streets.js";

/** How much of the far streets shows over the near ones, seen from the roof. */
const FAR_STREETS_HEIGHT = 120;

export class Skyline {
  #width;
  #sunX;
  #sky;
  #clouds;
  #layers;
  #sunHaze;

  /**
   * @param {number} width of the window we're looking through
   * @param {number} height
   * @param {number} horizon how far down it the sky meets the land
   */
  constructor(width, height, horizon) {
    this.#width = width;
    this.#sunX = Math.trunc(width * 0.84);

    // these share one generator, so their order matters
    const random = seededRandom(401);
    const pick = (list) => list[Math.floor(random(list.length))];
    this.#sky = paintStarrySky(width, horizon, this.#sunX, random, pick);
    this.#clouds = makeClouds(width, horizon, random);
    const downtown = paintDowntown(width, random, pick);
    const farStreets = paintStreets(width, FAR_STREETS_HEIGHT, FAR_STREETS, random, pick);
    const nearStreets = paintStreets(width, height - horizon + 66, NEAR_STREETS, random, pick);

    // where the top of each layer is from the horizon, seen from the ground and from the roof
    this.#layers = [
      { picture: downtown, fromGround: -60, fromRoof: -56 },
      { picture: farStreets, fromGround: -36, fromRoof: 2 },
      { picture: nearStreets, fromGround: -66, fromRoof: 56 }, // down to the bottom of the window
    ];

    const ovals = [150, 105, 66].map((radius) => [radius, Math.trunc(radius * 0.62)]);
    this.#sunHaze = paintGlow(ovals, "rgba(255,170,90,.045)");
  }

  /**
   * @param {number} horizon how far down the window it is now
   * @param {number} cameraY the depth at the top of the screen
   */
  draw(context, horizon, cameraY, now) {
    context.drawImage(this.#sky, 0, horizon - this.#sky.height);
    for (const { picture, x, aboveHorizon, speed } of this.#clouds) {
      const drifted = (x + (now / 1000) * speed) % (this.#width + 220);
      context.drawImage(picture, Math.round(drifted) - 180, horizon - aboveHorizon);
    }
    this.#drawBirds(context, horizon, now);

    // 1 on the roof, 0 near the ground
    const above = GROUND_DEPTH - cameraY - context.canvas.height * 0.6;
    const high = clamp(above / GROUND_DEPTH, 0, 1);
    for (const { picture, fromGround, fromRoof } of this.#layers) {
      const top = horizon + fromGround + (fromRoof - fromGround) * high;
      context.drawImage(picture, 0, Math.round(top));
    }
    addGlow(context, this.#sunHaze, this.#sunX, horizon - 14);
  }

  /** Six birds heading home. */
  #drawBirds(context, horizon, now) {
    context.fillStyle = "#4a3150";
    for (let i = 0; i < 6; i++) {
      const flown = (now / 45 + i * 13 + (i % 2) * 5) % (this.#width + 260);
      const glide = Math.sin(now / 900 + i) * 4;
      const x = Math.trunc(flown - 60);
      const y = Math.trunc(horizon - 88 - (i % 3) * 5 - i + glide);
      const flap = Math.trunc(now / 170 + i) % 2;
      context.fillRect(x, y, 2, 1);
      context.fillRect(x - 2, y - 1 + flap, 2, 1);
      context.fillRect(x + 2, y - 1 + flap, 2, 1);
    }
  }
}

function paintStarrySky(width, horizon, sunX, random, pick) {
  const { picture, context, rect } = createLayer(width, horizon);
  paintSky(context, width, horizon, sunX);
  for (let i = 0; i < width / 6; i++) {
    const y = random(horizon * 0.5);
    rect(random(width), y, 1, 1, pick(["#fff0d8", "#d9b9c8", "#a98fb0"]));
  }
  return picture;
}

function makeClouds(width, horizon, random) {
  const clouds = [];
  for (let i = 0; i < Math.ceil(width / 75); i++) {
    const cloud = paintCloud(random);
    const x = random(width + 200);
    const y = 12 + random(Math.max(30, horizon - 70));
    const row = Math.floor(y);
    const picture = moveDown(cloud, y - row);
    clouds.push({ picture, x, aboveHorizon: horizon - row, speed: 1.2 + random(2.4) });
  }
  return clouds;
}

/** Moves a picture down by a part of a pixel, which softens it. Doing that at each frame takes long. */
function moveDown(picture, distance) {
  const moved = createCanvas(picture.width, picture.height + 1);
  moved.getContext("2d").drawImage(picture, 0, distance);
  return moved;
}
