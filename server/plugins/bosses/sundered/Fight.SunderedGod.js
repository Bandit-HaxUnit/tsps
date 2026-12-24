"use strict";

/**
 * One fight with the Sundered God, from the first word to the shattering. It runs on a single tick: `in(ticks, fn)`
 * schedules what an attack does later, and the god's health is one number shared by its two bodies, one in each world.
 * MILESTONES is the shape of the fight; its health cannot pass one before that has happened.
 */
const S = require("./Shared.SunderedGod");
const { Arena, WORLDS, TILES, compassOf, polar } = require("./Arena.SunderedGod");
const Attacks = require("./Attacks.SunderedGod");
const Rebuild = require("./Rebuild.SunderedGod");
const Heart = require("./Heart.SunderedGod");

const HITPOINTS = 1600, PER_EXTRA_PLAYER = 0.7, MAX_PLAYERS = 5;
const DEFENCE = 170, BONUSES = [60, 60, 40, 60, 60];        // stab, slash, crush, magic, ranged
const START_TICKS = 9;
const MILESTONES = [
  { at: 0.90, run: (fight) => Attacks.flip(fight, "unmade") },
  { at: 0.82, run: (fight) => Attacks.flip(fight, "reliquary") },
  { at: 0.75, run: (fight) => Rebuild.begin(fight, "worlds") },
  { at: 0.40, run: (fight) => Rebuild.begin(fight, "crumble") },
  { at: 0.12, run: (fight) => Heart.swallow(fight) },
  { at: 0, run: () => 0 },
];
/** ::sundered <phase>: where each part of the fight begins, for practice. */
const PRACTICE = { 1: [1, 0, "shell"], 2: [0.75, 2, "shell"], 3: [0.74, 3, "worlds"], 4: [0.40, 3, "worlds"], 5: [0.39, 4, "crumble"], 6: [0.12, 4, "crumble"] };
const PACE = { shell: 5, worlds: 5, crumble: 4 };

const fights = new Set();
const fightOf = (player) => [...fights].find((fight) => fight.players.includes(player)) ?? null;

class Fight {
  constructor() {
    this.players = []; this.queue = []; this.clock = 0; this.mode = "shell"; this.lost = 0; this.milestone = 0; this.ground = 8;
    this.autos = 0; this.turn = 0; this.lastEnd = 0; this.lastCrumble = 0; this.immune = true; this.style = "magic"; this.styleRun = 0; this.shards = new Map();
    this.maximum = this.health = HITPOINTS; this.next = Infinity;
    this.attacks = Attacks;                                   // so that a tool holding the fight can show one
    this.arena = new Arena(this); this.area = this.arena.area; this.gods = {};
    for (const world of WORLDS) this.gods[world] = this.spawn(this.look(world, 7), this.arena.tile(world, { dx: -2, dy: -2 }), this.health);
    this.poseIdle("pieces");
    fights.add(this); this.task = this.run();
  }
  run() {
    const { Task, TaskManager } = S.core(), fight = this;
    const task = new (class extends Task { constructor() { super(1, fight, false); } execute() { fight.tick(); } })();
    TaskManager.submit(task); return task;
  }

  // ---------------------------------------------------------------- players
  add(player, place = "reliquary", at = { dx: 0, dy: -9 }) {
    this.players.push(player); this.area.enter(player); player.moveTo(S.loc(this.arena.tile(place, at)));
    player.getPacketSender().sendSong(S.MUSIC.FIGHT);
    const before = this.maximum; this.maximum = Math.round(HITPOINTS * (1 + PER_EXTRA_PLAYER * (this.players.length - 1)));
    this.health = Math.round(this.health * this.maximum / before); this.setBodies(); if (this.barShown) this.showBar(player);
  }
  canJoin() { return this.mode === "shell" && this.milestone === 0 && !this.over && this.players.length < MAX_PLAYERS; }
  /** The area has let someone go: they walked out, teleported, logged out or died. */
  left(player, logout) {
    if (!this.players.includes(player)) return;
    this.players = this.players.filter((p) => p !== player);
    if (!logout) { const { api } = S; api().emitCustomEvent("boss-hud:hide", { player }); S.shake([player], 0); player.getPacketSender().sendCameraReset(); S.endFlash(player); }
    if (!this.players.length) this.end();
  }
  leave(player) { this.area.leave(player, false); player.moveTo(S.loc(S.OUTSIDE)); }
  died(player) {
    const others = this.players.filter((p) => p !== player);
    this.leave(player); S.restore(player);
    player.sendMessage(`The Sundered God keeps what is left of you. It had ${Math.ceil(100 * this.health / this.maximum)}% of itself left.`);
    for (const other of others) other.sendMessage(`<col=c81e5a>${player.getDisplayName()} has been unmade.</col>`);
  }
  playersIn(place) { return this.players.map((player) => ({ player, ...this.arena.whereIs(player) })).filter((p) => p.place === place && p.player.getHitpoints() > 0); }
  /** To the other world, at the same spot unless told otherwise, behind a flash of its light. */
  cross(player, at = null, to = null) {
    const here = this.arena.whereIs(player); if (!here) return;
    const place = to ?? WORLDS.find((w) => w !== here.place);
    player.getCombat().reset(); player.getMovementQueue().reset();
    S.flash(player, place === "unmade" ? 0xd9a6ff : 0xfff2d0, 35);
    player.moveTo(S.loc(this.arena.tile(place, at ?? here)));
    S.graphic(this.players, "shatter", this.arena.tile(place, at ?? here), { height: 20 });
  }
  /** Nobody stands on nothing. */
  catchFallers() {
    for (const world of WORLDS) for (const { player, dx, dy, r } of this.playersIn(world)) {
      const sector = r <= 6.35 ? -1 : Math.round(compassOf(dx, dy) / 45) % 8;
      if (this.arena.has(world, sector)) continue;
      const back = polar(compassOf(dx, dy), 5);
      player.getMovementQueue().reset(); player.moveTo(S.loc(this.arena.tile(world, back))); S.flash(player, 0x000000, 30);
      S.graphic(this.players, "shatter", this.arena.tile(world, back)); S.hurt(player, Attacks.roll(Attacks.DAMAGE.FALL)); player.sendMessage("You fall through the place where the floor was.");
    }
  }

  // ---------------------------------------------------------------- the god
  look(world, lost = this.lost) { return S.NPC[`god_${world}_${lost}`]; }
  spawn(id, tile, hitpoints, defence = DEFENCE) {
    const npc = S.api().spawnNpc({ id, x: tile.x, y: tile.y, z: 0, wanderRadius: 0 });
    npc.__skipDefaultRespawn = true; npc.__sundered = this; npc.setScriptedMovement(true);
    for (const flag of ["combat:no-retaliate", "interaction:keep", "combat:no-regen", "movement:walk-through-entities"]) npc.setFlag(flag);
    npc.setCombatOverride({ stats: [1, 1, defence, 150, 1, 0, 0, 0, 0, 0, ...BONUSES, 0, 0, 0, 0, 0], maxHit: 0 });
    npc.setMaxHitpoints(hitpoints); npc.setHitpoints(hitpoints); npc.setDefenceLevel(defence); npc.setDefenceBonusOverrides(BONUSES); this.area.add(npc); return npc;
  }
  remove(npc) { if (!npc) return; this.area.detach(npc); S.api().removeNpc(npc); }
  bodies() { return this.heart ? [this.heart] : Object.values(this.gods); }
  setBodies() { for (const npc of this.bodies()) { npc.setMaxHitpoints(this.maximum); npc.setHitpoints(Math.max(1, this.health)); } }
  setLook(lost = this.lost) { for (const world of WORLDS) this.gods[world]?.setNpcTransformationId(this.look(world, lost)); }
  /** A graphic on the god itself, turning with it. */
  wear(name) { const { Graphic } = S.core(); for (const god of Object.values(this.gods)) god.performGraphic(new Graphic(S.named("fx", `sundered_${name}`))); }
  /** A graphic over the pit of a world, or of both. */
  atPit(name, worlds = WORLDS) { for (const world of worlds) S.graphic(this.players, name, this.arena.tile(world, { dx: 0, dy: 0 })); }
  pose(name) { for (const god of Object.values(this.gods)) god.performAnimation(S.animation(name)); }
  poseIdle(name) { for (const god of Object.values(this.gods)) god.setBaseAnimations(name ? { idle: S.named("seq", `sundered_${name}`), walk: S.named("seq", `sundered_${name}`) } : null); }
  say(text) { for (const npc of this.bodies()) npc.forceChat(text); for (const player of this.players) player.sendMessage(`<col=7a2be2>The Sundered God:</col> ${text}`); }
  /** Turns the god of a world toward a local tile; returns the bearing it now looks along. */
  face(world, { dx, dy }) { const bearing = compassOf(dx, dy); this.gods[world]?.setFaceAngle(Math.round((bearing - 180) / 360 * 2048), false); return bearing; }
  faceSomeone(world) { const there = this.playersIn(world); return this.face(world, there.length ? S.pick(there) : { dx: 0, dy: -1 }); }
  /** Two to four of one style in a row, so that praying by habit does not work. */
  nextStyle() { if (this.styleRun-- <= 0) { this.style = this.style === "magic" ? "ranged" : "magic"; this.styleRun = S.random(1, 3); } return this.style; }

  /** What the players did to either body since last tick comes off the one health. */
  settleHealth() {
    let dealt = 0; for (const npc of this.bodies()) dealt += Math.max(0, this.settled - npc.getHitpoints());
    const floor = Math.round(MILESTONES[this.milestone].at * this.maximum);
    if (dealt > 0) this.health = Math.max(floor, this.health - dealt);
    this.setBodies(); this.settled = Math.max(1, this.health);
    if (this.barShown && this.health !== this.barAt) { this.barAt = this.health; for (const player of this.players) S.api().emitCustomEvent("boss-hud:update", { player, current: this.health, maximum: this.maximum }); }
  }
  showBar(player) { S.api().emitCustomEvent("boss-hud:show", { player, npcId: S.NPC.god_reliquary_0, current: this.health, maximum: this.maximum }); }

  // ---------------------------------------------------------------- hazards
  /** Marks tiles as about to be hit, for `ticks`. Every hit there is goes through here first; null: it has its own mark. */
  warn(place, tiles, _ticks, graphic = "danger") { if (graphic) for (const t of tiles) S.graphic(this.players, graphic, this.arena.tile(place, t)); }
  strike(place, tiles, damage, once = null) {
    for (const { player, dx, dy } of this.playersIn(place)) {
      if (!tiles.some((t) => t.dx === dx && t.dy === dy) || once?.has(player) && this.clock - player.__sunderedCut < 4) continue;
      if (once) { once.add(player); player.__sunderedCut = this.clock; } S.hurt(player, damage);
    }
  }
  /** Spikes on a share of the tiles, running outward from `from` (the pit), all within the tick of the blow. */
  erupt(place, tiles, share, { from = { dx: 0, dy: 0 }, scars = 0 } = {}) {
    for (const t of tiles) {
      const delay = Math.min(26, Math.round(2.1 * Math.hypot(t.dx - from.dx, t.dy - from.dy))), at = this.arena.tile(place, t);
      if (Math.random() < share) S.graphic(this.players, "spikes", at, { delay }); else if (Math.random() < scars) S.graphic(this.players, "scar", at, { delay });
    }
  }
  /** A star on every player and `more` around them, down in three ticks on a 3x3. */
  dropStars(more, only = null, tiles = TILES) {
    for (const place of only ? [only] : this.heart ? ["heart"] : WORLDS) {
      const there = this.playersIn(place), hit = new Set(); if (!there.length) continue;      // one star each, however they stand
      const solid = tiles.filter((t) => place === "heart" ? t.r < this.arena.heartRim : this.arena.has(place, t.sector));
      for (const at of [...there.map(({ dx, dy }) => ({ dx, dy })), ...S.shuffle(solid).slice(0, more)]) {
        S.graphic(this.players, "star", this.arena.tile(place, at));
        const under = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ dx: at.dx + x, dy: at.dy + y })));
        this.warn(place, under, 3, null); this.in(3, () => this.strike(place, under, Attacks.roll(Attacks.DAMAGE.STAR), hit));
      }
      this.in(3, () => S.sound(there.map((p) => p.player), S.SOUND.STAR));
    }
  }

  // ---------------------------------------------------------------- the clock
  /** Runs `fn` in that many ticks. `always` keeps it when the fight moves on to something else. */
  in(ticks, fn, always = false) { this.queue.push({ at: this.clock + ticks, fn, always }); }
  /** Whatever was coming is not coming any more. */
  interrupt() { this.queue = this.queue.filter((e) => e.always); }
  get pace() { return PACE[this.mode]; }

  tick() {
    if (this.ended) return;
    this.clock++;
    for (const player of [...this.players]) if (player.getArea?.() !== this.area || !this.arena.whereIs(player)) { if (player.getArea?.() === this.area) this.area.leave(player, false); else this.left(player, false); }
    if (this.ended) return;
    if (this.settled === undefined) this.settled = this.health;
    this.settleHealth();
    const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock);
    for (const e of due) { if (this.ended) return; e.fn(); }
    if (!this.inHeart) this.catchFallers();
    if (this.clock < this.next || this.over) return;
    this.next = this.clock + (this.inHeart ? Heart.turn(this) : this.choose());
  }
  /** What the god does next: a milestone it has reached, an ending, a special after three shots, or a shot. */
  choose() {
    const due = MILESTONES[this.milestone];
    if (this.health <= Math.round(due.at * this.maximum)) { this.milestone++; this.autos = 0; return due.run(this); }
    if (this.mode === "crumble" && this.clock - this.lastCrumble >= 14 && this.clock - this.lastEnd >= 15 && this.clock - this.lastEnd < 34) this.crumble();   // never while a world is ending
    if (this.mode !== "shell" && this.clock - this.lastEnd >= (this.mode === "crumble" ? 44 : 55)) { this.lastEnd = this.clock; return Attacks.annihilate(this); }
    if (this.autos++ < (this.mode === "crumble" ? 2 : 3)) return Attacks.auto(this);
    this.autos = 0; const { LEFT, RIGHT, CROWN } = Attacks.PIECE;
    const able = [...(this.lost & LEFT ? [] : [Attacks.slam]), ...(this.lost & RIGHT ? [] : [Attacks.blade]), ...(this.lost & CROWN ? [] : [Attacks.stars]), ...(this.mode === "shell" ? [] : [Attacks.fracture, Attacks.rings])];
    return able[this.turn++ % able.length](this);
  }
  /** The world being stood on comes apart, a sector at a time, and grows back somewhere else. */
  crumble() {
    this.lastCrumble = this.clock;
    for (const world of WORLDS) {
      const there = this.arena.present(world); if (there.length <= 2) continue;
      const k = S.pick(there), grow = S.pick([0, 1, 2, 3, 4, 5, 6, 7].filter((n) => !there.includes(n)) .concat(there.length === 8 ? [k] : []));
      this.arena.mark(world, [k], "doom", 5); this.in(5, () => this.arena.drop(world, k), true); this.in(9, () => this.arena.build(world, grow, true), true);
    }
  }

  /** The pieces come together, and it notices them. */
  start(phase = 1) {
    const [share, milestone, mode] = PRACTICE[phase]; this.in(START_TICKS - 4, () => { this.pose("rebuild"); this.in(3, () => { this.poseIdle(null); this.setLook(); }); });
    this.in(1, () => this.say("I was the first thing. Then I was everything."));
    this.in(START_TICKS, () => {
      this.immune = false; this.mode = mode; this.milestone = milestone; this.health = this.settled = Math.round(share * this.maximum); this.setBodies(); this.barShown = true; this.players.forEach((p) => this.showBar(p));
      if (mode !== "shell") { this.arena.openRifts(); this.ground = mode === "crumble" ? 6 : 8; this.lastEnd = this.clock - 30; }
      this.startClock = this.clock; this.practice = phase !== 1; this.say("Now I am what is left. Come closer."); S.sound(this.players, S.SOUND.ROAR); this.next = this.clock + 3;
    });
  }
  end() {
    if (this.ended) return; this.ended = true; fights.delete(this);
    for (const player of [...this.players]) this.leave(player);
    this.task.stop(); this.area.destroy();
  }
}

module.exports = { Fight, fights, fightOf, PRACTICE };
