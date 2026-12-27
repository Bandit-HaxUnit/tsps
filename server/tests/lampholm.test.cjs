"use strict";
// Lampholm, without a server: every gate has both its ends, nothing the plugin names is missing, and only who should arrive there does.
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("node:fs"), path = require("node:path");
const D = "../plugins/areas/lampholm/", need = (name) => require(`${D}${name}.Lampholm`), S = need("Shared"), Gates = need("Gates"), Kit = need("Kit"), Keeper = need("Keeper"), Arrive = need("Arrive"), Tour = need("Tour"), Talk = need("Talk"), Voice = require("../plugins/areas/tour/Voice.Tour");
class Location { constructor(x, y, z = 0) { Object.assign(this, { x, y, z }); } getX() { return this.x; } getY() { return this.y; } getZ() { return this.z; } clone() { return new Location(this.x, this.y, this.z); } }
let start = true; const placed = [], LUMBRIDGE = new Location(3222, 3218), sent = [];
class GameObject { constructor(id, l) { this.id = id; this.l = l; } }
class Graphic {}
let fighting = false;
S.bind({ getPluginConfig: () => start, emitCustomEvent: (name) => sent.push(name), core: { Location, GameObject, Graphic, GameConstants: { DEFAULT_LOCATION: LUMBRIDGE }, ObjectManager: { register: (o) => placed.push(o) }, World: { getPlayers: () => [] }, CacheDefinitions: { getCustomSpotanimId: () => 1 }, CombatFactory: { inCombat: () => fighting }, TeleportHandler: { checkReqs: () => true }, Skill: Object.fromEntries(Kit.SKILLS.map((n) => [n.toUpperCase(), n])) } });
const tile = (l) => [l.x, l.y];
function person(at = [3222, 3218]) {
  const kept = {}; const queue = { reset: () => queue, setBlockMovement: (v) => { p.held = v; return queue; } };
  const p = { said: [], at: new Location(...at), open: -1, getAttribute: (k) => kept[k], setAttribute: (k, v) => { kept[k] = v; }, sendMessage(t) { this.said.push(t); }, getLocation() { return this.at; }, moveTo(l) { this.at = l; }, getMovementQueue: () => queue, getHitpoints: () => 10, isRegistered: () => true, getInterfaceId: () => p.open, getProfile: () => "main" };
  return p;
}
const ticks = (n, unit = S) => { for (let k = 0; k < n; k++) unit.tick(); };

test("every gate of the island leads to its area, and the area's own gate leads back to it", () => {
  Gates.stand(); assert.equal(placed.length, 8);
  for (const [key, { base, back }] of Object.entries(Gates.WORLDS)) {
    const p = person(); Gates.enter(key)({ player: p }); ticks(3); assert.deepEqual(tile(p.at), [base.x + back[0] + 1, base.y + back[1] - 1], key); assert.equal(p.held, false);
    assert.ok(placed.some((o) => o.id === S.LOC[`back_${key}`] && o.l.x === base.x + back[0])); Gates.home(key)({ player: p }); ticks(3); assert.deepEqual(tile(p.at), tile(S.at(...S.PLACE.gates[key].front)), key);
  }
});
test("nobody leaves in the middle of a fight, and a second click does nothing", () => {
  const p = person(); fighting = true; Gates.enter("faelwyn")({ player: p }); ticks(3); assert.deepEqual(tile(p.at), tile(LUMBRIDGE)); fighting = false;
  Gates.enter("faelwyn")({ player: p }); Gates.enter("harrowfield")({ player: p }); ticks(4); assert.equal(p.at.y, Gates.frontOf(Gates.WORLDS.faelwyn).y);
});
test("the Sundered God leaves people in front of the dark gate", () => { const front = S.at(...S.PLACE.gates.sundered.front), { OUTSIDE } = require("../plugins/bosses/sundered/Shared.SunderedGod"); assert.deepEqual([OUTSIDE.x, OUTSIDE.y], tile(front)); });
test("the keeper has something to say about every gate, and all the pieces exist", () => {
  assert.deepEqual(Object.keys(Keeper.ABOUT).sort(), Object.keys(S.PLACE.gates).sort()); for (const key of Object.keys(S.PLACE.gates)) assert.ok(S.LOC[`gate_${key}`], key);
  for (const name of ["kitchest", "bankchest", "lampbook", "firstlamp"]) assert.ok(S.LOC[name], name); assert.ok(S.NPC.lh_lamplighter);
});
test("the kit chest only ever raises levels", () => {
  const p = person(); p.getSkillManager = () => ({ getMaxLevel: (skill) => (skill === "attack" ? 99 : 40) }); const { skills } = Kit.setupOf(p, "melee"); assert.equal(skills.attack, undefined); assert.equal(skills.strength, 99);
  for (const kit of Object.values(Kit.KITS)) assert.ok(kit.inventory.length <= 28);
});
test("a new player starts here, designs a character, isn't asked for a mode, and sees the film once", () => {
  let films = 0; Arrive.setFilm(() => films++); const p = person(); Arrive.login({ player: p, isNewAccount: true }); assert.ok(S.isHere(p)); p.setAttribute("ironman:initial-setup-pending", true);
  p.open = 679; ticks(10, Arrive); assert.equal(films, 0); Arrive.designed({ player: p }); assert.equal(p.getAttribute("ironman:initial-setup-pending"), false); p.open = -1; ticks(10, Arrive); assert.equal(films, 1);
  Arrive.login({ player: p, isNewAccount: false }); ticks(10, Arrive); assert.equal(films, 1);
});
test("whoever logged out before the film sees it next time; bots and old players are left alone", () => {
  let films = 0; Arrive.setFilm(() => films++); const p = person(); Arrive.login({ player: p, isNewAccount: true }); Arrive.login({ player: p, isNewAccount: false }); ticks(10, Arrive); assert.equal(films, 1);
  const bot = person(); Arrive.login({ player: bot, isNewAccount: true }); Arrive.skip({ player: bot }); ticks(10, Arrive); assert.deepEqual(tile(bot.at), tile(LUMBRIDGE)); const old = person([3000, 3000]); Arrive.login({ player: old, isNewAccount: false }); assert.deepEqual(tile(old.at), [3000, 3000]); assert.equal(films, 1);
});
test("the dead arrive here unless their place has a rule of its own, and none of it happens where the world doesn't ask for it", () => {
  const p = person(), event = { player: p, handled: false }; Arrive.respawn(event); assert.ok(S.isHere(p) && event.handled); const q = person(); Arrive.respawn({ player: q, handled: true }); assert.deepEqual(tile(q.at), tile(LUMBRIDGE));
  start = false; try { const r = person(), e = { player: r, handled: false }, t = {}; Arrive.respawn(e); Arrive.teleport(t); Arrive.login({ player: r, isNewAccount: true }); assert.ok(!e.handled && !t.destination && !S.isHere(r)); } finally { start = true; }
});
test("the film shows every area, each inside its own land, with a voice for every line", () => {
  const lines = require("../plugins/areas/lampholm/voice/lines.json"); assert.equal(Tour.SHOTS.length, 10);
  for (const shot of Tour.SHOTS) { assert.ok(lines[shot.name] > 1, shot.name); assert.ok(fs.existsSync(path.join(__dirname, D, "voice", `${shot.name}.mp3`))); }
  for (const { base } of Object.values(Gates.WORLDS)) assert.ok(Tour.SHOTS.some(({ stand: [x, y] }) => x >= base.x && x < base.x + 192 && y >= base.y && y < base.y + 192));
});
test("every page of a conversation with the keeper is recorded, the player's in both voices, and nothing else is kept", () => {
  const script = Talk.script(Keeper.LINES), lines = require("../plugins/areas/lampholm/talk/lines.json"); assert.deepEqual(Object.keys(lines).sort(), Object.keys(script).sort());
  for (const name of Object.keys(script)) { assert.ok(lines[name] > 0.3, name); assert.ok(fs.existsSync(path.join(Talk.FOLDER, `${name}.mp3`)), name); }
  assert.deepEqual(fs.readdirSync(Talk.FOLDER).filter((f) => f.endsWith(".mp3")).length, Object.keys(script).length);
});
test("a page is spoken once in the right voice, a new page takes over, and walking away ends it", (t) => {
  const heard = [], real = { ...Voice }; t.after(() => Object.assign(Voice, real)); Object.assign(Voice, { load() {}, play: (_p, name) => heard.push(name), stop: () => heard.push("stop") });
  class Line { constructor(k, ...rest) { this.k = k; this.rest = rest; } send() {} } class Action { constructor(k, { execute }) { this.send = execute; } }
  Object.assign(S.core(), { NpcDialogue: Line, PlayerDialogue: Line, ActionDialogue: Action, DialogueChainBuilder: class { constructor() { this.all = []; } add(l) { this.all.push(l); } } });
  let chain, active = true, male = false, after = 0; const p = person(); p.getAppearance = () => ({ isMale: () => male }); p.getDialogueManager = () => ({ startDialogues: (b) => { chain = b.all; }, isActive: () => active }); p.getPacketSender = () => ({ sendInterfaceRemoval() {} });
  Talk.say(p, [["player", "Goodbye."], [{ id: 1, name: "x" }, "There."]], () => after++); chain[0].send(p); chain[0].send(p); assert.deepEqual(heard, [Talk.nameOf("lf", "Goodbye.")]); chain[1].send(p); assert.equal(heard.at(-1), Talk.nameOf("lk", "There."));
  Talk.tick(); assert.equal(heard.length, 2); active = false; Talk.tick(); Talk.tick(); assert.deepEqual(heard.slice(2), ["stop"]);
  active = true; chain[0].send(p); chain[2].send(p); assert.equal(heard.at(-1), "stop"); assert.equal(after, 1); male = true; Talk.pick(p, "Goodbye."); active = false; Talk.tick(); assert.equal(heard.at(-1), Talk.nameOf("lm", "Goodbye."));
});
test("every gate that stands there is listened to, by the name it has in the game", { skip: !require("node:fs").existsSync(require("node:path").join(__dirname, "../../forge/lampholm/out/pieces.json")) && "not built" }, () => {
  const pieces = require("../../forge/lampholm/out/pieces.json"), known = new Set(Gates.LABELS.map(([label, option]) => `${label}/${option}`));
  for (const key of Object.keys(Gates.WORLDS)) for (const end of ["gate", "back"]) { const piece = pieces.find((p) => p.name === `${end}_${key}`); assert.ok(piece, `${end}_${key}`); for (const option of piece.actions.filter(Boolean)) assert.ok(known.has(`${piece.label}/${option}`), `nobody listens to ${piece.label}, ${option}`); }
});
