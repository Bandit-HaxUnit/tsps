"use strict";

/**
 * The three who go with you. They keep near you, each in a place of their own: not in step, not in a doorway, and not in anybody's
 * light if there's a dark tile to be had. They walk when you walk and run when they have fallen behind. They do what they are told and
 * nothing else: no door opens and no bag is taken because one of them thought of it. Whoever is really lost turns up on the way you came.
 */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");

const LAG = 16, STUCK = 7, NEAR = 3, SIT = 9, SIDE = [[-1, -1], [1, -1], [0, -2]], WORK = { pip: 881, dunstan: 832, celestine: 866, fizzwick: 827, biscuit: 5188, marlow: 832 };
const SAYS = {
  pip: { yes: "Right. Don't breathe.", done: "There. Easy. I'm fine.", wait: "I'll be here. Counting.", follow: "Coming." }, dunstan: { yes: "Mind your toes.", done: "It was like that already.", wait: "I'll stand here, then.", follow: "Right behind you. Sorry. Sorry." },
  celestine: { yes: "Watch, and learn.", done: "Thank you. Thank you.", wait: "I shall wait. Radiantly.", follow: "My public!" }, fizzwick: { yes: "Stand back!", done: "Did you see that?", wait: "Can I light something?", follow: "Wait for me!" },
  biscuit: { yes: "Eep!", done: "Eep.", wait: "Eep?", follow: "Eep eep!" }, marlow: { yes: "Watch my hands.", done: "Too easy.", wait: "I'll keep the odds warm.", follow: "Lead on, boss." },
};
class Mate {
  constructor(heist, who, tile) { this.heist = heist; this.who = who; this.npc = heist.make(R.ROLES[who].npc, ...tile); this.bags = 0; this.waiting = false; this.task = null; this.still = 0; this.last = tile; this.seen = 0; this.going = null; this.hurry = false; this.post = null; }
  get tile() { return S.jobLocal(this.npc.getLocation()); }
  get busy() { return Boolean(this.task); }
  says(key) { this.npc.forceChat(SAYS[this.who][key]); }
  walk([x, y], run) { const q = this.npc.getMovementQueue(); q.setScriptedRun(run); const to = S.jobAt(x, y); S.core().PathFinder.calculateWalkRoute(this.npc, to.getX(), to.getY(), true); }
  halt() { const q = this.npc.getMovementQueue(); q.setScriptedRun(false); q.reset(); }
  /** Goes to where you stand and does it from there. */
  send({ at, face, ticks, run, start = null }) { this.task = { at, face, ticks, run, start, begun: 0, late: 0 }; this.waiting = false; this.says("yes"); }
  stay() { this.waiting = true; this.post = this.tile; this.task = null; this.halt(); this.says("wait"); }
  come() { this.waiting = false; this.says("follow"); }
  jump(tile) { this.halt(); this.npc.moveTo(S.jobAt(...tile)); this.last = tile; this.still = 0; }
  tick() {
    const h = this.heist, now = this.tile; if (!now) return; this.still = now[0] === this.last[0] && now[1] === this.last[1] ? this.still + 1 : 0; this.last = now;
    if (this.task) {
      const t = this.task; if (!t.begun) { if (S.apart(now, t.at) <= 1 && h.clear(now, t.at)) { this.halt(); t.begun = h.clock; if (t.face) this.npc.setPositionToFace(S.jobAt(...t.face)); t.start?.(); } else { if (++t.late > 24 || this.still > STUCK) this.jump(t.at); else if (t.late % 2 === 1) this.walk(t.at, S.apart(now, t.at) > 2); return; } }
      if ((h.clock - t.begun) % 3 === 0) E.act(this.npc, WORK[this.who]); if (h.clock - t.begun >= t.ticks) { this.task = null; E.act(this.npc, -1); this.says("done"); t.run(); } return;
    }
    const lead = h.leader, to = lead && S.jobLocal(lead.getLocation()); if (!to) return; const lit = !h.passes(this) && h.litAt(now);
    if (this.waiting) { if (lit && !(this.leans > h.clock)) this.duck(now, now); else if (this.post && S.apart(now, this.post) > 0 && !h.litAt(this.post) && this.still > 2) this.walk(this.post, false); return; }
    const gap = S.apart(now, to), k = h.mates.indexOf(this), near = gap <= NEAR && h.clear(now, to) && R.hall(R.roomAt(...now)) === R.hall(R.roomAt(...to));
    if (near) {
      if (lit) { this.duck(now, to); return; } const crowded = gap === 0 || h.mates.some((m) => m !== this && m.who < this.who && S.apart(m.tile, now) === 0) || (h.moved > 1 && this.inWay(now));
      if (!crowded && h.moved === 0 && gap < 2 + (k > 1 ? 1 : 0)) return; if (!crowded && h.moved > 0 && (this.still > 0 || gap < 3)) { if (!this.still) this.halt(); this.going = null; this.hurry = false; if (h.moved > 2 && this.still > 3 && (h.clock + 7 * k) % 19 === 0) this.idle(to); return; } if (!crowded && this.going && h.moved > 0) return;
    }
    // Two in one place: the later of them lets the other go first.
    if (gap <= LAG && !this.gave && h.mates.some((m, n) => n < k && S.apart(m.tile, now) === 0)) { this.gave = true; this.halt(); return; } this.gave = false;
    if (gap > LAG || (this.still > STUCK && !near)) { const spot = [...h.trail].reverse().find((t) => S.apart(t, to) >= 1 + k && S.apart(t, to) <= 6) ?? h.trail.at(-2) ?? to; if (S.apart(now, spot) > 0) this.jump(spot); return; }
    // A step later than you, and one after another: they aren't on a string.
    if (gap <= NEAR + 1 && h.moved === 0 && h.pace < 2 && (h.clock + k) % 2) return;
    this.hurry = gap > 5 || (h.pace > 1 && gap > 2) || (this.hurry && gap > NEAR); const spot = h.clear(now, to) || gap <= 2 ? this.place(to) : null; const aim = this.going = spot ?? this.behind(now, to);
    // Hidden, and the way to you is lit: they sit tight until it's dark, unless you're really leaving.
    if (!lit && gap <= SIT && !h.passes(this) && !h.hunting && (h.litAt(aim) || h.litAt([now[0] + Math.sign(aim[0] - now[0]), now[1] + Math.sign(aim[1] - now[1])]))) { this.halt(); this.going = null; this.still = 0; return; }
    this.walk(aim, this.hurry);
  }
  /** In a doorway, or right before one. */
  inWay(tile) { return Object.values(R.PLACE.doors).some(([x, y, side]) => S.apart(tile, [x, y]) === 0 || S.apart(tile, [x + [-1, 0, 1, 0][side], y + [0, 1, 0, -1][side]]) === 0); }
  free(tile, to) { const h = this.heist, { RegionManager } = S.core(); return R.hall(R.roomAt(...tile)) === R.hall(R.roomAt(...to)) && !RegionManager.blocked(S.jobAt(...tile), h.area) && !this.inWay(tile) && !h.mates.some((m) => m !== this && (S.apart(m.tile, tile) === 0 || (m.going && S.apart(m.going, tile) === 0))) && !h.players.some((p) => S.apart(h.tileOf(p) ?? [0, 0], tile) === 0) && h.clear(tile, to); }
  /** Somewhere near you that suits them: behind you and to their own side, more or less. */
  place(to) {
    const h = this.heist, now = this.tile, k = h.mates.indexOf(this), from = h.trail.at(-3) ?? h.trail[0] ?? to, u = Math.sign(to[0] - from[0]), v = Math.sign(to[1] - from[1]), [side, back] = SIDE[k % 3], want = [to[0] + (u || v ? u * back + v * side : side), to[1] + (u || v ? v * back - u * side : back)]; let best = null, least = 1e9;
    for (let x = to[0] - NEAR; x <= to[0] + NEAR; x++) for (let y = to[1] - NEAR; y <= to[1] + NEAR; y++) { const t = [x, y], d = S.apart(t, to); if (!d) continue; const cost = 2 * S.apart(t, want) + S.apart(t, now) * .6 + (d === 1 ? .5 : 0) + Math.random() * 1.2; if (cost >= least || !this.free(t, to) || (!h.passes(this) && h.litAt(t))) continue; least = cost; best = t; }
    return best;
  }
  /** Round a corner: along the way you went, as far as they can. */
  behind(now, to) { const t = this.heist.trail, k = this.heist.mates.indexOf(this); const taken = (tile) => this.heist.mates.some((m) => m !== this && (S.apart(m.tile, tile) === 0 || (m.going && S.apart(m.going, tile) === 0))); for (let n = t.length - 2 - k; n >= 0; n--) if (!taken(t[n]) && this.heist.clear(now, t[n])) return t[n]; return t.at(-2 - k) ?? to; }
  /** Out of the light, quickly, to the nearest dark tile. */
  duck(now, to) { const h = this.heist, dark = []; for (let x = now[0] - 5; x <= now[0] + 5; x++) for (let y = now[1] - 5; y <= now[1] + 5; y++) if (!h.litAt([x, y]) && this.free([x, y], now)) dark.push([S.apart([x, y], now) + .3 * S.apart([x, y], to), [x, y]]); dark.sort((a, b) => a[0] - b[0]); if (dark.length) this.walk(this.going = dark[0][1], true); }
  /** They look about them while you think. */
  idle(to) { const h = this.heist, g = h.guards.filter((x) => S.apart(x.tile, this.tile) < 9)[0]; this.npc.setPositionToFace(S.jobAt(...(g && Math.random() < .6 ? g.tile : to))); }
}
module.exports = { SAYS, Mate };
