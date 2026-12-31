// Small helpers for drawing pixel art.

export const createCanvas = (width, height) =>
  Object.assign(document.createElement("canvas"), { width, height });

/** An oval made of whole pixels, so its edge stays crisp when the scene is enlarged. */
export function fillOval(context, x, y, radiusX, radiusY, color) {
  context.fillStyle = color;
  for (let row = -radiusY; row <= radiusY; row++) {
    const half = Math.round(radiusX * Math.sqrt(1 - (row / (radiusY + 0.5)) ** 2));
    context.fillRect(Math.round(x - half), Math.round(y + row), half * 2 + 1, 1);
  }
}

/** Turns rows of letters into a picture, one pixel for each. Letters not in the palette stay clear. */
export function pixelArt(rows, palette) {
  const picture = createCanvas(rows[0].length, rows.length);
  const context = picture.getContext("2d");
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (!palette[letter]) return;
      context.fillStyle = palette[letter];
      context.fillRect(x, y, 1, 1);
    });
  });
  return picture;
}
