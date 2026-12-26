"use strict";

/**
 * The crown of the citadel, where Ithrenn of the Silverbough and Maevara of the Duskbloom have been fighting each other for longer than
 * anybody can say. They hurt nobody else, until somebody makes up their mind: a blow at either only brings up the question.
 *   beside one   the other is the foe, and whoever you chose fights with you: a little harm, and a hand when you are badly hurt
 *   against both both of them, at once. When one goes down the other loses their head
 * Nothing can be changed half way: a blow at the one who is helping you is refused. The ground is marked before it is hit.
 *   Ithrenn   sweep   the half of the floor before them, and then the half behind. Step through
 *             charge  a lane three wide, to the other side of the crown
 *             leap    onto you: two steps in every direction
 *             rain    arrows, where you are, four times over. Keep walking
 *             storm   leaves in stripes over the whole crown, and then the stripes between them
 *   Maevara   beams   moonlight in a cross, then in the corners, four times over
 *             moons   four moons on the floor, and each goes off two steps wide
 *             tide    everything within two steps of her, and then everything further out
 *             eclipse the whole crown, but for the green rings
 *   both      shots: the word tells which prayer. "Loose": missiles. "Leaf" and "Moon": magic
 */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Story = require("./Story.Faelwyn");
const Voice = require("../tour/Voice.Tour");
const SPOKEN = require("./spoken.json");
const { NPC } = S;

const { x: CX, y: CY } = S.PLACE.crown, IN = [96, 96], DOWN = [96, 93], BUILD = "elflord", TALKS = 100, KNEEL = 14, ALONE = 25, PER_EXTRA_PLAYER = .6;
const LEADERS = { silver: { key: "ithrenn", name: "Ithrenn", at: [93, 103], hits: "slash", poses: ["swing", "stab"] }, dusk: { key: "maevara", name: "Maevara", at: [99, 103], hits: "moonbeam", poses: ["cast", "swing"] } };
const inCrown = (x, y) => { const a = Math.abs(x - CX), b = Math.abs(y - CY); return a <= 8 && b <= 8 && a + b <= 12; };
/** Alone with one of them as the foe, and against both. */
const SPEC = {
  one: { hitpoints: 470, more: { silver: 1, dusk: 1.35 }, defence: 128, bonuses: [44, 48, 30, 44, 44], pace: [3, 2], half: 1 / 2, SWEEP: [19, 29], CHARGE: [20, 31], LEAP: [21, 32], RAIN: [17, 26], STORM: [20, 30], BEAM: [17, 26], MOON: [20, 31], TIDE: [20, 30], ECLIPSE: [28, 38], SHOT: [13, 20], SCRATCH: [2, 6] },
  both: { hitpoints: 330, defence: 135, bonuses: [50, 52, 32, 45, 48], pace: [3, 2], half: 0, SWEEP: [20, 30], CHARGE: [22, 32], LEAP: [23, 33], RAIN: [17, 26], STORM: [21, 31], BEAM: [17, 26], MOON: [21, 31], TIDE: [21, 31], ECLIPSE: [30, 42], SHOT: [14, 21], SCRATCH: [2, 6] },
};
/** What one of them has alone: Maevara is easier to step away from, and lasts longer for it. */
const alone = (side) => Math.round(SPEC.one.hitpoints * SPEC.one.more[side]);
const ORDER = {
  silver: [["rain", "sweep", "shots", "charge", "storm", "leap", "shots"], ["leap", "sweep", "storm", "shots", "rain", "charge", "sweep", "shots"]],
  dusk: [["beams", "tide", "shots", "moons", "eclipse", "beams", "shots"], ["moons", "tide", "beams", "shots", "eclipse", "moons", "beams", "shots"]],
  both: ["silver rain", "dusk tide", "dusk shots", "silver charge", "dusk moons", "silver shots", "dusk eclipse", "silver sweep", "dusk beams", "silver storm", "dusk shots", "silver leap"],
};
/** What the one who is left can do: everything of their own, and some of what the other taught them. */
const GRIEF = { silver: ["leap", "sweep", "rain", "shots", "eclipse", "charge", "storm", "shots", "moons"], dusk: ["beams", "moons", "tide", "shots", "storm", "eclipse", "beams", "shots", "charge"] };
const PATCHES = [[-5, -5], [5, -5], [-5, 5], [5, 5], [0, 6], [0, -5]].map(([x, y]) => [CX + x, CY + y]);
const HELP = { every: 6, hurts: [2, 5], least: .12, mends: 70, below: .5, heals: [12, 18] };

const tile = (x, y) => S.at(x, y, 1), local = (entity) => S.local(entity.getLocation()), roomOf = (player) => S.onCrown(player.getLocation()) && !player.getPrivateArea?.() && !S.watching(player);
const open = (x, y) => inCrown(x, y) && !S.core().RegionManager.blocked(tile(x, y), null); let tiles = null;
const floor = () => (tiles ??= Array.from({ length: 289 }, (_, k) => [CX - 8 + k % 17, CY - 8 + Math.floor(k / 17)]).filter(([x, y]) => open(x, y)));
const people = () => S.everybody().filter((p) => E.alive(p) && roomOf(p));
const up = { silver: null, dusk: null }; let fight = null, away = 0, kneeling = [], clock = 0, chosen = () => {};
/** Whoever beat them has to say what becomes of it: Endings.Faelwyn. */
const onBeaten = (listener) => { chosen = listener; };
function make(side, maximum, spec, [x, y] = LEADERS[side].at, free = false) {
  const l = tile(x, y), npc = S.api().spawnNpc({ id: NPC[`fw_${LEADERS[side].key}${free ? "_free" : ""}`], x: l.getX(), y: l.getY(), z: 1, wanderRadius: 0 }); if (!npc) return null;
  npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep", "combat:no-regen", "movement:walk-through-entities"]) npc.setFlag(flag); if (free) return npc;
  npc.setMaxHitpoints(maximum); npc.setHitpoints(maximum); npc.setCombatOverride({ stats: [1, 1, spec.defence, 120, 1, 0, 0, 0, 0, 0, ...spec.bonuses, 0, 0, 0, 0, 0], maxHit: 0 }); npc.setDefenceLevel(spec.defence); npc.setDefenceBonusOverrides(spec.bonuses); return npc;
}
function rest() {
  if (fight || away > 0) return; for (const npc of kneeling) S.api().removeNpc(npc); kneeling = [];
  for (const side of Object.keys(up)) { if (!up[side]) up[side] = make(side, alone(side), SPEC.one); } for (const side of Object.keys(up)) up[side]?.setPositionToFace(tile(...LEADERS[S.other(side)].at));
}
/** While nobody interferes: a blow, and an answer. They never hit. They have had a great deal of practice at it. */
function duel() {
  if (fight || !up.silver || !up.dusk || clock % 5) return; const here = people(); if (!here.length) return; const side = clock % 10 ? "silver" : "dusk", me = LEADERS[side], other = S.other(side);
  up[side].setPositionToFace(tile(...LEADERS[other].at)); up[other].setPositionToFace(tile(...me.at)); E.pose(up[side], BUILD, S.pick(me.poses)); E.later(1, () => { if (fight || !up[other]) return; E.pose(up[other], BUILD, "block"); E.graphic(here, me.hits, tile(...LEADERS[other].at)); });
  if (Math.random() < .12) up[side].forceChat(S.pick(side === "silver" ? ["You left Sael there!", "Say it. Say where!", "Left foot, Maevara. It's always your left foot."] : ["In a ditch, Ithrenn!", "You never even asked me!", "You're slower than you were in spring."]));
}

class Fight {
  /** mode: the side somebody has chosen to stand beside, or "both" to stand against both. */
  constructor(mode) {
    this.mode = mode; this.spec = SPEC[mode === "both" ? "both" : "one"]; this.foes = mode === "both" ? ["silver", "dusk"] : [S.other(mode)]; this.ally = mode === "both" ? null : mode; this.downs = new Set(); this.clock = 0; this.queue = []; this.turn = 0; this.phase = 0; this.next = Infinity; this.immune = true; this.shown = new Set(); this.held = {}; this.alone = 0; this.lastHelp = 0;
  }
  get here() { return this.seen ??= people(); }
  get busy() { return this.over || this.spoken; }
  get standing() { return this.foes.filter((side) => !this.downs.has(side)); }
  npc(side) { return up[side]; }
  in(ticks, run) { this.queue.push({ at: this.clock + ticks, run }); }
  graphic(name, x, y, options) { E.graphic(this.here, name, tile(x, y), options); }
  pose(side, move) { if (up[side]) E.pose(up[side], BUILD, move); }
  shout(side, text) { up[side]?.forceChat(text); }
  speak(side, key) { this.shout(side, SPOKEN[key]); for (const p of this.here) Voice.play(p, key); }
  tell(text, to = this.here) { for (const p of to) p.sendMessage(`<col=2a5a4a>${text}</col>`); }
  middle(side) { return local(up[side]); }
  far(player, [x, y]) { const [u, v] = local(player); return Math.max(Math.abs(u - x), Math.abs(v - y)); }
  target(side) { return [...this.here].sort((a, b) => this.far(a, this.middle(side)) - this.far(b, this.middle(side)))[0]; }
  face(side, to) { if (to) up[side].setPositionToFace(to.getLocation()); }
  hold(side, ticks) { this.held[side] = this.clock + ticks; }
  marked(list, damage, effect, options) { const real = list.filter(([x, y]) => open(x, y)); E.strike(() => (this.over ? [] : this.here), real.map(([x, y]) => tile(x, y)), damage, effect, { ...options, still: () => !this.busy }); }
  round([x, y], r) { const out = []; for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.push([x + dx, y + dy]); return out; }
  get pace() { return this.spec.pace[this.phase]; }

  // ---------------------------------------------------------------- the start and the end
  wake() {
    const wounds = 1 + PER_EXTRA_PLAYER * (Math.max(1, this.here.length) - 1); this.maximum = Math.round((this.mode === "both" ? this.spec.hitpoints : alone(this.foes[0])) * wounds); for (const p of this.here) { Voice.load(p, Object.keys(SPOKEN)); p.getCombat().reset(); }
    for (const side of this.foes) { const old = up[side], at = local(old); S.api().removeNpc(old); up[side] = make(side, this.maximum, this.spec, at); if (up[side]) up[side].__together = this.mode === "both"; }
    if (this.mode === "both") { this.speak("silver", "fwbothith"); this.in(5, () => this.speak("dusk", "fwbothmae")); this.tell("They lower their weapons. They look at each other, for the first time in a long while without wanting anything. Then they both turn round."); }
    else { const [foe] = this.foes; this.speak(this.ally, this.ally === "silver" ? "fwithhelp" : "fwmaehelp"); this.in(6, () => this.speak(foe, foe === "silver" ? "fwithwake" : "fwmaewake")); this.tell(`${LEADERS[this.ally].name} moves half a step to one side, and there is room for you there. ${LEADERS[foe].name} looks at the two of you, and nods, as if at something they had always expected.`); }
    this.in(this.mode === "both" ? 10 : 11, () => { this.immune = false; for (const side of this.foes) this.pose(side, "invoke"); this.next = this.clock + 3; });
    const { Task, TaskManager } = S.core(), self = this; this.task = new (class extends Task { constructor() { super(1, self, false); } execute() { try { self.tick(); } catch (error) { console.error("[Faelwyn] the fight on the crown broke off", error); self.end(); } } })(); TaskManager.submit(this.task);
  }
  end() {
    if (this.over) return; this.over = true; this.task?.stop(); if (fight === this) fight = null;
    for (const player of this.shown) { S.api().emitCustomEvent("boss-hud:hide", { player }); for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, 0, 40); }
    for (const side of Object.keys(up)) { if (up[side] && !(this.won && up[side].getHitpoints() <= 0)) S.api().removeNpc(up[side]); up[side] = null; } if (!this.won) rest();
  }
  bar() {
    const now = new Set(this.here), of = this.standing[0] ?? this.foes[0], at = { current: this.standing.reduce((n, side) => n + up[side].getHitpoints(), 0), maximum: this.maximum * this.foes.length };
    for (const player of now) S.api().emitCustomEvent(this.shown.has(player) && this.bars === of ? "boss-hud:update" : "boss-hud:show", { player, npcId: up[of].getId(), ...at }); this.bars = of;
    for (const player of this.shown) if (!now.has(player)) S.api().emitCustomEvent("boss-hud:hide", { player }); this.shown = now;
  }
  /** A blow that would kill. True when they stay up after it, or go down without dying. */
  survives(npc) {
    const side = this.foes.find((k) => up[k] === npc); if (!side) return false;
    if (this.mode !== "both") { if (this.phase === 0) { npc.setHitpoints(Math.round(this.maximum * this.spec.half)); return true; } if (!this.spoken) { this.spoken = true; this.queue = []; this.speak(side, side === "silver" ? "fwithlast" : "fwmaelast"); } return false; }
    if (this.standing.length > 1) { if (!this.downs.has(side)) this.kneels(side); npc.setHitpoints(1); return true; } if (this.downs.has(side)) { npc.setHitpoints(1); return true; }
    if (!this.spoken) { this.spoken = true; this.queue = []; this.speak(side, side === "silver" ? "fwithlast" : "fwmaelast"); } return false;
  }
  kneels(side) {
    this.downs.add(side); this.phase = 1; this.turn = 0; this.queue = []; this.next = this.clock + 9; const left = S.other(side); for (const p of this.here) p.getCombat().reset(); this.pose(side, "dance"); this.hold(side, Infinity); this.hold(left, 7);
    this.tell(`${LEADERS[side].name} goes down on one knee, and can't get up again. (${LEADERS[left].name} is still standing)`); this.in(2, () => { this.speak(left, left === "silver" ? "fwithgrief" : "fwmaegrief"); this.face(left, this.here[0]); this.pose(left, "invoke"); E.shake(this.here, 4); });
  }
  died(npc) {
    if (this.won || !this.foes.some((k) => up[k] === npc)) return; this.won = true; this.seen = null; const here = this.here, { mode } = this, spots = Object.fromEntries(Object.keys(up).map((k) => [k, local(up[k])])); away = TALKS + 10; this.end();
    for (const p of here) { Story.change(p, { beat: mode }); if (mode !== "both") Respect.add(p, mode, 5); }
    E.later(5, () => { for (const side of Object.keys(LEADERS)) { const beaten = mode !== side, at = beaten ? spots[side] : LEADERS[side].at, them = make(side, 0, null, at, true); if (!them) continue; them.__beaten = beaten; kneeling.push(them); them.setPositionToFace(tile(...spots[S.other(side)])); if (beaten) E.pose(them, BUILD, "kneel"); } for (const p of here) if (E.alive(p) && roomOf(p)) chosen(p); });
  }

  // ---------------------------------------------------------------- what Ithrenn does
  sweep(side) {
    const to = this.target(side); if (!to) return 2; const at = this.middle(side), [px, py] = local(to), dx = px - at[0] || .01, dy = py - at[1]; this.face(side, to); this.pose(side, "swing"); this.speak(side, "fwithsweep"); this.hold(side, 8);
    const half = (sign) => this.round(at, 4).filter(([x, y]) => { const u = x - at[0], v = y - at[1]; return Math.hypot(u, v) <= 4.3 && (u || v) && Math.sign(u * dx + v * dy || 1) === sign; });
    this.marked(half(1), this.spec.SWEEP, "slash"); this.in(4, () => { if (this.busy) return; this.pose(side, "swing"); this.marked(half(-1), this.spec.SWEEP, "slash"); }); return this.pace + 7;
  }
  charge(side) {
    const to = this.target(side); if (!to) return 2; const [x, y] = this.middle(side), [px, py] = local(to), dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1; this.face(side, to); this.pose(side, "stab"); this.shout(side, S.pick(["Out of my way!", "Hold still, then!"])); this.hold(side, 5);
    const lane = floor().filter(([u, v]) => { const a = u - x, b = v - y, along = (a * dx + b * dy) / d; return along > 0 && Math.abs(a * dy - b * dx) / d < 1.6; }), end = lane.reduce((best, t) => (Math.hypot(t[0] - x, t[1] - y) > Math.hypot(best[0] - x, best[1] - y) && Math.abs((t[0] - x) * dy - (t[1] - y) * dx) / d < .8 ? t : best), [x, y]);
    this.marked(lane, this.spec.CHARGE, "slash"); this.in(3, () => { if (this.busy || !up[side]) return; up[side].moveTo(tile(...end)); this.graphic("leaves", ...end); }); return this.pace + 3;
  }
  leap(side) {
    const to = this.target(side); if (!to) return 2; const spot = local(to); this.face(side, to); this.pose(side, "slam"); this.shout(side, "Up!"); this.hold(side, 6); this.graphic("leaves", ...this.middle(side));
    this.marked(this.round(spot, 2), this.spec.LEAP, "leaves", { warn: 4 }); this.in(4, () => { if (this.busy || !up[side]) return; const land = this.round(spot, 1).find(([x, y]) => open(x, y)) ?? spot; up[side].moveTo(tile(...(open(...spot) ? spot : land))); E.shake(this.here, 3); }); return this.pace + 4;
  }
  rain(side) { this.pose(side, "shoot"); this.shout(side, S.pick(["Look up.", "Keep walking. I would."])); for (let k = 0; k < 4; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = local(p); this.marked([[x, y], ...(k ? [[x + S.pick([-1, 1]), y], [x, y + S.pick([-1, 1])]] : [])], this.spec.RAIN, "arrows"); } }); return this.pace + 8; }
  storm(side) { this.pose(side, "invoke"); this.shout(side, "Leaves. All of them!"); this.hold(side, 9); const of = (odd) => floor().filter(([x, y]) => ((x + y) % 4 + 4) % 4 < 2 === odd); this.marked(of(true), this.spec.STORM, "leaves", { warn: 4 }); this.in(5, () => { if (!this.busy) this.marked(of(false), this.spec.STORM, "leaves", { warn: 4 }); }); return this.pace + 9; }

  // ---------------------------------------------------------------- what Maevara does
  beams(side) { this.pose(side, "slam"); this.shout(side, S.pick(["There you are.", "And there.", "Don't look at it."])); for (let k = 0; k < 4; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = local(p); this.marked([[x, y], ...(k % 2 ? [[x + 1, y + 1], [x - 1, y - 1]] : [[x + 1, y], [x - 1, y]])], this.spec.BEAM, "moonbeam"); } }); return this.pace + 8; }
  moons(side) {
    this.pose(side, "cast"); this.shout(side, "Four of them. Count."); this.hold(side, 4); const to = this.target(side), spots = [to ? local(to) : [CX, CY]]; for (let k = 0; k < 60 && spots.length < 4; k++) { const t = S.pick(floor()); if (spots.every((s) => Math.max(Math.abs(s[0] - t[0]), Math.abs(s[1] - t[1])) >= 5)) spots.push(t); }
    for (const t of spots) this.graphic("moon", ...t); this.marked([...new Map(spots.flatMap((t) => this.round(t, 2)).map((t) => [String(t), t])).values()], this.spec.MOON, "moonbeam", { warn: 4 }); return this.pace + 4;
  }
  tide(side) { const at = this.middle(side), ring = (a, b) => floor().filter(([x, y]) => { const d = Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])); return d >= a && d <= b; }); this.pose(side, "swing"); this.shout(side, "In. And out."); this.hold(side, 9); this.marked(ring(0, 2), this.spec.TIDE, "moonbeam", { warn: 4 }); this.in(4, () => { if (this.busy) return; this.graphic("horn", ...at); this.marked(ring(3, 6), this.spec.TIDE, "moonbeam", { warn: 4 }); }); return this.pace + 8; }
  eclipse(side) {
    const ticks = 9, to = this.target(side), l = to ? local(to) : [CX, CY]; this.pose(side, "invoke"); this.speak(side, "fwmaeclipse"); this.hold(side, ticks);
    const spots = PATCHES.map((t) => [Math.max(Math.abs(t[0] - l[0]), Math.abs(t[1] - l[1])), t]).filter(([d]) => d >= 3).sort((a, b) => a[0] - b[0]).slice(0, this.mode === "both" ? 2 : 3).map(([, t]) => t), good = spots.flatMap((t) => this.round(t, 1)).filter(([x, y]) => open(x, y)), key = new Set(good.map(String));
    this.tell("The sky goes out over the crown. (Get into one of the green rings!)"); for (const at of [0, 4]) this.in(at, () => { if (!this.busy) for (const t of good) this.graphic("safe", ...t); });
    this.in(ticks, () => { if (this.busy) return; E.shake(this.here, 4); for (const [x, y] of floor()) if ((x * 3 + y * 5) % 11 === 0) this.graphic("moonbeam", x, y); for (const p of this.here) if (!key.has(String(local(p)))) { E.hurt(p, E.roll(this.spec.ECLIPSE)); p.sendMessage("The moonlight comes down all at once. In the rings it was only cold."); } }); return ticks + this.pace;
  }
  /** Shots at everybody, two and two. The right prayer leaves a scratch. */
  shots(side) {
    const arrow = ["Loose!", "shoot", "shaft", "PROTECT_FROM_MISSILES", "arrows"], spell = side === "silver" ? ["Leaf!", "cast", "leafbolt", "PROTECT_FROM_MAGIC", "leaves"] : ["Moon!", "cast", "moonbolt", "PROTECT_FROM_MAGIC", "moonbeam"], kinds = Array.from({ length: this.mode === "both" ? 3 : 2 }, () => S.pick([arrow, spell]));
    kinds.forEach(([word, pose, effect, prayer, lands], half) => {
      this.in(4 * half, () => { if (this.busy) return; this.shout(side, word); this.face(side, this.target(side)); this.pose(side, pose); });
      for (const k of [2, 3]) this.in(4 * half + k, () => { if (!this.busy && up[side]) for (const p of this.here) E.shoot(up[side], p, effect, (q) => { if (this.busy || !roomOf(q)) return; this.graphic(lands, ...local(q)); E.hurt(q, E.roll(E.praying(q, prayer) ? this.spec.SCRATCH : this.spec.SHOT)); }); });
    }); return 4 * kinds.length + this.pace;
  }

  // ---------------------------------------------------------------- whoever stands beside you
  help() {
    const { ally } = this; if (!ally || this.immune || this.busy) return; const [foe] = this.foes, npc = up[foe], me = LEADERS[ally];
    if (this.clock % HELP.every === 0) { const [x, y] = this.middle(ally), [u, v] = this.middle(foe); up[ally].setPositionToFace(npc.getLocation()); if (Math.max(Math.abs(x - u), Math.abs(y - v)) <= (ally === "silver" ? 2 : 6)) { this.pose(ally, S.pick(me.poses)); this.graphic(me.hits, u, v); const { HitDamage, HitMask } = S.core(), hit = E.roll(HELP.hurts); if (npc.getHitpoints() - hit > this.maximum * HELP.least && (this.phase || npc.getHitpoints() - hit > this.maximum * this.spec.half)) npc.addTickHit(npc.decrementHealth(new HitDamage(hit, HitMask.RED))); } }
    if (this.clock - this.lastHelp >= HELP.mends) { const hurt = this.here.find((p) => p.getHitpoints() < HELP.below * p.getSkillManager().getMaxLevel(S.core().Skill.HITPOINTS)); if (hurt) { this.lastHelp = this.clock; this.shout(ally, ally === "silver" ? "Breathe. I have them." : "Hold on to this."); E.graphic(this.here, "mend", hurt.getLocation()); hurt.heal?.(E.roll(HELP.heals)); } }
  }
  /** One step nearer, unless they are in the middle of something. */
  walks(side, to, reach) {
    if (!to || this.held[side] > this.clock) return; const [x, y] = this.middle(side), gx = to[0] - x, gy = to[1] - y; if (Math.max(Math.abs(gx), Math.abs(gy)) <= reach) return;
    const step = [[Math.sign(gx), Math.sign(gy)], [Math.sign(gx), 0], [0, Math.sign(gy)]].find(([a, b]) => (a || b) && open(x + a, y + b)); if (step) up[side].setCrawling(true).getMovementQueue().walkStep(...step);  // one step in two ticks is drawn as one slow walk, not as step and stop
  }
  tick() {
    if (this.over) return; this.clock++; this.seen = null; const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock); for (const e of due) { if (this.over) return; e.run(); }
    if (this.over || this.standing.some((side) => up[side].getHitpoints() <= 0)) return; this.seen = null; this.bar(); if (!this.here.length) { if (++this.alone > ALONE) this.end(); return; } this.alone = 0;
    for (const side of this.downs) if (this.clock % KNEEL === 0) this.pose(side, "kneel"); this.help(); if (this.immune || this.over) return;
    if (this.mode !== "both" && !this.phase && up[this.foes[0]].getHitpoints() <= this.maximum * this.spec.half) { const [side] = this.foes; this.phase = 1; this.turn = 0; this.queue = []; this.speak(side, side === "silver" ? "fwithhalf" : "fwmaehalf"); this.pose(side, "invoke"); E.shake(this.here, 3); this.next = this.clock + 5; return; }
    if (this.clock % 2 === 0) { for (const side of this.standing) { const to = this.target(side); this.walks(side, to && local(to), side === "silver" ? 1 : 3); if (to && !(this.held[side] > this.clock)) this.face(side, to); } if (this.ally) this.walks(this.ally, this.middle(this.foes[0]), this.ally === "silver" ? 1 : 4); }
    if (this.clock < this.next) return;
    if (this.mode !== "both") { const order = ORDER[this.foes[0]][this.phase]; this.next = this.clock + this[order[this.turn++ % order.length]](this.foes[0]); return; }
    if (this.phase) { const [side] = this.standing, order = GRIEF[side]; this.next = this.clock + this[order[this.turn++ % order.length]](side); return; }
    const [side, move] = ORDER.both[this.turn++ % ORDER.both.length].split(" "); this.next = this.clock + this[move](side);
  }
}

// ---------------------------------------------------------------- the choice
const askedAt = new WeakMap(), close = (player) => player.getPacketSender().sendInterfaceRemoval();
function begin(player, mode) { close(player); if (fight || away > 0 || !up.silver || !up.dusk) { player.sendMessage("Not now. It has begun already, or it is only just over."); return; } if (!roomOf(player)) return; fight = new Fight(mode); fight.wake(); }
function ask(player) {
  S.choose(player, ["Fight MAEVARA, with Ithrenn beside me.", () => sure(player, "silver", "Ithrenn will fight beside you, against Maevara. If you win, it can end with the Silverbough on this hill.")], ["Fight ITHRENN, with Maevara beside me.", () => sure(player, "dusk", "Maevara will fight beside you, against Ithrenn. If you win, it can end with the Duskbloom on this hill.")],
    ["Fight BOTH of them.", () => sure(player, "both", "Nobody will help you. It is the hardest fight in the forest, for twice the reward, and it's the only way to make both of them listen.")], ["Let them be.", () => close(player)]);
}
const sure = (player, mode, text, yes = "Yes. (You can't change your mind half way)") => S.say(player, [["box", text]], () => S.choose(player, [yes, () => begin(player, mode)], ["Let me think.", () => ask(player)]));
const sideOf = (npc) => Object.keys(up).find((side) => up[side] === npc) ?? null;
function mayStrike(event) {
  const { attacker, target } = event; if (!attacker?.isPlayer?.() || !target?.isNpc?.()) return; const side = sideOf(target); if (!side) return; const player = attacker.getAsPlayer?.() ?? attacker;
  if (!fight) { event.allow = false; if (event.method && (askedAt.get(player) ?? -9) + 3 < clock) { askedAt.set(player, clock); E.later(1, () => { if (!fight && roomOf(player)) ask(player); }); } return; }
  const no = fight.ally === side ? `${LEADERS[side].name} is fighting on your side.` : fight.downs.has(side) ? `${LEADERS[side].name} can't fight any more.` : fight.immune ? "They aren't ready yet. Neither are you." : null; if (!no) return;
  event.allow = false; if (event.method && (askedAt.get(player) ?? -9) + 3 < clock) { askedAt.set(player, clock); player.sendMessage(no); }
}
function talk(event) {
  const { player, npc } = event, id = event.npcId ?? npc?.getId(), side = Object.keys(LEADERS).find((k) => [NPC[`fw_${LEADERS[k].key}`], NPC[`fw_${LEADERS[k].key}_free`]].includes(id)); if (!side || !S.onCrown(player.getLocation())) return false;
  if (Story.of(player).beat) { chosen(player); return true; } if (fight || away > 0) { player.sendMessage("This isn't a good moment."); return true; } const them = { id: NPC[`fw_${LEADERS[side].key}`], name: LEADERS[side].name };
  S.say(player, side === "silver" ? [[them, "Not now. I'm winning. ...I've been winning since the spring before last."], [them, "If you've come up here to watch, stand by the stair. If you've come to help, then say whom."]] : [[them, "One moment. Left, left, high, and... there. They always do that."], [them, "You have a look on your face as if you were about to ask who started it. Pick up something sharp, or go home."]], () => ask(player)); return true;
}

// ---------------------------------------------------------------- up and down
function climb(event) {
  if (!S.ours(event, "cit_door")) return false; const { player } = event; if (!Story.heard(player) && !Story.of(player).last) { S.say(player, [["box", "The door is open, and two elves who should be killing each other are leaning on it, one on each side. 'Up there it's private,' says one. 'You don't know what it's about,' says the other. 'You haven't even heard both of us.' (Hear how the war began from both sides first)"]]); return true; }
  player.getMovementQueue().reset(); player.moveTo(tile(...IN)); player.sendMessage(fight ? "They are fighting, up here, and it isn't only with each other." : up.silver ? "Three hundred steps. At the top there is nothing but sky, and two old friends trying to kill each other." : "The crown of the citadel. There is nobody here now but the wind."); return true;
}
const descend = (event) => { if (!S.ours(event, "cit_stairdown")) return false; event.player.getMovementQueue().reset(); event.player.moveTo(S.at(...DOWN)); return true; };
const look = (event) => { if (!S.ours(event, "cit_door")) return false; S.say(event.player, [["box", "White stone, and older than either of them. The marks beside the door count how often it has changed hands. Somebody gave up at eleven thousand."]]); return true; };

// ---------------------------------------------------------------- nobody is lost here
const WAKES = [90, 62];
const keepItems = (event) => { if (S.isHere(event.player)) event.shouldDrop = false; };
function playerDied(event) {
  const { player } = event; if (!S.isHere(player)) return; const { Skill } = S.core(), skills = player.getSkillManager(); event.handled = true; player.moveTo(S.at(...WAKES));
  for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true); player.sendMessage("You wake up on a bed of leaves, by the water. Somebody has carried you here, and folded your hands. When you sit up they are rather embarrassed. (You have lost nothing)");
}
function tick() { clock++; if (clock % KNEEL === 0) for (const npc of kneeling) if (npc.__beaten) E.pose(npc, BUILD, "kneel"); if (away > 0 && --away === 0) rest(); duel(); }
function register(api) {
  api.onCanAttack(mayStrike); api.onNpcBeforeDeath((event) => { if (fight?.survives(event.npc)) event.preventDeath = true; }); api.onNpcDeath((event) => { fight?.died(event.npc); });
  for (const side of Object.keys(LEADERS)) api.onNpcImmune(NPC[`fw_${LEADERS[side].key}`], (event) => { const k = sideOf(event.npc); if (k && (!fight || fight.immune || fight.ally === k || fight.downs.has(k))) event.immune = true; });
  api.onNpcInteraction("Ithrenn, First Blade", { "Talk-to": talk }); api.onNpcInteraction("Maevara, Moonspeaker", { "Talk-to": talk });
  api.onObjectInteraction("Citadel door", { Climb: climb, "Look-at": look }); api.onObjectInteraction("Stair", { "Climb-down": descend }); api.onShouldDropItemsOnDeath(keepItems); api.onPlayerDeath(playerDied);
  Respect.setQuiet((player) => Boolean(fight) && roomOf(player));
}
module.exports = { SPEC, ORDER, GRIEF, LEADERS, PATCHES, IN, DOWN, WAKES, Fight, inCrown, floor, make, rest, begin, ask, talk, mayStrike, onBeaten, climb, tick, register, fight: () => fight, up, away: () => away, skip: () => { if (away > 1) away = 1; } };
