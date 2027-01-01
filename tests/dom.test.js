// Checks the helpers for the page, on made-up elements.

import assert from "node:assert/strict";
import { test } from "node:test";
import { closeOnOutsideClick, setText } from "../src/lib/dom.js";

test("a text is only written when it changes, also if it's a number", () => {
  const written = [];
  let content = "";
  const element = {
    get textContent() {
      return content;
    },
    set textContent(text) {
      written.push(text);
      content = `${text}`; // a page makes everything a text
    },
  };
  for (const seconds of [3, 3, 2, 2]) setText(element, seconds);
  assert.deepEqual(written, [3, 2]);
});

test("a box only closes when the press started outside it", () => {
  const box = Object.assign(new EventTarget(), {
    isOpen: true,
    close: () => (box.isOpen = false),
    getBoundingClientRect: () => ({ left: 100, right: 300, top: 100, bottom: 200 }),
  });
  closeOnOutsideClick(box);
  const press = (clientX, clientY) =>
    box.dispatchEvent(Object.assign(new Event("pointerdown"), { clientX, clientY }));
  const letGo = () => box.dispatchEvent(new Event("click"));

  press(105, 150);
  letGo(); // it doesn't matter where
  assert.equal(box.isOpen, true);

  press(90, 150);
  const enter = Object.defineProperty(new Event("click"), "target", { value: "a button in it" });
  box.dispatchEvent(enter);
  assert.equal(box.isOpen, true);

  letGo();
  assert.equal(box.isOpen, false);
});
