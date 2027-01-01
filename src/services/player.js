// The name the player last used on the leaderboard.

import { readText, writeText } from "../lib/storage.js";

const KEY = "brunillion-name";

export const playerName = () => readText(KEY);

export const savePlayerName = (name) => writeText(KEY, name);
