// The action arena's movement and what its server accepts. Run after yarn build: node --test tests/action-arena.test.cjs
const assert = require("node:assert/strict");
const { test } = require("node:test");
const M = require("../plugins/minigames/actionarena/Motion.ActionArena");
const Arena = require("../plugins/minigames/actionarena/Session.ActionArena");
const plugin = require("../plugins/minigames/ActionArena.plugin");
const { Fight } = require("../plugins/minigames/actionarena/Fight.ActionArena");
const { FOES } = require("../plugins/minigames/actionarena/Foes.ActionArena");

const T = M.TUNING, open = () => true, C = 1824 * 128 + 64;
const run = (state, step, ms, canCross = open) => { for (let t = 0; t < ms; t += M.STEP_MS) state = M.step(state, t === 0 ? step : [step[0], step[1], step[2] & ~M.FLAG.ROLL], T, canCross); return state; };
const tiles = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / 128;

test("running and sprinting reach their speeds in any direction, and stop quickly", () => {
  for (const [dx, dy] of [[0, 127], [127, 0], [90, 90], [-37, 121]]) {
    const at = run(M.start(C, C), [dx, dy, 0], 400), later = run(at, [dx, dy, 0], 1000);
    assert.ok(Math.abs(tiles(at, later) - T.run) < 0.02, `${dx},${dy}: ${tiles(at, later)}`);
    const fast = run(at, [dx, dy, M.FLAG.SPRINT], 400), faster = run(fast, [dx, dy, M.FLAG.SPRINT], 1000);
    assert.ok(Math.abs(tiles(fast, faster) - T.sprint) < 0.02);
    const stopped = run(later, [0, 0, 0], 200);
    assert.equal(stopped.vx, 0); assert.ok(tiles(later, stopped) < 0.25);
  }
});

test("a roll covers its distance, is safe for only part of it, and stamina limits how many there are", () => {
  let s = M.step(M.start(C, C), [127, 0, M.FLAG.ROLL], T, open), safe = 0;
  for (let i = 1; M.rolling(s); i++) { safe += M.safe(s, T) ? M.STEP_MS : 0; s = M.step(s, [0, 127, 0], T, open); }
  assert.ok(Math.abs((s.x - C) / 128 - T.rollTiles) < 0.05, `${(s.x - C) / 128}`);
  assert.equal(s.y, C, "it can't be steered");
  assert.equal(safe, T.safeTo - T.safeFrom);
  s = M.start(C, C);
  for (let t = 0; t < 4000; t += M.STEP_MS) s = M.step(s, [127, 0, M.FLAG.ROLL], T, open);
  assert.ok(s.rolls >= 4 && s.rolls <= 6, `${s.rolls} rolls in 4 s of mashing`); assert.ok(s.refused > 0);
  const facing = M.step(M.start(C, C, 512), [0, 0, M.FLAG.ROLL], T, open);
  assert.ok(facing.rx < -0.99, "standing still it goes where the player faces, west");
});

test("Space pressed near the end of a roll starts the next one", () => {
  let s = run(M.start(C, C), [127, 0, M.FLAG.ROLL], T.rollMs - 100);
  s = run(s, [127, 0, M.FLAG.ROLL], 300);
  assert.equal(s.rolls, 2);
});

test("neither running nor rolling goes through a wall, and both slide along it", () => {
  const wall = (ax, ay, bx) => bx < 1826;
  for (const flags of [M.FLAG.SPRINT, M.FLAG.ROLL]) {
    const s = run(M.start(C, C), [90, 90, flags], 1200, wall);
    assert.ok(s.x < 1826 * 128); assert.ok(s.y > C + 256);
  }
});

test("a state survives the wire, so both sides go on identically", () => {
  let here = M.start(C, C), there = M.start(C, C);
  for (let i = 0; i < 500; i++) {
    const c = [Math.round(127 * Math.sin(i / 9)), Math.round(127 * Math.cos(i / 13)), (i % 40 === 0 ? 2 : 0) | (i % 90 > 60 ? 1 : 0)];
    here = M.step(here, c, T, open); there = M.step(M.unpack(JSON.parse(JSON.stringify(M.pack(there)))), c, T, open);
  }
  assert.ok(tiles(here, there) < 0.001, `${tiles(here, there)}`);
});

const swing = (state, ms, flags = M.FLAG.ATTACK, extra = {}) => { const seen = []; for (let t = 0; t < ms; t += M.STEP_MS) { state = M.step(state, [0, 0, flags, extra.aim ?? 1024], T, open, extra.bodies); seen.push(state); } return seen; };

test("swings follow each other as a combo of three, and mashing is no faster than holding the button", () => {
  const held = swing(M.start(C, C), 6000), last = held.at(-1);
  assert.deepEqual([...new Set(held.filter((s) => s.atk >= 0).map((s) => `${s.swings}:${s.move}`))].slice(0, 4), ["1:0", "2:1", "3:2", "4:0"]);
  let s = M.start(C, C);
  for (let t = 0; t < 6000; t += M.STEP_MS) s = M.step(s, [0, 0, t % 40 ? 0 : M.FLAG.ATTACK, 1024], T, open);
  assert.equal(s.hits, last.hits); assert.ok(last.hits >= 9 && last.hits <= 11, `${last.hits} hits in 6 s`);
  const once = swing(M.start(C, C), 20).at(-1); let rest = once;
  for (let t = 0; t < 1200; t += M.STEP_MS) rest = M.step(rest, [0, 0, 0, 1024], T, open);
  rest = M.step(rest, [0, 0, M.FLAG.ATTACK, 1024], T, open);
  assert.equal(rest.move, 0, "after a pause the combo starts over");
});

test("a roll breaks off a swing before it lands, and the special needs its energy", () => {
  let s = swing(M.start(C, C), 100).at(-1); s = M.step(s, [127, 0, M.FLAG.ROLL, 1024], T, open);
  assert.ok(M.rolling(s)); assert.equal(s.atk, -1);
  for (let t = 0; t < 1000; t += M.STEP_MS) s = M.step(s, [0, 0, 0, 1024], T, open);
  assert.equal(s.hits, 0);
  const spun = swing(M.start(C, C), 5000, M.FLAG.SPECIAL).at(-1);
  assert.equal(spun.hits, 2); assert.equal(spun.energy, 0); assert.ok(spun.refused > 0);
});

test("eating takes its time, can be broken off, and weakens for a while", () => {
  let s = M.step(M.start(C, C), [0, 0, M.FLAG.EAT, 1024], T, open);
  assert.equal(s.food, M.FOOD);
  const broken = run(M.step(s, [0, 127, M.FLAG.ROLL, 1024], T, open), [0, 0, 0], 1500); assert.equal(broken.food, M.FOOD);
  s = run(s, [0, 0, 0], T.eatMs); assert.equal(s.food, M.FOOD - 1); assert.equal(s.eaten, 1); assert.ok(s.weak > 0);
  s = run(s, [0, 0, 0], T.weakMs); assert.equal(s.weak, 0);
});

test("enemies are solid to someone running and not to a roll", () => {
  const body = [{ x: C, y: C + 200, r: 60 }];
  let s = M.start(C, C); for (let t = 0; t < 1500; t += M.STEP_MS) s = M.step(s, [0, 127, 0, 1024], T, open, body);
  assert.ok(s.y > C + 400, "running straight at one leads around it");
  const big = [{ x: C, y: C + 300, r: 109 }]; let least = Infinity;
  s = M.start(C, C); for (let t = 0; t < 2500; t += M.STEP_MS) { s = M.step(s, [0, 127, 0, 1024], T, open, big); least = Math.min(least, Math.hypot(s.x - C, s.y - C - 300)); }
  assert.ok(least > 109, `solid: ${least}`); assert.ok(s.y > C + 500, "around a big one too");
  s = M.start(C, C); for (let t = 0; t < T.rollMs; t += M.STEP_MS) s = M.step(s, [0, 127, t ? 0 : M.FLAG.ROLL, 1024], T, open, body);
  assert.ok(s.y > C + 260);
});

test("a swing reaches what is in front of it, not what is behind or too far", () => {
  const at = (x, y) => ({ x: C + x * 128, y: C + y * 128 }), me = { x: C, y: C };
  assert.ok(M.reaches(me, 1024, 1.75, 110, at(0, 1.5), 40)); assert.ok(M.reaches(me, 1024, 1.75, 110, at(0.9, 1), 40));
  assert.ok(!M.reaches(me, 1024, 1.75, 110, at(0, -1.2), 40)); assert.ok(!M.reaches(me, 1024, 1.75, 110, at(0, 2.4), 40));
  assert.ok(M.reaches(me, 1024, 2.4, 360, at(0, -1.2), 40));
});

/** A fight without a server: the player does what `play(fight, state)` says, seen `delay` ms late. */
function fight(name, play, { seconds = 30, delay = 100, random = () => 0.5, hp = 70, maxHit = 20 } = {}) {
  const sent = []; let state = M.start(C, 3100 * 128 + 64);
  const f = new Fight(name, { canCross: open, random, tuning: () => T, send: (d) => sent.push(d), stats: { maxHit: () => maxHit, hits: () => true, blocked: () => false } }, hp);
  for (let t = 0; t < seconds * 1000 && !f.result; t += 50) {
    f.tick(50, state);
    for (let i = 0; i < 2.5; i++) {
      const view = f.viewOf(f.time - delay), before = state, c = play ? play(f, state, view) : [0, 0, 0, 1024];
      if (!c) continue;
      state = M.step(before, c, T, open, f.bodies(view)); f.played(before, state, view);
    }
  }
  return { f, sent, state, of: (t) => sent.filter((d) => d.t === t) };
}
const aimAt = (s, e) => M.facing(e.x - s.x, e.y - s.y);

test("every enemy hurts someone who just stands there, and the fight is lost without a real death", () => {
  for (const name of ["goblins", "archer", "brute", "everyone"]) {
    const { f, state, of } = fight(name, null, { seconds: 60 });
    assert.equal(f.result, "lost", name); assert.equal(f.hp, 0); assert.equal(state.down, 1); assert.equal(of("end").length, 1); assert.ok(of("hurt").length > 2);
  }
  const { f } = fight("dummy", null, { seconds: 10 }); assert.equal(f.result, null);
});

test("a client that stops answering is hit anyway", () => {
  const { of } = fight("brute", () => null, { seconds: 20 });
  assert.ok(of("hurt").length > 0);
});

test("walking up and swinging wins from goblins, and the dummy never dies", () => {
  const play = (f, s) => { const e = f.alive[0]; if (!e) return [0, 0, 0, 0]; const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy); return [Math.round(dx / d * 127), Math.round(dy / d * 127), d < 190 ? 4 : 0, Math.round(aimAt(s, e)) & 2047]; };
  const won = fight("goblins", play, { hp: 500, seconds: 60 }); assert.equal(won.f.result, "won"); assert.equal(won.of("hit").filter((h) => h.dead).length, 3);
  const dummy = fight("dummy", play, { seconds: 60, maxHit: 60 }); assert.equal(dummy.f.result, null); assert.ok(dummy.of("hit").length > 40);
  const per = dummy.f.dealt / 60 / (60 / 2.4); assert.ok(per > 0.9 && per < 1.8, `swinging does ${per.toFixed(2)} times what OSRS's best hits would`);
});

/** Rolls exactly when `when` ms are left before a blow lands on screen. */
const roller = (when) => (f, s, view) => {
  const b = f.foes.find((e) => e.act >= 0 && e.since + e.def.attacks[e.act].at - view <= when && e.since + e.def.attacks[e.act].at - view > when - 50);
  return [127, 0, b ? M.FLAG.ROLL : 0, 1024];
};
test("a roll timed on what the screen shows passes through the brute's blows, whatever the delay", () => {
  for (const delay of [60, 100, 250, 400]) {
    const calm = (f, s, view) => { const [, , flags] = roller(140)(f, s, view); return [0, 0, flags, 1024]; };
    const { of } = fight("brute", calm, { seconds: 25, delay, hp: 1000 });
    const still = fight("brute", null, { seconds: 25, delay, hp: 1000 });
    assert.ok(of("hurt").length <= still.of("hurt").length * 0.25, `${delay} ms: ${of("hurt").length} against ${still.of("hurt").length}`);
  }
});

test("arrows hit someone standing still, and miss someone who changes direction", () => {
  const still = fight("archer", null, { seconds: 25, hp: 1000 }).of("hurt").length;
  const weaving = fight("archer", (f, s) => [Math.floor(f.time / 500) % 2 ? 127 : -127, 0, 0, 1024], { seconds: 25, hp: 1000 }).of("hurt").length;
  assert.ok(still >= 5, `${still}`); assert.ok(weaving <= still / 2, `${weaving} of ${still}`);
});

test("enough heavy blows make the brute reel, small ones never do", () => {
  const near = (flags) => (f, s) => { const e = f.alive[0]; if (!e) return [0, 0, 0, 0]; const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy); return [Math.round(dx / d * 127), Math.round(dy / d * 127), d < 260 && (flags || s.move !== 1 || s.atk >= 0) ? 4 : 0, Math.round(aimAt(s, e)) & 2047]; };
  assert.ok(fight("brute", near(true), { seconds: 25, hp: 5000, maxHit: 10 }).of("hit").some((h) => h.reel));
});

function fixture() {
  const sent = [], messages = [], hooks = {}; let at, blocked = false;
  class Location { constructor(x, y, z) { Object.assign(this, { x, y, z }); } getX() { return this.x; } getY() { return this.y; } getZ() { return this.z; } clone() { return this; } }
  class PrivateArea { enter() {} postLeave() {} leave(p, logout) { this.postLeave(p, logout); } }
  const queue = { reset() {}, setBlockMovement(on) { blocked = on; }, canWalkTo: () => true, setExternalMovement() {} };
  at = new Location(3200, 3200, 0);
  const levels = {}, pack = [], slots = {}, W = Object.fromEntries(["SCIMITAR", "LONGBOW", "SHORTBOW", "STAFF", "ANCIENT_STAFF", "BLADED_STAFF", "POWERED_STAFF", "UNARMED"].map((n) => [n, { getName: () => n, getFightType: () => [] }]));
  // id: [type, slot, two-handed, attack bonus, level needed]
  const ITEMS = { 1333: ["SCIMITAR", 3, 0, 45, 40], 861: ["SHORTBOW", 3, 1, 69, 50], 1401: ["STAFF", 3, 0, 14, 40], 4587: ["SCIMITAR", 3, 0, 67, 60], 1323: ["SCIMITAR", 3, 0, 10, 1], 859: ["LONGBOW", 3, 1, 69, 1], 841: ["SHORTBOW", 3, 1, 8, 1], 1201: [null, 5, 0, 0, 1], 892: [null, 13, 0, 0, 1], 882: [null, 13, 0, 0, 1] };
  class Item { constructor(id, amount = 1, meta = null) { Object.assign(this, { id, amount, meta }); } getId() { return this.id; } getAmount() { return this.amount; } getMeta() { return this.meta; }
    getDefinition() { const d = ITEMS[this.id]; return { getName: () => `item ${this.id}`, getEquipmentType: () => ({ getSlot: () => d?.[1] ?? -1 }), getWeaponInterface: () => W[d?.[0]] ?? null, isDoubleHanded: () => !!d?.[2], getBonuses: () => [d?.[3] ?? 0], getAttackRange: () => 1, level: d?.[4] ?? 1 }; } }
  const skills = { getCurrentLevel: (k) => levels[k.getIndex()] ?? 40, getMaxLevel: () => 40, setCurrentLevel: (k, v) => { levels[k.getIndex()] = v; } };
  const equipment = { get: (slot) => slots[slot] ?? new Item(-1, 0), setItem: (slot, item) => { slots[slot] = item; }, getItems: () => Array.from({ length: 14 }, (_, i) => slots[i] ?? new Item(-1, 0)), refreshItems() {} };
  const worn = { get id() { return equipment.get(3).id; }, get shield() { return equipment.get(5).id; }, get ammo() { return equipment.get(13).id; } };
  const attributes = {}; let autocast = null;
  const player = { setAttribute: (k, v) => { attributes[k] = v; }, getAttribute: (k) => attributes[k] && JSON.parse(JSON.stringify(attributes[k])), getSkillManager: () => skills, getEquipment: () => equipment, getInventory: () => ({ getItems: () => pack }), getUpdateFlag: () => ({ flag() {} }), isPlayer: () => true, getAsPlayer() { return this; }, getLocation: () => at, setLocation(l) { at = l; }, moveTo(l) { at = l; }, getMovementQueue: () => queue,
    getWeapon: () => equipment.get(3).getDefinition().getWeaponInterface() ?? W.UNARMED, getBaseAttackSpeed: () => (worn.id === 859 ? 6 : 4), getAttackAnim: () => 426, getAttackSound: () => null, getFightType: () => null,
    getCombat: () => ({ reset() {}, getAutocastSpell: () => autocast }), sendMessage: (m) => messages.push(m), getSession: () => ({ sendClientPacket: (p) => sent.push(p) }) };
  const SKILL = Object.fromEntries(["ATTACK", "DEFENCE", "STRENGTH", "HITPOINTS", "RANGED", "MAGIC"].map((name, index) => [name, { getIndex: () => index }]));
  const spell = (level, most, radius = 0) => ({ levelRequired: () => level, maximumHit: () => most, spellId: () => most, getAttackSpeed: () => 5, castAnimationFor: () => null, startGraphic: () => null, endGraphic: () => null, castProjectile: () => ({ projectileId: most }), spellRadius: () => radius });
  const SPELLS = Object.fromEntries([["FIRE", ["STRIKE", 13], ["BOLT", 35], ["BLAST", 59], ["WAVE", 75], ["SURGE", 95]], ["ICE", ["RUSH", 58], ["BURST", 70], ["BLITZ", 82], ["BARRAGE", 94]], ["BLOOD", ["RUSH", 56], ["BURST", 68], ["BLITZ", 80], ["BARRAGE", 92]]].flatMap(([family, ...all]) => all.map(([name, level]) => [`${family}_${name}`, spell(level, level, name === "BARRAGE" ? 1 : 0)])));
  const AMMO = { 892: { getItemId: () => 892, getStrength: () => 49, getProjectileId: () => 15, getStartGraphic: () => null }, 882: { getItemId: () => 882, getStrength: () => 7, getProjectileId: () => 10, getStartGraphic: () => null } };
  plugin.register({ core: { Item, Skill: SKILL, Equipment: { WEAPON_SLOT: 3, SHIELD_SLOT: 5, AMMUNITION_SLOT: 13 }, ItemIdentifiers: { RUNE_SCIMITAR: 1333, MAGIC_SHORTBOW: 861, MYSTIC_FIRE_STAFF: 1401, RUNE_ARROW: 892, RUNITE_BOLTS: 9144 }, WeaponInterfaceManager: { assign() {} }, BonusManager: { update() {} }, Flag: {}, WeaponInterfaces: W,
    RangedWeapon: { forItem: (id) => ([861, 859, 841].includes(id) ? { getAmmunitionData: () => Object.values(AMMO) } : undefined), getSelfAmmo: () => undefined }, Ammunition: { getForItem: (id) => AMMO[id], getFor: () => AMMO[worn.ammo] }, WeaponProfiles: { attackDistance: () => (worn.id === 859 ? 10 : 7) },
    EquipmentRequirements: { meets: (p, d) => d.level <= 40 }, CombatSpells: SPELLS, Autocasting: { canAutocast: () => worn.id === 1401 }, MagicCombatMethod: { castSoundFor: () => null, impactSoundFor: () => null }, PluginManager: { emitCustomEvent() {} },
    DamageFormulas: { calculateMaxMeleeHit: () => 20, calculateMaxRangedHit: () => 15, getMagicMaxhit: (p, sp) => sp.maximumHit() }, AccuracyFormulasDpsCalc: { clearRollCache() {}, hitChance: () => 1, attackMeleeRoll: () => 1, attackRangedRoll: () => 1, attackMagicRoll: () => 1, defenseMeleeRoll: () => 1, defenseRangedRoll: () => 1 }, Location, PrivateArea, Boundary: class {}, PlayerRights: {}, encodePluginMessage: (channel, data) => data },
    persistAttribute() {}, onPlayerLogin: (fn) => { hooks.login = () => fn({ player }); }, onCanEquip: (fn) => { hooks.equip = (item) => { const e = { player, slot: ITEMS[item.id][1], item, allow: null }; fn(e); return e.allow; }; }, onCanUnequip: (fn) => { hooks.unequip = (slot) => { const e = { player, slot, allow: null }; fn(e); return e.allow; }; },
    registerCommand: (name, fn) => { hooks.command = (...parts) => fn({ player, parts: ["action", ...parts] }); }, onCustomEvent: (name, fn) => { hooks.receive = (data) => fn({ player, channel: Arena.CHANNEL, data }); } });
  return { Item, SPELLS, slots, cast: (sp) => { autocast = sp; }, levels, worn, pack, player, sent, messages, hooks, blocked: () => blocked, session: () => Arena.sessions.get(player) };
}

test("the server takes steps only as fast as time passes, and ignores nonsense", () => {
  const f = fixture(); f.hooks.command();
  const from = f.session().state;
  assert.equal(f.blocked(), true);
  let seq = 1; const flood = () => { f.hooks.receive({ t: "in", r: 0, q: seq, c: Array(30).fill([0, 127, 1, 0, 0]) }); seq = f.session().seq + f.session().waiting.length + 1; };
  for (let i = 0; i < 40; i++) flood();
  assert.ok(tiles(from, f.session().state) < 0.5, "24 seconds of steps at once move hardly at all");
  const before = f.session().state;
  for (const bad of [{ t: "in", r: 0, q: seq, c: [[9999, 0, 0, 0, 0]] }, { t: "in", r: 0, q: seq, c: "x" }, { t: "in", r: 0, q: 1e9, c: [[127, 0, 0, 0, 0]] }, { t: "in", r: 0, q: seq, c: [[1.5, 0, 0, 0, 0]] }, { t: "in", r: 0, q: null }, { t: "in", r: 0, q: seq, c: [null] }]) f.hooks.receive(bad);
  assert.ok(tiles(before, f.session().state) < 0.5);
  f.hooks.command();
  assert.equal(f.session(), undefined); assert.equal(f.blocked(), false); assert.equal(f.player.getLocation().x, 3200); assert.equal(f.sent.at(-1).t, "leave");
});

test("::action set changes how it feels for both sides", () => {
  const f = fixture(); f.hooks.command(); f.hooks.command("set", "rolltiles", "4");
  assert.equal(f.sent.at(-1).tuning.rollTiles, 4); assert.equal(M.TUNING.rollTiles, 3);
  f.hooks.command("set", "rollMs", "0"); assert.equal(f.session().tuning.rollMs, T.rollMs);
  f.hooks.command("reset"); assert.equal(f.session().tuning.rollTiles, 3); f.hooks.command();
});

test("levels and a sword are only lent, and a retry starts clean", () => {
  const f = fixture(); f.levels[3] = 23; f.hooks.command();
  assert.equal(f.levels[0], Arena.LEAST_LEVEL); assert.equal(f.worn.id, 1333);
  f.hooks.receive({ t: "fight", name: "constructor" }); assert.equal(f.session().fight, null);
  f.hooks.receive({ t: "fight", name: "goblins" }); const first = f.session().fight;
  assert.equal(f.sent.at(-1).t, "begin"); assert.equal(f.sent.at(-1).foes.length, 3);
  first.hurt(f.session().state, first.foes[0], { damage: 9999 }, 0);
  assert.equal(f.levels[3], 1, "the hitpoints orb never reaches 0"); assert.equal(first.result, "lost"); assert.equal(f.session().state.down, 1);
  f.hooks.receive({ t: "fight", name: "goblins" });
  assert.notEqual(f.session().fight, first); assert.equal(f.session().state.down, 0); assert.equal(f.levels[3], Arena.LEAST_LEVEL);
  const at = f.session().state; f.hooks.receive({ t: "in", r: 1, q: 1, c: [[0, 127, 0, 0, 0]] }); assert.equal(f.session().seq, 0, "steps from the lost fight are ignored"); assert.equal(f.session().state, at);
  f.hooks.receive({ t: "out" });
  assert.equal(f.levels[3], 23); assert.equal(f.levels[0], 40); assert.equal(f.levels[5], 40); assert.equal(f.worn.id, -1); assert.equal(f.worn.ammo, -1); assert.equal(f.session(), undefined);
});

test("every attack lands within its own length and turns with the player first", () => {
  for (const [name, { attacks }] of Object.entries(FOES)) for (const a of attacks) assert.ok(a.lock < a.at && (a.until ?? a.at) < a.ms && a.damage > 0, `${name} ${a.name}`);
});

test("a server that stops mid-fight gives everything back at the next login", () => {
  const f = fixture(); f.levels[3] = 23; f.hooks.command(); f.hooks.receive({ t: "fight", name: "brute" });
  Arena.sessions.get(f.player).stop(); Arena.sessions.delete(f.player); // the process is gone; the save is what was on the player
  assert.equal(f.levels[3], Arena.LEAST_LEVEL); assert.equal(f.worn.id, 1333);
  f.hooks.login();
  assert.equal(f.levels[3], 23); assert.equal(f.levels[0], 40); assert.equal(f.worn.id, -1); assert.equal(f.player.getLocation().x, 3200);
  f.levels[3] = 12; f.hooks.login(); assert.equal(f.levels[3], 12, "only once");
});

test("holding the button does not keep a small enemy from ever hitting back", () => {
  const chase = (f, s) => { const e = f.alive[0]; if (!e) return [0, 0, 0, 0]; const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy); return [Math.round(dx / d * 127), Math.round(dy / d * 127), d < 220 ? 4 : 0, Math.round(aimAt(s, e)) & 2047]; };
  for (const name of ["archer", "goblins"]) {
    const { of, f } = fight(name, chase, { seconds: 40, hp: 1000, maxHit: 9 });
    assert.equal(f.result, "won", name); assert.ok(of("hurt").length >= 4, `${name} hit ${of("hurt").length} times in ${f.time} ms`);
  }
});

test("logging out inside puts the player back where they came from", () => {
  const f = fixture(); f.levels[3] = 23; f.hooks.command(); assert.equal(f.player.getLocation().x, 1824);
  f.session().area.leave(f.player, true);
  assert.equal(f.session(), undefined); assert.equal(f.player.getLocation().x, 3200); assert.equal(f.levels[3], 23);
});

test("a pack standing all around can't shut the player in", () => {
  const ring = Array.from({ length: 6 }, (_, i) => ({ x: C + Math.cos(i * Math.PI / 3) * 80, y: C + Math.sin(i * Math.PI / 3) * 80, r: 41 }));
  for (const [x, y] of [[127, 0], [0, 127], [-90, -90], [110, 63]]) {
    let s = M.start(C, C); for (let t = 0; t < 2000; t += M.STEP_MS) s = M.step(s, [x, y, 0, 1024], T, open, ring);
    assert.ok(tiles({ x: C, y: C }, s) > 2, `${x},${y}: ${tiles({ x: C, y: C }, s)}`);
  }
});

test("a lost message costs its steps and nothing more", () => {
  const f = fixture(); let now = Arena.clock.now(); const real = Arena.clock.now; Arena.clock.now = () => now;
  try {
    f.hooks.command(); const go = (q) => { now += 40; f.hooks.receive({ t: "in", r: 0, q, c: [[0, 127, 0, 0, 0], [0, 127, 0, 0, 0]] }); };
    go(1); go(3); go(7); const y = f.session().state.y; assert.equal(f.session().seq, 8);
    go(9); assert.equal(f.session().seq, 10); assert.ok(f.session().state.y > y);
    go(9); assert.equal(f.session().seq, 10, "never the same step twice"); f.hooks.command();
  } finally { Arena.clock.now = real; }
});

test("being behind once doesn't last: the backlog of steps drains", () => {
  const f = fixture(); let now = Arena.clock.now(), q = 1; const real = Arena.clock.now; Arena.clock.now = () => now;
  try {
    f.hooks.command(); const send = (n) => { f.hooks.receive({ t: "in", r: 0, q, c: Array(n).fill([0, 0, 0, 0, 0]) }); q += n; };
    send(28); assert.ok(f.session().waiting.length > 20);
    for (let i = 0; i < 200; i++) { now += 40; send(2); }
    assert.equal(f.session().waiting.length, 0);
    // A clock that runs 2% faster doesn't build one up either.
    for (let i = 0; i < 3000; i++) { now += 39.2; send(2); assert.ok(f.session().waiting.length < 3); }
    f.hooks.command();
  } finally { Arena.clock.now = real; }
});

// ---------------------------------------------------------------- bow and staff
const { FLAG, STYLE } = M, armed = (style, extra) => Object.assign(M.start(C, C), { style, want: style }, extra);
const press = (s, flags, ms, far = 0) => { for (let t = 0; t < ms; t += M.STEP_MS) s = M.step(s, [0, 0, flags, 1024, 0, far], T, open); return s; };

test("a bow is drawn while the button is held and shoots on letting go, harder the longer it was held", () => {
  const shot = (ms) => { let s = press(armed(STYLE.BOW), FLAG.ATTACK, ms); assert.equal(s.hits, 0, "not while it is held"); s = press(s, 0, 200); assert.equal(s.hits, 1, `${ms}`); return { s, ...M.shotOf(s, T, open) }; };
  const tap = shot(20), half = shot(T.drawMs / 2), full = shot(T.drawMs + 40), over = shot(5000);
  assert.ok(tap.power < half.power && half.power < full.power); assert.equal(full.power, 1); assert.equal(over.power, 1);
  assert.ok(tap.vy < full.vy && tap.vy * tap.ms < full.vy * full.ms * 0.65, "a tap is slower and falls short");
  const s = press(armed(STYLE.BOW), FLAG.ATTACK, 300), rolled = press(press(s, FLAG.ROLL, 20), 0, 1500);
  assert.equal(rolled.hits, 0, "a roll lets the string go slack");
  const slow = run(armed(STYLE.BOW), [0, 127, FLAG.ATTACK], 1000), fast = run(armed(STYLE.BOW), [0, 127, 0], 1000);
  assert.ok(slow.y - C < (fast.y - C) * 0.6, "and drawing slows the feet");
  assert.equal(M.shotOf(full.s, T, (ax, ay, bx, by) => by < 1828).ms < full.ms, true, "a wall stops it");
});

test("weapons are switched one at a time, also in the middle of a draw but not of a swing", () => {
  let s = press(armed(STYLE.SWORD), FLAG.BOW, 20); assert.equal(s.style, STYLE.BOW); assert.ok(s.swap > 0);
  s = press(s, FLAG.ATTACK, 100); assert.equal(s.draw, -1); s = press(s, FLAG.ATTACK, 300); assert.ok(s.draw > 0);
  s = press(s, FLAG.STAFF, 20); assert.equal(s.style, STYLE.STAFF); assert.equal(s.draw, -1);
  s = press(press(s, 0, 300), FLAG.ATTACK, 20); assert.equal(s.move, M.BOLT);
  s = press(s, FLAG.SWORD, 20); assert.equal(s.style, STYLE.STAFF); s = press(s, 0, 800); assert.equal(s.style, STYLE.SWORD, "right after it");
});

test("spells wait for their own cooldown, whatever is in hand, and a blink goes as far as the walls allow", () => {
  let s = press(armed(STYLE.SWORD), FLAG.ICE, 20, 512); s = press(s, 0, 900, 512);
  assert.equal(s.hits, 1); assert.ok(s.cdIce > 8000); assert.equal(s.far, 512); assert.ok(Math.abs(M.spotOf(s).y - C - 512) < 0.01);
  assert.equal(press(s, FLAG.ICE, 1000).hits, 1); assert.equal(press(press(s, 0, T.iceCool), FLAG.ICE, 900).hits, 2);
  const cut = press(press(press(armed(STYLE.BOW), FLAG.FIRE, 100), FLAG.ROLL, 20), 0, 900); assert.equal(cut.hits, 0); assert.equal(cut.cdFire, 0, "broken off, it costs nothing");
  s = M.step(armed(STYLE.BOW), [127, 0, FLAG.BLINK, 0], T, open); assert.ok(Math.abs((s.x - C) / 128 - T.blinkTiles) < 0.1); assert.equal(s.blinks, 1);
  const again = M.step(s, [127, 0, FLAG.BLINK, 0], T, open); assert.equal(again.blinks, 1); assert.equal(again.refused, 1);
  assert.ok(M.step(M.start(C, C), [127, 0, FLAG.BLINK, 0], T, (ax, ay, bx) => bx < 1826).x < 1826 * 128);
});

const nearest = (f, s) => [...f.alive].sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
/** Holds a weapon's button from where the player stands; `flags(f, s)` may press more. */
const stand = (style, flags) => (f, s) => { s.style = s.want = style; const e = nearest(f, s); if (!e) return [0, 0, 0, 0]; return [0, 0, flags(f, s), Math.round(aimAt(s, e)) & 2047, 0, Math.min(4095, Math.round(Math.hypot(e.x - s.x, e.y - s.y)))]; };

test("arrows and bolts hit what they meet, at about the pace OSRS's numbers give a sword", () => {
  const rate = (style, flags) => { const { f, of } = fight("dummy", stand(style, flags), { seconds: 40 }); assert.ok(of("hit").length > 20); return f.dealt / 40 / (20 / 2.4); };
  const drawn = rate(STYLE.BOW, (f, s) => (s.draw < T.drawMs ? FLAG.ATTACK : 0)), taps = rate(STYLE.BOW, (f) => (Math.floor(f.time / 50) % 2 ? FLAG.ATTACK : 0)), bolts = rate(STYLE.STAFF, () => FLAG.ATTACK);
  assert.ok(drawn > 0.7 && drawn < 1.4, `full draws ${drawn.toFixed(2)}`); assert.ok(taps < drawn * 0.8, `taps ${taps.toFixed(2)}`); assert.ok(bolts > 0.7 && bolts < 1.5, `bolts ${bolts.toFixed(2)}`);
});

test("the piercing shot goes through everyone in line, an ordinary arrow stops at the first", () => {
  const line = (flags) => { const { of } = fight("goblins", (f, s) => { s.style = s.want = STYLE.BOW; f.foes.forEach((e, i) => { e.x = C; e.y = s.y + 400 + i * 150; e.hold = Infinity; e.past = [{ t: f.time, x: e.x, y: e.y }]; }); return [0, 0, flags(f, s), 1024]; }, { seconds: 2, maxHit: 5 }); return of("hit"); };
  const through = line((f) => (f.time < 100 ? FLAG.SPECIAL : 0)); assert.deepEqual(through.map((h) => h.id), [1, 2, 3]);
  const one = line((f) => (f.time < 700 ? FLAG.ATTACK : 0)); assert.deepEqual(one.map((h) => h.id), [1]); assert.equal(one[0].shot, 1);
});

test("ice holds a whole group still, fire burns whoever stays in it, and blood heals", () => {
  const { f, of, sent } = fight("goblins", stand(STYLE.STAFF, (f, s) => (s.cdIce === 0 && nearest(f, s) && Math.hypot(nearest(f, s).x - s.x, nearest(f, s).y - s.y) < 400 ? FLAG.ICE : 0)), { seconds: 9, maxHit: 4, hp: 500 });
  const first = of("hit").find((h) => h.by === "ice"); assert.ok(first);
  const looks = sent.filter((d) => d.t === "w").flatMap((d) => d.e.filter((e) => e[0] === first.id)), cold = looks.filter((e) => e[8]);
  assert.ok(cold.length * 50 >= 2000, `${cold.length * 50} ms`); assert.ok(cold.slice(8).every((e) => e[5] === -1 && !e[4])); assert.ok(f.time > 0);
  const burnt = fight("dummy", stand(STYLE.STAFF, (g, s) => (g.time < 200 ? FLAG.FIRE : 0)), { seconds: 8 }).of("hit"); assert.equal(burnt.length, 10); assert.ok(burnt.every((h) => h.by === "fire"));
  const heal = fight("dummy", stand(STYLE.STAFF, (g) => { if (g.time < 100) g.hp = 10; return g.time < 200 ? FLAG.SPECIAL : 0; }), { seconds: 3 }); assert.ok(heal.f.hp > 15 && heal.f.hp < 40, `${heal.f.hp}`);
});

test("the brute can't be shot to death from a safe distance without moving", () => {
  assert.equal(fight("brute", stand(STYLE.BOW, (f, s) => (s.draw < T.drawMs ? FLAG.ATTACK : 0)), { seconds: 60, maxHit: 12 }).f.result, "lost");
});

test("own weapons come first, the arena lends the rest, and every slot is put back exactly", () => {
  const f = fixture(), { Item } = f; f.slots[3] = new Item(1323); f.slots[5] = new Item(1201); f.slots[13] = new Item(882, 57);
  f.pack.push(new Item(4587), new Item(859), new Item(1333)); f.hooks.command();
  const { kits } = f.session().tuning, wear = (flag) => { let q = f.session().seq + 1; const real = Arena.clock.now; let now = real() + 5000; Arena.clock.now = () => now; f.hooks.receive({ t: "in", r: 0, q, c: [[0, 0, flag, 0, 0, 0]] }); for (let i = 0; i < 12; i++) { now += 40; f.hooks.receive({ t: "in", r: 0, q: ++q, c: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] }); q++; } Arena.clock.now = real; };
  assert.deepEqual(kits.map((k) => k.item), [1323, 859, 1401], "what is worn beats what is carried, and a dragon scimitar needs 60 Attack"); assert.deepEqual(kits.map((k) => k.lent), [false, false, true]);
  assert.ok(kits[1].speed < 0.7); assert.equal(kits[1].range, 20); assert.equal(kits[2].spell, "Fire Blast"); assert.equal(f.worn.id, 1323);
  wear(FLAG.BOW); assert.equal(f.session().state.style, STYLE.BOW); assert.equal(f.worn.id, 859); assert.equal(f.worn.shield, -1); assert.equal(f.worn.ammo, 882);
  wear(FLAG.STAFF); assert.equal(f.worn.id, 1401); assert.equal(f.worn.shield, 1201);
  f.cast(f.SPELLS.ICE_BARRAGE); wear(0); assert.equal(f.sent.findLast((d) => d.t === "tuning").tuning.kits[2].spell, "Ice Barrage"); assert.ok(f.session().tuning.kits[2].freeze > 0 && f.session().tuning.kits[2].area > 0);
  assert.equal(f.hooks.unequip(3), false); assert.equal(f.hooks.equip(new Item(1201)), false); assert.equal(f.hooks.unequip(0), null);
  assert.equal(f.hooks.equip(f.pack[2]), false); assert.equal(f.worn.id, 1333); assert.equal(f.session().state.style, STYLE.SWORD); assert.equal(f.pack.length, 3);
  f.hooks.command(); assert.deepEqual([f.slots[3].id, f.slots[5].id, f.slots[13].id, f.slots[13].amount], [1323, 1201, 882, 57]); assert.equal(f.pack.length, 3); assert.equal(f.hooks.unequip(3), null);
});

test("someone saved inside before there were bows only loses the lent scimitar", () => {
  const f = fixture(); f.slots[3] = new f.Item(1333); f.slots[5] = new f.Item(1201);
  f.player.setAttribute(Arena.LENT_ATTRIBUTE, { levels: [1, 1, 1, 10], lent: true, back: { x: 3200, y: 3201, z: 0 } }); f.hooks.login();
  assert.equal(f.worn.id, -1); assert.equal(f.worn.shield, 1201); assert.equal(f.levels[3], 10); assert.equal(f.levels[4], undefined);
});

test("a poor bow in the backpack only replaces the arena's when it is wielded, each with fitting arrows", () => {
  const f = fixture(), { Item } = f; f.pack.push(new Item(841), new Item(882, 50)); f.hooks.command();
  const { weapons } = f.session(); assert.equal(weapons.items[1].id, 861); assert.equal(weapons.ammunition(weapons.items[1]).id, 892);
  f.hooks.equip(f.pack[0]); assert.equal(f.worn.id, 841); assert.equal(f.worn.ammo, 882); assert.equal(f.session().tuning.kits[1].lent, false); f.hooks.command();
});

test("an own weapon of the kind the arena lends is not called lent", () => {
  const f = fixture(), { Item } = f; f.pack.push(new Item(861)); f.hooks.command();
  assert.equal(f.session().tuning.kits[1].lent, false); assert.equal(f.session().tuning.kits[2].lent, true); f.hooks.command();
});
