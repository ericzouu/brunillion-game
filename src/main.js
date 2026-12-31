// The first script that runs. It loads the day's prompts, and then starts the game.

import { startApp } from "./app/app.js";
import { loadFirstSet } from "./services/prompts.js";
import * as titleScreen from "./ui/title-screen.js";

try {
  await loadFirstSet();
} catch (error) {
  titleScreen.showLoadError();
  throw error;
}
startApp();
