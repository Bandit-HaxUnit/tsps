"use strict";

/**
 * Mr. Vermeil, when the alarm is full or somebody has pulled the last bag out from under him. It's fought in the crew's own copy of the
 * casino, on the gaming floor. Whatever is going to be hit is marked first; the front door is open the whole time; and nobody loses
 * more than their dignity (and the bags). The crew are in the lobby and cheer: this is the players' own fight.
 */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");
const Hud = require("./Hud.GildedClaw");
const Purse = require("./Purse.GildedClaw");
const { DROPS } = require("./Goods.GildedClaw");
const Voice = require("../tour/Voice.Tour");
const Talk = require("../people/Talk.People");

const HP = 640, MORE = .6, DEFENCE = 170, BONUSES = [40, 70, 45, 80, 60], PARTS = [.62, .28];
const FLOOR = [76, 92, 115, 119], ROAM = [90, 93, 99, 115], START = [94, 107], LANDS = [[95, 95], [96, 95], [95, 94], [96, 94]], CREW_AT = [[90, 87], [101, 87], [91, 89]], TABLES = [[85, 108], [106, 108], [85, 100], [106, 100]], LAMP = [94, 104], UNDER = [96, 106];
const PACE = [6, 5, 4], HITS = { chips: [8, 16], fire: [14, 24], table: [10, 18], bite: [4, 15], lamp: [28, 40] };
const SAY = {
  alarm: "Good evening! I do hope you've enjoyed yourselves. There's just the matter of my gold.", woken: "Oh! You've woken me. And you've brought bags. How thoughtful!",
  chips: ["Do have some chips!", "A tip, for the service!", "On the house!"], fire: ["Do mind your eyebrows!", "I'm so sorry about this one.", "Is anybody cold?"], table: ["Place your bets!", "Round and round it goes!", "No more bets, please!"], bite: ["Excuse my reach."],
  lampfalls: "Not so hard! Mind the... oh. Oh, no.", mourns: ["She came all the way from Keldagrim.", "Forty-eight candles! Forty-eight!", "Give me a moment. You're very kind."], last: "Last orders, everybody! LAST ORDERS!", beaten: "Oh, well played. Well played! No, no, I'll sit down by myself.", ends: "Take it. Take the bags. My dear, I haven't had such an evening since I was young.", running: "Leaving already? Do come again!",
};
const CHEERS = { pip: ["Left! No, my left!", "I can't look. What's happening?"], dunstan: ["Hit him! Politely!", "I've got cake for after!"], celestine: ["The drama! The LIGHTING!", "Breathe from the stomach, darling!"], fizzwick: ["Is that fire? Can I keep some?", "I've got a bang left if you want it! No?"], biscuit: ["Eep!", "Eep eep EEP!"], marlow: ["Nine to one! I'll take nine to one!", "He's bluffing! ...He isn't bluffing!"] };
const within = ([x, y], [a, b, c, d]) => x >= a && y >= b && x <= c && y <= d, roll = ([a, b]) => S.random(a, b);
const praying = (player, name) => { const { PrayerHandler } = S.core(); return PrayerHandler.isActivated(player, PrayerHandler[name]); };
function hurt(player, amount) { const { HitDamage, HitMask } = S.core(); if (amount > 0 && player.isRegistered?.() !== false && player.getHitpoints() > 0) player.addTickHit(player.decrementHealth(new HitDamage(Math.trunc(amount), HitMask.RED))); }

class Fight {
  constructor(h, cause) {
    Object.assign(this, { h, cause, clock: 0, queue: [], phase: 0, turn: 0, next: Infinity, immune: true, shown: new Set(), at: START, over: false }); h.fight = this;
    for (const g of h.guards) h.unmake(g.npc); h.guards = []; for (const n of h.crowd) h.unmake(n); h.crowd = []; for (const k of Object.keys(R.PLACE.doors)) if (h.isOpen(k)) { h.doors.set(k, "shut"); h.hang(k); }
    h.mates.forEach((m, k) => { m.task = null; m.waiting = true; m.jump(CREW_AT[k]); m.npc.setPositionToFace(S.jobAt(...UNDER)); });
    h.players.forEach((p, k) => { const m = h.mind.get(p); m.work = null; m.fadeAt = 0; p.setWalkOnly("gildedclaw", false); p.getMovementQueue().reset(); E.act(p, -1); p.moveTo(S.jobAt(...LANDS[k % LANDS.length])); Hud.hide(p); p.getPacketSender().sendInterfaceRemoval(); });
    this.maximum = Math.round(HP * (1 + MORE * (h.players.length - 1))); const npc = this.npc = h.make("gc_boss", ...START); for (const flag of ["combat:no-regen"]) npc.setFlag(flag); npc.setMaxHitpoints(this.maximum); npc.setHitpoints(this.maximum); npc.setCombatOverride({ stats: [1, 1, DEFENCE, 120, 1, 0, 0, 0, 0, 0, ...BONUSES, 0, 0, 0, 0, 0], maxHit: 0 }); npc.setDefenceLevel(DEFENCE); npc.setDefenceBonusOverrides(BONUSES); npc.setPositionToFace(S.jobAt(95, 95));
    this.tell(cause === "woken" ? "He's awake. He isn't cross: that's the worst of it. Everybody has been invited down to the gaming floor." : "The shutters come down, the guests go home, and the guards are given the evening off. He'd like to see you himself."); this.tell("The front door is behind you, and it's open. Fight him, or run."); for (const p of h.players) p.updateMusic?.();
    for (const p of h.players) Voice.load(p, Object.values(SAY).flat().map((text) => Talk.nameOf("gc_vermeil", text)));
    this.in(2, () => { this.pose("invoke"); this.shout(SAY[cause] ?? SAY.alarm); }); this.in(8, () => { this.immune = false; this.next = this.clock + 1; });
  }
  get here() { return this.h.players.filter((p) => p.getHitpoints() > 0 && this.tile(p)); }
  /** Those on the gaming floor: nobody is hit in the lobby, and nobody can hit from there. */
  get floor() { return this.here.filter((p) => within(this.tile(p), FLOOR)); }
  tile(p) { return S.jobLocal(p.getLocation()); }
  in(ticks, run) { this.queue.push({ at: this.clock + ticks, run }); }
  pose(move) { E.pose(this.npc, move); }
  /** He says it out loud, over everybody's heads; with a recording, in his own voice. */
  shout(text) { this.npc.forceChat(text); for (const p of this.h.players) Voice.play(p, Talk.nameOf("gc_vermeil", text)); }
  tell(text) { this.h.tellAll(text); }
  open(x, y) { return within([x, y], FLOOR) && !S.core().RegionManager.blocked(S.jobAt(x, y), this.h.area); }
  graphic(name, x, y) { E.graphic(this.here, name, S.jobAt(x, y)); }
  /** Marks tiles, and hits whoever is still on one `warn` ticks later. */
  strike(tiles, damage, effect, { mark = "mark", warn = 3, every = 1 } = {}) {
    const real = [...new Map(tiles.map((t) => [t.join(), t])).values()].filter(([x, y]) => this.open(x, y)), hit = new Set(real.map((t) => t.join())); for (const t of real) this.graphic(mark, ...t);
    this.in(warn, () => { if (this.mourning && effect !== "bang") return; real.forEach((t, k) => { if (k % every === 0) this.graphic(effect, ...t); }); for (const p of this.floor) if (hit.has(this.tile(p).join())) hurt(p, roll(damage)); });
  }
  around([x, y], r) { const out = []; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) out.push([x + a, y + b]); return out; }
  /** How far somebody is from him: he's four tiles wide. */
  gap(p) { const [x, y] = this.tile(p), [a, b] = this.at; return Math.max(a - x, x - a - 3, b - y, y - b - 3, 0); }
  target() { return [...this.floor].sort((a, b) => this.gap(a) - this.gap(b))[0] ?? null; }
  bar() { const now = new Set(this.here), at = { current: this.npc.getHitpoints(), maximum: this.maximum }; for (const player of now) S.api().emitCustomEvent(this.shown.has(player) ? "boss-hud:update" : "boss-hud:show", { player, npcId: this.npc.getId(), ...at }); for (const player of this.shown) if (!now.has(player)) S.api().emitCustomEvent("boss-hud:hide", { player }); this.shown = now; }

  // ---------------------------------------------------------------- what he does
  chips() {
    this.pose("cast"); this.shout(S.pick(SAY.chips)); const rounds = this.phase === 2 ? 3 : 2;
    for (let k = 0; k < rounds; k++) this.in(2 * k, () => { if (this.mourning) return; for (const p of this.floor) { const [x, y] = this.tile(p), tiles = k ? [[x, y], [x + S.pick([-1, 1]), y]] : [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; const { Projectile } = S.core(); new Projectile(Projectile.centreOf(this.npc), Projectile.centreOf(p), p, E.named("fx", "gildedclaw_chips"), 0, 60, 90, 0, null).withAngle(18).sendProjectile(); this.strike(tiles, HITS.chips, "rain"); } }); return PACE[this.phase] + 2;
  }
  /** Fire down three aisles: the one each of the nearest two stands in, and one more. */
  fire() {
    this.pose("shoot"); this.shout(S.pick(SAY.fire)); const along = this.turn % 2 === 0, rows = new Set(); for (const p of [...this.floor].slice(0, 2)) { const v = this.tile(p)[along ? 0 : 1]; for (const d of [-1, 0, 1]) rows.add(v + d); } const extra = along ? S.random(80, 111) : S.random(95, 116); for (const d of [-1, 0, 1]) rows.add(extra + d);
    const tiles = []; for (const v of rows) for (let k = along ? FLOOR[1] : FLOOR[0]; k <= (along ? FLOOR[3] : FLOOR[2]); k++) tiles.push(along ? [v, k] : [k, v]); this.in(1, () => E.sound(this.here, 163)); this.strike(tiles, HITS.fire, "fire", { mark: "aisle", warn: 4 }); return PACE[this.phase] + 2;
  }
  /** A table gets up and goes round the room: a lane three wide, one after another. */
  table() {
    this.pose("swing"); this.shout(S.pick(SAY.table)); const to = this.target(), mine = to ? this.tile(to) : UNDER; const from = [...TABLES].sort((a, b) => Math.abs(a[1] - mine[1]) - Math.abs(b[1] - mine[1]))[S.random(0, 1)], dir = from[0] < 96 ? 1 : -1; this.graphic("spin", ...from);
    for (let k = 0; k < 9; k++) this.in(1 + k, () => { if (this.mourning) return; const x = from[0] + dir * (2 + 3 * k); if (x < FLOOR[0] || x > FLOOR[2]) return; const y = Math.round(from[1] + (mine[1] - from[1]) * Math.min(1, k / 4)); this.strike(this.around([x, y], 1), HITS.table, "ding", { warn: 3, every: 99 }); this.in(3, () => this.graphic("spin", x, y)); }); return PACE[this.phase] + 4;
  }
  /** Whoever stands in front of him; the right prayer leaves a scratch. */
  bite() { const near = this.floor.filter((p) => this.gap(p) <= 1); if (!near.length) return 0; this.npc.setPositionToFace(near[0].getLocation()); this.pose("bite"); this.in(1, () => { for (const p of near) if (this.floor.includes(p) && this.gap(p) <= 1) hurt(p, praying(p, "PROTECT_FROM_MELEE") ? S.random(0, 3) : roll(HITS.bite)); }); return 4; }
  /** The end of the evening: every other aisle, and then the others. */
  orders() {
    this.pose("rear"); this.shout(SAY.last); E.shake(this.here, 4); const strip = (odd) => { const out = []; for (let x = FLOOR[0]; x <= FLOOR[2]; x++) if ((Math.floor((x - FLOOR[0]) / 3) % 2 === 1) === odd) for (let y = FLOOR[1]; y <= FLOOR[3]; y++) out.push([x, y]); return out; };
    const first = Math.random() < .5; this.in(1, () => this.strike(strip(first), HITS.fire, "fire", { mark: "aisle", warn: 4, every: 2 })); this.in(5, () => { this.pose("shoot"); this.strike(strip(!first), HITS.fire, "fire", { mark: "aisle", warn: 4, every: 2 }); }); return PACE[this.phase] + 9;
  }
  /** He has a table thrown at him, or throws one, and the chandelier comes down. He isn't himself for a while. */
  lamp() {
    this.queue = []; this.pose("rear"); this.shout(SAY.lampfalls); this.next = this.clock + 26; this.strike(this.around(UNDER, 4), HITS.lamp, "bang", { warn: 5, every: 7 });
    this.in(5, () => { this.h.take("chandelier"); this.h.put("chandelier", "chandelier_down", ...LAMP); E.shake(this.here, 8); E.sound(this.here, 2512); this.mourning = true; this.npc.setDefenceLevel(60); this.tell("The chandelier has come down. He has stopped. He's looking at it."); });
    for (const [k, words] of SAY.mourns.entries()) this.in(7 + 5 * k, () => { this.shout(words); this.pose("dance"); this.graphic("tears", this.at[0] + 1, this.at[1] + 1); }); this.in(25, () => { this.mourning = false; this.npc.setDefenceLevel(DEFENCE); this.tell("He blows his nose. It takes a tablecloth."); });
  }
  part(n) { this.phase = n; this.turn = 0; if (n === 1) this.lamp(); else { this.queue = []; this.mourning = false; this.npc.setDefenceLevel(DEFENCE); this.next = this.clock + this.orders(); } }

  // ---------------------------------------------------------------- all the time
  /** He comes after whoever is nearest, one step in two ticks, as far as he fits. */
  follow() {
    if (this.clock % 2 || this.mourning) return; const to = this.target(); if (!to) return; this.npc.setPositionToFace(to.getLocation()); if (this.gap(to) <= 1) return; const [x, y] = this.at, [px, py] = this.tile(to), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sx = px > x + 3 ? 1 : px < x ? -1 : 0, sy = py > y + 3 ? 1 : py < y ? -1 : 0;
    const fits = ([a, b]) => { for (let u = 0; u < 4; u++) for (let v = 0; v < 4; v++) if (!this.open(a + u, b + v)) return false; return true; }, step = [[sx, sy], [sx, 0], [0, sy]].map(([a, b]) => [clamp(x + a, ROAM[0], ROAM[2]), clamp(y + b, ROAM[1], ROAM[3])]).find((t) => (t[0] !== x || t[1] !== y) && fits(t)); if (!step) return; this.npc.setCrawling?.(true); this.npc.getMovementQueue().walkStep(step[0] - x, step[1] - y);
  }
  tick() {
    if (this.over) return; this.clock++; const due = this.queue.filter((e) => e.at <= this.clock); this.queue = this.queue.filter((e) => e.at > this.clock); for (const e of due) { if (this.over) return; e.run(); } if (this.over) return; this.at = S.jobLocal(this.npc.getLocation()) ?? this.at;
    for (const p of [...this.h.players]) if (this.h.roomOf(p) === "outside") { p.sendMessage(SAY.running); this.h.leave(p, "front"); if (this.over || this.h.over) return; } this.bar();
    if (this.clock % 17 === 0 && !this.won) { const m = S.pick(this.h.mates); m?.npc.forceChat(S.pick(CHEERS[m.who])); } if (this.immune || this.won) return;
    if (this.phase < PARTS.length && this.npc.getHitpoints() <= this.maximum * PARTS[this.phase]) return this.part(this.phase + 1); if (this.clock < this.next) return this.follow(); if (!this.floor.length) return;
    const order = [["chips", "bite", "fire", "chips", "bite", "table"], ["fire", "bite", "table", "chips", "bite"], ["orders", "bite", "chips", "table", "bite", "fire"]][this.phase]; this.next = this.clock + this[order[this.turn++ % order.length]]();
  }
  /** At the last blow. A blow that would go past a part of the fight only brings it there. */
  survives() { if (this.phase < PARTS.length) { this.npc.setHitpoints(Math.max(1, Math.round(this.maximum * PARTS[this.phase]))); return true; } this.npc.setHitpoints(1); this.beaten(); return true; }
  beaten() {
    if (this.won) return; this.won = this.immune = true; this.queue = []; const h = this.h; h.beaten = true; this.pose("invoke"); this.shout(SAY.beaten); for (const p of h.players) { p.getCombat().reset?.(); E.wear(p, "loot"); }
    this.in(5, () => { this.shout(SAY.ends); this.pose("dance"); const lead = h.mind.get(h.leader), more = h.spec.target === "hoard" || h.opened ? Math.min(3, Math.max(this.cause === "woken" ? 3 : 0, h.left_)) : 0; if (lead) lead.bags += more; h.left_ = Math.max(0, h.left_ - more); if (more) this.tell(`He pushes ${more} more bag${more > 1 ? "s" : ""} across the floor to you with one claw.`); for (const p of h.players) this.gives(p); });
    this.in(11, () => { this.tell("He sees you to the door himself."); for (const p of [...h.players].sort((a) => (a === h.leader ? -1 : 1))) { if (h.over) return; h.leave(p, "front"); } });
  }
  /** What he presses on everybody who stood up to him. */
  gives(player) {
    const { Item, ItemOnGroundManager } = S.core(), got = spoils(this.h.players.length), s = Purse.of(player); s.beaten = (s.beaten ?? 0) + 1; Purse.save(player, s);
    if (got.length > player.getInventory().getFreeSlots()) S.tell(player, "He has too much for you to carry: some of it will be on the floor by your table in the noodle shop.");
    for (const [id, n] of got) { if (player.getInventory().getFreeSlots() > 0) player.getInventory().add(new Item(id, n)); else ItemOnGroundManager.registerNonGlobal(player, new Item(id, n), S.at(...S.PLACE.spot.table)); if (Object.values(DROPS).includes(id)) { E.wear(player, "loot"); S.tell(player, `And something of his own: ${NAMES[id]}!`); } }
  }
  end() { if (this.over) return; this.over = true; this.queue = []; for (const player of this.shown) S.api().emitCustomEvent("boss-hud:hide", { player }); this.shown = new Set(); this.h.unmake(this.npc); }
}
const NAMES = { [DROPS.claws]: "Vermeil's manicure", [DROPS.crown]: "the little chandelier", [DROPS.pet]: "a very small dragon in a bow tie" };
/** Every time something for the road; now and then something of his own. [chance, id, from, to] */
const ROAD = [[1, 385, 4, 8], [1, 2434, 1, 2], [2, 1620, 3, 8], [2, 1624, 2, 6], [3, 9144, 20, 60], [3, 560, 60, 160], [4, 2363, 1, 3], [6, 1632, 1, 2]], OWN = [[40, DROPS.claws], [40, DROPS.crown], [150, DROPS.pet]];
function spoils(people = 1, random = Math.random) { const out = ROAD.filter(([c]) => random() < 1 / c).map(([, id, a, b]) => [id, a + Math.floor(random() * (b - a + 1))]); for (const [c, id] of OWN) if (random() < 1 / c) out.push([id, 1]); void people; return out; }
const of = (npc, heists) => [...heists].map((h) => h.fight).find((f) => f && f.npc === npc);
function begin(h, cause) { if (h.over || h.fight || !h.players.length) return; new Fight(h, cause); }
const SAYS = ["He looks at your gold, and then at you, and then at your gold.", "He bows. It takes him a moment to get up again.", "He's keeping a tab. You're down four thousand.", "He offers you a drink. It's your drink."];
function register(api, H) {
  api.onNpcImmune(S.NPC.gc_boss, (event) => { const f = of(event.npc, H.heists); if (!f || f.immune || (event.attacker?.isPlayer?.() && !f.floor.includes(event.attacker))) event.immune = true; });
  api.onNpcBeforeDeath((event) => { const f = of(event.npc, H.heists); if (f && f.survives()) event.preventDeath = true; });
  api.onShouldDropItemsOnDeath((event) => { if (H.of(event.player) || S.isHere(event.player)) event.shouldDrop = false; });
  api.onPlayerDeath((event) => {
    const { player } = event, h = H.of(player); if (!h && !S.isHere(player)) return; const { Skill } = S.core(), skills = player.getSkillManager(); event.handled = true;
    for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true); if (h) { h.fight?.shout("Do sit down, you look dreadful. Somebody see to them!"); h.caught(player); } else E.dunk(player);
  });
  api.onCustomEvent("pets:extensions", ({ pets }) => { pets.push({ petId: S.NPC.gc_pet, itemId: DROPS.pet, enumName: "VERMEIL_THE_LESSER", gildedclaw: true }); }); api.onCustomEvent("pets:interact", (event) => { if (!event.pet?.gildedclaw || !/talk/i.test(event.action ?? "")) return; event.handled = true; S.say(event.player, [["box", S.pick(SAYS)]]); });
}
module.exports = { HP, PARTS, SAY, CHEERS, SAYS, ROAD, OWN, spoils, begin, Fight, register };
