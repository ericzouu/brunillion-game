// Values kept in this browser. Saving can fail, for example when storage is full or blocked.
// The game still works then, but only remembers them until the page is closed.

const unsaved = new Map(); // the texts that couldn't be saved

/** The saved text, or "" if there is none. */
export function readText(key) {
  if (unsaved.has(key)) return unsaved.get(key);
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function writeText(key, text) {
  unsaved.delete(key);
  try {
    localStorage.setItem(key, text);
  } catch {
    unsaved.set(key, text);
  }
}

/** The saved value, or `fallback` if there is none or it can't be read. */
export function readJson(key, fallback = null) {
  try {
    return JSON.parse(readText(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export const writeJson = (key, value) => writeText(key, JSON.stringify(value));

export function forget(key) {
  unsaved.delete(key);
  try {
    localStorage.removeItem(key);
  } catch {
    // it was never saved
  }
}
