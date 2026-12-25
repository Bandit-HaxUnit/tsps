"use strict";

/** The air on the island: the dark between the worlds, very clear, and nothing in the way of the stars. */
const S = require("./Shared.Lampholm");
const Air = require("../Air.Areas");

const NIGHT = { sky: 0x0a0f20, fog: [130, 180], view: 90, tint: [42, 50, 24], weather: "Clear" }, given = new WeakMap(), READY = 4;
const seen = new WeakMap();                                     // ticks since they logged in: a client that is still starting forgets what it is told
function tick() {
  for (const player of S.present()) {
    const age = (seen.get(player) ?? 0) + 1; seen.set(player, age); if (age < READY) continue;
    const here = S.isHere(player); if (here === (given.get(player) ?? false)) continue; given.set(player, here); Air.give(S.core(), player, "lampholm", here ? NIGHT : { off: true });
  }
}
module.exports = { NIGHT, tick };
