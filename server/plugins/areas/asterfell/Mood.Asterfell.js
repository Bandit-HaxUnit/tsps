"use strict";

/** The air and the light over Asterfell: violet by day with pale gold in it, and a colour for each thing the star can cry. */
const S = require("./Shared.Asterfell");
const Star = require("./Star.Asterfell");

const MOODS = {
  calm: { sky: 0x4b4378, fog: [10, 46], tint: [2, 62, 14], weather: "Clear" },
  cry: { sky: 0x8a80b8, fog: [2, 32], tint: [1, 84, 30], weather: "Clear" },
  blood: { sky: 0x4a1226, fog: [0, 27], tint: [-1, 18, 40], weather: "Clear" },
  pain: { sky: 0xb87a9c, fog: [0, 28], tint: [3, 70, 30], weather: "Clear" },
  light: { sky: 0xfaf0c4, fog: [1, 31], tint: [2, 104, 40], weather: "Clear" },
  shade: { sky: 0x2a2150, fog: [6, 26], tint: [3, 16, 52], weather: "Clear" },
  silence: { sky: 0x141a30, fog: [18, 52], tint: [2, 40, 18], weather: "Clear" },
  hollow: { sky: 0x120e22, fog: [7, 24], tint: [3, 40, 20], weather: "Clear" },
  vigil: { sky: 0x1a1230, fog: [12, 34], tint: [6, 50, 22], weather: "Clear" },
  cradle: { sky: 0x3a2f66, fog: [12, 40], tint: [2, 70, 20], weather: "Clear" },
  cradle_calm: { sky: 0x4a4260, fog: [14, 42], tint: [8, 80, 16], weather: "Clear" },
  none: { off: true },
};
/** The rooms may say how it is in there; a film says which mood somebody is shown. Both answer null for no opinion. */
let rooms = () => null, scene = () => null;
const setRooms = (answer) => { rooms = answer; }, setScene = (answer) => { scene = answer; };
const given = new WeakMap();
const ruled = (player, rule) => (rule === "light" && Star.inShade(player) ? "shade" : rule);
/** How it looks where a player is: a key of MOODS. */
function moodOf(player) {
  const l = player.getLocation(), room = S.roomAt(l), rule = Star.ruleOf(player);
  if (room) return rooms(player, room) ?? (rule ? ruled(player, rule) : MOODS[room] ? room : "shade");
  if (!S.local(l)) return "none";
  return rule ? ruled(player, rule) : Star.phase() === "rule" ? "calm" : Star.phase();
}
const send = (player, mood) => player.getSession?.()?.sendClientPacket?.(S.core().encodePluginMessage("mood", MOODS[mood]));
function tick() {
  for (const player of S.present()) {
    const mood = scene(player) ?? moodOf(player);
    if ((given.get(player) ?? "none") === mood) continue;
    given.set(player, mood); send(player, mood);
  }
}
module.exports = { MOODS, moodOf, setRooms, setScene, tick };
