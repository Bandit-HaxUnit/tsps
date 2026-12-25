// From server/: node --test tests/sundered-god.test.cjs (after yarn build).
//
// The Sundered God played from its first word to its last by players who only do what one could: they see a warning a
// tick after it shows, then walk, pray, attack and click tears. Supplied: levels, gear, prayer points, and food (back
// to full below 75 hitpoints, counted). So this says whether every phase can be reached, dodged and beaten.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { bossVisit } = require("./helpers/boss-visit.cjs");
const { fightOf, fights } = require("../plugins/bosses/sundered/Fight.SunderedGod");
const { TILES, HEART_TILES, sectorOf } = require("../plugins/bosses/sundered/Arena.SunderedGod");

const GEAR = ["Osmumten's fang", "Dragon defender", "Bandos chestplate", "Bandos tassets", "Amulet of fury", "Primordial boots", "Ferocious gloves", "Neitiznot faceguard", "Infernal cape"];
const REACTION = 1;

async function visit(t) { const v = await bossVisit(t, { at: [3222, 3218], equipment: GEAR, running: true }); v.survives = false; return v; }
function command(v, text) { v.PM.emitCommand?.({ player: v.player, raw: text, base: "sundered", parts: text.split(" "), handled: false }) ?? assert.fail("no emitCommand"); }

/** What is about to be hit, as the fight shows it. */
function watch(fight) {
  const seen = [], warn = fight.warn.bind(fight), mark = fight.arena.mark.bind(fight.arena);
  fight.warn = (place, tiles, ticks, graphic) => { seen.push({ place, tiles: new Set(tiles.map((t) => `${t.dx},${t.dy}`)), at: fight.clock + ticks, from: fight.clock, what: graphic === null ? "star" : graphic ?? "danger" }); return warn(place, tiles, ticks, graphic); };
  fight.arena.mark = (place, sectors, kind, ticks) => { seen.push({ place, sectors: [...sectors], kind, at: fight.clock + ticks, from: fight.clock, what: kind }); return mark(place, sectors, kind, ticks); };
  return seen;
}

/** One tick of somebody playing. */
function play(fight, seen, { player, click, walk, pray }, log) {
  const now = fight.clock, here = fight.arena.whereIs(player); if (!here) return;
  const hitpoints = player.getHitpoints();
  if (hitpoints < log.last) log.hits.push(`${now} ${fight.inHeart ? "heart" : fight.mode} ${here.place} ${here.dx},${here.dy} -${log.last - hitpoints} ${seen.filter((h) => Math.abs(h.at - now) <= 1).map((h) => h.what).join("+")}`);
  if (hitpoints > 0 && hitpoints < 75) { player.setHitpoints(99); log.food++; }
  log.last = player.getHitpoints();
  if (fight.style !== log.style) { log.style = fight.style; log.styleAt = now; }
  if (now >= log.styleAt + REACTION) pray(log.style);
  const live = seen.filter((h) => h.at >= now && h.from <= now - REACTION && h.place === here.place), doom = live.filter((h) => h.kind === "doom"), safe = live.find((h) => h.kind === "safe");
  const tiles = here.place === "heart" ? HEART_TILES.filter((t) => t.r < fight.arena.heartRim) : TILES.filter((t) => fight.arena.has(here.place, t.sector));
  const sector = here.place === "heart" ? -1 : sectorOf(here.dx, here.dy), far = (t) => Math.max(Math.abs(t.dx - here.dx), Math.abs(t.dy - here.dy));
  const bad = (t) => live.some((h) => h.tiles?.has(`${t.dx},${t.dy}`)) || doom.some((h) => h.sectors.includes(t.sector)) || Boolean(safe && !safe.sectors.includes(t.sector));
  const ending = doom.find((h) => h.at - h.from === 8);
  if (ending) {
    const tear = fight.arena.rifts.map((object) => ({ object, ...fight.arena.whereIs(object) })).filter((r) => r.place === here.place).sort((a, b) => far(a) - far(b))[0];
    if (tear && now > log.clicked + 2) { click.object(tear.object.getId(), tear.object.getLocation(), "Cross"); log.clicked = now; }
  } else if (bad({ dx: here.dx, dy: here.dy, sector })) {
    const to = tiles.filter((t) => !bad(t)).sort((a, b) => far(a) - far(b) || a.r - b.r)[0];
    if (to) walk(fight.arena.tile(here.place, to)); else { log.nowhere++; log.stuck.push(`${now} ${fight.inHeart ? "heart" : fight.mode} ${here.place} ${here.dx},${here.dy} floor ${tiles.length}: ${live.map((h) => `${h.what} ${h.from}-${h.at} ${h.tiles?.size ?? h.sectors}`).join("; ")}`); }
  } else if (here.r <= 4.3 || !live.some((h) => h.what !== "star")) {          // out of it: stay out until it is over
    const piece = [...fight.shards.keys()].filter((n) => !n.__sunderedDead).sort((a, b) => far(fight.arena.whereIs(a)) - far(fight.arena.whereIs(b)))[0];
    const target = piece ?? (fight.immune ? null : fight.heart ?? fight.gods[here.place]);
    if (target && player.getCombat().getTarget() !== target) click.npc(target, "Attack");
  }
}
const hands = (v) => ({
  player: v.player, pray: (style) => { v.pray(v.core.PrayerHandler.PROTECT_FROM_MAGIC, style === "magic"); v.pray(v.core.PrayerHandler.PROTECT_FROM_MISSILES, style === "ranged"); },
  click: { npc: v.clickNpc, object: v.clickObject },
  walk: (tile) => { v.player.getCombat().reset(); v.core.PathFinder.calculateWalkRoute(v.player, tile.x, tile.y); },
});
const diary = () => ({ hits: [], stuck: [], food: 0, nowhere: 0, last: 99, style: "", styleAt: 0, clicked: -9 });

function fightOn(v, limit = 1500, friend = null) {
  const fight = fightOf(v.player); assert.ok(fight, "the fight has begun");
  const seen = watch(fight), log = diary(), me = hands(v), story = []; let now = "";
  if (friend) { const theirs = diary(), them = hands(friend); friend.player.getSession().setTurnPacketProcessor(() => play(fight, seen, them, theirs)); }
  for (let i = 0; i < limit && !fight.over && !fight.ended; i++) {
    v.tick(() => play(fight, seen, me, log));
    const state = `${fight.inHeart ? "heart" : fight.rebuild ? "rebuild" : fight.mode} lost=${fight.lost}`; if (state !== now) { now = state; story.push(`${fight.clock}: ${state} ${fight.health}`); }
  }
  if (process.env.SUNDERED_LOG) console.log(JSON.stringify({ story, ...log, clock: fight.clock }, null, 1));
  return { fight, log, story };
}

test("one player can take it from its first word to its last", async (t) => {
  const v = await visit(t);
  command(v, "sundered");
  const { fight, log, story } = fightOn(v);
  assert.equal(fight.over, true, `beaten: ${story.join(" | ")}`);
  for (const phase of ["rebuild", "worlds", "crumble", "heart"]) assert.ok(story.some((s) => s.includes(phase)), `${phase} happened`);
  assert.deepEqual(log.stuck, [], "there was always somewhere to stand");
  v.until(() => v.messages.some((m) => m.includes("is no more")), 30, "it says so");
  assert.ok(v.messages.some((m) => m.includes("Fight duration")));
  fight.leave(v.player); v.ticks(2);
  assert.equal(fights.size, 0, "nothing is left running");
  assert.equal(v.core.World.getNpcs().search?.((n) => n?.__sundered) ?? null, null, "nor standing");
});

test("a second player joins by name, makes it harder, and both see it through", async (t) => {
  const v = await visit(t), friend = await visit(t);
  command(v, "sundered"); v.ticks(2); command(friend, `sundered ${v.player.getUsername()}`);
  assert.equal(fightOf(friend.player), fightOf(v.player));
  assert.equal(fightOf(v.player).maximum, 2720);
  const { fight, story } = fightOn(v, 1500, friend);
  assert.equal(fight.over, true, `beaten: ${story.join(" | ")}`); assert.equal(fight.players.length, 2);
  v.until(() => friend.messages.some((m) => m.includes("is no more")), 30, "both are told");
  fight.leave(v.player); assert.equal(fights.size, 1, "it stays for the other"); fight.leave(friend.player); v.ticks(2); assert.equal(fights.size, 0);
});

test("dying costs nothing but the fight; the other player goes on", async (t) => {
  const v = await visit(t), friend = await visit(t), worn = () => v.player.getEquipment().getItems().filter((i) => i?.getId() > 0).length, before = worn();
  command(v, "sundered"); v.ticks(1); command(friend, `sundered ${v.player.getUsername()}`); v.ticks(12); friend.survives = true;
  const fight = fightOf(v.player); v.player.setHitpoints(1);
  for (let i = 0; i < 40 && fightOf(v.player); i++) { friend.player.setHitpoints(99); v.tick(); if (fightOf(v.player) && v.player.getHitpoints() > 1) v.player.setHitpoints(1); }
  v.ticks(4);
  assert.equal(fightOf(v.player), null, "out of it"); assert.equal(worn(), before, "with everything they wore");
  assert.equal(v.player.getHitpoints(), 99); assert.ok(v.player.getLocation().getX() < 832 && v.player.getLocation().getY() < 4928, `outside, on Lampholm: ${v.player.getLocation()}`);
  assert.deepEqual(fight.players, [friend.player]); fight.leave(friend.player); v.ticks(2); assert.equal(fights.size, 0);
});

test("every practice phase starts where it says, and teleporting out ends the fight", async (t) => {
  for (const [phase, share] of [[2, 0.75], [3, 0.74], [4, 0.4], [5, 0.39], [6, 0.12]]) {
    const v = await visit(t); command(v, `sundered ${phase}`); const fight = fightOf(v.player); v.survives = true; v.ticks(16);
    assert.equal(fight.health, Math.round(1600 * share), `phase ${phase}`);
    v.ticks(20); v.player.moveTo(new v.core.Location(3222, 3218, 0)); v.ticks(3); assert.equal(fights.size, 0, `phase ${phase} ended`);
  }
});
