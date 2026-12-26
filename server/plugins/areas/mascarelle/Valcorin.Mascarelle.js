"use strict";

/**
 * Count Valcorin, in his ballroom, under a golden sun that smiles.
 *   The Waltz      he counts, and one patch of the floor is gold: be on it when the beat falls, then on the next, round the room.
 *                  Between dances his rapier goes along a line, and he throws light ("Smile.", Protect from Magic) or his
 *                  buttons ("Bow.", Protect from Missiles)
 *   The Unmasking  he is suddenly six. Only one of the suns smiles. Hit that one, and he is dazed; hit another, and it bursts
 *   The Last Dance the mask is off, and Death has to dance too. Everything they touch is hurt, and he can't bear to look at them:
 *                  lead them to him
 */
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Boss = require("./Boss.Mascarelle");
const Creatures = require("./Creatures.Mascarelle");
const Story = require("./Story.Mascarelle");
const { NPC } = S;

const DAMAGE = { WALTZ: [22, 34], LUNGE: [22, 34], RAY: [10, 18], SCRATCH: [0, 3], RIBBON: [18, 28], BURST: [16, 26], BOW: [16, 26], DEATH: [24, 36] };
const [MX, MY] = S.PLACE.middle, RING = 7, PLACES = 8, PACE = [5, 4, 4], DAZED = 7, HUNT = 44, HEALS = 25, RECOIL = { DAMAGE: 14, TICKS: 5, AGAIN: 12 };
const PATCHES = Array.from({ length: PLACES }, (_, k) => [MX + Math.round(RING * Math.sin(k * Math.PI / 4)), MY + Math.round(RING * Math.cos(k * Math.PI / 4))]);
const SPEC = {
  name: "Valcorin", build: "valcorin", key: "valcorin", keys: ["valcorin", "valcorin_bare"], room: S.inside, base: S.BALLROOM, floor: S.PLACE.ball, roam: [20, 16, 43, 41], start: [MX, 38], facing: [MX, 20], hitpoints: 480, defence: 135, bonuses: [50, 45, 40, 40, 55],
  parts: [2 / 3, 1 / 3], away: 60, spoken: ["vwake", "vwaltz", "vmasks", "vfound", "vlast", "vdown"], order: [["waltz", "lunge", "rays", "ribbon", "rays", "lunge"], ["unmasking", "lunge", "rays", "ribbon", "lunge"], ["lunge", "rays", "waltz", "ribbon", "lunge", "rays"]],
};
class Host extends Boss.Fight {
  opens() { this.copies = []; this.speak("vwake"); this.face(this.target()); this.pose("invoke"); this.tell("He bows. Behind him the great orchestrion takes a breath."); this.in(6, () => { this.immune = false; this.next = this.clock + 2; }); }
  closes() { this.clear(); if (this.death) S.api().removeNpc(this.death); this.death = null; }
  follow(every) { if (!(this.held > this.clock)) super.follow(every); }
  // ---------------------------------------------------------------- the waltz
  waltz() {
    const beats = this.phase ? 3 : 4, first = this.phase ? 5 : 6, gap = this.phase ? 4 : 5, near = this.target(), [x, y] = near ? this.boss.local(near) : [MX, MY], way = S.pick([-1, 1]);
    const start = PATCHES.map((t, k) => [Math.hypot(t[0] - x, t[1] - y), k]).sort((a, b) => a[0] - b[0])[S.random(0, 1)][1];
    this.speak("vwaltz"); this.pose("dance"); this.held = this.clock + first + gap * (beats - 1);
    for (let k = 0; k < beats; k++) {
      const spot = PATCHES[((start + way * k) % PLACES + PLACES) % PLACES], falls = first + gap * k, patch = this.around(spot, 1), safe = new Set(patch.map(String));
      this.in(falls - (k ? gap : first - 1), () => { if (this.busy) return; for (const t of patch) this.graphic("safe", ...t); if (k) this.pose("dance"); this.shout(["One...", "Two...", "Three...", "And one..."][k]); });
      this.in(falls, () => {
        if (this.busy) return; for (const [u, v] of this.boss.floor()) if (!safe.has(String([u, v])) && (u * 5 + v * 3 + k) % 17 === 0) this.graphic("sunburst", u, v); E.shake(this.here, 1);
        for (const p of this.here) if (!safe.has(String(this.boss.local(p)))) { this.graphic("sunburst", ...this.boss.local(p)); E.hurt(p, E.roll(DAMAGE.WALTZ)); p.sendMessage("You are out of step. The gold on the floor shows where your partner would be."); }
      });
    }
    return first + gap * (beats - 1) + 3;
  }
  // ---------------------------------------------------------------- between the dances
  /** Along a line through the nearest guest, and he is at the other end of it. In the last dance, two lines. */
  lunge() {
    const to = this.target(); if (!to) return 2; this.face(to); const [x, y] = this.middle, [px, py] = this.boss.local(to), dx = px - x, dy = py - y, d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, row = new Map(); let end = [x, y];
    for (let k = 1; k <= d + 4; k++) { const u = x + Math.round(dx * k / d), v = y + Math.round(dy * k / d); for (const t of [[u, v], Math.abs(dx) > Math.abs(dy) ? [u, v + 1] : [u + 1, v]]) row.set(String(t), t); if (Boss.within(u, v, this.spec.roam) && this.boss.open(u, v)) end = [u, v]; }
    if (this.phase === 2) for (const t of [...this.around([px, py], 3)].filter(([u, v]) => u === px || v === py)) row.set(String(t), t);
    this.pose("stab"); this.shout(S.pick(["En garde.", "May I cut in?", "Mind your sleeve."])); this.held = this.clock + 4; this.marked([...row.values()], DAMAGE.LUNGE, "ray"); this.in(3, () => { if (!this.busy) this.npc.moveTo(this.boss.tile(...end)); }); return PACE[this.phase] + 2;
  }
  rays() { const all = { ray: ["Smile.", "cast", "ray", "PROTECT_FROM_MAGIC", "sunburst"], button: ["Bow.", "shoot", "porcelain", "PROTECT_FROM_MISSILES", "porcelain"] }; return this.volley([all[S.pick(["ray", "button"])], all[S.pick(["ray", "button"])]], DAMAGE.RAY, DAMAGE.SCRATCH) + PACE[this.phase] - 2; }
  /** Ribbons from the ceiling, three times, wherever you are. */
  ribbon() { this.pose("swing"); this.shout("Do keep moving!"); for (let k = 0; k < 3; k++) this.in(2 * k, () => { if (!this.busy) for (const p of this.here) this.marked(this.around(this.boss.local(p), k === 2 ? 1 : 0), DAMAGE.RIBBON, "snatch"); }); return PACE[this.phase] + 5; }
  // ---------------------------------------------------------------- the unmasking
  clear() { for (const npc of this.copies ?? []) if (npc.isRegistered?.() !== false) S.api().removeNpc(npc); this.copies = []; }
  unmasking() {
    this.speak("vmasks"); this.pose("swing"); this.tell("The candles go down, and come up again. There are six of him. Only one of the suns is smiling."); this.held = Infinity; this.immune = true;
    for (const [x, y] of this.around([MX, MY], 6).filter((_, k) => k % 7 === 0)) this.graphic("confetti", x, y);
    const spots = Array.from({ length: 6 }, (_, k) => [MX + Math.round(6 * Math.sin(k * Math.PI / 3)), MY + Math.round(6 * Math.cos(k * Math.PI / 3))]).sort(() => Math.random() - .5);
    this.in(2, () => {
      if (this.busy) return; for (const p of this.here) p.getCombat().reset(); this.npc.moveTo(this.boss.tile(...spots[0])); this.copies = spots.slice(1).map((t) => this.boss.make("valcorin_copy", ...t, 1)).filter(Boolean);
      for (const npc of [this.npc, ...this.copies]) npc.setPositionToFace(this.boss.tile(MX, MY)); this.immune = false; this.hunted = { since: this.clock, health: this.npc.getHitpoints() }; this.next = Infinity;
    });
    return Infinity;
  }
  /** While he is six: they look at whoever is nearest, and every so often all of them point their swords. */
  hunt() {
    const age = this.clock - this.hunted.since, near = this.target(); for (const npc of [this.npc, ...this.copies]) if (near) npc.setPositionToFace(near.getLocation());
    if (this.npc.getHitpoints() < this.hunted.health) { this.speak("vfound"); this.pose("block"); this.finishHunt(DAZED); this.tell("That is the one who smiles. He puts his hands up to his face: now!"); return; }
    if (age >= HUNT) { this.shout("Nobody? Nobody at all? What a success."); for (const npc of this.copies) this.graphic("porcelain", ...this.boss.local(npc)); for (const p of this.here) E.hurt(p, E.roll(DAMAGE.BURST)); this.npc.setHitpoints(Math.min(Math.round(this.maximum * this.spec.parts[0]), this.npc.getHitpoints() + HEALS)); this.finishHunt(1); return; }
    if (age % 7 === 5) { for (const npc of [this.npc, ...this.copies]) E.pose(npc, "valcorin", "stab"); for (const p of this.here) this.marked(this.around(this.boss.local(p), 1), DAMAGE.BOW, "sunburst"); }
  }
  finishHunt(rest) { this.hunted = null; this.clear(); this.held = this.clock + rest; this.next = this.clock + rest; }
  /** One of the others: it was porcelain all the way through. */
  fell(npc) { if (!this.copies.includes(npc)) return; this.copies = this.copies.filter((c) => c !== npc); const at = this.boss.local(npc); for (const t of this.around(at, 1)) this.graphic("porcelain", ...t); for (const p of this.here) if (this.far(p, at) <= 2) { E.hurt(p, E.roll(DAMAGE.BURST)); p.sendMessage("It bursts. Its mouth was only a straight line."); } }
  // ---------------------------------------------------------------- the last dance
  dances() {
    if (!this.death) return; const near = [...this.here].sort((a, b) => this.far(a, this.boss.local(this.death)) - this.far(b, this.boss.local(this.death)))[0]; if (!near) return;
    const [x, y] = this.boss.local(this.death), [px, py] = this.boss.local(near); this.death.setPositionToFace(near.getLocation());
    if (this.clock % 2 === 0) { const to = [[Math.sign(px - x), Math.sign(py - y)], [Math.sign(px - x), 0], [0, Math.sign(py - y)]].find(([a, b]) => (a || b) && this.boss.open(x + a, y + b)); if (to && this.far(near, [x, y]) > 0) this.death.setCrawling(true).getMovementQueue().walkStep(...to); this.graphic("lilies", x, y); }
    if (this.clock % 3 === 0) for (const p of this.here) if (this.far(p, [x, y]) <= 1) { E.pose(this.death, "gaunt", "cast"); E.hurt(p, E.roll(DAMAGE.DEATH)); p.sendMessage("The Last Guest's sleeve brushes against you. 'I'm sorry,' they say, and they mean it."); }
    const [bx, by] = this.middle; if (Math.max(Math.abs(bx - x), Math.abs(by - y)) <= 1 && this.clock >= (this.recoils ?? 0) && this.npc.getHitpoints() > RECOIL.DAMAGE + 1) {
      const { HitDamage, HitMask } = S.core(); this.recoils = this.clock + RECOIL.AGAIN; this.shout("Not you. Don't look at me!"); this.pose("block"); this.npc.addTickHit(this.npc.decrementHealth(new HitDamage(RECOIL.DAMAGE, HitMask.RED))); this.next = Math.max(this.next, this.clock + RECOIL.TICKS); this.held = this.clock + RECOIL.TICKS; this.tell("He can't bear to be so close to them. He is standing quite still!");
    }
  }
  always() { if (this.hunted && !this.busy) this.hunt(); if (this.death && !this.busy) this.dances(); }
  part(phase) {
    this.hunted = null; this.clear(); this.immune = true; this.next = Infinity; this.held = this.clock + 6; E.shake(this.here, 4);
    if (phase === 1) { this.pose("invoke"); this.in(3, () => { this.immune = false; this.next = this.clock + 1; }); return; }
    this.speak("vlast"); this.pose("block"); this.graphic("porcelain", ...this.middle);
    this.in(3, () => {
      const [x, y] = this.middle, health = this.npc.getHitpoints(), old = this.npc, next = this.boss.make("valcorin_bare", x, y, this.maximum); if (!next) { this.end(); return; }
      const after = this.here.filter((p) => p.getCombat().getTarget() === old); S.api().removeNpc(old); this.npc = next; next.setHitpoints(health); for (const p of after) p.getCombat().attack(next);
      this.death = this.boss.make("death", MX, 14, 1000); this.death?.setFlag("combat:immune"); this.tell("The golden face breaks on the floor. The music goes faster, and the Last Guest comes in from the red carpet, with a hand held out. Don't let them touch you; but he is more afraid of them than you are.");
    });
    this.in(6, () => { this.immune = false; this.next = this.clock + 2; });
  }
  falls(here) {
    this.tell("He kneels down with his hands over what is left of his face. Behind him the great orchestrion goes on turning. Nobody is holding you back from it now.", here);
    for (const p of here) { Story.change(p, { count: true }); Story.learn(p, "count"); }
  }
}
const boss = Boss.createBoss(SPEC, Host);
module.exports = { SPEC, DAMAGE, PATCHES, boss };
