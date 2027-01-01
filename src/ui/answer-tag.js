// The answer on a tag that sinks just above Bruno during a ride, and sways harder the faster they fall.

import { reducedMotion } from "../environment.js";
import { $ } from "../lib/dom.js";
import { clamp } from "../lib/numbers.js";

const HEIGHT_ABOVE_FLOOR = 238;
const EDGE_LEFT = 12; // room to keep at the sides. The styles make the tag narrow enough for it
const EDGE_RIGHT = 44;

const tag = $("answer-tag");
let color = "";
let tilt = 0; // in degrees
let shownAt = 0;

export function show(text, tierColor) {
  color = tierColor;
  tilt = 0;
  shownAt = performance.now();
  tag.textContent = `\u201c${text}\u201d`;
  tag.style.setProperty("--tier-color", color);
  tag.hidden = false;
}

export function hide() {
  tag.hidden = true;
}

/**
 * Keeps it above the elevator.
 * @param {{ x: number, y: number }} elevator its middle and floor, in the page's pixels
 * @param {number} speed how fast it's falling
 */
export function update(now, dt, elevator, speed) {
  if (tag.hidden) return;
  const rush = Math.min(1, speed / 260); // 1 at full speed
  const width = tag.offsetWidth;
  const time = reducedMotion ? 0 : now - shownAt;

  const swing = Math.sin(time / 420) * 9 * Math.min(1, width / 160) * rush;
  const rightmost = innerWidth - width - EDGE_RIGHT;
  const x = clamp(elevator.x - width / 2 + swing, EDGE_LEFT, rightmost);
  const y = elevator.y - HEIGHT_ABOVE_FLOOR;

  const lean = Math.sin(time / 480) * (1.5 + rush * 7);
  tilt += (lean - tilt) * Math.min(1, dt * 7);
  tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;

  const glow = `0 0 ${12 + rush * 34}px ${rush * 8}px ${color}55`;
  tag.style.boxShadow = `inset 0 0 0 2px var(--edge), 0 0 0 3px var(--night), ${glow}`;
}
