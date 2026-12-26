"use strict";

/**
 * Osric Vane, the Drowned Bellringer, in the drowned church. Ringing the handbell on the altar brings him. Whoever is in the
 * church fights him together; everything he does is shown first.
 *   the toll       a ring of water runs out from him through the whole church. It has one gap, lit three ticks before
 *   hammer, hands  marked ground, hit three ticks later
 *   the drowned    three shots at everybody, stopped by Protect from Magic
 *   the tide       at two thirds he kneels, out of reach: the church floods but for five lit places, and the drowned get up
 *                  out of the pews and walk to him; each that arrives heals him. From then on the water comes back now and then
 *   the last bell  at one third the bell breaks loose. He fights with his hands, faster, and the bell rings by itself: be
 *                  behind a pillar when it does
 */
const S = require("./Shared.Saltmourn");
const E = require("./Effects.Saltmourn");
const Truth = require("./Truth.Saltmourn");
const { NPC } = S;

const NAVE = [5, 8, 28, 43], DRY = [[8, 19], [22, 19], [8, 30], [22, 30], [15, 25]], PILLARS = [[10, 14], [22, 14], [10, 24], [22, 24], [10, 35], [22, 35]];   // as in forge/saltmourn/below.cjs
const START = [15, 35], AISLE = [12, 11, 19, 34], SIZE = 3, BELL = [15, 36], WATER = [16, 25];
const HITPOINTS = 300, PER_EXTRA_PLAYER = 0.6, DEFENCE = 100, BONUSES = [35, 45, 5, 25, 40];
const DAMAGE = { WAVE: [15, 26], HAMMER: [15, 27], HANDS: [9, 16], SHOT: [5, 11], WATER: [3, 6], BELL: [32, 44] };
const PHASE = [2 / 3, 1 / 3], PACE = [6, 6, 4], WIND_UP = 4, GAP = 30, REACH = 26;   // GAP: degrees either side
const DROWNED = { HITPOINTS: 20, HEAL: 20, STEP: 2 }, FLOOD = { RISES: 5, KNEELING: 34, SHORT: 12, EVERY: 5 }, ALONE = 25;
const CHAPEL = [73, 134], SONG = { town: 461, church: 4, caves: 244 };   // The Desolate Isle, Hells Bells, Waterlogged

const within = (x, y, [x0, y0, x1, y1]) => x >= x0 && y >= y0 && x <= x1 && y <= y1;
const local = (entity) => { const l = entity.getLocation(); return [l.getX() - S.BELOW.x, l.getY() - S.BELOW.y]; };
const inChurch = (player) => S.roomAt(player.getLocation()) === "church" && player.getLocation().getZ() === 0;
const dry = (x, y) => DRY.some(([a, b]) => within(x, y, [a, b, a + 2, b + 2]));
const stone = (x, y) => PILLARS.some(([a, b]) => within(x, y, [a, b, a + 1, b + 1]));
const TILES = []; for (let y = NAVE[1]; y <= NAVE[3]; y++) for (let x = NAVE[0]; x <= NAVE[2]; x++) if (!stone(x, y)) TILES.push([x, y]);
/** Whether a pillar stands between the fallen bell and a tile. */
function behindPillar(x, y) {
  const ax = BELL[0] + 1.5, ay = BELL[1] + 1.5, dx = x + .5 - ax, dy = y + .5 - ay;
  return PILLARS.some(([px, py]) => {
    let from = 0, to = 1;
    for (const [a, d, low] of [[ax, dx, px], [ay, dy, py]]) {
      if (Math.abs(d) < 1e-6) { if (a < low || a > low + 2) return false; continue; }
      const one = (low - a) / d, two = (low + 2 - a) / d; from = Math.max(from, Math.min(one, two)); to = Math.min(to, Math.max(one, two));
    }
    return from < to;
  });
}
const COVER = TILES.filter(([x, y]) => behindPillar(x, y));
/** Shown as shelter: the covered tiles close behind each pillar. */
const SHELTER = COVER.filter(([x, y]) => PILLARS.some(([a, b]) => Math.hypot(x - a - .5, y - b - .5) < 3.2));

let fight = null;                                             // there is one church, and one bellringer
const current = () => fight;

class Fight {
  constructor() { this.clock = 0; this.queue = []; this.phase = 0; this.turn = 0; this.alone = 0; this.next = Infinity; this.immune = true; this.drowned = new Map(); this.shown = new Set(); this.waves = []; this.water = null; this.at = new Map(); }
  get players() { return this.seen ??= [...S.core().World.getPlayers()].filter((p) => p && inChurch(p) && !p.getPrivateArea?.() && E.alive(p)); }
  in(ticks, run) { this.queue.push({ at: this.clock + ticks, run }); }
  get middle() { const [x, y] = local(this.osric); return [x + 1, y + 1]; }

  // ---------------------------------------------------------------- seen and heard
  graphic(name, x, y, options) { E.graphic(this.players, name, S.under(x, y), options); }
  pose(move) { E.pose(this.osric, "osric", move); }
  say(text) { this.osric.forceChat(text); }
  tell(text) { for (const p of this.players) p.sendMessage(`<col=2f6f78>${text}</col>`); }
  toll() { E.sound(this.players, 1959); }
  bar() {
    const now = new Set(this.players), at = { current: this.osric.getHitpoints(), maximum: this.maximum };
    for (const player of now) S.api().emitCustomEvent(this.shown.has(player) ? "boss-hud:update" : "boss-hud:show", { player, npcId: NPC.osric, ...at });
    for (const player of this.shown) if (!now.has(player)) S.api().emitCustomEvent("boss-hud:hide", { player });
    this.shown = now;
  }

  // ---------------------------------------------------------------- the start and the end
  make(id, x, y) {
    const l = S.under(x, y), npc = S.api().spawnNpc({ id, x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); if (!npc) return null;
    npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep", "combat:no-regen", "movement:walk-through-entities"]) npc.setFlag(flag);
    npc.setMaxHitpoints(this.maximum); npc.setHitpoints(this.maximum); npc.setCombatOverride({ stats: [1, 1, DEFENCE, 120, 1, 0, 0, 0, 0, 0, ...BONUSES, 0, 0, 0, 0, 0], maxHit: 0 }); npc.setDefenceLevel(DEFENCE); npc.setDefenceBonusOverrides(BONUSES);
    return npc;
  }
  wake() {
    this.toll(); this.tell("The little bell is hardly louder than a spoon in a cup. Somewhere under the floor, a very big one answers."); E.shake(this.players, 3); this.graphic("surge", START[0] + 1, START[1] + 1);
    this.in(3, () => {
      this.maximum = Math.round(HITPOINTS * (1 + PER_EXTRA_PLAYER * (Math.max(1, this.players.length) - 1)));
      this.osric = this.make(NPC.osric, ...START); if (!this.osric) { this.end(); return; }
      this.pose("invoke"); this.toll(); this.in(1, () => this.say("Is that the choir?")); this.in(4, () => { this.say("Come in. Come in. COME IN."); this.immune = false; this.next = this.clock + 2; });
    });
    const { Task, TaskManager } = S.core(), self = this;
    this.task = new (class extends Task { constructor() { super(1, self, false); } execute() { try { self.tick(); } catch (error) { console.error("[Saltmourn] Osric's fight broke off", error); self.end(); } } })(); TaskManager.submit(this.task);
  }
  end() {
    if (this.over) return; this.over = true; this.task?.stop(); if (fight === this) fight = null;
    for (const player of this.shown) { S.api().emitCustomEvent("boss-hud:hide", { player }); for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, 0, 40); }
    for (const npc of this.drowned.keys()) S.api().removeNpc(npc); this.drowned.clear();
    this.flow(null); this.bell(false); if (this.osric && !this.won) S.api().removeNpc(this.osric);
  }
  /** The blow that ends it: his last words, and then he falls the way every creature does. */
  lastWords() { if (this.spoken) return; this.spoken = true; this.waves = []; this.queue = []; this.say("Did they get home?"); }
  died() {
    if (this.won) return; this.won = true; const here = this.players;
    this.tell("The bell stops. You had not noticed that you could still hear it until now."); this.end();
    for (const player of here) Truth.learn(player, "osric");
  }

  // ---------------------------------------------------------------- water and bell
  /** The water in the church: "rise", "high", "fall" or null. */
  flow(move) {
    const { GameObject, ObjectManager } = S.core(), next = move ? new GameObject(S.LOC[`church_water_${move}`], S.under(...WATER), 10, 0, null) : null;
    if (next && this.water) ObjectManager.replaceInPlace(this.water, next);
    if (next) ObjectManager.register(next, true); else if (this.water) ObjectManager.deregister(this.water, true);
    this.water = next; this.deep = false;
  }
  bell(there) {
    const { GameObject, ObjectManager } = S.core();
    if (there && !this.fallen) { this.fallen = new GameObject(S.LOC.fallen_bell, S.under(...BELL), 10, 0, null); ObjectManager.register(this.fallen, true); }
    if (!there && this.fallen) { ObjectManager.deregister(this.fallen, true); this.fallen = null; }
  }
  /** The church fills for `ticks`: the dry places are lit first, and whoever is anywhere else then is in the water. */
  flood(ticks) {
    this.flow("rise"); this.tell("Water comes up through the floor. Get onto the stones that are still dry!");
    const show = () => { for (const [x, y] of TILES) if (dry(x, y)) this.graphic("safe", x, y); };
    show(); this.in(3, show); this.in(FLOOD.RISES, () => { this.deep = true; this.floodEnds = this.clock + ticks; });
    this.in(FLOOD.RISES + ticks, () => { this.flow("fall"); this.in(5, () => { if (!this.deep) this.flow(null); }); });
    return FLOOD.RISES + ticks;
  }
  soak() { if (this.deep && this.clock % 2 === 0) for (const player of this.players) if (!dry(...local(player))) { E.hurt(player, E.roll(DAMAGE.WATER)); this.graphic("splash", ...local(player)); } }

  // ---------------------------------------------------------------- what he does
  marked(tiles, damage, effect) { E.strike(() => this.over ? [] : this.players, tiles.map(([x, y]) => S.under(x, y)), damage, effect, { still: () => !this.over && !this.spoken }); }
  /** The ring: it leaves him after WIND_UP ticks and moves a tile a tick. The way it does not go is lit. */
  wave(quick = 0) {
    const [cx, cy] = this.middle, from = [cx + .5, cy + .5], angle = (x, y) => Math.atan2(x + .5 - from[0], y + .5 - from[1]) * 180 / Math.PI;
    const free = [0, 45, 90, 135, 180, 225, 270, 315].filter((a) => [3, 4].every((r) => { const x = Math.floor(from[0] + r * Math.sin(a * Math.PI / 180)), y = Math.floor(from[1] + r * Math.cos(a * Math.PI / 180)); return within(x, y, NAVE) && !stone(x, y); })), gap = S.pick(free.length ? free : [180]);
    const open = (x, y) => Math.abs(((angle(x, y) - gap) % 360 + 540) % 360 - 180) <= GAP;
    for (const [x, y] of TILES) { const d = Math.hypot(x + .5 - from[0], y + .5 - from[1]); if (d > 2 && d < 6 && open(x, y)) this.graphic("safe", x, y); }
    this.pose("slam"); this.toll(); this.in(WIND_UP - quick, () => { if (this.spoken) return; this.graphic("peal", cx, cy); this.toll(); E.shake(this.players, 3); this.waves.push({ from, open, r: 1.5 }); });
    return PACE[this.phase] + 4;
  }
  roll(wave) {
    const last = wave.r; wave.r += 1;
    for (const [x, y] of TILES) { const d = Math.hypot(x + .5 - wave.from[0], y + .5 - wave.from[1]); if (d > last && d <= wave.r && !wave.open(x, y)) this.graphic("wave", x, y); }
    for (const player of this.players) {
      const [x, y] = local(player), d = Math.hypot(x + .5 - wave.from[0], y + .5 - wave.from[1]), [px, py] = this.at.get(player) ?? [x, y], was = Math.hypot(px + .5 - wave.from[0], py + .5 - wave.from[1]);
      if (was > last && d <= wave.r && !wave.open(x, y)) { E.hurt(player, E.roll(DAMAGE.WAVE)); this.graphic("splash", x, y); player.sendMessage("The sound of the bell goes through you like cold water."); }
    }
    return wave.r < REACH;
  }
  target() { const [x, y] = this.middle; return [...this.players].sort((a, b) => { const d = (p) => { const [u, v] = local(p); return Math.hypot(u - x, v - y); }; return d(a) - d(b); })[0]; }
  hammer() { const to = this.target(); if (!to) return 2; const [x, y] = local(to); this.pose("swing"); this.marked(TILES.filter(([u, v]) => Math.abs(u - x) <= 1 && Math.abs(v - y) <= 1), DAMAGE.HAMMER, "splash"); this.in(3, () => E.shake(this.players, 2)); return PACE[this.phase]; }
  hands() { this.pose("cast"); for (let k = 0; k < 3; k++) this.in(2 * k, () => { if (!this.spoken) for (const p of this.players) this.marked([local(p)], DAMAGE.HANDS, "hands"); }); return PACE[this.phase] + 4; }
  choir() { this.pose("invoke"); for (let k = 0; k < 3; k++) this.in(1 + k, () => { if (!this.spoken) for (const p of this.players) E.shoot(this.osric, p, "wisp", (q) => { if (this.over || this.spoken || !inChurch(q)) return; this.graphic("chill", ...local(q)); if (!E.praying(q, "PROTECT_FROM_MAGIC")) E.hurt(q, E.roll(DAMAGE.SHOT)); }); }); return PACE[this.phase] + 2; }
  tide() { this.flood(FLOOD.SHORT); this.pose("invoke"); this.in(2, () => this.say("It only comes up when I ring.")); return FLOOD.RISES + 5; }
  /** The bell rings by itself: shelter is lit twice, then it hits everybody it can see. */
  lastBell() {
    const [x, y] = [BELL[0] + 1, BELL[1] + 1], show = () => { for (const t of SHELTER) this.graphic("safe", ...t); };
    this.tell("The bell on the floor begins to swing. Get behind a pillar!"); show(); this.toll(); this.graphic("peal", x, y); this.in(3, () => { show(); this.toll(); this.graphic("peal", x, y); });
    this.in(8, () => {
      if (this.spoken) return; this.toll(); this.graphic("peal", x, y); this.graphic("dust", x, y); E.shake(this.players, 6);
      for (const player of this.players) if (behindPillar(...local(player))) player.sendMessage("The stone takes it. You feel it in your teeth."); else { E.hurt(player, E.roll(DAMAGE.BELL)); this.graphic("chill", ...local(player)); }
    });
    return 10;
  }

  // ---------------------------------------------------------------- from one part to the next
  kneel() {
    this.phase = 1; this.immune = true; this.queue = []; this.waves = []; this.kneeling = this.clock; this.pose("cast"); this.say("They're in the water. I can hear them."); this.graphic("mend", ...this.middle); this.flood(FLOOD.KNEELING - FLOOD.RISES);
    this.tell("The drowned get up out of the pews. Don't let them reach him!");
    const seats = [[7, 14], [25, 14], [7, 24], [25, 24], [7, 36], [25, 36], [7, 28], [25, 28]].sort(() => Math.random() - .5), many = Math.min(seats.length, 3 + Math.min(4, this.players.length - 1));
    for (const [k, [x, y]] of seats.slice(0, many).entries()) {
      const l = S.under(x, y), npc = S.api().spawnNpc({ id: NPC.drowned_sailor, x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); if (!npc) continue;
      npc.__skipDefaultRespawn = true; npc.__saltmournCalled = true; npc.setCrawling(true); npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "movement:walk-through-entities"]) npc.setFlag(flag); npc.setMaxHitpoints(DROWNED.HITPOINTS); npc.setHitpoints(DROWNED.HITPOINTS); npc.setDefenceLevel(15);
      this.drowned.set(npc, this.clock + 5 + 3 * k); this.graphic("hands", x, y);
    }
    this.next = Infinity;
  }
  /** They come by way of the dry stones, so nobody has to stand in the water to stop them. */
  walkDrowned() {
    const [cx, cy] = this.middle;
    for (const [npc, when] of this.drowned) {
      if (npc.getHitpoints() <= 0 || npc.isDying?.()) { this.drowned.delete(npc); continue; }
      if (this.clock < when) continue;
      const [x, y] = local(npc), dx = cx - x, dy = cy - y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 2) { this.drowned.delete(npc); S.api().removeNpc(npc); this.graphic("mend", cx, cy); this.osric.setHitpoints(Math.min(this.maximum, this.osric.getHitpoints() + DROWNED.HEAL)); this.tell("One of the drowned puts a hand on him, and he is whole again there."); continue; }
      const free = (a, b) => (a || b) && S.core().RegionManager.canMove(S.BELOW.x + x, S.BELOW.y + y, S.BELOW.x + x + a, S.BELOW.y + y + b, 0, 1, 1, null), sx = Math.sign(dx), sy = Math.sign(dy), step = [[sx, sy], [sx, 0], [0, sy], [sx, -1], [sx, 1], [1, sy], [-1, sy]].find(([a, b]) => free(a, b));
      if (step) npc.getMovementQueue().walkStep(...step); this.drowned.set(npc, this.clock + DROWNED.STEP);
    }
    if (this.drowned.size && this.clock - this.kneeling < FLOOD.KNEELING) return;
    for (const npc of this.drowned.keys()) S.api().removeNpc(npc); this.drowned.clear();
    this.kneeling = null; this.immune = false; if (this.deep) this.floodEnds = this.clock; this.queue = []; this.flow("fall"); this.in(5, () => { if (!this.deep) this.flow(null); }); this.say("Let me ring. Let me RING."); this.next = this.clock + 3;
  }
  /** The chain breaks: the bell stays where he came up, and he goes on without it. */
  breakLoose() {
    this.phase = 2; this.immune = true; this.queue = []; this.waves = []; if (this.water) { this.flow("fall"); this.in(5, () => this.flow(null)); } this.pose("slam"); this.say("NO-"); this.toll(); this.next = Infinity;
    this.in(2, () => {
      const [x, y] = local(this.osric), health = this.osric.getHitpoints(), old = this.osric, bare = this.make(NPC.osric_bare, Math.min(x, AISLE[2]), Math.min(y, 31)); if (!bare) { this.end(); return; }
      const targets = this.players.filter((p) => p.getCombat().getTarget() === old); S.api().removeNpc(old); this.osric = bare; bare.setHitpoints(health); this.bell(true); this.graphic("dust", BELL[0] + 1, BELL[1] + 1); E.shake(this.players, 6);
      for (const p of this.players) { const [u, v] = local(p); if (within(u, v, [BELL[0], BELL[1], BELL[0] + 2, BELL[1] + 2])) p.moveTo(S.under(u, BELL[1] - 1)); } for (const p of targets) p.getCombat().attack(bare);
      this.tell("The chain breaks. The bell rolls away from him, and goes on ringing."); this.in(1, () => this.say("I can't make it STOP!")); this.in(3, () => { this.immune = false; this.next = this.clock + 1; });
    });
  }
  /** He comes after the nearest: slowly with the bell on his back, quickly without. He never leaves the aisle. */
  follow() {
    if (this.waves.length || this.clock % (this.phase === 2 ? 1 : 2)) return; const to = this.target(); if (!to) return;
    const [x, y] = local(this.osric), [px, py] = local(to), gap = (p, a) => p < a ? p - a : p > a + SIZE - 1 ? p - a - SIZE + 1 : 0, gx = gap(px, x), gy = gap(py, y); if (Math.max(Math.abs(gx), Math.abs(gy)) <= 1) return;
    const nx = Math.max(AISLE[0], Math.min(AISLE[2], x + Math.sign(gx))), ny = Math.max(AISLE[1], Math.min(this.phase === 2 ? 32 : AISLE[3], y + Math.sign(gy))); if (nx !== x || ny !== y) this.osric.setCrawling(this.phase !== 2).getMovementQueue().walkStep(nx - x, ny - y);
  }
  /** A blow that would take him past a part of the fight only brings him to it. */
  survives() {
    if (this.phase >= PHASE.length) { this.lastWords(); return false; }
    this.osric.setHitpoints(Math.max(1, Math.round(this.maximum * PHASE[this.phase]))); return true;
  }
  tick() {
    if (this.over) return; this.clock++; this.seen = null;
    const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock);
    for (const e of due) { if (this.over) return; e.run(); }
    if (!this.osric || this.over || this.osric.getHitpoints() <= 0) return;
    this.bar(); this.soak(); this.waves = this.waves.filter((wave) => this.roll(wave)); this.at = new Map(this.players.map((p) => [p, local(p)]));
    if (!this.players.length) { if (++this.alone > ALONE) this.end(); return; }
    this.alone = 0;
    if (this.kneeling) { this.walkDrowned(); return; }
    if (this.immune) return;
    if (this.phase < PHASE.length && this.osric.getHitpoints() <= this.maximum * PHASE[this.phase]) { if (this.phase === 0) this.kneel(); else this.breakLoose(); return; }
    if (this.clock < this.next) { if (this.next - this.clock > 1) this.follow(); return; }
    const order = [["wave", "choir", "hammer", "wave", "hands"], ["hammer", "tide", "choir", "wave", "hands"], ["hammer", "choir", "lastBell", "hands", "hammer"]][this.phase];
    this.next = this.clock + this[order[this.turn++ % order.length]]();
  }
}

/** Ring on the altar. */
function ring(event) {
  if (!S.ours(event, "altar")) return false;
  const { player } = event, close = () => player.getPacketSender().sendInterfaceRemoval();
  if (fight) { player.sendMessage("He has already heard it."); return true; }
  S.say(player, [["box", "A small brass handbell stands on the altar, quite dry. It is worn on one side by one hand."]], () => S.choose(player, ["Ring it.", () => {
    close(); if (fight || !inChurch(player)) return; const next = new Fight(); fight = next; next.wake();
  }], ["Leave it be.", close]));
  return true;
}
function immune(event) { if (fight && event.npc === fight.osric && fight.immune) event.immune = true; }
function beforeDeath(event) { if (fight && event.npc === fight.osric && fight.survives()) event.preventDeath = true; }
function npcDied({ npc }) { if (fight && npc === fight.osric) fight.died(); }
/** Nobody loses anything to him: whoever falls in the church while he is up wakes in the chapel. */
const fell = (player) => Boolean(fight) && inChurch(player);
function keepItems(event) { if (fell(event.player)) event.shouldDrop = false; }
function playerDied(event) {
  if (!fell(event.player)) return;
  const { player } = event, { Skill } = S.core(), skills = player.getSkillManager();
  event.handled = true; player.moveTo(S.at(...CHAPEL));
  for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true);
  player.sendMessage("You wake on a bench in the chapel, soaked to the skin. Father Corwin has stopped halfway through a name.");
}
/** Each part of Saltmourn has its song; in the church and round the Siren everybody may join in. */
function areas() {
  const { Area, Boundary } = S.core(), box = (from, [x0, y0, x1, y1]) => new Boundary(from.x + x0, from.x + x1, from.y + y0, from.y + y1, 0);
  const make = (name, song, multi, boundary) => new (class extends Area { getName() { return name; } getMusicTrack() { return song; } isMulti() { return multi; } })([boundary]);
  return [make("The drowned church", SONG.church, true, box(S.BELOW, [0, 0, 33, 63])), make("The tide caves", SONG.caves, false, box(S.BELOW, [34, 0, 63, 63])), make("The Siren's rock", SONG.town, true, box(S.BASE, [88, 38, 112, 60])), make("Saltmourn", SONG.town, false, box(S.BASE, [32, 32, 159, 159]))];
}

module.exports = { START, TILES, DRY, SHELTER, BELL, WATER, behindPillar, ring, immune, beforeDeath, npcDied, keepItems, playerDied, areas, current };
