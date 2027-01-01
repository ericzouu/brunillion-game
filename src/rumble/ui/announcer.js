// A line that nobody sees. Screen readers read out whatever is put there, for players who can't see the table.

import { $ } from "../../lib/dom.js";

export function announce(text) {
  if (text) $("announcer").textContent = text;
}
