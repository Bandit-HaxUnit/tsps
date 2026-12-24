"use strict";

/** The end: it swallows everybody, and what is left of the fight is inside it, on less and less floor. */
const S = require("./Shared.SunderedGod");
const { HEART_TILES, apart, polar } = require("./Arena.SunderedGod");
const Attacks = require("./Attacks.SunderedGod");

const GAP = 34, PULSE = [28, 36];
/** Shares of the whole fight's health at which the floor gives way. */
const CLOSING = [{ at: 0.08, ring: 1 }, { at: 0.04, ring: 0 }];

function swallow(fight) {
  fight.interrupt(); fight.immune = true; fight.arena.closeRifts(); fight.say("COME AND SEE WHAT I KEPT."); fight.pose("swallow"); S.sound(fight.players, S.SOUND.ROAR);
  fight.in(2, () => S.shake(fight.players, 6)); fight.in(5, () => fight.players.forEach((p) => S.flash(p, 0x14000a, 40, true)));
  fight.in(7, () => {
    fight.inHeart = true; fight.closing = 0; fight.beats = 0; S.shake(fight.players, 0);
    for (const world of Object.keys(fight.gods)) fight.remove(fight.gods[world]); fight.gods = {};
    fight.heart = fight.spawn(S.NPC.heart, fight.arena.tile("heart", { dx: -1, dy: -1 }), fight.maximum); fight.setBodies(); fight.settled = Math.max(1, fight.health);
    fight.players.forEach((player, i) => { player.getCombat().reset(); player.getMovementQueue().reset(); player.moveTo(S.loc(fight.arena.tile("heart", polar(180 + 40 * i, 4)))); S.flash(player, 0x14000a, 50, false, true); player.getPacketSender().sendSong(S.MUSIC.HEART); });
  });
  fight.in(9, () => { fight.immune = false; for (const p of fight.players) p.sendMessage("<col=c81e5a>You are inside it. The heart has nowhere left to go.</col>"); });
  return 11;
}

/** One beat of the heart. */
function turn(fight) {
  if (fight.health <= 0) { finish(fight); return Infinity; }
  const share = fight.health / fight.maximum, next = CLOSING[fight.closing], beat = fight.beats++;
  if (next && share <= next.at) {
    fight.closing++; const rim = next.ring ? 6.7 : 5.0; fight.say("SMALLER."); fight.warn("heart", HEART_TILES.filter((t) => t.r > rim && t.r < fight.arena.heartRim), 5, "danger_long");
    fight.in(5, () => { fight.arena.dropHeartRing(next.ring); S.shake(fight.players, 8); for (const { player, r } of fight.playersIn("heart")) if (r > rim) { S.hurt(player, Attacks.roll(Attacks.DAMAGE.FALL)); player.moveTo(S.loc(fight.arena.tile("heart", { dx: 0, dy: -3 }))); } });
    fight.in(7, () => S.shake(fight.players, 0)); return 6;
  }
  if (beat % 3 === 2) { pulse(fight); return fight.closing > 1 ? 7 : 9; }
  fight.heart.performAnimation(S.animation("heart_attack")); const style = fight.nextStyle();
  for (const { player } of fight.playersIn("heart")) {
    S.shoot(fight.area, fight.heart, player, style === "magic" ? "orb" : "lance", { delay: 15, end: 88, startHeight: 70, endHeight: 28, angle: style === "magic" ? 24 : 6 });
    fight.in(3, () => { if (!fight.players.includes(player)) return; const at = player.getLocation(); S.graphic(fight.players, style === "magic" ? "orb_hit" : "lance_hit", { x: at.getX(), y: at.getY() }, { height: 60 }); if (!S.isProtected(player, style)) S.hurt(player, Attacks.roll(Attacks.DAMAGE.AUTO)); });
  }
  if (fight.closing && beat % 3 === 1) fight.in(1, () => fight.dropStars(1, "heart", HEART_TILES));
  return 4;
}
/** A ring of blows runs out from the heart, a tile a tick, with two gaps in it. */
function pulse(fight) {
  const gap = S.random(0, 7) * 45; fight.heart.performAnimation(S.animation("heart_attack")); S.sound(fight.players, S.SOUND.SLAM);
  const open = (t) => Math.min(apart(t.compass, gap), apart(t.compass, gap + 180)) <= GAP;
  fight.warn("heart", HEART_TILES.filter((t) => !open(t) && t.r < fight.arena.heartRim), 3);
  for (let r = 2; r <= 8; r++) {
    const ring = HEART_TILES.filter((t) => Math.round(t.r) === r && t.r < fight.arena.heartRim && !open(t)), at = 2 + Math.floor((r - 2) / 2);
    fight.in(at, () => { for (const t of ring) S.graphic(fight.players, "pulse", fight.arena.tile("heart", t)); }); fight.in(at + 1, () => fight.strike("heart", ring, Attacks.roll(PULSE)));
  }
}

function finish(fight) {
  fight.over = true; fight.immune = true; fight.interrupt(); fight.say("...oh."); fight.heart.performAnimation(S.animation("heart_death")); S.sound(fight.players, S.SOUND.SHATTER); S.shake(fight.players, 6);
  const { arena } = fight, ticks = fight.clock - fight.startClock, time = `${Math.floor(ticks * 0.6 / 60)}:${String(Math.floor(ticks * 0.6 % 60)).padStart(2, "0")}`;
  for (const world of ["reliquary", "unmade"]) arena.shapeTo(world, [0, 1, 2, 3, 4, 5, 6, 7]);
  fight.in(4, () => fight.players.forEach((p) => S.flash(p, 0xe8dcff, 40, true)), true);
  fight.in(6, () => {
    fight.inHeart = false; fight.remove(fight.heart); fight.heart = null; for (const p of fight.players) S.api().emitCustomEvent("boss-hud:hide", { player: p }); fight.barShown = false;
    fight.gods = { reliquary: fight.spawn(fight.look("reliquary"), arena.tile("reliquary", { dx: -2, dy: -2 }), fight.maximum) };
    fight.players.forEach((player, i) => { player.getCombat().reset(); player.moveTo(S.loc(arena.tile("reliquary", { dx: S.random(-2, 2), dy: -10 + (i % 2) }))); S.restore(player); S.flash(player, 0xe8dcff, 60, false, true); player.getPacketSender().sendSong(S.MUSIC.FIGHT); });
    fight.pose("death"); fight.wear("rays");
  }, true);
  for (const t of [8, 11, 14]) fight.in(t, () => { fight.atPit("wave", ["reliquary"]); if (t === 14) fight.atPit("column", ["reliquary"]); S.sound(fight.players, S.SOUND.BLAST); S.shake(fight.players, t); }, true);
  fight.in(16, () => {
    fight.remove(fight.gods.reliquary); fight.gods = {}; S.shake(fight.players, 0); arena.place(S.LOC.rift_leave, arena.tile("reliquary", { dx: 0, dy: -5 }));
    for (const player of fight.players) player.sendMessage(fight.practice ? "<col=1e8c5a>The Sundered God is no more.</col> (Practice: no time kept.)" : `<col=1e8c5a>The Sundered God is no more.</col> Fight duration: <col=ef1020>${time}</col>.`);
  }, true);
}

module.exports = { swallow, turn };
