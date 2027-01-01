// Says that the connection is lost, on top of whatever shows.

import { $ } from "../../lib/dom.js";
import { announce } from "./announcer.js";

const PATIENCE = 1000; // ms. Most of the time we're back before anybody notices

const notice = $("notice");
let timer = null;

export function showSoon() {
  timer ??= setTimeout(() => {
    notice.hidden = false;
    announce(notice.textContent);
  }, PATIENCE);
}

export function hide() {
  clearTimeout(timer);
  timer = null;
  notice.hidden = true;
}
