"use strict";
// Sanctevere's story, its people and its rooms, without a server: who knows what, who is missing, what each ending gives, and that nothing gets stuck.
const assert = require("node:assert/strict"), test = require("node:test");
const D = "../plugins/areas/sanctevere/", S = require(`${D}Shared.Sanctevere`), Story = require(`${D}Story.Sanctevere`), People = require(`${D}People.Sanctevere`), Under = require(`${D}Under.Sanctevere`), Creatures = require(`${D}Creatures.Sanctevere`), Endings = require(`${D}Endings.Sanctevere`), Services = require(`${D}Services.Sanctevere`), SPOKEN = require(`${D}spoken.json`), Ansgar = require(`${D}Ansgar.Sanctevere`), First = require(`${D}First.Sanctevere`);
class Location { constructor(x, y, z = 0) { Object.assign(this, { x, y, z }); } getX() { return this.x; } getY() { return this.y; } getZ() { return this.z; } }
class Item { constructor(id, amount) { Object.assign(this, { id, amount }); } }
S.bind({ core: { Location, Item, World: { getPlayers: () => [] } } });
function person() { const kept = {}, bag = []; return { bag, said: [], getAttribute: (k) => kept[k], setAttribute: (k, v) => { kept[k] = v; }, sendMessage(t) { this.said.push(t); }, moveTo(l) { this.at = l; }, getInventory: () => ({ getFreeSlots: () => 20, add: (i) => bag.push([i.id, i.amount]), contains: (id) => bag.some(([b]) => b === id) }), getEquipment: () => null }; }

test("three proofs are enough, and the gardener gives the key for them and not before", () => {
  const p = person(), key = () => People.topicsFor(p, "fennick").find(([l]) => l === "I need to get into the crypts."); Story.learn(p, "candles"); Story.learn(p, "faces"); assert.equal(key(), undefined); Story.learn(p, "roll"); assert.ok(key()); key()[2].after(p); assert.equal(Story.of(p).key, true); assert.equal(key(), undefined);
});
test("there are proofs to spare: any that hang on a person can be done without", () => { const objects = Object.values(Services.READING).map((r) => r.clue).filter(Boolean); assert.ok(new Set([...objects, "faces", "roll"]).size >= Story.ENOUGH); });
test("whoever is asked about is gone for one player only, and comes back in the end", () => {
  const p = person(), q = person(); Story.vanish(p, "tobias"); assert.ok(Story.gone(p, "tobias")); assert.ok(!Story.gone(q, "tobias")); for (const who of ["jessamy", "odile", "garrick", "isaure"]) { assert.ok(People.topicsFor(p, who).some(([l]) => /Tobias/.test(l)), who); assert.ok(People.DENY.tobias[who]); assert.ok(!People.topicsFor(q, who).some(([l]) => /Tobias/.test(l))); }
  Endings.finish(p, "expose"); assert.ok(!Story.gone(p, "tobias"));
});
test("each ending gives its own reward, is counted, and can be gone through again", () => {
  const p = person(); for (const end of Story.ENDS) { Story.change(p, { first: true }); Endings.finish(p, end); assert.equal(Story.of(p).last, end); assert.equal(Story.of(p).ends[end], 1); assert.ok(p.bag.some(([id]) => id === Endings.REWARD[end].item)); assert.ok(People.topicsFor(p, "odile").some(([l]) => /how it ended/.test(l))); Story.again(p); assert.equal(Story.of(p).last, null); assert.equal(Story.of(p).clues.length, 0); }
  assert.deepEqual(Story.of(p).ends, { expose: 1, keep: 1, seat: 1 });
});
test("the tithe comes once a day, only to whoever sits in the seat, and now and then somebody is gone who isn't needed", () => {
  const p = person(); assert.equal(Endings.tithe(p, 10, 0), false); Endings.finish(p, "seat"); assert.equal(Endings.tithe(p, 10, 0), true); assert.deepEqual(Story.of(p).taken, []); assert.equal(Endings.tithe(p, 10, 0), false);
  for (let day = 11; day < 30; day++) Endings.tithe(p, day, .1); assert.deepEqual([...Story.of(p).taken].sort(), [...Endings.TAKEN].sort()); assert.equal(Endings.tithe(p, 40, .9), true); for (const who of ["jessamy", "garrick", "odile", "isaure"]) assert.ok(!Endings.TAKEN.includes(who)); Story.again(p); assert.ok(!Story.gone(p, "fennick"));
});
test("the valves can be brought to the red line from anywhere they can stand", () => {
  for (let from = 0; from <= 12; from++) { const seen = new Set([from]), todo = [from]; while (todo.length) { const at = todo.pop(); for (const g of Under.GIVES) { const n = at + g; if (n >= 0 && n <= 12 && !seen.has(n)) { seen.add(n); todo.push(n); } } } assert.ok(seen.has(Under.LINE), `${from}`); }
});
test("every room has a door with a tile on both sides, and the tombs have one order", () => { for (const [name, d] of Object.entries(Under.DOORS)) assert.equal(d.length, 6, name); assert.deepEqual(Under.TOMBS.map((t) => t[2]).sort(), [0, 1, 2, 3, 4, 5, 6]); });
test("what is said in a fight is written down and recorded, and so is every line of the film", () => {
  const lines = require(`${D}voice/lines.json`), tour = require("node:fs").readFileSync(require.resolve(`${D}Tour.Sanctevere`), "utf8"); for (const key of [...Ansgar.SPEC.spoken, ...First.SPEC.spoken, ...[...tour.matchAll(/\{ name: "(sv[a-z]+)"/g)].map((m) => m[1])]) assert.ok(lines[key] > 0, key); for (const key of [...Ansgar.SPEC.spoken, ...First.SPEC.spoken]) assert.ok(SPOKEN[key], key);
});
test("every creature has drops and something it can do", () => { for (const [key] of [...Creatures.SPAWNS, ...Creatures.BELOW]) { assert.ok(Creatures.DROPS[key], key); assert.ok(Creatures.SPECIALS[key], key); } for (const key of ["ansgar", "azrekhan"]) assert.ok(Creatures.DROPS[key].rare.length >= 2); });
test("a boss has a move for everything in its order", () => { for (const { SPEC, boss } of [Ansgar, First]) { assert.ok(boss); assert.equal(SPEC.order.length, SPEC.parts.length + 1); } });
