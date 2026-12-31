// The SciLi cut open, from the roof to the basement. It's painted once, and again if the window changes size.

import { FLOORS } from "../../config.js";
import { BASEMENT_DEPTH, FLOOR_HEIGHT, GROUND_DEPTH } from "../../core/building.js";
import { createCanvas } from "../../lib/canvas.js";
import { createBrush } from "../brush.js";
import { SKY_HEIGHT } from "../campus/campus.js";
import { FLOOR_PLANS } from "./floor-plans.js";
import { paintRoom } from "./room.js";
import { paintHatch, paintPylons, paintRooftop, paintShaft, paintSlabs } from "./structure.js";

/** How much of the picture is above the roof, and how much is below the basement. */
const ABOVE_ROOF = 460;
const BELOW_BASEMENT = 460;

/**
 * @param {number} width of the picture
 * @param campus the title screen's scenery, for the ground around the basement
 * @returns the picture, and the small lights to blink on top of it: { x, y, color, delay }
 */
export function paintTower(width, campus) {
  const picture = createCanvas(width, ABOVE_ROOF + BASEMENT_DEPTH + BELOW_BASEMENT);
  const context = picture.getContext("2d");
  const lights = [];
  const brush = {
    ...createBrush(context, ABOVE_ROOF, 1971),
    light: (x, y, color, delay) => lights.push({ x, y, color, delay }),
  };

  const center = Math.floor(width / 2);
  const half = width / 2 < 235 ? center + 12 : 205; // on a narrow screen it fills the width
  const bounds = { left: center - half, right: center + half, width: half * 2, center };

  paintGround(context, width, campus);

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
  return { picture, lights };
}

/** Draws the part that's on screen, with its small lights blinking. */
export function drawTower(context, { picture, lights }, camera, now) {
  const cameraY = Math.round(camera.y);
  context.drawImage(picture, camera.shakeX, -(cameraY + ABOVE_ROOF));
  for (const { x, y, color, delay } of lights) {
    const isLit = Math.sin(now / 420 + delay) > -0.3;
    if (!isLit) continue;
    context.fillStyle = color;
    context.fillRect(x, y - cameraY, 2, 2);
  }
}

function paintGround(context, width, campus) {
  const from = SKY_HEIGHT + 4;
  const to = ABOVE_ROOF + GROUND_DEPTH + 4;
  const height = FLOOR_HEIGHT + BELOW_BASEMENT;
  context.drawImage(campus, 0, from, width, height, 0, to, width, height);
}
