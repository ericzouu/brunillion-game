// One layer of the view from the SciLi's windows, on its own picture so it can move by itself.

import { createCanvas, fillOval } from "../../lib/canvas.js";

/** Sizes are rounded up here, so even the smallest details show. */
export function createLayer(width, height) {
  const picture = createCanvas(width, height);
  const context = picture.getContext("2d");
  return {
    picture,
    context,

    rect(x, y, wide, tall, color) {
      context.fillStyle = color;
      context.fillRect(Math.round(x), Math.round(y), Math.ceil(wide), Math.ceil(tall));
    },

    oval(x, y, radiusX, radiusY, color) {
      const wide = Math.max(1, Math.trunc(radiusX));
      const tall = Math.max(1, Math.trunc(radiusY));
      fillOval(context, x, y, wide, tall, color);
    },
  };
}
