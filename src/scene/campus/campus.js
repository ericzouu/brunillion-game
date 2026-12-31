// The title screen's scenery: the campus at dusk, and the ground under it.

import { createCanvas } from "../../lib/canvas.js";
import { clamp } from "../../lib/numbers.js";
import { createBrush } from "../brush.js";
import { paintCloud, paintSky } from "../sky.js";
import { paintCampusCenter, paintGates, paintSciLiOutside } from "./buildings.js";
import { drawFallingLeaves } from "./leaves.js";

/** How much of the picture is above the ground, and how much is below. */
export const SKY_HEIGHT = 900;
const UNDERGROUND = 800;

/** How much of the cutout is above the ground. Under that it has a strip of grass and soil. */
export const CUTOUT_ABOVE = 130;
const CUTOUT_BELOW = 20;

const AUTUMN_RED = { base: "#cf5f2c", light: "#ea8542", dark: "#a0401f" };
const AUTUMN_GOLD = { base: "#dd962c", light: "#f7bd45", dark: "#b06c1b" };
const LAMP_IRON = "#2a1a1c";

/**
 * @returns `picture`, the whole scene, and `cutout`, the buildings and trees without the sky. The cutout is
 *   for the view from inside the SciLi, so the SciLi isn't in it.
 */
export function paintCampus(width) {
  const picture = createCanvas(width, SKY_HEIGHT + UNDERGROUND);
  const context = picture.getContext("2d");
  const brush = createBrush(context, SKY_HEIGHT, 1764);
  const center = Math.floor(width / 2);
  const sciLi = center + Math.round(clamp(width / 2 - 58, 88, 142));

  // the sun goes down behind the hill
  paintSky(context, width, 0, SKY_HEIGHT, center + 60);
  paintStarsAndClouds(brush, width);
  const top = SKY_HEIGHT - CUTOUT_ABOVE;
  const emptySky = context.getImageData(0, top, width, CUTOUT_ABOVE).data;

  paintDistance(brush, width);
  paintCampusCenter(brush, center - 256);
  paintSciLiOutside(brush, sciLi);
  paintGates(brush, center - 82);
  paintTrees(brush, center, sciLi);
  paintPath(brush, center);

  paintSoil(brush, width);
  paintTopsoil(brush, width);
  paintGrass(brush, width);
  return { picture, cutout: cutOut(picture, emptySky, width) };
}

/** Draws the part that's on screen, with leaves falling in front of it. */
export function drawCampus(context, { picture }, camera, now) {
  const cameraY = Math.round(camera.y);
  context.drawImage(picture, camera.shakeX, -(cameraY + SKY_HEIGHT));
  drawFallingLeaves(context, context.canvas.width, -cameraY, now);
}

function paintStarsAndClouds({ rect, random, pick, stamp }, width) {
  for (let i = 0; i < width / 3; i++) {
    rect(random(width), -230 - random(560), 1, 1, pick(["#ffe9c4", "#c9a9b8", "#9d86ac"]));
  }
  for (let i = 0; i < width / 46; i++) {
    stamp(paintCloud(random), random(width + 80) - 80, -120 - random(230));
  }
}

/** A far ridge, and the rooftops in front of it. */
function paintDistance({ rect, random }, width) {
  for (let x = 0; x < width; x++) {
    rect(x, -26 - Math.sin(x / 47) * 7 - Math.sin(x / 19) * 3, 1, 40, "#a5596a");
  }

  let x = 0;
  while (x < width) {
    const wide = Math.floor(12 + random(26));
    const tall = Math.floor(14 + random(22));
    rect(x, -tall, wide, tall, "#7d4459");
    const isPitched = random() > 0.5;
    if (isPitched) {
      for (let i = 0; i < wide / 2; i++) rect(x + i, -tall - i * 0.6, wide - i * 2, 1, "#6c3a50");
    }
    for (let i = 4; i < wide - 4; i += 6) {
      if (random() > 0.45) rect(x + i, -tall + 6, 2, 3, "#f3b56c"); // a lit window
    }
    const hasChimney = random() > 0.8;
    if (hasChimney) {
      rect(x + wide / 2 - 2, -tall - 14, 4, 14, "#6c3a50");
      rect(x + wide / 2 - 1, -tall - 22, 2, 8, "#6c3a50");
    }
    x += wide;
  }
}

function paintTrees(brush, center, sciLi) {
  const trees = [
    [center - 264, 30, AUTUMN_RED],
    [center + 36, 24, AUTUMN_GOLD],
    [center + 74, 20, AUTUMN_RED],
    [sciLi + 72, 28, AUTUMN_GOLD],
    [sciLi + 110, 22, AUTUMN_RED],
    [center - 296, 24, AUTUMN_GOLD],
    [sciLi + 158, 27, AUTUMN_RED],
    [center - 338, 28, AUTUMN_RED],
    [sciLi + 204, 23, AUTUMN_GOLD],
    [center - 380, 22, AUTUMN_GOLD],
  ];
  for (const [x, height, colors] of trees) paintTree(brush, x, height, colors);
}

function paintTree({ rect, oval, random, pick }, x, height, { base, light, dark }) {
  for (let i = 0; i < height; i++) {
    const flare = i < 4 ? 1 : 0; // the trunk is wider at its foot
    rect(x - 2 - flare, -i, 4 + flare * 2, 1, i % 5 ? "#54341f" : "#3d2416");
  }
  rect(x - 2, -height, 1, height, "#7a5233");

  // a round crown of leaves, lit from the top left
  for (let i = 0; i < 46; i++) {
    const angle = random(6.28);
    const reach = Math.sqrt(random());
    const dx = Math.cos(angle) * reach * 19;
    const dy = Math.sin(angle) * reach * 15;
    const radiusX = Math.floor(3 + random(3));
    const radiusY = Math.floor(2 + random(3));
    const color = dx + dy > 9 ? dark : dx + dy < -7 ? light : base;
    oval(x + dx, -height - 11 + dy, radiusX, radiusY, color);
  }
  for (let i = 0; i < 60; i++) {
    rect(x - 19 + random(38), -height - 24 + random(28), 2, 1, pick([base, light, dark]));
  }
}

/** Lamp posts, benches and a hedge out front. */
function paintPath({ rect, oval, random }, center) {
  for (const offset of [-268, -176, -24, 22, 92, 214, 300]) {
    const x = center + offset;
    rect(x, -27, 1, 27, LAMP_IRON);
    rect(x - 1, -2, 3, 2, LAMP_IRON);
    rect(x - 2, -32, 5, 5, "#ffe7a6");
    rect(x - 1, -33, 3, 1, LAMP_IRON);
    oval(x, -30, 12, 12, "rgba(255,214,130,0.08)");
    oval(x, -30, 8, 8, "rgba(255,214,130,0.1)");
    oval(x, -30, 5, 5, "rgba(255,214,130,0.14)");
  }
  for (const offset of [-196, 56, 250]) {
    const x = center + offset;
    rect(x, -8, 18, 2, "#8a5a38");
    rect(x, -5, 18, 2, "#a8713f");
    rect(x + 2, -3, 1, 3, LAMP_IRON);
    rect(x + 15, -3, 1, 3, LAMP_IRON);
  }
  for (let i = 0; i < 26; i++) {
    const x = center - 276 + i * 8 + random(5);
    oval(x, -2, 4, 3, "#4b5f2e");
    oval(x - 1, -3, 3, 2, "#6c8238");
    rect(x - 2 + random(4), -5, 1, 1, "#a9b552");
  }
}

/** Earth, with specks and stones. */
function paintSoil({ rect, oval, random, pick }, width) {
  const area = width * UNDERGROUND;
  const specks = ["#916241", "#916241", "#623d27", "#623d27", "#a87a52"];
  rect(0, 0, width, UNDERGROUND, "#7b5033");
  for (let i = 0; i < area / 34; i++) {
    rect(random(width), random(UNDERGROUND), 1 + random(3), 1 + random(1.6), pick(specks));
  }
  for (let i = 0; i < area / 2600; i++) {
    const x = random(width);
    const y = 14 + random(UNDERGROUND);
    const size = Math.floor(2 + random(4));
    oval(x, y + 1, size + 1, size, "#623d27");
    oval(x, y, size, size - 1, "#916241");
    oval(x - 1, y - 1, size >> 1, size >> 2, "#a87a52");
  }
}

/** Bones and acorns, not far down. */
function paintTopsoil({ rect, oval, random }, width) {
  for (let i = 0; i < width / 34; i++) {
    const x = random(width);
    const y = 60 + random(270);
    const isBone = random() > 0.5;
    if (isBone) {
      rect(x, y, 18, 3, "#eadbbd");
      rect(x, y + 2, 18, 1, "#b9a184");
      for (const offset of [-1, 18]) {
        oval(x + offset, y - 1, 2, 2, "#eadbbd");
        oval(x + offset, y + 3, 2, 2, "#d8c6a4");
      }
    } else {
      oval(x, y + 4, 4, 5, "#c98a45");
      oval(x - 1, y + 3, 1, 3, "#e3ac68");
      oval(x, y - 1, 5, 2, "#4d2d1a");
      rect(x - 4, y - 2, 8, 1, "#7a5233");
      rect(x, y - 6, 1, 3, "#4d2d1a");
    }
  }
}

/** Grass, and the leaves that fell on it. */
function paintGrass({ rect, random, pick }, width) {
  rect(0, 0, width, 7, "#5d8534");
  for (let x = 0; x < width; x++) {
    rect(x, 6, 1, 1 + random(7), pick(["#5d8534", "#4b6f2a"]));
    rect(x, -random(4), 1, 5, pick(["#8fb548", "#76a03c", "#a9c95c"]));
  }
  for (let i = 0; i < width / 7; i++) {
    rect(random(width), 1 + random(4), 2, 1, pick(["#e57c3a", "#f4b528", "#c9572c"]));
  }
}

/** Lifts the buildings and trees off the sky, and leaves out the space where the SciLi stands. */
function cutOut(picture, emptySky, width) {
  const cutout = createCanvas(width, CUTOUT_ABOVE + CUTOUT_BELOW);
  const context = cutout.getContext("2d");
  context.drawImage(picture, 0, CUTOUT_ABOVE - SKY_HEIGHT);
  const image = context.getImageData(0, 0, width, CUTOUT_ABOVE);
  const { data } = image;

  for (let y = 0; y < CUTOUT_ABOVE; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const isSky = [0, 1, 2].every((channel) => data[at + channel] === emptySky[at + channel]);
      const isSciLi = y < 50 || Math.abs(x - width / 2 - 143) < 62;
      if (isSky || isSciLi) data[at + 3] = 0;
    }
  }
  context.putImageData(image, 0, 0);
  return cutout;
}
