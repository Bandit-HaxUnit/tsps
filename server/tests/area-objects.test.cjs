"use strict";
// Objects of the custom areas that answer a click: Prospect on their rocks, and the first lamp of Lampholm.
const test = require("node:test"), assert = require("node:assert/strict");
const Ore = require("../plugins/areas/Ore.Areas");

function rocks() {
  const on = {}, queue = [], at = { x: 1, clone() { return { x: this.x }; }, equals(o) { return this.x === o.x; } }, player = { said: [], here: true, isRegistered() { return this.here; }, getLocation: () => at, sendMessage(t) { this.said.push(t); } };
  Ore.register({ onObjectInteraction: (name, options) => { on[name] = options; } }, { ours: (event, key) => event.key === key, core: () => ({ Task: class { constructor(ticks) { this.ticks = ticks; } stop() { this.over = true; } }, TaskManager: { submit: (t) => queue.push(t) } }) });
  return { on, queue, player, at };
}
test("a rock says what it holds, a moment later, to whoever is still standing there", () => {
  const { on, queue, player } = rocks(); assert.deepEqual(Object.keys(on), ["Iron rocks", "Coal rocks", "Mithril rocks"]);
  on["Coal rocks"].Prospect({ player, key: "ore_coal" }); assert.equal(player.said.length, 1); queue[0].execute(); assert.equal(player.said[1], "This rock contains coal."); assert.ok(queue[0].over);
});
test("whoever walks away is told nothing, and other people's rocks are left to the Mining skill", () => {
  const { on, queue, player, at } = rocks(); on["Iron rocks"].Prospect({ player, key: "ore_iron" }); at.x = 2; queue[0].execute(); assert.equal(player.said.length, 1);
  assert.equal(on["Iron rocks"].Prospect({ player, key: "somebody else's" }), false); assert.equal(player.said.length, 1);
});
test("the first lamp can be looked at, and only that lamp", () => {
  const S = require("../plugins/areas/lampholm/Shared.Lampholm"), plugin = require("../plugins/areas/Lampholm.plugin"), shown = [], on = {}, say = S.say;
  S.say = (player, pages) => shown.push(pages);
  try {
    const api = new Proxy({ onObjectInteraction: (name, options) => { on[name] = { ...on[name], ...options }; }, core: new Proxy({}, { get: () => class {} }) }, { get: (o, k) => o[k] ?? (() => {}) });
    plugin.register(api); const look = on["The first lamp"]["Look-at"];
    assert.equal(look({ player: {}, objectId: -1 }), false); assert.equal(shown.length, 0); assert.equal(look({ player: {}, objectId: S.LOC.firstlamp }), true); assert.equal(shown[0].length, 2);
  } finally { S.say = say; }
});
