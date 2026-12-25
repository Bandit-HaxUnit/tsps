"use strict";

/**
 * The guests. Couples waltz round the square on two rings, others stand about with a glass. When the music stops each stands
 * where it stood and turns to the nearest player, and keeps turning as they walk; when it is silent for good they are gone.
 */
const S = require("./Shared.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");
const { NPC } = S;

/** Couples: [kind, ring, how far along it they begin]. A ring is a list of tiles, one step apart. */
const SQUARE = [96, 101];
function ring(r) {
  const out = []; for (let a = 0; a < 360; a += 2) { const x = Math.round(SQUARE[0] + r * Math.sin(a * Math.PI / 180)), y = Math.round(SQUARE[1] + r * Math.cos(a * Math.PI / 180)), l = out.at(-1); if (!l || l[0] !== x || l[1] !== y) out.push([x, y]); }
  if (out[0][0] === out.at(-1)[0] && out[0][1] === out.at(-1)[1]) out.pop();
  return out;
}
const RINGS = [ring(6), ring(9)];
const COUPLES = [["couple0", 0, 0], ["couple1", 0, .33], ["couple2", 0, .66], ["couple3", 1, .1], ["couple1", 1, .28], ["couple0", 1, .46], ["couple2", 1, .64], ["couple3", 1, .82]];
/** The ones who only stand about: [who, wander, x, y]. */
const STANDING = [["guest_red", 2, 86, 94], ["guest_teal", 2, 107, 94], ["guest_bauta", 1, 109, 107], ["guest_cat", 1, 84, 103], ["guest_teal", 2, 98, 115], ["guest_bauta", 2, 90, 88]];
const guests = [];   // { key, npc, tile, wander, ring, step }

const moveTo = (npc, [x, y]) => { const l = npc.getLocation(), dx = Math.sign(S.BASE.x + x - l.getX()), dy = Math.sign(S.BASE.y + y - l.getY()); if (dx || dy) npc.getMovementQueue().walkStep(dx, dy); };
function appear(guest) { guest.npc = S.api().spawnNpc({ id: NPC[`m_${guest.key}`], ...S.world(...guest.tile), wanderRadius: guest.wander }); if (guest.ring !== undefined) guest.npc.setScriptedMovement(true); }
function add(key, tile, wander = 0, more = {}) { const guest = { key, tile, wander, npc: null, ...more }; guests.push(guest); appear(guest); return guest; }
function spawn() {
  for (const [key, r, share] of COUPLES) { const step = Math.floor(share * RINGS[r].length); add(key, RINGS[r][step], 0, { ring: r, step }); }
  for (const [key, wander, ...tile] of STANDING) add(key, tile, wander);
  Freeze.onChange(onChange);
}
function onChange(phase) {
  for (const guest of guests) {
    if (phase === "silence" && !guest.stays) { if (guest.npc) S.api().removeNpc(guest.npc); guest.npc = null; continue; }
    if (!guest.npc) appear(guest);
    const still = phase === "still";
    if (still || guest.still) { guest.npc.getMovementQueue().reset(); guest.npc.setScriptedMovement(still || guest.ring !== undefined); guest.npc.setNpcTransformationId(still ? NPC[`m_${guest.key}_still`] ?? -1 : -1); }
    guest.still = still;
  }
}
/** Turns somebody who stands still to whoever is nearest, if anybody is near enough to be looked at. */
function stare(npc, range = 24) {
  const l = npc.getLocation(); let best = null, far = range + 1;
  for (const p of S.everybody()) { const d = Math.max(Math.abs(p.getLocation().getX() - l.getX()), Math.abs(p.getLocation().getY() - l.getY())); if (d < far && d > 0) { far = d; best = p; } }
  if (best) npc.setPositionToFace(best.getLocation());
}
let clock = 0;
function tick() {
  clock++;
  if (Freeze.isStill()) { for (const guest of guests) if (guest.npc) stare(guest.npc); return; }
  if (clock % 2 || Freeze.isSilent()) return;
  for (const guest of guests) if (guest.npc && guest.ring !== undefined) { const path = RINGS[guest.ring]; moveTo(guest.npc, path[guest.step]); const l = guest.npc.getLocation(); if (Math.max(Math.abs(l.getX() - S.BASE.x - path[guest.step][0]), Math.abs(l.getY() - S.BASE.y - path[guest.step][1])) <= 1) guest.step = (guest.step + 1) % path.length; }
}
module.exports = { guests, RINGS, add, spawn, stare, tick };
