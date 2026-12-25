"use strict";

/**
 * What the ball has made of people and things, what it can do besides hit, and what it drops. In the city nothing starts a fight;
 * below it the rats and the smoke do. While the city is silent there is nobody up there at all.
 */
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");
const { NPC } = S;

/** [creature, wander, range at which it comes for you (0: only when hit), ...tiles]; the second list is in the Low Quarter. */
const SPAWNS = [
  ["dancer", 3, 0, [91, 143], [103, 146], [97, 147], [90, 148], [104, 139]], ["mask", 4, 0, [47, 46], [54, 46], [43, 57], [57, 53], [50, 61]], ["guard", 3, 0, [82, 134], [88, 135], [108, 135], [114, 137]],
  ["stilts", 5, 0, [48, 128], [55, 141], [45, 141]], ["lurker", 0, 0, [131, 47], [147, 61], [61, 61]],
];
const BELOW = [["rats", 4, 4, [28, 36], [32, 38], [28, 41], [34, 36], [30, 8]], ["wraith", 3, 4, [29, 24], [35, 26], [25, 20]], ["rats", 2, 0, [6, 28], [16, 20]]];
const LION = [118, 141], AGAIN = 60, LION_AGAIN = 120;
const COINS = 995, BONES = 526, BIG = 532;
/** Drops: `always`, then one of `main` by weight, and `rare` at one in so many. [item, least, most, weight] */
const DROPS = {
  dancer: { always: [], main: [[COINS, 60, 300, 5], [1761, 1, 4, 3], [950, 1, 1, 2], [434, 2, 6, 2], [1623, 1, 1, 1], [562, 6, 18, 2], [1635, 1, 1, .6]] },
  mask: { always: [], main: [[COINS, 50, 260, 5], [314, 10, 40, 3], [444, 1, 2, 2], [558, 20, 60, 2], [1037, 1, 1, .2], [1621, 1, 1, .8]] },
  guard: { always: [BONES], main: [[COINS, 150, 700, 5], [2357, 1, 2, 3], [560, 5, 16, 2], [1197, 1, 1, .5], [3202, 1, 1, .2], [385, 1, 3, 2], [1619, 1, 1, .8]] },
  stilts: { always: [BONES], main: [[COINS, 80, 400, 5], [960, 2, 6, 3], [1993, 1, 3, 3], [561, 5, 14, 2], [1621, 1, 1, .8]] },
  rats: { always: [], main: [[COINS, 10, 90, 4], [2134, 1, 3, 3], [555, 10, 40, 2], [207, 1, 1, .6], [215, 1, 1, .4], [1623, 1, 1, .4]] },
  wraith: { always: [592], main: [[COINS, 100, 500, 4], [560, 6, 18, 3], [565, 4, 12, 2], [207, 1, 1, 1], [217, 1, 1, .8], [2434, 1, 1, .5], [1619, 1, 1, .6]] },
  lurker: { always: [BIG], main: [[COINS, 300, 1500, 5], [383, 1, 4, 3], [555, 60, 160, 2], [1603, 1, 1, .7], [401, 5, 12, 2], [405, 1, 1, .8]], rare: [[128, 6737]] },
  lion: { always: [BIG], main: [[COINS, 1500, 7000, 4], [2357, 4, 12, 3], [444, 8, 24, 2], [560, 40, 90, 3], [565, 25, 70, 2], [1632, 1, 1, 1], [386, 5, 16, 2]], rare: [[50, 11840], [80, 6735]] },
  corvane: { always: [BIG], main: [[COINS, 15000, 45000, 4], [208, 5, 14, 3], [3025, 4, 10, 3], [2435, 4, 10, 2], [560, 100, 250, 2], [5295, 2, 4, 2], [386, 15, 40, 2]], rare: [[18, 50721], [18, 50722]] },
  valcorin: { always: [BIG], main: [[COINS, 30000, 80000, 4], [2358, 40, 90, 3], [560, 180, 400, 3], [565, 150, 320, 3], [1632, 2, 5, 2], [386, 40, 90, 2], [2364, 4, 10, 1], [5300, 2, 5, 1]], rare: [[20, 50720], [50, 50723]] },
};
DROPS.valcorin_bare = DROPS.valcorin;
function roll(table) {
  const out = table.always.map((itemId) => ({ itemId, amount: 1, noted: false }));
  let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0);
  const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0];
  out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false });
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false });
  return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[`m_${key}`], table]));
/** What is let loose in a fight has nothing on it. */
function addDrops({ npcId, npc, drops }) { const table = TABLES.get(npcId); if (table && !npc?.__mascarelleCalled) drops.push(...roll(table)); }

// ---------------------------------------------------------------- coming and going
/** One place something lives: { key, tile, wander, range, city, again, npc, due }. */
const places = [];
let clock = 0;
const now = () => clock;
const lives = (npc) => Boolean(npc) && npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
function put(place) {
  place.npc = S.api().spawnNpc({ id: NPC[`m_${place.key}`], x: place.tile.getX(), y: place.tile.getY(), z: 0, wanderRadius: place.wander });
  if (place.npc) { place.npc.__skipDefaultRespawn = true; place.npc.__turn = S.random(4, 9); }
  place.due = null;
}
function take(place) { if (place.npc) S.api().removeNpc(place.npc); place.npc = null; place.due = null; }
function tend() {
  clock++;
  for (const place of places) {
    if (place.npc && !lives(place.npc) && place.due === null && clock > 5) place.due = clock + place.again;
    if (place.due !== null && clock >= place.due && !(place.city && Freeze.isSilent())) put(place);
  }
}
function spawn() {
  const add = (city) => ([key, wander, range, ...tiles]) => { for (const t of tiles) places.push({ key, wander, range, tile: city ? S.at(...t) : S.under(...t), city, again: AGAIN, npc: null, due: null }); };
  SPAWNS.forEach(add(true)); BELOW.forEach(add(false)); places.push({ key: "lion", wander: 3, range: 0, tile: S.at(...LION), city: true, again: LION_AGAIN, npc: null, due: null });
  places.forEach(put);
  Freeze.onChange((phase, before) => { for (const place of places) if (place.city) { if (phase === "silence") take(place); else if (before === "silence") put(place); } });
}
/** Something let loose: it goes for `target`, drops nothing, and is gone after a while. */
function call(key, tile, target, ticks = 100) {
  const npc = S.api().spawnNpc({ id: NPC[`m_${key}`], x: tile.getX(), y: tile.getY(), z: 0, wanderRadius: 3 }); if (!npc) return null;
  npc.__skipDefaultRespawn = true; npc.__mascarelleCalled = true;
  if (target) E.later(2, () => { if (lives(npc) && E.alive(target)) npc.getCombat().attack(target); });
  if (ticks) E.later(ticks, () => S.api().removeNpc(npc));
  return npc;
}

// ---------------------------------------------------------------- what they can do
const targetOf = (npc) => { const t = npc.getCombat().getTarget(); return t?.isPlayer?.() && E.alive(t) ? t : null; };
const nearest = (npc, range) => E.around(npc.getLocation(), range).sort((a, b) => E.apart(a.getLocation(), npc.getLocation()) - E.apart(b.getLocation(), npc.getLocation()))[0];
const near = (npc, range) => () => E.around(npc.getLocation(), range);
function line(from, to, length) {
  const dx = to.getX() - from.getX(), dy = to.getY() - from.getY(), d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, out = [];
  for (let k = 1; k <= length; k++) out.push(E.beside(from, Math.round(dx * k / d), Math.round(dy * k / d)));
  return out;
}
const when = (npc) => ({ still: () => lives(npc) });
/** creature: [ticks between, what it does to its target]. Ground is always marked first. */
const SPECIALS = {
  // she spins, and everything within a step of her is cut
  dancer: [9, (npc) => { npc.forceChat(S.pick(["*one, two, three*", "*crack*", "Don't let me stop."])); E.strike(near(npc, 14), E.square(npc.getLocation(), 1), [9, 15], "porcelain", when(npc)); E.later(2, () => { if (lives(npc)) E.pose(npc, "porcelain", "swing"); }); }],
  // the halberd comes down over three tiles in front of him
  guard: [10, (npc, target) => { npc.forceChat(S.pick(["Couples only.", "Your invitation.", "Halt."])); E.pose(npc, "mguard", "slam"); E.strike(near(npc, 14), line(npc.getLocation(), target.getLocation(), 4), [12, 20], "sunburst", when(npc)); }],
  stilts: [9, (npc, target) => { npc.forceChat(S.pick(["Mind your head!", "Can you see the end from there? I can't."])); E.pose(npc, "mstilts", "slam"); E.strike(near(npc, 14), [target.getLocation()], [12, 18], "wrong", when(npc)); }],
  // it opens as wide as it can
  mask: [9, (npc, target) => { npc.forceChat(S.pick(["Put me on.", "Whose face is that?", "I'll wear YOU."])); E.pose(npc, "livingmask", "bite"); E.strike(near(npc, 14), [target.getLocation()], [9, 16], "snatch", { ...when(npc), then: (p) => { const skills = p.getSkillManager(), { Skill } = S.core(); skills.setCurrentLevel(Skill.PRAYER, Math.max(0, skills.getCurrentLevel(Skill.PRAYER) - 6), true); p.sendMessage("For a moment you can't remember your own face."); } }); }],
  // they come up all round you
  rats: [9, (npc, target) => { E.pose(npc, "ratswarm", "bite"); E.strike(near(npc, 14), E.square(target.getLocation(), 1).filter((_, k) => k % 2 === 0), [5, 9], "wrong", when(npc)); }],
  // a cloud that stays where it was put
  wraith: [10, (npc, target) => { E.pose(npc, "smokewraith", "cast"); npc.forceChat(S.pick(["Breathe in...", "Bed four. Bed four.", "Is it over?"])); E.strike(near(npc, 14), E.square(target.getLocation(), 1), [8, 14], "smoke", when(npc)); }],
  // an arm longer than you thought: Protect from Magic doesn't help, stepping aside does
  lurker: [8, (npc, target) => { npc.__reach = !npc.__reach; const at = target.getLocation(); npc.forceChat(S.pick(["*gurgles*", "Your face...", "Come in, the water is warm."])); E.pose(npc, "lurker", "swing");
    if (npc.__reach) E.strike(near(npc, 16), line(E.beside(npc.getLocation(), 0, 0), at, 7), [14, 24], "splash", { ...when(npc), then: (p) => { S.core().CombatFactory.freezeTicks(p, 3); p.sendMessage("Something cold has you by the ankle."); } });
    else E.strike(near(npc, 16), E.square(at, 1), [12, 20], "splash", when(npc)); }],
  /** The lion: a roar round it, then a leap onto wherever you were. */
  lion: [8, (npc, target) => {
    npc.__move = ((npc.__move ?? 0) + 1) % 2;
    if (npc.__move) { npc.forceChat("*roars*"); E.pose(npc, "mlion", "rear"); E.strike(near(npc, 16), E.square(npc.getLocation(), 2), [16, 26], "sunburst", when(npc)); E.later(3, () => { if (lives(npc)) E.shake(near(npc, 10)(), 3); }); return; }
    const at = target.getLocation(); E.pose(npc, "mlion", "rear"); E.strike(near(npc, 16), E.square(at, 1), [18, 30], "sunburst", when(npc));
    E.later(3, () => { if (!lives(npc)) return; const free = (t) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => !S.core().RegionManager.blocked(E.beside(t, a, b), null)), to = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, b]) => E.beside(at, a, b)).find(free); if (to) npc.moveTo(to); E.shake(near(npc, 10)(), 4); if (E.alive(target)) npc.getCombat().attack(target); });
  }],
};
function fight() {
  for (const place of places) {
    const { key, npc } = place; if (!lives(npc)) continue;
    if (place.range && !targetOf(npc)) { const p = nearest(npc, place.range); if (p) npc.getCombat().attack(p); }
    const target = targetOf(npc); if (!target || E.apart(target.getLocation(), npc.getLocation()) > 12 || --npc.__turn > 0) continue;
    npc.__turn = SPECIALS[key][0]; SPECIALS[key][1](npc, target);
  }
}
function tick() { tend(); fight(); }
module.exports = { SPAWNS, BELOW, LION, DROPS, SPECIALS, places, now, lives, line, roll, addDrops, call, spawn, tick };
