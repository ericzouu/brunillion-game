// Small helpers for time.

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits for a frame that the player sees. If they're in another tab, that's the first one when they're back. */
export async function waitForFrame() {
  do {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  } while (document.hidden); // Firefox draws a few in a hidden tab too
}

/** The least time between frames while it's calm, in ms. It's a little under a 30th of a second. */
const CALM_FRAME = 30;

/**
 * Calls `frame` before every repaint, or about 30 times a second while it's calm. In a hidden tab, it waits until the
 * player is back.
 * @param {(now: number, elapsed: number) => void} frame gets the time in ms, and the seconds since last time
 * @param {() => boolean} isCalm whether nothing is moving fast
 */
export function startLoop(frame, isCalm) {
  let last = performance.now();
  const loop = (now) => {
    const isHidden = document.hidden; // most browsers stop by themselves then, but Firefox only slows down
    const canWait = isHidden || (isCalm() && now - last < CALM_FRAME);
    if (!canWait) {
      const elapsed = Math.max(0, (now - last) / 1000); // the first frame can be stamped before we started
      last = now;
      frame(now, elapsed);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
