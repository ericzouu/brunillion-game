// Small helpers for the page.

/** The element with this id. */
export const $ = (id) => document.getElementById(id);

/** Makes an element, with a class and text if it needs them. */
export const make = (tag, className = "", textContent = "") =>
  Object.assign(document.createElement(tag), { className, textContent });

/** Changes an element's text. Setting it costs time even if it stays the same, so then it's skipped. */
export function setText(element, text) {
  if (element.textContent !== `${text}`) element.textContent = text;
}

/** Starts a CSS animation again from the beginning by taking its class off and putting it back. */
export function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // makes the browser notice that it was gone
  element.classList.add(className);
}

/** Closes a dialog when the player clicks outside its box. */
export function closeOnOutsideClick(dialog) {
  let startedOutside = false; // selecting text in the box can end outside it, and that isn't a click there
  dialog.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
    const box = dialog.getBoundingClientRect();
    startedOutside = x < box.left || x > box.right || y < box.top || y > box.bottom;
  });
  dialog.addEventListener("click", ({ target }) => {
    if (target === dialog && startedOutside) dialog.close(); // Enter on a button in the box is a click too
  });
}
