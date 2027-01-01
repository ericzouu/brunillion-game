// Who won, and how everyone did.

import { $, make } from "../../lib/dom.js";
import { scoreNote, winnerTitle } from "../wording.js";

/**
 * @param {object} options
 * @param {Function} options.onPlayAgain
 * @param {Function} options.onLeave
 */
export function init({ onPlayAgain, onLeave }) {
  $("play-again-button").addEventListener("click", onPlayAgain);
  $("results-leave-button").addEventListener("click", onLeave);
}

export function show(room, me) {
  $("winner").textContent = winnerTitle(room, me);
  const played = room.players.filter(({ place }) => place > 0); // and didn't sit down afterwards
  played.sort((one, other) => one.place - other.place);
  $("ranking").replaceChildren(...played.map((player) => rowFor(player, me)));
  $("results").focus(); // and not its button, which a key meant for an answer would press
}

function rowFor(player, me) {
  const row = make("li");
  const name = player.id === me ? "You" : player.name;
  row.append(make("i", "", player.place), make("b", "", name), make("i", "", scoreNote(player)));
  return row;
}
