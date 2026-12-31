import assert from "node:assert/strict";
import { test } from "node:test";

import { FLOORS } from "../src/config.js";
import { depthOf, floorName, floorNumber, isInBasement } from "../src/core/building.js";

const PERFECT = 700;
const floorAfter = (points) => floorName(depthOf(points, PERFECT));

test("no points leave Bruno on the roof", () => {
  assert.equal(floorAfter(0), "Roof");
  assert.equal(floorNumber(0), "Roof");
});

test("the first points get him inside", () => {
  assert.equal(floorAfter(10), "Floor 14");
});

test("a perfect score gets him to the basement", () => {
  assert.equal(floorAfter(PERFECT), "Level A");
  assert.ok(isInBasement(depthOf(PERFECT, PERFECT)));
  assert.equal(floorAfter(650), "Floor 1");
});

test("he passes every floor on the way", () => {
  const passed = new Set();
  for (let points = 1; points <= PERFECT; points++)
    passed.add(floorNumber(depthOf(points, PERFECT)));
  assert.deepEqual([...passed], FLOORS.map(({ number }) => number)); // prettier-ignore
});
