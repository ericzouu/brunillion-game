// Soft light, made of ovals inside each other. Painting one takes hundreds of rows, so each glow is painted once
// and then only copied.

import { createCanvas, fillOval } from "../lib/canvas.js";

/**
 * @param ovals the [radiusX, radiusY] of each one
 * @param {string} color what each one adds. Where they overlap it adds up
 */
export function paintGlow(ovals, color) {
  const reachX = Math.max(...ovals.map(([radiusX]) => radiusX));
  const reachY = Math.max(...ovals.map(([, radiusY]) => radiusY));
  const picture = createCanvas(reachX * 2 + 1, reachY * 2 + 1);
  const context = picture.getContext("2d");
  context.globalCompositeOperation = "lighter";
  for (const [radiusX, radiusY] of ovals) {
    fillOval(context, reachX, reachY, radiusX, radiusY, color);
  }
  return picture;
}

/** Brightens what's already painted around a point. `strength` goes from 0 to 1. */
export function addGlow(context, glow, x, y, strength = 1) {
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = strength;
  context.drawImage(glow, Math.round(x) - (glow.width >> 1), Math.round(y) - (glow.height >> 1));
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
}
