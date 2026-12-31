// The buildings along the title screen's campus. Heights are negative: they count up from the ground at 0.

const STONE = "#e6d6ba";
const STONE_DARK = "#b8a488";
const BRICK = { base: "#a2463a", light: "#b65a48", dark: "#833428" };
const CONCRETE = { base: "#b89c83", light: "#cfb59b", dark: "#94795f" };
const SLATE = { base: "#5c5566", light: "#6e6678", dark: "#484252" };
const IRON = "#1d1a20";
const BRONZE = "#2f5a50";
const FRAME = "#f4ead4";

/** A brick wall, with a lighter brick here and there. */
function bricks({ rect, random }, x, y, width, height) {
  rect(x, y, width, height, BRICK.dark); // the mortar
  for (let row = 0; row < height; row += 3) {
    for (let column = row % 2 ? -3 : 0; column < width; column += 6) {
      const start = Math.max(0, column);
      const end = Math.min(width, column + 5);
      if (end <= start) continue;
      const color = random() > 0.8 ? BRICK.light : BRICK.base;
      rect(x + start, y + row, end - start, Math.min(2, height - row), color);
    }
  }
}

/** A window in four panes. Most have a light on. */
function sashWindow({ rect, random }, x, y, width, height) {
  const isLit = random() > 0.35;
  rect(x - 1, y - 2, width + 2, 2, STONE);
  rect(x - 1, y + height, width + 2, 1, STONE);
  rect(x, y, width, height, isLit ? "#ffd06b" : "#55485c");
  if (isLit) rect(x, y, width, 2, "#ffe7a6");
  rect(x, y + (height >> 1), width, 1, FRAME);
  rect(x + (width >> 1), y, 1, height, FRAME);
  rect(x - 1, y, 1, height, FRAME);
  rect(x + width, y, 1, height, FRAME);
}

/** The campus center: a long brick front, with a tall arched window and two banners in the middle. */
export function paintCampusCenter(brush, left) {
  const { rect } = brush;
  const width = 158;
  const middle = left + 79;

  // the slate roof and its chimneys
  for (let i = 0; i < 10; i++) {
    rect(left + i, -60 - i, width - i * 2, 1, i % 3 ? SLATE.base : SLATE.light);
    if (i % 2 === 0) continue;
    for (let x = i; x < width - i; x += 5) rect(left + x, -60 - i, 1, 1, SLATE.dark);
  }
  for (const offset of [43, 107]) {
    bricks(brush, left + offset, -88, 8, 28);
    rect(left + offset - 1, -90, 10, 2, STONE);
    rect(left + offset + 1, -92, 6, 2, "#5a2a22");
  }

  // the long front
  bricks(brush, left, -58, width, 58);
  rect(left - 2, -61, width + 4, 3, STONE);
  rect(left - 2, -58, width + 4, 1, STONE_DARK);
  rect(left, -19, width, 2, STONE);
  rect(left, -17, width, 1, BRICK.dark);
  rect(left, -3, width, 3, STONE_DARK);
  for (const offset of [5, 18, 31, 121, 134, 147]) {
    sashWindow(brush, left + offset, -52, 6, 8);
    sashWindow(brush, left + offset, -35, 6, 11);
    sashWindow(brush, left + offset, -14, 6, 9);
  }

  paintGable(brush, middle);
  paintArchedWindow(brush, middle);
  paintEntrance(brush, middle);
  paintStatue(brush, middle);
}

/** The stone-edged gable that stands forward from the middle of the front. */
function paintGable(brush, middle) {
  const { rect } = brush;
  const left = middle - 31;
  const width = 62;
  bricks(brush, left, -62, width, 62);
  rect(left, -19, width, 2, STONE);
  for (let i = 0; i < 17; i++) {
    const half = 34 - i * 2;
    rect(middle - half, -62 - i, half * 2, 1, STONE);
    if (i > 1 && i < 15) bricks(brush, middle - half + 5, -62 - i, half * 2 - 10, 1);
  }
  rect(left - 3, -62, width + 6, 2, STONE);
  rect(left - 3, -60, width + 6, 1, STONE_DARK);
  rect(middle - 3, -71, 6, 6, STONE);
  rect(middle - 2, -70, 4, 4, STONE_DARK);
  for (const offset of [-28, 22]) {
    sashWindow(brush, middle + offset, -35, 6, 11);
    rect(middle + offset - 1, -50, 8, 7, STONE);
    rect(middle + offset, -49, 6, 5, STONE_DARK);
    sashWindow(brush, middle + offset, -13, 6, 9);
  }
}

function paintArchedWindow({ rect }, middle) {
  for (let i = 0; i < 12; i++) {
    const outer = Math.round(11 * Math.sqrt(1 - (i / 11.5) ** 2));
    rect(middle - outer, -45 - i, outer * 2, 1, STONE);
    if (i >= 10) continue;
    const inner = Math.round(9 * Math.sqrt(1 - (i / 10) ** 2));
    rect(middle - inner, -45 - i, inner * 2, 1, "#ffe0a0");
  }
  rect(middle - 11, -45, 22, 23, STONE);
  rect(middle - 9, -45, 18, 22, "#ffd787");
  rect(middle - 9, -45, 18, 1, STONE);
  for (const offset of [-5, 4]) rect(middle + offset, -54, 1, 32, FRAME);
  for (const y of [-38, -31]) rect(middle - 9, y, 18, 1, FRAME);
  rect(middle - 1, -56, 2, 11, FRAME);
  for (let i = 0; i < 8; i++) {
    rect(middle - i, -46 - i, 1, 1, FRAME);
    rect(middle + i, -46 - i, 1, 1, FRAME);
  }

  // its balcony
  rect(middle - 14, -22, 28, 1, STONE_DARK);
  rect(middle - 14, -28, 28, 1, IRON);
  for (let x = -14; x < 14; x += 2) rect(middle + x, -28, 1, 6, IRON);
}

function paintEntrance({ rect }, middle) {
  // glass doors
  for (const offset of [-10, -3, 4]) {
    rect(middle + offset - 1, -16, 8, 13, STONE);
    rect(middle + offset, -15, 6, 12, "#ffd787");
    rect(middle + offset + 3, -15, 1, 12, FRAME);
    rect(middle + offset, -10, 6, 1, FRAME);
  }

  // banners with a B
  for (const offset of [-19, 14]) {
    rect(middle + offset, -60, 6, 40, "#b81f2e");
    rect(middle + offset, -60, 1, 40, "#d8404a");
    rect(middle + offset + 5, -60, 1, 40, "#8a1420");
    rect(middle + offset + 1, -48, 4, 5, "#fff3dc");
    rect(middle + offset + 2, -43, 2, 1, "#fff3dc");
    rect(middle + offset + 2, -48, 1, 5, "#b81f2e");
    rect(middle + offset + 1, -46, 4, 1, "#b81f2e");
  }

  // side doors
  for (const offset of [-40, 33]) {
    rect(middle + offset - 2, -19, 11, 19, STONE);
    rect(middle + offset - 3, -21, 13, 2, STONE);
    rect(middle + offset, -15, 7, 15, "#54301f");
    rect(middle + offset, -18, 7, 3, "#ffd787");
    rect(middle + offset + 3, -15, 1, 15, "#2e1712");
  }

  // steps
  for (let i = 0; i < 4; i++) {
    rect(middle - 20 - i * 2, -4 + i, 40 + i * 4, 1, i % 2 ? STONE_DARK : STONE);
  }
}

/** The reclining bronze on its plinth. */
function paintStatue({ rect, oval }, middle) {
  rect(middle - 13, -7, 26, 8, "#cfc3b0");
  rect(middle - 13, -7, 26, 1, "#eee4d2");
  rect(middle + 11, -7, 2, 8, "#a3967f");
  oval(middle - 8, -11, 3, 3, BRONZE);
  oval(middle - 9, -15, 1, 2, BRONZE);
  oval(middle - 2, -9, 5, 1, BRONZE);
  oval(middle + 4, -11, 3, 3, BRONZE);
  oval(middle + 9, -9, 3, 1, BRONZE);
  rect(middle - 10, -15, 1, 4, "#5f9486");
  rect(middle + 2, -14, 4, 1, "#5f9486");
  rect(middle - 4, -10, 5, 1, "#5f9486");
}

/** The SciLi from outside: ribbon windows between tall concrete pylons, 14 floors in all. */
export function paintSciLiOutside({ rect, oval, random, pick }, left) {
  const pylon = (x, width, height) => {
    rect(left + x, -height, width, height, CONCRETE.base);
    for (let i = 0; i < width; i += 2) {
      rect(left + x + i, -height, 1, height, i % 4 ? "#b0947b" : "#c2a78d");
    }
    rect(left + x, -height, width, 1, CONCRETE.light);
    rect(left + x + width - 1, -height, 1, height, CONCRETE.dark);
    for (let y = 9; y < height; y += 11) rect(left + x, -height + y, width, 1, CONCRETE.dark);
  };
  rect(left + 10, -118, 34, 118, CONCRETE.base);
  pylon(0, 5, 122);
  pylon(49, 5, 122);
  pylon(4, 7, 131);
  pylon(43, 7, 131);

  // the top floor, set back between the pylons
  rect(left + 11, -119, 32, 1, "#4d3c30");
  rect(left + 11, -118, 32, 2, CONCRETE.light);
  for (const offset of [22, 26, 31]) rect(left + offset, -122, 1, 4, "#e0cdb6");
  rect(left + 11, -116, 32, 14, "#d9c0a2");
  for (let offset = 17; offset < 40; offset += 4) rect(left + offset, -116, 1, 14, "#c9ad8e");
  for (const offset of [11, 13, 39, 41]) rect(left + offset, -115, 1, 13, "#4d3c30");
  rect(left + 11, -102, 32, 3, CONCRETE.light);
  rect(left + 11, -99, 32, 5, "#33261f");
  rect(left + 11, -96, 32, 1, "#7d6a78");
  rect(left + 11, -94, 32, 1, CONCRETE.light);

  // eleven floors of windows
  for (let floor = 0; floor < 11; floor++) {
    const y = -92 + floor * 7;
    rect(left + 11, y - 1, 32, 1, "#5a4536");
    rect(left + 11, y, 32, 4, "#f3c985");
    rect(left + 11, y + 4, 32, 1, "#6b5342");
    rect(left + 11, y + 5, 32, 1, CONCRETE.light);
    let x = 11;
    for (const width of [2, 5, 5, 5, 5, 5]) {
      const light = random();
      rect(left + x, y, width, 4, light > 0.86 ? "#5f5060" : light > 0.5 ? "#ffd987" : "#f6c478");
      if (light <= 0.86) rect(left + x, y, width - 1, 1, "#fff0c4");
      x += width;
      rect(left + x, y, 1, 4, "#4d3c30");
      x++;
    }
  }

  // the glass lobby and the steps
  rect(left + 11, -15, 32, 15, "#2c2b3a");
  for (let offset = 11; offset < 43; offset += 4) rect(left + offset, -15, 1, 15, "#57536a");
  for (let i = 0; i < 14; i++) {
    rect(left + 12 + random(29), -13 + random(10), 2, 1, pick(["#ffd06b", "#8a86a8", "#e59c5a"]));
  }
  rect(left + 24, -8, 6, 8, "#ffd06b");
  rect(left + 27, -8, 1, 8, "#57536a");
  for (let i = 0; i < 3; i++) {
    rect(left + 6 - i * 2, -3 + i, 42 + i * 4, 1, i % 2 ? CONCRETE.dark : CONCRETE.light);
  }

  // the pierced steel disc on the plaza
  oval(left + 45, -6, 6, 6, "#565b66");
  oval(left + 44, -7, 5, 4, "#737a87");
  const holes = [
    [42, -8, 1],
    [47, -9, 1],
    [45, -4, 1],
    [49, -5, 0],
    [41, -4, 0],
  ];
  for (const [x, y, radius] of holes) oval(left + x, y, radius, radius, "#2b2630");
}

/** The Van Wickle Gates, to scale: a little over one story of the campus center. */
export function paintGates(brush, left) {
  const { rect, oval } = brush;

  // the fence on either side
  const fences = [
    [-13, 8],
    [39, 9],
  ];
  for (const [x, width] of fences) {
    for (let i = 0; i < width; i += 2) rect(left + x + i, -12, 1, 12, IRON);
    rect(left + x, -11, width, 1, IRON);
    rect(left + x, -3, width, 1, IRON);
  }

  // two brick piers, each with a shorter one on its outer side
  for (const offset of [0, 27]) {
    const outer = left + offset + (offset ? 7 : -4);
    const ledge = outer - (offset ? 0 : 1);
    bricks(brush, outer, -16, 4, 16);
    rect(ledge, -18, 5, 2, STONE);
    rect(ledge, -4, 5, 4, STONE);
    bricks(brush, left + offset, -25, 7, 25);
    rect(left + offset - 1, -5, 9, 5, STONE);
    rect(left + offset - 1, -5, 9, 1, "#f7ecd6");
    rect(left + offset - 1, -1, 9, 1, STONE_DARK);
    // a carved seal
    rect(left + offset + 1, -24, 5, 10, STONE);
    rect(left + offset + 2, -22, 3, 3, STONE_DARK);
    rect(left + offset + 3, -21, 1, 1, "#f7ecd6");
    rect(left + offset + 2, -17, 3, 1, STONE_DARK);
    // the cap, with an urn on top
    rect(left + offset - 1, -27, 9, 2, "#f0e2c8");
    rect(left + offset - 2, -28, 11, 1, STONE);
    rect(left + offset - 1, -29, 9, 1, "#4a4146");
    rect(left + offset + 2, -30, 3, 1, STONE_DARK);
    rect(left + offset + 2, -33, 3, 3, "#a8937a");
    rect(left + offset + 2, -33, 1, 2, "#d3c0a4");
    rect(left + offset + 3, -35, 1, 2, "#8d7a63");
  }

  // the iron gates, with a curved top and scrollwork
  for (let x = 8; x <= 26; x++) {
    const height = 17 + Math.round(3 * Math.sin(((x - 8) / 18) * Math.PI));
    rect(left + x, -height, 1, 1, IRON);
    if (x % 2 === 0) rect(left + x, -height, 1, height, IRON);
  }
  for (const x of [8, 25]) {
    rect(left + x, -21, 2, 21, IRON);
    rect(left + x, -23, 1, 2, IRON);
  }
  rect(left + 16, -20, 2, 20, IRON);
  for (const y of [-15, -9, -2]) rect(left + 8, y, 19, 1, IRON);
  const scrollwork = [
    [7, -21],
    [6, -22],
    [5, -21],
    [4, -23],
    [3, -24],
    [8, -20],
    [5, -23],
  ];
  for (const [offset, y] of scrollwork) {
    rect(left + 17 - offset, y, 1, 1, IRON);
    rect(left + 17 + offset, y, 1, 1, IRON);
  }

  // the crest
  oval(left + 17, -25, 2, 3, IRON);
  rect(left + 16, -27, 3, 4, "#fff3dc");
  rect(left + 17, -27, 1, 4, "#c8202f");
  rect(left + 16, -26, 3, 1, "#c8202f");
  rect(left + 17, -30, 1, 2, "#d9a53a");
}
