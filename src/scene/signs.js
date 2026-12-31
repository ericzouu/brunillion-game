// The signs over the scene, drawn on the screen itself so their letters stay sharp. Down the left are the floors'
// names, and down the right a button for each floor with a marker for Bruno. There's a lit sign over the elevator,
// and during a ride a dashed line shows how deep each tier goes.

import { FLOORS, TIERS } from "../config.js";
import { BASEMENT_DEPTH, FLOOR_HEIGHT, floorIndex, isOnRoof } from "../core/building.js";
import { clamp } from "../lib/numbers.js";
import { isWide, SCALE } from "./stage.js";

const INK = "#24150e";
const GOLD = "#f4b528";
const CREAM = "#fff3dc";

const NAME_X = 16;
const font = (size) => `${size}px 'VT323', monospace`;

/** Nothing is drawn above this, where the floor and the points are shown. */
const topMargin = () => (isWide() ? 80 : 112);

const nameOnWall = ({ number, name }) => `${number === "A" ? "Level A" : number}  ${name}`;

/**
 * @param {CanvasRenderingContext2D} context measured in the page's pixels
 * @param {object} view
 * @param {number} view.x the elevator's middle
 * @param {number} view.cameraY the depth at the top of the screen
 * @param {Elevator} view.elevator
 * @param {number} view.dusk how far the lights are down behind a result, from 0 to 1
 * @param {number} view.pixelRatio
 */
export function drawSigns(context, { x, cameraY, elevator, dusk, pixelRatio }) {
  const onScreen = (depth) => (depth - cameraY) * SCALE;

  context.textBaseline = "middle";
  context.globalAlpha = 1 - dusk * 0.8;
  drawFloors(context, onScreen, elevator);
  drawMarker(context, onScreen(elevator.depth));
  if (elevator.isMoving) drawTierLines(context, onScreen, elevator, pixelRatio);
  context.globalAlpha = 1;

  const signDepth = Math.round(elevator.carDepth) - Math.round(cameraY) - 68;
  if (dusk < 0.3) drawElevatorSign(context, x, signDepth * SCALE + 1, onScreen, elevator);
}

/** Text with a dark outline, so it can be read over anything. */
function label(context, text, x, y, color, align) {
  context.textAlign = align;
  context.fillStyle = INK;
  context.fillText(text, x + 2, y);
  context.fillText(text, x - 2, y);
  context.fillText(text, x, y + 2);
  context.fillText(text, x, y - 2);
  context.fillStyle = color;
  context.fillText(text, x, y);
}

/** A rail with a button for every floor, like the ones in the elevator, and the floors' names. */
function drawFloors(context, onScreen, elevator) {
  const railX = innerWidth - 26;
  const top = onScreen(0);
  const height = onScreen(BASEMENT_DEPTH) - top;
  context.fillStyle = INK;
  context.fillRect(railX - 4, top, 8, height);
  context.fillStyle = "#b5812f";
  context.fillRect(railX - 1, top, 2, height);

  const current = isOnRoof(elevator.depth) ? -1 : floorIndex(elevator.depth);
  FLOORS.forEach((floor, i) => {
    const y = onScreen((i + 0.5) * FLOOR_HEIGHT);
    if (y < topMargin() || y > innerHeight + 30) return;
    drawButton(context, floor.number, railX, y, i === current);

    const nameY = onScreen(i * FLOOR_HEIGHT) + 30;
    const hasRoom = isWide() || !elevator.ride; // on a phone, the names of the tiers go here during a ride
    if (nameY > topMargin() && hasRoom) drawFloorName(context, floor, nameY);
  });
}

function drawButton(context, text, x, y, isLit) {
  context.fillStyle = INK;
  context.fillRect(x - 18, y - 17, 36, 34);
  context.fillStyle = isLit ? GOLD : "#e6c9a0";
  context.fillRect(x - 15, y - 14, 30, 28);
  context.fillStyle = CREAM;
  context.fillRect(x - 15, y - 14, 30, 3);
  context.font = font(23);
  context.textAlign = "center";
  context.fillStyle = INK;
  context.fillText(text, x, y + 2);
}

function drawFloorName(context, floor, y) {
  context.font = font(23);
  label(context, nameOnWall(floor), NAME_X, y, CREAM, "left");
  if (!floor.fact || innerWidth <= 1000) return;
  context.font = font(18);
  label(context, floor.fact, NAME_X, y + 22, "#e8c99a", "left");
}

/** An arrow on the rail that shows how far down Bruno is. */
function drawMarker(context, y) {
  const railX = innerWidth - 26;
  drawArrow(context, railX - 3, railX - 22, y, 12, INK);
  drawArrow(context, railX - 7, railX - 20, y, 8, GOLD);
  context.font = font(23);
  if (isWide()) label(context, "Bruno", railX - 28, y, GOLD, "right");
}

function drawArrow(context, tip, back, y, reach, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(tip, y);
  context.lineTo(back, y - reach);
  context.lineTo(back, y + reach);
  context.fill();
}

/** Each line lights up as he passes it, and then fades. */
function drawTierLines(context, onScreen, elevator, pixelRatio) {
  const now = performance.now();
  const { startedAt, passedAt } = elevator.ride;
  const appeared = clamp((now - startedAt - 120) / 250, 0, 1);
  const left = isWide() ? 252 : 0;
  const right = innerWidth - (isWide() ? 112 : 56);

  TIERS.forEach(({ name, pts, color }, tier) => {
    const y = onScreen(elevator.lineDepth(tier));
    if (y < topMargin() || y > innerHeight + 20) return;
    const glow = passedAt[tier] ? Math.exp(-(now - passedAt[tier]) / 420) : 0;
    const strength = elevator.hasReached(tier) ? 0.75 + glow * 0.25 : 0.4;

    context.globalAlpha = strength * appeared;
    context.fillStyle = glow > 0.55 ? "#fff8e4" : color;
    context.shadowColor = color;
    context.shadowBlur = glow * 22 * pixelRatio; // shadows are measured in screen pixels
    for (let x = left; x < right; x += 12) context.fillRect(x, y - 1 - glow, 7, 3 + glow * 2);
    context.shadowBlur = 0;

    const text = `${name}  ${pts}`;
    if (isWide()) label(context, text, innerWidth - 130, y - 14, color, "right");
    else label(context, text, 12, y - 13, color, "left");
  });
}

/** The lit floor number over the elevator's doors. */
function drawElevatorSign(context, x, y, onScreen, elevator) {
  context.font = font(22);
  // on a phone a long floor name can run across the doors. It has the number in it, so the sign makes way
  const isCovered = (floor, i) => {
    const nameY = onScreen(i * FLOOR_HEIGHT) + 30;
    return Math.abs(nameY - y) < 24 && 40 + context.measureText(nameOnWall(floor)).width > x;
  };
  if (!isWide() && !elevator.ride && FLOORS.some(isCovered)) return;
  context.textAlign = "center";
  context.fillStyle = "#ffb84a";
  context.fillText(FLOORS[floorIndex(elevator.depth)].number, x, y);
}
