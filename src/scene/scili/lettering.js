// Block letters for the signs. They're 3 pixels wide and 5 tall.

// Each digit is a row of a letter, from the top. Its bits are the pixels: 7 is all three, 5 the outer two.
const LETTERS = {
  A: "757755",
  C: "744447",
  E: "746447",
  F: "746444",
  H: "557555",
  L: "444447",
  S: "747117",
};

/** @param {number} size how big to make each pixel */
export function write({ rect }, word, x, y, color, size) {
  [...word].forEach((letter, position) => {
    [...LETTERS[letter]].forEach((bits, row) => {
      for (let column = 0; column < 3; column++) {
        const isInked = (bits >> (2 - column)) & 1;
        if (!isInked) continue;
        const left = x + (position * 4 + column) * size;
        rect(left, y + row * size, Math.ceil(size), Math.ceil(size), color);
      }
    });
  });
}
