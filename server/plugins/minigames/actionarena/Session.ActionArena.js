"use strict";

/**
 * One player in the action arena: a private copy of the Fortis Colosseum's floor where the client sends what is held
 * down every 20 ms and this runs Motion.ActionArena on it. No position from the client is ever used, and steps are
 * only taken as fast as real time passes. A fight picked at the entrance runs beside it (Fight.ActionArena).
 *
 * Nothing done here touches the account: levels, hitpoints and what is worn (Weapons.ActionArena) are put back on
 * leaving, and dying is only losing.
 */
const Motion = require("./Motion.ActionArena");
const { FIGHTS } = require("./Foes.ActionArena");
const { Fight, TICK_MS } = require("./Fight.ActionArena");
const { Weapons } = require("./Weapons.ActionArena");

const CHANNEL = "action-arena";
const ARENA = { minX: 1806, maxX: 1842, minY: 3088, maxY: 3128 };
const START = { x: 1824, y: 3100 };
const REGION = (28 << 8) | 48;
/** Weaker players fight with these levels while they are here. */
const LEAST_LEVEL = 60;
/** So many steps may go missing at once (over a minute). */
const MOST_LOST = 4000;
/** Steps may go this much faster than time: at exactly its pace, being behind once (a hiccup, a clock that runs a little faster) would last forever. */
const CATCH_UP = 1.1;
const clock = { now: () => performance.now() };

const sessions = new Map();
let api = null, AreaClass = null;

function areaClass() {
  if (AreaClass) return AreaClass;
  const { PrivateArea, Boundary } = api.core;
  AreaClass = class ActionArena extends PrivateArea {
    constructor(session) { super([new Boundary(ARENA.minX, ARENA.maxX, ARENA.minY, ARENA.maxY, 0)]); this.session = session; }
    getName() { return "Action arena"; }
    isMulti() { return true; }
    allowSummonPet() { return false; }
    identityInstanceRegions() { return [REGION]; }
    postLeave(mobile, logout) {
      super.postLeave(mobile, logout);
      if (!mobile.isPlayer?.() || mobile.getAsPlayer() !== this.session.player) return;
      this.session.ended();
      if (logout) mobile.moveTo(this.session.back);
    }
  };
  return AreaClass;
}

const lentSkills = () => { const { Skill } = api.core; return [Skill.ATTACK, Skill.STRENGTH, Skill.DEFENCE, Skill.HITPOINTS, Skill.RANGED, Skill.MAGIC]; };
/** What the player had before going in: { levels (of lentSkills), home (Weapons.ActionArena), back }, or null outside. Saved as JSON. */
const LENT_ATTRIBUTE = "action-arena:lent";
/** Puts everything back as it was, once; returns where the player came from. */
function giveBack(player) {
  const had = player.getAttribute(LENT_ATTRIBUTE);
  if (!had) return undefined;
  player.setAttribute(LENT_ATTRIBUTE, null);
  lentSkills().forEach((skill, i) => { if (had.levels[i] !== undefined) player.getSkillManager().setCurrentLevel(skill, had.levels[i], true); });
  // Someone saved inside before there were bows and staves: only a lent scimitar has to go.
  const worn = (slot) => Weapons.pack(player.getEquipment().get(slot)), { SHIELD_SLOT, AMMUNITION_SLOT } = api.core.Equipment;
  if (had.home || had.lent) Weapons.restore(player, api.core, had.home ?? [null, worn(SHIELD_SLOT), worn(AMMUNITION_SLOT)]);
  return had.back;
}
/** Someone who was still inside when the server stopped. */
function login({ player }) {
  const back = giveBack(player);
  if (back) player.moveTo(new api.core.Location(back.x, back.y, back.z));
}

class Session {
  constructor(player) {
    this.player = player;
    this.tuning = { ...Motion.TUNING };
    this.area = new (areaClass())(this);
    this.back = player.getLocation().clone();
    this.waiting = [];
    this.seq = 0;
    this.credit = Motion.STEP_MS; this.time = clock.now();
    this.state = Motion.start(START.x * 128 + 64, START.y * 128 + 64);
    sessions.set(player, this);
    player.getCombat().reset();
    player.getMovementQueue().reset();
    this.area.enter(player);
    player.moveTo(new api.core.Location(START.x, START.y, 0));
    // Clicks on the ground must not walk: only the steps below move the player.
    player.getMovementQueue().setBlockMovement(true);
    this.fight = null; this.round = 0;
    this.borrow();
    this.send({ t: "enter", tuning: this.tuning, r: 0, q: 0, s: Motion.pack(this.state), hp: this.maxHp(), maxHp: this.maxHp() });
  }

  // ------------------------------------------------------------------ what the arena lends
  /** Written on the player too, so a server that stops mid-fight still gets everything back at the next login. */
  borrow() {
    const { player, back } = this, skills = player.getSkillManager();
    this.weapons = new Weapons(player, api.core);
    player.setAttribute(LENT_ATTRIBUTE, { levels: lentSkills().map((skill) => skills.getCurrentLevel(skill)), home: this.weapons.home, back: { x: back.getX(), y: back.getY(), z: back.getZ() } });
    this.raise();
    this.weapons.measureAll();
    this.state.style = this.state.want = this.weapons.style;
    this.equipped();
  }
  /** Both sides' steps depend on the weapons. */
  equipped() { this.tuning.kits = this.weapons.kits; this.tuning.spells = this.weapons.spells(); }
  /** A weapon clicked in the backpack is the one for its style from now on. */
  take(item) {
    const { weapons, state } = this, style = weapons.styleOf(item);
    if (style === undefined) return;
    weapons.items[style] = Weapons.pack(item);
    weapons.wield(style); weapons.measure(); this.equipped();
    Object.assign(state, { style, want: style, draw: -1, atk: -1, swap: this.tuning.swapMs });
    this.send({ t: "tuning", tuning: this.tuning }); this.answer();
  }
  /** After steps: the weapon the player switched to comes in hand, and changed gear is looked at again. */
  rearm() {
    const { weapons, state } = this;
    if (state.style !== weapons.style) weapons.wield(state.style);
    else if (weapons.signature() === weapons.seen) return;
    const before = JSON.stringify(weapons.kits[state.style]);
    if (JSON.stringify(weapons.measure()) === before) return;
    this.equipped(); this.send({ t: "tuning", tuning: this.tuning });
  }
  raise() {
    const skills = this.player.getSkillManager();
    for (const skill of lentSkills()) skills.setCurrentLevel(skill, Math.max(LEAST_LEVEL, skills.getMaxLevel(skill)), true);
  }
  maxHp() { const { Skill } = api.core; return Math.max(LEAST_LEVEL, this.player.getSkillManager().getMaxLevel(Skill.HITPOINTS)); }
  /** The orb and the skill tab follow the fight; never 0, which would be a real death. */
  showHp(hp) { this.player.getSkillManager().setCurrentLevel(api.core.Skill.HITPOINTS, Math.max(1, hp), true); }

  // ------------------------------------------------------------------ fights
  /** OSRS's own formulas, with the player's levels, gear, prayers and style. */
  stats() {
    const { AccuracyFormulasDpsCalc: Accuracy, BonusManager } = api.core, { player } = this;
    const beats = (attack, defence) => Math.random() < Accuracy.hitChance(attack, defence);
    // OSRS keeps rolls for a whole tick; here a weapon can change within one.
    const roll = { ranged: () => Accuracy.attackRangedRoll(player), magic: () => Accuracy.attackMagicRoll(player), melee: () => Accuracy.attackMeleeRoll(player) };
    return {
      maxHit: (move) => this.weapons.maxHit(move),
      hits: (level, bonus, kind = "melee") => { Accuracy.clearRollCache(player); return beats(roll[kind](), (level + 9) * (bonus + 64)); },
      blocked: (level, bonus, ranged) => !beats((level + 9) * (bonus + 64), ranged ? Accuracy.defenseRangedRoll(player) : Accuracy.defenseMeleeRoll(player, BonusManager.ATTACK_CRUSH)),
    };
  }
  begin(name) {
    if (!Object.hasOwn(FIGHTS, name)) return;
    this.stop();
    this.raise();
    const { style } = this.state;
    this.round++; this.seq = 0; this.waiting = []; this.credit = Motion.STEP_MS; this.time = this.began = clock.now();
    this.state = Motion.start(START.x * 128 + 64, START.y * 128 + 64);
    this.state.style = this.state.want = style;
    this.place();
    const { player } = this;
    this.fight = new Fight(name, { canCross: this.canCross, stats: this.stats(), tuning: () => this.tuning,
      send: (data) => { if (data.hp !== undefined && data.t !== "hit") this.showHp(data.hp); this.send(data); } }, this.maxHp());
    this.send({ t: "begin", name, r: this.round, q: 0, s: Motion.pack(this.state), hp: this.maxHp(), maxHp: this.maxHp(), foes: this.fight.describe() });
    this.timer = setInterval(() => {
      try { this.tick(); } catch (error) { console.error("[action-arena] the fight stopped", error); this.stop(); player.sendMessage("The fight broke down. Pick one again."); }
    }, TICK_MS);
    this.timer.unref?.();
  }
  tick() {
    if (!this.fight) return;
    // Steps that came too early for their time still have to be taken when no more follow.
    if (this.waiting.length) this.run();
    const dt = Math.min(200, Math.floor(clock.now() - this.began) - this.fight.time - (this.lost ?? 0));
    if (dt <= 0) return;
    // After a long stall the fight goes on from where it was, not from where it would have been.
    const behind = Math.floor(clock.now() - this.began) - (this.lost ?? 0) - this.fight.time - dt;
    if (behind > 0) this.lost = (this.lost ?? 0) + behind;
    const { hp } = this.fight;
    this.fight.tick(dt, this.state);
    // Hurt without a step of their own: the client has to hear where that left them.
    if (this.fight && this.fight.hp !== hp) this.answer();
  }
  stop() { clearInterval(this.timer); this.timer = null; this.fight = null; this.lost = 0; }


  send(data) { this.player.getSession().sendClientPacket(api.core.encodePluginMessage(CHANNEL, data)); }

  /** `steps` are [mx, my, flags], numbered on from the last one. */
  input(round, first, steps) {
    // Steps still on their way from before a retry belong to the last fight.
    if (round !== this.round) return;
    if (!Number.isSafeInteger(first) || !Array.isArray(steps) || steps.length > 32) return;
    steps.forEach((c, i) => {
      const seq = first + i;
      // A gap is a message that never arrived: go on after it, and the answer puts the client right.
      const last = this.waiting.at(-1)?.seq ?? this.seq;
      if (seq <= last || seq > last + MOST_LOST) return;
      if (!Array.isArray(c) || (c.length !== 5 && c.length !== 6) || !c.every(Number.isInteger) || Math.abs(c[0]) > 127 || Math.abs(c[1]) > 127 || !(c[2] >= 0 && c[2] < 2048) || !(c[3] >= 0 && c[3] < 2048) || !((c[5] ?? 0) >= 0 && (c[5] ?? 0) < 4096)) return;
      this.waiting.push({ seq, c });
    });
    this.run();
  }

  run() {
    const now = clock.now(), { player, state } = this;
    this.credit = Math.min(Motion.MAX_AHEAD_MS, this.credit + (now - this.time) * CATCH_UP); this.time = now;
    const at = player.getLocation();
    if (at.getX() !== Math.floor(state.x / 128) || at.getY() !== Math.floor(state.y / 128)) {
      // Something else moved the player: go on from there.
      const { style } = state;
      Object.assign(this.state, Motion.start(at.getX() * 128 + 64, at.getY() * 128 + 64, state.face), { style, want: style });
    }
    while (this.waiting.length && this.credit >= Motion.STEP_MS) {
      const { seq, c } = this.waiting.shift(), { fight } = this, before = this.state;
      this.credit -= Motion.STEP_MS; this.seq = seq;
      const view = fight ? fight.viewOf(c[4]) : 0;
      this.state = Motion.step(before, c, this.tuning, this.canCross, fight?.bodies(view));
      if (this.state.style !== before.style) this.rearm();
      fight?.played(before, this.state, view);
    }
    // Far more than time allows: what doesn't fit is thrown away, and the client is put right by the answer.
    if (this.waiting.length > Motion.MAX_AHEAD_MS / Motion.STEP_MS) { this.seq = this.waiting.at(-1).seq; this.waiting = []; }
    this.rearm();
    this.answer();
  }
  answer() { this.place(); this.send({ t: "s", r: this.round, q: this.seq, s: Motion.pack(this.state) }); }
  /** The server's own idea of the player's tile follows the steps. */
  place() {
    const { player, state } = this, at = player.getLocation();
    const x = Math.floor(state.x / 128), y = Math.floor(state.y / 128), moved = x !== at.getX() || y !== at.getY();
    if (moved) player.setLocation(new api.core.Location(x, y, 0));
    player.getMovementQueue().setExternalMovement(!!(state.vx || state.vy), moved);
  }
  canCross = (ax, ay, bx, by) => {
    const { Location } = api.core;
    return this.inside(bx, by) && this.player.getMovementQueue().canWalkTo(new Location(bx, by, 0), new Location(ax, ay, 0));
  };
  inside(x, y) { return x >= ARENA.minX && x <= ARENA.maxX && y >= ARENA.minY && y <= ARENA.maxY; }

  tune(name, value) { this.tuning[name] = value; this.send({ t: "tuning", tuning: this.tuning }); }

  /** Back to where the player came from. */
  leave() { this.area.leave(this.player, false); this.player.moveTo(this.back); }
  ended() {
    if (sessions.get(this.player) !== this) return;
    sessions.delete(this.player);
    this.stop();
    giveBack(this.player);
    this.player.getMovementQueue().setBlockMovement(false);
    this.send({ t: "leave" });
  }
}

/** The weapon, shield and ammunition slots are the arena's while someone is inside. */
const HELD = "Your shield and ammunition stay as they are in the arena. Q, E and R switch weapons.";
function canEquip(event) {
  const session = sessions.get(event.player);
  if (!session || !session.weapons.slots.includes(event.slot)) return;
  event.allow = false;
  if (event.unprompted) return;
  if (event.slot === session.weapons.slots[0]) session.take(event.item); else event.player.sendMessage(HELD);
}
function canUnequip(event) {
  if (!sessions.get(event.player)?.weapons.slots.includes(event.slot)) return;
  event.allow = false; event.player.sendMessage(HELD);
}

module.exports = { CHANNEL, ARENA, LEAST_LEVEL, LENT_ATTRIBUTE, clock, sessions, Session, login, canEquip, canUnequip, bind(value) { api = value; } };
