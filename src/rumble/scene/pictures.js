// Everything on the table as a picture, ready to draw. Painting one takes much longer than drawing it, so each is kept.

import { paintDonut } from "../art/donut.js";
import { paintRat } from "../art/rat.js";
import { paintNapkins, paintPlate } from "../art/tableware.js";

const MOST_KEPT = 400; // a few minutes of play
const MOUTH_STEPS = 20; // he has this many pictures from closed to wide open
const TURN_STEPS = 24; // and this many on his way around

const pictures = new Map();

function keep(name, paint) {
  if (!pictures.has(name)) {
    if (pictures.size >= MOST_KEPT) pictures.clear(); // the few in use are quickly painted again
    pictures.set(name, paint());
  }
  return pictures.get(name);
}

export const donutPicture = (flavor, radius, share) =>
  keep(`donut ${flavor} ${radius} ${share}`, () => paintDonut(flavor, radius, share));

export const platePicture = (radius) => keep(`plate ${radius}`, () => paintPlate(radius));

export const napkinsPicture = (size) => keep(`napkins ${size}`, () => paintNapkins(size));

/** The nearest pose that there's a picture of. */
export function ratPicture(pose) {
  const mouth = Math.round(pose.mouth * MOUTH_STEPS) / MOUTH_STEPS;
  const step = Math.round((pose.turn / Math.PI / 2) * TURN_STEPS);
  const turn = (((step % TURN_STEPS) + TURN_STEPS) % TURN_STEPS) * ((Math.PI * 2) / TURN_STEPS);
  const nearest = { ...pose, mouth, turn };
  return keep(`rat ${Object.values(nearest).join(" ")}`, () => paintRat(nearest));
}
