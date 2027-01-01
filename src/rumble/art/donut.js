// The players: ten kinds of donut, whole or with bites taken out of them.

import { noise, Pixels } from "./pixels.js";

/** Each flavor's icing, in the light, as it is, and in the shade. They're in the same order as the flavors. */
export const ICINGS = [
  ["#ffb3cd", "#f58bb0", "#d5608d"],
  ["#a5694a", "#7d4730", "#572d1e"],
  ["#fff6e2", "#f2e0bd", "#d3b684"],
  ["#a9e2ee", "#73c4d8", "#4795af"],
  ["#c2e7a4", "#93ca74", "#649c4c"],
  ["#dcc0f5", "#b993e2", "#8a64b8"],
  ["#ffc98a", "#f7a14e", "#cc7228"],
  ["#ff9b8e", "#e85f55", "#b33a39"],
  ["#fff09a", "#f3d050", "#c99d26"],
  ["#e2b27a", "#c98d4d", "#96612d"],
];

/** The dough, in the light and in the shade. */
export const DOUGH = ["#e6b06a", "#c98a4a"];

const SPRINKLES = ["#ffffff", "#ffe08a", "#7fd8e8", "#9be08a", "#ff9ab8"];

// how far from the middle the dough starts and ends, where 1 is the donut's radius
const HOLE = 0.3;
const EDGE = 0.985;

/**
 * @param {number} flavor
 * @param {number} radius
 * @param {number} share how much of it is left, from 0 to 1. The rest has been bitten off its right side
 */
export function paintDonut(flavor, radius, share) {
  const radiusY = Math.round(radius * 0.8); // it lies on a plate, and we look down at it from the side
  const thickness = Math.max(2, Math.round(radius * 0.26));
  const middleX = radius + 2;
  const middleY = radiusY + 2;
  const picture = new Pixels(radius * 2 + 5, radiusY * 2 + thickness + 5);

  const distance = (x, y) => Math.hypot((x - middleX) / radius, (y - middleY) / radiusY);
  const isRing = (x, y) => distance(x, y) >= HOLE && distance(x, y) <= EDGE;

  const cut = cutFor(share, picture, isRing);
  const tooth = Math.max(4, radius * 0.52);
  /** How much is left to the right of a pixel, up to the marks of the rat's teeth. */
  const leftBeside = (x, y) => {
    const alongTooth = (((y - middleY + tooth * 20) % tooth) / tooth) * 2 - 1;
    return cut + 1 - Math.sqrt(Math.max(0, 1 - alongTooth ** 2)) * tooth * 0.55 - x;
  };
  const isLeft = (x, y) => leftBeside(x, y) > 0;

  // its side
  picture.paint((x, y) => {
    for (let down = 1; down <= thickness; down++) {
      if (isRing(x, y - down) && isLeft(x, y - down)) {
        return x < middleX - radius * 0.4 ? DOUGH[1] : "#a9682f";
      }
    }
    return null;
  });

  // the inside of the hole
  picture.paint((x, y) => {
    if (distance(x, y) >= HOLE || !isLeft(x, y)) return null;
    return y < middleY ? "#7a4722" : "#59311a";
  });

  // its top
  const [lit, plain, shaded] = ICINGS[flavor];
  picture.paint((x, y) => {
    if (!isRing(x, y) || !isLeft(x, y)) return null;
    const bitten = leftBeside(x, y);
    if (bitten < 1.1) return "#d8a765";
    if (bitten < 2.2) return "#ffe6b4";

    const out = distance(x, y);
    const angle = Math.atan2(y - middleY, x - middleX);
    const isIced =
      out < 0.87 + Math.sin(angle * 7 + flavor) * 0.045 && out > 0.37 + Math.sin(angle * 5) * 0.03;
    const roundness = 1 - Math.abs(out - 0.65) / 0.35;
    const light =
      roundness * 0.75 - ((x - middleX) / radius) * 0.3 - ((y - middleY) / radiusY) * 0.45;

    if (!isIced) return light > 0.1 ? DOUGH[0] : DOUGH[1];
    const hasSprinkle = roundness > 0.3 && noise(x * 3.1 + flavor, y * 2.3) > 0.9;
    if (hasSprinkle) return SPRINKLES[Math.floor(noise(y + 5, x + flavor) * SPRINKLES.length)];
    if (light > 0.62) return lit;
    return light > 0.1 ? plain : shaded;
  });

  picture.outline("#3a1b0e");
  return picture.toCanvas();
}

/** Where to cut, so that the right share of the dough is to the left of it. */
function cutFor(share, { width, height }, isRing) {
  if (share > 0.999) return Infinity;
  if (share <= 0) return -Infinity;
  const columns = [];
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) if (isRing(x, y)) columns.push(x);
  }
  return columns[Math.floor(columns.length * share)] + 1;
}
