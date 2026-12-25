"use strict";

/**
 * The war. Forty-eight elves, never more, fight each other at fourteen places on the ground and in the trees; whoever falls lies there
 * until they are carried home, and somebody else comes in their place.
 *   the citadel  every death, and everything a player does, moves a balance; whoever doesn't hold the citadel pushes a little harder,
 *                so that it changes hands every ten or twenty minutes. The holder's banner flies over it
 *   outsiders    are told to keep out of it. Whoever strikes an elf is the first target of that side for a minute, though never of
 *                more than three at once
 *   the truce    everybody stops; whoever is near one of the dead kneels to them, and carries them away
 * Only elves whom somebody can see think at all, a quarter of them in every tick.
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Story = require("./Story.Faelwyn");
const Truce = require("./Truce.Faelwyn");
const { NPC, LOC } = S;

const KIND = { blade: "silver", bow: "silver", dancer: "silver", mage: "dusk", night: "dusk", weaver: "dusk" }, FAR = new Set(["bow", "mage", "night", "weaver"]);
/** [place, plane, silver: [kind, x, y]..., dusk: ...] */
const SITES = [
  ["the west road", 0, [["blade", 70, 90], ["blade", 71, 101]], [["mage", 78, 92], ["night", 79, 100]]], ["the east road", 0, [["blade", 113, 92], ["bow", 112, 100]], [["mage", 121, 91], ["night", 122, 101]]],
  ["under the lindens", 0, [["blade", 66, 79], ["bow", 64, 74]], [["night", 73, 83], ["mage", 74, 72]]], ["above the mere", 0, [["blade", 112, 82], ["blade", 111, 74]], [["mage", 121, 84], ["night", 120, 74]]],
  ["the south wood", 0, [["blade", 78, 45], ["bow", 75, 47]], [["night", 86, 47], ["mage", 85, 44]]], ["the north road", 0, [["blade", 82, 119], ["dancer", 80, 116]], [["weaver", 111, 118], ["mage", 109, 120]]],
  ["the foot of the hill", 0, [["blade", 90, 116], ["bow", 88, 118]], [["mage", 101, 118], ["night", 103, 115]]], ["the citadel stairs", 0, [["blade", 90, 90], ["dancer", 88, 92], ["bow", 87, 90]], [["weaver", 104, 92], ["mage", 102, 90], ["night", 105, 94]]],
  ["the trees in the west", 1, [["bow", 71, 96]], [["night", 77, 96]]], ["the trees at the lindens", 1, [["bow", 71, 78]], [["night", 77, 78]]], ["the trees in the east", 1, [["bow", 115, 96]], [["night", 121, 96]]], ["the trees at the mere", 1, [["bow", 115, 78]], [["night", 121, 78]]],
  ["the lookout", 1, [["bow", 93, 56]], [["night", 99, 56]]], ["over the lanterns", 1, [["blade", 93, 122], ["bow", 94, 124]], [["night", 99, 122], ["mage", 98, 124]]],
];
const AGAIN = [50, 100], LEASH = 12, HUNT = 10, SEEN = 26, INVOLVED = 100, MOST = 3, HUNTERS = 4, FULL = 50, PUSH = 25, LIE = 700, BODIES = 18, WARNED = 80, KILL = 5, RAIN = { deaths: 12, within: 400, lasts: 150 };
const all = [], fallen = []; let clock = 0, holder = "silver", balance = 0, flag = null, rains = 0, deaths = [];
const lives = (npc) => Boolean(npc) && npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
const sideOf = (id) => { const key = Object.keys(KIND).find((k) => NPC[`fw_${k}`] === id); return key ? KIND[key] : null; };
const byNpc = (npc) => all.find((f) => f.npc === npc) ?? null;

// ---------------------------------------------------------------- the citadel
/** How far the holder is from losing it, in percent. balance: over nothing is Silverbough's. */
const share = () => Math.max(0, Math.min(100, Math.round(50 + (holder === "silver" ? balance : -balance) * 50 / FULL)));
const push = (side, amount) => { balance += side === "silver" ? amount : -amount; balance = Math.max(-FULL, Math.min(FULL, balance)); if (share() === 0) takes(S.other(holder)); };
function fly() {
  // one tile in from the crown's own floor: two of a kind can't lie on one tile
  const { ObjectManager, GameObject } = S.core(), at = S.at(S.PLACE.crown.x - 8, S.PLACE.crown.y - 8); if (flag) ObjectManager.deregister(flag, true);
  flag = new GameObject(LOC[`cit_flag_${holder}`], at, 10, 0, null); ObjectManager.register(flag, true);
}
function takes(side) {
  holder = side; balance = 0; fly(); const here = S.everybody(); E.sound(here, Truce.NOTE ?? 3813);
  for (const p of here) if (!S.watching(p)) p.sendMessage(`<col=${side === "silver" ? "1f6a3a" : "5a2a8a"}>There is shouting on the hill. The ${S.SIDES[side]} have taken the citadel, and their banner goes up over it. It won't be for long. It never is.</col>`);
}

// ---------------------------------------------------------------- the dead
/** A body takes the place of any piece of the map with its corner on the same tile, a stretch of bridge for one: it must lie beside it. */
const bare = (tile) => !S.core().MapObjects.getType(tile, 10, null);
function lay(side, location) {
  const at = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].map(([x, y]) => E.beside(location, x, y)).find((l) => bare(l) && [l, E.beside(l, 0, 1)].every((t) => !S.core().RegionManager.blocked(t, null) && !fallen.some((f) => E.apart(f.at, t) < 2))); if (!at) return null;
  if (fallen.length >= BODIES) lift(fallen[0]); const { ObjectManager, GameObject } = S.core(), object = new GameObject(LOC[`fallen_${side}`], at, 10, S.pick([0, 2]), null), body = { side, at, object, until: clock + LIE, by: null };
  ObjectManager.register(object, true); fallen.push(body); return body;
}
function lift(body) { const k = fallen.indexOf(body); if (k < 0) return false; fallen.splice(k, 1); S.core().ObjectManager.deregister(body.object, true); return true; }
const bodyAt = (location) => fallen.find((b) => b.at.getX() === location.getX() && b.at.getY() === location.getY() && b.at.getZ() === location.getZ()) ?? null;

// ---------------------------------------------------------------- coming and going
function free(tile) { for (let r = 0; r < 4; r++) for (const t of E.square(tile, r)) if (E.apart(t, tile) === r && !S.core().RegionManager.blocked(t, null)) return t; return tile; }
function put(f) {
  f.home ??= free(f.tile); f.npc = S.api().spawnNpc({ id: NPC[`fw_${f.kind}`], x: f.home.getX(), y: f.home.getY(), z: f.home.getZ(), wanderRadius: 3 }); f.due = null; f.foe = null; f.body = null; f.away = false;
  if (f.npc) { f.npc.__skipDefaultRespawn = true; f.npc.setFlag("combat:no-retreat"); f.npc.__turn = S.random(4, 9); }
}
function died(f) {
  f.npc = null; f.due = clock + S.random(...AGAIN); if (!f.last) return; lay(f.side, f.last); push(S.other(f.side), 1); deaths = [...deaths.filter((t) => t > clock - RAIN.within), clock];
  if (deaths.length >= RAIN.deaths && clock > rains + RAIN.lasts) { rains = clock + RAIN.lasts; deaths = []; for (const p of S.everybody()) if (!S.watching(p)) Story.tell(p, "It has begun to rain. It hardly ever rains here, and there is only ever one reason."); }
}
const raining = () => rains > clock;
function spawn() {
  for (const [place, z, silver, dusk] of SITES) for (const [side, list] of [["silver", silver], ["dusk", dusk]]) for (const [kind, x, y] of list) all.push({ side, kind, place, tile: S.at(x, y, z), npc: null, due: null });
  all.forEach((f, k) => { f.turn = k % 4; put(f); }); fly();
}

// ---------------------------------------------------------------- outsiders
const minds = new WeakMap(), mind = (player) => { if (!minds.has(player)) minds.set(player, { silver: -INVOLVED, dusk: -INVOLVED, warned: -WARNED, meant: -99 }); return minds.get(player); };
const involve = (player, side) => { mind(player)[side] = clock; };
/** Whether a side goes after somebody: they struck one of theirs a moment ago, or fought in the truce. */
const CALM = [[96, 38, 8], [67, 93, 4], [124, 93, 4]];                              // where outsiders arrive, and beside each captain: nobody is chased there
const calm = (location) => { const l = S.local(location); return Boolean(l) && location.getZ() === 0 && CALM.some(([x, y, r]) => Math.max(Math.abs(l[0] - x), Math.abs(l[1] - y)) <= r); };
const against = (player, side) => !S.watching(player) && (Respect.hunted(player) ? !Respect.inField(player.getLocation()) : !Truce.active() && !calm(player.getLocation()) && mind(player)[side] + INVOLVED > clock);
const after = (player) => all.filter((f) => lives(f.npc) && f.npc.getCombat().getTarget() === player).length;
/** The question asked before every blow at an elf. In the truce the first click is only a warning. */
function mayStrike(event) {
  const { attacker, target } = event; if (Truce.active() && attacker?.isNpc?.() && target?.isNpc?.() && sideOf(attacker.getId())) { event.allow = false; return; }
  if (!attacker?.isPlayer?.() || !target?.isNpc?.()) return; const side = sideOf(target.getId()); if (!side) return; const player = attacker.getAsPlayer?.() ?? attacker, m = mind(player);
  if (Truce.active() && !Respect.hunted(player)) {
    if (m.meant + 30 > clock && m.meant < clock - 2) { if (event.method) { Respect.breaks(player); involve(player, "silver"); involve(player, "dusk"); } return; }
    event.allow = false; if (event.method && m.meant + 3 < clock) { m.meant = clock; player.sendMessage("<col=a01010>The horn has sounded. Nobody lifts a hand to anybody now. (Attack again, and you break the truce: both armies will hunt you until you have made amends)</col>"); }
    return;
  }
  if (event.method) involve(player, side);
}
const STAND = { silver: ["Stand back, outsider. This isn't yours.", "Not your war. Walk on.", "Go round! Can't you see we're busy?"], dusk: ["You are standing in a very old argument.", "Outsider. Behind the tree, please. Now.", "This doesn't concern you. Be glad."] };
const FIRST = { silver: ["Outsider! Take the outsider first!", "That one! Leave the others!"], dusk: ["The outsider. First.", "Leave them. That one has chosen."] };
const CRIES = { silver: ["For Argenlas!", "Four hundred years I've owed you that!", "Mind the ferns!", "You fight like your mother! She was very good!"], dusk: ["Nocthalas remembers!", "Again? Very well.", "Not on the flowers!", "Your aunt sends her regards!"] };
function warn(player) {
  const m = mind(player); if (m.warned + WARNED > clock || against(player, "silver") || against(player, "dusk")) return;
  const near = all.filter((f) => lives(f.npc) && f.npc.getCombat().getTarget() && f.npc.getLocation().getZ() === player.getLocation().getZ() && E.apart(f.npc.getLocation(), player.getLocation()) <= 5)[0]; if (!near) return; m.warned = clock;
  near.npc.forceChat(S.pick(STAND[near.side])); player.sendMessage("They are fighting each other, and not you. As long as you don't strike anybody they will leave you alone.");
}

// ---------------------------------------------------------------- what an elf does
const reaches = (f, npc, target) => target.getLocation().getZ() === npc.getLocation().getZ() || FAR.has(f.kind);
const canHit = (npc, target) => { const { CombatFactory, CanAttackResponse } = S.core(); return CombatFactory.canAttack(npc, CombatFactory.getMethod(npc), target) === CanAttackResponse.CAN_ATTACK; };
const walk = (npc, to) => S.core().PathFinder.calculateWalkRoute(npc, to.getX(), to.getY(), true);
function think(f, players) {
  const { npc } = f, at = npc.getLocation(), combat = npc.getCombat(), target = combat.getTarget(), outsider = target?.isPlayer?.() ? target : null, from = E.apart(at, f.home);
  if (outsider && (!E.alive(outsider) || !against(outsider, f.side) || from > LEASH + 4)) { combat.reset(); walk(npc, f.home); return; }
  if (Truce.active() && !outsider) { if (target) combat.reset(); const enemy = hunting(f, players); if (enemy) combat.attack(enemy); else mourn(f); return; }
  f.body = null; if (outsider) return; const enemy = hunting(f, players); if (enemy) { combat.reset(); combat.attack(enemy); if (Math.random() < .5) npc.forceChat(S.pick(FIRST[f.side])); return; }
  if (from > LEASH) { combat.reset(); walk(npc, f.home); return; } if (target && lives(target)) { if (Math.random() < .015) npc.forceChat(S.pick(CRIES[f.side])); return; }
  let best = null, least = HUNT + 1; for (const o of all) { if (o.side === f.side || !lives(o.npc)) continue; const d = E.apart(o.npc.getLocation(), at); if (d < least && reaches(f, npc, o.npc) && E.apart(o.npc.getLocation(), f.home) <= LEASH) { best = o; least = d; } }
  if (best && canHit(npc, best.npc)) combat.attack(best.npc); else if (best && !FAR.has(f.kind)) walk(npc, best.npc.getLocation()); else if (from > 5) walk(npc, f.home);
}
/** An outsider this elf should go for, if there aren't enough on them already. */
function hunting(f, players) {
  for (const p of players) { const d = E.apart(p.getLocation(), f.npc.getLocation()); if (d <= HUNT && against(p, f.side) && E.alive(p) && reaches(f, f.npc, p) && after(p) < (Respect.hunted(p) ? HUNTERS : MOST) && canHit(f.npc, p)) return p; } return null;
}
/** In the truce: to the nearest of the dead, on one knee, and home with them. */
function mourn(f) {
  const { npc } = f; if (f.body && !fallen.includes(f.body)) f.body = null;
  if (!f.body) { f.body = fallen.filter((b) => !b.by && b.at.getZ() === npc.getLocation().getZ() && E.apart(b.at, npc.getLocation()) <= 14).sort((a, b) => E.apart(a.at, npc.getLocation()) - E.apart(b.at, npc.getLocation()))[0] ?? null; if (f.body) { f.body.by = f; f.kneels = null; } else { if (E.apart(npc.getLocation(), f.home) > 4) walk(npc, f.home); return; } }
  const d = E.apart(npc.getLocation(), f.body.at); if (d > 1) { walk(npc, f.body.at); return; }
  if (f.kneels === null) { f.kneels = clock + 14; npc.getMovementQueue().reset(); npc.setPositionToFace(f.body.at); E.pose(npc, "elf", "dance"); if (Math.random() < .4) npc.forceChat(S.pick(["Sleep. We'll walk you home.", "I knew this one. We used to fish together.", "Lightly now. Mind their hair.", "They were only nine hundred."])); return; }
  if (clock >= f.kneels) { const near = E.around(f.body.at, 14); E.graphic(near, "petals", f.body.at); lift(f.body); f.body = null; }
}

// ---------------------------------------------------------------- the clock
function tick() {
  clock++; const players = S.everybody().filter((p) => !S.watching(p));
  for (const f of all) { if (f.npc) { if (lives(f.npc)) f.last = f.npc.getLocation().clone?.() ?? S.at(f.npc.getLocation().getX() - S.BASE.x, f.npc.getLocation().getY() - S.BASE.y, f.npc.getLocation().getZ()); else died(f); } else if (clock >= f.due && !Truce.active()) put(f); }
  if (clock % PUSH === 0 && !Truce.active()) push(S.other(holder), 1); for (const b of [...fallen]) if (clock > b.until && !b.by) lift(b);
  if (!players.length) return; const shown = S.everybody();
  for (const f of all) if (clock % 4 === f.turn && lives(f.npc) && shown.some((p) => E.apart(p.getLocation(), f.npc.getLocation()) <= SEEN)) think(f, players);
  if (clock % 3 === 0) for (const p of players) warn(p);
}
/** An elf has been killed by a player. */
function killed({ npc, npcId, killer }) {
  const side = sideOf(npcId ?? npc?.getId()); if (!side || !killer?.isPlayer?.()) return; const player = killer.getAsPlayer?.() ?? killer, big = /dancer|weaver/.test(byNpc(npc)?.kind ?? "") ? 2 : 1;
  push(S.other(side), 3 * big); Respect.add(player, side, -KILL * big); Respect.add(player, S.other(side), 2 * big, "They don't thank you. ");
}
Truce.onChange((on) => { for (const f of all) { if (!lives(f.npc)) continue; const t = f.npc.getCombat().getTarget(); if (!t?.isPlayer?.() || !Respect.hunted(t)) f.npc.getCombat().reset(); f.body = null; } if (on) { let k = 0; for (const [side, x, y] of [["silver", 84, 78], ["dusk", 108, 78], ["silver", 90, 58], ["dusk", 103, 57], ["silver", 78, 92], ["dusk", 116, 98]]) if (fallen.length < BODIES - 2) { lay(side, free(S.at(x, y))); k++; } } else for (const b of fallen) b.by = null; });
Respect.setCitadel(() => ({ side: holder, share: share() }));
function register(api) { api.onCanAttack(mayStrike); api.onNpcDeath(killed); }
module.exports = { SITES, KIND, FULL, all, fallen, lives, sideOf, holder: () => holder, share, push, takes, lay, lift, bodyAt, free, involve, against, after, raining, mayStrike, killed, spawn, tick, register, now: () => clock, _deaths: () => deaths.length };
