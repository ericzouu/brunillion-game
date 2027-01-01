// The dusk sky and its clouds, both on the title screen and through the SciLi's windows.

import { createCanvas, fillOval } from "../lib/canvas.js";

// from the top of the sky down to the horizon
const DUSK = [
  "#2f2b54",
  "#43335f",
  "#5c3d69",
  "#7c4a72",
  "#a05a74",
  "#c46d6e",
  "#e2896a",
  "#f4ac6e",
  "#fbcb85",
  "#fde2a6",
];

// a 4 by 4 pattern that blends two colors by mixing their pixels
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** "#2f2b54" as the one number that stands for it in a picture's memory. */
function toPixel(color) {
  const channels = [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
  return new Uint32Array(Uint8Array.of(...channels, 255).buffer)[0];
}

/** Fills the picture with sky, down to `horizon`, with a low sun melting into it at `sunX`. */
export function paintSky(context, width, horizon, sunX) {
  const image = context.createImageData(width, horizon);
  const pixels = new Uint32Array(image.data.buffer);
  const colors = DUSK.map(toPixel);

  for (let y = 0; y < horizon; y++) {
    const height = horizon - y;
    const dusk = (1 - Math.min(1, height / 300)) * 8.2;
    for (let x = 0; x < width; x++) {
      const fromSun = Math.sqrt((x - sunX) ** 2 + ((height - 16) * 1.25) ** 2);
      const warmth = Math.max(0, 1 - fromSun / 150) * 2.1;
      const shade = Math.min(8.99, dusk + warmth);
      const threshold = (DITHER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      pixels[y * width + x] = colors[Math.floor(shade) + (shade % 1 > threshold ? 1 : 0)];
    }
  }
  context.putImageData(image, 0, 0);

  fillOval(context, sunX, horizon - 16, 21, 21, "#fdd08a");
  fillOval(context, sunX, horizon - 16, 18, 18, "#fee6ae");
  fillOval(context, sunX - 2, horizon - 18, 13, 13, "#fff6d8");
}

/** One long cloud, lit from below by the sun. */
export function paintCloud(random) {
  const width = Math.floor(70 + random(90));
  const picture = createCanvas(width + 24, 34);
  const context = picture.getContext("2d");

  const count = Math.floor(width / 9);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const middle = Math.sin(((i + 0.5) / count) * Math.PI); // 0 at the ends of the cloud, 1 in the middle
    puffs.push({
      x: 12 + i * 9 + random(5),
      y: 20 - middle * random(7),
      radiusX: Math.floor(7 + random(6)),
      radiusY: Math.floor(2 + middle * (3 + random(4))),
    });
  }

  for (const { x, y, radiusX, radiusY } of puffs) {
    fillOval(context, x, y, radiusX, radiusY, "#8d5a78");
  }
  for (const { x, y, radiusX, radiusY } of puffs) {
    fillOval(context, x, y + 1.5, radiusX - 1, Math.max(1, radiusY - 1), "#c07a80");
  }
  for (const { x, y, radiusX, radiusY } of puffs) {
    const glow = Math.max(1, Math.floor(radiusY * 0.5));
    fillOval(context, x + 1, y + radiusY * 0.6 + 1, radiusX - 2, glow, "#f0a883");
  }
  for (const { x, y, radiusX, radiusY } of puffs) {
    if (random() <= 0.3) continue;
    context.fillStyle = "#ffdca6";
    context.fillRect(Math.floor(x - radiusX * 0.5), Math.floor(y + radiusY + 1), radiusX, 1);
  }
  return picture;
}
