// Everybody's name and bar, under their donut. A bar has a piece for every right answer, in the color of its tier.

import { $, make, replay } from "../../lib/dom.js";
import { TIERS } from "../config.js";

const labels = new Map(); // by player id

/** @param {Table} table */
export function show({ room, me, seated, isPlaying }) {
  for (const [id, label] of labels) {
    if (seated.some((player) => player.id === id)) continue;
    label.box.remove();
    labels.delete(id);
  }
  for (const player of seated) {
    if (!labels.has(player.id)) labels.set(player.id, makeLabel());
    const { box, bar, name } = labels.get(player.id);
    const isOut = player.bites === 0;
    box.classList.toggle("up", player.id === room.turn);
    box.classList.toggle("out", isOut);
    name.textContent = player.id === me ? "You" : player.name;
    bar.classList.toggle("off", !isPlaying || isOut);
    fillBar(bar, player.pieces, room.full);
  }
}

export function clear() {
  for (const { box } of labels.values()) box.remove();
  labels.clear();
}

function makeLabel() {
  const box = make("div", "seat");
  const bar = make("div", "bar");
  const name = make("b");
  box.append(bar, name);
  $("seats").append(box);
  return { box, bar, name };
}

/** @param {[number, number][]} pieces the tier and the size of each */
function fillBar(bar, pieces, full) {
  while (bar.children.length > pieces.length) bar.lastChild.remove();
  pieces.forEach(([tier, size], i) => {
    const piece = bar.children[i] ?? addPiece(bar);
    piece.style.background = TIERS[tier].color;
    piece.style.width = `${(size / full) * 100}%`;
  });
}

function addPiece(bar) {
  const piece = make("i");
  bar.append(piece);
  void piece.offsetWidth; // makes it grow from nothing
  return piece;
}

/** Puts a label where the donut is, in px. */
export function place(id, { x, y }) {
  const { style } = labels.get(id).box;
  style.left = `${x}px`;
  style.top = `${y}px`;
}

/** A bar was full. */
export const flash = (id) => replay(labels.get(id).bar, "full");
