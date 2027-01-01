// Puts the game together: the rules, the scene, the page and what's saved. Those don't know about each other.
// They meet here and in the two presenters.

import { BASEMENT_DEPTH, depthOf, floorNumber } from "../core/building.js";
import { Game } from "../core/game.js";
import { updateRarity } from "../core/rarity.js";
import { isTesting, reducedMotion } from "../environment.js";
import { $ } from "../lib/dom.js";
import { startLoop, waitForFrame } from "../lib/time.js";
import { Scene } from "../scene/scene.js";
import { forgetMissedAnswers, missedAnswers } from "../services/missed-answers.js";
import * as outbox from "../services/outbox.js";
import { playerName } from "../services/player.js";
import * as progress from "../services/progress.js";
import * as prompts from "../services/prompts.js";
import * as runs from "../services/runs.js";
import * as stats from "../services/stats.js";
import { setHum, setWind } from "../sound/ambience.js";
import * as sounds from "../sound/sounds.js";
import { isMuted, setMuted, setPaused, wake } from "../sound/synth.js";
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
  onScore: saveProgress,
  onPhase(phase) {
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

let wantsToPlay = false; // the play button has been pressed
let isStarted = false; // and there were prompts to play, so the title screen is behind us
let hiddenAt = Date.now(); // when this tab was last hidden, or opened, in ms

/** Starts everything. The prompts arrive later. */
export function startApp() {
  connectPage();
  prompts.onChange(useNewPrompts);
  stats.onChange(useNewStats);
  results.showLeaderboard();

  sendWhatIsWaiting();
  setInterval(sendWhatIsWaiting, 120_000); // not too often, in case the sheet has too much to do
  addEventListener("online", sendWhatIsWaiting);

  // The hum and the wind go on until a frame turns them down, and a hidden tab hardly draws any.
  document.addEventListener("visibilitychange", () => setPaused(document.hidden));

  // Others play on while this player is away, so the title screen's leaderboard catches up. It can take a few requests,
  // so a short visit to another tab doesn't count. The results page doesn't do this: its score curve would grow again.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (!isStarted && Date.now() - hiddenAt > 60_000) stats.refresh();
  });

  update();
  setInterval(update, 1000);
  document.addEventListener("visibilitychange", update); // so it's right as soon as the player is back in this tab

  scene.resize();
  addEventListener("resize", () => scene.resize());
  startLoop(drawFrame, () => scene.isCalm && !hud.isCounting());
}

function connectPage() {
  // Every press wakes the sound. So does Enter in the answer box, because browsers make a click of it.
  // With `true` this comes before the button's own work, so the first press is heard too.
  addEventListener("click", wake, true);

  keyboardFit.init();
  titleScreen.init({ onPlay: play });

  soundButton.show(isMuted());
  soundButton.init({
    onToggle() {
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
    onReset() {
      progress.forgetToday();
      restart();
    },
    missedAnswers,
    onClearMissed: forgetMissedAnswers,
  });
}

// ---- starting a run ----

/** The play button. If the prompts aren't here yet, the run starts by itself once they are. */
function play() {
  sounds.click();
  wantsToPlay = true;
  prompts.tryAgain();
  update();
}

async function start() {
  isStarted = true;
  if (!progress.finishedRun(game.set.day)) await playIntro(scene);
  openToday();
}

/** Opens today's prompts where the player left them: at their result, part way through, or at the first one. */
async function openToday() {
  // The first frame after a visit to another tab counts all the time spent there. If the run began before that frame,
  // the time would be taken off the prompt.
  await waitForFrame();
  useCurrentSet(); // it may have turned midnight
  const { day } = game.set;
  const place = progress.savedPlace(day);
  // if only the bonus prompt was left and it's gone by now, this run is over
  if (place?.round >= game.prompts.length) progress.saveFinished({ ...place, name: "" });
  const finished = progress.finishedRun(day);
  if (finished) {
    enterGame(finished.points);
    game.showFinished(finished);
  } else if (place) {
    enterGame(place.points);
    game.resume(place);
  } else {
    enterGame(0);
    game.start();
  }
  screens.fadeIn();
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
  openToday();
}

/** Switches to today's prompts, if they're here and aren't the ones we have. */
function useCurrentSet() {
  const { currentSet } = prompts;
  if (!currentSet || currentSet === game.set) return;
  // An older run that never got a name is sent when the page opens. At midnight that would be too soon, because
  // another tab may still be asking for the name.
  if (!game.set && runs.heldDate() !== currentSet.date) runs.release();
  game.set = currentSet;
  stats.follow(currentSet);
  stats.refresh();
}

// ---- saving and sending ----

/** Keeps the player's place as soon as a prompt is scored. A whole run is also held for the leaderboard. */
function saveProgress() {
  const { log, points, round, set } = game;
  const { day, date, perDay } = set;
  // another tab may have been first, since update() only looks once a second
  if (progress.isBehind(day, round, prompts.today())) return startOver();

  const played = round + 1;
  if (played < set.prompts.length) progress.savePlace({ day, round: played, points, log });
  else progress.saveFinished({ day, points, log, name: "" });

  // a bonus prompt isn't part of the run, since it scores nothing
  if (played === perDay) {
    const answers = log.map(({ said }, i) => ({ prompt: set.prompts[i].q, answer: said }));
    runs.hold({ date, score: points, answers });
  }
}

/** Sends whatever didn't get through earlier, or on an earlier visit. */
function sendWhatIsWaiting() {
  runs.send();
  outbox.send(outbox.FEEDBACK);
  sendIdeas();
}

/** An older version of the sheet's script would lose them, so they wait until it says it can save them. */
function sendIdeas() {
  if (stats.counts?.ideas) outbox.send(outbox.IDEAS);
}

/** New prompts have arrived, or they couldn't be loaded. */
function useNewPrompts() {
  results.showLeaderboard();
  update();
}

/** New numbers have arrived, or they couldn't be loaded. */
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

/** Keeps up with the time, the prompts and the player's other tabs. */
function update() {
  // a hidden tab can wait until the player looks at it
  if (!document.hidden && hasGoneOnElsewhere()) return startOver();
  prompts.checkForNewSet();
  if (game.phase === "over") results.update();
  if (!isStarted) updateTitle();
}

/** Whether the run that's being played here has gone on in another tab. */
function hasGoneOnElsewhere() {
  const isPlaying = ["ready", "ask", "ride", "land"].includes(game.phase);
  return isPlaying && progress.isBehind(game.set.day, game.log.length, prompts.today());
}

/** Goes back to the title screen, where the player can carry on from where they are now. */
function startOver() {
  game.leave(); // nothing more happens here until the page is back
  location.reload();
}

/** Keeps the title screen up to date. The run starts here, once the button has been pressed and there are prompts. */
function updateTitle() {
  useCurrentSet();
  if (prompts.hasFailed()) wantsToPlay = false;
  titleScreen.setPlay(playLabel(), { isEnabled: !wantsToPlay });
  // while the prompts were loading, the player may have gone to another tab or opened a box
  if (wantsToPlay && prompts.hasToday() && titleScreen.isInView()) start();
}

function playLabel() {
  if (prompts.hasFailed()) return "Couldn't load. Try again";
  if (wantsToPlay && !prompts.hasToday()) return "Loading...";
  const day = prompts.today();
  if (progress.finishedRun(day)) return "See today's result";
  const place = progress.savedPlace(day);
  return place ? `Back to prompt ${place.round + 1}` : "Start the run";
}

function drawFrame(now, elapsed) {
  setPaused(document.hidden); // some browsers draw a frame before they say that the player is back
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
