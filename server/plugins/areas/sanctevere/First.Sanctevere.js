"use strict";

/**
 * The First Hierarch, who has been every one of them. In white and gold until half of their health is gone; then the face comes off.
 *   white    what Ansgar does, only better: lances, a ray, a volley of three, judgement with two rings of light instead of four, bells
 *   azrekhan claws    where you are, four times over, in a cross. Keep walking
 *            rite     nine spokes of shadow across the hall, and then the gaps between them
 *            dusk     all the lights go out but one patch, and it isn't where you are
 *            drain    a thread to somebody: get seven steps away, or stand behind nothing and lose your life to them
 *            step     they are beside you, and the floor under the two of you isn't safe
 *   the last fifth: all of it, faster, and the holy light as well
 */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Boss = require("./Boss.Sanctevere");
const Story = require("./Story.Sanctevere");
const { NPC } = S;

const DAMAGE = { LANCE: [17, 26], RAY: [22, 32], SHOT: [14, 22], SCRATCH: [2, 6], BELL: [20, 30], JUDGE: [30, 42], CLAW: [19, 29], RITE: [23, 33], DUSK: [30, 42], DRAIN: [14, 21], STEP: [24, 34] };
const PACE = [3, 3, 2], TALKS = 60, FAR = 7, { floor, middle: [MX, MY] } = S.PLACE.hall, IN = [32, 18], SAT = [34, 38];
const PATCHES = [[24, 24], [40, 24], [24, 37], [40, 37], [32, 21], [32, 35]];
const SPEC = {
  name: "The First Hierarch", build: "hierarch", key: "first", keys: ["first", "azrekhan"], room: (x, y) => S.inside("hall", x, y), base: S.ROOMS.hall, floor, roam: [20, 18, 43, 41], start: [32, 39], facing: [32, 14], hitpoints: 520, defence: 140, bonuses: [55, 55, 35, 45, 50],
  sees: (player) => !Story.of(player).first, parts: [1 / 2, 1 / 5], away: TALKS + 10, spoken: ["firwake", "firjudge", "firhalf", "zrewake", "zrerite", "zredusk", "zrelow", "zrelast"],
  order: [["lances", "volley", "judgement", "ray", "bells", "lances", "volley"], ["claws", "rite", "volley", "step", "dusk", "drain", "claws", "volley"], ["rite", "lances", "dusk", "step", "volley", "claws", "drain", "bells", "volley"]],
};
class First extends Boss.Fight {
  constructor(boss) { super(boss); this.build = "hierarch"; }
  pose(move) { E.pose(this.npc, this.build, move); }
  opens() { this.speak("firwake"); this.face(this.target()); this.tell("They put down their cup before they get up. They have Ansgar's face. They have everybody's face: it is hanging on the wall behind them, forty-three times."); this.in(6, () => { this.pose("invoke"); this.graphic("light", ...this.middle); this.immune = false; this.next = this.clock + 3; }); }
  follow(every) { if (!(this.held > this.clock)) super.follow(this.phase === 2 ? every : Math.max(every, 2)); }
  safe(tiles) { for (const t of tiles) this.graphic("safe", ...t); }

  // ---------------------------------------------------------------- in white
  lances() { this.pose("slam"); this.shout(S.pick(["You have a good step. So had she.", "Don't tire yourself. Tired people taste of nothing.", "This way. No? This way."])); for (let k = 0; k < 4; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = this.boss.local(p); this.marked([[x, y], [x + S.pick([-1, 1]), y], ...(k ? [[x, y + S.pick([-1, 1])]] : [])], DAMAGE.LANCE, "lance"); } }); return PACE[this.phase] + 8; }
  ray() {
    const to = this.target(); if (!to) return 2; this.face(to); this.pose("stab"); this.shout("Look here."); this.held = this.clock + 4;
    const [x, y] = this.middle, [px, py] = this.boss.local(to), dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1;
    this.marked(this.boss.floor().filter(([u, v]) => { const a = u - x, b = v - y, along = (a * dx + b * dy) / d; return along > 0 && Math.abs(a * dy - b * dx) / d < 1.6; }), DAMAGE.RAY, "light"); return PACE[this.phase] + 3;
  }
  volley() {
    const all = this.phase ? { light: ["Burn.", "cast", "drain", "PROTECT_FROM_MAGIC", "shadow"], word: ["Break.", "shoot", "verdict", "PROTECT_FROM_MISSILES", "claw"] } : { light: ["Kneel.", "cast", "bolt", "PROTECT_FROM_MAGIC", "light"], word: ["Hear.", "shoot", "verdict", "PROTECT_FROM_MISSILES", "lance"] };
    return super.volley(Array.from({ length: 3 }, () => all[S.pick(["light", "word"])]), DAMAGE.SHOT, DAMAGE.SCRATCH) + PACE[this.phase] - 2;
  }
  /** The two patches that are left alone, the nearest of them at least five steps off and within reach. */
  patches(n) { const to = this.target(), l = to ? this.boss.local(to) : [MX, MY], by = PATCHES.map((t) => [Math.max(Math.abs(t[0] - l[0]), Math.abs(t[1] - l[1])), t]).filter(([d]) => d >= 5).sort((a, b) => a[0] - b[0]); return by.slice(0, n).map(([, t]) => t); }
  everywhere(spots, damage, effect, ticks, said) {
    const good = spots.flatMap((t) => this.around(t, 1)), key = new Set(good.map(String)); this.safe(good); this.in(4, () => { if (!this.busy) this.safe(good); }); this.held = this.clock + ticks;
    this.in(ticks, () => { if (this.busy) return; E.shake(this.here, 4); for (const [x, y] of this.boss.floor()) if ((x * 3 + y * 5) % 11 === 0) this.graphic(effect, x, y); for (const p of this.here) if (!key.has(String(this.boss.local(p)))) { E.hurt(p, E.roll(damage)); p.sendMessage(said); } }); return ticks + PACE[this.phase];
  }
  judgement() { this.pose("invoke"); this.speak("firjudge"); this.tell("Light is gathering under the floor. (Two green rings are left. Get into one!)"); return this.everywhere(this.patches(2), DAMAGE.JUDGE, "light", 10, "The light comes up through the floor. In the rings it was only warm."); }
  bells() {
    this.pose("cast"); this.shout("Do you hear them, up there? They're for you."); this.held = this.clock + 13; const at = this.middle;
    [[1, 2], [3, 5], [6, 9]].forEach(([a, b], k) => this.in(4 * k, () => { if (this.busy) return; if (!k) this.graphic("bell", ...at); this.marked(this.boss.floor().filter(([x, y]) => { const d = Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])); return d >= a && d <= b; }), DAMAGE.BELL, "verdict"); })); return PACE[this.phase] + 11;
  }

  // ---------------------------------------------------------------- without the face
  claws() { this.pose("slam"); this.shout(S.pick(["Run, then. I like a little salt.", "I have buried cities.", "Your knees will go first."])); for (let k = 0; k < 4; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = this.boss.local(p); this.marked([[x, y], ...(k % 2 ? [[x + 1, y + 1], [x - 1, y - 1]] : [[x + 1, y], [x - 1, y]])], DAMAGE.CLAW, "claw"); } }); return PACE[this.phase] + 8; }
  rite() {
    this.pose("invoke"); this.speak("zrerite"); this.graphic("rite", MX, MY); this.held = this.clock + 9; const turn = Math.random() * Math.PI * 2, sector = Math.PI * 2 / 9;
    const of = (shift) => this.boss.floor().filter(([x, y]) => { const a = (Math.atan2(x - MX, y - MY) + turn + Math.PI * 4) % sector; return Math.hypot(x - MX, y - MY) > 1.5 && (shift ? a >= sector / 2 : a < sector / 2); });
    this.marked(of(0), DAMAGE.RITE, "shadow", { warn: 4 }); this.in(5, () => { if (!this.busy) this.marked(of(1), DAMAGE.RITE, "shadow", { warn: 4 }); }); return PACE[this.phase] + 9;
  }
  dusk() { this.pose("cast"); this.speak("zredusk"); this.tell("One after another the candles go out. (One light is left. Get to it!)"); for (const p of this.here) E.graphic([p], "dusk", p.getLocation()); return this.everywhere(this.patches(1), DAMAGE.DUSK, "shadow", 11, "The dark closes over you, and it has hands. There was still a light."); }
  drain() {
    const to = this.target(); if (!to) return 2; this.face(to); this.pose("cast"); this.shout("Come. You must be so tired."); this.held = this.clock + 10; to.sendMessage("Something has got hold of you by the breastbone, and it pulls. (Get seven steps away from them!)"); const at = this.middle;
    for (const k of [2, 4]) this.in(k, () => { if (!this.busy && this.boss.roomOf(to)) this.graphic("drain", ...this.boss.local(to)); });
    for (const k of [7, 9]) this.in(k, () => { if (this.busy || !E.alive(to) || !this.boss.roomOf(to) || this.far(to, at) >= FAR) return; this.graphic("drain", ...this.boss.local(to)); E.hurt(to, E.roll(DAMAGE.DRAIN)); this.graphic("mend", ...at); this.npc.setHitpoints(Math.min(Math.round(this.maximum * this.spec.parts[this.phase - 1]), this.npc.getHitpoints() + Math.round(this.maximum * .02))); }); return PACE[this.phase] + 9;
  }
  step() {
    const to = this.target(); if (!to) return 2; const spot = this.free(this.boss.local(to)); this.graphic("shadow", ...this.middle); this.npc.moveTo(this.boss.tile(...spot)); this.graphic("shadow", ...spot); this.held = this.clock + 5; this.shout("Here I am."); this.pose("slam");
    this.marked(this.around(spot, 2), DAMAGE.STEP, "claw", { warn: 4 }); this.in(4, () => { if (!this.busy) E.shake(this.here, 3); }); return PACE[this.phase] + 4;
  }

  // ---------------------------------------------------------------- the face
  part(phase) {
    this.immune = true; this.next = Infinity; if (phase === 2) { this.speak("zrelow"); this.pose("invoke"); E.shake(this.here, 5); this.tell("Every glass column in the hall goes dark. They have taken back the last of it."); this.in(4, () => { this.immune = false; this.next = this.clock + 2; }); return; }
    this.speak("firhalf"); this.pose("dance"); for (const p of this.here) p.getCombat().reset(); this.tell("They stop. They put both hands up to their own face, and feel along the jaw for the edge.");
    this.in(5, () => {
      const at = this.middle, old = this.npc, life = Math.round(this.maximum * this.spec.parts[0]); this.graphic("unmask", ...at); E.shake(this.here, 5); for (const player of this.shown) S.api().emitCustomEvent("boss-hud:hide", { player }); this.shown = new Set();
      const next = this.boss.make("azrekhan", ...at, this.maximum); if (!next) { this.end(); return; } this.npc = next; this.build = "azrekhan"; this.npc.setHitpoints(life); S.api().removeNpc(old); this.face(this.target()); this.unmasked = true;
    });
    this.in(7, () => { this.speak("zrewake"); this.pose("invoke"); this.tell("It is grey under there, and there are stones set in the bone. It is a Mahjarrat. It has been a Mahjarrat for two thousand years, and it says its name, since you are the first who ever asked: Azrekhan."); }); this.in(12, () => { this.immune = false; this.next = this.clock + 2; });
  }
  falls(here) {
    this.tell("Azrekhan goes down on one knee, and then, with great dignity, on both. The gold ring rolls away over the floor, and it is a long time before it falls over.", here);
    E.later(4, () => { for (const p of here) if (E.alive(p)) { Story.change(p, { first: true }); Story.tell(p, "They are alive. They can't get up. Talk to them, and decide what becomes of Sanctevere."); } });
  }
}
const boss = Boss.createBoss(SPEC, First);
/** Beaten, they sit by the chair for whoever still has to decide, and for nobody else; and that player doesn't see the next fight wait. */
function waits() { const at = boss.tile(...SAT), them = S.api().spawnNpc({ id: NPC.sv_azrekhan_free, x: at.getX(), y: at.getY(), z: 0, wanderRadius: 0 }); them?.setObserverFilter((p) => Story.of(p).first && !boss.fight); them?.setPositionToFace(boss.tile(32, 20)); }
/** Down behind the altar of the chapel. */
function enter(player, go, box) {
  if (!Story.of(player).ansgar && !Story.of(player).last) { box(player, "Close to the altar you can hear it quite clearly. Somebody behind the wall has just turned a page."); return; }
  go(player, boss.tile(...IN), boss.fight || boss.resting ? "A long white hall. On the walls hang the faces. At the far end somebody is sitting in a chair, with a cup, waiting for you to finish looking." : "A long white hall. The chair at the end of it is empty.");
}
module.exports = { SPEC, DAMAGE, IN, PATCHES, boss, waits, enter };
