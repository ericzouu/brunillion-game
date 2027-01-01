// The ten donuts on the menu. The one you pick is yours, unless somebody at the table already has it.

import { $, make } from "../../lib/dom.js";
import { readText, writeText } from "../../lib/storage.js";
import { paintDonut } from "../art/donut.js";
import { FLAVORS } from "../config.js";

const KEY = "rumble-donut";
const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const buttons = FLAVORS.map(makeButton);
let current; // the number of the donut, as in FLAVORS

export function init() {
  $("donut-picker").append(...buttons);
  const saved = readText(KEY);
  pick(saved in FLAVORS ? Number(saved) : 0);
}

export const picked = () => current;

function makeButton(flavor, i) {
  const button = make("button");
  button.title = flavor;
  button.setAttribute("aria-label", flavor);
  button.setAttribute("role", "radio");
  button.append(paintDonut(i, 11, 1));
  button.addEventListener("click", () => pick(i));
  button.addEventListener("keydown", (event) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault(); // the page would scroll
    pick((current + step + FLAVORS.length) % FLAVORS.length);
    buttons[current].focus();
  });
  return button;
}

function pick(number) {
  current = number;
  writeText(KEY, number);
  $("flavor").textContent = FLAVORS[number];
  buttons.forEach((button, i) => {
    button.setAttribute("aria-checked", i === number);
    button.tabIndex = i === number ? 0 : -1; // the arrow keys move between them
  });
}
