// The SciLi as numbers: which floor a depth is on, and how far down a score takes Bruno.
// Depths are in art pixels, measured down from the roof.

import { FLOORS } from "../config.js";
import { clamp } from "../lib/numbers.js";

export const FLOOR_HEIGHT = 120;
export const BASEMENT_DEPTH = FLOOR_HEIGHT * FLOORS.length;

/** Every floor but the basement is above the ground. */
export const GROUND_DEPTH = BASEMENT_DEPTH - FLOOR_HEIGHT;

/** The elevator's highest stop, just under the roof. */
export const TOP_STOP = 84;

/** How far one point takes him. A perfect score reaches the basement. */
export const depthPerPoint = (maxPoints) => (BASEMENT_DEPTH - TOP_STOP) / maxPoints;

/** Where a score leaves him. With no points he never gets off the roof. */
export const depthOf = (points, maxPoints) =>
  points ? TOP_STOP + points * depthPerPoint(maxPoints) : 0;

export const isOnRoof = (depth) => depth < 1;

/** The position in FLOORS of the floor at this depth. */
export function floorIndex(depth) {
  const index = Math.ceil(depth / FLOOR_HEIGHT - 0.001) - 1;
  return clamp(index, 0, FLOORS.length - 1);
}

export const isInBasement = (depth) => floorIndex(depth) === FLOORS.length - 1;

/** "9", "A" for the basement, or "Roof". */
export const floorNumber = (depth) => (isOnRoof(depth) ? "Roof" : FLOORS[floorIndex(depth)].number);

/** "Floor 9", "Level A" or "Roof". */
export function floorName(depth) {
  if (isOnRoof(depth)) return "Roof";
  return isInBasement(depth) ? "Level A" : `Floor ${floorNumber(depth)}`;
}
