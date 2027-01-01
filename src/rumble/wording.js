// What the page says about the game. The words that never change are in rumble.html.

import { TIERS } from "./config.js";

/** "a", "a or b", "a, b or c" */
const anyOf = (list) =>
  list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} or ${list.at(-1)}`;

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;

const nameOf = (room, id) => room.players.find((player) => player.id === id)?.name;

// ---- before a game ----

export function lobbyNote(room, me, serverTime) {
  const size = room.players.length;
  const here = `${size} at the table.`;
  if (room.starts) {
    const seconds = Math.max(0, Math.ceil((room.starts - serverTime) / 1000));
    return `${here} Starts in ${seconds}s.`;
  }
  if (size < 2) return room.open ? "Waiting for someone to sit down." : "Send friends the code.";
  if (room.host === me) return here;
  return `${here} Waiting for ${nameOf(room, room.host) ?? "the host"} to start.`;
}

// ---- during a game ----

const LONGEST_REPEATED = 20; // letters

/** What your right answer did for your donut, if it filled your bar. */
export function gainMessage(gained, most) {
  if (gained === "mend") return "A full bar mended your donut.";
  if (gained === "grow") return `Your donut now takes ${most} bites to finish.`;
  return "";
}

/**
 * Why your answer doesn't count. It has to fit on one line of a phone, or it would cover your name. The answer is
 * crossed out beside your donut anyway. Names at a table are all different, so yours can only be you.
 */
export function wrongMessage({ text, used }, myName) {
  if (used) return used === myName ? "You already said that." : `Already said by ${used}.`;
  const canRepeat = text && text.length <= LONGEST_REPEATED; // the server leaves rude words out
  return canRepeat ? `“${text}” isn't on the list.` : "That isn't on the list.";
}

export const openAnswersMessage = (answers) =>
  answers.length > 0 ? `Still open: ${anyOf(answers)}` : "";

/** The words that float up from a donut when the rat has bitten it. */
export function biteWords(left, isMe, name) {
  if (left > 0)
    return { big: isMe ? "He got you" : "Chomp!", small: `${count(left, "bite")} left` };
  return { big: isMe ? "You're out" : `${name} is out`, small: "" };
}

export const GAINED_WORDS = { mend: "Donut mended!", grow: "Extra bite!" };

/** What the box for answers says while it's empty. Narrow windows get shorter words. */
export function placeholder(player, isMyTurn, width) {
  if (player.late) {
    if (width > 520) return "You're in the next game. Watching…";
    return width > 340 ? "In the next game…" : "Next game…";
  }
  if (player.bites === 0) return width > 380 ? "You're out. Watching…" : "You're out…";
  return isMyTurn ? "Name one!" : "Think ahead…";
}

// ---- after a game ----

export function winnerTitle(room, me) {
  if (room.winner === me) return "You won!";
  const name = nameOf(room, room.winner);
  return name ? `${name} won` : "Game over"; // the winner may have left already
}

export function scoreNote({ said, best }) {
  const answers = count(said, "answer");
  return best > 0 ? `${answers}, best ${TIERS[best].name}` : answers;
}

// ---- for screen readers ----

/**
 * What has changed at the table, for players who can't see it.
 * @param {object|null} before the description before this one
 * @param {object} room
 * @param {object[]} events what happened in between
 * @param {number} me
 */
export function spokenNews(before, room, events, me) {
  const news = events.map((event) => spokenEvent(event, room, me));
  if (room.phase === "lobby") news.push(...spokenSeats(before, room));
  if (room.phase === "play") {
    if (room.q && room.q.q !== before?.q?.q) news.push(`${room.q.q}.`);
    if (room.turn && room.turn !== before?.turn) {
      news.push(room.turn === me ? "You're up." : `${nameOf(room, room.turn)} is up.`);
    }
  }
  if (room.phase === "over" && before?.phase !== "over") news.push(`${winnerTitle(room, me)}.`);
  return news.filter(Boolean).join(" ");
}

function spokenEvent({ kind, id, name, tier, left }, room, me) {
  const isMe = id === me;
  const player = nameOf(room, id);
  if (!player) return ""; // they've left since
  if (kind === "right") return `${isMe ? "You" : player} said ${name}, ${TIERS[tier].name}.`;
  if (kind !== "bite") return "";
  if (left > 0) return `The rat bit ${isMe ? "you" : player}, ${left} left.`;
  return isMe ? "You're out." : `${player} is out.`;
}

function spokenSeats(before, room) {
  if (before?.phase !== "lobby") {
    const code = [...room.code].join(" "); // so that it's spelled out
    return [
      `${room.open ? "Public" : "Private"} table ${code}. ${room.players.length} at the table.`,
    ];
  }
  const missingIn = (other, { players }) =>
    players.filter(({ id }) => !other.players.some((player) => player.id === id));
  return [
    ...missingIn(before, room).map(({ name }) => `${name} sat down.`),
    ...missingIn(room, before).map(({ name }) => `${name} left.`),
  ];
}
