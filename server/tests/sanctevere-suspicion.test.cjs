"use strict";
// What Sanctevere thinks of somebody: when it rises and when it doesn't, what the knights do about it, and what being caught costs.
const assert = require("node:assert/strict"), test = require("node:test");
const S = require("../plugins/areas/sanctevere/Shared.Sanctevere"), Suspicion = require("../plugins/areas/sanctevere/Suspicion.Sanctevere"), Story = require("../plugins/areas/sanctevere/Story.Sanctevere");
class Location { constructor(x, y, z = 0) { Object.assign(this, { x, y, z }); } getX() { return this.x; } getY() { return this.y; } getZ() { return this.z; } }
const players = [], paths = []; let blind = false;
S.bind({ core: { Location, World: { getPlayers: () => players }, RegionManager: { canProjectileAttack: () => !blind }, PathFinder: { calculateWalkRoute: (npc, x, y) => { paths.push([npc, x, y]); const l = npc.at; npc.at = new Location(l.x + Math.sign(x - l.x), l.y + Math.sign(y - l.y)); } } } });
const STREET = [96, 60], SACRISTY = [83, 134];
function person({ tile = STREET, away = false, scene = null, robes = false } = {}) {
  const kept = {}, p = { said: [], items: [995, 4151], at: away ? new Location(3200, 3200) : S.at(...tile), isRegistered: () => true, getHitpoints: () => 99, getPrivateArea: () => scene, getLocation() { return this.at; }, getAttribute: (k) => kept[k], setAttribute: (k, v) => { kept[k] = v; }, sendMessage(t) { this.said.push(t); }, shown: [],
    getEquipment: () => ({ getItems: () => (robes ? [{ getId: () => Suspicion.HOOD }, { getId: () => Suspicion.MANTLE }] : []) }), getPacketSender() { const sender = { sendString: (t) => { this.shown.push(t); return sender; }, mountSubInterface: () => ({}), closeSubInterfaceMount() { p.closed = true; } }; return sender; } };
  players.length = 0; players.push(p); return p;
}
function guard(tile, kind = "knight") {
  const npc = { at: S.at(...tile), chat: [], isRegistered: () => true, getLocation() { return this.at; }, setPositionToFace(l) { this.facing = l; }, forceChat(t) { this.chat.push(t); }, setScriptedMovement() {}, moveTo(l) { this.at = l; }, getMovementQueue: () => ({ setScriptedRun() {}, reset() {}, size: () => 0 }) };
  Suspicion.eyes.length = 0; const eye = { npc, kind, home: tile, after: null }; Suspicion.eyes.push(eye); return eye;
}
const ticks = (n) => { for (let k = 0; k < n; k++) Suspicion.tick(); };

test("whoever does nothing wrong never sees it, even with a knight beside them", () => { const p = person(); guard([97, 60]); ticks(200); assert.equal(Suspicion.level(p), 0); assert.deepEqual(p.shown, []); assert.deepEqual(p.said, []); });
test("a wrong question raises it, and it wears off by itself", () => {
  const p = person(); guard([120, 120]); Suspicion.add(p, 18, "You asked"); assert.equal(Suspicion.level(p), 18); assert.equal(Suspicion.stage(p), "calm"); ticks(1); assert.match(p.shown[0], /Suspicion/); assert.match(p.shown[1], /You asked/);
  ticks(Suspicion.QUIET + 18 * 8 + 10); assert.equal(Suspicion.level(p), 0); assert.equal(p.closed, true);
});
test("only in Sanctevere, not in a scene, and not for somebody the city has nothing against", () => {
  for (const p of [person({ away: true }), person({ scene: {} })]) { Suspicion.add(p, 50, "x"); ticks(5); assert.equal(Suspicion.level(p), 0); assert.deepEqual(p.shown, []); }
  for (const last of ["expose", "seat"]) { const p = person({ tile: SACRISTY }); guard([84, 134]); Story.change(p, { last }); Suspicion.add(p, 50, "x"); ticks(60); assert.equal(Suspicion.level(p), 0); }
});
test("a forbidden place: one friendly word first, then it rises, but only while somebody sees", () => {
  const p = person({ tile: SACRISTY }), eye = guard([80, 131], "keeper"); assert.equal(Suspicion.placeAt(SACRISTY), "sacristy"); ticks(5); assert.equal(Suspicion.level(p), 0); assert.equal(eye.npc.chat.length, 1);
  ticks(20); assert.ok(Suspicion.level(p) > 10, `${Suspicion.level(p)}`); blind = true; const q = person({ tile: SACRISTY }); ticks(60); assert.equal(Suspicion.level(q), 0); assert.match(q.shown[1], /Nobody can see you/); blind = false;
});
test("in a Keeper's hood and mantle a Keeper doesn't look twice, a knight right beside you does", () => {
  const p = person({ tile: SACRISTY, robes: true }); guard([84, 134], "keeper"); ticks(60); assert.equal(Suspicion.level(p), 0); guard([84, 134]); ticks(30); assert.ok(Suspicion.level(p) > 0); const q = person({ robes: true }); Suspicion.add(q, 20, "x"); assert.equal(Suspicion.level(q), 10);
});
test("watched, followed, hunted; caught it is a cell, and nothing is lost", () => {
  const p = person(), eye = guard([104, 60]); let jailed = 0; Suspicion.setJail(() => { jailed++; p.at = S.inside("under", 27, 57); });
  Suspicion.add(p, 25, "a"); ticks(3); assert.equal(Suspicion.stage(p), "watched"); assert.equal(eye.npc.facing, p.at); assert.equal(eye.after, null);
  Suspicion.add(p, 25, "b"); ticks(30); assert.equal(Suspicion.stage(p), "followed"); assert.equal(eye.after, p); assert.equal(jailed, 0); assert.ok(Math.abs(eye.npc.at.x - p.at.x) >= 2, "keeps a few steps behind");
  Suspicion.add(p, 40, "c"); assert.equal(Suspicion.stage(p), "hunted"); assert.equal(Suspicion.unburden(p), "hunted"); ticks(12); assert.equal(jailed, 1); assert.equal(eye.after, null); assert.deepEqual(p.items, [995, 4151]); assert.ok(Suspicion.level(p) < Suspicion.FOLLOWED);
});
test("out of sight they lose you, and out of the city they stop", () => {
  const p = person(), eye = guard([104, 60]); Suspicion.setJail(() => assert.fail("caught")); Suspicion.add(p, 85, "x"); ticks(1); p.at = S.at(60, 120); blind = true; eye.npc.at = S.at(140, 60); eye.npc.isRegistered = () => true; const hold = S.core().PathFinder.calculateWalkRoute; S.core().PathFinder.calculateWalkRoute = () => {}; ticks(80); assert.notEqual(Suspicion.stage(p), "hunted"); S.core().PathFinder.calculateWalkRoute = hold; blind = false;
  const q = person({ tile: [96, 40] }), other = guard([96, 47]); Suspicion.add(q, 85, "x"); ticks(20); assert.equal(other.after, null); ticks(60); assert.notEqual(Suspicion.stage(q), "hunted");
});
test("unburdening takes a good deal of it away, once in a while", () => { const p = person(); guard([140, 140]); assert.equal(Suspicion.unburden(p), "nothing"); Suspicion.add(p, 60, "x"); assert.equal(Suspicion.unburden(p), "heard"); assert.equal(Suspicion.level(p), 20); assert.equal(Suspicion.unburden(p), "again"); });
test("what is left when somebody logs out wears off while they are away", () => { const p = person(); Suspicion.add(p, 50, "x"); p.getAttribute(Suspicion.KEY).at -= 100000; Suspicion.back({ player: p }); assert.equal(Suspicion.level(p), 30); });
