"use strict";

/**
 * The three who go with you. They walk where you walked, do what they are told, and never do anything else: no door opens and no bag
 * is taken because one of them thought of it. Whoever falls behind catches up when nobody is looking.
 */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");

const LAG = 9, STUCK = 5, WORK = { pip: 881, dunstan: 832, celestine: 866, fizzwick: 827, biscuit: 5188, marlow: 832 };
const SAYS = {
  pip: { yes: "Right. Don't breathe.", done: "There. Easy. I'm fine.", wait: "I'll be here. Counting.", follow: "Coming." }, dunstan: { yes: "Mind your toes.", done: "It was like that already.", wait: "I'll stand here, then.", follow: "Right behind you. Sorry. Sorry." },
  celestine: { yes: "Watch, and learn.", done: "Thank you. Thank you.", wait: "I shall wait. Radiantly.", follow: "My public!" }, fizzwick: { yes: "Stand back!", done: "Did you see that?", wait: "Can I light something?", follow: "Wait for me!" },
  biscuit: { yes: "Eep!", done: "Eep.", wait: "Eep?", follow: "Eep eep!" }, marlow: { yes: "Watch my hands.", done: "Too easy.", wait: "I'll keep the odds warm.", follow: "Lead on, boss." },
};
class Mate {
  constructor(heist, who, tile) { this.heist = heist; this.who = who; this.npc = heist.make(R.ROLES[who].npc, ...tile); this.bags = 0; this.waiting = false; this.task = null; this.still = 0; this.last = tile; }
  get tile() { return S.jobLocal(this.npc.getLocation()); }
  get busy() { return Boolean(this.task); }
  says(key) { this.npc.forceChat(SAYS[this.who][key]); }
  walk([x, y], run) { const q = this.npc.getMovementQueue(); q.setScriptedRun(run); const to = S.jobAt(x, y); S.core().PathFinder.calculateWalkRoute(this.npc, to.getX(), to.getY(), true); }
  halt() { const q = this.npc.getMovementQueue(); q.setScriptedRun(false); q.reset(); }
  /** Goes to where you stand and does it from there. */
  send({ at, face, ticks, run, start = null }) { this.task = { at, face, ticks, run, start, begun: 0, late: 0 }; this.waiting = false; this.says("yes"); }
  stay() { this.waiting = true; this.task = null; this.halt(); this.says("wait"); }
  come() { this.waiting = false; this.says("follow"); }
  jump(tile) { this.halt(); this.npc.moveTo(S.jobAt(...tile)); this.last = tile; this.still = 0; }
  tick() {
    const h = this.heist, now = this.tile; if (!now) return; this.still = now[0] === this.last[0] && now[1] === this.last[1] ? this.still + 1 : 0; this.last = now;
    if (this.task) {
      const t = this.task; if (!t.begun) { if (S.apart(now, t.at) <= 1 && h.clear(now, t.at)) { this.halt(); t.begun = h.clock; if (t.face) this.npc.setPositionToFace(S.jobAt(...t.face)); t.start?.(); } else { if (++t.late > 8 || this.still > STUCK) this.jump(t.at); else if (t.late % 2 === 1) this.walk(t.at, true); return; } }
      if ((h.clock - t.begun) % 3 === 0) E.act(this.npc, WORK[this.who]); if (h.clock - t.begun >= t.ticks) { this.task = null; E.act(this.npc, -1); this.says("done"); t.run(); } return;
    }
    if (this.waiting) return; const lead = h.leader; if (!lead) return; const to = S.jobLocal(lead.getLocation()); if (!to) return; const gap = S.apart(now, to), k = h.mates.indexOf(this), keep = 1 + (k > 1 ? 1 : 0);
    if (gap <= keep && h.clear(now, to)) { if (this.npc.getMovementQueue().size?.() > 0 && gap <= 1) this.halt(); return; }
    // The way they walked is a way that can be walked: whoever is left behind turns up on it.
    if (gap > LAG || (this.still > STUCK && h.moved < 3) || (this.still > STUCK && !h.clear(now, to))) { const spot = h.trail.at(-2 - k) ?? to; if (S.apart(now, spot) > 0) this.jump(spot); return; }
    this.walk(h.trail.at(-2 - k) && gap > 3 ? h.trail.at(-2 - k) : to, gap > 2);
  }
}
module.exports = { SAYS, Mate };
