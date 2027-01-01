// Phones lay their keyboard over the page, and may slide the page up behind it. While one is up, this keeps the
// game inside the part of the page that can still be seen. The styles do the rest.

import { $ } from "../lib/dom.js";

const SMALLEST_KEYBOARD = 100; // px. Anything shorter is only the browser's own bars

export function init() {
  const view = window.visualViewport;
  if (!view) return;

  const fit = () => {
    // measured from the document because innerHeight shrinks with the keyboard on iPhones
    const covered = document.documentElement.clientHeight - view.height;
    const isZoomedIn = view.scale >= 1.05;
    const isTyping =
      document.activeElement === $("answer-input") && covered > SMALLEST_KEYBOARD && !isZoomedIn;
    document.body.classList.toggle("typing", isTyping);

    const { style } = document.documentElement;
    style.setProperty("--view-top", `${view.offsetTop}px`);
    style.setProperty("--keyboard-height", `${covered - view.offsetTop}px`);
  };
  view.addEventListener("resize", fit);
  view.addEventListener("scroll", fit);
  addEventListener("focusin", fit);
}
