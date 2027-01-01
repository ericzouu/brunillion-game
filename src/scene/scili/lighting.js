// The ways a floor can be lit.

import { FLOOR_HEIGHT } from "../../core/building.js";
import { INK } from "./materials.js";

const FIXTURE = "#5b4c46";

export function stripLights({ rect }, { center, top }) {
  for (const offset of [-130, -20, 90]) {
    rect(center + offset - 26, top + 10, 52, 2, "#fff4d6");
    rect(center + offset - 30, top + 12, 60, 6, "rgba(255,240,200,.16)");
  }
}

export function spotlights({ rect }, { center, top }) {
  for (let offset = -180; offset < 140; offset += 40) {
    rect(center + offset, top + 8, 5, 3, FIXTURE);
    rect(center + offset + 1, top + 11, 3, 1, "#fff4d6");
  }
}

export function bareBulbs({ rect, oval }, { center, top }) {
  for (const offset of [-110, 0, 110]) {
    const x = center + offset;
    rect(x, top + 8, 1, 9, FIXTURE);
    oval(x, top + 19, 3, 2, "#ffe9b0");
    oval(x, top + 19, 11, 8, "rgba(255,230,160,.12)");
  }
}

/** White globes on cords of different lengths. */
export function globes({ rect, oval }, { center, top }) {
  const ceiling = top + FLOOR_HEIGHT - 112;
  for (const offset of [-150, -100, -56, 56, 100, 150]) {
    const x = center + offset;
    const cord = 12 + (Math.abs(offset) % 9);
    rect(x, ceiling, 1, cord, INK);
    oval(x, ceiling + cord, 5, 4, "#fff0bf");
    oval(x - 1, ceiling + cord - 1, 2, 2, "#fff");
    oval(x, ceiling + cord, 13, 11, "rgba(255,226,150,.14)");
  }
}
