// Shows how a run ended and how everyone else did, and asks for a name for the leaderboard.

import { floorName, isInBasement } from "../core/building.js";
import { withRun } from "../core/leaderboard.js";
import { tallyFor } from "../core/rarity.js";
import { shareText } from "../core/scores.js";
import { playerName, savePlayerName } from "../services/player.js";
import * as progress from "../services/progress.js";
import { currentSet, hasFailed, hasToday, timeUntilNextSet } from "../services/prompts.js";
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
      onPlayAgain: () => {
        if (!hasToday()) return this.update(); // the computer may have slept since the button came up
        this.#sendWithoutName();
        onPlayAgain();
      },
      onScroll: (distance) => this.#game.phase === "over" && scene.scrollBruno(distance),
    });
    nameForm.init({
      onJoin: (name) => this.#join(name),
      onDecline: () => {
        sounds.click();
        this.#sendWithoutName();
      },
    });
    leaderboard.init({
      onOpen() {
        sounds.click();
        stats.refresh();
      },
    });
    addEventListener("pagehide", () => this.#sendWithoutName());
  }

  show() {
    const { log, maxPoints, points, prompts } = this.#game;
    const { depth } = this.#scene;
    const reachedBasement = isInBasement(depth);
    sounds.finishRun(reachedBasement);
    resultsPage.show({ points, maxPoints, floor: floorName(depth), reachedBasement, log });
    recap.show(prompts, log);
    nameForm.show(playerName()); // update() hides it again if this run has been sent already

    this.showScores();
    stats.refresh();
    this.update();
  }

  /** Fills in what everyone else did today, as far as we know it. */
  showScores() {
    const { log, maxPoints, points, prompts } = this.#game;
    const counts = this.#counts();
    scoreCurve.show(counts?.scores, points, maxPoints);
    this.showLeaderboard();
    const tallies = prompts.map((prompt) => tallyFor(prompt, counts?.today));
    recap.showAnswers(prompts, log, tallies);
  }

  /** This one is on the title screen too. */
  showLeaderboard() {
    const counts = this.#counts();
    if (counts?.top) {
      const top = counts.top.filter(([name]) => name); // the rest didn't want to be listed
      leaderboard.show({ top, scores: counts.scores, mine: this.#finishedRun() });
    } else if (counts || stats.failed || hasFailed()) {
      leaderboard.hide();
    } else {
      leaderboard.showLoading();
    }
  }

  /** Counts down to the next prompts, and then offers them. The name form goes once the run has been sent. */
  update() {
    if (!this.#isWaitingForName()) nameForm.hide();
    if (hasToday() && currentSet !== this.#game.set) resultsPage.offerNewPrompts();
    else resultsPage.showWait(timeUntilNextSet());
  }

  /** What everyone did today. This player's run is in it as soon as it's finished. */
  #counts() {
    const { counts } = stats;
    const mine = counts?.top && this.#finishedRun();
    return mine ? withRun(counts, mine) : counts;
  }

  #finishedRun() {
    return progress.finishedRun(this.#game.set.day);
  }

  /** The run on this page hasn't been sent yet. Another tab can do that too. */
  #isWaitingForName() {
    const { phase, set } = this.#game;
    return phase === "over" && runs.heldDate() === set.date;
  }

  #join(name) {
    sounds.click();
    savePlayerName(name);
    if (!this.#isWaitingForName()) return;
    progress.saveFinished({ ...this.#finishedRun(), name });
    runs.release(name);
    this.showLeaderboard();
  }

  /** Saying no, closing the page or playing on counts the run, but doesn't list it. */
  #sendWithoutName() {
    if (this.#isWaitingForName()) runs.release();
    nameForm.hide();
  }

  #shareText() {
    const { log, maxPoints, points, set } = this.#game;
    const { depth } = this.#scene;
    return shareText({ points, maxPoints, depth, log: log.slice(0, set.perDay) });
  }
}
