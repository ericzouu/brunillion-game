// Small helpers for the page.

/** The element with this id. */
export const $ = (id) => document.getElementById(id);

/** Makes an element, with a class and text if it needs them. */
export const make = (tag, className = "", textContent = "") =>
  Object.assign(document.createElement(tag), { className, textContent });

/** Starts a CSS animation again from the beginning by taking its class off and putting it back. */
export function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // makes the browser notice that it was gone
  element.classList.add(className);
}

/** Closes a dialog when the player clicks outside its box. */
export function closeOnOutsideClick(dialog) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close(); // clicks inside land on the dialog's contents instead
  });
}
