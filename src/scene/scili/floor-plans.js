// What's on each floor of the SciLi, by its number in FLOORS.
// It follows the library's building directory, updated with a student video tour.

import { corkBoards, easel, orangeWall, television, yellowWall } from "./furniture/centers.js";
import {
  backpack,
  clock,
  flags,
  hangingPlant,
  periodicTable,
  plant,
  poster,
  quietSign,
  recyclingBin,
  rug,
  student,
} from "./furniture/decor.js";
import {
  barChart,
  beakers,
  drone,
  lectureNotes,
  robot,
  robotArm,
  robotDog,
  scatterPlot,
  serverRack,
} from "./furniture/labs.js";
import { cafe, donuts, frontDesk, purpleChairs, vendingMachine } from "./furniture/lobby.js";
import { globe, mapDrawers, mapRolls, rhodeIslandMap, wallMap } from "./furniture/maps.js";
import { bookStack, cart, ladder, rowEnds, shelves } from "./furniture/stacks.js";
import {
  bench,
  booth,
  carrel,
  computer,
  cubby,
  glassRoom,
  redArmchair,
  redTable,
  seminarTable,
  whiteTable,
} from "./furniture/study.js";
import { bareBulbs, globes, spotlights, stripLights } from "./lighting.js";
import {
  bricks,
  chairRail,
  cinderBlocks,
  concrete,
  pipes,
  slateAndColumns,
  squarePanels,
  starryNight,
  stripes,
  tiles,
  twoTone,
  wainscot,
  woodSlats,
  yellowBase,
} from "./walls.js";

/**
 * Distances across are from the middle of the building. A window goes `from` one side `to` the other, and
 * furniture is [where its middle is, the piece].
 */
export const FLOOR_PLANS = {
  // Library Tech Offices
  14: {
    wall: "#cfa343",
    carpet: "#5d6270",
    finish: concrete,
    lights: stripLights,
    windows: [
      { from: -190, to: -44, top: 26, height: 42 },
      { from: 44, to: 116, top: 26, height: 42 },
    ],
    furniture: [
      [-180, plant],
      [-134, computer],
      [-74, computer],
      [-44, recyclingBin],
      [66, bookStack],
      [96, student],
      [134, serverRack],
      [166, serverRack],
    ],
  },
  // The Stacks
  13: {
    wall: "#a8b9c6",
    carpet: "#c4baa9",
    finish: stripes,
    lights: stripLights,
    windows: [{ from: 150, to: 198, top: 22, height: 56 }],
    furniture: [
      [-124, shelves(3)],
      [-44, ladder],
      [88, shelves(2)],
      [158, cart],
      [184, backpack("#3f5f86")],
    ],
  },
  // More Stacks
  12: {
    wall: "#93a98a",
    carpet: "#c4baa9",
    finish: cinderBlocks,
    lights: bareBulbs,
    windows: [{ from: 44, to: 190, top: 24, height: 42 }],
    furniture: [
      [-112, rowEnds(5)],
      [58, cart],
      [100, student],
      [134, carrel],
      [180, plant],
    ],
  },
  // Map Collection
  11: {
    wall: "#e2c88c",
    carpet: "#8a6a4a",
    finish: wainscot,
    lights: spotlights,
    windows: [{ from: 60, to: 190, top: 20, height: 44 }],
    furniture: [
      [-140, rug(90, "#7a3a36", "#e0b25c")],
      [-140, wallMap],
      [-84, globe],
      [-54, mapRolls],
      [100, mapDrawers],
      [152, mapRolls],
      [180, plant],
    ],
  },
  // RI Innovative Policy Lab
  10: {
    wall: "#a4d2bd",
    carpet: "#3f6b61",
    finish: twoTone,
    lights: stripLights,
    windows: [
      { from: -192, to: -158, top: 24, height: 42 },
      { from: 60, to: 190, top: 24, height: 40 },
    ],
    furniture: [
      [-118, rhodeIslandMap],
      [-58, poster("#3f6b61", "#f3d28a")],
      [106, seminarTable],
      [176, plant],
      [-174, recyclingBin],
    ],
  },
  // Data and Social Science Labs
  9: {
    wall: "#7581bd",
    carpet: "#44506a",
    finish: squarePanels,
    lights: spotlights,
    windows: [
      { from: -192, to: -146, top: 26, height: 38 },
      { from: 140, to: 192, top: 26, height: 38 },
    ],
    furniture: [
      [-92, scatterPlot],
      [-168, plant],
      [70, computer],
      [126, computer],
      [86, clock],
      [176, serverRack],
    ],
  },
  // Robotics
  8: {
    wall: "#c3dbe2",
    carpet: "#4a4c56",
    finish: tiles,
    lights: stripLights,
    windows: [{ from: -192, to: -96, top: 18, height: 60 }],
    furniture: [
      [-168, robot],
      [-112, robotArm],
      [-58, robotDog],
      [-62, drone],
      [66, robot],
      [122, barChart],
      [178, serverRack],
    ],
  },
  // Teaching and Learning
  7: {
    wall: "#b58f62",
    carpet: "#7a3a36",
    finish: bricks,
    lights: bareBulbs,
    windows: [{ from: 60, to: 190, top: 24, height: 44 }],
    furniture: [
      [-148, plant],
      [-92, lectureNotes],
      [110, seminarTable],
      [174, backpack("#4f8577")],
      [-176, poster("#e8dcc0", "#b3303a")],
    ],
  },
  // Language Studies
  6: {
    wall: "#f5ead0",
    carpet: "#77767a",
    finish: yellowBase,
    lights: spotlights,
    windows: [{ from: 60, to: 190, top: 30, height: 36 }],
    furniture: [
      [-100, yellowWall],
      [-172, plant],
      [124, flags],
      [80, whiteTable("#e0b21e", { visitor: true })],
      [156, whiteTable("#f4f0e6")],
    ],
  },
  // U-FLi Center
  5: {
    wall: "#f2bd86",
    carpet: "#7d7a74",
    finish: woodSlats,
    lights: stripLights,
    windows: [{ from: 60, to: 190, top: 24, height: 38 }],
    furniture: [
      [-96, orangeWall],
      [-164, easel],
      [76, whiteTable("#e2502e")],
      [138, hangingPlant],
      [150, whiteTable("#d98a7a", { visitor: true })],
      [190, backpack("#744a78")],
    ],
  },
  // Quiet Study
  4: {
    wall: "#3f4782",
    carpet: "#33334a",
    finish: starryNight,
    lights: bareBulbs,
    windows: [{ from: 112, to: 186, top: 24, height: 34 }],
    furniture: [
      [-164, carrel],
      [-112, carrel],
      [-60, carrel],
      [70, quietSign],
      [116, bookStack],
      [152, carrel],
      [188, plant],
    ],
  },
  // Sheridan Center
  3: {
    wall: "#cbe4de",
    carpet: "#6f5640",
    finish: chairRail,
    lights: stripLights,
    windows: [
      { from: -118, to: -44, top: 22, height: 40 },
      { from: 142, to: 196, top: 22, height: 40 },
    ],
    furniture: [
      [-168, corkBoards],
      [-92, redTable],
      [72, periodicTable],
      [72, beakers],
      [134, television],
      [184, recyclingBin],
    ],
  },
  // The Mez
  2: {
    wall: "#c9a09a",
    carpet: "#6d5a68",
    finish: concrete,
    lights: stripLights,
    windows: [
      { from: -192, to: -50, top: 26, height: 36 },
      { from: 50, to: 192, top: 26, height: 36 },
    ],
    furniture: [
      [-160, cubby],
      [-80, bench],
      [74, redArmchair],
      [112, plant],
      [152, cubby],
      [-42, backpack("#b3303a")],
    ],
  },
  // Lobby and Cafe
  1: {
    wall: "#8d9dad",
    carpet: "#3d4148",
    finish: slateAndColumns,
    lights: globes,
    windows: [{ from: -205, to: 205, top: 18, height: 94 }],
    furniture: [
      [-136, frontDesk],
      [-70, purpleChairs],
      [98, cafe],
      [164, hangingPlant],
      [172, recyclingBin],
    ],
  },
  // Friedman Study Center
  A: {
    wall: "#a583a6",
    carpet: "#b5532c",
    finish: pipes,
    lights: bareBulbs,
    windows: [],
    furniture: [
      [-168, booth],
      [-88, donuts],
      [68, vendingMachine],
      [128, glassRoom],
      [182, plant],
    ],
  },
};
