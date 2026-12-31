// The sounds that go on in the background: the building's hum, and air rushing past the elevator.

import { clamp } from "../lib/numbers.js";
import { createBus, glide, startDrone, startNoise } from "./synth.js";

let hum = null;
let wind = null;

/** A low hum that gets louder toward the basement. `depth` goes from 0 at the roof to 1. */
export function setHum(depth) {
  hum ??= startNoise({ filter: "lowpass", pitch: 130 });
  if (hum) hum.volume.value = clamp(depth * 0.6, 0, 0.55);
}

/** Starts the wind for a new ride. It's silent until the elevator gets going. */
export function startWind() {
  hushWind();
  const bus = createBus();
  if (!bus) return;
  wind = {
    bus,
    air: startNoise({ filter: "bandpass", pitch: 200, sharpness: 0.8, bus }),
    drone: startDrone({ pitch: 60, bus }),
  };
}

/** Makes the wind follow how fast the elevator is really falling, in art pixels a second. */
export function setWind(speed) {
  if (!wind) return;
  const { air, drone } = wind;
  const strength = clamp(speed / 220, 0, 1);
  glide(air.volume, strength * 0.62, 0.03);
  glide(air.pitch, 180 + strength * 1500, 0.04);
  glide(drone.volume, strength * 0.16, 0.04);
  glide(drone.pitch, 52 + strength * 70, 0.05);
}

/** Stops the wind at once, for the end of a ride. */
export function hushWind() {
  if (!wind) return;
  glide(wind.bus.gain, 0, 0.02);
  wind.air.stopAfter(0.3);
  wind.drone.stopAfter(0.3);
  wind = null;
}
