// The SciLi cut open, from the roof to the basement. It's painted once, and again if the window changes size.

import { FLOORS } from "../../config.js";
import { BASEMENT_DEPTH, FLOOR_HEIGHT } from "../../core/building.js";
import { createCanvas } from "../../lib/canvas.js";
import { createBrush } from "../brush.js";
import { FLOOR_PLANS } from "./floor-plans.js";
import { paintRoom } from "./room.js";
import { paintHatch, paintPylons, paintRooftop, paintShaft, paintSlabs } from "./structure.js";

/**
 * How far the pylons in structure.js stand out at the sides and above the roof, and how thick its lowest floor is.
 * Anything that sticks out further is cut off.
 */
const PYLONS_WIDTH = 28;
const ABOVE_ROOF = 70;
const LOWEST_FLOOR = 8;

/**
 * @param {number} width of the window
 * @returns the picture, how far across the window it goes, and the small lights to blink on top of it:
 *   { x, y, color, delay }
 */
export function paintTower(width) {
  const center = Math.floor(width / 2);
  const half = width / 2 < 235 ? center + 12 : 205; // on a narrow screen it fills the width
  const bounds = { left: center - half, right: center + half, width: half * 2, center };

  const left = Math.max(0, bounds.left - PYLONS_WIDTH);
  const right = Math.min(width, bounds.right + PYLONS_WIDTH);
  const picture = createCanvas(right - left, ABOVE_ROOF + BASEMENT_DEPTH + LOWEST_FLOOR);
  const context = picture.getContext("2d");
  context.translate(-left, 0);
  const lights = [];
  const brush = {
    ...createBrush(context, ABOVE_ROOF, 1971),
    light: (x, y, color, delay) => lights.push({ x, y, color, delay }),
  };

  context.save();
  context.beginPath();
  context.rect(bounds.left, 0, bounds.width, picture.height);
  context.clip(); // nothing sticks out through the walls
  FLOORS.forEach(({ number }, i) => {
    paintRoom(brush, FLOOR_PLANS[number], { ...bounds, top: i * FLOOR_HEIGHT });
  });
  context.restore();

  paintSlabs(brush, bounds);
  paintShaft(brush, bounds);
  paintHatch(brush, bounds);
  paintPylons(brush, bounds);
  paintRooftop(brush, bounds);
  return { picture, left, lights };
}

/** Draws the part that's on screen, with its small lights blinking. */
export function drawTower(context, { picture, left, lights }, camera, now) {
  const cameraY = Math.round(camera.y);
  context.drawImage(picture, left + camera.shakeX, -(cameraY + ABOVE_ROOF));
  for (const { x, y, color, delay } of lights) {
    const isLit = Math.sin(now / 420 + delay) > -0.3;
    if (!isLit) continue;
    context.fillStyle = color;
    context.fillRect(x, y - cameraY, 2, 2);
  }
}
