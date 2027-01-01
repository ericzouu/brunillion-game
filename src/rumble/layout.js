// Where everything goes, worked out from the size of the window.
//
// The table is painted small and then enlarged, so there are two kinds of pixels. Everything in the picture is
// measured in the picture's own pixels, and everything on the page in the page's.

import { clamp } from "../lib/numbers.js";

const SEATS = 0.77; // how far out on the table the plates are, where 1 is its edge
const LONG_NAME = 132; // the page's pixels that it takes up
const FLOOR = 290; // the page's pixels beside the table that are enough for answers to go there
const ANSWER_HEIGHT = 34; // the page's pixels

/** Where the rat's mouth is when it's wide open, from the middle of the table down, if his size is 1. */
const MOUTH = { top: -10, bottom: 15 };

/** Like above a phone's keyboard. There's only room for the essentials. */
export const isLow = (height) => height < 540;

/** Whether the menu has the table between its columns. The styles use the same sizes. */
const isMenuWide = (width, height) => width >= 1060 && height >= 600;

/**
 * Fits the table into the space that the page leaves for it. What it gets is in the page's pixels, and what it
 * gives back is in the picture's.
 * @param {object} page
 * @param {number} page.width
 * @param {number} page.height
 * @param {"menu" | "lobby" | "play" | "over"} page.screen
 * @param {number} page.headingBottom where the menu's heading ends
 * @param {number} page.questionBottom where the space for the question ends
 * @param {{ width: number, height: number }} page.lobby the size of the lobby's box
 */
export function layOutTable(page) {
  const pixel = Math.max(2, Math.round(Math.min(page.width / 400, page.height / 290)));
  const width = Math.max(1, Math.ceil(page.width / pixel)); // a window can open without a size
  const height = Math.max(1, Math.ceil(page.height / pixel));

  const space = { middle: width / 2, widest: width * 0.47, ...spaceOn(page, pixel) };
  const top = space.above / pixel;
  const bottom = height - space.below / pixel;
  const free = Math.max(60, bottom - top);

  const fill = isLow(page.height) ? 0.8 : 0.68;
  const roundness = width < height ? 1.05 : 0.76;
  const radiusX = Math.round(Math.min(space.widest, free * fill));
  const radiusY = Math.round(Math.min(free / 2, radiusX * roundness));
  return {
    pixel,
    width,
    height,
    x: Math.round(space.middle),
    y: Math.round(top + free / 2),
    radiusX,
    radiusY,
    donutRadius: Math.max(9, Math.round(Math.min(radiusX, radiusY * 1.25) * 0.125)),
    ratSize: Math.max(0.4, Math.min(radiusY / 78, radiusX / 105) * 0.42),
    isInView: page.screen !== "menu" || isMenuWide(page.width, page.height), // a small menu covers it
  };
}

/** What the page needs above and below the table. Some screens also need the table to be off the middle. */
function spaceOn({ width, height, screen, headingBottom, questionBottom, lobby }, pixel) {
  const below = isLow(height) ? 96 : 160;
  if (screen === "play" || screen === "over") return { above: questionBottom + 14, below };

  if (screen === "lobby") {
    const isBesideLobby = isLow(height) && width >= 640; // the styles use the same sizes
    if (!isBesideLobby) return { above: 70, below: lobby.height + 60 };
    const middle = (width - lobby.width - 14) / 2;
    const widestForNames = (middle - LONG_NAME / 2) / SEATS;
    return {
      above: 70,
      below: 44,
      middle: middle / pixel,
      widest: Math.min(middle - 13, widestForNames) / pixel,
    };
  }

  if (!isMenuWide(width, height)) return { above: isLow(height) ? 64 : 256, below };
  return {
    above: headingBottom + 20,
    below: 60,
    middle: (width / 2 + 10) / pixel,
    widest: (width - 760) / 2 / pixel,
  };
}

/**
 * Seats the players around the table. You're nearest, and the others follow clockwise.
 * @returns {Map<number, { x: number, y: number, angle: number, radius: number }>} everyone's donut, by their id
 */
export function seatPlayers(table, ids, me) {
  const isCrowded = ids.length > 7 && table.width < 260;
  const radius = isCrowded ? Math.round(table.donutRadius * 0.82) : table.donutRadius;
  const first = Math.max(0, ids.indexOf(me));

  const seatAt = (i) => {
    const turn = ((i - first + ids.length) % ids.length) / ids.length;
    const angle = (turn + 0.25) * Math.PI * 2;
    const x = table.x + Math.cos(angle) * table.radiusX * SEATS;
    const y = table.y + Math.sin(angle) * table.radiusY * SEATS - 2;
    return { x, y, angle, radius };
  };
  return new Map(ids.map((id, i) => [id, seatAt(i)]));
}

/** Where the bar and the name under a donut start, in the page's pixels. */
export const nameSpot = (table, seat) => ({
  x: seat.x * table.pixel,
  y: (seat.y + seat.radius * 1.12) * table.pixel,
});

/** Where words start to float up from a donut, in the page's pixels. */
export const wordsSpot = (table, seat) => ({
  x: seat.x * table.pixel,
  y: (seat.y - table.donutRadius * 1.9) * table.pixel,
});

/** Whether a seat is to the left or the right of the rat, and not in front of him or behind him. */
const isBesideRat = (seat) => Math.abs(Math.cos(seat.angle)) > 0.3;

const hasFloorBeside = (table, pageWidth) => pageWidth / 2 - table.radiusX * table.pixel > FLOOR;

/**
 * How wide an answer may be, in the page's pixels, so that it doesn't cover the rat's mouth. An older one leaves room
 * for the answers on the other side too.
 */
export function widestAnswer(table, seat, pageWidth, isOld) {
  if (!isBesideRat(seat) || hasFloorBeside(table, pageWidth)) return Infinity;
  const middle = seat.y - seat.radius * 0.35; // of the answer's box. See answerSpot()
  const isInRatsRow = Math.abs(middle - table.y) < 30 * table.ratSize;
  if (!isInRatsRow && !isOld) return Infinity;
  const reach =
    Math.abs(seat.x - table.x) - seat.radius * 0.75 - (isInRatsRow ? 17 * table.ratSize : 1);
  return Math.max(70, reach * table.pixel);
}

/**
 * Where the middle of an answer's box goes, in the page's pixels. It's beside the donut, on the floor if there's
 * enough of it, and otherwise on the table. For the seats in front of the rat and behind him, it's between them if
 * it doesn't cover his mouth there.
 * @param {{ width: number, height: number }} box
 */
export function answerSpot(table, seat, box, pageWidth) {
  const halfWidth = box.width / 2;
  const radius = seat.radius * table.pixel;
  const x = seat.x * table.pixel;
  const y = seat.y * table.pixel;
  const insideWindow = (middle) => clamp(middle, halfWidth + 8, pageWidth - halfWidth - 8);
  const beside = (way) => ({ x: insideWindow(x + way), y: y - radius * 0.35 });

  if (isBesideRat(seat)) {
    const side = Math.sign(Math.cos(seat.angle));
    const isOnFloor = hasFloorBeside(table, pageWidth);
    return beside(side * (isOnFloor ? radius * 1.5 + halfWidth : -radius * 0.75 - halfWidth));
  }

  const isNear = seat.y > table.y;
  const toRat = isNear ? -1 : 1; // up or down
  const nameHeight = pageWidth <= 520 ? 42 : 48; // with the bar above it
  const start = isNear ? y - radius * 1.5 : y + radius * 1.25 + nameHeight;
  const mouth = (table.y + (isNear ? MOUTH.bottom : MOUTH.top) * table.ratSize) * table.pixel;
  const hasRoom = (mouth - start) * toRat >= ANSWER_HEIGHT;
  if (!hasRoom) return beside(radius * 1.5 + halfWidth);
  return { x: insideWindow(x), y: start + (toRat * box.height) / 2 };
}
