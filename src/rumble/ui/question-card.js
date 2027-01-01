// The question, at the top of the table.

import { $, replay } from "../../lib/dom.js";

const card = $("question-card");
const text = $("question-text");

export function show({ q: question, round }) {
  if (!question) {
    hide(); // a game begins with a short pause
    return;
  }
  $("question-label").textContent = `Question ${round}`;
  const isNew = card.hidden || question.q !== text.textContent;
  card.hidden = false;
  text.textContent = question.q;
  if (isNew) replay(card, "new");
}

export function hide() {
  card.hidden = true;
}
