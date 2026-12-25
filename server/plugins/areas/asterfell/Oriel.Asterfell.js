"use strict";

/**
 * Elder Oriel at the vigil, under four violet veils. They know what the star is, and they will not have it taken away.
 *   calls    "Give blood." "Feel it." "Stand in the light.": the three rules, one at a time, for a quarter of a minute. In the
 *            light the whole roof opens at the end of it: be under a veil
 *   shards   three times over, on you and beside you. Keep walking
 *   crook    "Come here, child." is a line; "Leave us be." is everything within two steps of them
 *   volley   "Look up." (Protect from Magic) or "Hold this." (Protect from Missiles), then once more, not always the same
 *   chains   from half of their health on: iron goes tight right across the hall, in rows, with room to stand between
 * Beaten, they sit down, and say why.
 */
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Boss = require("./Boss.Asterfell");
const Story = require("./Story.Asterfell");
const { NPC } = S;

const DAMAGE = { SHARD: [15, 24], HOOK: [18, 28], SWEEP: [18, 28], SHOT: [11, 18], SCRATCH: [1, 4], CHAIN: [16, 25], FLASH: [24, 34] };
const PACE = [4, 3], RULED = 24, OPENS = 9, TALKS = 100, { floor, middle: [MX, MY], veils } = S.PLACE.vigil;
const IN = [32, 20], SAT = [32, 40];
const SPEC = {
  name: "Oriel", build: "oriel", key: "oriel", keys: ["oriel"], room: (x, y) => S.inside("vigil", x, y), base: S.ROOMS.vigil, floor, roam: [21, 20, 43, 40], start: [32, 36], facing: [32, 20], hitpoints: 420, defence: 120, bonuses: [40, 45, 20, 45, 35],
  shade: veils.map(([x, y]) => [x, y, x + 3, y + 3]), parts: [1 / 2], away: TALKS + 10, spoken: ["owake", "oblood", "opain", "olight", "ohalf", "olast"], order: [["call", "shards", "hook", "volley", "sweep", "shards", "volley"], ["chains", "call", "shards", "volley", "hook", "chains", "sweep", "volley"]],
};
const CALLS = { blood: "oblood", pain: "opain", light: "olight" };
class Elder extends Boss.Fight {
  opens() {
    this.calls = ["blood", "pain", "light"]; this.speak("owake"); this.face(this.target()); this.tell("They don't get up at once. They put a hand on the wall behind them, the way you do on a cradle, and then they take hold of the crook.");
    this.in(5, () => { this.pose("invoke"); E.shake(this.here, 2); this.immune = false; this.next = this.clock + 3; });
  }
  closes() { this.rule = null; }
  follow(every) { if (!(this.held > this.clock)) super.follow(Math.max(every, 2)); }
  /** The star's own crying, called down on purpose. */
  call() {
    const rule = this.calls.shift(); this.calls.push(rule); this.rule = rule; this.speak(CALLS[rule]); this.pose("invoke"); for (const p of this.here) E.graphic([p], { blood: "blood", pain: "echo", light: "burn" }[rule], p.getLocation());
    this.tell({ blood: "Far above the star cries, low and deep. (Your prayers cost health)", pain: "Far above the star cries out. (You hit much harder, and a part of it comes back)", light: "The roof begins to open. (The light burns. Get under a veil before it opens all the way!)" }[rule]);
    const until = this.ruled = this.clock + RULED; this.in(RULED, () => { if (this.ruled === until) this.rule = null; });
    if (rule !== "light") return PACE[this.phase] + 1;
    for (const [x0, y0, x1, y1] of this.spec.shade) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if ((x + y) % 2 === 0) this.graphic("safe", x, y);
    this.held = this.clock + OPENS; this.in(OPENS, () => { if (this.busy) return; E.shake(this.here, 3); for (const [x, y] of this.boss.floor()) if ((x * 3 + y * 5) % 11 === 0) this.graphic("ray", x, y); for (const p of this.here) if (!this.boss.dark(p)) { this.graphic("burn", ...this.boss.local(p)); E.hurt(p, E.roll(DAMAGE.FLASH)); p.sendMessage("All of the light comes in at once. Under a veil there was shade."); } this.rule = null; this.ruled = 0; });
    return OPENS + PACE[this.phase];
  }
  shards() { this.pose("slam"); this.shout(S.pick(["It gave me this. And this.", "Hold out your hands.", "Don't run, you'll fall."])); for (let k = 0; k < 3; k++) this.in(2 * k, () => { if (this.busy) return; for (const p of this.here) { const [x, y] = this.boss.local(p); this.marked([[x, y], ...(k ? [[x + S.pick([-1, 1]), y], [x, y + S.pick([-1, 1])]] : [])], DAMAGE.SHARD, "shardfall"); } }); return PACE[this.phase] + 6; }
  hook() {
    const to = this.target(); if (!to) return 2; this.face(to); this.pose("stab"); this.shout(S.pick(["Come here, child.", "You'll hurt yourself."])); this.held = this.clock + 4;
    const [x, y] = this.middle, [px, py] = this.boss.local(to), dx = px - x, dy = py - y, d = Math.max(Math.abs(dx), Math.abs(dy)) || 1, row = new Map(); for (let k = 1; k <= d + 4; k++) { const u = x + Math.round(dx * k / d), v = y + Math.round(dy * k / d); for (const t of [[u, v], Math.abs(dx) > Math.abs(dy) ? [u, v + 1] : [u + 1, v]]) row.set(String(t), t); }
    this.marked([...row.values()], DAMAGE.HOOK, "ray"); return PACE[this.phase] + 3;
  }
  sweep() { this.pose("slam"); this.shout("Leave us be!"); this.held = this.clock + 5; const at = this.middle; this.marked(this.around(at, 2), DAMAGE.SWEEP, null, { warn: 4 }); this.in(4, () => { if (!this.busy) { this.graphic("wail", ...at); E.shake(this.here, 3); } }); return PACE[this.phase] + 4; }
  volley() { const all = { light: ["Look up.", "cast", "bolt", "PROTECT_FROM_MAGIC", "burn"], shard: ["Hold this.", "stab", "splinter", "PROTECT_FROM_MISSILES", "shardfall"] }; return super.volley([all[S.pick(["light", "shard"])], all[S.pick(["light", "shard"])]], DAMAGE.SHOT, DAMAGE.SCRATCH) + PACE[this.phase] - 2; }
  /** Rows of iron across the hall, two apart, and then the rows between them. */
  chains() {
    this.pose("invoke"); this.shout(S.pick(["Harl made them so smooth.", "It only wants to be held!"])); const across = Math.random() < .5, first = S.random(0, 3), of = (shift) => this.boss.floor().filter(([x, y]) => ((across ? y : x) + first + shift) % 4 < 2);
    this.marked(of(0), DAMAGE.CHAIN, "bolt", { warn: 4 }); this.in(4, () => { if (!this.busy) this.marked(of(2), DAMAGE.CHAIN, "bolt", { warn: 3 }); }); return PACE[this.phase] + 8;
  }
  part() { this.rule = null; this.ruled = 0; this.immune = true; this.next = Infinity; this.speak("ohalf"); this.pose("invoke"); E.shake(this.here, 4); this.tell("The chains in the wall go tight. On the other side something very big has begun to pull."); this.in(5, () => { this.immune = false; this.next = this.clock + 2; }); }
  falls(here) {
    this.tell("The crook goes rolling over the stone. Elder Oriel sits down on the floor, all at once, like somebody who has been standing for eleven years.", here); const at = this.boss.tile(...SAT); let them = null;
    E.later(4, () => { them = S.api().spawnNpc({ id: NPC.st_oriel_free, x: at.getX(), y: at.getY(), z: 0, wanderRadius: 0 }); them?.setPositionToFace(this.boss.tile(32, 30)); for (const p of here) if (E.alive(p)) { const first = !Story.of(p).oriel; Story.change(p, { oriel: true }); if (first) tale(p); } });
    E.later(TALKS, () => { if (them) S.api().removeNpc(them); });
  }
}
/** Their side of it. */
function tale(player) {
  const them = { id: NPC.st_oriel_free, name: "Elder Oriel" };
  S.say(player, [[them, "...Is it still breathing? Listen for me. I can't hear over my own heart. Is it?"], ["player", "It's breathing."], [them, "Good. Good."],
    [them, "Nine children, that winter. It was a fever. I'd brought every one of them into the world, and I put every one of them out of it. The youngest was four days old; they hadn't settled on a name."], [them, "The night after the last of them, I went up the hill to shout at whoever would listen. And something came down. Slowly. Crying. I know a newborn's cry. I ran."],
    [them, "It was burning. I picked it up anyway. That's my face, that's my eyes, I never minded. I thought: you've sent one back. You've sent ONE back, and I'm not going to let go of it."], [them, "And then the others came running, and they had such faces, and they asked me what it was. What would you have said?"],
    [them, "It began to pull, when it was six. It wants to go up. And if it goes, then they've bled for nothing. So I had chains made. For a child. I sat with it every night, and I told it that I was sorry, and I oiled the chains."],
    ["player", "It has to stop."], [them, "I know. I've known since before you were tall enough to knock. I only couldn't be the one."], [them, "It was being sung to, when it fell. We all heard it. I told them that they'd dreamt it. Corin has a line of it, and Wenna, and little Pim, and Hesper. Put it together. It'll be terrified of you. Sing it anyway."]], () => { Story.learn(player, "oriel"); Story.tell(player, Story.next(player)); });
}
const boss = Boss.createBoss(SPEC, Elder);
/** In by the last door of the Hollow, and out by it. */
function enter(player, go, box) {
  if (!Story.opened(player, "lens") && !Story.of(player).oriel) { box(player, "Locked. Somebody on the other side is talking, very gently, to somebody who doesn't answer."); return; }
  go(player, boss.tile(...IN), boss.fight || boss.resting ? "A round hall, and four violet veils. At the far end somebody very old is sitting with one hand flat against the wall. They don't turn round. 'Close the door, child, you're letting the light out.'" : "A round hall, and four violet veils. The crook is leaning against the wall.");
}
module.exports = { SPEC, DAMAGE, IN, boss, enter, tale };
