// Shows a run as it's played. It tells the page, the scene and the sounds about each thing that happens in the game.

import { TIERS } from "../config.js";
import { depthOf, depthPerPoint } from "../core/building.js";
import { reducedMotion } from "../environment.js";
import { clamp } from "../lib/numbers.js";
import { saveMissedAnswer } from "../services/missed-answers.js";
import { hushWind, startWind } from "../sound/ambience.js";
import { resetHeartbeat, updateHeartbeat } from "../sound/heartbeat.js";
import * as sounds from "../sound/sounds.js";
import { wake } from "../sound/synth.js";
import * as answerBar from "../ui/answer-bar.js";
import * as answerTag from "../ui/answer-tag.js";
import * as feedbackForm from "../ui/feedback-form.js";
import * as hud from "../ui/hud.js";
import * as promptCard from "../ui/prompt-card.js";
import * as resultCard from "../ui/result-card.js";
import * as screens from "../ui/screens.js";

/** An Enter this soon after a result, in ms, was meant for the answer box. */
const TOO_SOON = 350;

export class RunPresenter {
  #game;
  #scene;
  #landedAt = 0;

  constructor(game, scene) {
    this.#game = game;
    this.#scene = scene;
    resultCard.init({ onNext: () => this.#moveOn() });
    answerBar.init({
      onSubmit(text) {
        wake();
        game.submit(text);
      },
    });
  }

  showPhase(phase) {
    screens.showPhase(phase);
    this.#showProgress();
    if (phase === "ready") this.#showPrompt();
    else if (phase === "ask") this.#startClock();
    else if (phase === "ride") this.#startRide();
    else if (phase === "land") this.#showResult();
    else this.#putAway();
  }

  #showProgress() {
    const { log, promptLabel, prompts, round, set } = this.#game;
    const total = clamp(round + 1, set.perDay, prompts.length); // a bonus prompt's square waits
    hud.showProgress({ round, total, label: promptLabel, log });
  }

  #showPrompt() {
    const { prompt, promptLabel } = this.#game;
    this.#scene.clearRide();
    answerTag.hide();
    resultCard.leave();
    promptCard.show(promptLabel, prompt.q);
    feedbackForm.startPrompt(prompt.q);
  }

  #startClock() {
    resetHeartbeat();
    answerBar.open();
  }

  #startRide() {
    const { points, maxPoints, result } = this.#game;
    this.#scene.startRide({
      tier: result.tier,
      to: depthOf(points, maxPoints),
      perPoint: depthPerPoint(maxPoints),
      onPass: sounds.passLine,
      onArrive: () => this.#game.land(),
    });
    answerTag.show(result.said || result.name, TIERS[result.tier].color);
    if (reducedMotion) return;
    sounds.depart();
    startWind();
  }

  #showResult() {
    const { points, prompt, result } = this.#game;
    const isScored = result.tier >= 0;
    this.#landedAt = performance.now();

    hushWind();
    if (isScored) {
      sounds.arrive(result.tier);
      this.#scene.celebrate(result.tier);
      this.#scene.shake(10 + result.tier * 3);
    } else {
      sounds.miss();
    }
    screens.jolt();

    answerTag.hide();
    resultCard.show(result, this.#nextLabel());
    if (prompt.bonus) feedbackForm.hide();
    else feedbackForm.show({ isScored, answer: result.said, tierName: result.name });
    hud.countPointsTo(points, sounds.countPoints);
  }

  #nextLabel() {
    const { nextPrompt } = this.#game;
    if (!nextPrompt) return "See results";
    return nextPrompt.bonus ? "Bonus prompt" : "Next prompt";
  }

  #moveOn() {
    if (performance.now() - this.#landedAt < TOO_SOON) return;
    sounds.click();
    this.#game.next();
  }

  #putAway() {
    this.#scene.clearRide();
    answerTag.hide();
    resultCard.hide();
    screens.stopJolt();
    hushWind();
  }

  showClock(secondsLeft) {
    if (this.#game.phase === "ready") {
      promptCard.showCountdown(secondsLeft);
    } else {
      answerBar.showTime(secondsLeft);
      updateHeartbeat(secondsLeft);
    }
  }

  /** The answer isn't on the list. */
  showMiss(text) {
    const { prompt } = this.#game;
    sounds.miss();
    this.#scene.shake(8);
    answerBar.showMiss(text);
    if (prompt.bonus) return;
    saveMissedAnswer(prompt.q, text);
    feedbackForm.addRejected(text);
  }

  /** It's close to one that is. */
  showSuggestion(typed, name) {
    sounds.click();
    answerBar.showSuggestion(typed, name);
  }
}
