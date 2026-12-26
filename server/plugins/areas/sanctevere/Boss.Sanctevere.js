"use strict";

/**
 * What Hierarch Ansgar's fight and the First's have in common: one of each, in a room of its own, that hurts nobody until somebody
 * raises a hand to it. Whoever is in the room fights together, the ground is marked before it is hit, and a blow that would go
 * past a part of the fight only brings it there.
 *
 * spec: { name, build, key, room: () => tile of the room's own numbers, base, floor: [x0, y0, x1, y1], roam, start, facing,
 *   hitpoints, defence, bonuses, parts: [share of his health at which the next begins], spoken: [lines] }
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Voice = require("../tour/Voice.Tour");
const SPOKEN = require("./spoken.json");
const { NPC } = S;
const PER_EXTRA_PLAYER = 0.6, ALONE = 25;
const within = (x, y, [x0, y0, x1, y1]) => x >= x0 && y >= y0 && x <= x1 && y <= y1;
const bosses = [];

/** One boss: his seat, and the fight when there is one. `Fight` is a subclass of the one below. */
function createBoss(spec, Fight) {
  const boss = { spec, fight: null, resting: null, away: 0 };
  const tile = (x, y) => spec.room(x, y), local = (entity) => { const l = entity.getLocation(); return [l.getX() - spec.base.x, l.getY() - spec.base.y]; };
  const roomOf = (player) => { const [x, y] = local(player); return player.getLocation().getZ() === 0 && !player.getPrivateArea?.() && within(x, y, spec.floor); };
  let floor = null;
  const open = (x, y) => within(x, y, spec.floor) && !S.core().RegionManager.blocked(tile(x, y), null);
  Object.assign(boss, { tile, local, roomOf, open, floor: () => (floor ??= Array.from({ length: (spec.floor[2] - spec.floor[0] + 1) * (spec.floor[3] - spec.floor[1] + 1) }, (_, k) => [spec.floor[0] + k % (spec.floor[2] - spec.floor[0] + 1), spec.floor[1] + Math.floor(k / (spec.floor[2] - spec.floor[0] + 1))]).filter(([x, y]) => open(x, y))) });
  boss.make = (key, x, y, maximum) => {
    const l = tile(x, y), npc = S.api().spawnNpc({ id: NPC[`sv_${key}`], x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); if (!npc) return null;
    npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep", "combat:no-regen", "movement:walk-through-entities"]) npc.setFlag(flag);
    npc.setMaxHitpoints(maximum); npc.setHitpoints(maximum); npc.setCombatOverride({ stats: [1, 1, spec.defence, 120, 1, 0, 0, 0, 0, 0, ...spec.bonuses, 0, 0, 0, 0, 0], maxHit: 0 }); npc.setDefenceLevel(spec.defence); npc.setDefenceBonusOverrides(spec.bonuses);
    return npc;
  };
  /** He is back in his place: when the server starts, when a fight comes to nothing, and a while after he was beaten. */
  boss.rest = () => { if (boss.resting || boss.fight || boss.away > 0) return; boss.resting = boss.make(spec.key, ...spec.start, spec.hitpoints); if (spec.sees) { const npc = boss.resting; npc?.setObserverFilter((player) => boss.resting !== npc || spec.sees(player)); } boss.resting?.setPositionToFace(tile(...spec.facing)); };
  boss.begin = () => { if (boss.fight || !boss.resting) return; boss.fight = new Fight(boss); boss.fight.wake(); };
  boss.dark = (player) => { const [x, y] = local(player); return (spec.shade ?? []).some((r) => within(x, y, r)); };
  boss.immune = (event) => { if (event.npc === boss.resting) { event.immune = true; if (event.attacker?.isPlayer?.() && roomOf(event.attacker)) E.later(1, boss.begin); } else if (boss.fight && event.npc === boss.fight.npc && boss.fight.immune) event.immune = true; };
  bosses.push(boss); return boss;
}

class Fight {
  constructor(boss) { this.boss = boss; this.spec = boss.spec; this.clock = 0; this.queue = []; this.phase = 0; this.turn = 0; this.alone = 0; this.next = Infinity; this.immune = true; this.shown = new Set(); this.maximum = this.spec.hitpoints; }
  /** Everybody in it. */
  get here() { return this.seen ??= [...S.core().World.getPlayers()].filter((p) => p && E.alive(p) && this.boss.roomOf(p)); }
  in(ticks, run) { this.queue.push({ at: this.clock + ticks, run }); }
  get middle() { return this.boss.local(this.npc); }
  get busy() { return this.over || this.spoken; }

  // ---------------------------------------------------------------- seen and heard
  graphic(name, x, y, options) { E.graphic(this.here, name, this.boss.tile(x, y), options); }
  pose(move) { E.pose(this.npc, this.spec.build, move); }
  shout(text) { this.npc.forceChat(text); }
  /** One of his recorded lines. */
  speak(key) { this.shout(SPOKEN[key]); for (const p of this.here) Voice.play(p, key); }
  tell(text, to = this.here) { for (const p of to) p.sendMessage(`<col=7a5a10>${text}</col>`); }
  bar() {
    const now = new Set(this.here), at = { current: this.npc.getHitpoints(), maximum: this.maximum };
    for (const player of now) S.api().emitCustomEvent(this.shown.has(player) ? "boss-hud:update" : "boss-hud:show", { player, npcId: this.npc.getId(), ...at });
    for (const player of this.shown) if (!now.has(player)) S.api().emitCustomEvent("boss-hud:hide", { player });
    this.shown = now;
  }

  // ---------------------------------------------------------------- the start and the end
  wake() {
    const { boss } = this; for (const p of this.here) Voice.load(p, this.spec.spoken);
    this.npc = boss.resting; boss.resting = null;
    this.maximum = Math.round(this.spec.hitpoints * (1 + PER_EXTRA_PLAYER * (Math.max(1, this.here.length) - 1))); this.npc.setMaxHitpoints(this.maximum); this.npc.setHitpoints(this.maximum); this.opens();
    const { Task, TaskManager } = S.core(), self = this;
    this.task = new (class extends Task { constructor() { super(1, self, false); } execute() { try { self.tick(); } catch (error) { console.error(`[Sanctevere] ${self.spec.name}'s fight broke off`, error); self.end(); } } })(); TaskManager.submit(this.task);
  }
  end() {
    if (this.over) return; this.over = true; this.task?.stop(); if (this.boss.fight === this) this.boss.fight = null;
    for (const player of this.shown) { S.api().emitCustomEvent("boss-hud:hide", { player }); for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, 0, 40); }
    this.closes?.();
    if (this.npc && !this.won) { S.api().removeNpc(this.npc); this.boss.rest(); }
  }
  died() { if (this.won) return; this.won = true; this.seen = null; const here = this.here; this.boss.away = this.spec.away; this.end(); this.falls(here); }
  survives() {
    if (this.phase >= this.spec.parts.length) { if (!this.spoken) { this.spoken = true; this.queue = []; this.speak(this.spec.spoken.at(-1)); } return false; }
    this.npc.setHitpoints(Math.max(1, Math.round(this.maximum * this.spec.parts[this.phase]))); return true;
  }

  // ---------------------------------------------------------------- what both can do
  marked(list, damage, effect, options) { const real = list.filter(([x, y]) => this.boss.open(x, y)); E.strike(() => (this.over ? [] : this.here), real.map(([x, y]) => this.boss.tile(x, y)), damage, effect, { ...options, still: () => !this.busy }); }
  around([x, y], r) { const out = []; for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.push([x + dx, y + dy]); return out; }
  far(player, [x, y] = this.middle) { const [u, v] = this.boss.local(player); return Math.max(Math.abs(u - x), Math.abs(v - y)); }
  target() { return [...this.here].sort((a, b) => this.far(a) - this.far(b))[0]; }
  face(player) { if (player) this.npc.setPositionToFace(player.getLocation()); }
  /** Shots at everybody, two and two: he says what comes, and may change his mind half way. The right prayer leaves a scratch. */
  volley(kinds, damage, scratch) {
    kinds.forEach(([word, pose, effect, prayer, lands], half) => {
      this.in(4 * half, () => { if (this.busy) return; this.shout(word); this.face(this.target()); this.pose(pose); });
      for (const k of [2, 3]) this.in(4 * half + k, () => { if (!this.busy) for (const p of this.here) E.shoot(this.npc, p, effect, (q) => { if (this.busy || !this.boss.roomOf(q)) return; this.graphic(lands, ...this.boss.local(q)); E.hurt(q, E.roll(E.praying(q, prayer) ? scratch : damage)); }); });
    });
    return 4 * kinds.length + 2;
  }
  follow(every = 2) {
    if (this.clock % every) return; const to = this.target(); if (!to) return; this.face(to);
    const [x, y] = this.middle, [px, py] = this.boss.local(to), gx = px - x, gy = py - y, [x0, y0, x1, y1] = this.spec.roam; if (Math.max(Math.abs(gx), Math.abs(gy)) <= 1) return;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ways = [[Math.sign(gx), Math.sign(gy)], [Math.sign(gx), 0], [0, Math.sign(gy)]].map(([a, b]) => [clamp(x + a, x0, x1), clamp(y + b, y0, y1)]).find(([u, v]) => (u !== x || v !== y) && this.boss.open(u, v));
    this.npc.setCrawling(every > 1);  // one step in two ticks is drawn as one slow walk, not as step and stop
    if (ways) this.npc.getMovementQueue().walkStep(ways[0] - x, ways[1] - y);
  }
  /** The nearest free tile he may stand on. */
  free([x, y]) { for (let r = 0; r < 5; r++) for (const t of this.around([x, y], r)) if (within(...t, this.spec.roam) && this.boss.open(...t)) return t; return this.spec.start; }
  tick() {
    if (this.over) return; this.clock++; this.seen = null;
    const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock);
    for (const e of due) { if (this.over) return; e.run(); }
    if (this.over || this.npc.getHitpoints() <= 0) return;
    this.seen = null; this.bar();
    if (!this.here.length) { if (++this.alone > ALONE) this.end(); return; }
    this.alone = 0; this.always?.(); if (this.immune || this.over) return;
    if (this.phase < this.spec.parts.length && this.npc.getHitpoints() <= this.maximum * this.spec.parts[this.phase]) { this.phase++; this.turn = 0; this.queue = []; this.part(this.phase); return; }
    if (this.clock < this.next) { if (this.next - this.clock > 1) this.follow(this.phase ? 1 : 2); return; }
    const order = this.spec.order[this.phase]; this.next = this.clock + this[order[this.turn++ % order.length]]();
  }
}

/** Nobody is lost in Sanctevere: whoever falls, anywhere in it, wakes in the House of Rest with everything they had. */
const BED = [138, 73];
const isHere = (player) => !player.getPrivateArea?.() && Boolean(S.local(player.getLocation()) || S.roomAt(player.getLocation()));
function keepItems(event) { if (isHere(event.player)) event.shouldDrop = false; }
function playerDied(event) {
  if (!isHere(event.player)) return; const { player } = event, { Skill } = S.core(), skills = player.getSkillManager();
  event.handled = true; player.moveTo(S.at(...BED));
  for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true);
  player.sendMessage("You wake up in a clean bed. Sister Bettany has her finger to her lips. 'Go now,' she says, 'before they've written you down.'");
}
function tick() { for (const boss of bosses) if (boss.away > 0 && --boss.away === 0) boss.rest(); }
function register(api) {
  for (const boss of bosses) for (const key of boss.spec.keys) api.onNpcImmune(NPC[`sv_${key}`], boss.immune);
  api.onNpcBeforeDeath((event) => { for (const { fight } of bosses) if (fight && event.npc === fight.npc && fight.survives()) event.preventDeath = true; });
  api.onNpcDeath((event) => { for (const { fight } of bosses) if (fight && event.npc === fight.npc) fight.died(); else fight?.fell?.(event.npc); });
  api.onShouldDropItemsOnDeath(keepItems); api.onPlayerDeath(playerDied);
}
module.exports = { BED, SPOKEN, within, createBoss, Fight, bosses, tick, register };
