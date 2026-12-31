// The name the player last used on the leaderboard.

import { readText, writeText } from "../lib/storage.js";
import { tidyText } from "../lib/text.js";

const KEY = "brunillion-name";

export const playerName = () => tidyText(readText(KEY));

export const savePlayerName = (name) => writeText(KEY, name);
