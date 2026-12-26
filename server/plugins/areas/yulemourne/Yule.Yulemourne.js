"use strict";

/**
 * Old Father Yule, in his hall. He sits by the list and hurts nobody until somebody tears it down. Whoever is in the hall fights
 * him together; everything he does is shown first.
 *   the list       he reads names. When it is yours, don't be where you were: the ice comes down there
 *   the presents   they land all round. Gold ribbons are food, black ones have teeth
 *   shards, song   he says "Cold." and throws ice (Protect from Missiles), or "Sing." and sings (Protect from Magic); then once more,
 *                  and not always the same
 *   the sack       at two thirds he puts everybody in his sack: lost toys, in the dark, and a seam to climb out by. The longer it
 *                  takes, the better he feels. From then on whoever stands too close when he swings it goes in again
 *   the long night at one third he puts out his fires one after another, and hunts. Away from a flame the cold hurts; light them again,
 *                  and the flare blinds him for a moment
 */
const S = require("./Shared.Yulemourne");
const E = require("./Effects.Yulemourne");
const Creatures = require("./Creatures.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");
const Mood = require("./Mood.Yulemourne");
const Services = require("./Services.Yulemourne");
const Truth = require("./Truth.Yulemourne");
const Voice = require("../tour/Voice.Tour");
const SPOKEN = require("./spoken.json");
const { NPC } = S;

const FLOOR = [5, 8, 32, 39], ROAM = [11, 12, 24, 34], START = [17, 33], SIZE = 3, SACK = [51, 29], SACK_WIDE = 7;   // as in forge/yulemourne/below.cjs
const HITPOINTS = 420, PER_EXTRA_PLAYER = 0.6, DEFENCE = 130, BONUSES = [45, 55, 10, 35, 50];
const DAMAGE = { NAMED: [24, 38], OTHERS: [14, 24], TEETH: [18, 28], SWING: [20, 30], SHOT: [9, 17], SCRATCH: [0, 3], SACK: [10, 18], CLAWS: [22, 34], CHARGE: [28, 42], COLD: [2, 5], DARK: [5, 9], AIR: [1, 3] };
const FEEDS = 14, PHASE = [2 / 3, 1 / 3], PACE = [5, 5, 4], SACK_REACH = 4.6, FLAME = 4, SNUFF = { EVERY: 15, WARNS: 3, HOLDS: 20 }, DAZZLED = 5, ALONE = 25;
const INSIDE = { TOYS: 3, AIR: 22, HEAL: 5, LATEST: 60 };      // ticks until the air runs out, and until the seam opens anyway
const BED = [60, 104], SONG = { village: 231, mountain: 87, hall: 560 };   // Garden of Winter, Ice Melody, Dance of Death
const TAKEN = ["Jonas", "Marta", "Karl", "Lotte", "Little Bell", "Oskar", "Anna", "Old Pieter"];

const local = (entity) => { const l = entity.getLocation(); return [l.getX() - S.BELOW.x, l.getY() - S.BELOW.y]; };
const roomOf = (player) => (player.getLocation().getZ() === 0 && !player.getPrivateArea?.() ? S.roomAt(player.getLocation()) : null);
const within = (x, y, [x0, y0, x1, y1]) => x >= x0 && y >= y0 && x <= x1 && y <= y1;
const open = (x, y) => within(x, y, FLOOR) && !S.core().RegionManager.blocked(S.under(x, y), null);
let tiles = null;
const floor = () => (tiles ??= Array.from({ length: 28 * 32 }, (_, k) => [FLOOR[0] + k % 28, FLOOR[1] + Math.floor(k / 28)]).filter(([x, y]) => open(x, y)));
const FIRES = S.PLACE.hearths.map(([x, y]) => ({ x, y, lit: true, shown: null }));
const fromFire = (x, y, f) => { const gap = (p, a) => (p < a ? a - p : p > a + 1 ? p - a - 1 : 0); return Math.max(gap(x, f.x), gap(y, f.y)); };
function set(fire, lit) {
  if (fire.lit === lit) return;
  const { GameObject, ObjectManager } = S.core(), next = new GameObject(S.LOC[lit ? "hearth" : "hearth_dark"], S.under(fire.x, fire.y), 10, 0, null);
  if (fire.shown) ObjectManager.replaceInPlace(fire.shown, next); else ObjectManager.register(next, true);
  fire.shown = next; fire.lit = lit;
}

let fight = null, resting = null;                             // there is one hall, and one of him
const current = () => fight;

function make(id, x, y, maximum) {
  const l = S.under(x, y), npc = S.api().spawnNpc({ id, x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); if (!npc) return null;
  npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep", "combat:no-regen", "movement:walk-through-entities"]) npc.setFlag(flag);
  npc.setMaxHitpoints(maximum); npc.setHitpoints(maximum); npc.setCombatOverride({ stats: [1, 1, DEFENCE, 120, 1, 0, 0, 0, 0, 0, ...BONUSES, 0, 0, 0, 0, 0], maxHit: 0 }); npc.setDefenceLevel(DEFENCE); npc.setDefenceBonusOverrides(BONUSES);
  return npc;
}
/** He sits down again: when the server starts, when a fight comes to nothing, and when Christmas morning is over. */
function rest() { if (resting || fight || Midnight.isMorning()) return; for (const fire of FIRES) set(fire, true); resting = make(NPC.y_yule, ...START, HITPOINTS); resting?.setPositionToFace(S.under(START[0] + 1, START[1] - 6)); }

class Fight {
  constructor() { this.clock = 0; this.queue = []; this.phase = 0; this.turn = 0; this.alone = 0; this.next = Infinity; this.immune = true; this.shown = new Set(); this.inside = new Map(); this.fresh = new Map(); this.maximum = HITPOINTS; }
  /** Everybody in it; `here` are the ones in the hall, `inside` the ones in the sack. */
  get players() { return this.seen ??= [...S.core().World.getPlayers()].filter((p) => p && roomOf(p) && E.alive(p)); }
  get here() { return this.players.filter((p) => roomOf(p) === "hall"); }
  in(ticks, run) { this.queue.push({ at: this.clock + ticks, run }); }
  get middle() { const [x, y] = local(this.yule); return [x + 1, y + 1]; }
  get busy() { return this.over || this.spoken; }

  // ---------------------------------------------------------------- seen and heard
  graphic(name, x, y, options) { E.graphic(this.here, name, S.under(x, y), options); }
  pose(move) { E.pose(this.yule, "yule", move); }
  shout(text) { this.yule.forceChat(text); }
  /** One of his recorded lines. */
  speak(key) { this.shout(SPOKEN[key]); for (const p of this.players) Voice.play(p, key); }
  tell(text, to = this.players) { for (const p of to) p.sendMessage(`<col=7a1f1f>${text}</col>`); }
  bar() {
    const now = new Set(this.players), at = { current: this.yule.getHitpoints(), maximum: this.maximum };
    for (const player of now) S.api().emitCustomEvent(this.shown.has(player) ? "boss-hud:update" : "boss-hud:show", { player, npcId: NPC.y_yule, ...at });
    for (const player of this.shown) if (!now.has(player)) S.api().emitCustomEvent("boss-hud:hide", { player });
    this.shown = now;
  }

  // ---------------------------------------------------------------- the start and the end
  wake() {
    for (const p of this.players) Voice.load(p, Object.keys(SPOKEN));
    this.yule = resting ?? make(NPC.y_yule, ...START, HITPOINTS); resting = null; if (!this.yule) { fight = null; return; }
    this.tell("The list tears almost without a sound. All six fires lean over to look."); E.shake(this.players, 2);
    this.in(2, () => { this.maximum = Math.round(HITPOINTS * (1 + PER_EXTRA_PLAYER * (Math.max(1, this.players.length) - 1))); this.yule.setMaxHitpoints(this.maximum); this.yule.setHitpoints(this.maximum); this.speak("ybreak"); this.pose("shoot"); });
    this.in(7, () => { this.speak("ybread"); this.pose("ram"); E.shake(this.players, 4); this.immune = false; this.next = this.clock + 3; });
    const { Task, TaskManager } = S.core(), self = this;
    this.task = new (class extends Task { constructor() { super(1, self, false); } execute() { try { self.tick(); } catch (error) { console.error("[Yulemourne] Yule's fight broke off", error); self.end(); } } })(); TaskManager.submit(this.task);
  }
  end() {
    if (this.over) return; this.over = true; this.task?.stop(); if (fight === this) fight = null;
    for (const player of this.shown) { S.api().emitCustomEvent("boss-hud:hide", { player }); for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, 0, 40); }
    for (const player of [...this.inside.keys()]) this.letOut(player);
    if (this.yule && !this.won) { S.api().removeNpc(this.yule); rest(); }
    for (const fire of FIRES) set(fire, true);
  }
  /** The blow that ends it: his last words, and then he kneels down and falls. */
  lastWords() { if (this.spoken) return; this.spoken = true; this.queue = []; this.speak("ylast"); }
  died() {
    if (this.won) return; this.won = true; const here = this.players;
    this.tell("The hall is quiet. Outside, the snow has stopped, and there is a colour in the windows you have no word for yet."); this.end();
    for (const player of here) Truth.learn(player, "yule");
    Midnight.turn("morning");
  }

  // ---------------------------------------------------------------- the list and the presents
  marked(list, damage, effect, options) { const real = list.filter(([x, y]) => open(x, y)); E.strike(() => (this.over ? [] : this.here), real.map(([x, y]) => S.under(x, y)), damage, effect, { ...options, still: () => !this.busy }); }
  around([x, y], r) { const out = []; for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) out.push([x + dx, y + dy]); return out; }
  target() { const [x, y] = this.middle, d = (p) => { const [u, v] = local(p); return Math.hypot(u - x, v - y); }; return [...this.here].sort((a, b) => d(a) - d(b))[0]; }
  face(player) { if (player) this.yule.setPositionToFace(player.getLocation()); }
  /** Names, two ticks apart: everybody who is here, and some who were long ago. */
  reads() {
    const names = [...this.here.slice(0, 4).map((p) => ({ name: p.getUsername(), p })), ...[...TAKEN].sort(() => Math.random() - .5).slice(0, 2).map((name) => ({ name }))].sort(() => Math.random() - .5);
    this.pose("shoot"); if (this.turn <= 1) this.speak("yname");
    names.forEach(({ name, p }, k) => this.in(2 + 2 * k, () => {
      if (this.busy) return; this.shout(`${name}.`);
      if (p) { if (roomOf(p) !== "hall" || !E.alive(p)) return; const at = local(p); p.sendMessage("<col=a02020>That is your name. Don't stand there.</col>"); this.graphic("name", ...at); this.marked(this.around(at, 1), DAMAGE.NAMED, "icicle"); return; }
      const near = S.pick(this.here); if (!near) return; const [x, y] = local(near); this.marked(this.around([x + S.pick([-3, -2, 2, 3]), y + S.random(-3, 3)], 1), DAMAGE.OTHERS, "icicle");
    }));
    return 2 * names.length + PACE[this.phase];
  }
  /** Gold feeds whoever stands beside it when it opens, black bites everything round it. */
  presents(quiet = false) {
    const many = Math.min(12, 5 + 2 * this.here.length), spots = [], at = this.here.map(local); if (!at.length) return 2;
    for (let k = 0; k < 200 && spots.length < many; k++) { const [x, y] = S.pick(at), t = [x + S.random(-5, 5), y + S.random(-5, 5)]; if (open(...t) && spots.every((o) => Math.max(Math.abs(o[0] - t[0]), Math.abs(o[1] - t[1])) >= 2)) spots.push(t); }
    if (!quiet) { this.pose("cast"); this.speak("ygift"); } const golden = Math.max(1, Math.round(spots.length / 4));
    spots.forEach((t, k) => {
      const gold = k < golden; this.graphic(gold ? "parcel_gold" : "parcel_red", ...t);
      if (!gold) this.in(4, () => { if (!this.busy) this.marked(this.around(t, 1), DAMAGE.TEETH, null); });
      this.in(7, () => {
        if (this.busy) return; this.graphic(gold ? "feast" : "teeth", ...t); if (!gold) return;
        for (const p of this.here) { const [x, y] = local(p); if (Math.max(Math.abs(x - t[0]), Math.abs(y - t[1])) > 1) continue; p.setHitpoints(Math.min(Math.max(p.getHitpoints(), p.getSkillManager().getMaxLevel(S.core().Skill.HITPOINTS)), p.getHitpoints() + FEEDS)); p.sendMessage("There is a whole roast dinner in it. It is still hot."); }
      });
    });
    return 8;
  }
  /** Two and two: he says what comes, and may change his mind half way. The right prayer leaves only a scratch. */
  volley(first, second) {
    const throwing = { shard: ["Cold.", "cast", "PROTECT_FROM_MISSILES"], note: ["Sing.", "invoke", "PROTECT_FROM_MAGIC"] };
    [first, second].forEach((name, half) => {
      const [word, pose, prayer] = throwing[name];
      this.in(4 * half, () => { if (this.busy) return; this.shout(word); this.pose(pose); });
      for (const k of [2, 3]) this.in(4 * half + k, () => { if (!this.busy) for (const p of this.here) E.shoot(this.yule, p, name, (q) => { if (this.busy || roomOf(q) !== "hall") return; this.graphic("chill", ...local(q)); E.hurt(q, E.roll(E.praying(q, prayer) ? DAMAGE.SCRATCH : DAMAGE.SHOT)); }); });
    });
    return PACE[this.phase] + 6;
  }
  shards() { return this.volley("shard", S.pick(["shard", "note"])); }
  song() { return this.volley("note", S.pick(["note", "shard"])); }
  /** From the second part on he hands out presents while he reads. */
  readsAndGives() { const long = this.reads(); this.in(3, () => { if (!this.busy) this.presents(true); }); return Math.max(long, 11); }
  swing() { const to = this.target(); if (!to) return 2; this.face(to); this.pose("swing"); this.marked(this.around(local(to), 1), DAMAGE.SWING, "snowburst"); this.in(3, () => E.shake(this.here, 2)); return PACE[this.phase]; }

  // ---------------------------------------------------------------- the sack
  /** Everything within reach of it is marked; whoever is still there goes in. */
  sack() {
    const [cx, cy] = this.middle, list = floor().filter(([x, y]) => Math.hypot(x - cx, y - cy) <= SACK_REACH), reach = new Set(list.map(String));
    this.shout("In you go."); for (const [x, y] of list) this.graphic("mark", x, y); this.in(2, () => this.pose("stab"));
    this.in(4, () => { if (this.busy) return; E.shake(this.here, 3); this.graphic("gust", cx, cy); for (const p of this.here) if (reach.has(String(local(p)))) { E.hurt(p, E.roll(DAMAGE.SACK)); if (E.alive(p)) this.swallow(p); } });
    return PACE[this.phase] + 5;
  }
  swallow(player) {
    this.graphic("gulp", ...local(player)); player.getCombat().reset(); player.getMovementQueue().reset();
    const [x, y] = [SACK[0] + S.random(-2, 2), SACK[1] + S.random(-2, 1)]; player.moveTo(S.under(x, y));
    const toys = []; for (const [k, key] of ["y_toy_doll", "y_toy_bear", "y_toy_jack"].slice(0, INSIDE.TOYS).entries()) { const npc = Creatures.call(key, S.under(...[[47, 25], [55, 26], [51, 34]][k]), player, 0); if (npc) { npc.forceChat(S.pick(["Another one.", "Is it morning?", "Stay with us.", "What's your name?"])); toys.push(npc); } }
    this.inside.set(player, { since: this.clock, toys, told: false }); player.sendMessage("It is dark, and it smells of oranges. Small hands take hold of your coat. There is a seam somewhere, with light in it.");
  }
  letOut(player) {
    const mine = this.inside.get(player); this.inside.delete(player); if (!mine) return;
    for (const npc of mine.toys) S.api().removeNpc(npc);
    if (player.isRegistered?.() && roomOf(player) === "sack") { player.getCombat().reset(); player.getMovementQueue().reset(); player.moveTo(S.under(18, 12)); E.graphic(this.players, "snowburst", S.under(18, 12)); }
  }
  /** Whether the toys have let go. */
  loose(player) { const mine = this.inside.get(player); return !mine || this.clock - mine.since >= INSIDE.LATEST || !mine.toys.some(Creatures.lives); }
  dark() {
    for (const [player, mine] of [...this.inside]) {
      if (!player.isRegistered?.() || roomOf(player) !== "sack") { this.inside.delete(player); for (const npc of mine.toys) S.api().removeNpc(npc); continue; }
      const age = this.clock - mine.since;
      if (!mine.told && this.loose(player)) { mine.told = true; player.sendMessage("They let go. The seam in the north wall is wide enough to climb out."); }
      if (age === INSIDE.AIR) player.sendMessage("There is not much air left in here.");
      if (age > INSIDE.AIR && age % 4 === 0) E.hurt(player, E.roll(DAMAGE.AIR));
      if (age > INSIDE.AIR && age % 3 === 0 && !this.here.length) this.yule.setHitpoints(Math.min(this.maximum * PHASE[0], this.yule.getHitpoints() + INSIDE.HEAL));
    }
  }

  // ---------------------------------------------------------------- the long night
  charge() {
    const to = this.target(); if (!to) return 2; this.face(to);
    const [x, y] = local(this.yule), [cx, cy] = [x + 1, y + 1], [px, py] = local(to), dx = px - cx, dy = py - cy, d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, steps = Math.min(12, d + 4), row = new Map(); let end = [x, y];
    for (let k = 0; k <= steps; k++) {
      const u = cx + Math.round(dx * k / d), v = cy + Math.round(dy * k / d); if (within(u - 1, v - 1, ROAM)) end = [u - 1, v - 1];
      for (const t of this.around([u, v], 1)) row.set(String(t), t);
    }
    this.pose("ram"); this.speak("yhunt"); this.marked([...row.values()], DAMAGE.CHARGE, "snowburst");
    this.in(3, () => { if (this.busy) return; E.shake(this.here, 5); this.yule.moveTo(S.under(...end)); }); return 6;
  }
  claws() { const to = this.target(); if (!to) return 2; this.face(to); this.pose("slam"); this.marked(this.around(local(to), 1), DAMAGE.CLAWS, "icicle"); this.in(2, () => { const again = this.target(); if (again && !this.busy) { this.pose("swing"); this.marked(this.around(local(again), 1), DAMAGE.CLAWS, "icicle"); } }); return PACE[this.phase] + 3; }
  /** The fire most people stand by goes out next. */
  snuff() {
    const lit = FIRES.filter((f) => f.lit && (this.fresh.get(f) ?? 0) <= this.clock), at = this.here.map(local); if (!lit.length || !at.length) return;
    const near = (f) => Math.min(...at.map(([x, y]) => fromFire(x, y, f))), fire = lit.sort((a, b) => near(a) - near(b))[0];
    this.graphic("snuff", fire.x, fire.y); this.tell("The fire nearest to you bends over, as if somebody had taken a breath.", this.here);
    this.in(SNUFF.WARNS, () => { if (this.busy) return; set(fire, false); this.graphic("snuff", fire.x, fire.y); E.sound(this.here, 2453); });
  }
  /** A fire that is lit again holds for a while, and he can't look at it: that is the time to hit him. */
  flare(fire, player) {
    this.fresh.set(fire, this.clock + SNUFF.HOLDS); if (this.phase !== 2 || this.immune || this.busy) return;
    this.pose("block"); this.shout("*shields his eyes*"); this.next = Math.max(this.next, this.clock + DAZZLED); player.sendMessage("The flame leaps up, and he turns his face away. Now!");
  }
  cold() {
    if (this.clock % SNUFF.EVERY === 0) this.snuff(); if (this.clock % 2) return;
    const lit = FIRES.filter((f) => f.lit);
    for (const p of this.here) { const [x, y] = local(p); if (lit.some((f) => fromFire(x, y, f) <= FLAME)) continue; E.hurt(p, E.roll(lit.length ? DAMAGE.COLD : DAMAGE.DARK)); if (this.clock % 4 === 0) this.graphic("chill", x, y); }
  }

  // ---------------------------------------------------------------- from one part to the next
  /** Nobody gets out of the way of the first one. */
  bagEverybody() {
    this.phase = 1; this.turn = 0; this.immune = true; this.queue = []; this.next = Infinity; this.pose("ram"); this.speak("ysack"); E.shake(this.here, 4);
    this.in(4, () => { this.pose("stab"); this.graphic("gust", ...this.middle); }); this.in(6, () => { for (const p of this.here) this.swallow(p); this.immune = false; this.next = this.clock + 3; });
  }
  longNight() {
    this.phase = 2; this.turn = 0; this.immune = true; this.queue = []; this.next = Infinity; this.pose("ram"); E.shake(this.players, 6); this.speak("ynight");
    for (const player of [...this.inside.keys()]) this.letOut(player);
    FIRES.map((f, k) => [f, k]).sort(() => Math.random() - .5).slice(0, 3).forEach(([fire], k) => this.in(2 + k, () => { set(fire, false); this.graphic("snuff", fire.x, fire.y); }));
    this.in(5, () => {
      const [x, y] = local(this.yule), health = this.yule.getHitpoints(), old = this.yule, next = make(NPC.y_yule_night, x, y, this.maximum); if (!next) { this.end(); return; }
      const after = this.here.filter((p) => p.getCombat().getTarget() === old); S.api().removeNpc(old); this.yule = next; next.setHitpoints(health); for (const p of after) p.getCombat().attack(next);
      this.tell("He puts out the first of his fires. Stay by a flame, and light the dark ones again!"); this.immune = false; this.next = this.clock + 2;
    });
  }
  follow() {
    if (this.clock % (this.phase === 2 ? 1 : 2)) return; const to = this.target(); if (!to) return; this.face(to);
    const [x, y] = local(this.yule), [px, py] = local(to), gap = (p, a) => (p < a ? p - a : p > a + SIZE - 1 ? p - a - SIZE + 1 : 0), gx = gap(px, x), gy = gap(py, y); if (Math.max(Math.abs(gx), Math.abs(gy)) <= 1) return;
    const nx = Math.max(ROAM[0], Math.min(ROAM[2], x + Math.sign(gx))), ny = Math.max(ROAM[1], Math.min(ROAM[3], y + Math.sign(gy))); if (nx !== x || ny !== y) this.yule.setCrawling(this.phase !== 2).getMovementQueue().walkStep(nx - x, ny - y);
  }
  /** A blow that would take him past a part of the fight only brings him to it. */
  survives() {
    if (this.phase >= PHASE.length) { this.lastWords(); return false; }
    this.yule.setHitpoints(Math.max(1, Math.round(this.maximum * PHASE[this.phase]))); return true;
  }
  tick() {
    if (this.over) return; this.clock++; this.seen = null;
    const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock);
    for (const e of due) { if (this.over) return; e.run(); }
    if (!this.yule || this.over || this.yule.getHitpoints() <= 0) return;
    this.seen = null; this.bar(); this.dark();
    if (!this.players.length) { if (++this.alone > ALONE) this.end(); return; }
    this.alone = 0; if (this.immune) return;
    if (this.phase === 2) this.cold();
    if (this.phase < PHASE.length && this.yule.getHitpoints() <= this.maximum * PHASE[this.phase]) { if (this.phase === 0) this.bagEverybody(); else this.longNight(); return; }
    if (!this.here.length) { this.next = Math.max(this.next, this.clock + 3); return; }
    if (this.clock < this.next) { if (this.next - this.clock > 1) this.follow(); return; }
    const order = [["reads", "shards", "swing", "presents", "song", "swing"], ["sack", "song", "readsAndGives", "swing", "shards", "swing"], ["claws", "shards", "charge", "song", "claws", "reads", "charge"]][this.phase];
    if (this.phase === 2 && this.turn === 3) this.speak("yhunger");
    this.next = this.clock + this[order[this.turn++ % order.length]]();
  }
}

// ---------------------------------------------------------------- what players do there
/** The List: reading it, and tearing it down. */
function list(event) {
  if (!S.ours(event, "listscroll")) return false;
  const { player } = event, close = () => player.getPacketSender().sendInterfaceRemoval();
  if (Midnight.isMorning()) { S.say(player, [["box", "The sheet has gone quite white. There is nothing on it at all."]]); return true; }
  if (fight) { player.sendMessage("Not now."); return true; }
  S.say(player, [["box", "The List. A long roll of paper on a stand, in forty years of different hands. It is wound to the end. There is one name on tonight's line, in pencil, very large and careful, with one letter the wrong way round: 'Pip'."], ["box", "Behind you somebody turns a page. He knows you are here. He doesn't mind. He is only waiting for the bell."]], () => {
    Truth.learn(player, "pip");
    S.choose(player, ["Tear it down.", () => { close(); if (fight || Midnight.isMorning() || roomOf(player) !== "hall") return; fight = new Fight(); fight.wake(); }], ["Leave it.", close]);
  });
  return true;
}
function light(event) {
  if (!S.ours(event, "hearth_dark")) return false;
  const { player } = event, at = event.object?.getLocation?.(), fire = FIRES.find((f) => at ? at.getX() - S.BELOW.x === f.x && at.getY() - S.BELOW.y === f.y : fromFire(...local(player), f) <= 1); if (!fire) return false;
  player.performAnimation(new (S.core().Animation)(733));
  E.later(1, () => { if (fire.lit || !E.alive(player) || roomOf(player) !== "hall" || fromFire(...local(player), fire) > 1) return; set(fire, true); E.graphic(S.present((p) => roomOf(p) === "hall"), "kindle", S.under(fire.x, fire.y)); player.sendMessage("It catches."); fight?.flare(fire, player); });
  return true;
}
function climb(event) {
  if (!S.ours(event, "sackslit")) return false;
  const { player } = event;
  if (fight?.inside.has(player)) { if (!fight.loose(player)) { player.sendMessage("They are still holding on to you."); return true; } fight.letOut(player); } else player.moveTo(S.under(18, 12));
  player.sendMessage("You come out into the hall in a heap of ribbons."); return true;
}
/** Nobody is left in the sack without a fight, whatever happened: a restart, or logging out in there. */
function sweep() { if (!fight) for (const p of S.present((q) => roomOf(q) === "sack")) if (!S.watching(p)) p.moveTo(S.under(18, 12)); }

function immune(event) { if (event.npc === resting || (fight && event.npc === fight.yule && fight.immune)) event.immune = true; }
function beforeDeath(event) { if (fight && event.npc === fight.yule && fight.survives()) event.preventDeath = true; }
function npcDied({ npc }) { if (fight && npc === fight.yule) fight.died(); }
/** Nobody loses anything to him: whoever falls in his hall wakes in the chapel. */
const fell = (player) => Boolean(fight) && Boolean(roomOf(player));
function keepItems(event) { if (fell(event.player)) event.shouldDrop = false; }
function playerDied(event) {
  if (!fell(event.player)) return;
  const { player } = event, { Skill } = S.core(), skills = player.getSkillManager();
  event.handled = true; player.moveTo(S.at(...BED));
  for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true);
  player.sendMessage("You wake on the chapel floor under Father Anselm's coat. 'He put you down on the step,' the Father says. 'You weren't on the list.'");
}
function areas() {
  const { Area, Boundary } = S.core(), box = (from, [x0, y0, x1, y1]) => new Boundary(from.x + x0, from.x + x1, from.y + y0, from.y + y1, 0);
  const area = (name, song, multi, boundary) => new (class extends Area { getName() { return name; } getMusicTrack() { return song; } isMulti() { return multi; } })([boundary]);
  return [area("Yule's hall", SONG.hall, true, box(S.BELOW, [0, 0, 63, 63])), area("The Hunter's clearing", SONG.village, true, box(S.BASE, [34, 34, 60, 60])), area("The mountain path", SONG.mountain, false, box(S.BASE, [32, 114, 159, 159])), area("Yulemourne", SONG.village, false, box(S.BASE, [32, 32, 159, 159]))];
}
function register(api) {
  Services.setDoor(() => !fight); Mood.setHall(() => (Midnight.isMorning() ? "morning_hall" : fight?.phase === 2 ? "dark" : "hall"));
  for (const area of areas()) api.registerArea(area);
  api.onObjectInteraction("The List", { Read: list }); api.onObjectInteraction("Hall fire", { Light: light }); api.onObjectInteraction("Torn seam", { "Climb-out": climb });
  for (const id of [NPC.y_yule, NPC.y_yule_night]) api.onNpcImmune(id, immune);
  api.onNpcBeforeDeath(beforeDeath); api.onNpcDeath(npcDied); api.onShouldDropItemsOnDeath(keepItems); api.onPlayerDeath(playerDied);
}
/** When the morning is over he is back in his chair. */
function spawn() { Midnight.onChange((hour) => { if (hour === "eve") rest(); }); rest(); }
module.exports = { SPOKEN, START, FIRES, floor, current, rest, sweep, spawn, register, local };
