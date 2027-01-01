// The leaderboard, in three places: the title screen, the results page and a box with everyone on it.

import { countPlayers, ordinal, placeOf } from "../core/scores.js";
import { $, closeOnOutsideClick, make } from "../lib/dom.js";

const SHORT_LIST = 5; // how many runners fit without opening the box

const onTitle = $("title-leaderboard");
const onResults = $("results-leaderboard");
const everyone = $("full-leaderboard");

// these open the box with everyone in it
const menuButton = $("leaderboard-button"); // for screens with no room for the one on the title screen
const moreButtons = [$("title-leaderboard-more"), $("results-leaderboard-more")];

/** @param {{ onOpen: Function }} options */
export function init({ onOpen }) {
  for (const button of [menuButton, ...moreButtons]) {
    button.addEventListener("click", () => {
      everyone.showModal();
      everyone.querySelector(".runners").scrollTop = 0;
      onOpen();
    });
  }
  $("full-leaderboard-close").addEventListener("click", () => everyone.close());
  closeOnOutsideClick(everyone);
}

/** Blank rows, to hold its place until the scores arrive. */
export function showLoading() {
  setVisible({ title: true, results: false });
  for (const board of [onTitle, everyone]) {
    const rows = Array.from({ length: SHORT_LIST }, (_, i) =>
      makeRow("loading", `${i + 1}.`, "...", "... pts"),
    );
    fill(board, rows, "Loading runners");
  }
}

export const hide = () => setVisible({ title: false, results: false });

/**
 * @param {object} data
 * @param data.top the runners who gave a name, best first: [name, score] pairs
 * @param data.scores everyone's scores: { score: players }
 * @param [data.mine] this player's run, if they've finished: { points, name }
 */
export function show({ top, scores, mine }) {
  setVisible({ title: true, results: true });
  const note = describeDay(scores, mine);
  const rows = (length) => top.slice(0, length).map((runner) => rowFor(runner, top, mine));
  fill(onTitle, rows(SHORT_LIST), note);
  fill(onResults, rows(SHORT_LIST), note);
  fill(everyone, rows(top.length), note);

  for (const button of moreButtons) button.hidden = top.length <= SHORT_LIST;
}

function setVisible({ title, results }) {
  onTitle.hidden = !title;
  menuButton.hidden = !title;
  onResults.hidden = !results;
}

function fill(board, rows, note) {
  board.querySelector(".runners").replaceChildren(...rows);
  board.querySelector(".runners-note").textContent = note;
}

function makeRow(className, ...cells) {
  const row = make("li", className);
  row.append(...cells.map((text) => make("span", "", text)));
  return row;
}

/** Equal scores share a place. The numbers count only the runners on the list. */
function rowFor(runner, top, mine) {
  const [name, score] = runner;
  const place = 1 + top.filter(([, other]) => other > score).length;
  const isMe = ([otherName, other]) => other === mine?.points && otherName === mine.name;
  const isFirstMatch = top.find(isMe) === runner; // someone else could have the same name and score
  return makeRow(isFirstMatch ? "mine" : "", `${place}.`, name, `${score} pts`);
}

/** "12 runners today. You're 3rd." This counts everyone, with a name or without. */
function describeDay(scores, mine) {
  const players = countPlayers(scores);
  if (!players) return "No runners yet today.";
  const count = `${players} ${players === 1 ? "runner" : "runners"} today`;
  return mine ? `${count}. You're ${ordinal(placeOf(scores, mine.points))}.` : count;
}
