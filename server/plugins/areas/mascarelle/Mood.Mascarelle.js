"use strict";

/** The air and the light over Mascarelle: a gold evening that never ends, the grey minute, and what is under the streets. */
const S = require("./Shared.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");

const MOODS = {
  dance: { sky: 0x3a2a4a, fog: [14, 42], tint: [6, 70, 16], weather: "Clear" },
  hush: { sky: 0x342c42, fog: [12, 38], tint: [6, 30, 16], weather: "Clear" },
  still: { sky: 0x5b6066, fog: [10, 32], tint: [0, -1, 112], weather: "Clear" },
  silence: { sky: 0xb9c4cc, fog: [6, 34], tint: [-1, 20, 26], weather: "Clear" },
  low: { sky: 0x0b100c, fog: [6, 24], tint: [-1, 0, 34], weather: "Clear" },
  ballroom: { sky: 0x1c0a08, fog: [18, 46], tint: [6, 90, 14], weather: "Clear" },
  ballroom_still: { sky: 0x2a2d30, fog: [12, 36], tint: [0, -1, 112], weather: "Clear" },
  none: { off: true },
};
/** The rooms may say how it is in there; a film says which mood somebody is shown. Both answer null for no opinion. */
let rooms = () => null, scene = () => null;
const setRooms = (answer) => { rooms = answer; }, setScene = (answer) => { scene = answer; };
const given = new WeakMap();
/** Where a player is and what the music does there: a key of MOODS. */
function moodOf(player) {
  const l = player.getLocation(), room = S.roomAt(l);
  if (room) return rooms(player, room) ?? (room === "ballroom" && (Freeze.isStill() || Freeze.isSilent()) ? "ballroom_still" : room);
  return S.local(l) ? Freeze.phase() : "none";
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
