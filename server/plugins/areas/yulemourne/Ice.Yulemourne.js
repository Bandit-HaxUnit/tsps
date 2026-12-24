"use strict";

/**
 * The frozen lake. Whoever stops walking on it slides on in the same direction, up to a few tiles. Ice that is stood on, or
 * walked over once too often, cracks, cracks again and breaks; whoever is on it then goes through, is held on to for a moment,
 * and comes up on the shore. It hurts, but it never kills. Something long swims underneath.
 */
const S = require("./Shared.Yulemourne");
const E = require("./Effects.Yulemourne");

const SLIDE = 4, STILL = 5, THIN = 0.05, HEALS = 90, FALL = [8, 15], SHADOW = { EVERY: 14, CHANCE: 0.4 };
const THICK = [[130, 72, 4], [133, 90, 4]];                   // round the fishing holes nothing breaks
const GROAN = 1386, BREAK = 1384, STAGES = [null, "crack1", "crack2", "icehole"];

/** tile -> { level, piece, location, heals } */
const worn = new Map(), last = new Map();
let clock = 0;
const key = (l) => `${l.getX()},${l.getY()}`;
const icy = (l) => l.getZ() === 0 && S.groundAt(l) === "ice";
const thick = (l) => { const [x, y] = S.local(l) ?? [0, 0]; return THICK.some(([a, b, r]) => Math.hypot(x - a, y - b) <= r); };
const free = (from, to) => S.core().RegionManager.canMove(from.getX(), from.getY(), to.getX(), to.getY(), 0, 1, 1, null);

function show(spot) {
  const { GameObject, ObjectManager } = S.core(), name = STAGES[spot.level];
  const next = name ? new GameObject(S.LOC[name], spot.location, 10, 0, null) : null;
  if (next) { if (spot.piece) ObjectManager.replaceInPlace(spot.piece, next); else ObjectManager.register(next, true); } else if (spot.piece) ObjectManager.deregister(spot.piece, true);
  spot.piece = next;
}
/** One step nearer to breaking; tells whether it broke now. */
function wear(location) {
  if (!icy(location) || thick(location) || S.core().RegionManager.blocked(location, null)) return false;
  let spot = worn.get(key(location));
  if (!spot) worn.set(key(location), spot = { level: 0, piece: null, location, heals: 0 });
  if (spot.level >= 3) return true;
  spot.level++; spot.heals = clock + HEALS; show(spot);
  E.sound(E.around(location, 8), spot.level === 3 ? BREAK : GROAN);
  return spot.level === 3;
}
/** The nearest dry tile to come up on. */
function shore(from) {
  for (let r = 1; r < 40; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const t = E.beside(from, dx, dy); if (S.groundAt(t) === "snow" && !S.core().RegionManager.blocked(t, null) && land(t)) return t;
  }
  return S.at(116, 80);
}
/** The islet and the rocks in the ice are no shore: from there one would only have to cross it again. */
const land = (t) => { const [x, y] = S.local(t); return Math.hypot(x - 141, y - 79) > 8; };
function fall(player) {
  const at = player.getLocation(), out = shore(at);
  E.graphic(E.around(at, 14), "splash", at); E.sound([player], BREAK);
  player.getCombat().reset(); player.getMovementQueue().reset(); player.setForceMovement(null); player.moveTo(out);
  E.hurt(player, Math.min(player.getHitpoints() - 1, E.roll(FALL))); player.setRunEnergy(Math.max(0, player.getRunEnergy() - 20));
  player.sendMessage(S.pick(["The ice goes. Under it is black water, and a hand, and then you are on the shore, coughing.", "You go through. Something takes hold of your ankle, thinks about it, and lets go.", "Down there, for a moment, you see all the lights of the village from below."]));
  last.delete(player);
}
/** Direction numbers of a forced movement: south, west, north, east. */
const facing = (dx, dy) => (dy < 0 ? 0 : dy > 0 ? 2 : dx < 0 ? 1 : 3);
function slide(player, dx, dy) {
  const from = player.getLocation().clone?.() ?? player.getLocation(); let to = from, n = 0;
  while (n < SLIDE) { const next = E.beside(to, dx, dy); if (!icy(next) || !free(to, next)) break; to = next; n++; }
  if (!n) return false;
  const { ForceMovement, Location, Task, TaskManager } = S.core(), ticks = Math.ceil(n / 2);
  player.moveTo(to);
  const glide = new ForceMovement(from, new Location(to.getX() - from.getX(), to.getY() - from.getY()), 0, 30 * ticks, facing(dx, dy), -1);
  player.setForceMovement(glide);
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { this.stop(); if (player.getForceMovement() === glide) player.setForceMovement(null); } })());
  return true;
}
/** Somebody who is on their way to something, or fighting it, keeps their feet under them. */
const busy = (player) => player.getInteractingMobile?.() || player.getCombat().getTarget() || player.getForceMovement?.() || player.getDialogueManager?.().isActive?.();
function tick() {
  clock++;
  for (const spot of worn.values()) if (clock >= spot.heals) { spot.level = spot.level === 3 ? 1 : 0; spot.heals = clock + 20; show(spot); if (!spot.level) worn.delete(key(spot.location)); }
  const here = new Set(S.outdoors().filter((p) => E.alive(p)));
  for (const player of last.keys()) if (!here.has(player)) last.delete(player);
  for (const player of here) {
    const l = player.getLocation(), was = last.get(player);
    if (!icy(l)) { last.delete(player); continue; }
    const now = { x: l.getX(), y: l.getY(), still: 0, slid: false }; last.set(player, now);
    if (!was) { player.sendMessage("The ice is slippery, and it is listening."); continue; }
    const dx = now.x - was.x, dy = now.y - was.y;
    if (worn.get(key(l))?.level === 3) { fall(player); continue; }
    if (!dx && !dy) { now.still = was.still + 1; if (now.still % STILL === 0 && wear(l)) fall(player); else if (now.still === STILL && !thick(l)) player.sendMessage("The ice groans under you. Keep moving."); }
    else if (Math.max(Math.abs(dx), Math.abs(dy)) <= 2) {
      if (Math.random() < THIN) wear(l);
      if (!was.slid && player.getMovementQueue().size() === 0 && !busy(player)) { now.slid = slide(player, Math.sign(dx), Math.sign(dy)); const t = player.getLocation(); now.x = t.getX(); now.y = t.getY(); }
    }
    if (clock % SHADOW.EVERY === 0 && Math.random() < SHADOW.CHANCE) E.graphic(E.around(l, 16), "shadow", l);
  }
}
module.exports = { SLIDE, STILL, HEALS, worn, icy, wear, shore, slide, tick };
