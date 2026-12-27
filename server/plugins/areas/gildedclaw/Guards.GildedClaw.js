"use strict";

/**
 * The guards of one heist. Each walks a beat with a lamp in hand, and sees what its light falls on: seven tiles ahead of them, never
 * through a wall or a shut door. Every tile that is lit is seen and no other (shine). They say so the moment they notice somebody, stop,
 * and keep looking; it counts when that somebody is still there a breath later, sooner close by. Then they come and see. Above 70 they
 * run; whoever they have hold of for two ticks is put out, by way of the fountain.
 */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");

const SIGHT = 7, DIM = 3, NOTICE = 3, HOLD = 2, CLOSE = 3, STARE = 4, SHOWN = 16;
/** The beats: the tiles a guard walks between, three ways of each. All of a beat is in one room. */
const BEATS = {
  west: [[[64, 95], [74, 95]], [[74, 96], [64, 95], [70, 95]], [[66, 95], [74, 95], [70, 96]]],
  floor: [[[82, 98], [96, 110], [110, 98], [96, 96]], [[92, 96], [92, 112], [103, 112], [103, 96]], [[82, 105], [96, 99], [112, 105], [97, 112]]],
  back: [[[67, 126], [80, 126], [80, 130], [67, 130]], [[80, 123], [67, 123], [70, 130]], [[67, 129], [79, 129], [79, 122]]],
  east: [[[117, 98], [117, 117]], [[118, 116], [117, 104], [118, 97]], [[117, 110], [118, 98], [117, 117]]],
  rollers: [[[112, 123], [124, 122], [124, 129], [111, 129]], [[119, 129], [111, 126], [124, 122]], [[123, 129], [112, 124]]],
  vaults: [[[66, 135], [90, 135]], [[90, 136], [70, 135], [80, 135]], [[68, 136], [91, 136]]],
  vaults2: [[[99, 135], [126, 135]], [[126, 136], [108, 136], [98, 135]], [[100, 136], [124, 136]]],
};
/** People who are only there to play, and mind being disturbed. They see all round them, but not far. */
const PLAYING = { rollers: [["gc_guest2", 114, 125, 2], ["gc_guest3", 118, 128, 3], ["gc_guest2", 120, 126, 2]] };
const NAMES = { stage: "the stage", lobby: "the front hall", bar: "the bar", shop: "the prize counter", west: "the staff corridor", floor: "the gaming floor", back: "backstage", east: "the east corridor", rollers: "the high rollers' room", vaults: "the vault corridor", vaults2: "the vault corridor", kitchen: "the kitchens", teller: "the tellers' room", counting: "the counting room", laundry: "the laundry", backstage: "backstage", dock: "the loading dock", guards: "the guards' own room", office: "Mr. Vermeil's office", archive: "the archive", boiler: "the boiler room", hoard: "the vault", hall: "the gaming floor", balcony: "Mr. Vermeil's balcony", outside: "the street" };
/** "in the bar", but "on the gaming floor". */
const where = (room) => { const name = NAMES[room]; return name === "backstage" ? name : `${/floor|stage|balcony|street|dock/.test(name) ? "on" : "in"} ${name}`; };
const LOOKS = ["Hm?", "Who's there?", "Hello?", "What's that?"], SHOUTS = ["Stop!", "There!", "Oi!", "The bags! They've got the bags!", "Round the other side!"], LOST = ["Must've been the pipes.", "Nothing. Again.", "I need my supper."];

class Guard {
  constructor(heist, beat, key, tile) { this.heist = heist; this.beat = beat; this.kind = "guard"; this.npc = heist.make(key, ...tile); this.state = "walk"; this.leg = 0; this.wait = 2; this.look = [0, -1]; this.last = tile; this.until = 0; this.touch = new Map(); }
  get tile() { return S.jobLocal(this.npc.getLocation()); }
  get room() { return R.roomAt(...this.tile); }
  get off() { return this.state === "charmed"; }
  shout(text) { this.npc.forceChat(text); }
  face([x, y]) { const [a, b] = this.tile; if (a === x && b === y) return; this.look = [Math.sign(x - a), Math.sign(y - b)]; const dx = x - a, dy = y - b, r = Math.hypot(dx, dy); this.way = [dx / r, dy / r]; this.npc.setPositionToFace(S.jobAt(x, y)); }
  walk([x, y], run = false) { const q = this.npc.getMovementQueue(); q.setScriptedRun(run); const to = S.jobAt(x, y); S.core().PathFinder.calculateWalkRoute(this.npc, to.getX(), to.getY(), true); }
  halt() { const q = this.npc.getMovementQueue(); q.setScriptedRun(false); q.reset(); }
  /** Whether the light falls on a tile. */
  sees([x, y]) {
    const [a, b] = this.tile, dx = x - a, dy = y - b, d = Math.max(Math.abs(dx), Math.abs(dy)), far = this.heist.dark > this.heist.clock ? DIM : this.kind === "guest" ? 4 : SIGHT; if (this.off || d > far) return false;
    if (this.kind !== "guest" && d > 1) { const [u, v] = this.way ?? this.look, r = Math.hypot(dx, dy) * Math.hypot(u, v); if ((dx * u + dy * v) / r < .80) return false; }
    if (!d) return true; return this.heist.clear([a, b], [x, y]);
  }
  /** The tiles its light falls on, nearest first: [x, y, how far]. */
  lit() { if (this.off || this.kind === "guest") return []; const [a, b] = this.tile, out = []; for (let x = a - SIGHT; x <= a + SIGHT; x++) for (let y = b - SIGHT; y <= b + SIGHT; y++) if (R.roomAt(x, y) !== "outside" && this.sees([x, y])) out.push([x, y, S.apart([a, b], [x, y])]); return out; }
  /** Somebody has just been noticed: no further, and eyes on them. */
  stare(tile) { if (this.kind === "guest") return this.face(tile); if (this.off || this.state === "hunt") return; this.halt(); this.face(tile); if (this.state !== "stare") { this.state = "stare"; this.until = this.heist.clock + STARE; } this.goal = tile; }
  distract(ticks, tile) { this.state = "charmed"; this.until = this.heist.clock + ticks; this.halt(); if (tile) this.face(tile); }
  /** Somebody is heard or seen there: they go and look. */
  check(tile) { if (this.off || this.state === "hunt" || this.kind === "guest") return; this.state = "check"; this.goal = tile; this.until = this.heist.clock + 14 + 2 * R.route(this.room, R.roomAt(...tile))?.length; }
  tick() {
    if (this.kind === "guest") { if (this.off && this.heist.clock >= this.until) { this.state = "walk"; this.shout("Where was I?"); this.halt(); this.face(this.home); } return; }
    const now = this.tile, h = this.heist; if (now[0] !== this.last[0] || now[1] !== this.last[1]) { this.look = [now[0] - this.last[0], now[1] - this.last[1]]; this.way = this.look; this.last = now; this.still = 0; } else this.still = (this.still ?? 0) + 1;
    if (this.off) { if (h.clock < this.until) return; this.state = "walk"; this.wait = 2; }
    if (h.hunting) return this.hunt(); if (this.state === "hunt") { this.state = "walk"; this.halt(); this.shout(S.pick(LOST)); }
    if (this.state === "stare") { if (h.clock < this.until) return; this.check(this.goal); }
    if (this.state === "check") { if (S.apart(now, this.goal) <= 1 || h.clock >= this.until || this.still > 4) { if (h.clock >= this.until || S.apart(now, this.goal) <= 1) { this.state = "walk"; this.wait = 4; this.shout(S.pick(LOST)); } else this.seek(this.goal); } else if (h.clock % 2 === 0) this.seek(this.goal); return; }
    const route = this.route, to = route[this.leg % route.length]; if (this.room !== this.home) return this.go(route[0], this.home, false);
    if (S.apart(now, to) === 0 || this.still > 8) { if (this.wait-- > 0) { if (this.wait === 1) this.face(route[(this.leg + 1) % route.length]); return; } this.leg++; this.wait = 3; this.still = 0; this.walk(route[this.leg % route.length]); } else if (this.still > 1) this.walk(to);
  }
  /** Goes to look at a place, through whatever doors there are. */
  seek(tile) { const room = R.roomAt(...tile); if (R.hall(room) === R.hall(this.room)) { this.face(tile); this.walk(tile); } else this.go(tile, room, false); }
  /** Through the doors between here and there, opening what is shut: they have the keys. Not a door that somebody is leaning against. */
  go(tile, room, run) {
    const here = this.room, way = R.route(here, room, (k) => this.heist.isHeld(k)); if (!way) { if (this.heist.clock % 6 === 0) this.shout("They've blocked the door!"); return; }
    if (!way.length) return this.walk(tile, run); const [key] = way, door = this.heist.sides(key, here); if (!door) return this.walk(tile, run);
    if (S.apart(this.tile, door.near) === 0) { if (!this.heist.isOpen(key)) { this.heist.openDoor(key, "guard"); return; } this.walk(door.far, run); } else this.walk(door.near, run);
  }
  hunt() {
    this.state = "hunt"; const h = this.heist, prey = h.inside().filter((p) => !h.hidden(p)).map((p) => [p, S.jobLocal(p.getLocation())]).sort((a, b) => S.apart(a[1], this.tile) - S.apart(b[1], this.tile))[0]; if (!prey) return; const [player, tile] = prey, gap = S.apart(tile, this.tile), run = h.clock % 4 !== 3;
    if (gap <= 1 && h.clear(this.tile, tile)) { this.face(tile); const n = (this.touch.get(player) ?? 0) + 1; this.touch.set(player, n); if (n === 1) S.tell(player, "They have hold of your sleeve. Pull!"); if (n > HOLD) { this.touch.clear(); h.caught(player); } return; }
    this.touch.set(player, 0); if (h.clock % 9 === this.leg % 9) this.shout(S.pick(SHOUTS)); if (h.clock % 2 === 0 || gap < 4) this.go(tile, R.roomAt(...tile), run);
  }
}
/** The guards of a job, on the beats this night gives them. */
function post(heist) {
  const { night, job } = heist, out = [];
  R.JOBS[job].guards.forEach((beat, k) => { const how = night.beats[beat], route = BEATS[beat][how.route], turned = how.turned ? [...route].reverse() : route, g = new Guard(heist, beat, k % 2 ? "gc_guard2" : "gc_guard", turned[0]); g.route = turned; g.home = R.roomAt(...turned[0]); g.leg = 0; out.push(g); });
  if (R.JOBS[job].key === "rollers") for (const [key, x, y, side] of PLAYING.rollers) { const g = new Guard(heist, "rollers", key, [x, y]); g.kind = "guest"; g.home = [x + [-1, 0, 1, 0][side], y + [0, 1, 0, -1][side]]; g.route = [[x, y]]; g.face(g.home); out.push(g); }
  return out;
}
/** The guards' light on the floor, for whoever is near enough to see it. */
function shine(heist) {
  const near = heist.players.map((p) => [p, S.jobLocal(p.getLocation())]).filter(([, t]) => t), done = new Map(near.map(([p]) => [p, new Set()])), kind = heist.hunting ? "red" : "lit";
  for (const g of heist.guards) { const to = near.filter(([, t]) => S.apart(t, g.tile) <= SHOWN); if (!to.length) continue; for (const [x, y, d] of g.lit()) { const who = to.filter(([p]) => { const had = done.get(p), k = x * 200 + y; return !had.has(k) && had.add(k); }).map(([p]) => p); if (who.length) E.graphic(who, `${kind}_${d <= 2 ? "near" : d <= 5 ? "mid" : "far"}`, S.jobAt(x, y)); } }
}
module.exports = { where, CLOSE, STARE, shine, SIGHT, NOTICE, HOLD, BEATS, PLAYING, NAMES, Guard, post };
