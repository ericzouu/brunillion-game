// Paints whole pixels on a picture of the scene, with chance that comes out the same on every visit.

import { fillOval } from "../lib/canvas.js";
import { seededRandom } from "../lib/random.js";

/**
 * @param context the picture's drawing context
 * @param {number} groundY how far down the picture height 0 is, so y counts from the ground (or the roof)
 * @param {number} seed changing it rearranges everything that's placed by chance
 */
export function createBrush(context, groundY, seed) {
  const random = seededRandom(seed);
  return {
    /** A number from 0 up to `max`, or up to 1. */
    random,

    pick: (list) => list[Math.floor(random(list.length))],

    rect(x, y, width, height, color) {
      context.fillStyle = color;
      context.fillRect(
        Math.round(x),
        Math.round(y + groundY),
        Math.round(width),
        Math.round(height),
      );
    },

    oval(x, y, radiusX, radiusY, color) {
      fillOval(context, x, y + groundY, radiusX, radiusY, color);
    },

    /** Copies a finished picture, by its top left corner. */
    stamp(picture, x, y) {
      // y is rounded down, or a cloud that sticks out at the top would end up a pixel lower than in a taller window
      context.drawImage(picture, Math.trunc(x), Math.floor(y + groundY));
    },

    /** Leaves a rectangle clear, so whatever is behind the picture shows through. */
    erase(x, y, width, height) {
      context.clearRect(x, y + groundY, width, height);
    },

    /** Runs `paint` so that it only colors what's already painted. Clear places stay clear. */
    overPainted(paint, strength = 1) {
      context.globalCompositeOperation = "source-atop";
      context.globalAlpha = strength;
      paint();
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    },
  };
}
