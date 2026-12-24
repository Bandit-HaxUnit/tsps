"use strict";

/** The air and the light over Yulemourne: a blue evening, the black minute of midnight, and one morning. */
const S = require("./Shared.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");
const Cold = require("./Cold.Yulemourne");

/** weather: what falls. It says "Clear" where nothing does, so that the sky doesn't have to be asked again at every door. */
const MOODS = {
  eve: { sky: 0x1b2c50, fog: [12, 38], tint: [-1, 0, 26], weather: "Light snow" },
  forest: { sky: 0x152340, fog: [7, 27], tint: [-1, 0, 34], weather: "Snow" },
  mountain: { sky: 0x4b5f80, fog: [5, 22], tint: [-1, 0, 18], weather: "Blizzard" },
  mountain_cold: { sky: 0x6b7f9c, fog: [3, 16], tint: [-1, 60, 22], weather: "Blizzard" },
  mountain_freezing: { sky: 0x9fb0c4, fog: [1, 10], tint: [-1, 110, 30], weather: "Blizzard" },
  night: { sky: 0x080c16, fog: [7, 27], tint: [0, 0, 54], weather: "Snow" },
  morning: { sky: 0xf0a474, fog: [0, 34], tint: [-1, 104, 12], weather: "Clear" },
  hall: { sky: 0x0a0d18, fog: [16, 40], tint: [-1, 0, 20], weather: "Clear" },
  morning_hall: { sky: 0xe7a884, fog: [18, 46], tint: [-1, 110, 8], weather: "Clear" },
  dark: { sky: 0x040509, fog: [6, 22], tint: [-1, 0, 52], weather: "Clear" },
  sack: { sky: 0x120406, fog: [5, 18], tint: [-1, 0, 40], weather: "Clear" },
  none: { off: true },
};
/** Yule's hall says how dark it is in there. */
let hall = () => "hall";
const setHall = (answer) => { hall = answer; };
/** A film of the village has an hour of its own: Tour.Yulemourne says which mood somebody is shown, or null. */
let scene = () => null;
const setScene = (answer) => { scene = answer; };
const given = new WeakMap();
/** Where a player is and what hour it is there: a key of MOODS. */
function moodOf(player) {
  const l = player.getLocation(), room = S.roomAt(l), t = S.local(l);
  if (room) return room === "hall" ? hall(player) : room;
  if (!t) return "none";
  const hour = Midnight.phase();
  if (hour === "morning") return hour;
  if (Cold.windy(l) && Cold.stage(player)) return ["", "mountain_cold", "mountain_freezing"][Cold.stage(player)];
  if (hour === "night") return hour;
  return Cold.windy(l) ? "mountain" : t[1] < 62 ? "forest" : "eve";
}
const send = (player, mood) => player.getSession?.()?.sendClientPacket?.(S.core().encodePluginMessage("mood", MOODS[mood]));
function tick() {
  for (const player of S.present()) {
    const mood = scene(player) ?? moodOf(player);
    if ((given.get(player) ?? "none") === mood) continue;
    given.set(player, mood); send(player, mood);
  }
}
module.exports = { MOODS, moodOf, setHall, setScene, tick };
