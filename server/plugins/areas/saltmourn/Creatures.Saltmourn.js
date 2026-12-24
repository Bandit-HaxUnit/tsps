"use strict";

/**
 * What lives in Saltmourn, what it can do besides hit, and what it drops. Whatever stands on ground the sea covers comes out at
 * low tide and is gone by high tide, when jellyfish hang in the streets instead.
 */
const S = require("./Shared.Saltmourn");
const E = require("./Effects.Saltmourn");
const Tide = require("./Tide.Saltmourn");
const { NPC } = S;

/** [creature, wander, ...local tiles]; `under` counts from the corner of the rooms below. */
const SPAWNS = [
  ["bilge_rat", 4, [68, 93], [48, 99], [59, 103], [98, 132], [41, 91]],
  ["wreck_crab", 5, [46, 68], [42, 64], [48, 59], [40, 74], [45, 72]],
  ["wrecker", 5, [38, 146], [41, 153], [47, 149], [49, 144], [44, 143], [39, 142]],
  ["drowned_bride", 4, [48, 127], [109, 67], [114, 68]],
  ["drowned_sailor", 5, [97, 90], [88, 91], [86, 77], [95, 76], [110, 90], [103, 74], [82, 88], [102, 62]],
  ["cannon_crab", 4, [90, 47], [91, 58], [118, 56], [126, 50], [80, 57]], ["lady_crab", 4, [106, 51], [85, 49], [128, 62]],
  ["anchor_brute", 4, [122, 60], [128, 68], [78, 62]],
];
const UNDER = [["lantern_eel", 3, [56, 28], [50, 33], [46, 20], [44, 17], [45, 40], [54, 35]], ["bilge_rat", 3, [47, 44], [43, 42], [53, 52]], ["cannon_crab", 3, [48, 22], [51, 28]]];
const HANGING = [["street_jelly", [101, 90], [88, 78], [109, 90], [102, 72], [84, 90]], ["rose_jelly", [95, 90], [101, 82], [114, 90], [104, 60]]];
const SIREN = [100, 49], AGAIN = 60, SIREN_AGAIN = 150;        // ticks until one that died is back

const COINS = 995, BONES = 526, BIG = 532;
/** Drops: `always`, then one of `main` by weight (null is nothing), and `rare` at one in so many. [item, least, most, weight] */
const DROPS = {
  bilge_rat: { always: [BONES], main: [[COINS, 2, 15, 3], [1973, 1, 1, 0.5], [null, 0, 0, 3]] },
  wreck_crab: { always: [], main: [[401, 1, 3, 3], [COINS, 5, 40, 3], [407, 1, 1, 1], [411, 1, 1, 0.5], [317, 1, 3, 2]] },
  cannon_crab: { always: [], main: [[2, 5, 15, 4], [COINS, 20, 120, 3], [440, 1, 4, 2], [407, 1, 2, 1], [1623, 1, 1, 0.6]] },
  lady_crab: { always: [], main: [[COINS, 40, 200, 3], [411, 1, 2, 2], [1635, 1, 1, 1], [1621, 1, 1, 1], [960, 1, 3, 2]] },
  drowned_sailor: { always: [BONES], main: [[COINS, 20, 150, 5], [954, 1, 1, 1], [1323, 1, 1, 1], [359, 1, 1, 2], [555, 15, 40, 2], [1917, 1, 1, 1], [1621, 1, 1, 0.5]] },
  lantern_eel: { always: [], main: [[556, 30, 80, 3], [555, 30, 80, 3], [562, 5, 12, 2], [COINS, 40, 180, 3], [401, 1, 3, 1], [1619, 1, 1, 0.4]] },
  wrecker: { always: [BONES], main: [[COINS, 60, 320, 5], [1637, 1, 1, 1], [314, 10, 40, 1], [2, 5, 20, 1], [1619, 1, 1, 1], [311, 1, 1, 1], [560, 3, 9, 2]] },
  drowned_bride: { always: [BONES], main: [[560, 6, 18, 4], [565, 3, 9, 2], [1635, 1, 1, 2], [1639, 1, 1, 1], [COINS, 100, 450, 4], [207, 1, 1, 1], [1617, 1, 1, 0.3]] },
  anchor_brute: { always: [BIG], main: [[COINS, 300, 1200, 5], [2353, 1, 3, 2], [447, 2, 5, 2], [7944, 2, 6, 2], [1371, 1, 1, 0.6], [1319, 1, 1, 0.1], [1617, 1, 1, 0.8], [565, 8, 20, 2]] },
  siren: { always: [BONES], main: [[COINS, 4000, 16000, 4], [560, 60, 150, 3], [565, 40, 110, 3], [384, 8, 25, 2], [1620, 2, 5, 2], [5295, 1, 2, 1]], rare: [[40, 6575], [60, 4151], [60, 11905]] },
  osric: { always: [BIG], main: [[COINS, 10000, 35000, 4], [560, 100, 260, 3], [565, 80, 200, 3], [384, 20, 60, 2], [1514, 40, 100, 2], [454, 40, 120, 2], [1632, 1, 2, 1], [5295, 2, 4, 2], [1276, 1, 1, 1]], rare: [[24, 50700], [24, 50701], [64, 50702]] },
};
DROPS.osric_bare = DROPS.osric;
function roll(table) {
  const out = table.always.map((itemId) => ({ itemId, amount: 1, noted: false }));
  let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0);
  const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0];
  if (row[0] !== null) out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false });
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false });
  return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[key], table]));
/** The dead who are called up in a fight have nothing on them. */
function addDrops({ npcId, npc, drops }) { const table = TABLES.get(npcId); if (table && !npc?.__saltmournCalled) drops.push(...roll(table)); }

// ---------------------------------------------------------------- coming and going
/** One place something lives: { key, tile, wander, tidal, again, npc, due }. */
const places = [], hanging = [];
let clock = 0;
function put(place) {
  place.npc = S.api().spawnNpc({ id: NPC[place.key], x: place.tile.getX(), y: place.tile.getY(), z: 0, wanderRadius: place.wander });
  if (place.npc) { place.npc.__skipDefaultRespawn = true; place.npc.__saltmournTurn = S.random(4, 9); }
  place.due = null;
}
function take(place) { S.api().removeNpc(place.npc); place.npc = null; place.due = null; }
function tend() {
  clock++;
  for (const place of places) {
    if (place.npc && (place.npc.getHitpoints() <= 0 || !place.npc.isRegistered?.()) && place.due === null && clock > 5) place.due = clock + place.again;
    if (place.due !== null && clock >= place.due && (!place.tidal || Tide.isLow())) put(place);
  }
}
function onTide(phase) {
  if (phase === "high") { for (const place of places) if (place.tidal && place.npc) take(place); for (const [key, ...tiles] of HANGING) for (const t of tiles) { const npc = S.api().spawnNpc({ id: NPC[key], ...S.world(...t), wanderRadius: 0 }); if (npc) hanging.push(npc); } }
  if (phase === "fall" || phase === "low") for (const npc of hanging.splice(0)) S.api().removeNpc(npc);
  if (phase === "low") for (const place of places) if (place.tidal && !place.npc) put(place);
}
function spawn() {
  const add = (key, wander, tile, again = AGAIN) => places.push({ key, wander, tile, again, tidal: Tide.floodAt(tile) > 0, npc: null, due: null });
  for (const [key, wander, ...tiles] of SPAWNS) for (const t of tiles) add(key, wander, S.at(...t));
  for (const [key, wander, ...tiles] of UNDER) for (const t of tiles) add(key, wander, S.under(...t));
  add("siren", 0, S.at(...SIREN), SIREN_AGAIN);
  for (const place of places) if (!place.tidal || Tide.isLow()) put(place);
  Tide.onChange(onTide);
}

// ---------------------------------------------------------------- what they can do
const near = (npc, range) => () => E.around(npc.getLocation(), range);
const lives = (npc) => npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
const open = (tile) => !S.core().RegionManager.blocked(tile, null);
/** Takes somebody `steps` tiles towards something, as far as the ground lets it. */
function drag(player, to, steps) {
  const { RegionManager, Location } = S.core(); let at = player.getLocation();
  for (let k = 0; k < steps; k++) {
    const dx = Math.sign(to.getX() - at.getX()), dy = Math.sign(to.getY() - at.getY());
    if (E.apart(at, to) <= 1 || !RegionManager.canMove(at.getX(), at.getY(), at.getX() + dx, at.getY() + dy, at.getZ(), 1, 1, null)) break;
    at = new Location(at.getX() + dx, at.getY() + dy, at.getZ());
  }
  if (E.apart(at, player.getLocation()) > 0) { player.getMovementQueue().reset(); player.moveTo(at); }
}
/** creature: [ticks between, what it does to its target]. Ground is always marked first. */
const SPECIALS = {
  // it lights up, and whoever stands next to it is lit up too
  lantern_eel: [11, (npc) => {
    npc.forceChat("*crackle*"); const at = npc.getLocation().clone?.() ?? npc.getLocation();
    E.strike(near(npc, 14), E.square(at, 1), [3, 8], "spark", { still: () => lives(npc), then: (player) => { player.setRunEnergy(Math.max(0, player.getRunEnergy() - 15)); player.sendMessage("The shock goes right through your legs."); } });
  }],
  // the hooked pole reaches further than you think
  wrecker: [9, (npc, target) => {
    if (E.apart(npc.getLocation(), target.getLocation()) < 2) return;
    E.pose(npc, "gaunt", "stab"); npc.forceChat("Come here, love."); drag(target, npc.getLocation(), 4); E.hurt(target, S.random(1, 4)); target.sendMessage("The wrecker hooks you by the belt and hauls you in!");
  }],
  drowned_bride: [10, (npc, target) => {
    npc.forceChat(S.pick(["Is it morning yet?", "They're late.", "You're not him."])); const at = target.getLocation();
    E.strike(near(npc, 14), [at, E.beside(at, 1, 0), E.beside(at, -1, 0), E.beside(at, 0, 1), E.beside(at, 0, -1)], [7, 14], "chill", { still: () => lives(npc) });
  }],
  anchor_brute: [12, (npc, target) => {
    E.pose(npc, "anchorbrute", "slam"); npc.forceChat("HRRRRN"); E.strike(near(npc, 14), E.square(target.getLocation(), 1), [12, 22], "splash", { still: () => lives(npc) }); E.later(3, () => { if (lives(npc)) E.shake(near(npc, 10)(), 3); });
  }],
  /** The song: for five ticks everybody who stands still is walked to her, and whoever is beside her at the end is hers. Running away works. */
  siren: [15, (npc) => {
    const players = near(npc, 11); E.pose(npc, "siren", "invoke"); npc.forceChat("~ come in, come in ~");
    for (const p of players()) p.sendMessage("<col=2f6f78>The Siren sings, and your feet turn towards her. Run!</col>");
    for (let k = 1; k <= 5; k++) E.later(k, () => { if (!lives(npc)) return; for (const p of players()) { E.graphic(k % 2 ? [p] : [], "song", p.getLocation()); const steps = p.getMovementQueue(); if (!steps.didMoveThisCycle() && !steps.size()) drag(p, npc.getLocation(), 1); } });
    E.later(6, () => {
      if (!lives(npc)) return; E.pose(npc, "siren", "slam"); const here = players(), tiles = E.square(E.beside(npc.getLocation(), 0, 0), 2).concat(E.square(E.beside(npc.getLocation(), 1, 1), 2));
      for (const t of E.square(npc.getLocation(), 2)) E.graphic(here, "splash", t);
      for (const p of here) if (tiles.some((t) => t.getX() === p.getLocation().getX() && t.getY() === p.getLocation().getY())) { E.hurt(p, S.random(22, 34)); p.sendMessage("She has been waiting for you, and she is very strong."); }
    });
    if (!npc.__saltmournCrew && npc.getHitpoints() < npc.getMaxHitpoints() / 2) { npc.__saltmournCrew = true; crew(npc); }
  }],
};
/** Half way, she calls two of the crew. */
function crew(npc) {
  npc.forceChat("~ all hands ~");
  for (const [dx, dy] of [[-3, 2], [4, 2]]) {
    const tile = E.beside(npc.getLocation(), dx, dy); if (!open(tile)) continue;
    const sailor = S.api().spawnNpc({ id: NPC.drowned_sailor, x: tile.getX(), y: tile.getY(), z: 0, wanderRadius: 3 }); if (!sailor) continue;
    sailor.__skipDefaultRespawn = true; sailor.__saltmournCalled = true; E.graphic(near(npc, 14)(), "hands", tile);
    const target = npc.getCombat().getTarget(); if (target) E.later(1, () => { if (lives(sailor) && E.alive(target)) sailor.getCombat().attack(target); });
    E.later(120, () => S.api().removeNpc(sailor));
  }
}
function fight() {
  for (const { key, npc } of places) {
    const special = SPECIALS[key]; if (!special || !npc || !lives(npc)) continue;
    const target = npc.getCombat().getTarget(); if (!target?.isPlayer?.() || !E.alive(target) || E.apart(target.getLocation(), npc.getLocation()) > 12) continue;
    if (--npc.__saltmournTurn > 0) continue;
    npc.__saltmournTurn = special[0]; special[1](npc, target);
  }
}
function tick() { tend(); fight(); }

module.exports = { SPAWNS, UNDER, HANGING, SIREN, DROPS, SPECIALS, places, roll, addDrops, spawn, tick };
