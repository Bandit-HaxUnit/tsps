"use strict";

/**
 * What the starlight has made of the animals and of other things on the mountain, what each can do besides hit, and what it drops.
 * In the fields nothing starts a fight; in the wood, round the quarry and in the Hollow some of them do.
 */
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Star = require("./Star.Asterfell");
const { NPC } = S;

/** [creature, wander, range at which it comes for you (0: only when hit), ...tiles]; the second list is in the Hollow. */
const SPAWNS = [
  ["wolf", 5, 3, [48, 48], [57, 52], [50, 58], [61, 46]], ["ewe", 5, 0, [42, 98], [48, 104], [56, 108], [90, 107], [106, 108], [58, 100]], ["hare", 7, 0, [40, 92], [52, 88], [44, 114], [116, 112], [112, 96]],
  ["shardback", 3, 0, [50, 139], [54, 142], [47, 146]], ["moth", 5, 0, [130, 82], [134, 92], [92, 106], [110, 104], [141, 82]], ["starlings", 6, 0, [50, 118], [58, 90], [126, 126], [80, 124]],
  ["veil", 4, 3, [82, 130], [63, 131], [115, 128]],
];
const BELOW = [["husk", 2, 0, [35, 8], [28, 10]], ["chainling", 2, 0, [50, 23], [57, 21]], ["husk", 1, 0, [47, 18]]];
const AGAIN = 60, COINS = 995, BONES = 526, BIG = 532, WOOL = 1759;
/** Drops: `always`, then one of `main` by weight, and `rare` at one in so many. [item, least, most, weight] */
const DROPS = {
  wolf: { always: [BONES], main: [[COINS, 60, 350, 5], [958, 1, 1, 3], [561, 5, 14, 2], [1623, 1, 2, 1.4], [1619, 1, 1, .6], [2134, 1, 2, 2]] },
  ewe: { always: [WOOL], main: [[2132, 1, 2, 4], [1737, 1, 3, 4], [COINS, 10, 60, 2], [1623, 1, 1, .3]] },
  hare: { always: [BONES], main: [[3226, 1, 1, 5], [COINS, 10, 80, 3], [563, 1, 4, 1], [1635, 1, 1, .4]] },
  shardback: { always: [BIG], main: [[COINS, 150, 800, 5], [447, 3, 9, 3], [453, 6, 20, 3], [1621, 1, 1, 1], [1619, 1, 1, .8], [1617, 1, 1, .3], [449, 1, 2, 1]] },
  moth: { always: [], main: [[COINS, 40, 220, 5], [558, 30, 90, 3], [563, 2, 6, 2], [207, 1, 1, .7], [213, 1, 1, .7], [1734, 5, 20, 2]] },
  starlings: { always: [], main: [[314, 15, 60, 4], [COINS, 30, 160, 4], [556, 20, 70, 3], [1623, 1, 1, .6], [211, 1, 1, .7]] },
  husk: { always: [BONES], main: [[COINS, 80, 450, 5], [1061, 1, 1, 2], [565, 3, 10, 2], [2434, 1, 1, .7], [560, 4, 12, 2], [1718, 1, 1, .8], [36, 1, 4, 2]] },
  veil: { always: [], main: [[COINS, 100, 550, 5], [950, 1, 2, 3], [565, 5, 14, 2], [563, 4, 12, 2], [207, 1, 1, 1], [3024, 1, 1, .5]] },
  chainling: { always: [], main: [[COINS, 150, 900, 4], [2351, 2, 6, 4], [2353, 1, 4, 3], [440, 5, 15, 2], [1619, 1, 1, .7], [1617, 1, 1, .4]] },
  oriel: { always: [BONES], main: [[COINS, 15000, 45000, 4], [2435, 5, 12, 3], [3025, 4, 10, 3], [565, 80, 200, 2], [560, 100, 240, 2], [386, 15, 40, 2], [5295, 2, 4, 1.5]], rare: [[18, 50731], [18, 50732]] },
  newborn: { always: [], main: [[COINS, 40000, 100000, 4], [563, 200, 500, 3], [565, 180, 380, 3], [560, 200, 450, 3], [1632, 3, 6, 2], [2364, 5, 12, 1], [5300, 3, 5, 1], [386, 50, 100, 2]], rare: [[20, 50733], [20, 50734], [50, 50730]] },
};
function roll(table) {
  const out = table.always.map((itemId) => ({ itemId, amount: 1, noted: false }));
  let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0);
  const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0];
  out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false });
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false });
  return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[`st_${key}`], table]));
/** What is let loose in a fight has nothing on it. */
function addDrops({ npcId, npc, drops }) { const table = TABLES.get(npcId); if (table && !npc?.__asterfellCalled) drops.push(...roll(table)); }

// ---------------------------------------------------------------- coming and going
const places = [];                                             // { key, tile, wander, range, npc, due }
let clock = 0;
const now = () => clock, lives = (npc) => Boolean(npc) && npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
/** The nearest free ground to a tile. */
function free(tile) { for (let r = 0; r < 5; r++) for (const t of E.square(tile, r)) if (E.apart(t, tile) === r && !S.core().RegionManager.blocked(t, null)) return t; return tile; }
function put(place) {
  place.at ??= free(place.tile); place.npc = S.api().spawnNpc({ id: NPC[`st_${place.key}`], x: place.at.getX(), y: place.at.getY(), z: 0, wanderRadius: place.wander });
  if (place.npc) { place.npc.__skipDefaultRespawn = true; place.npc.__turn = S.random(4, 9); } place.due = null;
}
function tend() {
  clock++;
  for (const place of places) { if (place.npc && !lives(place.npc) && place.due === null && clock > 5) place.due = clock + AGAIN; if (place.due !== null && clock >= place.due) put(place); }
}
function spawn() {
  const add = (tile) => ([key, wander, range, ...tiles]) => { for (const t of tiles) places.push({ key, wander, range, tile: tile(...t), npc: null, due: null }); };
  SPAWNS.forEach(add(S.at)); BELOW.forEach(add((x, y) => S.inside("hollow", x, y))); places.forEach(put);
  Star.onChange((phase) => { if (phase === "cry") for (const { key, npc } of places) if (key === "ewe" && lives(npc)) { npc.setPositionToFace(S.at(97, 97)); npc.forceChat("*lifts its head*"); } });
}

// ---------------------------------------------------------------- what they can do
const targetOf = (npc) => { const t = npc.getCombat().getTarget(); return t?.isPlayer?.() && E.alive(t) ? t : null; };
const nearest = (npc, range) => E.around(npc.getLocation(), range).sort((a, b) => E.apart(a.getLocation(), npc.getLocation()) - E.apart(b.getLocation(), npc.getLocation()))[0];
const near = (npc, range = 14) => () => E.around(npc.getLocation(), range), when = (npc) => ({ still: () => lives(npc) });
function line(from, to, length) {
  const dx = to.getX() - from.getX(), dy = to.getY() - from.getY(), d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, out = [];
  for (let k = 1; k <= length; k++) out.push(E.beside(from, Math.round(dx * k / d), Math.round(dy * k / d))); return out;
}
/** creature: [ticks between, what it does to its target]. Ground is always marked first. */
const SPECIALS = {
  // it shakes itself, and a ring of splinters flies out
  wolf: [9, (npc) => { npc.forceChat("*shivers, and rings like a glass*"); E.pose(npc, "glasswolf", "bite"); E.strike(near(npc), E.square(npc.getLocation(), 2).filter((t) => E.apart(t, npc.getLocation()) === 2), [9, 15], "shardfall", when(npc)); }],
  ewe: [12, (npc, target) => { npc.forceChat("*lowers its head*"); E.strike(near(npc), line(npc.getLocation(), target.getLocation(), 3), [4, 7], "ray", when(npc)); }],
  hare: [8, (npc, target) => { const at = target.getLocation(); E.strike(near(npc), [at], [2, 5], "burn", when(npc)); }],
  // the boulder comes down
  shardback: [10, (npc, target) => { npc.forceChat("*rears up*"); E.pose(npc, "shardback", "ram"); E.strike(near(npc), E.square(target.getLocation(), 1), [15, 24], "shardfall", when(npc)); E.later(3, () => { if (lives(npc)) E.shake(near(npc, 8)(), 3); }); }],
  // dust: what it falls on can't see where it's hitting
  moth: [10, (npc, target) => { npc.forceChat("*turns its lantern on you*"); E.pose(npc, "lampmoth", "cast"); E.strike(near(npc), E.square(target.getLocation(), 1), [6, 11], "burn", { ...when(npc), then: (p) => { const skills = p.getSkillManager(), { Skill } = S.core(); skills.setCurrentLevel(Skill.ATTACK, Math.max(1, skills.getCurrentLevel(Skill.ATTACK) - 4), true); p.sendMessage("Dust and light get into your eyes."); } }); }],
  starlings: [8, (npc, target) => { E.pose(npc, "starlings", "bite"); const at = target.getLocation(); E.strike(near(npc), Math.random() < .5 ? [-2, -1, 0, 1, 2].map((d) => E.beside(at, d, 0)) : [-2, -1, 0, 1, 2].map((d) => E.beside(at, 0, d)), [7, 12], "burn", when(npc)); }],
  // it shows you what it looked at
  husk: [10, (npc, target) => { npc.forceChat(S.pick(["Look.", "Oh, look at it.", "Are those my boots?", "It's so bright in here."])); E.pose(npc, "husk", "cast"); E.strike(near(npc), line(npc.getLocation(), target.getLocation(), 6), [11, 18], "ray", when(npc)); }],
  // it comes down over somebody: step out from under it
  veil: [10, (npc, target) => { E.pose(npc, "emptyveil", "cast"); npc.forceChat(S.pick(["Shhh...", "Come in out of the light.", "There. There. There."])); E.strike(near(npc), E.square(target.getLocation(), 1), [9, 15], "dark", { ...when(npc), then: (p) => { const skills = p.getSkillManager(), { Skill } = S.core(); skills.setCurrentLevel(Skill.PRAYER, Math.max(0, skills.getCurrentLevel(Skill.PRAYER) - 5), true); } }); }],
  // it goes tight across the whole floor
  chainling: [9, (npc, target) => { npc.forceChat("*goes tight*"); E.pose(npc, "chainling", "bite"); E.strike(near(npc), line(npc.getLocation(), target.getLocation(), 7), [13, 22], "bolt", { ...when(npc), then: (p) => { S.core().CombatFactory.freezeTicks(p, 3); p.sendMessage("Iron closes round your ankle, and lets go again."); } }); }],
};
function fight() {
  for (const { key, npc, range } of places) {
    if (!lives(npc)) continue;
    if (range && !targetOf(npc)) { const p = nearest(npc, range); if (p) npc.getCombat().attack(p); }
    const target = targetOf(npc); if (!target || E.apart(target.getLocation(), npc.getLocation()) > 12 || --npc.__turn > 0) continue;
    npc.__turn = SPECIALS[key][0]; SPECIALS[key][1](npc, target);
  }
}
function tick() { tend(); fight(); }
/** A star ewe's wool comes off spun: nobody has to be hurt for it. */
const SHEARS = 1735, GROWS = 50, shorn = new WeakMap();
function shear({ player, npcId, npc }) {
  if ((npcId ?? npc?.getId()) !== NPC.st_ewe) return false; const { Item, Animation } = S.core(), bag = player.getInventory();
  if (!bag.contains(SHEARS)) { player.sendMessage("You need a pair of shears. Wenna sells them, on the square."); return true; }
  if (now() - (shorn.get(npc) ?? -GROWS) < GROWS) { player.sendMessage("She has none to spare just now. It is already growing back; you can see it."); return true; }
  if (bag.getFreeSlots() < 1) { player.sendMessage("You have no room for the wool."); return true; }
  shorn.set(npc, now()); player.performAnimation(new Animation(893)); bag.add(new Item(WOOL, 1)); player.sendMessage("She stands quite still for it, and leans on you. The wool comes off already spun, and it glows a bit."); return true;
}
module.exports = { shear, SPAWNS, BELOW, DROPS, SPECIALS, places, now, lives, line, free, roll, addDrops, spawn, tick };
