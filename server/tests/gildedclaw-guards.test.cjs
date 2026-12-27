"use strict";
// The guards of the Gilded Claw and what they see, without the game: light is sight, a power cut ends, and an excuse fits a room.
const { test } = require("node:test"), assert = require("node:assert"), D = "../plugins/areas/gildedclaw/";
const S = require(`${D}Shared.GildedClaw`), R = require(`${D}Rules.GildedClaw`), Guards = require(`${D}Guards.GildedClaw`), Speak = require(`${D}Speak.GildedClaw`);
/** A guard at a tile, looking along `way`; wall: whether something stands between two tiles. */
function guard(tile, way, { wall = () => false, dark = 0, clock = 10 } = {}) {
  const queue = { setScriptedRun() { return this; }, reset() { return this; } }, npc = { said: [], getLocation: () => ({ getX: () => S.JOB.x + tile[0], getY: () => S.JOB.y + tile[1] }), getMovementQueue: () => queue, setPositionToFace() {}, forceChat(t) { this.said.push(t); } };
  const heist = { clock, dark, hunting: false, make: () => npc, clear: (a, b) => !wall(a, b) }, g = new Guards.Guard(heist, "west", "gc_guard", tile); g.way = g.look = way; S.bind({ core: { Location: class { constructor(x, y) { this.x = x; this.y = y; } } } }); return g;
}
test("the lit tiles are the seen ones: ahead of the guard, not behind, and never through a wall", () => {
  const g = guard([68, 95], [1, 0], { wall: (a, b) => (a[1] >= 94) !== (b[1] >= 94) || (a[1] <= 97) !== (b[1] <= 97) }), lit = g.lit(); assert.ok(lit.length > 15);
  for (const [x, y, d] of lit) { assert.ok(g.sees([x, y])); assert.ok(y >= 94 && y <= 97, `light through the wall at ${x},${y}`); assert.ok(d <= Guards.SIGHT); }
  for (let x = 60; x < 80; x++) for (let y = 88; y < 104; y++) if (R.roomAt(x, y) !== "outside" && g.sees([x, y])) assert.ok(lit.some(([a, b]) => a === x && b === y), `seen in the dark at ${x},${y}`);
  assert.ok(g.sees([74, 95])); assert.ok(!g.sees([64, 95])); g.state = "charmed"; assert.equal(g.lit().length, 0);
});
test("in a power cut they see three tiles, and afterwards as far as before", () => { assert.ok(guard([68, 95], [1, 0]).sees([74, 95])); assert.ok(!guard([68, 95], [1, 0], { dark: 20 }).sees([74, 95])); assert.ok(guard([68, 95], [1, 0], { dark: 5 }).sees([74, 95]), "still blind when the lamps are back"); });
test("whoever is noticed is stared at, and then somebody comes to look", () => { const g = guard([68, 95], [1, 0]); g.walk = () => {}; g.stare([72, 95]); assert.equal(g.state, "stare"); g.heist.clock += Guards.STARE; g.tick(); assert.equal(g.state, "check"); assert.deepEqual(g.goal, [72, 95]); });
test("no excuse fits everywhere, most rooms have one, and no room has two; with too many bags there is none", () => {
  const all = Object.keys(R.PLACE.rooms).concat("vaults2"); for (const list of [Speak.EXCUSES, Speak.BAGS]) for (const room of all) assert.ok(Object.values(list).filter(([, rooms]) => rooms.includes(room)).length <= 1, room);
  for (const [, rooms] of [...Object.values(Speak.EXCUSES), ...Object.values(Speak.BAGS)]) for (const room of rooms) assert.ok(all.includes(room), room); for (const room of ["kitchen", "west", "backstage", "east", "vaults", "counting", "rollers"]) assert.ok(Speak.fits(room), room);
  assert.equal(Speak.fits("kitchen"), "cook"); assert.equal(Speak.fits("laundry", 2), "towels"); assert.equal(Speak.fits("vaults", 1), null); assert.equal(Speak.fits("laundry", Speak.MOST + 1), null);
});
test("every effect that is shown is there", () => {
  const fs = require("node:fs"), path = require("node:path"), dir = path.join(__dirname, D), { assets } = require("../data/definitions/custom-definitions.json"), there = new Set(assets.filter((a) => a.kind === "graphic").map((a) => a.name)), shown = new Set(["lit", "red"].flatMap((k) => ["near", "mid", "far"].map((d) => `${k}_${d}`)));
  for (const file of fs.readdirSync(dir).filter((f) => /\.GildedClaw\.js$/.test(f))) { const text = fs.readFileSync(path.join(dir, file), "utf8"); for (const [, call] of text.matchAll(/(?:E\.graphic|E\.wear|\bgraphic|\bwear)\(((?:[^;])*?)(?:, S\.|\);)/g)) for (const [, name] of call.replace(/=== "\w+"/g, "").replace(/`[^`]*`/g, "").replace(/\$\{[^}]*\}|d <= \d \? "\w+" : /g, "").matchAll(/"([a-z_]+)"/g)) if (!["near", "mid", "far"].includes(name)) shown.add(name); }
  assert.ok(shown.has("splash") && shown.has("bang") && shown.size > 14, [...shown].join(" ")); for (const name of shown) assert.ok(there.has(`gildedclaw_${name}`), `no effect called ${name}`);
});
