"use strict";
// What the star over Asterfell does to people: the three rules, where they hold, and that none of them ever kills.
const assert = require("node:assert/strict"), test = require("node:test");
const S = require("../plugins/areas/asterfell/Shared.Asterfell"), Star = require("../plugins/areas/asterfell/Star.Asterfell");
const { HitDamage } = require("../dist/game/content/combat/hit/HitDamage"), { HitMask } = require("../dist/game/content/combat/hit/HitMask");

const Skill = { HITPOINTS: 3, PRAYER: 5 }, BonusManager = { PRAYER: 3 };
class Location { constructor(x, y, z = 0) { Object.assign(this, { x, y, z }); } getX() { return this.x; } getY() { return this.y; } getZ() { return this.z; } }
S.bind({ core: { Skill, BonusManager, Location, HitDamage, HitMask, World: { getPlayers: () => [] }, CacheDefinitions: { getCustomSpotanimId: () => 1, getSeqId: () => 1 }, Graphic: class {} } });
const shade = S.PLACE.shade[0], SHADE = [shade % S.PLACE.size, Math.floor(shade / S.PLACE.size)], LIGHT = [96, 60];
function person({ tile = LIGHT, hp = 99, bonus = 0, fighting = false, away = false, scene = null } = {}) {
  const at = away ? new Location(3200, 3200) : S.at(...tile);
  return { hp, isPlayer: () => true, isNpc: () => false, isRegistered: () => true, getPrivateArea: () => scene, getLocation: () => at, getHitpoints() { return this.hp; }, getCombat: () => ({ getTarget: () => (fighting ? {} : null), getAttacker: () => null }),
    getSkillManager: () => ({ getMaxLevel: () => 99 }), getBonusManager: () => ({ getOtherBonus: () => [0, 0, 0, bonus] }), decrementHealth(hit) { this.hp -= hit.getDamage(); return hit; }, addTickHit() {}, getPacketSender: () => ({ sendGraphic() {}, sendCameraShake() {} }) };
}
const npc = { isPlayer: () => false, isNpc: () => true }, under = (rule) => { Star.state.phase = "rule"; Star.state.rule = rule; };
const dealt = (attacker, amount = 20) => { const damage = new HitDamage(amount, HitMask.RED); Star.onDamage({ attacker, target: npc, damage }); return damage.getDamage(); };

test("blood prayer: prayers use no points and take 2 health for each they would have used", () => {
  under("blood"); const p = person({ fighting: true }); let kept = 0; for (let k = 0; k < 50; k++) kept += Star.onDrain(p, 36);
  assert.equal(kept, 0); assert.equal(99 - p.hp, 2 * 30);                              // 50 x 36 = 1800, a point for every 60
});
test("shared pain: half as much again", () => { under("pain"); assert.equal(dealt(person()), 30); });
test("starlight: harder in the light, weaker in the shade", () => { under("light"); assert.equal(dealt(person()), 27); assert.equal(dealt(person({ tile: SHADE })), 14); });
test("a rule holds only there, and only while it lasts", () => {
  for (const rule of Star.ORDER) { under(rule); for (const p of [person({ away: true }), person({ scene: {} })]) { assert.equal(Star.ruleOf(p), null); assert.equal(dealt(p), 20); assert.equal(Star.onDrain(p, 36), 36); assert.equal(p.hp, 99); } }
  for (const phase of ["calm", "cry", "silence"]) { Star.state.phase = phase; assert.equal(Star.ruleOf(person()), null); assert.equal(dealt(person()), 20); }
});
test("nothing it takes kills: 1 health is left in a fight, half of it to somebody who isn't in one", () => {
  const fighter = person({ hp: 5, fighting: true }), walker = person({ hp: 51 }), weak = person({ hp: 10 });
  for (const p of [fighter, walker, weak]) for (let k = 0; k < 40; k++) Star.cost(p, 9);
  assert.deepEqual([fighter.hp, walker.hp, weak.hp], [1, 50, 10]);
});
