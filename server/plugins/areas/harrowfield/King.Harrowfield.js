"use strict";

/**
 * The Harvest King, fought in the open on the Threshing Ring by whoever is there. Grain on the Threshing stone wakes him.
 * He never leaves the middle, and everything he does is announced on the ground first:
 *   scythe   half the ring on the side he looks at, three ticks after it is marked: stand behind him (low on health, the
 *            other half follows)
 *   furrows  wheat like knives in every other pair of rows, then in the rows between
 *   crows    three at everybody, stopped by Protect from Missiles
 *   straw    at two thirds and one third he kneels, out of reach, while straw men walk to him; each that arrives heals him
 */
const S = require("./Shared.Harrowfield");
const Moves = require("../people/Moves.People");
const { NPC } = S;

const MIDDLE = [46, 76], RADIUS = 9.4, NEAR = 13, SWEEP = 6.4, PACE = 6, PACE_LOW = 5, LOW = 0.25;
const HITPOINTS = 420, PER_EXTRA_PLAYER = 0.6, DEFENCE = 150, BONUSES = [30, 45, 10, 40, 40];
const DAMAGE = { SCYTHE: [16, 29], WHEAT: [12, 22], CROW: [5, 11] };
const STRAW = { AT: [2 / 3, 1 / 3], HITPOINTS: 22, HEAL: 28, STEP: 2, LIMIT: 60 };
const ALONE = 25;                                             // ticks he waits with nobody there
const SONG = 2;                                               // Autumn Voyage
const TILES = [];
for (let dx = -10; dx <= 10; dx++) for (let dy = -10; dy <= 10; dy++) if (Math.hypot(dx, dy) <= RADIUS && Math.max(Math.abs(dx), Math.abs(dy)) > 1) TILES.push({ dx, dy });

const found = new Map();
function named(kind, name) {
  const key = `${kind}:${name}`, { CacheDefinitions } = S.core();
  if (!found.has(key)) { const id = kind === "seq" ? CacheDefinitions.getSeqId(name) : CacheDefinitions.getCustomSpotanimId(name); if (id === null || id === undefined) throw new Error(`[Harrowfield] no ${kind} named ${name}: run forge/harrowfield/install.cjs`); found.set(key, id); }
  return found.get(key);
}
const roll = ([min, max]) => S.random(min, max);
const spot = ({ dx, dy }) => S.world(MIDDLE[0] + dx, MIDDLE[1] + dy);
const place = (tile) => S.at(MIDDLE[0] + tile.dx, MIDDLE[1] + tile.dy);
function whereIs(entity) { const l = entity.getLocation(); return { dx: l.getX() - S.BASE.x - MIDDLE[0], dy: l.getY() - S.BASE.y - MIDDLE[1], z: l.getZ() }; }

let fight = null;                                             // there is one ring, and one king
const current = () => fight;
const inRing = (player) => { const { dx, dy, z } = whereIs(player); return z === 0 && Math.hypot(dx, dy) <= NEAR; };

class Fight {
  constructor() { this.clock = 0; this.queue = []; this.stage = 0; this.turn = 0; this.alone = 0; this.next = Infinity; this.immune = true; this.straw = new Map(); this.shown = new Set(); }
  get players() { return [...S.core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && inRing(p) && p.getHitpoints() > 0 && !S.watching(p)); }
  in(ticks, fn) { this.queue.push({ at: this.clock + ticks, fn }); }

  // ---------------------------------------------------------------- seen and heard
  graphic(name, tile, { delay = 0, height = 0 } = {}) { const { Graphic } = S.core(); for (const p of this.watchers) p.getPacketSender().sendGraphic(Object.assign(new Graphic(named("fx", `harrowfield_${name}`)), { delay, height }), place(tile)); }
  get watchers() { return this.seen ??= this.players; }
  pose(name) { Moves.play(S.core(), this.king, name, () => named("seq", `library_harvest_${name}`)); }
  say(text) { this.king.forceChat(text); for (const p of this.players) p.sendMessage(`<col=b06a00>The Harvest King:</col> ${text}`); }
  tell(text) { for (const p of this.players) p.sendMessage(`<col=b06a00>${text}</col>`); }
  shake(amount) { for (const p of this.players) for (const slot of [0, 1, 2]) p.getPacketSender().sendCameraShake(slot, 0, amount, 40); if (amount) this.in(2, () => this.shake(0)); }
  bar() {
    const now = new Set(this.players), at = { current: this.king.getHitpoints(), maximum: this.maximum };
    for (const player of now) S.api().emitCustomEvent(this.shown.has(player) ? "boss-hud:update" : "boss-hud:show", { player, npcId: NPC.harvest_king, ...at });
    for (const player of this.shown) if (!now.has(player)) S.api().emitCustomEvent("boss-hud:hide", { player });
    this.shown = now;
  }

  // ---------------------------------------------------------------- the start and the end
  wake() {
    this.graphic("awaken", { dx: 0, dy: 0 }); this.shake(5); this.tell("The ground of the Threshing Ring heaves.");
    this.in(3, () => {
      const npc = this.king = S.api().spawnNpc({ id: NPC.harvest_king, ...spot({ dx: -1, dy: -1 }), wanderRadius: 0, unique: "harrowfield:king" });
      if (!npc) { this.end(); return; }
      npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep", "combat:no-regen"]) npc.setFlag(flag);
      this.maximum = Math.round(HITPOINTS * (1 + PER_EXTRA_PLAYER * (Math.max(1, this.players.length) - 1))); npc.setMaxHitpoints(this.maximum); npc.setHitpoints(this.maximum);
      npc.setCombatOverride({ stats: [1, 1, DEFENCE, 120, 1, 0, 0, 0, 0, 0, ...BONUSES, 0, 0, 0, 0, 0], maxHit: 0 }); npc.setDefenceLevel(DEFENCE); npc.setDefenceBonusOverrides(BONUSES);
      this.pose("invoke"); this.in(1, () => this.say("WHO CALLS THE HARVEST EARLY?")); this.in(4, () => { this.immune = false; this.next = this.clock + 2; });
    });
    const { Task, TaskManager } = S.core(), self = this;
    this.task = new (class extends Task { constructor() { super(1, self, false); } execute() { try { self.tick(); } catch (error) { console.error("[Harrowfield] the Harvest King's fight broke off", error); self.end(); } } })(); TaskManager.submit(this.task);
  }
  end() {
    if (this.over) return; this.over = true; this.task?.stop(); if (fight === this) fight = null;
    for (const player of this.shown) { S.api().emitCustomEvent("boss-hud:hide", { player }); for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, 0, 40); }
    for (const npc of this.straw.keys()) S.api().removeNpc(npc); this.straw.clear();
    if (this.king && !this.won) S.api().removeNpc(this.king);
  }
  /** He dies the way every creature does, and drops as one; the ring is free again. */
  died() { if (this.won) return; this.won = true; this.tell("The straw goes out of him like a breath. The harvest is yours this year."); this.end(); }

  // ---------------------------------------------------------------- what lands
  hurt(player, amount) { const { HitDamage, HitMask } = S.core(); if (amount > 0 && player.getHitpoints() > 0) player.addTickHit(player.decrementHealth(new HitDamage(Math.trunc(amount), HitMask.RED))); }
  /** Marks tiles, and hits whoever is still on one three ticks later. */
  strike(tiles, damage, effect, from = null) {
    for (const t of tiles) this.graphic("mark", t);
    const hit = new Set(tiles.map((t) => `${t.dx},${t.dy}`));
    this.in(3, () => {
      for (const t of tiles) this.graphic(effect, t, { delay: from ? Math.min(20, Math.round(3 * Math.hypot(t.dx, t.dy))) : 0 });
      for (const player of this.players) { const { dx, dy } = whereIs(player); if (hit.has(`${dx},${dy}`)) this.hurt(player, roll(damage)); }
    });
  }
  scythe(back = false) {
    const target = S.pick(this.players), to = target ? whereIs(target) : { dx: 0, dy: -1 }, long = Math.hypot(to.dx, to.dy) || 1, sign = back ? -1 : 1, way = back ? this.way : [to.dx / long, to.dy / long];
    this.way = way; const [wx, wy] = [way[0] * sign, way[1] * sign];
    this.king.setFaceAngle(Math.round(((Math.atan2(wx, wy) * 180 / Math.PI + 360) % 360 - 180) / 360 * 2048), false);
    this.strike(TILES.filter((t) => Math.hypot(t.dx, t.dy) <= SWEEP && t.dx * wx + t.dy * wy > 0.35), DAMAGE.SCYTHE, "chaff", true);
    this.in(1, () => this.pose("swing"));
    if (!back && this.king.getHitpoints() <= this.maximum * LOW) { this.in(3, () => this.scythe(true)); return PACE_LOW + 3; }
    return this.pace;
  }
  furrows() {
    const across = Math.random() < 0.5, off = S.random(0, 1), row = (t) => (((across ? t.dy : t.dx) + 20) >> 1) & 1;
    this.pose("slam"); this.shake(3);
    this.strike(TILES.filter((t) => row(t) === off), DAMAGE.WHEAT, "reap"); this.in(3, () => this.strike(TILES.filter((t) => row(t) !== off), DAMAGE.WHEAT, "reap"));
    return this.pace + 3;
  }
  crows() {
    this.pose("invoke"); if (!this.cawed) { this.cawed = true; this.say("Come, my gleaners."); }
    for (let k = 0; k < 3; k++) this.in(1 + k, () => { for (const player of this.players) this.crow(player); });
    return this.pace + 1;
  }
  crow(player) {
    const { Projectile, PrayerHandler } = S.core(), from = Projectile.centreOf(this.king);
    new Projectile(from, Projectile.centreOf(player), player, named("fx", "harrowfield_crow"), 0, 55, 90, 30, null).withAngle(10).sendProjectile();
    this.in(2, () => { if (!inRing(player) || player.getHitpoints() <= 0) return; this.graphic("feathers", whereIs(player)); if (!PrayerHandler.isActivated(player, PrayerHandler.PROTECT_FROM_MISSILES)) this.hurt(player, roll(DAMAGE.CROW)); });
  }

  // ---------------------------------------------------------------- the straw men
  kneel() {
    this.stage++; this.immune = true; this.queue = []; this.kneeling = this.clock; this.pose("cast"); this.graphic("mend", { dx: 0, dy: 0 });
    this.say(this.stage === 1 ? "I am tired. Bring me what is mine." : "MORE. BRING ME ALL OF IT."); this.tell("Straw men get up out of the wheat. Don't let them reach him!");
    const many = 2 + this.stage + Math.min(3, this.players.length - 1), turn = Math.random() * 360;
    for (let k = 0; k < many; k++) {
      const a = (turn + 360 * k / many) * Math.PI / 180, tile = { dx: Math.round(8 * Math.sin(a)), dy: Math.round(8 * Math.cos(a)) }, npc = S.api().spawnNpc({ id: NPC.straw_man, ...spot(tile), wanderRadius: 0 });
      if (!npc) continue;
      npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); npc.setCrawling(true); for (const flag of ["combat:no-retaliate", "movement:walk-through-entities"]) npc.setFlag(flag); npc.setMaxHitpoints(STRAW.HITPOINTS); npc.setHitpoints(STRAW.HITPOINTS); npc.setDefenceLevel(20);
      this.straw.set(npc, this.clock + 3 + k); this.graphic("reap", tile);
    }
    this.next = Infinity;
  }
  walkStraw() {
    for (const [npc, when] of this.straw) {
      if (npc.getHitpoints() <= 0 || npc.isDying?.()) { this.straw.delete(npc); continue; }
      if (this.clock < when) continue;
      const { dx, dy } = whereIs(npc);
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= 2) { this.straw.delete(npc); S.api().removeNpc(npc); this.graphic("chaff", { dx, dy }); this.graphic("mend", { dx: 0, dy: 0 }); this.king.setHitpoints(Math.min(this.maximum, this.king.getHitpoints() + STRAW.HEAL)); this.tell("A straw man walks into him, and he is whole again there."); continue; }
      const here = `${dx},${dy}`, stuck = npc.__harrowfieldAt === here, step = [Math.abs(dx) > 1 ? -Math.sign(dx) : 0, Math.abs(dy) > 1 ? -Math.sign(dy) : 0];
      npc.__harrowfieldAt = here;                              // the Threshing stone is in the way: round it
      npc.getMovementQueue().walkStep(...(stuck ? (Math.abs(dy) >= Math.abs(dx) ? [dx < 0 ? -1 : 1, 0] : [0, dy < 0 ? -1 : 1]) : step)); this.straw.set(npc, this.clock + STRAW.STEP);
    }
    if (this.straw.size && this.clock - this.kneeling < STRAW.LIMIT) return;
    for (const npc of this.straw.keys()) S.api().removeNpc(npc); this.straw.clear();
    this.kneeling = null; this.immune = false; this.say("Enough. Stand still for the reaping."); this.next = this.clock + 3;
  }

  // ---------------------------------------------------------------- the clock
  get pace() { return this.king.getHitpoints() <= this.maximum * LOW ? PACE_LOW : PACE; }
  /** A blow that would take him past a kneeling only brings him to it. */
  survives() { if (this.stage >= STRAW.AT.length) return false; this.king.setHitpoints(Math.max(1, Math.round(this.maximum * STRAW.AT[this.stage]))); return true; }
  tick() {
    if (this.over) return; this.clock++; this.seen = null;
    const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock);
    for (const e of due) { if (this.over) return; e.fn(); }
    if (!this.king || this.over || this.king.getHitpoints() <= 0) return;
    this.bar();
    if (!this.players.length) { if (++this.alone > ALONE) this.end(); return; }
    this.alone = 0;
    if (this.kneeling) { this.walkStraw(); return; }
    if (this.immune) return;
    if (this.stage < STRAW.AT.length && this.king.getHitpoints() <= this.maximum * STRAW.AT[this.stage]) { this.kneel(); return; }
    if (this.clock < this.next) return;
    const order = ["scythe", "crows", "scythe", "furrows"]; this.next = this.clock + this[order[this.turn++ % order.length]]();
  }
}

/** Offer on the Threshing stone. */
function offer(event) {
  if (!S.ours(event, "throne_ring")) return false;
  const { player } = event, GRAIN = 1947;
  if (fight) { player.sendMessage("He is already awake."); return true; }
  if (!player.getInventory().containsNumber(GRAIN)) { S.say(player, [["box", "The bowl in the stone is stained dark. It wants grain. There is ripe wheat in the fields all round you."]]); return true; }
  S.say(player, [["box", "The wind drops. If you put the grain in the bowl, he will come."]], () => S.choose(player, ["Offer the grain.", () => {
    player.getPacketSender().sendInterfaceRemoval(); if (fight || !player.getInventory().containsNumber(GRAIN)) return;
    player.getInventory().deleteNumber(GRAIN, 1); const next = new Fight(); next.wake(); fight = next;
  }], ["Leave him to sleep.", () => player.getPacketSender().sendInterfaceRemoval()]));
  return true;
}
function immune(event) { if (fight && event.npc === fight.king && fight.immune) event.immune = true; }
function beforeDeath(event) { if (fight && event.npc === fight.king && fight.survives()) event.preventDeath = true; }
function npcDied({ npc }) { if (fight && npc === fight.king) fight.died(); }
/** He keeps nothing: whoever falls in the ring wakes up in the church with their things. */
const fell = (player) => Boolean(fight) && inRing(player);
function keepItems(event) { if (fell(event.player)) event.shouldDrop = false; }
function playerDied(event) {
  if (!fell(event.player)) return;
  const { player } = event, { Skill } = S.core(), skills = player.getSkillManager();
  event.handled = true; player.moveTo(S.at(107, 72));
  for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true);
  player.sendMessage("You wake on the church floor, with straw in your hair.");
}
/** The whole village has its song; the ring lets everybody join in. */
function areas() {
  const { Area, Boundary } = S.core(), a = S.world(32, 32), b = S.world(159, 159), low = S.world(MIDDLE[0] - NEAR, MIDDLE[1] - NEAR), high = S.world(MIDDLE[0] + NEAR, MIDDLE[1] + NEAR);
  class Village extends Area { getName() { return "Harrowfield"; } getMusicTrack() { return SONG; } isMulti() { return false; } }
  class Ring extends Area { getName() { return "The Threshing Ring"; } getMusicTrack() { return SONG; } isMulti() { return true; } }
  return [new Ring([new Boundary(low.x, high.x, low.y, high.y, 0)]), new Village([new Boundary(a.x, b.x, a.y, b.y, 0)])];
}

module.exports = { named, MIDDLE, TILES, offer, immune, beforeDeath, npcDied, keepItems, playerDied, areas, current };
