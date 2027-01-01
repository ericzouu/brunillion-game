// Asks for the list of public tables while somebody is looking at the menu.

const ASK_EVERY = 9000; // ms
const LEFT_ALONE = 3 * 60 * 1000; // after this long without a move or a key, nobody is looking any more

let isOnMenu = true;
let askedAt = -Infinity;
let touchedAt = performance.now();

/**
 * @param {object} options
 * @param {Function} options.onList
 * @param {Function} options.onTrouble
 */
export function init({ onList, onTrouble }) {
  for (const type of ["pointermove", "pointerdown", "keydown", "wheel"]) {
    addEventListener(type, () => (touchedAt = performance.now()), { passive: true });
  }
  const check = async () => {
    const now = performance.now();
    const isWatched = isOnMenu && !document.hidden && now - touchedAt < LEFT_ALONE;
    if (!isWatched || now - askedAt < ASK_EVERY) return;
    askedAt = now;
    try {
      onList(await askForTables());
    } catch {
      onTrouble();
    }
  };
  check();
  setInterval(check, 1000);
}

async function askForTables() {
  const response = await fetch("/api/tables");
  if (!response.ok) throw new Error(`The list of tables failed with ${response.status}`);
  return response.json();
}

export function stop() {
  isOnMenu = false;
}

/** Back on the menu, so it's time for a fresh list. */
export function start() {
  isOnMenu = true;
  askedAt = -Infinity;
}
