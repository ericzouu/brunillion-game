// What the scene and the page have to agree on, so that they line up.

/** The page's pixels for each pixel of the scene. The styles round the scene's size up to a multiple of this. */
export const SCALE = 2;

const wideWindow = matchMedia("(min-width: 760px)");

/** Whether there's room beside the middle column. The styles switch layout at the same width. */
export const isWide = () => wideWindow.matches;
