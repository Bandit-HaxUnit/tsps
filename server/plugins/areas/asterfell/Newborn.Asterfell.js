"use strict";

/**
 * The star, in its bowl under the open sky. It is as big as a barn, a few years old, chained by both hands and frightened out of
 * its wits. Nobody hits the child: blows break the shell of splinters that has grown on it. It has no words. What it does goes
 * by what it is crying: blood, then pain, then light, a third of the fight each.
 *   hands    both of them come down round it: get back
 *   reach    along a line at somebody, two hands wide
 *   tears    four falls of them, where you are. Keep walking
 *   sobs     a whimper (Protect from Magic) or a shriek (Protect from Missiles), then once more
 *   wail     pain: every other wedge of the bowl, and then the rest
 *   blaze    light: all of it at once. Be on one of the five dark ledges
 * At the end of each part it holds its breath, and you can sing: one line of the lullaby to each note on the ground, in turn.
 * What is missed frightens it a little stronger. After the last lullaby it falls asleep.
 */
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Boss = require("./Boss.Asterfell");
const Story = require("./Story.Asterfell");
const Voice = require("../tour/Voice.Tour");
const { NPC } = S;

const DAMAGE = { HANDS: [24, 35], REACH: [24, 35], TEAR: [18, 28], SOB: [16, 26], SCRATCH: [5, 10], WAIL: [22, 32], BLAZE: [30, 42] };
const { floor, middle: [MX, MY], ledges } = S.PLACE.cradle, PACE = [4, 3, 2], RULES = ["blood", "pain", "light"], IN = [32, 16], STAYS = 150, HEALS = .07, NOTE = { first: 8, each: 7 }, HALF = 2;
/** Where the notes may lie: round it, in reach of each other. */
const RING = Array.from({ length: 8 }, (_, k) => [MX + Math.round(8 * Math.sin(k * Math.PI / 4)), MY + Math.round(8 * Math.cos(k * Math.PI / 4))]);
const SPEC = {
  name: "The star", build: "starchild", key: "newborn", keys: ["newborn"], room: (x, y) => S.inside("cradle", x, y), base: S.ROOMS.cradle, floor, roam: [MX - HALF, MY - HALF, MX - HALF, MY - HALF], start: [MX - HALF, MY - HALF], facing: [MX, 14], hitpoints: 540, defence: 140, bonuses: [50, 50, 35, 40, 50],
  shade: ledges.map(([x, y]) => [x - 1, y - 1, x + 1, y + 1]), parts: [2 / 3, 1 / 3], away: STAYS + 10, spoken: ["starcry", "starcalm", "starblood", "starpain", "starlight"],
  order: [["tears", "hands", "sobs", "reach", "tears", "sobs"], ["wail", "reach", "sobs", "hands", "tears", "wail", "sobs"], ["blaze", "reach", "tears", "sobs", "hands", "tears"]],
};
class Child extends Boss.Fight {
  get middle() { return [MX, MY]; }
  hear(name) { for (const p of this.here) Voice.play(p, name); }
  opens() {
    this.sung = false; this.hear("starcry"); this.pose("invoke"); this.tell("It sees you. It pulls both its hands back as far as the chains will go, and screams."); E.shake(this.here, 4);
    this.tell("(Its shell of splinters is what you hit. The whimper is light, the shriek is splinters.)"); this.in(6, () => { this.cries(0); this.immune = false; this.next = this.clock + 3; });
  }
  closes() { this.rule = null; }
  follow() { const to = this.target(); if (to && this.clock % 3 === 0) this.face(to); }
  cries(phase) { this.rule = RULES[phase]; this.hear({ blood: "starblood", pain: "starpain", light: "starlight" }[this.rule]); this.tell({ blood: "It cries low and deep. Your heart answers it. (Your prayers cost health)", pain: "It cries out sharp. (You hit much harder, and a part of it comes back)", light: "It cries, and goes white. (The light burns but you hit harder in it; the dark ledges are safe)" }[this.rule]); for (const p of this.here) E.graphic([p], ["blood", "echo", "burn"][phase], p.getLocation()); }

  // ---------------------------------------------------------------- what it does because it is afraid
  hands() { this.pose("slam"); this.shout("*raises both hands*"); this.marked(this.around([MX, MY], HALF + 2), DAMAGE.HANDS, null, { warn: 4 }); this.in(4, () => { if (!this.busy) { this.graphic("wail", MX, MY); E.shake(this.here, 4); } }); this.drop(3); return PACE[this.phase] + 4; }
  /** From the second part on it can't stop crying while it does anything else. */
  drop(after) { if (this.phase) this.in(after, () => { if (!this.busy) for (const p of this.here) this.marked([this.boss.local(p)], DAMAGE.TEAR, "shardfall"); }); }
  reach() {
    const to = this.target(); if (!to) return 2; this.face(to); this.pose("swing"); this.shout("*reaches out*"); const [px, py] = this.boss.local(to), dx = px - MX, dy = py - MY, d = Math.hypot(dx, dy) || 1;
    this.marked(this.boss.floor().filter(([x, y]) => { const u = x - MX, v = y - MY, along = (u * dx + v * dy) / d, off = Math.abs(u * dy - v * dx) / d; return along > 1 && off < 1.6; }), DAMAGE.REACH, "ray"); this.drop(2); return PACE[this.phase] + 3;
  }
  tears() { this.pose("block"); this.shout("*sobs*"); for (let k = 0; k < 4; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = this.boss.local(p); this.marked([[x, y], [x + S.pick([-1, 1]), y + S.pick([-1, 0, 1])], ...(this.phase ? [[x + S.pick([-2, 2]), y], [x, y + S.pick([-1, 1])]] : [])], DAMAGE.TEAR, "shardfall"); } }); return PACE[this.phase] + 6; }
  sobs() { const all = [["*whimpers*", "cast", "bolt", "PROTECT_FROM_MAGIC", "burn"], ["*shrieks*", "swing", "splinter", "PROTECT_FROM_MISSILES", "shardfall"]]; return this.volley([S.pick(all), S.pick(all), ...(this.phase === 2 ? [S.pick(all)] : [])], DAMAGE.SOB, DAMAGE.SCRATCH) + PACE[this.phase] - 2; }
  wail() {
    this.pose("invoke"); this.shout("*wails*"); this.hear("starpain"); const turn = S.random(0, 1), wedge = (shift) => this.boss.floor().filter(([x, y]) => Math.hypot(x - MX, y - MY) > HALF + 1 && (Math.floor((Math.atan2(x - MX, y - MY) + Math.PI) / (Math.PI / 4)) + turn + shift) % 2 === 0);
    this.marked(wedge(0), DAMAGE.WAIL, "wail", { warn: 4 }); this.in(4, () => { if (!this.busy) this.marked(wedge(1), DAMAGE.WAIL, "wail", { warn: 4 }); }); return PACE[this.phase] + 9;
  }
  blaze() {
    this.pose("invoke"); this.shout("*takes a deep breath*"); this.hear("starlight"); this.tell("It is going to scream. Get into the dark!"); for (const [x0, y0, x1, y1] of this.spec.shade) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.graphic("safe", x, y);
    this.in(8, () => { if (this.busy) return; E.shake(this.here, 5); for (const [x, y] of this.boss.floor()) if ((x * 3 + y * 5) % 11 === 0) this.graphic("ray", x, y); for (const p of this.here) if (!this.boss.dark(p)) { this.graphic("burn", ...this.boss.local(p)); E.hurt(p, E.roll(DAMAGE.BLAZE)); p.sendMessage("For a moment there is nothing but light. On the dark ledges there was shade."); } });
    return PACE[this.phase] + 9;
  }

  // ---------------------------------------------------------------- the lullaby
  /** Four notes round it, one after another; somebody has to be standing on each when its line is due. */
  lullaby(then) {
    this.immune = true; this.next = Infinity; this.queue = []; this.rule = null; this.pose("block"); this.shout("*holds its breath*"); this.hear("starcalm"); for (const p of this.here) p.getCombat().reset();
    this.tell("It has stopped to breathe. Now: sing to it! Stand on each note as it lights up."); const near = this.target(), [x, y] = near ? this.boss.local(near) : [MX, 20], way = S.pick([-1, 1]);
    let k0 = RING.map((t, k) => [Math.hypot(t[0] - x, t[1] - y), k]).sort((a, b) => a[0] - b[0])[0][1]; let heard = 0;
    Story.SINGERS.forEach((who, k) => {
      const spot = RING[((k0 + way * k) % 8 + 8) % 8], falls = NOTE.first + NOTE.each * k, patch = this.around(spot, 1), shows = falls - (k ? NOTE.each : NOTE.first - 1);
      for (let t = shows; t < falls; t += 3) this.in(t, () => { if (this.over) return; for (const s of patch) this.graphic("safe", ...s); this.graphic("note", ...spot, { height: 90 }); });
      this.in(falls, () => {
        if (this.over) return; const singer = this.here.find((p) => patch.some((s) => String(s) === String(this.boss.local(p))));
        if (singer) { heard++; singer.forceChat(Story.LINES[who][1]); this.graphic("mend", ...spot); this.graphic("hush", MX, MY); return; }
        this.shout("*whimpers*"); this.tell("Nobody sang. It pulls at its chains, and the splinters grow."); this.npc.setHitpoints(Math.min(this.maximum, this.npc.getHitpoints() + Math.round(this.maximum * HEALS)));
      });
    });
    this.in(NOTE.first + NOTE.each * 3 + 3, () => { if (!this.over) then(heard); });
  }
  part(phase) { this.lullaby((heard) => { this.tell(heard === 4 ? "It listened to all of it. Then something in it hurts again, and it remembers to be afraid." : "It almost listened."); this.pose("invoke"); E.shake(this.here, 3); this.cries(phase); this.immune = false; this.next = this.clock + 3; }); }
  /** It can't be killed. With the last of the shell off it, it is sung to; if they get all of it wrong, there's more to do. */
  survives() {
    if (this.sung) return false; this.npc.setHitpoints(1); if (this.phase < this.spec.parts.length) { this.npc.setHitpoints(Math.max(1, Math.round(this.maximum * this.spec.parts[this.phase]))); return true; } if (this.closing) return true; this.closing = true;
    this.tell("The last of the splinters falls off. There is only the child, with its hands up in front of its face.");
    this.lullaby((heard) => {
      if (heard < 2) { this.closing = false; this.tell("It didn't hear you. It is crying again."); this.npc.setHitpoints(Math.max(this.npc.getHitpoints(), Math.round(this.maximum * .12))); this.cries(2); this.immune = false; this.next = this.clock + 3; return; }
      this.sung = true; this.immune = false; this.shout("*yawns*"); this.tell("Its eyes close. It puts out one hand, and finds your sleeve, and holds on to it."); this.npc.setHitpoints(1); const { HitDamage, HitMask } = S.core(); this.npc.addTickHit(this.npc.decrementHealth(new HitDamage(1, HitMask.RED)));
    }); return true;
  }
  falls(here) {
    E.later(5, () => {
      const at = this.boss.tile(...this.spec.start), calm = S.api().spawnNpc({ id: NPC.st_newborn_calm, x: at.getX(), y: at.getY(), z: 0, wanderRadius: 0 }); calm?.setScriptedMovement(true); calm?.setPositionToFace(this.boss.tile(MX, 14)); E.later(STAYS, () => { if (calm) S.api().removeNpc(calm); });
      for (const p of here) if (E.alive(p)) { Story.change(p, { star: true, trying: false }); Voice.play(p, "starcalm"); E.graphic([p], "hush", this.boss.tile(MX, MY)); p.sendMessage("<col=6a4a9a>The star is asleep. It is the first time in eleven years that nobody in Asterfell hurts. Talk to it, when it wakes, and decide what becomes of it.</col>"); }
    });
  }
}
const boss = Boss.createBoss(SPEC, Child);
module.exports = { SPEC, DAMAGE, RING, IN, boss };
