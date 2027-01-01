// Bruno: a small round bear cub sitting up, hugging his donut.
// He's built from shaded ovals and then outlined. Each pose is painted once and kept.

import { createCanvas } from "../lib/canvas.js";
import { clamp } from "../lib/numbers.js";
import { JEANS, SHIRT } from "./clothes.js";
import { DONUT } from "./donut.js";

/** The width and height of the picture. */
export const BEAR_SIZE = 60;

const MIDDLE = BEAR_SIZE / 2;
const SCALE = 0.62; // his body is planned larger than it's painted

// light to dark
const FUR = ["#e8a868", "#d08c4c", "#b27038", "#90552a", "#6e3d1e", "#502a14", "#381c0d"];
const INNER_EAR = ["#a35a42", "#8d4935", "#763a29"];
const MUZZLE = ["#ffeccb", "#f8d8a8", "#e8bf88", "#cc9a60", "#a8763f"];
const DARK = "#24110a"; // nose and eyes
const OUTLINE = "#34190c";

const poses = new Map();

/**
 * A picture of Bruno facing right.
 * @param {object} pose
 * @param {number} [pose.pitch] how far he leans forward, in degrees
 * @param {number} [pose.step] which way his legs swing: -1, 0 or 1
 * @param {number} [pose.breath] 1 with his chest up, 0 with it down
 * @param {boolean} [pose.blink]
 * @param {boolean} [pose.flip] face left instead
 * @param {number} [pose.wave] which way he waves the donut: -1 or 1, or 0 to hold it
 * @param {boolean} [pose.dressed]
 */
export function bearPicture({
  pitch = 0,
  step = 0,
  breath = 0,
  blink = false,
  flip = false,
  wave = 0,
  dressed = false,
} = {}) {
  const id = [pitch, step, breath, blink, flip, wave, dressed].join();
  if (!poses.has(id)) {
    poses.set(id, paintBear({ pitch, step, breath, blink, flip, wave, dressed }));
  }
  return poses.get(id);
}

const rotate = (x, y, angle) => [
  x * Math.cos(angle) - y * Math.sin(angle),
  x * Math.sin(angle) + y * Math.cos(angle),
];

/** A number from 0 to 1 that looks random but is always the same for the same spot. */
function fuzz(x, y) {
  const noise = Math.sin(x * 12.99 + y * 78.23) * 43758.5;
  return noise - Math.floor(noise);
}

function paintBear({ pitch, step, breath, blink, flip, wave, dressed }) {
  const picture = createCanvas(BEAR_SIZE, BEAR_SIZE);
  const context = picture.getContext("2d");
  if (flip) {
    context.translate(BEAR_SIZE, 0);
    context.scale(-1, 1);
  }

  const { dot, oval, limb, donut } = bearBrush(context, { lean: (pitch * Math.PI) / 180, flip });
  const top = dressed ? SHIRT : FUR;
  const bottoms = dressed ? JEANS : FUR;
  const paddle = step * 0.45;

  // from back to front, starting with his far leg and arm
  limb({ at: [0, 12], length: 5, width: 3.4, swing: 1.45 - paddle, shade: 1.5, colors: bottoms });
  limb({ at: [3, 1], length: 6, width: 3, swing: 1.1, shade: 1.5, colors: top });
  oval({ at: [-13.5, 13], size: [3.2, 3.2], shade: 0.2 }); // tail
  oval({ at: [-3, 6], size: [10.4, 12], colors: top }); // body
  oval({ at: [3.6, 7], size: [4.6, 7.6], shade: dressed ? -0.4 : -1.2, colors: top }); // pale belly
  oval({ at: [-5, 12.5], size: [8, 6.8], colors: bottoms }); // haunch
  limb({ at: [-2, 13], length: 6, width: 3.8, swing: 1.4 + paddle, shade: -0.2, colors: bottoms });

  if (wave) {
    const swing = -2.45 + wave * 0.28;
    limb({ at: [-5, 0], length: 12, width: 3.2, swing, shade: 0.2 });
    donut(-5 + Math.sin(swing) * 18, Math.cos(swing) * 18);
  }

  const dive = Math.max(0, pitch) / 60; // his head tucks in as he dives
  const x = 4.5 + dive * 2;
  const y = -9 - breath * 1.4 + dive;
  oval({ at: [x + 5.5, y - 9], size: [4.2, 4.4], shade: 1.2 }); // far ear
  oval({ at: [x, y], size: [11, 10], shade: -0.2 }); // head
  oval({ at: [x - 5.5, y - 8.5], size: [5, 5], turn: -0.2, shade: -0.4 }); // near ear
  oval({ at: [x - 5, y - 8], size: [2.6, 2.8], colors: INNER_EAR });
  oval({ at: [x + 9, y + 3.4], size: [5.2, 4.2], turn: 0.05, shade: -0.8, colors: MUZZLE });
  dot([x + 13.2, y + 1], DARK, { from: [-1, -1], size: [3, 2] }); // nose
  if (blink) {
    dot([x + 3.6, y - 0.4], DARK, { from: [-1, 0], size: [3, 1] });
  } else {
    dot([x + 3.6, y - 0.4], DARK, { from: [-1, -1], size: [3, 4] });
    dot([x + 3.6, y - 0.4], "#ffffff", { from: [0, -1], size: [2, 2] });
  }

  // the donut in his lap, with his near arm over it
  if (!wave) donut(13, 6.5);
  limb({
    at: [1, 2],
    length: 7.5,
    width: 3.2,
    swing: 1.05 + paddle * 0.3,
    shade: -0.4,
    colors: top,
  });

  outline(context);
  return picture;
}

/**
 * What a bear is painted with. Places are measured from the middle of his body before he leans, and a
 * higher shade is darker.
 */
function bearBrush(context, { lean, flip }) {
  const put = (x, y, color, width = 1, height = 1) => {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), width, height);
  };

  /** Where a point on his body lands in the picture. */
  const place = (x, y) => {
    const [across, down] = rotate(x * SCALE, y * SCALE, lean);
    return [MIDDLE + across, MIDDLE + down];
  };

  /** A flat patch of whole pixels that doesn't lean, for his face. */
  function dot(at, color, { from = [0, 0], size = [1, 1] } = {}) {
    const [x, y] = place(...at);
    put(x + from[0], y + from[1], color, ...size);
  }

  /** One round, furry section, lit from the top left. */
  function oval({ at, size, turn = 0, shade = 0, colors = FUR }) {
    const [centerX, centerY] = place(...at);
    const [radiusX, radiusY] = size.map((radius) => radius * SCALE);
    const angle = lean + turn;
    const reach = Math.ceil(Math.max(radiusX, radiusY)) + 1;
    const side = flip ? -1 : 1;

    for (let row = -reach; row <= reach; row++) {
      for (let column = -reach; column <= reach; column++) {
        const x = Math.round(centerX) + column;
        const y = Math.round(centerY) + row;
        const [u, v] = rotate(x - centerX, y - centerY, -angle);
        const across = u / radiusX;
        const down = v / radiusY;
        const fromCenter = across * across + down * down; // 1 at the edge
        if (fromCenter > 1) continue;

        const [lightX, lightY] = rotate(across, down, angle);
        const height = Math.sqrt(1 - fromCenter);
        const light = -lightX * 0.34 * side - lightY * 0.62 + height * 0.62;
        const coat = (fuzz(Math.round(u / 2), Math.round(v)) - 0.5) * 0.13;
        let tone = (1 - light) * 5.2 + coat * 3.6 + shade - 0.2;
        // a dark crease where one section tucks under the next
        if (fromCenter > 0.7 && lightX * 0.5 * side + lightY > 0.1) tone += 1.5;
        put(x, y, colors[clamp(Math.floor(tone), 0, colors.length - 1)]);
      }
    }
  }

  /** A leg or arm with a paw at the end. `swing` is its angle: 0 hangs straight down. */
  function limb({ at: [x, y], length, width, swing, shade, colors }) {
    const dx = Math.sin(swing);
    const dy = Math.cos(swing);
    const pawX = x + dx * length;
    const pawY = y + dy * length;
    const middle = [x + dx * length * 0.45, y + dy * length * 0.45];
    oval({ at: middle, size: [width, length * 0.62], turn: -swing, shade, colors });

    const paw = [pawX + dy * 1.4, pawY - dx * 1.4];
    oval({ at: paw, size: [4.2, 3], turn: -swing, shade: shade + 0.2 });
    for (const toe of [-0.6, 1.4]) {
      const claw = [pawX + dy * 5.4 + dx * toe, pawY - dx * 5.4 + dy * toe];
      dot(claw, shade > 1 ? "#c98f5c" : "#ffe3b8");
    }
  }

  function donut(x, y) {
    const [across, down] = place(x, y);
    context.drawImage(DONUT, Math.round(across - 5), Math.round(down - 5));
  }

  return { dot, oval, limb, donut };
}

/** Darkens every clear pixel that touches a painted one. */
function outline(context) {
  const { data } = context.getImageData(0, 0, BEAR_SIZE, BEAR_SIZE);
  const isPainted = (x, y) =>
    x >= 0 && y >= 0 && x < BEAR_SIZE && y < BEAR_SIZE && data[(y * BEAR_SIZE + x) * 4 + 3] > 0;

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = OUTLINE;
  for (let y = 0; y < BEAR_SIZE; y++) {
    for (let x = 0; x < BEAR_SIZE; x++) {
      const touches =
        isPainted(x - 1, y) || isPainted(x + 1, y) || isPainted(x, y - 1) || isPainted(x, y + 1);
      if (touches && !isPainted(x, y)) context.fillRect(x, y, 1, 1);
    }
  }
}
