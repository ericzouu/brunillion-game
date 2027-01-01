// The start of a run. Bruno strains at his shirt and jeans until they come off, and then the screen fades out.

import { reducedMotion } from "../environment.js";
import { wait } from "../lib/time.js";
import * as sounds from "../sound/sounds.js";
import * as screens from "../ui/screens.js";
import * as titleScreen from "../ui/title-screen.js";

// all in ms
const STRAIN_TIME = 620;
const WAVE_TIME = 1630;

export async function playIntro(scene) {
  // Without the intro, wait for one frame. The first one after a visit to another tab counts all the time spent there,
  // and that shouldn't be taken off the first prompt.
  if (reducedMotion) return new Promise((resolve) => requestAnimationFrame(resolve));
  titleScreen.leave();
  scene.strainAtClothes(STRAIN_TIME);
  sounds.strain(STRAIN_TIME / 1000);
  await wait(STRAIN_TIME);
  sounds.rip();
  scene.tearOffClothes();
  await wait(WAVE_TIME);
  await screens.fadeOut();
}
