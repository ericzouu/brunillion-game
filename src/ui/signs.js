// The signs over the scene. Down the left are the floors' names, and down the right a button for each floor with a
// marker for Bruno. There's a lit sign over the elevator, and during a ride a dashed line shows how deep each tier
// goes. They're part of the page, so their letters are sharp while the scene's pixels are large.

import { FLOORS, TIERS } from "../config.js";
import { FLOOR_HEIGHT, floorIndex, isOnRoof } from "../core/building.js";
import { $, make } from "../lib/dom.js";
import { isWide, SCALE } from "../lib/layout.js";
import { clamp } from "../lib/numbers.js";

/** Where the styles put a floor's button and its name, down from the top of the floor in the page's pixels. */
const BUTTON_Y = (FLOOR_HEIGHT * SCALE) / 2;
const NAME_Y = 30;

/** Where a name starts, and how wide its letters are. They're all the same width in this font. */
const NAME_X = 16;
const LETTER_WIDTH = 9.2;

const building = make("div", "building"); // everything that moves with it
const floors = FLOORS.map(makeFloor);
const marker = make("div", "floor-marker");
const lines = TIERS.map(makeTierLine);
const elevatorSign = make("span", "elevator-sign");

marker.append(make("span", "outlined", "Bruno"));
building.append(make("div", "floor-rail"), ...floors.map(({ floor }) => floor), marker, ...lines);
$("signs").append(building, elevatorSign);

function makeFloor({ number, name, fact }) {
  const text = `${number === "A" ? "Level A" : number}  ${name}`;
  const floor = make("div", "floor");
  const label = make("span", "floor-name outlined", text);
  const button = make("span", "floor-button", number);
  if (fact) label.append(make("small", "", fact));
  floor.append(label, button);
  return { floor, label, button, labelEnd: NAME_X + text.length * LETTER_WIDTH };
}

function makeTierLine({ name, pts, color }) {
  const line = make("div", "tier-line");
  line.style.setProperty("--color", color);
  line.append(make("span", "outlined", `${name}  ${pts}`));
  return line;
}

/**
 * Keeps them in line with the scene.
 * @param {object} scene
 * @param {number} scene.cameraY the depth at the top of the window
 * @param {number} scene.height of the window, in the page's pixels
 * @param {number} scene.shaftX the elevator's middle, in the page's pixels
 * @param {Elevator} scene.elevator
 * @param {number} scene.dusk how far the lights are down behind a result, from 0 to 1
 */
export function update({ cameraY, height, shaftX, elevator, dusk }) {
  const view = {
    top: isWide() ? 80 : 112, // nothing shows above this, where the floor and the points are
    bottom: height,
    onPage: (depth) => (depth - cameraY) * SCALE,
  };
  building.style.opacity = (1 - dusk * 0.8).toFixed(2); // rounded, or it would never quite settle
  moveDown(building, view.onPage(0));
  moveDown(marker, elevator.depth * SCALE);
  showFloors(view, elevator);
  showTierLines(view, elevator);

  // this one moves in the scene's large pixels, like the elevator
  const signDepth = Math.round(elevator.carDepth) - Math.round(cameraY) - 68;
  const signY = signDepth * SCALE + 1;
  show(elevatorSign, dusk < 0.3 && !isNameAcross(shaftX, signY, view, elevator));
  elevatorSign.style.transform = `translate(${shaftX}px, ${signY}px)`;
  const { number } = FLOORS[floorIndex(elevator.depth)];
  if (elevatorSign.textContent !== number) elevatorSign.textContent = number;
}

/** Moves an element by whole pixels of the screen, so its letters stay sharp. */
function moveDown(element, distance) {
  const snapped = Math.round(distance * devicePixelRatio) / devicePixelRatio;
  element.style.transform = `translateY(${snapped}px)`;
}

/** Shows or hides an element. Setting `hidden` costs time even if nothing changes, so then it's skipped. */
function show(element, isShown) {
  if (element.hidden === isShown) element.hidden = !isShown;
}

function showFloors({ top, bottom, onPage }, { depth, ride }) {
  const current = isOnRoof(depth) ? -1 : floorIndex(depth);
  const hasRoom = isWide() || !ride; // on a phone, the names of the tiers go here during a ride
  floors.forEach(({ label, button }, i) => {
    const y = onPage(i * FLOOR_HEIGHT);
    const isInView = y + BUTTON_Y >= top && y + BUTTON_Y <= bottom + 30;
    show(button, isInView);
    button.classList.toggle("lit", i === current);
    show(label, isInView && hasRoom && y + NAME_Y > top);
  });
}

/** The lines are only there during a ride. */
function showTierLines({ top, bottom, onPage }, elevator) {
  const isInView = (tier) => {
    const y = onPage(elevator.lineDepth(tier));
    return y >= top && y <= bottom + 20;
  };
  lines.forEach((line, tier) => {
    const isShown = elevator.isMoving && isInView(tier);
    show(line, isShown);
    if (isShown) lightUp(line, tier, elevator);
  });
}

/** A line lights up as he passes it, and then fades. */
function lightUp(line, tier, elevator) {
  const { startedAt, passedAt } = elevator.ride;
  const now = performance.now();
  const appeared = clamp((now - startedAt - 120) / 250, 0, 1);
  const glow = passedAt[tier] ? Math.exp(-(now - passedAt[tier]) / 420) : 0;
  const strength = elevator.hasReached(tier) ? 0.75 + glow * 0.25 : 0.4;
  line.style.top = `${elevator.lineDepth(tier) * SCALE}px`;
  line.style.setProperty("--strength", `${Math.round(strength * appeared * 100)}%`);
  line.style.setProperty("--glow", glow.toFixed(2));
  line.classList.toggle("passed", glow > 0);
  line.classList.toggle("bright", glow > 0.55);
}

/**
 * On a phone a long floor name can run across the elevator's doors. It has the number in it, so the lit sign
 * makes way.
 */
function isNameAcross(x, y, { onPage }, { ride }) {
  if (isWide() || ride) return false;
  const signStart = x - 17; // with a little room before it
  return floors.some(({ labelEnd }, i) => {
    const nameY = onPage(i * FLOOR_HEIGHT) + NAME_Y;
    return Math.abs(nameY - y) < 24 && labelEnd > signStart;
  });
}
