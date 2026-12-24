"use strict";

/**
 * It bursts, and its pieces crawl back to the core. A piece that is killed never comes back, nor does its attack; every
 * piece that arrives goes into the blast it lets go once it is whole. Kill them all and it stands there helpless.
 */
const S = require("./Shared.SunderedGod");
const { compassOf, polar } = require("./Arena.SunderedGod");
const Attacks = require("./Attacks.SunderedGod");

const HITPOINTS = 40, PER_EXTRA_PLAYER = 0.7, STEP_TICKS = 4, APART = 12, LIMIT = 75, HELPLESS = 14;
const BLAST = [26, 32];                                      // for each piece that arrived
const PIECES = [
  { bit: Attacks.PIECE.LEFT, id: "shard_hand", death: "shard_death", name: "left hand", gone: "It will never strike the floor again." },
  { bit: Attacks.PIECE.RIGHT, id: "shard_hand", death: "shard_death", name: "right hand", gone: "There will be no more blade." },
  { bit: Attacks.PIECE.CROWN, id: "shard_crown", death: "wheel_death", name: "crown", gone: "The stars stop listening to it." },
];
/** What comes when it has too little left of itself. */
const NAMELESS = { bit: 0, id: "shard_crown", death: "wheel_death", name: "nameless piece", gone: "Nobody will know what it was." };

function begin(fight, mode) {
  const { arena } = fight;
  if (fight.playersIn("unmade").length) { fight.milestone--; return Attacks.flip(fight, "reliquary"); }   // first, everyone on one side
  fight.interrupt(); fight.immune = true; arena.closeRifts(); arena.shapeTo("reliquary", [0, 1, 2, 3, 4, 5, 6, 7]);
  fight.say("I was never whole. WATCH ME TRY."); fight.pose("burst"); fight.poseIdle("pieces"); S.sound(fight.players, S.SOUND.SHATTER); fight.in(1, () => S.shake(fight.players, 10)); fight.in(4, () => S.shake(fight.players, 0));
  const come = PIECES.filter((p) => !(fight.lost & p.bit)); while (come.length < 2) come.push(NAMELESS);
  const state = { mode, left: come.length, arrived: 0, since: fight.clock }; fight.rebuild = state;
  const near = S.pick(fight.playersIn("reliquary")), bearing = near ? Math.round(compassOf(near.dx, near.dy) / 45) * 45 : 0;   // the first starts on somebody's side
  fight.in(2, () => fight.setLook(7));
  S.shuffle(come).forEach((piece, i) => fight.in(3 + i * APART, () => release(fight, state, piece, bearing + i * (360 / come.length))));
  for (let t = 8; t < LIMIT; t += 6) fight.in(t, () => fight.rebuild === state && fight.dropStars(2, "reliquary"));
  fight.in(LIMIT, () => finish(fight, state));
  return Infinity;
}

function release(fight, state, piece, bearing) {
  const at = polar(bearing, 11), scale = 1 + PER_EXTRA_PLAYER * (fight.players.length - 1);
  const npc = fight.spawn(S.NPC[piece.id], fight.arena.tile("reliquary", at), Math.round(HITPOINTS * scale), 90);
  fight.shards.set(npc, { piece, state }); S.graphic(fight.players, "shatter", fight.arena.tile("reliquary", at));
  for (const player of fight.players) player.sendMessage(`<col=c81e5a>Its ${piece.name} is crawling back. Break it.</col>`);
  const step = () => {
    if (!fight.shards.has(npc) || npc.__sunderedDead) return;
    const here = fight.arena.whereIs(npc); if (!here) return;
    // It is two tiles wide and the pit five: from the middle of the piece, it touches the pit 3.5 tiles out.
    const x = here.dx + 0.5, y = here.dy + 0.5, far = Math.max(Math.abs(x), Math.abs(y));
    if (far <= 3.5) { arrive(fight, npc); return; }
    S.shoot(fight.area, npc, fight.gods.reliquary, "mote", { delay: 0, end: 45, startHeight: 30, endHeight: 95, angle: 24 });   // the core calls it
    npc.getMovementQueue().walkStep(Math.abs(x) > 3.5 || Math.abs(x) > far / 2 ? -Math.sign(x) : 0, Math.abs(y) > 3.5 || Math.abs(y) > far / 2 ? -Math.sign(y) : 0); fight.in(STEP_TICKS, step);
  };
  npc.setFaceAngle(Math.round(((bearing + 180) % 360 - 180) / 360 * 2048), true); fight.in(3, step);
}
function arrive(fight, npc) {
  const { piece, state } = fight.shards.get(npc); fight.shards.delete(npc);
  S.shoot(fight.area, npc, fight.gods.reliquary, "orb", { delay: 0, end: 30, startHeight: 20, endHeight: 90, angle: 30 }); fight.remove(npc);
  state.arrived++; fight.atPit("column", ["reliquary"]); S.shake(fight.players, 3 * state.arrived); fight.in(2, () => S.shake(fight.players, 0));
  for (const player of fight.players) player.sendMessage(`Its ${piece.name} is whole again. The core burns brighter.`);
  done(fight, state);
}
/** A piece has been killed: it stays broken for good. */
function broken(fight, npc) {
  const entry = fight.shards.get(npc); if (!entry || npc.__sunderedDead) return;
  npc.__sunderedDead = true; npc.performAnimation(S.animation(entry.piece.death)); fight.lost |= entry.piece.bit;
  for (const player of fight.players) player.sendMessage(`<col=1e8c5a>You break its ${entry.piece.name}. ${entry.piece.gone}</col>`);
  fight.in(2, () => { fight.shards.delete(npc); fight.remove(npc); }, true); done(fight, entry.state);
}
function done(fight, state) { if (--state.left <= 0) fight.in(2, () => finish(fight, state)); }

function finish(fight, state) {
  if (fight.rebuild !== state) return;
  fight.rebuild = null; fight.interrupt(); for (const npc of [...fight.shards.keys()]) { if (!npc.__sunderedDead) { state.arrived++; } fight.shards.delete(npc); fight.remove(npc); }
  fight.setLook(); fight.pose("rebuild"); fight.poseIdle(null);
  fight.in(2, () => {
    if (state.arrived) {
      fight.atPit("wave", ["reliquary"]); fight.atPit("impact", ["reliquary"]); S.sound(fight.players, S.SOUND.BLAST); S.shake(fight.players, 14);
      for (const { player } of fight.playersIn("reliquary")) S.hurt(player, state.arrived * Attacks.roll(BLAST));
    } else {
      for (const god of Object.values(fight.gods)) god.setDefenceLevel(0);
      fight.say("Where... where is the rest of me?"); fight.in(HELPLESS, () => { for (const god of Object.values(fight.gods)) god.setDefenceLevel(170); }, true);
    }
    fight.immune = false; fight.mode = state.mode; fight.arena.openRifts(); fight.lastEnd = fight.clock - 25; fight.lastCrumble = fight.clock;
    if (state.mode === "crumble") fight.ground = Math.min(fight.ground, 6);
  });
  fight.in(4, () => S.shake(fight.players, 0));
  fight.next = fight.clock + (state.arrived ? 6 : HELPLESS + 2);
}

module.exports = { begin, broken };
