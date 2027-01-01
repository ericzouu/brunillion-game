/** Keeps a value between two others. */
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
