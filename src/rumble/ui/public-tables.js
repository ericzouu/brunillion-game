// The list of public tables on the menu.

import { $, make } from "../../lib/dom.js";
import { isInvited } from "./menu.js";

const list = $("public-tables");
let shown = ""; // what the list was made from

/** @param {{ onJoin: Function }} options gets a table's code */
export function init({ onJoin }) {
  list.addEventListener("click", ({ target }) => {
    const { code } = target.dataset;
    if (code) onJoin(code);
  });
}

/** @param {{ playing: number, tables: object[] }} news from the server */
export function show({ playing, tables }) {
  const news = JSON.stringify([playing, tables]);
  if (news === shown) return; // somebody may be about to press one of the buttons
  shown = news;

  $("playing").textContent = playing ? `${playing} playing` : "";
  if (tables.length === 0) {
    // after an invitation that button leads to a certain table, and says so
    const advice = isInvited() ? "" : "Press Play now to start one.";
    showLine(`No public tables yet. ${advice}`);
    return;
  }
  const { code } = document.activeElement.dataset;
  list.replaceChildren(...tables.map(rowFor));
  if (code) list.querySelector(`[data-code="${code}"]`)?.focus(); // stay on the same table
}

export function showTrouble() {
  shown = "";
  $("playing").textContent = "";
  showLine("Can't reach the tables right now. Trying again…");
}

function showLine(text) {
  list.replaceChildren(make("li", "none", text));
}

/** @param {{ code: string, name: string, n: number, most: number, phase: string }} table */
function rowFor({ code, name, n: players, most, phase }) {
  const isWaiting = phase === "lobby";
  const isFull = players >= most;

  const host = make("span", "", name);
  host.append(make("small", "", `${players}/${most}, ${isWaiting ? "waiting" : "playing"}`));

  const action = isFull ? "Full" : isWaiting ? "Join" : "Watch";
  const button = make("button", "", action);
  button.disabled = isFull;
  button.dataset.code = code;
  button.setAttribute("aria-label", `${action}: ${name}'s table`);

  const row = make("li");
  row.append(make("strong", "", code), host, button);
  return row;
}
