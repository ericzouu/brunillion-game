// What holds the building together: floor slabs, the elevator shaft, concrete pylons and the roof.
// Heights above the roof are negative. `bounds` is the inside of the building: { left, right, width, center }.

import { FLOORS } from "../../config.js";
import { BASEMENT_DEPTH, FLOOR_HEIGHT } from "../../core/building.js";
import { CONCRETE, METAL, METAL_DARK } from "./materials.js";

const SHAFT = "#2b2226";
const RAIL = "#54494f";
const STEEL = "#c3c6cc";

/** The concrete floors, from the side. */
export function paintSlabs({ rect }, { left, width }) {
  for (let i = 0; i <= FLOORS.length; i++) {
    const y = i * FLOOR_HEIGHT;
    rect(left, y, width, 8, "#a08a76");
    rect(left, y, width, 1, CONCRETE.light);
    rect(left, y + 7, width, 1, "#6a574a");
  }
}

/** The elevator shaft, from under the roof to the basement. */
export function paintShaft({ rect }, { center }) {
  const height = BASEMENT_DEPTH - 8;
  rect(center - 30, 8, 60, height, SHAFT);
  rect(center - 33, 8, 3, height, "#b9bcc4");
  rect(center + 30, 8, 3, height, METAL);
  rect(center - 24, 8, 1, height, RAIL);
  rect(center + 23, 8, 1, height, RAIL);

  for (let i = 1; i <= FLOORS.length; i++) {
    const y = i * FLOOR_HEIGHT;
    rect(center - 30, y, 60, 4, "#6a574a");
    rect(center - 30, y, 60, 1, "#b39c86");
    rect(center - 30, y - 78, 60, 2, "#463a3e");
  }
}

/** The hatch Bruno goes in by, propped open, with a ladder down. */
export function paintHatch({ rect }, { center }) {
  rect(center - 22, 0, 44, 8, SHAFT);
  rect(center - 22, 0, 44, 1, RAIL);
  for (const offset of [-27, 22]) {
    rect(center + offset, -7, 5, 15, METAL);
    rect(center + offset, -7, 5, 2, STEEL);
  }

  // the open lid and its handle, on a strut
  for (let i = 0; i < 30; i++) {
    rect(center + 26 + i * 0.55, -7 - i, 4, 1, i % 6 ? "#b3303a" : "#d8525a");
  }
  rect(center + 41, -38, 6, 2, STEEL);
  rect(center + 38, -24, 1, 18, METAL_DARK);

  // the ladder
  rect(center - 14, -16, 1, 24, STEEL);
  rect(center - 6, -16, 1, 24, STEEL);
  for (const rung of [-13, -8, -3, 2]) rect(center - 14, rung, 9, 1, STEEL);
}

/** Two concrete pylons on each side, taller than the roof. tower.js cuts off what sticks out further than they do. */
export function paintPylons({ rect }, { left, right }) {
  const pylons = [
    { x: left - 16, width: 16, above: 70 },
    { x: right, width: 16, above: 70 },
    { x: left - 28, width: 12, above: 34 },
    { x: right + 16, width: 12, above: 34 },
  ];
  for (const { x, width, above } of pylons) {
    const height = BASEMENT_DEPTH + above;
    rect(x, -above, width, height + 8, CONCRETE.base);
    for (let i = 0; i < width; i += 4) rect(x + i, -above, 1, height + 8, "#a58a72");
    rect(x + width - 1, -above, 1, height, "#7a614c");
    for (let y = -above; y < BASEMENT_DEPTH; y += 40) rect(x, y, width, 1, CONCRETE.dark);
    rect(x, -above, width, 2, "#dcc5ac");
  }
}

/** A vent, if there's room for it, and two antennas. */
export function paintRooftop({ rect, light }, { center, width }) {
  if (width > 300) {
    rect(center - 142, -26, 44, 26, "#93877c");
    rect(center - 142, -26, 44, 2, "#b9aa9b");
    for (let i = 0; i < 8; i++) rect(center - 137 + i * 4.5, -20, 2, 15, "#5e5650");
  }
  for (const offset of [112, 120]) {
    const x = center + offset;
    rect(x, -52, 1, 52, METAL_DARK);
    rect(x - 4, -46, 9, 1, METAL_DARK);
    rect(x - 3, -40, 7, 1, METAL_DARK);
  }
  light(center + 112, -53, "#ff5a4a", 2);
}
