// Invite links: the table's code after a question mark, like /rumble?BCDF.

const CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/; // codes have no vowels and no Y, so that they never spell a word

/** The code in a page's address, or "". Chat apps often add something of their own to a link. */
export function codeIn(search) {
  for (const [name, value] of new URLSearchParams(search)) {
    const letters = name.replace(/\W/g, "").toUpperCase();
    if (CODE.test(letters) && !value) return letters;
  }
  return "";
}
