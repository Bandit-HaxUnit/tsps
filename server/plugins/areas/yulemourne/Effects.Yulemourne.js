"use strict";

/** What the fights share: things that happen later, what is seen and heard, and ground that is marked before it is hit. */
const S = require("./Shared.Yulemourne");
const Moves = require("../people/Moves.People");

const found = new Map();
/** An animation ("seq") or graphic ("fx") of ours by name. */
function named(kind, name) {
  const key = `${kind}:${name}`, { CacheDefinitions } = S.core();
  if (!found.has(key)) {
    const id = kind === "seq" ? CacheDefinitions.getSeqId(name) : CacheDefinitions.getCustomSpotanimId(name);
    if (id === null || id === undefined) throw new Error(`[Yulemourne] no ${kind} named ${name}: run forge/yulemourne/install.cjs and forge/library/install.cjs`);
    found.set(key, id);
  }
  return found.get(key);
}
const roll = ([min, max]) => S.random(min, max);
const alive = (player) => player && player.isRegistered?.() !== false && player.getHitpoints() > 0 && !S.watching(player);
/** Everybody within `range` tiles of a place, who is there to play. */
function around(location, range) {
  return [...S.core().World.getPlayers()].filter((p) => p && alive(p) && !p.getPrivateArea?.() && p.getLocation().getZ() === location.getZ() && apart(p.getLocation(), location) <= range);
}
const apart = (a, b) => Math.max(Math.abs(a.getX() - b.getX()), Math.abs(a.getY() - b.getY()));
const beside = (location, dx, dy) => new (S.core().Location)(location.getX() + dx, location.getY() + dy, location.getZ());

function graphic(players, name, location, { delay = 0, height = 0 } = {}) {
  const { Graphic } = S.core();
  for (const p of players) p.getPacketSender().sendGraphic(Object.assign(new Graphic(named("fx", `yulemourne_${name}`)), { delay, height }), location);
}
const pose = (npc, build, move) => Moves.play(S.core(), npc, move, () => named("seq", `library_${build}_${move}`));
function shake(players, amount) {
  for (const p of players) for (const slot of [0, 1, 2]) p.getPacketSender().sendCameraShake(slot, 0, amount, 40);
  if (amount) later(2, () => shake(players.filter((p) => p.isRegistered?.()), 0));
}
const sound = (players, id, volume = 1) => { for (const p of players) p.getPacketSender().sendSound(id, volume, 0); };
function hurt(player, amount) {
  const { HitDamage, HitMask } = S.core();
  if (amount > 0 && alive(player)) player.addTickHit(player.decrementHealth(new HitDamage(Math.trunc(amount), HitMask.RED)));
}
/** A shot from an NPC at a player; `lands` runs two ticks later. */
function shoot(npc, player, name, lands) {
  const { Projectile } = S.core();
  new Projectile(Projectile.centreOf(npc), Projectile.centreOf(player), player, named("fx", `yulemourne_${name}`), 0, 55, 80, 30, null).withAngle(8).sendProjectile();
  later(2, () => { if (alive(player)) lands(player); });
}
const praying = (player, name) => { const { PrayerHandler } = S.core(); return PrayerHandler.isActivated(player, PrayerHandler[name]); };

let clock = 0, queue = [];
function later(ticks, run) { queue.push({ at: clock + ticks, run }); }
function tick() {
  clock++;
  const due = queue.filter((e) => e.at <= clock); queue = queue.filter((e) => e.at > clock);
  for (const e of due) try { e.run(); } catch (error) { console.error("[Yulemourne] something in a fight broke off", error); }
}
/** Marks tiles for `players()`, and hits whoever is still on one three ticks later. `still` may call it off. */
function strike(players, tiles, damage, effect, { still = () => true, then = null, warn = 3 } = {}) {
  const key = (l) => `${l.getX()},${l.getY()}`, hit = new Set(tiles.map(key));
  for (const t of tiles) graphic(players(), "mark", t);
  later(warn, () => {
    if (!still()) return;
    const here = players();
    if (effect) for (const t of tiles) graphic(here, effect, t);
    for (const player of here) if (hit.has(key(player.getLocation()))) { hurt(player, roll(damage)); then?.(player); }
  });
}
const square = (location, r) => { const out = []; for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.push(beside(location, dx, dy)); return out; };

module.exports = { named, roll, alive, around, apart, beside, graphic, pose, shake, sound, hurt, shoot, praying, later, tick, strike, square };
