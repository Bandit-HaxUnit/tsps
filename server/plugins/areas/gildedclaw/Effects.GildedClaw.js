"use strict";

/** What is seen and heard: our own animations and graphics by name, and things that happen a little later. */
const S = require("./Shared.GildedClaw");
const Moves = require("../people/Moves.People");

const found = new Map();
/** An animation ("seq") or graphic ("fx") of ours by name. */
function named(kind, name) {
  const key = `${kind}:${name}`, { CacheDefinitions } = S.core();
  if (!found.has(key)) {
    const id = kind === "seq" ? CacheDefinitions.getSeqId(name) : CacheDefinitions.getCustomSpotanimId(name);
    if (id === null || id === undefined) throw new Error(`[Gilded Claw] no ${kind} named ${name}: run forge/gildedclaw/install.cjs and forge/library/install.cjs`);
    found.set(key, id);
  }
  return found.get(key);
}
function graphic(players, name, location, { delay = 0, height = 0 } = {}) {
  const { Graphic } = S.core(); for (const p of players) p.getPacketSender().sendGraphic(Object.assign(new Graphic(named("fx", `gildedclaw_${name}`)), { delay, height }), location);
}
/** A graphic that goes with whoever wears it, and turns with them. */
const wear = (mobile, name) => mobile.performGraphic(new (S.core().Graphic)(named("fx", `gildedclaw_${name}`)));
const pose = (npc, move) => Moves.play(S.core(), npc, move, () => named("seq", `library_vermeil_${move}`));
const act = (mobile, seq) => mobile.performAnimation(new (S.core().Animation)(seq));
const sound = (players, id, volume = 1) => { for (const p of players) p.getPacketSender().sendSound(id, volume, 0); };
function shake(players, amount) { for (const p of players) for (const slot of [0, 1, 2]) p.getPacketSender().sendCameraShake(slot, 0, amount, 40); if (amount) later(2, () => shake(players.filter((p) => p.isRegistered?.()), 0)); }

let clock = 0, queue = [];
function later(ticks, run) { queue.push({ at: clock + ticks, run }); }
function tick() {
  clock++; const due = queue.filter((e) => e.at <= clock); queue = queue.filter((e) => e.at > clock);
  for (const e of due) try { e.run(); } catch (error) { console.error("[Gilded Claw] something broke off", error); }
}
/** Into the fountain with them: a splash, a moment under water, and out over the edge. Nothing is lost but dignity. */
const BASIN = [96, 74], DRY = [96, 71];
function dunk(player, then = null) {
  player.moveTo(S.at(...BASIN)); player.getMovementQueue().setBlockMovement(true);
  later(1, () => { graphic(S.everybody().filter((p) => S.apart(S.local(p.getLocation()), BASIN) < 24), "splash", S.at(...BASIN)); act(player, 837); player.forceChat("Glub."); sound([player], 2496); });
  later(4, () => { if (player.isRegistered?.() === false) return; player.getMovementQueue().setBlockMovement(false); player.moveTo(S.at(...DRY)); act(player, 2750); then?.(); });
}
module.exports = { named, graphic, wear, pose, act, sound, shake, later, tick, dunk, BASIN, DRY };
