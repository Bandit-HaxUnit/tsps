"use strict";

/**
 * The air a player sees (sky, fog, colour, weather), which every original area gives in its own way. Somebody who goes straight
 * from one area to the next would otherwise lose the new air to the old area taking its own away: only whoever gave it last may.
 */
const owner = new WeakMap();
/** Sends an area's air to a player; { off: true } takes it away again, if it is still this area's. */
function give(core, player, area, air) {
  if (air.off && owner.has(player) && owner.get(player) !== area) return false;
  if (air.off) owner.delete(player); else owner.set(player, area);
  player.getSession?.()?.sendClientPacket?.(core.encodePluginMessage("mood", air)); return true;
}
module.exports = { give };
