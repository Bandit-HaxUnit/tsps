"use strict";

/**
 * One fight in the action arena: the enemies, their attacks and every hit in either direction. It runs in real time,
 * 20 times a second, and knows nothing of game ticks.
 *
 * The client shows enemies a moment late and says with each step which moment it was showing. Hits are judged at that
 * moment, both ways: what a player sees in reach is in reach, and a roll on the screen is a roll here.
 */
const Motion = require("./Motion.ActionArena");
const { FOES, FIGHTS } = require("./Foes.ActionArena");
const { moveContinuous } = require("../../world/ContinuousMotion.FreeMovement.js");

const TICK_MS = 50;
/** How far back the past goes, and how late a step may claim to be. */
const HISTORY_MS = 900, LATEST_MS = 500;
/** A blow nobody answered for this long lands anyway: a silent client can't be hit-proof. */
const OVERDUE_MS = 700;
const CENTRE = { x: 1824.5 * 128, y: 3100.5 * 128 };
const HP_PER_FOOD = 0.4, ENERGY_PER_HIT = 6;
/** What a blow that armour or a poor roll takes the edge off still does. */
const GLANCE = 0.3, GLANCE_TAKEN = 0.5;

const between = ([a, b], random) => a + (b - a) * random();
const along = (face, distance) => { const a = face * Math.PI / 1024; return { x: -Math.sin(a) * distance, y: -Math.cos(a) * distance }; };

/** So many staggers in a row, then this long without any. */
const STAGGERS = 3, BRACED_MS = 1700;
/** Arrows drawn less than this far don't stagger. */
const FIRM = 0.6;
/** Someone further away than this (tiles) is chased, and charged at sooner. */
const FAR = 5;
/** Burning ground hurts this often. A big enemy stays frozen for only a part of the time. */
const BURN_MS = 400, FREEZE_BIG = 0.5;

class Fight {
  /**
   * `world`: { canCross, send, stats, tuning, random? }. `stats` gives OSRS's numbers: maxHit(move) for one of
   * Motion.SWINGS, hits(defence, bonus, kind) whether it beats a defence, blocked(attack, bonus, ranged) whether armour
   * takes the edge off a blow.
   */
  constructor(name, world, hp) {
    this.name = name; this.world = world; this.random = world.random ?? Math.random;
    this.hp = this.maxHp = hp;
    this.time = 0; this.view = 0; this.result = null; this.endAt = 0; this.dealt = 0; this.taken = 0;
    this.blows = []; this.arrows = []; this.arrowId = 0;
    /** What the player has flying and burning. */
    this.shots = []; this.fires = [];
    this.foes = FIGHTS[name].foes.map(([type, x, y], i) => ({
      id: i + 1, type, def: FOES[type], r: FOES[type].radius * 128, hp: FOES[type].hp,
      x: Math.round(CENTRE.x + x * 128), y: Math.round(CENTRE.y + y * 128), face: 0, walking: false,
      act: -1, since: 0, hurt: -1, hold: 0, ready: 900 + i * 350 + this.random() * 500, waits: {}, poise: 0, reeled: 0, braced: 0, iced: 0, kx: 0, ky: 0, kt: 0,
      side: i % 2 ? 1 : -1, dead: 0, past: [],
    }));
    this.remember();
  }

  describe() { return this.foes.map(({ id, type, hp, x, y, face }) => ({ id, type, hp, x, y, face })); }
  get alive() { return this.foes.filter((f) => !f.dead); }

  // ------------------------------------------------------------------ the past
  remember() {
    for (const f of this.foes) {
      f.past.push({ t: this.time, x: f.x, y: f.y });
      while (f.past.length > 2 && f.past[1].t < this.time - HISTORY_MS) f.past.shift();
    }
  }
  /** Where an enemy was; the client works it out the same way from the same numbers. */
  static at(past, t) {
    let i = past.length - 1;
    while (i > 0 && past[i].t > t) i--;
    const a = past[i], b = past[i + 1];
    if (!b || t <= a.t) return a;
    const part = (t - a.t) / (b.t - a.t);
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
  }
  bodies(view) { return this.alive.map((f) => { const { x, y } = Fight.at(f.past, view); return { x, y, r: f.r }; }); }
  /** The moment a step was made at, as far as it is believable. */
  viewOf(claimed) { return this.view = Math.max(this.view, this.time - LATEST_MS, Math.min(this.time, claimed)); }

  // ------------------------------------------------------------------ the player's side, once per step
  /** After a step from `before` to `state` at `view`. May change `state` (a knock). */
  played(before, state, view) {
    if (this.result) return;
    if (state.hits > before.hits) this.act(state, Motion.SWINGS[state.move], view);
    if (state.eaten > before.eaten) { this.hp = Math.min(this.maxHp, this.hp + Math.ceil(this.maxHp * HP_PER_FOOD)); this.world.send({ t: "ate", hp: this.hp }); }
    this.judge(state, view);
  }

  /** The moment a move lands, or lets go what it shoots. */
  act(state, move, view) {
    const most = this.world.stats.maxHit(move) * move.share * this.world.tuning().power * (state.weak > 0 ? 0.5 : 1);
    const kit = Motion.kitOf(state, this.world.tuning());
    if (move.shot) {
      const shot = Motion.shotOf(state, this.world.tuning(), this.world.canCross), { power } = shot;
      const bolt = state.move === Motion.BOLT ? { area: kit.area, freeze: kit.freeze, leech: kit.leech } : {};
      this.shots.push({ ...shot, id: state.hits, at: view, seen: view, move: { ...move, ...bolt }, power, most: most * (0.15 + 0.85 * power ** 1.3), met: new Set() });
    } else if (move.burn) {
      const { x, y } = Motion.spotOf(state);
      this.fires.push({ x, y, move, most, next: this.time, until: this.time + move.burn });
      this.world.send({ t: "fire", x, y, r: move.area * 128, ms: move.burn });
    } else {
      const spot = move.area ? Motion.spotOf(state) : state;
      const met = this.alive.filter((f) => {
        const at = Fight.at(f.past, view);
        return move.area ? Math.hypot(at.x - spot.x, at.y - spot.y) <= move.area * 128 + f.r : Motion.reaches(state, state.aim, move.reach + (kit.reach ?? 0), move.arc, at, f.r);
      });
      for (const f of met) this.wound(state, f, move, most, { from: spot, at: Fight.at(f.past, view) });
      if (met.length && !move.kind && state.move !== Motion.SPIN) this.charge(state, 1);
    }
  }
  charge(state, part) { state.energy = Math.min(100, state.energy + ENERGY_PER_HIT * part); }
  /** One hit on one enemy. `power` is how far a bow was drawn; `shot` tells the client what to take out of the air. */
  wound(state, f, move, most, { from, at, power = 1, shot }) {
    const { def } = f, magic = move.kind === "magic";
    const clean = this.world.stats.hits(magic ? def.magic : def.defence, magic ? 0 : def.defenceBonus, move.kind);
    const damage = Math.max(1, Math.round(most * (clean ? 0.7 + 0.3 * this.random() : GLANCE)));
    this.dealt += damage;
    f.hp = Math.max(0, f.hp - damage);
    if (f.hp === 0 && def.endless) f.hp = def.hp;
    const dead = f.hp === 0;
    if (dead) { f.dead = this.time; f.act = -1; } else {
      if (!move.burn && power >= FIRM) this.stagger(f, move, Motion.facing(at.x - from.x, at.y - from.y));
      if (move.freeze) this.freeze(f, move.freeze);
    }
    if (move.leech) { this.hp = Math.min(this.maxHp, this.hp + Math.ceil(damage * move.leech)); this.world.send({ t: "ate", hp: this.hp }); }
    this.world.send({ t: "hit", id: f.id, n: damage, hp: f.hp, glance: !clean, heavy: !!move.heavy, dead, reel: f.hold > this.time && !def.small, by: move.name, shot });
    if (!this.alive.length) this.finish(true);
  }
  freeze(f, ms) {
    const until = this.time + ms * (f.def.small ? 1 : FREEZE_BIG);
    f.act = -1; f.braced = 0; f.iced = Math.max(f.iced, until); f.hold = Math.max(f.hold, until); f.ready = Math.max(f.ready, f.hold + 250);
  }
  /** Moves the player's shots on to `view` and lets them hit whom they meet, where the player saw them. */
  fly(state, view) {
    this.shots = this.shots.filter((a) => {
      if (this.result) return false;
      const to = Math.min(view, a.at + a.ms), from = Math.min(a.seen, to), x = a.x + a.vx * (from - a.at), y = a.y + a.vy * (from - a.at), dx = a.vx * (to - from), dy = a.vy * (to - from), l = dx * dx + dy * dy;
      a.seen = to;
      const met = [];
      for (const f of this.alive) {
        if (a.met.has(f.id)) continue;
        const at = Fight.at(f.past, to), part = l ? Math.max(0, Math.min(1, ((at.x - x) * dx + (at.y - y) * dy) / l)) : 0;
        if (Math.hypot(at.x - x - dx * part, at.y - y - dy * part) <= f.r + a.move.size) met.push({ f, at, part });
      }
      met.sort((p, q) => p.part - q.part);
      for (const { f, at, part } of met) {
        a.met.add(f.id);
        const from = { x: at.x - a.vx, y: at.y - a.vy };
        this.wound(state, f, a.move, a.most, { from, at, power: a.power, shot: a.move.pierce ? undefined : a.id });
        if (!a.move.heavy) this.charge(state, a.power);
        // Bursts and barrages also reach those around the one they hit.
        if (a.move.area) for (const o of this.alive) { const near = Fight.at(o.past, to); if (o !== f && Math.hypot(near.x - at.x, near.y - at.y) <= a.move.area * 128 + o.r) this.wound(state, o, a.move, a.most, { from: at, at: near }); }
        if (!a.move.pierce) return false;
      }
      return view < a.at + a.ms;
    });
  }
  burn(player) {
    this.fires = this.fires.filter((z) => {
      while (z.next <= this.time && z.next < z.until && !this.result) {
        z.next += BURN_MS;
        for (const f of this.alive) if (Math.hypot(f.x - z.x, f.y - z.y) <= z.move.area * 128 + f.r) this.wound(player, f, z.move, z.most, { from: z, at: f });
      }
      return this.time < z.until;
    });
  }
  stagger(f, swing, away) {
    if (f.def.small) {
      // Too late to stop an attack that is about to land, unless the blow was a heavy one.
      const landing = f.act >= 0 && f.def.attacks[f.act].at - (this.time - f.since) < 130;
      if (landing && !swing.heavy) return;
      // A combo is all it takes standing still: then it braces itself and hits back through the blows.
      if (f.braced > this.time) return;
      f.reeled = this.time - f.hurt > 1600 ? 1 : f.reeled + 1;
      f.act = -1; f.hurt = this.time; f.hold = Math.max(f.hold, this.time + (swing.heavy ? 650 : 330)); f.ready = Math.max(f.ready, f.hold + 250);
      if (f.reeled >= STAGGERS) { f.reeled = 0; f.braced = f.hold + BRACED_MS; f.ready = f.hold; }
      this.shove(f, away, swing.push, 180);
    } else if (f.def.poise && swing.heavy && ++f.poise >= f.def.poise) {
      f.poise = 0; f.act = -1; f.hurt = this.time; f.hold = Math.max(f.hold, this.time + 1500); f.ready = f.hold + 300;
    }
  }
  shove(f, face, tiles, ms) { const v = along(face, tiles * 128 / ms); f.kx = v.x; f.ky = v.y; f.kt = ms; }

  // ------------------------------------------------------------------ the enemies' side
  judge(state, view, late = false) {
    this.fly(state, view);
    this.blows = this.blows.filter((b) => {
      if (view < b.at) return true;
      const attack = b.attack, from = b.until ? Fight.at(b.foe.past, Math.min(view, b.until)) : b;
      const over = late || view >= (b.until ?? b.at);
      if (b.foe.dead) return false;
      const inside = attack.circle
        ? Math.hypot(state.x - b.cx, state.y - b.cy) - Motion.BODY <= attack.circle * 128
        : Motion.reaches(from, b.face, attack.reach, attack.arc, state, Motion.BODY);
      if (!inside) return !over;
      if (Motion.safe(state, this.world.tuning())) { b.dodged = true; if (over) this.world.send({ t: "dodge" }); return !over; }
      this.hurt(state, b.foe, attack, attack.circle ? Motion.facing(state.x - b.cx, state.y - b.cy) : b.face);
      return false;
    });
    this.arrows = this.arrows.filter((a) => {
      if (view < a.at) return true;
      const to = Math.min(view, a.at + a.ms), from = Math.max(a.at, Math.min(a.seen, to));
      // The nearest the arrow came to the player since the last step.
      const x1 = a.x + a.vx * (from - a.at), y1 = a.y + a.vy * (from - a.at), dx = a.vx * (to - from), dy = a.vy * (to - from), l = dx * dx + dy * dy;
      const part = l ? Math.max(0, Math.min(1, ((state.x - x1) * dx + (state.y - y1) * dy) / l)) : 0;
      const near = Math.hypot(state.x - x1 - dx * part, state.y - y1 - dy * part);
      a.seen = view;
      if (near <= Motion.BODY + 12 && !Motion.safe(state, this.world.tuning())) {
        this.world.send({ t: "arrowhit", id: a.id }); this.hurt(state, a.foe, a.attack, Motion.facing(a.vx, a.vy)); return false;
      }
      return view < a.at + a.ms;
    });
  }
  hurt(state, foe, attack, face) {
    if (this.result) return;
    const blocked = this.world.stats.blocked(foe.def.attack, foe.def.attackBonus, !!attack.arrow);
    const damage = Math.max(1, Math.round(attack.damage * (0.75 + 0.25 * this.random()) * (blocked ? GLANCE_TAKEN : 1)));
    this.hp = Math.max(0, this.hp - damage); this.taken += damage;
    if (attack.push) { const ms = 260, v = along(face, attack.push * 128 / ms); state.kx = v.x; state.ky = v.y; state.kt = ms; state.roll = state.atk = state.eat = state.draw = -1; }
    this.world.send({ t: "hurt", n: damage, hp: this.hp, glance: blocked, by: foe.id, heavy: !!attack.push });
    if (this.hp === 0) { state.down = 1; state.roll = state.atk = state.eat = state.draw = -1; this.finish(false); }
  }
  finish(won) {
    this.result = won ? "won" : "lost"; this.blows = []; this.arrows = []; this.shots = []; this.fires = [];
    for (const f of this.foes) f.act = -1;
    this.world.send({ t: "end", won, ms: Math.round(this.time), dealt: this.dealt, taken: this.taken });
  }

  // ------------------------------------------------------------------ every 50 ms
  tick(dt, player) {
    this.time += dt;
    if (!this.result) {
      const fighting = this.alive.filter((f) => f.act >= 0 && f.def.small).length;
      this.free = 2 - fighting;
      for (const f of this.alive) this.think(f, dt, player);
      // Whoever never answered for a moment that is long gone answers for it now.
      this.judgeLate(player);
      this.burn(player);
    } else for (const f of this.foes) f.walking = false;
    this.remember();
    this.world.send({ t: "w", n: this.time, e: this.foes.map((f) => [f.id, f.x, f.y, Math.round(f.face), f.walking ? 1 : 0, f.act, f.since, f.hurt, f.iced > this.time ? 1 : 0]) });
  }
  judgeLate(player) {
    const due = this.time - OVERDUE_MS;
    if (this.blows.some((b) => (b.until ?? b.at) < due) || [...this.arrows, ...this.shots].some((a) => a.at + a.ms < due)) { this.view = Math.max(this.view, due); this.judge(player, due, true); }
  }

  move(f, x, y, tiles, dt) {
    const length = Math.hypot(x, y);
    if (!length || !tiles) return false;
    const to = moveContinuous(f, x / length, y / length, tiles * 128 * dt / 1000, this.world.canCross);
    const went = Math.hypot(to.x - f.x, to.y - f.y);
    f.x = Math.round(to.x); f.y = Math.round(to.y);
    return went > 0.5;
  }
  turn(f, face, dt, much = 1) {
    const most = f.def.turn * 2048 * dt / 1000 * much, turn = Motion.turnTo(f.face, face);
    f.face = (f.face + Math.max(-most, Math.min(most, turn)) + 2048) % 2048;
    return Math.abs(turn);
  }
  think(f, dt, player) {
    const { def } = f, t = this.time;
    f.walking = false;
    if (f.kt > 0) { const ms = Math.min(dt, f.kt); f.kt -= dt; this.move(f, f.kx, f.ky, Math.hypot(f.kx, f.ky) * 1000 / 128, ms); }
    if (!def.attacks.length || f.hold > t) return;
    const dx = player.x - f.x, dy = player.y - f.y, d = Math.hypot(dx, dy) / 128, face = Motion.facing(dx, dy);
    if (f.act >= 0) return this.perform(f, def.attacks[f.act], dt, player, face, d);

    const far = d > FAR;
    // Shot at from afar, the heavy answers come sooner.
    if (far) for (const i in f.waits) f.waits[i] -= dt * 1.5;
    const off = this.turn(f, face, dt);
    const choices = t >= f.ready && off < 160 && (!def.small || this.free > 0 || f.braced > t)
      ? def.attacks.map((a, i) => ({ a, i })).filter(({ a, i }) => d >= a.from && d <= a.to && t >= (f.waits[i] ?? 0) && (!a.arrow || this.clear(f, player))) : [];
    if (choices.length) {
      // The specific answer first (a kick at someone close), otherwise any of them.
      const { a, i } = choices[Math.floor(this.random() * choices.length)];
      f.act = i; f.since = t; f.struck = false; if (a.wait) f.waits[i] = t + a.wait;
      if (def.small) this.free--;
      return;
    }
    let wx = 0, wy = 0, pace = 1;
    if (def.keep) {
      if (d < def.keep[0]) { wx = -dx; wy = -dy; } else if (d > def.keep[1] || !this.clear(f, player)) { wx = dx; wy = dy; }
      wx = wx / (d * 128 || 1) + -dy / (d * 128 || 1) * f.side * 0.7; wy = wy / (d * 128 || 1) + dx / (d * 128 || 1) * f.side * 0.7;
    } else {
      // Those waiting for their turn circle a little further out.
      const waiting = def.small && ((this.free <= 0 && f.braced <= t) || t < f.ready), near = def.attacks[0].to * 0.85 + (waiting ? 1.3 : 0);
      if (d > near) { wx = dx / d / 128; wy = dy / d / 128; } else if (waiting) {
        const back = d < near - 0.6 ? 0.8 : 0;
        wx = (-dx * back - dy * f.side) / d / 128; wy = (-dy * back + dx * f.side) / d / 128; pace = 0.55;
      }
    }
    for (const o of this.alive) if (o !== f) {
      const ox = f.x - o.x, oy = f.y - o.y, gap = Math.hypot(ox, oy) || 1, room = (f.r + o.r + 70 - gap) / 70;
      if (room > 0) { wx += ox / gap * room * 1.4; wy += oy / gap * room * 1.4; }
    }
    if (Math.hypot(wx, wy) > 0.15) {
      f.walking = this.move(f, wx, wy, (far && def.chase || def.speed) * pace, dt);
      if (!f.walking) f.side = -f.side;
    }
    if (this.random() < dt / 2600) f.side = -f.side;
  }
  /** Whether an arrow from `f` would get to the player. */
  clear(f, player) {
    const d = Math.hypot(player.x - f.x, player.y - f.y);
    const to = moveContinuous(f, player.x - f.x, player.y - f.y, d, this.world.canCross);
    return Math.hypot(player.x - to.x, player.y - to.y) < 40;
  }
  perform(f, a, dt, player, face, d) {
    const now = this.time - f.since, before = now - dt;
    if (now < a.at - a.lock) {
      if (a.lead) { const ms = d / a.arrow * 1000 * a.lead; face = Motion.facing(player.x + player.vx * ms - f.x, player.y + player.vy * ms - f.y); }
      this.turn(f, face, dt, 1.2);
    }
    // The step into a blow; it stops short of running through the player.
    if (a.lunge && now > a.at - 200 && before < a.at && d * 128 > f.r + Motion.BODY + 20) { const v = along(f.face, 1); this.move(f, v.x, v.y, a.lunge / 0.2, dt); }
    if (a.rush && now > a.at && now <= a.until) { const v = along(f.face, 1); this.move(f, v.x, v.y, a.rush, dt); }
    if (!f.struck && now >= a.at) {
      f.struck = true;
      const at = f.since + a.at;
      if (a.arrow) this.loose(f, a, at);
      else {
        const ahead = along(f.face, (a.ahead ?? 0) * 128);
        this.blows.push({ foe: f, attack: a, at, until: a.until ? f.since + a.until : undefined, x: f.x, y: f.y, face: f.face, cx: f.x + ahead.x, cy: f.y + ahead.y });
      }
    }
    if (now >= a.ms) { f.act = -1; f.ready = this.time + between(a.rest, this.random) * (f.hp < f.def.hp / 2 ? 0.6 : 1); }
  }
  loose(f, a, at) {
    const v = along(f.face, 1), start = { x: f.x + v.x * 50, y: f.y + v.y * 50 }, range = 16 * 128;
    const end = moveContinuous(start, v.x, v.y, range, (ax, ay, bx, by) => this.world.canCross(ax, ay, bx, by));
    // It ends at the first thing it doesn't fly straight past.
    let far = (end.x - start.x) * v.x + (end.y - start.y) * v.y;
    if (Math.hypot(end.x - start.x - v.x * far, end.y - start.y - v.y * far) > 8) {
      let low = 0, high = range;
      for (let i = 0; i < 9; i++) { const mid = (low + high) / 2, p = moveContinuous(start, v.x, v.y, mid, this.world.canCross); if (Math.hypot(p.x - start.x - v.x * mid, p.y - start.y - v.y * mid) < 4) low = mid; else high = mid; }
      far = low;
    }
    const speed = a.arrow * 0.128, arrow = { id: ++this.arrowId, foe: f, attack: a, at, seen: at, x: start.x, y: start.y, vx: v.x * speed, vy: v.y * speed, ms: Math.round(far / speed) };
    this.arrows.push(arrow);
    this.world.send({ t: "arrow", id: arrow.id, by: f.id, at, x: arrow.x, y: arrow.y, vx: arrow.vx, vy: arrow.vy, ms: arrow.ms });
  }
}

module.exports = { Fight, TICK_MS, CENTRE };
