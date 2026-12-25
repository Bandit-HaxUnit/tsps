"use strict";

/**
 * Hierarch Ansgar, at prayer in the chapel under the cathedral. They believe every word of it, and will not let anybody by.
 *   lances    three times over, on you and beside you. Keep walking
 *   ray       a line at somebody, two wide; "Peace!" is everything within two steps
 *   volley    "Kneel." (Protect from Magic) or "Hear." (Protect from Missiles), then once more, not always the same
 *   judgement the whole floor, but for the lit rings by the four pillars
 *   prayer    they kneel, and are healed, unless somebody stands beside them and stops it
 *   bells     from half of their health on: three rings going outwards, with room to step in behind each
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Boss = require("./Boss.Sanctevere");
const Story = require("./Story.Sanctevere");
const { NPC } = S;

const DAMAGE = { LANCE: [15, 24], RAY: [18, 28], PEACE: [18, 28], SHOT: [11, 18], SCRATCH: [1, 4], BELL: [17, 26], JUDGE: [24, 34] };
const PACE = [4, 3], TALKS = 100, HEALS = .06, { floor, middle: [MX, MY], pillars } = S.PLACE.chapel, IN = [32, 17], SAT = [32, 38];
/** A ring of light on the inner side of each pillar. */
const SAFE = pillars.map(([x, y]) => { const u = x < MX ? x + 3 : x - 2, v = y < MY ? y + 3 : y - 2; return [u - 1, v - 1, u + 1, v + 1]; });
const SPEC = {
  name: "Ansgar", build: "hierarch", key: "ansgar", keys: ["ansgar"], room: (x, y) => S.inside("chapel", x, y), base: S.ROOMS.chapel, floor, roam: [21, 17, 42, 41], start: [32, 38], facing: [32, 44], hitpoints: 420, defence: 120, bonuses: [40, 45, 20, 45, 35],
  shade: SAFE, parts: [1 / 2], away: TALKS + 10, spoken: ["angwake", "angjudge", "angkneel", "anghalf", "anglast"], order: [["lances", "ray", "volley", "judgement", "lances", "peace", "volley", "prayer"], ["bells", "volley", "lances", "judgement", "ray", "bells", "peace", "prayer", "lances", "volley"]],
};
class Priest extends Boss.Fight {
  opens() { this.speak("angwake"); this.face(this.target()); this.tell("They finish their prayer first. Then they get up off their knees, with one hand on the altar, and turn round."); this.in(5, () => { this.pose("invoke"); this.graphic("light", ...this.middle); this.immune = false; this.next = this.clock + 3; }); }
  follow(every) { if (!(this.held > this.clock)) super.follow(Math.max(every, 2)); }
  lances() { this.pose("slam"); this.shout(S.pick(["Be still, and it won't hurt.", "I don't want this!", "Let it in."])); for (let k = 0; k < 3; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = this.boss.local(p); this.marked([[x, y], ...(k ? [[x + S.pick([-1, 1]), y], [x, y + S.pick([-1, 1])]] : [])], DAMAGE.LANCE, "lance"); } }); return PACE[this.phase] + 6; }
  ray() {
    const to = this.target(); if (!to) return 2; this.face(to); this.pose("stab"); this.shout(S.pick(["Look at me!", "Go in the light."])); this.held = this.clock + 4;
    const [x, y] = this.middle, [px, py] = this.boss.local(to), dx = px - x, dy = py - y, d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, row = new Map(); for (let k = 1; k <= d + 4; k++) { const u = x + Math.round(dx * k / d), v = y + Math.round(dy * k / d); for (const t of [[u, v], Math.abs(dx) > Math.abs(dy) ? [u, v + 1] : [u + 1, v]]) row.set(String(t), t); }
    this.marked([...row.values()], DAMAGE.RAY, "light"); return PACE[this.phase] + 3;
  }
  peace() { this.pose("slam"); this.shout("Peace!"); this.held = this.clock + 5; const at = this.middle; this.marked(this.around(at, 2), DAMAGE.PEACE, null, { warn: 4 }); this.in(4, () => { if (!this.busy) { this.graphic("bell", ...at); E.shake(this.here, 3); } }); return PACE[this.phase] + 4; }
  volley() { const all = { light: ["Kneel.", "cast", "bolt", "PROTECT_FROM_MAGIC", "light"], word: ["Hear.", "shoot", "verdict", "PROTECT_FROM_MISSILES", "lance"] }; return super.volley([all[S.pick(["light", "word"])], all[S.pick(["light", "word"])]], DAMAGE.SHOT, DAMAGE.SCRATCH) + PACE[this.phase] - 2; }
  judgement() {
    this.pose("invoke"); this.speak("angjudge"); this.tell("Light is gathering under the whole floor. (Get into one of the green rings by the pillars!)"); this.held = this.clock + 9;
    for (const [x0, y0, x1, y1] of SAFE) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.graphic("safe", x, y);
    this.in(9, () => { if (this.busy) return; E.shake(this.here, 3); for (const [x, y] of this.boss.floor()) if ((x * 3 + y * 5) % 11 === 0) this.graphic("light", x, y); for (const p of this.here) if (!this.boss.dark(p)) { E.hurt(p, E.roll(DAMAGE.JUDGE)); p.sendMessage("The light comes up through the floor. In the rings by the pillars it was only warm."); } }); return 9 + PACE[this.phase];
  }
  prayer() {
    this.pose("dance"); this.speak("angkneel"); this.held = this.clock + 7; this.tell("They kneel, and the light begins to close their wounds. (Stand right beside them to stop it)"); const at = this.middle; for (const t of this.around(at, 1)) this.graphic("safe", ...t);
    this.in(6, () => { if (this.busy) return; if (this.here.some((p) => this.far(p, at) <= 1)) { this.shout("Don't touch me!"); return; } this.graphic("mend", ...at); this.npc.setHitpoints(Math.min(this.maximum, this.npc.getHitpoints() + Math.round(this.maximum * HEALS))); }); return PACE[this.phase] + 6;
  }
  bells() {
    this.pose("cast"); this.shout("Ring for them!"); this.held = this.clock + 10; const at = this.middle;
    [[1, 2], [3, 5], [6, 9]].forEach(([a, b], k) => this.in(3 * k, () => { if (this.busy) return; if (!k) this.graphic("bell", ...at); this.marked(this.boss.floor().filter(([x, y]) => { const d = Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])); return d >= a && d <= b; }), DAMAGE.BELL, "verdict"); })); return PACE[this.phase] + 9;
  }
  part() { this.immune = true; this.next = Infinity; this.speak("anghalf"); this.pose("invoke"); E.shake(this.here, 3); this.tell("They are listening to the wall behind the altar. On the other side of it somebody laughs, very quietly, and doesn't say anything."); this.in(5, () => { this.immune = false; this.next = this.clock + 2; }); }
  falls(here) {
    this.tell("The crosier falls, and rolls, and rings against the altar step. Behind the altar the wall swings open by itself. There is a stair. It is lit. It has been swept.", here); const at = this.boss.tile(...SAT); let them = null;
    E.later(4, () => { them = S.api().spawnNpc({ id: NPC.sv_ansgar_free, x: at.getX(), y: at.getY(), z: 0, wanderRadius: 0 }); them?.setPositionToFace(this.boss.tile(32, 44)); for (const p of here) if (E.alive(p)) { const first = !Story.of(p).ansgar && !Story.of(p).last; Story.change(p, { ansgar: true }); if (first) tale(p); } });
    E.later(TALKS, () => { if (them) S.api().removeNpc(them); });
  }
}
function tale(player) {
  const them = { id: NPC.sv_ansgar_free, name: "Hierarch Ansgar" };
  S.say(player, [["box", "They are not looking at you. They are looking at the hole in the wall, and at the chair just inside it, and the cushion on the chair."], [them, "I've prayed at that wall every night for thirty years. And I felt somebody there. I told people that. I told children."],
    ["player", "Somebody was there."], [them, "Yes. Sitting down. ...There's a cup. Look, it's still warm."], [them, "Isaure's list. 'Gone to their rest.' I blessed it. Every month I blessed it, she held it out and I put my hand on it, and I never once asked her to turn it over."],
    [them, "How many?"], ["player", "There's a ledger. It's very thick."], ["box", "They nod, a good many times. They take the gold ring off their finger, and they put it down on the step, straight, the way that somebody puts down something which isn't theirs."],
    [them, "It was good, you know. What we made. I wasn't lying to anybody. Nobody was hungry. What am I to do with that?"], [them, "Go down. Whoever it is. Ask them... no. Don't ask them anything. They're very easy to listen to."]], () => { Story.learn(player, "truth"); Story.tell(player, Story.next(player)); });
}
const boss = Boss.createBoss(SPEC, Priest);
function enter(player, go, box) {
  if (!Story.opened(player, "laboratory") && !Story.of(player).ansgar && !Story.of(player).last) { box(player, "The Unbroken Ring, and it is shut. Somebody is singing on the other side."); return; }
  go(player, boss.tile(...IN), boss.fight || boss.resting ? "A white chapel with four pillars. Hierarch Ansgar is on their knees before the altar, with their back to you, singing. They aren't guarding anything. They don't know that there is anything to guard." : "A white chapel with four pillars. The altar has been pushed aside, and there is nobody here.");
}
module.exports = { SPEC, DAMAGE, IN, SAFE, boss, enter, tale };
