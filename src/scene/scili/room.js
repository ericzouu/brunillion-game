// One floor of the building: its walls, windows, lights and furniture.

import { FLOOR_HEIGHT } from "../../core/building.js";

const WINDOW_FRAME = "#4d3c36";

/**
 * @param plan one of FLOOR_PLANS
 * @param bounds where the room is: { left, right, width, center, top }
 */
export function paintRoom(brush, plan, bounds) {
  const { rect } = brush;
  const { left, right, width, center, top } = bounds;
  const floor = top + FLOOR_HEIGHT;

  rect(left, top, width, FLOOR_HEIGHT, plan.wall);
  rect(left, floor - 30, width, 30, "rgba(40,20,20,.1)");
  rect(left, top + 8, width, 5, "rgba(40,20,20,.12)");
  plan.finish(brush, bounds);
  rect(left, top + 13, width, 5, "rgba(40,20,20,.1)");

  for (const opening of plan.windows) paintWindow(brush, opening, bounds);
  plan.lights(brush, bounds);

  for (const [middle, piece] of plan.furniture) {
    const x = Math.trunc(center + middle - piece.width / 2);
    const fits = x + piece.width > left + 4 && x < right - 4; // on a narrow screen some are cut off
    if (fits) piece.draw(brush, x, floor);
  }

  soften(brush, plan, bounds);
  rect(left, floor - 2, width, 2, plan.carpet);
}

/** The glass is left clear, so the view shows through it. */
function paintWindow({ rect, erase }, opening, { left, right, center, top }) {
  const { height } = opening;
  const y = top + opening.top;
  const start = Math.max(left, center + opening.from);
  const end = Math.min(right, center + opening.to);
  const width = end - start;
  if (width < 8) return;

  rect(start - 2, y - 2, width + 4, height + 4, WINDOW_FRAME);
  erase(start, y, width, height);
  rect(start, y, width, height, "rgba(255,214,170,.07)");

  // reflections
  for (let x = start + 8; x < end - 14; x += 76) {
    for (let i = 0; i < Math.min(height - 6, 26); i++) {
      rect(x + 14 - i * 0.5, y + 3 + i, 4, 1, "rgba(255,255,255,.1)");
    }
  }
  // the bars between the panes
  for (let x = center + opening.from + 38; x < end - 6; x += 38) {
    if (x > start) rect(x, y, 2, height, WINDOW_FRAME);
  }
  rect(start - 3, y + height + 2, width + 6, 2, "rgba(255,240,215,.5)"); // the sill
}

/** Settles the furniture into the background a little, with shadows along the ceiling and the floor. */
function soften({ rect, overPainted }, plan, { left, width, top }) {
  const floor = top + FLOOR_HEIGHT;
  overPainted(() => rect(left, top, width, FLOOR_HEIGHT, plan.wall), 0.05);
  overPainted(() => {
    for (let i = 0; i < 6; i++) {
      rect(left, top + 8 + i, width, 1, `rgba(30,12,12,${0.2 - i * 0.03})`);
      rect(left, floor - 3 - i, width, 1, `rgba(30,12,12,${0.12 - i * 0.02})`);
    }
  });
}
