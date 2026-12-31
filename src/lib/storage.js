// Values kept in this browser. Reading or writing can fail, for example when storage is full or blocked,
// and the game carries on without it.

/** The saved text, or "" if there is none. */
export function readText(key) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function writeText(key, text) {
  try {
    localStorage.setItem(key, text);
  } catch {
    // not saved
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
  try {
    localStorage.removeItem(key);
  } catch {
    // nothing to forget
  }
}
