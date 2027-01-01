// Puts the game together: the rules, the scene, the page and what's saved. Those don't know about each other.
// They meet here and in the two presenters.

import { BASEMENT_DEPTH, depthOf, floorNumber } from "../core/building.js";
import { Game } from "../core/game.js";
import { updateRarity } from "../core/rarity.js";
import { isTesting, reducedMotion } from "../environment.js";
import { $ } from "../lib/dom.js";
import { startLoop } from "../lib/time.js";
import { Scene } from "../scene/scene.js";
import { forgetMissedAnswers, missedAnswers } from "../services/missed-answers.js";
import * as outbox from "../services/outbox.js";
import { playerName } from "../services/player.js";
import * as progress from "../services/progress.js";
import { checkForNewSet, currentSet } from "../services/prompts.js";
import * as runs from "../services/runs.js";
import * as stats from "../services/stats.js";
import { setHum, setWind } from "../sound/ambience.js";
import * as sounds from "../sound/sounds.js";
import { isMuted, setMuted, wake } from "../sound/synth.js";
import * as answerBar from "../ui/answer-bar.js";
import * as answerTag from "../ui/answer-tag.js";
import * as feedbackForm from "../ui/feedback-form.js";
import * as hud from "../ui/hud.js";
import * as ideaDialog from "../ui/idea-dialog.js";
import * as keyboardFit from "../ui/keyboard-fit.js";
import * as resultCard from "../ui/result-card.js";
import * as resultsPage from "../ui/results-page.js";
import * as screens from "../ui/screens.js";
import * as signs from "../ui/signs.js";
import * as soundButton from "../ui/sound-button.js";
import * as testTools from "../ui/test-tools.js";
import * as titleScreen from "../ui/title-screen.js";
import { playIntro } from "./intro.js";
import { ResultsPresenter } from "./results-presenter.js";
import { RunPresenter } from "./run-presenter.js";

const scene = new Scene($("scene"), $("bruno"));

const game = new Game({
  onPhase(phase) {
    if (phase === "land") saveProgress();
    run.showPhase(phase);
    if (phase === "over") results.show();
    testTools.setAnswering(phase === "ask");
  },
  onClock: (secondsLeft) => run.showClock(secondsLeft),
  onMiss: (text) => run.showMiss(text),
  onSuggest: (typed, name) => run.showSuggestion(typed, name),
});

const run = new RunPresenter(game, scene);
const results = new ResultsPresenter(game, scene, { onPlayAgain: restart });

let isStarted = false; // the play button has been pressed

/** Starts everything. The first prompts have to be loaded by now. */
export function startApp() {
  connectPage();
  stats.onChange(useNewStats);
  useCurrentSet();
  results.showLeaderboard();
  sendWhatIsWaiting();

  updateEverySecond();
  setInterval(updateEverySecond, 1000);

  scene.resize();
  addEventListener("resize", () => scene.resize());
  startLoop(drawFrame, () => scene.isCalm);
}

function connectPage() {
  keyboardFit.init();
  titleScreen.init({ onPlay: play });

  soundButton.show(isMuted());
  soundButton.init({
    onToggle() {
      wake();
      setMuted(!isMuted());
      soundButton.show(isMuted());
      if (!isMuted()) sounds.click();
    },
  });

  ideaDialog.init({
    onOpen: sounds.click,
    onSubmit(prompt) {
      outbox.add(outbox.IDEAS, { type: "Prompt idea", prompt });
      sendIdeas();
    },
  });

  feedbackForm.init({
    playerName,
    onSubmit(report) {
      outbox.add(outbox.FEEDBACK, { ...report, name: playerName() });
      outbox.send(outbox.FEEDBACK);
      resultCard.focusNext();
    },
  });

  if (!isTesting) return;
  testTools.init({
    onAnswer: (tier) => game.pretendAnswer(tier),
    onPause: () => (game.paused = !game.paused),
    onTimeOut: () => game.phase === "ask" && (game.clock = 0.05),
    onReset: restart,
    missedAnswers,
    onClearMissed: forgetMissedAnswers,
  });
}

// ---- starting a run ----

async function play() {
  wake();
  sounds.click();
  isStarted = true;
  titleScreen.disablePlay();
  useCurrentSet();

  const finished = progress.finishedRun(game.set);
  if (finished) {
    enterGame(finished.points);
    game.showFinished(finished);
    return;
  }

  await playIntro(scene);
  useCurrentSet(); // it may have turned midnight
  const place = progress.savedPlace(game.set);
  if (place) {
    enterGame(place.points);
    game.resume(place);
  } else {
    startNewRun();
  }
  screens.fadeIn();
}

/** Starts today's prompts from the first one. */
function startNewRun() {
  runs.release(); // one that finished but never got a name or a no
  progress.forgetFinished();
  progress.forgetPlace();
  enterGame(0);
  game.start();
}

/** Cuts to the building, with Bruno as far down as his points take him. */
function enterGame(points) {
  screens.showGame();
  if (isTesting) testTools.show();
  scene.cutTo(depthOf(points, game.maxPoints));
  hud.showPoints(points);
}

async function restart() {
  if (game.phase === "leaving") return;
  const isOnRoof = scene.depth === 0;
  if (!isOnRoof && !reducedMotion) {
    game.leave();
    hud.showPoints(game.points); // in case they were still running up
    await screens.fadeOut();
  }
  useCurrentSet();
  startNewRun();
  screens.fadeIn();
}

/** Switches to today's prompts, if they aren't the ones we have. */
function useCurrentSet() {
  const set = currentSet();
  if (set === game.set) return;
  game.set = set;
  stats.follow(set);
  stats.refresh();
}

// ---- saving and sending ----

/** Keeps the player's place after each prompt. A whole run is also held for the leaderboard. */
function saveProgress() {
  const { log, points, prompts, round, set } = game;
  const { day, date, perDay } = set;
  const played = round + 1;

  if (played < prompts.length) {
    progress.savePlace({ day, round: played, points, log });
  } else {
    progress.forgetPlace();
    progress.saveFinished({ day, points, log, name: "" });
  }

  // a bonus prompt isn't part of the run, since it scores nothing
  if (played === perDay) {
    const answers = log.map(({ said }, i) => ({ prompt: prompts[i].q, answer: said }));
    runs.hold({ date, score: points, answers });
  }
}

/** Sends whatever an earlier visit left behind. */
function sendWhatIsWaiting() {
  outbox.send(outbox.FEEDBACK);
  const heldDate = runs.heldDate();
  if (heldDate && heldDate !== game.set.date) runs.release();
  else runs.send();
}

/** An older version of the sheet's script would lose them, so they wait until it says it can save them. */
function sendIdeas() {
  if (stats.counts?.ideas) outbox.send(outbox.IDEAS);
}

/** New numbers have arrived from the sheet, or it couldn't be reached. */
function useNewStats() {
  results.showLeaderboard();
  if (stats.failed) return;
  // a prompt that was answered on this visit keeps the rarity it was scored with
  for (const prompt of game.prompts) {
    if (!prompt.scored) updateRarity(prompt, stats.counts.past);
  }
  sendIdeas();
  if (game.phase === "over") results.showScores();
}

// ---- as time passes ----

function updateEverySecond() {
  checkForNewSet();
  if (game.phase === "over") results.updateCountdown();
  if (isStarted) return;
  useCurrentSet();
  titleScreen.setPlayLabel(playLabel());
}

function playLabel() {
  if (progress.finishedRun(game.set)) return "See today's result";
  const place = progress.savedPlace(game.set);
  return place ? `Back to prompt ${place.round + 1}` : "Start the run";
}

function drawFrame(now, elapsed) {
  const dt = Math.min(0.1, elapsed); // so nothing jumps after a pause
  scene.moveElevator(now, dt);
  setWind(scene.speed);
  setHum(scene.depth / BASEMENT_DEPTH);
  game.tick(elapsed, answerBar.typedText()); // the clock keeps real time, even if the tab was hidden

  scene.draw(now, dt, sceneView());
  if (game.phase === "start") return; // the rest is only there during a run
  answerTag.update(now, dt, scene.elevatorOnScreen, scene.speed);
  signs.update(scene.signs);
  hud.showFloor(floorNumber(scene.depth));
  hud.update(now);
}

/** What the scene needs to know about the page: where Bruno should wait, and what he should line up with. */
function sceneView() {
  switch (game.phase) {
    case "start":
      return { spot: "title", menuTop: titleScreen.menuTop() };
    case "ready": {
      const isAboutToStart = game.clock <= 0.75; // he gets out of the way just before the clock starts
      return { spot: isAboutToStart ? "corner" : "beside prompt" };
    }
    case "land":
      return { spot: "beside result" };
    case "over":
      return { spot: "results", scrolled: resultsPage.scrollTop() };
    default:
      return { spot: "corner" };
  }
}
