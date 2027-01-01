// The round wood table.

import { noise, Pixels } from "./pixels.js";

const MARGIN = 4; // around the picture
const WOOD = ["#8a4f2b", "#96582f", "#a16235", "#ab6b3c", "#b67846", "#c48955"]; // from dark to light
const GROOVE = "#7b4526"; // between two boards

/** Paints it into the dining hall. `table.x` and `table.y` are the middle of its top. */
export function paintTable(context, table) {
  const { radiusX, radiusY } = table;
  const thickness = Math.max(6, Math.round(radiusX * 0.075));
  const middleX = radiusX + MARGIN;
  const middleY = radiusY + MARGIN;
  const picture = new Pixels(middleX * 2, middleY * 2 + thickness);

  const boardHeight = radiusY * 0.235;
  const boardAt = (y) => Math.floor((y + 40) / boardHeight);
  /** Goes from 0 in the middle to 1 at the edge. */
  const out = (x, y) => ((x - middleX) / radiusX) ** 2 + ((y - middleY) / radiusY) ** 2;

  picture.paint((x, y) => {
    const distance = out(x, y);
    if (distance > 1) {
      const isSide = y > middleY && out(x, y - thickness) <= 1;
      return isSide ? sideColor((x - middleX) / radiusX) : null;
    }
    if (distance > 0.955) return y < middleY ? "#c98850" : "#a5653a"; // the rim
    if (distance > 0.925) return "#7a4223";

    const board = boardAt(y);
    if (boardAt(y + 1) !== board) return GROOVE;
    const bend = Math.sin(x * 0.035 + board * 2.1) * 2.2 + Math.sin(x * 0.011 + board) * 3;
    const grain = noise(Math.floor((x + board * 37) / 13), Math.floor(y + bend)) - 0.5;
    const speckle = noise(x, y * 3) - 0.5;
    const shineX = (x - middleX + radiusX * 0.3) / (radiusX * 0.75);
    const shineY = (y - middleY + radiusY * 0.35) / (radiusY * 0.6);
    const shine = Math.max(0, 1 - Math.hypot(shineX, shineY));
    const light = 0.5 + (noise(board, 9) - 0.5) * 0.5 + grain * 0.5 + speckle * 0.1 + shine * 0.42;
    return WOOD[Math.max(0, Math.min(WOOD.length - 1, Math.floor(light * 5.2)))];
  });

  picture.outline("#2b140a");
  context.drawImage(picture.toCanvas(), table.x - middleX, table.y - middleY);
}

/** @param {number} across from -1 at the left to 1 at the right */
function sideColor(across) {
  if (across < -0.55) return "#7b4524";
  return across > 0.6 ? "#4a2612" : "#613318";
}
