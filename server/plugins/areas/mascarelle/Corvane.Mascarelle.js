"use strict";

/**
 * Doctor Corvane, in the room at the end of the Low Quarter. He takes everybody who comes in for the sickness.
 *   vials    three of them, on you and beside you: what they break on stays green for a while
 *   cane     "Two yards!": get away from him. "Come closer.": stand right beside him
 *   needles  "Hold still." (Protect from Missiles), or "Breathe in." (Protect from Magic), then once more, not always the same
 *   smoke    from half of his health on, a wall of it rolls through the room with one gap in it, and the rats come out
 * Beaten, he takes off the mask, and says what he was trying to do.
 */
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Boss = require("./Boss.Mascarelle");
const Creatures = require("./Creatures.Mascarelle");
const Story = require("./Story.Mascarelle");
const { NPC } = S;

const DAMAGE = { VIAL: [16, 25], GAS: [4, 7], CANE: [18, 29], NEAR: [17, 27], SHOT: [11, 18], SCRATCH: [1, 4], SMOKE: [16, 25] };
const PACE = [4, 3], GAS_TICKS = 10, SAT = [50, 24], TALKS = 90;
const SPEC = {
  name: "Corvane", build: "corvane", key: "corvane", keys: ["corvane"], room: S.under, base: S.BELOW, floor: S.PLACE.rooms.lab, roam: [42, 23, 57, 39], start: [50, 30], facing: [50, 24], hitpoints: 400, defence: 120, bonuses: [40, 40, 20, 30, 40],
  parts: [1 / 2], away: TALKS + 10, spoken: ["cwake", "cback", "cnear", "csmoke", "chalf", "clast"], order: [["vials", "cane", "needles", "vials", "near", "needles"], ["wall", "cane", "vials", "needles", "near", "vials"]],
};
class Doctor extends Boss.Fight {
  opens() {
    this.pools = new Map(); this.speak("cwake"); this.face(this.target()); this.tell("He turns round. The beak comes round after him, and stops when it points at you.");
    this.in(4, () => { this.pose("invoke"); E.shake(this.here, 2); this.immune = false; this.next = this.clock + 3; });
  }
  closes() { if (this.guests) for (const npc of this.guests) S.api().removeNpc(npc); }
  /** What has been spilled burns whoever stands in it. */
  always() {
    for (const [key, until] of this.pools) if (until < this.clock) this.pools.delete(key);
    if (this.clock % 2) return; for (const p of this.here) if (this.pools.has(String(this.boss.local(p)))) { E.hurt(p, E.roll(DAMAGE.GAS)); if (this.clock % 4 === 0) p.sendMessage("The green stuff is eating through your boots."); }
  }
  vials() {
    this.pose("shoot"); this.shout(S.pick(["Take this. All of it.", "One spoonful, twice daily.", "It only burns if you need it."]));
    for (const p of this.here.slice(0, 3)) {
      const [x, y] = this.boss.local(p), spots = [[x, y], [x + S.pick([-2, 2]), y + S.random(-1, 1)], [x + S.random(-1, 1), y + S.pick([-2, 2])]].filter((t) => this.boss.open(...t));
      E.shoot(this.npc, p, "vial", () => {}); this.marked(spots.flatMap((t) => (t === spots[0] ? this.around(t, 1) : [t])), DAMAGE.VIAL, "glass");
      this.in(3, () => { if (this.busy) return; for (const t of spots) { this.pools.set(String(t), this.clock + GAS_TICKS); this.graphic("gas", ...t); } }); this.in(8, () => { if (!this.busy) for (const t of spots) this.graphic("gas", ...t); });
    }
    return PACE[this.phase] + 1;
  }
  /** Everything within three steps of him, or everything but that. */
  cane() { this.pose("stab"); this.speak("cback"); const at = this.middle; this.marked(this.around(at, 2), DAMAGE.CANE, null, { warn: 4 }); this.in(4, () => { if (!this.busy) { this.graphic("shock", ...at); E.shake(this.here, 3); } }); return PACE[this.phase] + 3; }
  near() {
    this.pose("invoke"); this.speak("cnear"); const at = this.middle, safe = new Set(this.around(at, 1).map(String)); for (const t of this.around(at, 1)) if (this.boss.open(...t)) this.graphic("safe", ...t);
    this.next = Infinity; this.in(5, () => { if (this.busy) return; for (const [x, y] of this.boss.floor()) if (!safe.has(String([x, y])) && (x * 3 + y * 5) % 7 === 0) this.graphic("smoke", x, y); for (const p of this.here) if (!safe.has(String(this.boss.local(p)))) { E.hurt(p, E.roll(DAMAGE.NEAR)); p.sendMessage("The vents cough all at once. Beside him there was clean air."); } });
    this.held = this.clock + 5; return PACE[this.phase] + 5;
  }
  follow(every) { if (!(this.held > this.clock)) super.follow(Math.max(every, 2)); }
  needles() { const all = { needle: ["Hold still.", "shoot", "vial", "PROTECT_FROM_MISSILES", "glass"], breath: ["Breathe in.", "cast", "smoke", "PROTECT_FROM_MAGIC", "smoke"] }; return this.volley([all[S.pick(["needle", "breath"])], all[S.pick(["needle", "breath"])]], DAMAGE.SHOT, DAMAGE.SCRATCH) + PACE[this.phase] - 2; }
  /** A wall of smoke from one end of the room to the other, a row a tick, with a gap to stand in. */
  wall() {
    this.speak("csmoke"); this.pose("cast"); const [x0, y0, x1, y1] = this.spec.floor, west = Math.random() < .5, near = this.target(), gap = Math.max(y0 + 3, Math.min(y1 - 3, (near ? this.boss.local(near)[1] : 30) + S.pick([-5, -4, 4, 5])));
    const clear = (y) => Math.abs(y - gap) <= 1; for (let x = x0; x <= x1; x += 2) for (const y of [gap]) if (this.boss.open(x, y)) this.graphic("safe", x, y);
    for (let k = 0; k <= (x1 - x0) / 2; k++) this.in(4 + k, () => {
      if (this.busy) return; const cols = [west ? x0 + 2 * k : x1 - 2 * k, west ? x0 + 2 * k + 1 : x1 - 2 * k - 1];
      for (let y = y0; y <= y1; y += 2) if (!clear(y) && this.boss.open(cols[0], y)) this.graphic("smoke", cols[0], y);
      for (const p of this.here) { const [x, y] = this.boss.local(p); if (cols.includes(x) && !clear(y)) E.hurt(p, E.roll(DAMAGE.SMOKE)); }
    });
    this.tell("Smoke comes out of the wall in one piece. There is a gap in it, along the marks."); return 9;
  }
  part() {
    this.immune = true; this.next = Infinity; this.speak("chalf"); this.pose("invoke"); E.shake(this.here, 4); this.tell("He strikes the floor. Behind every bed something begins to scratch.");
    this.in(3, () => { this.guests = this.here.slice(0, 2).map((p, k) => Creatures.call("rats", this.boss.tile(...[[44, 30], [56, 30]][k]), p, 150)).filter(Boolean); }); this.in(4, () => { this.immune = false; this.next = this.clock + 2; });
  }
  falls(here) {
    this.tell("The cane rolls away over the floor. For the first time the beak comes off.", here); const l = S.under(...SAT); let him = null;
    E.later(4, () => { him = S.api().spawnNpc({ id: NPC.m_corvane_free, x: l.getX(), y: l.getY(), z: 0, wanderRadius: 0 }); him?.setPositionToFace(S.under(50, 28)); for (const p of here) if (E.alive(p) && !Story.of(p).corvane) { Story.change(p, { corvane: true }); talk({ player: p, npcId: NPC.m_corvane_free }); } });
    for (const p of here) if (Story.of(p).corvane) p.sendMessage("Doctor Corvane sits down on the end of a bed.");
    E.later(TALKS, () => { if (him) S.api().removeNpc(him); });
  }
}
/** His side of it. */
function talk({ player, npcId, npc }) {
  if ((npcId ?? npc?.getId()) !== NPC.m_corvane_free) return false; const him = { id: NPC.m_corvane_free, name: "Doctor Corvane" };
  S.say(player, [[him, "Forgive me. You were warm. I took it for fever. I've had nobody to compare with."], [him, "I had four thousand patients and a locked gate. I burned lavender. It doesn't do anything. I burned it so that they could see that somebody was doing something."],
    [him, "And then one night they stopped dying. All of them. I thought I had DONE it. I wept. I danced, down here, on my own."], [him, "They didn't stop being ill. They only stopped dying. Do you know what a hundred years of that sounds like? I counted beds, so as to hear something else."],
    [him, "There was a visitor, by bed 6. That was Death. Quiet, very polite. They heard the music, and they went up to see, and they never came down. He's keeping them. On a dance floor."],
    [him, "It's the great orchestrion that does it, in his ballroom. It can be stopped by anybody who can get to it. But he will only open the door to somebody who has a partner. So find Death, and ask for the last dance."], [him, "I wrote down what flower they carried. It's in my ledger, in the ward. The rest you'll have to read upstairs."], ["player", "And if I stop it?"], [him, "Then my patients die. Every one. I've thought about it for a hundred years, and I can't tell you what to do. I'd only like it not to be me again."]], () => Story.learn(player, "corvane"));
  return true;
}
const boss = Boss.createBoss(SPEC, Doctor);
function register(api) { api.onNpcInteraction("Doctor Corvane", { "Talk-to": talk }); }
module.exports = { SPEC, DAMAGE, SAT, boss, talk, register };
