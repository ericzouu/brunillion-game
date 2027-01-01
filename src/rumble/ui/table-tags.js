// The signs in the top corners during a game: the table's code, and how many donuts are left.

import { $ } from "../../lib/dom.js";

/** @param {Table} table */
export function show({ room, seated }) {
  $("table-kind").textContent = room.open ? "Public" : "Private";
  $("table-code").textContent = room.code;
  const left = seated.filter(({ bites }) => bites > 0).length;
  $("donuts-left").textContent = `${left}/${seated.length}`;
}
