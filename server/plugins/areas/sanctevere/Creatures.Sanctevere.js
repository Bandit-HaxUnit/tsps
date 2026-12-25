"use strict";

/**
 * What lives round Sanctevere, and what is kept under it: what each can do besides hit, and what it drops. Above ground nothing starts
 * a fight. Below, some of what is left of people does.
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Under = require("./Under.Sanctevere");
const { NPC } = S;

/** [creature, wander, range at which it comes for you (0: only when hit), ...tiles]; the second list is under the cathedral. */
const SPAWNS = [
  ["hart", 5, 0, [42, 58], [40, 100], [152, 128], [148, 60]], ["peacock", 4, 0, [66, 94], [126, 92], [70, 134], [128, 120]], ["doves", 5, 0, [84, 78], [108, 80], [60, 66], [128, 66]],
  ["statue", 3, 0, [40, 128], [41, 138], [39, 146]], ["seraph", 4, 0, [151, 104], [153, 112], [151, 116]],
];
const BELOW = [["censer", 2, 0, [31, 6], [38, 13]], ["hollowed", 2, 2, [28, 41], [37, 41], [41, 48]], ["hound", 2, 3, [51, 12], [57, 15]], ["crawler", 2, 0, [54, 17], [50, 37]]];
const AGAIN = 60, COINS = 995, BONES = 526, BIG = 532;
/** Drops: `always`, then one of `main` by weight, and `rare` at one in so many. [item, least, most, weight] */
const DROPS = {
  hart: { always: [BIG], main: [[COINS, 80, 400, 5], [2136, 1, 2, 3], [1739, 1, 2, 3], [208, 1, 2, 1], [2474, 1, 1, 1]] },
  peacock: { always: [BONES], main: [[314, 20, 70, 5], [COINS, 50, 260, 4], [2138, 1, 1, 3], [1635, 1, 1, .6]] },
  doves: { always: [], main: [[314, 10, 40, 5], [COINS, 15, 90, 4], [2138, 1, 1, 2]] },
  statue: { always: [], main: [[COINS, 150, 900, 5], [3420, 1, 3, 3], [1761, 1, 4, 3], [1621, 1, 1, 1], [1619, 1, 1, .7], [1617, 1, 1, .3]] },
  seraph: { always: [], main: [[COINS, 120, 700, 5], [558, 40, 120, 3], [563, 3, 9, 2], [561, 4, 12, 2], [2357, 1, 2, 1], [3024, 1, 1, .5]] },
  hollowed: { always: [BONES], main: [[COINS, 80, 420, 5], [544, 1, 1, 2], [542, 1, 1, 2], [565, 3, 9, 2], [2434, 1, 1, .6], [1718, 1, 1, .8]] },
  hound: { always: [BIG], main: [[COINS, 150, 850, 5], [2357, 1, 2, 2], [560, 5, 15, 2], [1619, 1, 1, .7], [1617, 1, 1, .4], [2434, 1, 1, .6]] },
  censer: { always: [], main: [[COINS, 160, 900, 5], [565, 6, 16, 3], [560, 6, 16, 2], [208, 1, 3, 1.5], [3024, 1, 1, .6], [590, 1, 1, 1]] },
  crawler: { always: [BONES, BIG], main: [[COINS, 100, 600, 5], [527, 2, 6, 4], [533, 1, 3, 3], [562, 10, 30, 2], [536, 1, 1, .3]] },
  listener: { always: [BONES], main: [[COINS, 200, 1200, 5], [560, 8, 20, 3], [565, 8, 20, 3], [2435, 1, 1, 1], [1617, 1, 1, .6]] },
  ansgar: { always: [], main: [[COINS, 15000, 45000, 4], [2435, 5, 12, 3], [3025, 4, 10, 3], [565, 80, 200, 2], [560, 100, 240, 2], [386, 15, 40, 2], [2358, 10, 25, 1.5]], rare: [[18, 50742], [18, 50743]] },
  azrekhan: { always: [], main: [[COINS, 45000, 110000, 4], [563, 200, 500, 3], [565, 200, 420, 3], [560, 220, 480, 3], [1632, 3, 7, 2], [2364, 5, 12, 1], [5300, 3, 5, 1], [386, 50, 100, 2]], rare: [[20, 50744], [20, 50745], [50, 50749]] },
};
function roll(table) {
  const out = table.always.map((itemId) => ({ itemId, amount: 1, noted: false }));
  let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0);
  const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0];
  out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false });
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false });
  return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[`sv_${key}`], table]));
function addDrops({ npcId, npc, drops }) { const table = TABLES.get(npcId); if (table) drops.push(...roll(table)); }

// ---------------------------------------------------------------- coming and going
const places = [];                                             // { key, tile, wander, range, npc, due }
let clock = 0;
const now = () => clock, lives = (npc) => Boolean(npc) && npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
/** The nearest free ground to a tile. */
function free(tile) { for (let r = 0; r < 5; r++) for (const t of E.square(tile, r)) if (E.apart(t, tile) === r && !S.core().RegionManager.blocked(t, null)) return t; return tile; }
function put(place) {
  place.at ??= free(place.tile); place.npc = S.api().spawnNpc({ id: NPC[`sv_${place.key}`], x: place.at.getX(), y: place.at.getY(), z: 0, wanderRadius: place.wander });
  if (place.npc) { place.npc.__skipDefaultRespawn = true; place.npc.__turn = S.random(4, 9); } place.due = null;
}
function tend() {
  clock++;
  for (const place of places) { if (place.npc && !lives(place.npc) && place.due === null && clock > 5) place.due = clock + AGAIN; if (place.due !== null && clock >= place.due) put(place); }
}
function spawn() {
  const add = (tile) => ([key, wander, range, ...tiles]) => { for (const t of tiles) places.push({ key, wander, range, tile: tile(...t), npc: null, due: null }); };
  SPAWNS.forEach(add(S.at)); BELOW.forEach(add((x, y) => S.inside("under", x, y))); places.forEach(put);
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
  hart: [9, (npc, target) => { npc.forceChat("*lowers its antlers*"); E.pose(npc, "whitehart", "ram"); E.strike(near(npc), line(npc.getLocation(), target.getLocation(), 5), [9, 16], "light", when(npc)); }],
  // it opens its tail, and every eye on it looks at you
  peacock: [9, (npc, target) => { npc.forceChat("*opens its tail*"); E.strike(near(npc), E.square(target.getLocation(), 1).filter((t) => E.apart(t, target.getLocation()) === 1 ? Math.random() < .5 : true), [4, 9], "flare", when(npc)); }],
  doves: [8, (npc, target) => { E.pose(npc, "holydoves", "bite"); E.graphic(near(npc)(), "doves", npc.getLocation(), { height: 40 }); E.strike(near(npc), [target.getLocation()], [3, 6], null, when(npc)); }],
  // it takes its time, and then the ground jumps
  statue: [10, (npc) => { npc.forceChat("*lifts both hands*"); E.pose(npc, "walkingstatue", "slam"); E.strike(near(npc), E.square(npc.getLocation(), 2), [15, 24], null, { ...when(npc), warn: 4 }); E.later(4, () => { if (lives(npc)) E.shake(near(npc, 8)(), 3); }); }],
  seraph: [9, (npc, target) => { npc.forceChat("*rings*"); E.pose(npc, "ringseraph", "cast"); const at = target.getLocation(); E.strike(near(npc), E.square(at, 2).filter((t) => E.apart(t, at) !== 1), [11, 18], "lance", when(npc)); }],
  // it only wants to lean on somebody
  hollowed: [9, (npc, target) => { npc.forceChat(S.pick(["Is it Friday?", "So tired...", "They were very kind.", "What was my name?"])); E.pose(npc, "hollowed", "slam"); E.strike(near(npc), line(npc.getLocation(), target.getLocation(), 3), [9, 16], "drain", { ...when(npc), then: (p) => { p.setRunEnergy?.(Math.max(0, (p.getRunEnergy?.() ?? 100) - 15)); p.sendMessage("All at once you are very tired."); } }); }],
  hound: [8, (npc, target) => { npc.forceChat("*rattles*"); E.pose(npc, "reliquaryhound", "bite"); E.strike(near(npc), line(npc.getLocation(), target.getLocation(), 6), [13, 21], "flare", when(npc)); }],
  // incense: the smoke comes down where you are, and stays a while
  censer: [11, (npc, target) => { npc.forceChat("*swings*"); E.pose(npc, "censerwraith", "cast"); const tiles = E.square(target.getLocation(), 1); E.strike(near(npc), tiles, [11, 18], "steam", when(npc)); E.later(2, () => { if (lives(npc)) E.strike(near(npc), tiles, [8, 14], "steam", when(npc)); }); }],
  crawler: [9, (npc, target) => { npc.forceChat("*clatters*"); E.pose(npc, "ossuarycrawler", "bite"); const at = target.getLocation(); E.strike(near(npc), [-3, -2, -1, 0, 1, 2, 3].flatMap((d) => [E.beside(at, d, 0), E.beside(at, 0, d)]), [11, 18], "claw", when(npc)); }],
  listener: [9, (npc) => { npc.forceChat("...there."); E.pose(npc, "listener", "slam"); E.strike(near(npc), E.square(npc.getLocation(), 2), [16, 26], "shadow", { ...when(npc), warn: 4 }); }],
};
function fight() {
  const others = Under.walkers.filter((w) => w.key === "listener" && lives(w.npc)).map(({ npc }) => ({ key: "listener", npc, range: 0 }));
  for (const { key, npc, range } of [...places, ...others]) {
    if (!lives(npc)) continue;
    if (range && !targetOf(npc)) { const p = nearest(npc, range); if (p && !p.getCombat().getTarget()) npc.getCombat().attack(p); }
    const target = targetOf(npc); npc.__turn ??= 5; if (!target || E.apart(target.getLocation(), npc.getLocation()) > 12 || --npc.__turn > 0) continue;
    npc.__turn = SPECIALS[key][0]; SPECIALS[key][1](npc, target);
  }
}
function tick() { tend(); fight(); }
module.exports = { SPAWNS, BELOW, DROPS, SPECIALS, places, now, lives, line, free, roll, addDrops, spawn, tick };
