// The two questions under a result. Was the answer in the wrong tier? Did we turn down a right one?

import { TIERS } from "../config.js";
import { keyOf } from "../core/answers.js";
import { $ } from "../lib/dom.js";

const WRONG_TIER = "Wrong category";
const MISSING = "Missing answer";

const form = $("feedback-form");
const wrongTierQuestion = $("feedback-wrong-tier");
const missingQuestion = $("feedback-missing");
const thanks = $("feedback-thanks");
const fields = $("feedback-fields"); // these show once a question has been clicked
const rejectedList = $("feedback-rejected"); // to pick one of their rejected answers
const answerInput = $("feedback-answer"); // to type one, if they didn't try any
const tierList = $("feedback-tier");
const email = $("feedback-email");

let prompt = "";
let scored = null; // the answer that scored, until it's been reported: { answer, tierName }
let rejected = []; // answers we turned down on this prompt and that haven't been reported
let subject = ""; // which question is open: WRONG_TIER or MISSING
let getPlayerName;

/**
 * @param {object} options
 * @param {Function} options.onSubmit gets { type, prompt, answer, current, suggested, email }
 * @param {Function} options.playerName
 */
export function init({ onSubmit, playerName }) {
  getPlayerName = playerName;
  wrongTierQuestion.addEventListener("click", () => openFields(WRONG_TIER));
  missingQuestion.addEventListener("click", () => openFields(MISSING));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const report = subject && readFields();
    if (!report) return;
    finishReport(report);
    onSubmit(report);
  });
}

/** Forgets the last prompt. */
export function startPrompt(question) {
  prompt = question;
  rejected = [];
  subject = "";
}

/** Remembers an answer that wasn't on the list, unless it's one they've tried. */
export function addRejected(text) {
  const answer = text.trim().slice(0, 60);
  const isNew = !rejected.some((other) => keyOf(other) === keyOf(answer));
  if (keyOf(answer) && isNew) rejected.push(answer);
}

/**
 * Shows the questions that fit how the prompt went.
 * @param {object} result
 * @param {boolean} result.isScored false if time ran out
 * @param {string} result.answer
 * @param {string} result.tierName
 */
export function show({ isScored, answer, tierName }) {
  scored = isScored && answer ? { answer, tierName } : null;
  missingQuestion.textContent = isScored
    ? "Did a correct answer get rejected? Submit feedback"
    : "Think your answer should count? Submit feedback";
  thanks.hidden = true;
  form.hidden = false;
  showQuestions();
  if (!isScored) missingQuestion.hidden = false; // even if they didn't type anything
}

export function hide() {
  form.hidden = true;
}

function showQuestions() {
  fields.hidden = true;
  wrongTierQuestion.hidden = !scored;
  missingQuestion.hidden = !rejected.length;
}

function openFields(newSubject) {
  subject = newSubject;
  const isMissing = subject === MISSING;
  const isTyped = isMissing && !rejected.length;

  wrongTierQuestion.hidden = true;
  missingQuestion.hidden = true;
  thanks.hidden = true;
  fields.hidden = false;

  rejectedList.hidden = !isMissing || isTyped;
  rejectedList.replaceChildren(...rejected.map(toOption).reverse()); // the last one first
  answerInput.hidden = !isTyped;
  answerInput.required = isTyped;
  answerInput.value = "";

  const tiers = TIERS.map(({ name }) => name).filter(
    (name) => isMissing || name !== scored.tierName,
  );
  const choices = [...tiers, isMissing ? "Not sure" : "Not a valid answer"];
  tierList.replaceChildren(new Option("Choose one", ""), ...choices.map(toOption));
  fields.querySelector("label").textContent = isMissing ? "should be" : "It should be";

  const nameNote = getPlayerName() ? " Your leaderboard name is sent too." : "";
  $("feedback-email-note").textContent =
    `Only add your email if you're happy for us to follow up.${nameNote}`;

  const hasChoice = isMissing && rejected.length > 1;
  const first = isTyped ? answerInput : hasChoice ? rejectedList : tierList;
  first.focus();
}

const toOption = (name) => new Option(name, name);

/** The report as it's sent, or null if there's no answer in it. The email stays in its box for next time. */
function readFields() {
  const details = { suggested: tierList.value, email: email.value.trim() };
  if (subject === WRONG_TIER) {
    return { type: subject, prompt, answer: scored.answer, current: scored.tierName, ...details };
  }
  const answer = (answerInput.hidden ? rejectedList.value : answerInput.value).trim();
  return answer ? { type: subject, prompt, answer, current: "Not on the list", ...details } : null;
}

function finishReport({ type, answer }) {
  if (type === WRONG_TIER) scored = null;
  else rejected = rejected.filter((other) => other !== answer);
  subject = "";
  showQuestions();
  thanks.hidden = false;
}
