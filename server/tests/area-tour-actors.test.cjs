"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { steady } = require("../plugins/areas/tour/Tour");

const at = (x, y) => ({ getX: () => x, getY: () => y, equals: (o) => o.getX() === x && o.getY() === y });
class Actor {
  static travelAngle(dx, dy) { return dx === 0 && dy === 0 ? 0 : Math.round((Math.atan2(-dx, -dy) * 1024) / Math.PI) & 2047; }
  constructor(tile, face) { this.tile = tile; this.face = face; this.watched = null; }
  getLocation() { return this.tile; }
  getPositionToFace() { return this.face; }
  setPositionToFace(to) { this.face = to; return this; }
  getInteractingMobile() { return this.watched; }
}

test("an actor's angle is sent for as long as it stands, so that a reload can't turn it south", () => {
  const npc = steady(new Actor(at(98, 103), at(94, 103)));
  for (let tick = 0; tick < 3; tick++) assert.deepEqual(npc.getFaceAngle(), { angle: 512, instant: true });
});
test("a turn in the middle of a shot is one it is seen to make", () => {
  const npc = steady(new Actor(at(95, 103), at(96, 99)));
  npc.setPositionToFace(at(97, 103));
  assert.deepEqual(npc.getFaceAngle(), { angle: 1536, instant: false }); assert.equal(npc.face.getX(), 97);
});
test("an actor that walks or watches somebody turns by itself", () => {
  const npc = steady(new Actor(at(95, 85), at(95, 78)));
  npc.watched = {}; assert.equal(npc.getFaceAngle(), null);
  npc.watched = null; assert.equal(npc.getFaceAngle().angle, 0);
  npc.tile = at(95, 84); assert.equal(npc.getFaceAngle(), null); npc.tile = at(95, 85); assert.equal(npc.getFaceAngle(), null);
});
test("an actor without a tile to face, or none at all, is left alone", () => { assert.equal(steady(new Actor(at(1, 1), null)).getFaceAngle(), null); assert.equal(steady(null), null); });
