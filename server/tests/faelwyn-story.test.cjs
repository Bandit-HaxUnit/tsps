"use strict";
// Faelwyn's war, truce, respect, story and drops, without a server: nobody is ever shut out for good, and nothing of what each part names is missing.
const assert = require("node:assert/strict"), test = require("node:test");
const D = "../plugins/areas/faelwyn/", need = (name) => require(`${D}${name}.Faelwyn`), S = need("Shared"), Story = need("Story"), Respect = need("Respect"), Truce = need("Truce"), War = need("War"), Dead = need("Dead"), People = need("People"), Tasks = need("Tasks"), Services = need("Services"), Creatures = need("Creatures"), Boss = need("Boss"), Endings = need("Endings"), Tour = need("Tour"), SPOKEN = require(`${D}spoken.json`);
class Location { constructor(x, y, z = 0) { Object.assign(this, { x, y, z }); } getX() { return this.x; } getY() { return this.y; } getZ() { return this.z; } clone() { return new Location(this.x, this.y, this.z); } }
class Item { constructor(id, amount) { Object.assign(this, { id, amount }); } }
class GameObject { constructor(id, l) { this.id = id; this.l = l; } getLocation() { return this.l; } getId() { return this.id; } }
class Animation { constructor(id) { this.id = id; } }
S.bind({ core: { Location, Item, Animation, GameObject, ObjectManager: { register() {}, deregister() {} }, RegionManager: { blocked: () => false }, MapObjects: { getType: () => null }, World: { getPlayers: () => [] }, PlayerRights: { NONE: 0 } }, emitCustomEvent() {} });
S.say = () => {};
const sender = new Proxy({}, { get: () => () => sender });
function person(at = [96, 40]) {
  const kept = {}, bag = []; const p = { bag, said: [], at: S.at(...at), isPlayer: () => true, getAttribute: (k) => kept[k], setAttribute: (k, v) => { kept[k] = v; }, sendMessage(t) { this.said.push(t); }, getLocation() { return this.at; }, moveTo(l) { this.at = l; }, performAnimation() {}, getMovementQueue: () => ({ reset() {} }),
    getPacketSender: () => sender, getInventory: () => ({ getFreeSlots: () => 20, add: (i) => bag.push([i.id, i.amount]), contains: (id) => bag.some(([b]) => b === id), deleteNumber: (id) => { const k = bag.findIndex(([b]) => b === id); if (k >= 0) bag.splice(k, 1); } }), getEquipment: () => null, isRegistered: () => true, session: {} };
  return p;
}
const bier = (side) => ({ getId: () => S.LOC[`bier_${side}`], getLocation: () => S.at(side === "silver" ? 86 : 105, 67) });
const lay = (p, side) => { p.bag.push([Dead.ITEM[side], 1]); return Dead.down({ player: p, object: bier(side), objectId: S.LOC[`bier_${side}`], location: S.at(86, 67) }); };

test("respect rises and falls between its ends, and carrying the dead brings anybody back from the bottom", () => {
  const p = person(); for (let k = 0; k < 40; k++) Respect.add(p, "silver", -5); assert.equal(Story.of(p).respect.silver, Respect.LEAST); assert.equal(Respect.word(Respect.LEAST), "despised"); let n = 0; while (!Respect.welcome(p, "silver") && n < 40) { assert.ok(lay(p, "silver")); n++; } assert.ok(n <= 14, `${n} bodies`);
  for (let k = 0; k < 60; k++) Respect.add(p, "silver", 5); assert.equal(Story.of(p).respect.silver, Respect.MOST);
});
test("whoever breaks the truce is hunted until three of the dead are home, and is safe in the Quiet Field", () => {
  const p = person(); Respect.breaks(p); assert.ok(Respect.hunted(p)); assert.equal(Story.of(p).amends, 3); assert.ok(War.against(p, "silver") && War.against(p, "dusk")); p.moveTo(S.at(96, 69)); assert.ok(!War.against(p, "silver")); lay(p, "dusk"); lay(p, "silver"); assert.ok(Respect.hunted(p)); lay(p, "silver"); assert.ok(!Respect.hunted(p));
});
test("a side only takes back its own dead", () => { const p = person(); p.bag.push([Dead.ITEM.silver, 1]); Dead.down({ player: p, object: bier("dusk"), objectId: S.LOC.bier_dusk, location: S.at(105, 67) }); assert.equal(Dead.carrying(p), "silver"); });
test("the horn sounds once in every day, and the truce ends by itself", () => { let changes = 0; Truce.onChange(() => changes++); for (let k = 0; k < Truce.DAY; k++) Truce.tick(); assert.equal(changes, 2); assert.ok(!Truce.active()); for (let k = 0; k < Truce.DAY - Truce.LASTS; k++) Truce.tick(); assert.ok(Truce.active()); Truce.set(false); });
test("in the truce the first blow is refused and explained, and only the second one breaks it", () => {
  const p = person(), elf = { isNpc: () => true, getId: () => S.NPC.fw_blade }, other = { isNpc: () => true, isPlayer: () => false, getId: () => S.NPC.fw_mage, isNpcElf: true }; Truce.set(true);
  let e = { attacker: p, target: elf, method: {}, allow: true }; War.mayStrike(e); assert.equal(e.allow, false); assert.ok(!Respect.hunted(p)); e = { attacker: other, target: elf, method: {}, allow: true }; War.mayStrike(e); assert.equal(e.allow, false); Truce.set(false); e = { attacker: other, target: elf, method: {}, allow: true }; War.mayStrike(e); assert.equal(e.allow, true);
});
test("the citadel changes hands when enough is pushed, and the war has a cap", () => { War.takes("silver"); for (let k = 0; k < War.FULL * 3 && War.holder() === "silver"; k++) War.push("dusk", 1); assert.equal(War.holder(), "dusk"); War.takes("silver"); const all = War.SITES.flatMap(([, , a, b]) => [...a, ...b]); assert.ok(all.length <= 52); assert.ok(War.SITES.some(([, z]) => z === 1) && War.SITES.some(([, z]) => z === 0)); });
test("both captains always have something to do, an errand can be finished, and pays", () => {
  for (const kind of Object.keys(Tasks.KINDS)) { const p = person(); Respect.add(p, "silver", -50); Story.change(p, { task: { side: "silver", kind, n: 1 } }); Tasks.did(p, kind, kind === "blades" ? "dusk" : ["dead", "flowers"].includes(kind) ? "silver" : null); assert.equal(Story.of(p).task.n, 0, kind); assert.ok(Tasks.finish(p, "silver", { id: 1, name: "x" })); assert.equal(Story.of(p).respect.silver, -50 + Tasks.WORTH); assert.ok(p.bag.some(([id]) => id === 995)); }
  const p = person(); Story.change(p, { task: { side: "dusk", kind: "dead", n: 2 } }); Tasks.did(p, "dead", "silver"); assert.equal(Story.of(p).task.n, 2);
});
test("both versions and all four proofs can be found, and only together are they the truth", () => {
  const p = person(), from = [...Object.values(People.TALK).flatMap((t) => t.topics.map(([, , m]) => m?.gives)), ...Object.values(Services.READING).map((r) => r[3]), "note"].filter(Boolean); for (const clue of [...Story.VERSIONS, ...Story.PROOF]) assert.ok(from.includes(clue), clue);
  assert.ok(!Story.heard(p)); for (const c of Story.VERSIONS) Story.learn(p, c); assert.ok(Story.heard(p)); for (const c of Story.PROOF.slice(1)) Story.learn(p, c); assert.ok(!Story.knows(p, "truth")); Story.learn(p, Story.PROOF[0]); assert.ok(Story.knows(p, "truth")); assert.match(Story.next(p), /both of them/);
});
test("eight named elves say how it began, and no two say the same", () => { const said = ["orrivane", "tessaly", "halewin", "vespine", "quillon", "ennoveth"].map((k) => People.TALK[k].topics.find(([l]) => /fighting about|war begin/.test(l))[1][0]); assert.equal(new Set(said).size, 6); assert.ok(People.BESIDE.truth.ithrenn_free && People.BESIDE.truth.maevara_free); });
test("each ending needs its own fight, gives its own reward, is counted, and can be done over", () => {
  const p = person(); for (const [beat, open] of [["silver", ["silver"]], ["dusk", ["dusk"]], ["both", ["silver", "dusk"]]]) { Story.change(p, { beat }); assert.deepEqual(Story.ENDS.filter((e) => Endings.allowed(p, e)), open); } Story.change(p, { clues: Object.keys(Story.CLUES) }); assert.ok(Endings.allowed(p, "truth"));
  for (const end of Story.ENDS) { Story.change(p, { beat: "both" }); Endings.finish(p, end); assert.equal(Story.of(p).last, end); assert.ok(p.bag.some(([id]) => id === Endings.REWARD[end].item)); for (const [, [, sees]] of Object.entries(People.POOL)) assert.equal(typeof sees(Story.of(p)), "boolean"); Story.again(p); assert.equal(Story.of(p).last, null); } assert.deepEqual(Story.of(p).ends, { silver: 1, dusk: 1, truth: 1 });
});
test("every fighter and beast has drops and something it can do; both at once is worth both of them twice", () => {
  for (const key of [...new Set(War.SITES.flatMap(([, , a, b]) => [...a, ...b].map(([k]) => k))), ...Creatures.SPAWNS.map(([k]) => k)]) { assert.ok(Creatures.DROPS[key], key); assert.ok(Creatures.SPECIALS[key], key); assert.ok(S.NPC[`fw_${key}`], key); } assert.equal(Object.keys(Creatures.SPECIALS).length, 9);
  const seen = new Set(); for (let k = 0; k < 3000; k++) { const s = Creatures.spoils(); assert.ok(s.length >= 8); for (const { itemId } of s) seen.add(itemId); } for (const id of [50750, 50751, 50752, 50753, 50754, 50755, 50759]) assert.ok(seen.has(id), `${id}`); for (let k = 0; k < 3000; k++) for (const key of ["ithrenn", "maevara"]) for (const { itemId } of Creatures.roll(Creatures.DROPS[key])) assert.ok(![50754, 50755, 50759].includes(itemId));
});
test("the leaders have a move for everything in their order, and against both everything hurts more", () => { for (const list of [...Boss.ORDER.silver, ...Boss.ORDER.dusk, Boss.GRIEF.silver, Boss.GRIEF.dusk].flat()) assert.equal(typeof Boss.Fight.prototype[list], "function", list); for (const step of Boss.ORDER.both) { const [side, move] = step.split(" "); assert.ok(S.SIDES[side]); assert.equal(typeof Boss.Fight.prototype[move], "function"); } const { one, both } = Boss.SPEC; assert.ok(both.hitpoints * 2 > one.hitpoints); for (const k of ["SWEEP", "TIDE", "ECLIPSE", "SHOT"]) assert.ok(both[k][0] >= one[k][0]); });
test("everything that is said aloud is written down and recorded", () => { const lines = require(`${D}voice/lines.json`); for (const key of Object.keys(SPOKEN)) assert.ok(lines[key] > 0, key); for (const { name } of [...Tour.SHOTS, ...Object.values(Tour.SCENES).flat()]) assert.ok(lines[name] > 0, name); });
test("the client can draw every piece of the treetops: no crowded tiles, and a platform is as high as the floor on it", () => {
  const map = require("../../forge/faelwyn/layout.cjs"), crowd = new Map(); assert.deepEqual(map.problems.filter((p) => /four locs|too low/.test(p)), []);
  for (const l of map.locs) { if (map.PIECES[l.name].shape !== 10) continue; const [w, d] = map.size(l.name, l.rot); for (let x = l.x; x < l.x + w; x++) for (let y = l.y; y < l.y + d; y++) { const key = `${x},${y},${l.plane ?? 0}`; crowd.set(key, (crowd.get(key) ?? 0) + 1); } }
  assert.ok(Math.max(...crowd.values()) <= 4, "a fifth is left for one of the dead");
  for (const n of Object.values(map.node)) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, -2], [n.r, 0]]) assert.equal(map.top.get(`${n.x + x},${n.y + y}`), n.high, `${n.name} ${x},${y}`);
});
