// Small helpers for time.

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Calls `frame` before every repaint.
 * @param {(now: number, elapsed: number) => void} frame gets the time in ms, and the seconds since last time
 */
export function startLoop(frame) {
  let last = performance.now();
  const loop = (now) => {
    const elapsed = Math.max(0, (now - last) / 1000); // the first frame can be stamped before we started
    last = now;
    frame(now, elapsed);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
