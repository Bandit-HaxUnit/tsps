"use strict";

/** The air over Saltmourn: a cold teal sky and sea fog, thicker in the low streets, and near dark under the ground. */
const S = require("./Shared.Saltmourn");

const MOODS = {
  town: { sky: 0x4a6568, fog: [9, 31] },
  low: { sky: 0x35555a, fog: [5, 25] },
  caves: { sky: 0x0b1a1d, fog: [9, 24] },
  church: { sky: 0x12262a, fog: [11, 30] },
  none: { off: true },
};
const given = new WeakMap();
/** Where a player is: a key of MOODS. Rooms (below) say so themselves. */
function moodOf(player) {
  const l = player.getLocation(), x = l.getX() - S.BASE.x, y = l.getY() - S.BASE.y;
  const room = S.roomAt(l);
  if (room) return room;
  if (x < 0 || y < 0 || x >= 192 || y >= 192) return "none";
  return y < 105 && x > 74 && x < 158 && !(x > 134 && x < 151 && y > 77) ? "low" : "town";
}
function tick() {
  for (const player of [...S.core().World.getPlayers()]) {
    if (!player) continue;
    const mood = moodOf(player);
    if ((given.get(player) ?? "none") === mood) continue;
    given.set(player, mood);
    player.getSession?.()?.sendClientPacket?.(S.core().encodePluginMessage("mood", MOODS[mood]));
  }
}
module.exports = { MOODS, moodOf, tick };
