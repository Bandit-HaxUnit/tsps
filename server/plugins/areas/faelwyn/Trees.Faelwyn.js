"use strict";

/**
 * The treetops: a second floor of the world at plane 1. The map closes every tile up there that is not a platform or a bridge, so
 * nobody can walk off one; the ladders at the foot of each great tree are the ways up and down. The zone makes both floors see
 * and shoot each other, in Faelwyn only.
 */
const S = require("./Shared.Faelwyn");

/** Everybody climbs to the tile south of the ladder: it is kept clear on both floors. */
function climb(event, z) {
  if (!S.ours(event, z ? "ladder" : "hatch")) return false;
  const { player } = event, l = S.local(player.getLocation()); if (!l) return false;
  const far = (n) => Math.hypot(n.x - l[0], n.y - 2 - l[1]), node = S.PLACE.nodes.reduce((a, b) => (far(b) < far(a) ? b : a));
  player.getMovementQueue().reset(); player.performAnimation(new (S.core().Animation)(828)); player.moveTo(S.at(node.x, node.y - 3, z)); return true;
}
/** Which tree's platform a tile on the upper floor belongs to, else null (a bridge, or the ground). */
function nodeAt(location) {
  const l = S.local(location); if (!l || location.getZ() !== 1) return null;
  return S.PLACE.nodes.find((n) => Math.hypot(l[0] - n.x, l[1] - n.y) <= n.r + .5) ?? null;
}
/** Whether a ground tile lies under a floor, out of sight of archers up there. */
const covered = new Set(S.PLACE.up?.map(([x, y]) => `${x},${y}`) ?? []), isCovered = (location) => { const l = S.local(location); return Boolean(l) && location.getZ() === 0 && covered.has(`${l}`); };
function register(api) {
  const { CrossFloor } = api.core, box = (x0, y0, x1, y1) => ({ minX: S.BASE.x + x0, minY: S.BASE.y + y0, maxX: S.BASE.x + x1, maxY: S.BASE.y + y1 }), [x0, y0, x1, y1] = S.CROWN;
  for (const zone of [box(0, 0, 191, y0 - 1), box(0, y1 + 1, 191, 191), box(0, y0, x0 - 1, y1), box(x1 + 1, y0, 191, y1)]) CrossFloor.registerZone(zone);
  api.onObjectInteraction("Rope ladder", { "Climb-up": (event) => climb(event, 1), "Climb-down": (event) => climb(event, 0) });
}
module.exports = { register, climb, nodeAt, isCovered };
