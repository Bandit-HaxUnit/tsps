"use strict";

/**
 * One heist, from the pavement to the cart: an instance of the casino without its doors, in which this hangs the doors, sets the
 * guards walking and lets the crew in. Rules.GildedClaw.js says what everything costs. Nobody's own things are ever at stake: what
 * is carried out is bags of the casino's, which exist only here, and whoever leaves in any way at all stands on the Strip again.
 */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");
const Guards = require("./Guards.GildedClaw");
const { Mate } = require("./Crew.GildedClaw");
const Hud = require("./Hud.GildedClaw");
const Goods = require("./Goods.GildedClaw");
const Speak = require("./Speak.GildedClaw");
const GEAR = { shoes: 50775, key: 50776, sack: 50777 };

const heists = new Set(), of = (player) => [...heists].find((h) => h.players.includes(player)) ?? null;
const SONG = { calm: 157, hunt: 65 }, COOL = 5, BAG = 3, OUTSIDE_AFTER = 2, SMOKE = 3, FRIENDLY_KITCHEN = 110, HEAR = 4;
const DOOR_NAMES = { kitchen: "kitchen door", stagedoor: "stage door", dock: "loading dock", kitchen_in: "kitchen's inner door", west: "door to the gaming floor", teller: "tellers' door", counting: "counting room", laundry: "laundry", laundry_in: "laundry's back door", wing: "door to the stage", bar: "door to the bar", east: "door to the gaming floor", dock_in: "dock's inner door", guards: "guards' room", office: "Mr. Vermeil's office", rollers: "velvet door", rollers_back: "high rollers' back door", vaults_west: "vault stairs", vaults_east: "vault stairs", archive: "archive", boiler: "boiler room", vault: "vault door" };
const TARGETS = { safe: { shut: "safe", open: "safe_open", tile: [63, 108], size: [1, 1], kind: "safe" }, strongbox: { shut: "strongbox", open: "strongbox_open", tile: [126, 132], size: [2, 1], kind: "strongbox" }, hoard: { shut: null, open: "hoard_big", tile: [92, 140], size: [7, 7] } };
const WAY_DOOR = { front: "front", kitchen: "kitchen", stage: "stagedoor", dock: "dock" }, FRONTS = Object.values(WAY_DOOR);
/** What this can't do itself: the fight, and what comes after (set by GildedClaw.plugin.js). */
const hooks = { full: null, over: () => {}, start: () => {} };

let AreaClass = null;
function areaClass() {
  if (AreaClass) return AreaClass; const { PrivateArea, Boundary } = S.core();
  AreaClass = class GildedClawHeist extends PrivateArea {
    constructor(heist) { super([new Boundary(S.JOB.x, S.JOB.x + 191, S.JOB.y, S.JOB.y + 191, 0)]); this.heist = heist; }
    getName() { return "The Gilded Claw"; }
    isMulti() { return true; }
    allowSummonPet() { return false; }
    /** Drawn as an instance, so that the next crew doesn't find the last one's doors in their client. */
    identityInstanceRegions() { const out = []; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) out.push((((S.JOB.x >> 6) + x) << 8) | ((S.JOB.y >> 6) + y)); return out; }
    getMusicTrack() { return this.heist.hunting || this.heist.fight ? SONG.hunt : SONG.calm; }
    canAttack(attacker, target) { return attacker?.isNpc?.() ? false : target?.isPlayer?.() ? false : null; }
    postLeave(mobile, logout) { this.remove(mobile); if (mobile.isPlayer?.()) this.heist.left(mobile.getAsPlayer(), logout); }
  };
  return AreaClass;
}

class Heist {
  /** plan: { job, wayIn, wayOut, seed, clues: [names], crew: [three roles] }; players: [{ player, role }], the first of them the leader ("you"). */
  constructor(plan, players) {
    Object.assign(this, { plan, job: plan.job, night: R.night(plan.seed, plan.job), clues: new Set(plan.clues ?? []), clock: 0, alarm: 0, why: "", hunting: false, seenEver: false, dark: 0, tour: 0, keys: 0, over: false, queue: [], trail: [], moved: 0, players: [], mind: new Map(), out: [], objects: new Map(), held: new Map(), smokes: [], cool: new Map(), events: [], asked: new Map(), pace: 0 });
    this.area = new (areaClass())(this); this.spec = R.JOBS[plan.job]; this.target = TARGETS[this.spec.target]; this.left_ = this.spec.bags; this.opened = !this.target.shut; this.code = this.night.code; this.friends = players.filter((p) => p.role !== "you").map((p) => p.role);
    this.doors = new Map(Object.keys(R.PLACE.doors).map((k) => [k, "shut"])); this.doors.set("vault", "shut"); this.wards = plan.job === 2;
    this.put("chandelier", "chandelier", 94, 104); for (const k of this.doors.keys()) this.hang(k); if (this.target.shut) this.put("target", this.target.shut, ...this.target.tile);
    const start = R.WAYS_IN[plan.wayIn].at; this.start = start; players.forEach(({ player, role }, k) => this.join(player, role, [start[0] + (k % 2), start[1] + (k >> 1)]));
    if (players.some(({ player }) => Goods.packed(player, GEAR.key))) this.keys = 1; this.trail = [[...start]]; this.mates = plan.crew.filter((who) => !this.friends.includes(who)).map((who, k) => new Mate(this, who, [start[0] - (k % 2), start[1] - 1 + k])); this.guards = Guards.post(this); this.people();
    heists.add(this); const { Task, TaskManager } = S.core(), self = this;
    this.task = new (class extends Task { constructor() { super(1, self, false); } execute() { try { self.tick(); } catch (error) { console.error("[Gilded Claw] a heist broke off", error); self.end("broken"); } } })(); TaskManager.submit(this.task); hooks.start(this);
  }

  // ---------------------------------------------------------------- the place
  make(key, x, y) {
    const l = S.jobAt(x, y), npc = S.api().spawnNpc({ id: S.NPC[key], x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); npc.__skipDefaultRespawn = true; npc.setScriptedMovement(true); for (const flag of ["combat:no-retaliate", "interaction:keep", "movement:walk-through-entities"]) npc.setFlag(flag); this.area.add(npc); return npc;
  }
  unmake(npc) { if (!npc) return; this.area.detach(npc); S.api().removeNpc(npc); }
  put(key, name, x, y, type = 10, face = 0) { this.take(key); const { GameObject, ObjectManager } = S.core(), o = new GameObject(S.LOC[name], S.jobAt(x, y), type, face, this.area); ObjectManager.register(o, true); this.objects.set(key, o); return o; }
  take(key) { const o = this.objects.get(key); if (o) { S.core().ObjectManager.deregister(o, true); this.objects.delete(key); } }
  doorSpec(key) { return key === "vault" ? [R.PLACE.vault.x, R.PLACE.vault.y, 3, "vaultdoor", "vaults", "hoard"] : R.PLACE.doors[key]; }
  hang(key) { const [x, y, side, what] = this.doorSpec(key), state = this.doors.get(key); if (key === "vault") return this.put(key, state === "shut" ? "vaultdoor" : "vaultdoor_open", x, y); return this.put(key, state === "shut" ? what : state === "blown" ? "door_blown" : "door_open", x, y, 0, side); }
  isOpen(key) { return this.doors.get(key) !== "shut"; }
  isHeld(key) { return (this.held.get(key) ?? 0) > this.clock; }
  openDoor(key, how) { this.doors.set(key, how === "fizzwick" || how === "dunstan" ? "blown" : "open"); this.hang(key); const [x, y] = this.doorSpec(key); E.graphic(this.players, how === "fizzwick" ? "bang" : "spark", S.jobAt(x, y)); E.sound(this.players, how === "fizzwick" ? 1487 : 62); }
  /** The tiles on both sides of a door, from the side somebody is on. */
  sides(key, room) {
    if (key === "front") return { near: [95, room === "outside" ? 83 : 84], far: [95, room === "outside" ? 84 : 83] }; const [x, y, side, , a] = this.doorSpec(key); if (key === "vault") { const n = [x + 1, y - 1], s = [x + 1, y + 1]; return room === "vaults" ? { near: n, far: s } : { near: s, far: n }; }
    const mine = [x, y], other = [x + [-1, 0, 1, 0][side], y + [0, 1, 0, -1][side]], here = R.hall(R.roomAt(...mine)) === R.hall(room); void a; return here ? { near: mine, far: other } : { near: other, far: mine };
  }
  /** Nothing in the way of light between two tiles. */
  clear(a, b) { const p = this.players[0] ?? this.guards?.[0]?.npc; return Boolean(p) && S.core().RegionManager.canProjectileAttackReturn(S.jobAt(...a), S.jobAt(...b), 1, this.area); }
  people() { this.crowd = [["gc_dealer", 85, 110, [85, 107]], ["gc_dealer2", 106, 110, [106, 107]], ["gc_guest0", 84, 107, [84, 108]], ["gc_guest1", 107, 107, [107, 108]], ["gc_guest4", 99, 116, [99, 113]], ["gc_teller", 74, 105, [77, 105]]].map(([key, x, y, look]) => { const npc = this.make(key, x, y); npc.setPositionToFace(S.jobAt(...look)); return npc; }); }

  // ---------------------------------------------------------------- the crew
  get leader() { return this.players[0] ?? null; }
  role(player) { return this.mind.get(player)?.role ?? null; }
  bagsOf(player) { return this.mind.get(player)?.bags ?? 0; }
  tileOf(player) { return S.jobLocal(player.getLocation()); }
  roomOf(player) { const t = this.tileOf(player); return t ? R.roomAt(...t) : "outside"; }
  inside() { return this.players.filter((p) => p.isRegistered?.() !== false && this.roomOf(p) !== "outside"); }
  join(player, role, tile) { this.players.push(player); this.mind.set(player, { role, bags: 0, seen: 0, been: false, gone: 0 }); this.area.enter(player); player.getMovementQueue().reset(); player.moveTo(S.jobAt(...tile)); }
  hidden(player) { const t = this.tileOf(player); return !t || this.smokes.some((s) => s.until > this.clock && S.apart(s.at, t) <= SMOKE); }
  /** Whether somebody may be where they are, as far as the guards know. */
  welcome(player) {
    const room = this.roomOf(player), hall = R.hall(room); if (room === "outside") return true; if (this.hunting) return false; if (this.mind.get(player)?.guise > this.clock && !this.bagsOf(player)) return true; if (this.bagsOf(player) > (hall === "hall" ? 1 : 0)) return false; if (this.tour > this.clock && !["counting", "hoard", "guards"].includes(room)) return true;
    if (hall === "hall" && room !== "stage") return this.role(player) !== "marlow"; return room === "kitchen" && this.plan.wayIn === "kitchen" && this.clock < FRIENDLY_KITCHEN && !this.inspector;
  }

  // ---------------------------------------------------------------- the alarm
  add(amount, why) {
    if (this.over || this.fight || !amount) return; if (amount > 0 && this.muffled) amount *= .7; const was = R.stageOf(this.alarm, this.hunting); this.alarm = Math.max(0, Math.min(100, this.alarm + amount)); if (amount > 0) { this.why = why; this.lastNoise = this.clock; this.events.push([this.clock, Math.round(this.alarm), why]); }
    if (this.alarm >= R.ALARM.HUNT) this.hunting = true; else if (this.alarm < R.ALARM.CALM) this.hunting = false; const now = R.stageOf(this.alarm, this.hunting); if (now === was) return;
    if (now === "wary" && was === "calm") this.tellAll("The guards are uneasy. They'll look twice from now on."); if (now === "calm") this.tellAll("The guards have settled down again.");
    if (now === "hunt") { this.tellAll("The bell is ringing! The guards are coming for you. Get out of their sight until it dies down, or get out."); for (const p of this.players) { E.wear(p, "ding"); p.updateMusic?.(); } E.sound(this.players, 3813); }
    if (now === "full") this.full("alarm");
  }
  full(cause) { this.why = "Everybody in the building knows"; if (hooks.full) hooks.full(this, cause); else for (const p of [...this.players]) this.caught(p); }
  tellAll(text) { for (const p of this.players) S.tell(p, text); }
  /** A noise: whoever is near comes to look, through one door if it was loud. */
  hear(tile, noise = 0) { const room = R.roomAt(...tile); for (const g of this.guards) { const way = R.route(g.room, room, (k) => this.isHeld(k)); if (S.apart(g.tile, tile) <= 12 && way && way.length <= (noise >= 5 ? 1 : 0)) g.check(tile); } }
  watch(player) {
    const m = this.mind.get(player), tile = this.tileOf(player), from = m.at ?? tile, steps = tile ? S.apart(from, tile) : 0; m.at = tile; if (!tile || this.hunting) return; if (this.asked.has(player) || this.welcome(player) || this.hidden(player)) { m.seen = 0; return; }
    if (steps >= 2 && !Goods.worn(player, GEAR.shoes)) this.running(tile); const half = steps === 2 ? [Math.round((from[0] + tile[0]) / 2), Math.round((from[1] + tile[1]) / 2)] : null;
    const by = this.guards.filter((g) => g.sees(tile) || (half && g.sees(half))); if (!by.length) { if (this.clock % 3 === 0 && m.seen > 0) m.seen--; return; }
    m.seen++; const g = by[0], place = Guards.where(this.roomOf(player)), late = (S.apart(g.tile, tile) <= Guards.CLOSE ? Guards.NOTICE - 1 : Guards.NOTICE) + (this.clues.has("patrol") ? 1 : 0) + (Goods.worn(player, GEAR.shoes) ? 1 : 0); g.stare(tile); const bags = this.bagsOf(player) > 0;
    if (m.seen === 1) { g.shout(g.kind === "guest" ? "I say!" : S.pick(["Hm?", "Who's there?", "Hello?"])); S.tell(player, `${g.kind === "guest" ? "One of the players has" : "A guard has"} noticed you ${place}. Get out of sight!`); return; }
    if (m.seen < late) return; this.seenEver = true; if (!m.known || (m.seen - late) % 2 === 0) { const first = !m.known; m.known = true; this.add((first ? 9 : 4) + (bags ? 3 : 0), bags ? `Seen with a bag ${place}` : `Seen ${place}`); g.check(tile); }
  }

  /** Somebody runs where they shouldn't be: whoever is close looks round. */
  running(tile) { if (this.clock < (this.steps ?? 0)) return; const g = this.guards.find((x) => x.kind === "guard" && x.state === "walk" && S.apart(x.tile, tile) <= HEAR && !x.sees(tile) && this.clear(x.tile, tile)); if (!g) return; this.steps = this.clock + 6; g.shout("Who's running?"); g.stare(tile); }
  /** And the crew: they may be where you may, and are seen as you are. They duck of their own accord; it takes longer to be sure of them. */
  passes(mate) { const room = R.roomAt(...mate.tile), hall = R.hall(room), lead = this.leader, led = this.mind.get(lead); if (room === "outside") return true; if (led?.guise > this.clock && !mate.bags) return true; if (this.tour > this.clock && !["counting", "hoard", "guards"].includes(room)) return true; if (mate.bags) return false; return hall === "hall" && room !== "stage" ? true : room === "kitchen" && this.plan.wayIn === "kitchen" && this.clock < FRIENDLY_KITCHEN && !this.inspector; }
  spot(mate) {
    if (this.hunting) return; const t = mate.tile; if (this.passes(mate) || this.smokes.some((s) => s.until > this.clock && S.apart(s.at, t) <= SMOKE)) { mate.seen = 0; return; } const g = this.guards.find((x) => x.kind !== "guest" && x.sees(t)); if (!g) { if (mate.seen > 0 && this.clock % 2 === 0) mate.seen--; return; }
    mate.seen++; const name = R.ROLES[mate.who].name; g.stare(t); if (mate.seen === 1) { g.shout("Hm?"); mate.npc.forceChat(mate.who === "biscuit" ? "Eep?" : "Uh-oh."); this.tellAll(`A guard has noticed ${name}.`); return; }
    // It counts once in a while for each of them, and never so much that it brings the guards running: that takes you.
    if (mate.seen >= Guards.NOTICE + 2 && this.clock >= (this.told ?? 0) && this.clock >= (mate.told ?? 0)) { this.told = this.clock + 5; mate.told = this.clock + 15; this.seenEver = true; this.add(Math.max(0, Math.min(mate.bags ? 6 : 4, R.ALARM.HUNT - 6 - this.alarm)), `A guard saw ${name}`); }
  }
  /** Whether a guard's light is on a tile. */
  litAt(tile) { return this.guards.some((g) => g.kind !== "guest" && g.sees(tile)); }
  /** Away from somebody who had a question. */
  bolt(player, g, why) { this.seenEver = true; this.add(this.bagsOf(player) ? 25 : 15, why); this.in(2, () => { if (!this.over && this.players.includes(player)) g.check(this.tileOf(player)); }); }
  speak(player, npc) { Speak.speak(this, player, npc); }

  // ---------------------------------------------------------------- what is done
  /** Work somebody does themselves: they stand still for it. */
  labour(player, ticks, say, run, seq = 881) { const m = this.mind.get(player), t = this.tileOf(player); player.getMovementQueue().reset(); m.work = { at: t, until: this.clock + ticks, from: this.clock, ticks, run, seq }; E.act(player, seq); if (say) player.sendMessage(say); }
  labours(player) {
    const m = this.mind.get(player), w = m.work; if (!w) return; if (S.apart(this.tileOf(player), w.at) > 0) { m.work = null; E.act(player, -1); player.sendMessage("You stop what you were doing."); return; }
    if ((this.clock - w.from) % 4 === 0) E.act(player, w.seq); if (this.clock >= w.until) { m.work = null; E.act(player, -1); w.run(); }
  }
  /** Asks who should see to something, and has them do it. face: the tile it is on. */
  tackle(player, kind, face, done, title) {
    const known = { code: this.clues.has("code") && this.code === this.night.code, safe: this.clues.has("combination"), vault: this.clues.has("wheels") }[kind], at = this.tileOf(player), role = this.role(player), free = this.mates.filter((m) => !m.busy).map((m) => m.who), mine = role !== "you" ? [role] : [];
    let ways = R.waysOf(kind, [...free, ...mine], { known, keys: this.keys > 0 }); if (ways.some((w) => w.known || w.key)) ways = ways.filter((w) => w.known || w.key || w.who !== "you"); if (mine.length && R.WAYS[kind][role]) ways = ways.filter((w) => w.who !== "you" || w.known || w.key);
    const secs = (t) => `${Math.max(1, Math.round(t * .6))} s`, loud = (n) => (n >= 15 ? "loud" : n >= 5 ? "heard" : n ? "nearly quiet" : "quiet");
    const run = (w) => { if (this.over || !this.players.includes(player)) return; const noise = () => { if (w.noise) { this.add(w.noise, `${w.who === "you" || w.who === role ? "Somebody" : R.ROLES[w.who].name} made a noise at the ${title}`); this.hear(face, w.noise); } if (w.key) this.keys--; }, finish = () => { if (this.over) return; noise(); done(w.who === "you" && role !== "you" ? role : w.who, w); };
      if (w.who === "you" || w.who === role) { if (S.apart(this.tileOf(player), at) > 1) return; this.labour(player, w.ticks, `You ${w.who === "you" ? w.how : "set to work"}.`, finish); } else { const mate = this.mates.find((m) => m.who === w.who); if (mate && !mate.busy) mate.send({ at, face, ticks: w.ticks, run: finish }); } };
    S.choose(player, `The ${title}`, ...ways.slice(0, 5).map((w) => [`${w.who === "you" ? "You" : w.who === role ? "You" : R.ROLES[w.who].name}: ${w.how.replace(/^(\w+)/, (v) => v)} (${secs(w.ticks)}, ${loud(w.noise)})`, () => run(w)]));
  }
  door(player, key) {
    if (this.isOpen(key)) return; if (this.fight) { player.sendMessage("He's had it locked. The front door is open: he isn't a monster."); return; } const [x, y, , what] = this.doorSpec(key), room = this.roomOf(player), side = this.sides(key, room), title = DOOR_NAMES[key]; if (S.apart(this.tileOf(player), [x, y]) > 2) return;
    if (this.isHeld(key)) { player.sendMessage("Dunstan is leaning against it."); return; }
    if (what === "door_staff") { this.openDoor(key, "you"); return; } if (what === "door_guest") { if (!this.guards.some((g) => g.kind === "guard" && g.sees(this.tileOf(player)))) this.openDoor(key, "you"); else player.sendMessage("Not while a guard's looking: you haven't been invited."); return; }
    if (what === "vaultdoor" && this.wards) { S.say(player, [["box", "The door hums. There's a red light over it, and the light's looking at you. The wards have to go off first: there's a box of switches in the boiler room."]]); return; }
    if (what === "door_code" && this.dark > this.clock) { player.sendMessage("The lock is dead: there isn't any power. It swings open."); this.openDoor(key, "you"); return; }
    this.tackle(player, what === "door_lock" ? "lock" : what === "door_code" ? "code" : "vault", side.far, (who) => { if (!this.isOpen(key)) this.openDoor(key, who); }, title);
  }
  listen(player, key) {
    const [, , , , a, b] = this.doorSpec(key), here = R.hall(this.roomOf(player)), there = R.hall(a) === here ? b : a, near = this.guards.filter((g) => !g.off && R.hall(g.room) === R.hall(there)); this.labour(player, 2, "You put your ear to the door.", () => {
      const tile = this.tileOf(player), d = near.map((g) => S.apart(g.tile, tile)).sort((x, y) => x - y)[0]; player.sendMessage(d === undefined ? "Nothing. There's nobody in there." : d <= 4 ? "Footsteps, right behind the door. Wait!" : "Footsteps, a good way off."); }, 832);
  }
  crack(player) {
    if (this.opened) return; this.tackle(player, this.target.kind, this.target.tile, (who) => { if (this.opened) return; this.opened = true; this.put("target", this.target.open, ...this.target.tile); E.graphic(this.players, who === "fizzwick" ? "bang" : "spark", S.jobAt(...this.target.tile)); this.tellAll(`It's open. There are ${this.left_} bags in there. The more you carry, the slower you go.`); }, this.spec.target === "safe" ? "cashier's safe" : "strongbox");
  }
  /** Bags, one after another, for as long as you stand there; whoever is with you fills their arms too. */
  load(player) {
    if (!this.opened) return; const m = this.mind.get(player), most = this.carry(player); if (!this.left_) { player.sendMessage("It's empty. Somebody has been robbed."); return; } if (m.bags >= most && !this.mates.some((x) => x.bags < R.carries(x.who))) { player.sendMessage("Nobody can carry any more."); return; }
    this.labour(player, BAG, null, () => {
      if (this.left_ && m.bags < most) { m.bags++; this.left_--; E.wear(player, "loot"); E.sound([player], 2582); this.weigh(player); }
      for (const mate of this.mates) if (this.left_ && !mate.busy && mate.bags < R.carries(mate.who) && S.apart(mate.tile, this.tileOf(player)) <= 6) { mate.bags++; this.left_--; E.act(mate.npc, 827); }
      if (this.left_ && (m.bags < most || this.mates.some((x) => x.bags < R.carries(x.who) && S.apart(x.tile, this.tileOf(player)) <= 6))) this.load(player); else player.sendMessage(this.left_ ? "That's all that you and yours can carry." : "That's all of it.");
    }, 827);
  }
  carry(player) { const role = this.role(player); return (role === "you" ? R.YOURS : Math.max(3, R.carries(role))) + (Goods.worn(player, GEAR.sack) ? 1 : 0); }
  weigh(player) { const heavy = this.bagsOf(player) >= R.HEAVY && this.role(player) !== "dunstan"; const m = this.mind.get(player); if (heavy && !m.heavy) player.sendMessage("That's heavy. You can only walk with it."); if (m) m.heavy = heavy; player.setWalkOnly("gildedclaw", heavy); }
  /** Puts bags down: they stay behind. */
  drop(player) { const m = this.mind.get(player); if (!m?.bags) return; m.bags--; this.lost = (this.lost ?? 0) + 1; this.weigh(player); player.sendMessage("You put a bag down. It hurts."); }

  // ---------------------------------------------------------------- what only one of them can do
  ready(who) { return Math.max(0, (this.cool.get(who) ?? 0) - this.clock); }
  /** who: a role, or "nerve" for the leader's own. Returns why not, or null. */
  ability(player, who) {
    const key = who === "nerve" ? "nerve" : R.ROLES[who]?.ability, a = R.ABILITIES[key]; if (!a || this.over || this.fight) return "Not now."; const self = this.role(player) === who, mate = this.mates.find((m) => m.who === who); if (who !== "nerve" && !self && !mate) return "Ask them yourself."; if (who === "nerve" && player !== this.leader) return "That's for whoever planned this.";
    const wait = this.ready(who); if (wait) return `Not again so soon: ${Math.ceil(wait * .6)} seconds.`; if (mate?.busy) return `${R.ROLES[who].name} is busy.`; const body = self || who === "nerve" ? player : mate.npc, at = S.jobLocal(body.getLocation()), room = R.hall(R.roomAt(...at)), here = this.tileOf(player);
    const guards = this.guards.filter((g) => S.apart(g.tile, at) <= 14 && (R.hall(g.room) === room || this.clear(g.tile, at))), nearest = this.guards.filter((g) => g.kind === "guard" && !g.off).sort((x, y) => S.apart(x.tile, at) - S.apart(y.tile, at))[0];
    if (key === "sing" && !guards.length) return "There's nobody here to look at her."; if (key === "charm" && (!nearest || S.apart(nearest.tile, at) > 9 || !this.clear(nearest.tile, at))) return "There's no guard near enough to talk to."; if (key === "fetch" && (!nearest || S.apart(nearest.tile, at) > 30)) return "There's no guard to steal from.";
    const door = key === "hold" ? [...this.doors.keys()].filter((k) => k !== "vault").map((k) => [k, S.apart(this.doorSpec(k), here)]).sort((x, y) => x[1] - y[1])[0] : null; if (key === "hold" && (!door || door[1] > 3)) return "Stand by a door first."; this.cool.set(who, this.clock + a.again + a.lasts); if (a.noise > 0) this.add(a.noise, key === "smoke" ? "Smoke, where there shouldn't be any" : "A door that won't open"); else if (a.noise < 0) this.add(a.noise);
    if (key === "nerve") { player.forceChat("Evening. Lovely place. Mind that carpet."); player.sendMessage("You straighten your collar and walk as if you were paid to be here."); }
    if (key === "sing") { body.forceChat("La la LAAAAA!"); E.wear(body, "notes"); E.act(body, 866); this.in(4, () => E.wear(body, "notes")); for (const g of guards) g.distract(a.lasts, at); this.tellAll("Celestine has begun. Everybody in the room is looking at her."); }
    if (key === "charm") { body.forceChat("Say, friend. Pick a card."); nearest.distract(a.lasts, at); nearest.shout("...go on, then."); }
    if (key === "smoke") { this.smokes.push({ at: here, until: this.clock + a.lasts }); E.graphic(this.players, "smoke", S.jobAt(...here)); this.in(8, () => E.graphic(this.players, "smoke", S.jobAt(...here))); body.forceChat("Nobody breathe in!"); this.tellAll("You can't see a thing. Neither can they."); }
    if (key === "hold") { this.held.set(door[0], this.clock + a.lasts); const [x, y] = this.sides(door[0], this.roomOf(player)).near; if (!self) { mate.halt(); mate.walk([x, y], true); mate.waiting = true; mate.post = [x, y]; mate.leans = this.clock + a.lasts; this.in(a.lasts, () => { mate.waiting = false; mate.says("follow"); }); } if (this.isOpen(door[0]) && this.doors.get(door[0]) !== "blown") { this.doors.set(door[0], "shut"); this.hang(door[0]); } this.tellAll(`Dunstan leans on the ${DOOR_NAMES[door[0]]}. Nobody's coming through that.`); }
    if (key === "keys" || key === "fetch") { const extra = key === "fetch" && this.guards && ["kitchen", "laundry"].includes(R.roomAt(...at)) ? 10 : 0, give = () => { this.keys++; this.tellAll(key === "keys" ? "Pip has filed a key that ought to fit. It opens one lock." : "Biscuit is back, with a ring of keys in his mouth. It opens one lock."); }; if (extra) this.tellAll("Biscuit has found the pastry. This will take a moment longer.");
      if (self) this.labour(player, 12 + extra, "You set to work.", give); else mate.send({ at: key === "keys" ? here : at, ticks: 12 + extra, run: give }); }
    return null;
  }

  // ---------------------------------------------------------------- what goes differently tonight
  surprise(key) {
    const spec = R.SURPRISES[key]; this.tellAll(spec.says); this.happened = [...(this.happened ?? []), key]; E.sound(this.players, 2390);
    if (key === "power") this.dark = this.clock + spec.lasts; if (key === "tour") { this.tour = this.clock + spec.lasts; const group = [["gc_hotel", 0], ["gc_guest4", 1], ["gc_guest5", 2], ["gc_guest1", 3]].map(([k, n]) => this.make(k, 72 - n, 96)); group[0].forceChat("And here we have a corridor!"); this.in(4, () => group.forEach((g, n) => { const to = S.jobAt(64 + n, 95); S.core().PathFinder.calculateWalkRoute(g, to.getX(), to.getY(), true); })); this.in(26, () => { group[0].forceChat("And here's the same corridor from the other end!"); group.forEach((g, n) => { const to = S.jobAt(74 - n, 96); S.core().PathFinder.calculateWalkRoute(g, to.getX(), to.getY(), true); }); }); this.in(spec.lasts, () => { group.forEach((g) => this.unmake(g)); this.tellAll("The tour has moved on. You're on your own again."); }); }
    if (key === "shift") { this.code = String(1000 + (Number(this.code) * 7 + 13) % 9000); for (const g of this.guards) if (g.kind === "guard") { g.route = [...g.route].reverse(); g.leg = 0; g.wait = 5; g.shout("Finally."); } }
    if (key === "inspector") { const npc = this.make("gc_inspector", 70, 89); npc.forceChat("What's THAT?"); const g = new Guards.Guard(this, "kitchen", "gc_cook", [64, 90]); g.route = [[64, 90], [72, 90], [64, 86]]; g.home = "kitchen"; this.guards.push(g); this.inspector = npc; this.in(spec.lasts, () => { this.unmake(npc); this.inspector = null; this.guards = this.guards.filter((x) => x !== g); this.unmake(g.npc); this.tellAll("The inspector has gone, with a list."); }); }
    if (key === "rival") { const [x, y] = this.beside(), npc = this.make("gc_rival", x, y), n = Math.min(2, this.left_); this.left_ -= n; this.rival = { npc, bags: n }; npc.forceChat("Evening. Don't mind me."); const q = npc.getMovementQueue(); q.setScriptedRun(false); this.in(3, () => { const to = S.jobAt(74, 96); S.core().PathFinder.calculateWalkRoute(npc, to.getX(), to.getY(), true); }); this.in(90, () => { if (this.rival) { this.unmake(this.rival.npc); this.rival = null; this.tellAll("Whoever it was has gone, with two bags."); } }); }
    if (key === "stroll") { const g = new Guards.Guard(this, "floor", "gc_vermeil", [96, 112]); g.route = [[96, 112], [96, 97], [90, 106]]; g.home = "floor"; g.host = true; this.guards.push(g); g.shout("Good evening, good evening! Lose generously!"); this.in(spec.lasts, () => { this.guards = this.guards.filter((x) => x !== g); this.unmake(g.npc); this.tellAll("Mr. Vermeil has gone back to his gold."); }); }
  }
  beside() { const [x, y] = this.target.tile; return this.spec.target === "safe" ? [64, 106] : this.spec.target === "strongbox" ? [125, 130] : [x + 3, y - 1]; }
  /** Somebody in a plain coat has been spoken to, with a hand on their collar. */
  stopRival(player) { if (!this.rival || S.apart(S.jobLocal(this.rival.npc.getLocation()), this.tileOf(player)) > 2) return false; const { npc, bags } = this.rival; this.rival = null; npc.forceChat("Fair's fair. Same time next week?"); this.left_ += bags; this.tellAll("They've put your bags back where they found them. Professional courtesy."); this.in(4, () => this.unmake(npc)); return true; }

  // ---------------------------------------------------------------- getting out
  exitAt([x, y]) { return y < 84 ? "front" : x < 62 && y < 112 ? "kitchen" : "side"; }
  /** through: a way out ("front", "kitchen", "chute", "drain"), or "side" for a door that was only ever a way in. */
  leave(player, through) {
    const m = this.mind.get(player); if (!m || this.over) return; const planned = through === this.plan.wayOut || this.beaten === true, keeps = planned ? 1 : R.WAYS_OUT[through]?.keeps ?? .6, mine = player === this.leader ? this.mates.filter((x) => S.apart(x.tile, this.tileOf(player)) <= 16 || !x.waiting) : [], bags = m.bags + mine.reduce((n, x) => n + x.bags, 0), kept = Math.floor(bags * keeps + 1e-9);
    if (player === this.leader && this.players.length === 1) this.mates.forEach((x) => { x.bags = 0; }); else mine.forEach((x) => { x.bags = 0; }); this.out.push({ player, name: player.getUsername(), through, planned, bags: kept, dropped: bags - kept, caught: false }); this.goes(player); player.moveTo(S.at(...S.PLACE.spot.table)); player.sendMessage(this.beaten ? "'Do come again,' says Mr. Vermeil. He means it." : planned ? "The cart's where it should be. You're away!" : `You're out. But the cart isn't here${bags - kept ? `, and ${bags - kept} of the bags don't make it over the wall` : ""}.`); this.check();
  }
  /** Nobody has to go through with it: back to the noodle shop, with nothing. */
  giveUp(player) {
    const go = (list) => () => { if (this.over || this.fight || !this.players.includes(player)) return; const all = list(); for (const p of all) this.quits(p, all.length > 1); this.check(); }, all = player === this.leader && this.players.length > 1;
    S.choose(player, "Call it off? The bags stay here.", ...(all ? [["Everybody out", go(() => [...this.players])], ["Only me", go(() => [player])]] : [["Back to the noodle shop", go(() => [player])]]), ["Keep going", () => {}]);
  }
  quits(player, all = false) { const bags = this.bagsOf(player); this.out.push({ player, name: player.getUsername(), away: true, quit: true, bags: 0, dropped: bags }); this.goes(player); player.moveTo(S.at(...S.PLACE.spot.table)); player.sendMessage(`You call it off, and walk out as if you'd only come to look at the carpets.${bags ? " The bags stay where they are." : ""}`); if (this.players.length && !all) this.tellAll(`${player.getUsername()} has called it off. The job goes on.`); }
  caught(player) { const m = this.mind.get(player); if (!m || this.over) return; this.out.push({ player, name: player.getUsername(), caught: true, bags: 0, dropped: m.bags }); this.lost = (this.lost ?? 0) + m.bags; this.goes(player); S.tell(player, this.fight ? "Mr. Vermeil carries you to the fountain himself. (You keep everything of your own. The bags stay here.)" : "'Good evening,' says the guard, and opens the door for you. All the way. (You keep everything of your own. The bags stay here.)"); E.dunk(player); this.check(); }
  goes(player) { this.players = this.players.filter((p) => p !== player); this.mind.delete(player); player.setWalkOnly("gildedclaw", false); Hud.hide(player); E.act(player, -1); this.going = player; if (this.area.hasMember(player)) this.area.leave(player, false); this.going = null; player.updateMusic?.(); if (this.players.length && !this.fight) this.trail = [this.tileOf(this.leader)]; }
  /** Gone in some other way: logged out, teleported, dead. */
  left(player, logout) { if (this.going === player || !this.players.includes(player)) return; this.out.push({ player, name: player.getUsername(), away: true, bags: 0, dropped: this.bagsOf(player) }); this.players = this.players.filter((p) => p !== player); this.mind.delete(player); player.setWalkOnly("gildedclaw", false); if (!logout) Hud.hide(player); else player.setLocation(S.at(...S.PLACE.spot.table)); if (this.players.length) this.tellAll(`${player.getUsername()} has gone. The job hasn't.`); this.check(); }
  check() { if (!this.players.length) this.end("done"); }
  end(how) {
    if (this.over) return; this.over = true; heists.delete(this); this.task?.stop(); for (const p of [...this.players]) { this.out.push({ player: p, name: p.getUsername(), away: true, bags: 0, dropped: 0 }); this.goes(p); p.moveTo(S.at(...S.PLACE.spot.table)); }
    try { this.fight?.end?.(); } catch (error) { console.error("[Gilded Claw] a fight did not end", error); } for (const x of [...this.mates, ...this.guards]) this.unmake(x.npc); for (const n of this.crowd) this.unmake(n); this.area.destroy(); hooks.over(this, how);
  }

  // ---------------------------------------------------------------- all the time
  in(ticks, run) { this.queue.push({ at: this.clock + ticks, run }); }
  /** What to do next, in words, and where that is. */
  next(player) {
    const room = this.roomOf(player), m = this.mind.get(player), all = this.players.reduce((n, p) => n + this.bagsOf(p), 0) + this.mates.reduce((n, x) => n + x.bags, 0);
    const goal = !this.opened || (all === 0 && this.left_) ? { safe: "counting", strongbox: "rollers", hoard: "hoard" }[this.spec.target] : { front: "outside", kitchen: "outside", chute: "laundry", drain: "archive" }[this.plan.wayOut]; 
    if (this.wards && ["vaults", "boiler"].includes(room)) { if (room === "boiler") return { text: "Switch the wards off at the ward box", at: [115, 147] }; return { text: "The wards first: the boiler room", at: this.sides("boiler", room).near }; }
    if (R.hall(room) === R.hall(goal)) { if (goal === "outside") return { text: "Get to the cart", at: null }; if (goal === "laundry") return { text: "Into the laundry chute", at: [66, 117] }; if (goal === "archive") return { text: "Down the drain in the archive", at: [77, 144] }; return { text: this.opened ? `Take what you can carry (${this.left_} bags left)` : `Open the ${this.spec.target === "safe" ? "safe" : "strongbox"}`, at: this.target.tile }; }
    const exits = goal === "outside" && this.plan.wayOut === "front" ? (k) => ["kitchen", "stagedoor", "dock"].includes(k) : goal === "outside" ? (k) => ["front", "stagedoor", "dock"].includes(k) : (k) => FRONTS.includes(k) && (room !== "outside" || k !== WAY_DOOR[this.plan.wayIn]); const way = R.route(room, goal, exits) ?? R.route(room, goal); if (!way?.length) return { text: "", at: null }; const key = way[0];
    return key === "front" ? { text: goal === "outside" ? "Out by the front door" : "In by the front door", at: this.sides("front", room).near } : { text: `${this.isOpen(key) ? "Through" : "Open"} the ${DOOR_NAMES[key]}`, at: this.sides(key, room).near };
  }
  tick() {
    if (this.over) return; this.clock++; const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock); for (const e of due) { if (this.over) return; e.run(); }
    if (this.over) return; for (const p of [...this.players]) if (p.isRegistered?.() === false || p.getPrivateArea?.() !== this.area || !this.tileOf(p)) { if (this.area.hasMember(p)) this.area.leave(p, false); else this.left(p, false); } if (this.over) return;
    const lead = this.tileOf(this.leader), last = this.trail.at(-1); if (!last || S.apart(last, lead) > 0) { this.trail.push(lead); if (this.trail.length > 24) this.trail.shift(); this.pace = last ? S.apart(last, lead) : 1; this.moved = 0; } else { this.moved++; this.pace = 0; }
    if (!this.fight) {
      for (const s of this.night.surprises) if (!s.done && this.clock >= s.at && this.inside().length) { s.done = true; this.surprise(s.key); }
      for (const g of [...this.guards]) g.tick(); for (const p of [...this.players]) { if (this.over) return; this.watch(p); } for (const m of this.mates) this.spot(m); Speak.waiting(this); this.noisy(); if (!this.over && !this.fight) Guards.shine(this);
      if (this.over || this.fight) return; if (this.alarm > 0 && this.clock - (this.lastNoise ?? 0) > 12 && this.clock % (this.hunting ? 3 : COOL) === 0 && !this.guards.some((g) => this.inside().some((p) => !this.hidden(p) && !this.welcome(p) && g.sees(this.tileOf(p))))) this.add(-1);
      if (this.clock > this.spec.minutes * 100 && this.clock % 8 === 0) this.add(1, "It's getting late, and somebody has begun to count");
    }
    if (this.fight) { this.fight.tick(); return; }
    for (const m of this.mates) m.tick(); for (const p of [...this.players]) { this.labours(p); if (this.over) return; const m = this.mind.get(p); if (!m) continue; if (this.roomOf(p) !== "outside") { m.been = true; m.gone = 0; } else if (m.been && (m.bags || (p === this.leader && this.mates.some((x) => x.bags)) || (this.opened && !this.left_)) && ++m.gone >= OUTSIDE_AFTER) { this.leave(p, this.exitAt(this.tileOf(p))); if (this.over) return; } }
    if (this.over) return; this.shows();
  }
  /** Two of the crew can't help being noticed: one is heavy, and one has been here before. */
  noisy() {
    if (this.hunting || this.clock < (this.fuss ?? 0)) return; for (const g of this.guards) { if (g.off || g.kind === "guest") continue; for (const [who, body] of [...this.mates.map((m) => [m.who, m.npc]), ...this.players.map((p) => [this.role(p), p])]) { if (who !== "dunstan" && who !== "marlow") continue; const t = S.jobLocal(body.getLocation()); if (!t || R.roomAt(...t) === "outside" || this.smokes.some((s) => s.until > this.clock && S.apart(s.at, t) <= SMOKE)) continue;
      if (who === "dunstan" && S.apart(g.tile, t) <= HEAR && body.getMovementQueue().size?.() > 0 && this.clear(g.tile, t)) { this.fuss = this.clock + 14; this.add(5, "A guard heard Dunstan's boots"); g.check(t); return; } if (who === "marlow" && R.hall(R.roomAt(...t)) === "hall" && g.sees(t)) { this.fuss = this.clock + 14; this.add(6, "A guard knows Marlow's face"); g.shout("Marlow?"); return; } } }
  }
  shows() { if (this.fight) return; for (const p of this.players) { const n = this.next(p); Hud.show(p, this, n); if (n.at && this.clock % 4 === 0) E.graphic([p], "here", S.jobAt(...n.at)); } }
}
/** Whoever stands on the crews' own map without a crew has been left behind by a crash: back to the noodle shop with them. */
function strays() { for (const p of S.present((q) => !q.getPrivateArea?.() && Boolean(S.jobLocal(q.getLocation())))) { p.moveTo(S.at(...S.PLACE.spot.table)); p.sendMessage("You wake up at a table in the noodle shop. Whatever happened, you've still got everything you came with."); } }
module.exports = { Heist, heists, of, hooks, strays, DOOR_NAMES, TARGETS };
