// The rat in the middle of the table. He can face anyone, and his mouth opens very wide.

import { Figure } from "./figure.js";
import { Pixels } from "./pixels.js";

const FUR = ["#d9cdc2", "#b6a79b", "#96867c", "#776761", "#594c4b", "#3f3437", "#281f24"];
const PALE = ["#fff4e6", "#f0dfcf", "#dcc5b4", "#bda394", "#967c72"]; // his belly and his muzzle
const PINK = ["#ffd3c8", "#f6aba0", "#df8a84", "#bb686a", "#8f4c53"];
const EYE = "#1c0f12";

const SIDES = [-1, 1];

/**
 * @param {object} pose
 * @param {number} pose.size 1 is 96 pixels tall
 * @param {number} pose.mouth how far it's open, from 0 to 1
 * @param {number} pose.turn which way he faces, in radians. 0 is toward us, and a quarter turn is to the right
 * @param {boolean} pose.isBlinking
 * @param {boolean} pose.isBreathingIn
 */
export function paintRat({ size, mouth, turn, isBlinking, isBreathingIn }) {
  const picture = new Pixels(96 * size, 96 * size);
  const figure = new Figure(picture, size, turn);

  // His head goes up and gets bigger as he opens his mouth.
  const headY = -9 - mouth * 3;
  const head = { y: headY, scale: 1 + mouth * 0.1, muzzleY: headY + 6 };

  addTail(figure);
  for (const side of SIDES) {
    addLeg(figure, side);
    addEar(figure, side, head);
    addArm(figure, side, mouth);
    if (Math.cos(turn + side * 0.5) > 0.16) addEye(figure, side, { head, mouth, turn, isBlinking });
    if (Math.cos(turn + side * 1.1) > -0.35) addWhiskers(figure, side, head, mouth);
  }

  const breath = isBreathingIn ? 0.6 : 0;
  figure.ball([0, 14 - breath, 0], [18 + breath, 18, 16], { colors: FUR, shade: 0.1 });
  figure.ball([0, 18, 6], [11.5, 13, 11.5], { colors: PALE, shade: -0.2 });

  const headSize = [18.5, 15.5, 16.5].map((length) => length * head.scale);
  figure.ball([0, head.y, 3], headSize, { colors: FUR, shade: -0.1 });
  const muzzleSize = [9.2 + mouth * 1.4, 6.6, 10];
  figure.ball([0, head.muzzleY - 1, 14], muzzleSize, { colors: PALE, shade: -0.3, lift: 3 });
  if (mouth > 0.04) addMouth(figure, head.muzzleY, mouth, turn);
  if (Math.cos(turn) > -0.45) addTeeth(figure, head.muzzleY, { size, mouth, turn });
  figure.ball([0, head.muzzleY - 5, 22], [3.6, 2.8, 3.4], { colors: PINK, shade: -0.2, lift: 4 });

  figure.paint();
  picture.outline("#22151a");
  return picture.toCanvas();
}

/** It curls out behind him and gets thinner. */
function addTail(figure) {
  const pieces = 15;
  for (let i = 0; i < pieces; i++) {
    const along = i / (pieces - 1);
    const place = [Math.sin(along * 4.2) * 7 * along, 28 - along * along * 7, -13 - along * 21];
    const width = 2.9 - along * 1.6;
    figure.ball(place, [width, 2.7 - along * 1.4, width], { colors: PINK, shade: 0.3 });
  }
}

function addLeg(figure, side) {
  figure.ball([side * 13, 25, 1], [8, 7, 9], { colors: FUR, shade: side > 0 ? 0.8 : 0.6 });
  figure.ball([side * 10, 32, 11], [5.5, 3, 7], { colors: PINK, shade: 0.1, lift: 2 });
}

/** An ear, and the cheek under it. */
function addEar(figure, side, { y, scale }) {
  const x = side * 15 * scale;
  const shade = side > 0 ? 0.5 : -0.1;
  figure.ball([x, y - 14 * scale, -2], [9.5, 9.5, 4], { colors: FUR, shade, lift: -1 });
  figure.ball([x, y - 13.4 * scale, -0.4], [6, 6.2, 3], { colors: PINK, shade: 0.3, lift: -1.7 });
  const cheek = [7 * scale, 6 * scale, 7];
  figure.ball([side * 10 * scale, y + 5, 7], cheek, { colors: FUR, shade: side > 0 ? 0.4 : 0 });
}

/** His hands come up to grab something as his mouth opens. */
function addArm(figure, side, mouth) {
  figure.ball([side * 14, 13 - mouth * 5, 5], [4.2, 6.5, 5], { colors: FUR, shade: 0.5 });
  const hand = [side * (11 + mouth * 5), 13 - mouth * 12, 13];
  figure.ball(hand, [3.7, 3.4, 3.7], { colors: PINK, lift: 3 });
}

/** Each eye sits a little to its side, so it gets narrower as he turns away. */
function addEye(figure, side, { head, mouth, turn, isBlinking }) {
  const width = 4.4 * Math.min(1, Math.cos(turn + side * 0.5) + 0.25);
  const x = side * 8.5;
  const y = head.y - 8.2 - mouth;
  const lift = 12;
  if (isBlinking) {
    figure.block([x, y, 15], [width + 0.6, 1.2], { color: EYE, lift });
    return;
  }
  figure.block([x, y, 15], [width, 5.4], { color: EYE, lift });
  figure.block([x - 0.5, y - 1.5, 15], [1.7, 1.7], { color: "#ffffff", lift: lift + 1 });

  const greed = mouth - 0.55; // his eyelids come down when he's close to biting
  if (greed <= 0) return;
  const lid = [width + 2, 1.6 + greed * 4];
  figure.block([x, y - 3 + greed * 2, 15], lid, { color: FUR[3], lift: lift + 2 });
}

function addWhiskers(figure, side, { muzzleY }, mouth) {
  for (const row of [-1, 0, 1]) {
    const pixels = Array.from({ length: 10 }, (_, i) => {
      const y = muzzleY + row * (1.6 + i * 0.34) - mouth * i * 0.12;
      return [[side * (7 + i * 1.15), y, 17 - i * 0.5], i > 6 ? "#a8978c" : "#efe2d3"];
    });
    figure.hair([side * 8, muzzleY + row * 1.6, 17], pixels, { lift: 6 });
  }
}

function addMouth(figure, muzzleY, mouth, turn) {
  const width = 3 + mouth * 10;
  const height = 0.6 + mouth * 13;
  const y = muzzleY + 3.6 + height * 0.86;

  const jaw = [width + 2.4, height + 2.4, 9 + mouth * 4];
  figure.ball([0, y + 1.8, 10 + mouth * 2], jaw, { colors: FUR, shade: 0.4, lift: 4 });
  const throat = { color: "#2f0c15", rim: "#6d1c2a", lift: 3.4 };
  figure.patch([0, y, 14 + mouth * 2], [width, height, 7 + mouth * 5], throat);

  if (mouth > 0.2) {
    const tongue = [width * 0.66, height * 0.46, 6];
    figure.patch([0, y + height * 0.5, 15], tongue, { color: "#d9646f", lift: 9 });
  }
  if (mouth > 0.3) {
    const lowerTeeth = [5 * Math.max(0.4, Math.abs(Math.cos(turn))), 2 + mouth * 2];
    figure.block([0, y + height - 1.4 - mouth, 19], lowerTeeth, { color: "#f3e4c0", lift: 11 });
  }
}

/** The two big front teeth. From close up there's a line between them. */
function addTeeth(figure, muzzleY, { size, mouth, turn }) {
  const length = 3.4 + mouth * 3.4;
  const width = 6 * Math.max(0.45, Math.abs(Math.cos(turn)));
  const y = muzzleY + 0.4 + length / 2;
  figure.block([0, y, 21], [width, length], { color: "#fffaf0", lift: 5 });
  const canSeeGap = Math.cos(turn) > 0.5 && size > 0.55;
  if (canSeeGap) figure.block([0, y, 21.2], [0.7, length], { color: "#8a6a52", lift: 5.4 });
}
