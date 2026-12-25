"use strict";

/**
 * What each fighter and each beast can do besides hit, and what it drops. Nothing here starts a fight with somebody who only walks past,
 * but for the lynx, which can't tell the difference. Ground is always marked before it is hit.
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const War = require("./War.Faelwyn");
const { NPC } = S;

/** [creature, wander, range at which it comes for you (0: only when hit), ...tiles] */
const SPAWNS = [
  ["moth", 5, 0, [58, 40], [70, 38], [122, 39], [136, 44], [82, 72], [110, 62], [60, 128], [134, 128]],
  ["lynx", 4, 3, [48, 44], [66, 44], [128, 38], [146, 46], [44, 66], [150, 68], [56, 120], [138, 118]],
  ["root", 3, 0, [46, 54], [148, 56], [63, 146], [100, 152], [128, 147], [90, 147]],
];
const AGAIN = 60, COINS = 995, BONES = 526, BIG = 532;
/** Drops: `always`, then one of `main` by weight, and `rare` at one in so many. [item, least, most, weight] */
const DROPS = {
  blade: { always: [], main: [[COINS, 200, 900, 5], [2357, 1, 2, 2], [1333, 1, 1, .6], [886, 10, 30, 2], [2434, 1, 1, .6], [1619, 1, 1, .5]] },
  bow: { always: [], main: [[COINS, 150, 800, 5], [888, 10, 30, 3], [890, 5, 15, 2], [849, 1, 1, 1], [857, 1, 1, .4], [1519, 2, 5, 1]] },
  dancer: { always: [], main: [[COINS, 400, 1800, 5], [2363, 1, 1, .7], [892, 8, 20, 2], [2440, 1, 1, 1], [1617, 1, 1, .5], [1333, 1, 1, 1]] },
  mage: { always: [], main: [[COINS, 200, 900, 5], [558, 30, 90, 3], [562, 8, 24, 2], [560, 4, 12, 2], [2434, 1, 1, .6], [1381, 1, 1, .6]] },
  night: { always: [], main: [[COINS, 150, 800, 5], [888, 10, 30, 3], [890, 5, 15, 2], [853, 1, 1, .8], [2444, 1, 1, .5], [563, 2, 5, 1]] },
  weaver: { always: [], main: [[COINS, 400, 1800, 5], [565, 6, 18, 2], [560, 8, 20, 2], [3024, 1, 1, 1], [1617, 1, 1, .5], [566, 3, 9, 1]] },
  moth: { always: [], main: [[COINS, 60, 350, 5], [1734, 5, 15, 2], [208, 1, 1, .8], [558, 10, 40, 2], [1635, 1, 1, .5]] },
  lynx: { always: [BONES], main: [[COINS, 90, 500, 5], [958, 1, 1, 3], [2138, 1, 2, 2], [212, 1, 1, .8], [1621, 1, 1, .6]] },
  root: { always: [BIG], main: [[COINS, 200, 1100, 5], [1515, 2, 6, 3], [5313, 1, 1, .5], [5316, 1, 1, .15], [2999, 1, 2, 1], [220, 1, 1, .7], [1619, 1, 1, .5]] },
  ithrenn: { rolls: 2, always: [], main: [[COINS, 15000, 45000, 4], [892, 80, 200, 3], [2441, 4, 10, 2], [2363, 3, 8, 2], [386, 15, 40, 2], [1514, 30, 80, 1.5]], rare: [[18, 50750], [18, 50752]] },
  maevara: { rolls: 2, always: [], main: [[COINS, 15000, 45000, 4], [560, 100, 240, 3], [565, 80, 200, 3], [3025, 4, 10, 2], [386, 15, 40, 2], [566, 40, 110, 1.5]], rare: [[18, 50751], [18, 50753]] },
};
/** Only for whoever has beaten both of them at once. */
const TOGETHER = [[20, 50754], [20, 50755], [50, 50759]];
function roll(table) {
  const out = table.always.map((itemId) => ({ itemId, amount: 1, noted: false })); 
  for (let k = 0; k < (table.rolls ?? 1); k++) { let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0); const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0]; out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false }); }
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false }); return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[`fw_${key}`], table])); let together = () => false;
const setTogether = (answer) => { together = answer; };
/** Both at once: what each of them has, twice, and what only the two of them would give up. */
const spoils = () => [...["ithrenn", "maevara", "ithrenn", "maevara"].flatMap((key) => roll(DROPS[key])), ...TOGETHER.filter(([chance]) => Math.random() < 1 / chance).map(([, itemId]) => ({ itemId, amount: 1, noted: false }))];
function addDrops({ npcId, npc, drops }) { const table = TABLES.get(npcId); if (table) drops.push(...(together(npc) ? spoils() : roll(table))); }

// ---------------------------------------------------------------- coming and going
const places = []; let clock = 0; const { lives } = War;
function put(place) { place.at ??= War.free(place.tile); place.npc = S.api().spawnNpc({ id: NPC[`fw_${place.key}`], x: place.at.getX(), y: place.at.getY(), z: 0, wanderRadius: place.wander }); if (place.npc) { place.npc.__skipDefaultRespawn = true; place.npc.__turn = S.random(4, 9); } place.due = null; }
function tend() { clock++; for (const place of places) { if (place.npc && !lives(place.npc) && place.due === null && clock > 5) place.due = clock + AGAIN; if (place.due !== null && clock >= place.due) put(place); } }
function spawn() { for (const [key, wander, range, ...tiles] of SPAWNS) for (const t of tiles) places.push({ key, wander, range, tile: S.at(...t), npc: null, due: null }); places.forEach(put); }

// ---------------------------------------------------------------- what they can do
const targetOf = (npc) => { const t = npc.getCombat().getTarget(); return t?.isPlayer?.() && E.alive(t) ? t : null; };
const nearest = (npc, range) => E.around(npc.getLocation(), range).sort((a, b) => E.apart(a.getLocation(), npc.getLocation()) - E.apart(b.getLocation(), npc.getLocation()))[0];
const near = (npc, range = 14) => () => E.around(npc.getLocation(), range), at = (target) => () => E.around(target, 14), when = (npc) => ({ still: () => lives(npc) });
function line(from, to, length) { const dx = to.getX() - from.getX(), dy = to.getY() - from.getY(), d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, out = []; for (let k = 1; k <= length; k++) out.push(E.beside(from, Math.round(dx * k / d), Math.round(dy * k / d))); return out; }
/** creature: [ticks between, what it does to its target] */
const SPECIALS = {
  // a cut along three tiles, and one more beside each
  blade: [9, (npc, t) => { npc.forceChat("Mind your feet."); E.pose(npc, "elf", "stab"); E.strike(near(npc), line(npc.getLocation(), t.getLocation(), 4), [10, 17], "slash", when(npc)); }],
  // a long draw: it glints first
  bow: [10, (npc, t) => { const to = t.getLocation(); npc.forceChat("Last warning."); E.pose(npc, "elf", "shoot"); E.graphic(at(to)(), "glint", npc.getLocation(), { height: 60 }); E.strike(at(to), [to], [13, 21], "arrows", when(npc)); }],
  dancer: [8, (npc, t) => { const to = t.getLocation(), spot = War.free(to); npc.forceChat("Up, and round, and down."); E.pose(npc, "elf", "slam"); E.strike(near(npc), E.square(to, 1), [15, 24], "leaves", { ...when(npc), warn: 4 }); E.later(4, () => { if (lives(npc) && spot.getZ() === npc.getLocation().getZ()) npc.moveTo(spot); }); }],
  mage: [9, (npc, t) => { const to = t.getLocation(); npc.forceChat("Hold still. It's only light."); E.pose(npc, "elf", "invoke"); E.strike(at(to), [to, E.beside(to, 1, 0), E.beside(to, -1, 0), E.beside(to, 0, 1), E.beside(to, 0, -1)], [11, 18], "moonbeam", when(npc)); }],
  // three arrows, one behind the other: wherever you go next
  night: [10, (npc, t) => { npc.forceChat("Run, then."); E.pose(npc, "elf", "shoot"); for (const k of [0, 2, 4]) E.later(k, () => { if (lives(npc) && E.alive(t)) { const to = t.getLocation(); E.strike(at(to), [to], [8, 14], "arrows", when(npc)); } }); }],
  // the circle lies there first. It bites twice
  weaver: [11, (npc, t) => { const to = t.getLocation(), tiles = E.square(to, 2).filter((l) => E.apart(l, to) !== 1); npc.forceChat("Three threads. That's all it takes."); E.pose(npc, "elf", "slam"); for (const l of tiles) E.graphic(at(to)(), "web", l); E.strike(at(to), tiles, [13, 21], "thorns", { ...when(npc), warn: 4 }); E.later(4, () => { if (lives(npc)) E.strike(at(to), E.square(to, 1), [13, 21], "moonbeam", when(npc)); }); }],
  moth: [9, (npc, t) => { npc.forceChat("*opens its eyes*"); E.strike(near(npc), E.square(t.getLocation(), 1).filter((l) => Math.random() < .6 || E.apart(l, t.getLocation()) === 0), [6, 12], "petals", when(npc)); }],
  lynx: [8, (npc, t) => { npc.forceChat("*crouches*"); const row = line(npc.getLocation(), t.getLocation(), 5); E.pose(npc, "briarlynx", "rear"); E.strike(near(npc), row, [10, 17], "slash", when(npc)); }],
  root: [10, (npc) => { npc.forceChat("*lifts both arms*"); E.pose(npc, "rootwalker", "slam"); E.strike(near(npc), E.square(npc.getLocation(), 3).filter((l) => E.apart(l, npc.getLocation()) > 0), [15, 24], "thorns", { ...when(npc), warn: 4 }); E.later(4, () => { if (lives(npc)) E.shake(near(npc, 8)(), 3); }); }],
};
function fight() {
  for (const { key, npc, range } of places) { if (range && lives(npc) && !targetOf(npc)) { const p = nearest(npc, range); if (p && !p.getCombat().getTarget() && !p.getCombat().getAttacker()) npc.getCombat().attack(p); } act(key, npc); }
  for (const f of War.all) act(f.kind, f.npc);
}
function act(key, npc) { if (!lives(npc)) return; const target = targetOf(npc); npc.__turn ??= 5; if (!target || E.apart(target.getLocation(), npc.getLocation()) > 12 || --npc.__turn > 0) return; npc.__turn = SPECIALS[key][0]; SPECIALS[key][1](npc, target); }
function tick() { tend(); if (S.everybody().length) fight(); }
module.exports = { SPAWNS, DROPS, TOGETHER, SPECIALS, places, line, roll, spoils, addDrops, setTogether, spawn, tick };
