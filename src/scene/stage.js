// The canvas that fills the window. The scene is painted small and then enlarged, so each of its pixels covers
// two of the page's. Text that has to stay sharp is drawn on the screen afterwards.

import { createCanvas } from "../lib/canvas.js";

/** The page's pixels for each pixel of the scene. */
export const SCALE = 2;

/** Whether there's room beside the middle column. The styles switch layout at the same width. */
export const isWide = () => innerWidth >= 760;

export class Stage {
  /** The size of the scene, in its own pixels. */
  width = 0;
  height = 0;

  /** Where the scene is painted. */
  art = null;

  /** Screen pixels for each of the page's pixels. */
  pixelRatio = 1;

  #screen;

  constructor(canvas) {
    this.#screen = canvas.getContext("2d");
  }

  /** Fits the window again. What was on the canvas is lost. */
  resize() {
    this.pixelRatio = window.devicePixelRatio || 1;
    this.width = Math.ceil(innerWidth / SCALE);
    this.height = Math.ceil(innerHeight / SCALE);
    this.#screen.canvas.width = innerWidth * this.pixelRatio;
    this.#screen.canvas.height = innerHeight * this.pixelRatio;
    this.art = createCanvas(this.width, this.height).getContext("2d");
  }

  /** Wipes the scene, ready for the next frame. */
  clear() {
    this.art.clearRect(0, 0, this.width, this.height);
  }

  /** Puts the finished scene on the screen. */
  present() {
    const scale = SCALE * this.pixelRatio;
    this.#screen.imageSmoothingEnabled = false;
    this.#screen.drawImage(this.art.canvas, 0, 0, this.width * scale, this.height * scale);
  }

  /** Draws over the scene, measured in the page's pixels. `draw` gets the drawing context. */
  drawOver(draw) {
    this.#screen.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    draw(this.#screen);
    this.#screen.setTransform(1, 0, 0, 1, 0, 0);
  }
}
