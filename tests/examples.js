// Made-up prompts for the tests. The real ones and their answers are private, so they never go in this repo.

import { preparePrompt } from "../src/core/answers.js";

export const COLORS = {
  q: "Name a color of the rainbow",
  skip: "color",
  tiers: ["Red|Crimson; Blue", "Green", "Yellow", "Orange", "Indigo"],
};

export const SHAPES = {
  q: "Name a shape",
  tiers: ["Circle; Square", "Triangle", "Hexagon", "Trapezoid", "Dodecahedron"],
};

export const BONUS = { q: "Name a square circle", bonus: true, tiers: [] };

/** A day with two prompts and the bonus one. It's prepared afresh, since a run changes it. */
export const makeSet = (prompts = [COLORS, SHAPES, BONUS]) => ({
  day: 0,
  date: "2026-12-16",
  perDay: 2,
  prompts: prompts.map(preparePrompt),
});
