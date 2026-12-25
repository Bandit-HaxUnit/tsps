"use strict";

/** The air over Sanctevere: always a fine morning, wide and gold, so that the cathedral can be seen from everywhere. Underneath it isn't. */
const S = require("./Shared.Sanctevere");

const MOODS = {
  day: { sky: 0x9cc6ea, fog: [34, 84], view: 84, tint: [7, 90, 8], weather: "Clear" },
  nave: { sky: 0xd8c490, fog: [24, 70], view: 60, tint: [8, 92, 16], weather: "Clear" },
  smoke: { sky: 0x9a8478, fog: [18, 70], view: 70, tint: [5, 60, 20], weather: "Clear" },
  crypts: { sky: 0x14120c, fog: [12, 30], tint: [8, 70, 18], weather: "Clear" },
  bones: { sky: 0x0e0c08, fog: [7, 22], tint: [8, 30, 26], weather: "Clear" },
  cells: { sky: 0x06080c, fog: [7, 22], tint: [40, 24, 26], weather: "Clear" },
  works: { sky: 0x0a100a, fog: [9, 26], tint: [14, 50, 24], weather: "Clear" },
  laboratory: { sky: 0x101418, fog: [10, 28], tint: [38, 60, 16], weather: "Clear" },
  chapel: { sky: 0x2a2416, fog: [18, 44], tint: [8, 92, 14], weather: "Clear" },
  hall: { sky: 0x1c180e, fog: [18, 44], tint: [8, 88, 14], weather: "Clear" },
  unmasked: { sky: 0x16040a, fog: [14, 38], tint: [0, 30, 34], weather: "Clear" },
  none: { off: true },
};
const UNDER = { landing: "crypts", cell: "cells" };
/** The fights may say how it is in their rooms, and a film which mood somebody is shown; both answer null for no opinion. */
let rooms = () => null, scene = () => null, sky = () => null;
const setRooms = (answer) => { rooms = answer; }, setScene = (answer) => { scene = answer; }, setSky = (answer) => { sky = answer; };
const given = new WeakMap();
const NAVE = [[88, 95, 104, 139], [79, 119, 113, 127]];
/** How it looks where a player is: a key of MOODS. */
function moodOf(player) {
  const l = player.getLocation(), room = S.roomAt(l);
  if (room) { const part = rooms(player, room) ?? room; return MOODS[part] ? part : UNDER[part] ?? "crypts"; }
  const at = S.local(l); if (!at) return "none";
  return NAVE.some(([x0, y0, x1, y1]) => at[0] >= x0 && at[0] <= x1 && at[1] >= y0 && at[1] <= y1) ? "nave" : sky(player) ?? "day";
}
const send = (player, mood) => player.getSession?.()?.sendClientPacket?.(S.core().encodePluginMessage("mood", MOODS[mood]));
function tick() {
  for (const player of S.present()) {
    const mood = scene(player) ?? moodOf(player);
    if ((given.get(player) ?? "none") === mood) continue;
    given.set(player, mood); send(player, mood);
  }
}
module.exports = { MOODS, moodOf, setRooms, setScene, setSky, tick };
