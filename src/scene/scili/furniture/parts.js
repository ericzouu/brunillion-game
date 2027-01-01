// What most of the furniture is made of: students, chairs and tables.
// `floor` is how far down the floor they stand on is.

import { INK, METAL_DARK, WOOD_DARK, WOOD_LIGHT } from "../materials.js";

const COATS = ["#b3303a", "#4f8577", "#e0a22c", "#3f5f86", "#744a78", "#c97530", "#e8dcc0"];
const SKIN = ["#f0c49a", "#c98d5e", "#8a5636", "#e2ab7d", "#5f3a26"];
const HAIR = ["#2b1a14", "#5a3420", "#a8662f", "#1c1a22", "#d9a54e"];
const PANTS = ["#34405c", "#2c2b3a", "#5b4a3e"];

/** A student at a table, reaching for the book or the keyboard in front of them. */
export function paintSeatedStudent(brush, x, floor) {
  const { rect } = brush;
  const look = pickLook(brush);
  const hips = floor - 14;
  rect(x - 4, hips, 13, 5, look.pants);
  rect(x + 6, hips, 4, 14, look.pants);
  rect(x + 6, floor - 2, 7, 2, INK);
  paintTorso(brush, x, hips, look);
  rect(x + 4, hips - 13, 8, 3, look.coat);
  rect(x + 12, hips - 13, 3, 3, look.skin);
  paintHead(brush, x, hips, look);
}

export function paintStandingStudent(brush, x, floor) {
  const { rect } = brush;
  const look = pickLook(brush);
  const hips = floor - 22;
  rect(x - 5, hips, 4, 22, look.pants);
  rect(x + 1, hips, 4, 22, look.pants);
  rect(x - 5, floor - 2, 6, 2, INK);
  rect(x + 1, floor - 2, 6, 2, INK);
  paintTorso(brush, x, hips, look);
  rect(x + 5, hips - 3, 3, 3, look.skin);
  rect(x + 5, hips - 13, 3, 11, look.coat);
  paintHead(brush, x, hips, look);
}

function pickLook({ pick }) {
  return { coat: pick(COATS), skin: pick(SKIN), hair: pick(HAIR), pants: pick(PANTS) };
}

function paintTorso({ rect }, x, hips, { coat }) {
  rect(x - 6, hips - 18, 12, 19, coat);
  rect(x - 6, hips - 18, 2, 19, "rgba(255,255,255,.18)");
  rect(x + 4, hips - 18, 2, 19, "rgba(0,0,0,.2)");
  rect(x - 2, hips - 14, 3, 12, "rgba(0,0,0,.18)");
}

function paintHead({ rect, oval, random }, x, hips, { skin, hair }) {
  oval(x, hips - 24, 5, 6, skin);
  oval(x - 1, hips - 28, 5, 3, hair);
  rect(x - 6, hips - 28, 3, 7 + random(7), hair);
  rect(x + 2, hips - 25, 1, 2, INK);
}

export function paintChair({ rect }, x, floor, color) {
  rect(x, floor - 30, 3, 18, color);
  rect(x, floor - 15, 13, 3, color);
  rect(x + 1, floor - 12, 1, 12, METAL_DARK);
  rect(x + 11, floor - 12, 1, 12, METAL_DARK);
}

export function paintTable({ rect }, x, floor, width) {
  rect(x, floor - 25, width, 3, WOOD_LIGHT);
  rect(x, floor - 22, width, 1, WOOD_DARK);
  rect(x + 3, floor - 21, 2, 21, WOOD_DARK);
  rect(x + width - 5, floor - 21, 2, 21, WOOD_DARK);
}
