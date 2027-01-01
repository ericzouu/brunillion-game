// Small helpers for text.

/** Takes out line breaks and extra spaces. */
export const tidyText = (text) => text.replace(/\s+/g, " ").trim();
