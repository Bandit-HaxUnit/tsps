"use strict";

/**
 * What lives round Yulemourne, what it can do besides hit, and what it drops. Snowmen only move while nobody looks at them; the
 * toys in the workshop lie still until somebody comes close; at midnight what sings in the square has no face, and the starved
 * reindeer come home to an empty trough.
 */
const S = require("./Shared.Yulemourne");
const E = require("./Effects.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");
const Ice = require("./Ice.Yulemourne");
const { NPC } = S;

/** [creature, wander, range at which it comes for you (0: only when hit), ...tiles] */
const SPAWNS = [
  ["y_snowman", 0, 11, [128, 44], [134, 48], [140, 42], [146, 47], [137, 53], [58, 66], [54, 62], [62, 64]],
  ["y_nutcracker", 4, 0, [106, 50], [109, 47], [116, 48], [118, 53]], ["y_gingerbrute", 4, 0, [110, 45], [118, 44]],
  ["y_reindeer_starved", 6, 0, [131, 40], [143, 51], [150, 43], [38, 66]],
  ["y_caller", 3, 5, [42, 57], [46, 60], [38, 52]],
  ["y_toy_doll", 0, 2, [109, 109]], ["y_toy_bear", 0, 2, [114, 108], [107, 106]], ["y_toy_jack", 0, 2, [116, 109]],
];
const NIGHTLY = [["y_caller", 0, 0, [90, 79], [92, 79], [94, 79], [47, 104]], ["y_caller", 5, 0, [86, 90], [99, 91]], ["y_reindeer_starved", 2, 0, [48, 79], [51, 79], [45, 78]]];
const UNDER_ICE = [150, 84], HUNTER = [47, 47], AGAIN = 60, HUNTER_AGAIN = 150;   // ticks until one that died is back

const COINS = 995, BONES = 526, BIG = 532;
/** Drops: `always`, then one of `main` by weight (null is nothing), and `rare` at one in so many. [item, least, most, weight] */
const TOY = { always: [], main: [[688, 1, 4, 4], [1759, 1, 3, 3], [COINS, 10, 90, 3], [1734, 2, 10, 2], [7763, 1, 1, 0.5], [7759, 1, 1, 0.5], [1623, 1, 1, 0.3]] };
const DROPS = {
  y_toy_doll: TOY, y_toy_bear: TOY, y_toy_jack: TOY,
  y_snowman: { always: [], main: [[555, 20, 60, 4], [453, 1, 3, 4], [COINS, 40, 220, 4], [6857, 1, 1, 0.5], [6856, 1, 1, 0.5], [1621, 1, 1, 0.8], [564, 4, 12, 2]] },
  y_nutcracker: { always: [], main: [[COINS, 80, 400, 5], [8778, 1, 3, 3], [2353, 1, 2, 2], [1299, 1, 1, 1], [688, 2, 6, 1], [1619, 1, 1, 0.8], [562, 8, 20, 2]] },
  y_gingerbrute: { always: [], main: [[COINS, 200, 900, 5], [1973, 2, 6, 3], [1897, 1, 2, 3], [24437, 1, 1, 0.3], [1617, 1, 1, 0.5], [2359, 1, 2, 2], [561, 8, 22, 2], [560, 6, 16, 1]] },
  y_reindeer_starved: { always: [BIG], main: [[COINS, 60, 300, 4], [6814, 1, 2, 3], [2132, 1, 2, 1], [1621, 1, 1, 1], [561, 4, 12, 2]] },
  y_caller: { always: [BONES], main: [[36, 1, 4, 3], [COINS, 120, 500, 4], [560, 6, 18, 3], [562, 10, 30, 3], [565, 4, 10, 2], [207, 1, 1, 1], [1617, 1, 1, 0.4]] },
  y_lakething: { always: [], main: [[COINS, 500, 2200, 5], [384, 2, 6, 3], [555, 60, 150, 2], [565, 10, 30, 2], [1617, 1, 1, 1], [3024, 1, 1, 1], [5295, 1, 1, 0.8]], rare: [[128, 6735]] },
  y_hunter: { always: [BIG], main: [[COINS, 4000, 15000, 4], [560, 60, 140, 3], [565, 40, 100, 3], [384, 8, 24, 2], [1514, 20, 50, 2], [1632, 1, 1, 1], [5295, 1, 2, 1]], rare: [[50, 11840], [60, 6737], [60, 6733]] },
  y_yule: { always: [BIG], main: [[COINS, 20000, 60000, 4], [560, 150, 350, 3], [565, 120, 280, 3], [384, 30, 80, 2], [1514, 60, 140, 2], [452, 4, 10, 2], [1632, 2, 4, 1], [5295, 3, 6, 2], [5300, 2, 4, 2], [2363, 3, 8, 1]], rare: [[20, 50710], [20, 50711], [50, 50712]] },
};
DROPS.y_yule_night = DROPS.y_yule;
function roll(table) {
  const out = table.always.map((itemId) => ({ itemId, amount: 1, noted: false }));
  let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0);
  const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0];
  if (row[0] !== null) out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false });
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false });
  return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[key], table]));
/** What is let out of a basket or a sack in a fight has nothing on it. */
function addDrops({ npcId, npc, drops }) { const table = TABLES.get(npcId); if (table && !npc?.__yulemourneCalled) drops.push(...roll(table)); }

// ---------------------------------------------------------------- coming and going
/** One place something lives: { key, tile, wander, range, nightly, again, npc, due }. */
const places = [];
let clock = 0;
const lives = (npc) => Boolean(npc) && npc.isRegistered?.() !== false && npc.getHitpoints() > 0;
const isToy = (key) => key.startsWith("y_toy_");
function put(place) {
  place.npc = S.api().spawnNpc({ id: NPC[place.key], x: place.tile.getX(), y: place.tile.getY(), z: 0, wanderRadius: place.wander });
  if (place.npc) { place.npc.__skipDefaultRespawn = true; place.npc.__turn = S.random(4, 9); if (isToy(place.key)) sleep(place); }
  place.due = null;
}
function take(place) { if (place.npc) S.api().removeNpc(place.npc); place.npc = null; place.due = null; }
function tend() {
  clock++;
  for (const place of places) {
    if (place.npc && !lives(place.npc) && place.due === null && clock > 5) place.due = clock + place.again;
    if (place.due !== null && clock >= place.due && (!place.nightly || Midnight.isNight())) put(place);
  }
}
function onHour(hour) { for (const place of places) if (place.nightly) { if (hour === "night") put(place); else take(place); } }
function spawn() {
  const add = (nightly) => ([key, wander, range, ...tiles]) => { for (const t of tiles) places.push({ key, wander, range, tile: S.at(...t), nightly, again: AGAIN, npc: null, due: null }); };
  SPAWNS.forEach(add(false)); NIGHTLY.forEach(add(true));
  places.push({ key: "y_lakething", wander: 0, range: 5, tile: S.at(...UNDER_ICE), again: 100, npc: null, due: null }, { key: "y_hunter", wander: 3, range: 6, tile: S.at(...HUNTER), again: HUNTER_AGAIN, npc: null, due: null });
  for (const place of places) if (!place.nightly || Midnight.isNight()) put(place);
  Midnight.onChange(onHour);
}
/** Something let loose in a fight: it goes for `target`, drops nothing, and is gone after a while. */
function call(key, tile, target, ticks = 120) {
  const npc = S.api().spawnNpc({ id: NPC[key], x: tile.getX(), y: tile.getY(), z: 0, wanderRadius: 3 }); if (!npc) return null;
  npc.__skipDefaultRespawn = true; npc.__yulemourneCalled = true;
  if (target) E.later(2, () => { if (lives(npc) && E.alive(target)) npc.getCombat().attack(target); });
  if (ticks) E.later(ticks, () => S.api().removeNpc(npc));
  return npc;
}

// ---------------------------------------------------------------- the ones that wait
const targetOf = (npc) => { const t = npc.getCombat().getTarget(); return t?.isPlayer?.() && E.alive(t) ? t : null; };
const nearest = (npc, range) => E.around(npc.getLocation(), range).sort((a, b) => E.apart(a.getLocation(), npc.getLocation()) - E.apart(b.getLocation(), npc.getLocation()))[0];
/** Whether somebody's face is turned towards a tile: within about sixty degrees of where they look. */
function looksAt(player, location) {
  const l = player.getLocation(), dx = location.getX() - l.getX(), dy = location.getY() - l.getY(), way = player.getFacingDirection(), length = Math.hypot(dx, dy) * Math.hypot(way.getX(), way.getY());
  return length === 0 || (dx * way.getX() + dy * way.getY()) / length > 0.5;
}
function snowman(place) {
  const { npc } = place, watchers = E.around(npc.getLocation(), 15), seen = watchers.some((p) => looksAt(p, npc.getLocation())), target = targetOf(npc) ?? nearest(npc, place.range);
  if (!target) { npc.setScriptedMovement(false); return; }
  const close = E.apart(npc.getLocation(), target.getLocation()) <= 1;
  if (seen && !close) { npc.setScriptedMovement(true); npc.getMovementQueue().reset(); npc.__stood = true; return; }
  npc.setScriptedMovement(false);
  if (npc.__stood && !close) { npc.__stood = false; if (Math.random() < 0.3) target.sendMessage("Behind you, something heavy settles into the snow."); }
  if (!targetOf(npc)) npc.getCombat().attack(target);
}
function sleep(place) { place.asleep = true; place.rest = 0; place.npc.setScriptedMovement(true); place.npc.setFlag("combat:no-retaliate"); }
const WAKES = ["Up?", "Is it morning?", "Pick me up.", "Is it my turn?", "Marta?", "You're warm.", "Are you new?"];
function toy(place) {
  const { npc } = place;
  if (place.asleep) {
    if (--place.rest <= 0) { E.pose(npc, "losttoy", "rear"); place.rest = 12; }
    const near = nearest(npc, place.range) ?? targetOf(npc); if (!near && npc.getHitpoints() >= npc.getMaxHitpoints()) return;
    place.asleep = false; place.alone = 0; E.pose(npc, "losttoy", "peck"); npc.forceChat(S.pick(WAKES)); npc.removeFlag("combat:no-retaliate");
    E.later(3, () => { if (!lives(npc)) return; npc.setScriptedMovement(false); const target = nearest(npc, 6); if (target) npc.getCombat().attack(target); });
    return;
  }
  if (targetOf(npc) || nearest(npc, 5)) place.alone = 0; else if (++place.alone > 12 && E.apart(npc.getLocation(), place.tile) > 0) { npc.moveTo(place.tile); } else if (place.alone > 14) sleep(place);
}

// ---------------------------------------------------------------- what they can do
const near = (npc, range) => () => E.around(npc.getLocation(), range);
/** The tiles in a line from an npc through a tile, `length` long. */
function line(npc, to, length) {
  const c = npc.getSize() > 1 ? E.beside(npc.getLocation(), 1, 1) : npc.getLocation(), dx = to.getX() - c.getX(), dy = to.getY() - c.getY(), d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, out = [];
  for (let k = 1; k <= length; k++) out.push(E.beside(c, Math.round(dx * k / d), Math.round(dy * k / d)));
  return out;
}
const wide = (tiles, dx, dy) => [...new Map(tiles.flatMap((t) => [t, E.beside(t, dx, dy)]).map((t) => [`${t.getX()},${t.getY()}`, t])).values()];
/** creature: [ticks between, what it does to its target]. Ground is always marked first. */
const SPECIALS = {
  // the jaw comes down where you stand
  y_nutcracker: [9, (npc, target) => { npc.forceChat(S.pick(["*creak*", "LEFT. RIGHT.", "*crack*"])); E.pose(npc, "nutcracker", "swing"); E.strike(near(npc, 14), [target.getLocation()], [10, 17], "teeth", { still: () => lives(npc) }); }],
  y_gingerbrute: [11, (npc, target) => { npc.forceChat(S.pick(["Hot. Hot. HOT.", "Mama?", "Too long. TOO LONG."])); E.pose(npc, "gingerbrute", "slam"); E.strike(near(npc, 14), E.square(target.getLocation(), 1), [12, 20], "snowburst", { still: () => lives(npc) }); E.later(3, () => { if (lives(npc)) E.shake(near(npc, 10)(), 3); }); }],
  // it puts its head down and runs
  y_reindeer_starved: [10, (npc, target) => {
    const tiles = line(npc, target.getLocation(), 5); E.pose(npc, "reindeer", "ram");
    E.strike(near(npc, 14), tiles, [9, 16], "chill", { still: () => lives(npc), then: (p) => p.sendMessage("The antlers go through you like winter.") });
  }],
  // your name, sung: Protect from Magic keeps it out, and nothing keeps it out of your prayers
  y_caller: [10, (npc, target) => {
    E.pose(npc, "gaunt", "cast"); npc.forceChat(`~ ${target.getUsername()}, ${target.getUsername()}, fare you well ~`);
    E.shoot(npc, target, "note", (p) => { if (E.praying(p, "PROTECT_FROM_MAGIC")) { p.sendMessage("The verse with your name in it goes past you."); return; } E.hurt(p, S.random(8, 15)); const skills = p.getSkillManager(), { Skill } = S.core(); skills.setCurrentLevel(Skill.PRAYER, Math.max(0, skills.getCurrentLevel(Skill.PRAYER) - 8), true); E.graphic(E.around(p.getLocation(), 14), "name", p.getLocation()); });
  }],
  // both hands come down, and the ice with them
  y_lakething: [9, (npc, target) => {
    const at = target.getLocation(), tiles = E.square(at, 1); E.pose(npc, "lakething", "slam"); npc.forceChat(S.pick(["The lights...", "Open. Open.", "I can hear them singing."]));
    E.strike(near(npc, 16), tiles, [14, 24], "splash", { still: () => lives(npc) }); E.later(4, () => { if (lives(npc)) for (const t of tiles) if (Math.random() < 0.45) Ice.wear(t); });
  }],
  /** The Hunter: a thrown spear down a line, then a whistle and a leap onto wherever you were. Half way it opens its basket. */
  y_hunter: [7, (npc, target) => {
    npc.__move = ((npc.__move ?? 0) + 1) % 3;
    if (!npc.__basket && npc.getHitpoints() < npc.getMaxHitpoints() / 2) { npc.__basket = true; npc.forceChat("*tips out the basket*"); E.pose(npc, "hunter", "invoke"); for (const [key, dx] of [["y_toy_doll", -2], ["y_toy_jack", 3]]) { const t = E.beside(npc.getLocation(), dx, 0); if (!S.core().RegionManager.blocked(t, null)) { E.graphic(near(npc, 14)(), "snowburst", t); call(key, t, target); } } return; }
    if (npc.__move === 0) {
      npc.forceChat("*whistles*"); E.pose(npc, "hunter", "slam"); const at = target.getLocation();
      E.strike(near(npc, 16), E.square(at, 1), [18, 30], "snowburst", { still: () => lives(npc) });
      E.later(3, () => { if (!lives(npc)) return; const to = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, b]) => E.beside(at, a, b)).find((t) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => !S.core().RegionManager.blocked(E.beside(t, a, b), null))); if (to) npc.moveTo(to); E.shake(near(npc, 10)(), 4); if (E.alive(target)) npc.getCombat().attack(target); });
    } else if (npc.__move === 1) {
      E.pose(npc, "hunter", "stab"); npc.forceChat(S.pick(["RUN.", "On the list.", "Never late."])); const tiles = line(npc, target.getLocation(), 9), along = Math.abs(target.getLocation().getX() - npc.getLocation().getX()) > Math.abs(target.getLocation().getY() - npc.getLocation().getY());
      E.strike(near(npc, 16), wide(tiles, along ? 0 : 1, along ? 1 : 0), [20, 32], "icicle", { still: () => lives(npc) });
    } else if (E.apart(npc.getLocation(), target.getLocation()) > 2) { npc.forceChat("*rattles the chain*"); target.sendMessage("The chain is round your legs, and it is short."); S.core().CombatFactory.freezeTicks(target, 5); E.hurt(target, S.random(3, 7)); }
  }],
};
function fight() {
  for (const place of places) {
    const { key, npc } = place; if (!lives(npc)) continue;
    if (key === "y_snowman") { snowman(place); continue; }
    if (isToy(key)) { toy(place); continue; }
    if (place.range && !targetOf(npc)) { const p = nearest(npc, place.range); if (p) npc.getCombat().attack(p); }
    const special = SPECIALS[key], target = targetOf(npc); if (!special || !target || E.apart(target.getLocation(), npc.getLocation()) > 12) continue;
    if (--npc.__turn > 0) continue;
    npc.__turn = special[0]; special[1](npc, target);
  }
}
function tick() { tend(); fight(); }

module.exports = { SPAWNS, NIGHTLY, UNDER_ICE, HUNTER, DROPS, SPECIALS, places, lives, looksAt, roll, addDrops, call, spawn, tick };
