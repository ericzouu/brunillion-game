// Paints the elevator car, with its doors toward us and Bruno behind the glass while he rides.

import { BEAR_SIZE, bearPicture } from "../art/bear.js";

const DOOR_WIDTH = 24;
const DOOR_HEIGHT = 61;
const DOOR_STEEL = "#a9adb7";

/**
 * @param {object} car
 * @param {number} car.x the middle of the car
 * @param {number} car.y its floor
 * @param {number} car.cableTop where the cables come into view
 * @param {number} car.doors from 0, closed, to 1, open
 * @param {boolean} car.hasBruno
 */
export function paintElevatorCar(context, { x, y, cableTop, doors, hasBruno }, now) {
  const box = (left, top, width, height, color) => {
    context.fillStyle = color;
    context.fillRect(x + left, y + top, width, height);
  };

  // the two cables
  const cableHeight = Math.max(0, y - 76 - cableTop);
  context.fillStyle = "#8a7f86";
  context.fillRect(x - 4, cableTop, 1, cableHeight);
  context.fillRect(x + 3, cableTop, 1, cableHeight);

  // the frame, wood panels, handrail and carpet
  box(-28, -76, 56, 77, "#4a2320");
  box(-24, -62, 48, 61, "#d9ae6e");
  box(-24, -62, 48, 2, "#fff4d6");
  box(-24, -60, 48, 4, "#e9c68c");
  for (const left of [-12, 0, 12]) box(left, -56, 1, 46, "#c0925a");
  box(-22, -28, 44, 2, "#8a6238");
  box(-24, -7, 48, 6, "#8f3a34");

  if (hasBruno) {
    const breath = Math.sin(now / 140) > 0 ? 1 : 0;
    const bob = Math.round(Math.sin(now / 300) * 2);
    const middle = BEAR_SIZE / 2;
    context.drawImage(bearPicture({ breath }), x - middle, y - middle - 16 - bob);
  }

  const showing = Math.round(DOOR_WIDTH * (1 - doors));
  if (showing > 0) {
    paintDoor(context, box, x, y, showing, -1);
    paintDoor(context, box, x, y, showing, 1);
  }

  // the red edge along the top, and the sign that shows the floor
  box(-28, -76, 56, 2, "#b3303a");
  box(-12, -73, 24, 10, "#1c1210");
}

/** One steel door with a tall window. It keeps its width as it slides behind the frame. */
function paintDoor(context, box, x, y, showing, side) {
  const isLeft = side < 0;
  const opening = isLeft ? -DOOR_WIDTH : DOOR_WIDTH - showing; // the part of the doorway it covers
  const left = isLeft ? showing - DOOR_WIDTH * 2 : DOOR_WIDTH - showing;

  context.save();
  context.beginPath();
  context.rect(x + opening, y - 62, showing, DOOR_HEIGHT);
  context.clip();
  box(left, -62, DOOR_WIDTH, DOOR_HEIGHT, "rgba(190,205,220,.1)");
  box(left, -62, DOOR_WIDTH, 3, DOOR_STEEL);
  box(left, -6, DOOR_WIDTH, 5, DOOR_STEEL);
  box(left, -6, DOOR_WIDTH, 1, "#d6d8de");
  box(left, -62, 2, DOOR_HEIGHT, "#b9bcc4");
  box(left + 22, -62, 2, DOOR_HEIGHT, "#9498a3");
  for (let i = 0; i < 22; i++) box(left + 15 - i * 0.4, -56 + i, 2, 1, "rgba(255,255,255,.22)");
  box(isLeft ? left + 23 : left, -62, 1, DOOR_HEIGHT, "#5d5b68"); // the edge where they meet
  context.restore();
}
