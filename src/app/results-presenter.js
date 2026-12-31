// Shows how a run ended and how everyone else did, and asks for a name for the leaderboard.

import { floorName, isInBasement } from "../core/building.js";
import { tallyFor } from "../core/rarity.js";
import { shareText } from "../core/scores.js";
import { playerName, savePlayerName } from "../services/player.js";
import * as progress from "../services/progress.js";
import { currentSet, timeUntilNextSet } from "../services/prompts.js";
import * as runs from "../services/runs.js";
import * as stats from "../services/stats.js";
import * as sounds from "../sound/sounds.js";
import * as leaderboard from "../ui/leaderboard.js";
import * as nameForm from "../ui/name-form.js";
import * as recap from "../ui/recap.js";
import * as resultsPage from "../ui/results-page.js";
import * as scoreCurve from "../ui/score-curve.js";

export class ResultsPresenter {
  #game;
  #scene;

  /** @param {{ onPlayAgain: Function }} options */
  constructor(game, scene, { onPlayAgain }) {
    this.#game = game;
    this.#scene = scene;

    resultsPage.init({
      shareText: () => this.#shareText(),
      onPlayAgain,
      onScroll: (distance) => this.#game.phase === "over" && scene.scrollBruno(distance),
    });
    nameForm.init({
      onJoin: (name) => this.#join(name),
      onDecline() {
        sounds.click();
        runs.release();
      },
    });
    leaderboard.init({
      onOpen() {
        sounds.click();
        stats.refresh();
      },
    });
    // leaving without choosing counts the run, but doesn't list it
    addEventListener("pagehide", () => {
      if (game.phase !== "over") return;
      runs.release();
      nameForm.hide();
    });
  }

  show() {
    const { log, maxPoints, points, prompts, set } = this.#game;
    const { depth } = this.#scene;
    const reachedBasement = isInBasement(depth);
    sounds.finishRun(reachedBasement);
    resultsPage.show({ points, maxPoints, floor: floorName(depth), reachedBasement, log });
    recap.show(prompts, log);

    const isWaitingForName = runs.heldDate() === set.date;
    if (isWaitingForName) nameForm.show(playerName());
    else nameForm.hide();

    this.showScores();
    if (stats.counts) stats.refresh();
    this.updateCountdown();
  }

  /** Fills in what everyone else did today, as far as we know it. */
  showScores() {
    const { log, maxPoints, points, prompts } = this.#game;
    const { counts } = stats;
    scoreCurve.show(counts?.scores, points, maxPoints);
    this.showLeaderboard();
    const tallies = prompts.map((prompt) => tallyFor(prompt, counts?.today));
    recap.showAnswers(prompts, log, tallies);
  }

  /** This one is on the title screen too. */
  showLeaderboard() {
    const { counts, failed } = stats;
    if (counts?.top) {
      const top = counts.top.filter(([name]) => name); // the rest didn't want to be listed
      const mine = progress.finishedRun(currentSet());
      leaderboard.show({ top, scores: counts.scores, mine });
    } else if (counts || failed) {
      leaderboard.hide();
    } else {
      leaderboard.showLoading();
    }
  }

  /** Counts down to the next prompts, and then offers them. */
  updateCountdown() {
    if (currentSet() === this.#game.set) resultsPage.showWait(timeUntilNextSet());
    else resultsPage.offerNewPrompts();
  }

  #join(name) {
    sounds.click();
    savePlayerName(name);
    progress.saveFinished({ ...progress.finishedRun(this.#game.set), name });
    runs.release(name);
    this.showLeaderboard();
  }

  #shareText() {
    const { log, maxPoints, points, set } = this.#game;
    const { depth } = this.#scene;
    return shareText({ points, maxPoints, depth, log: log.slice(0, set.perDay) });
  }
}
