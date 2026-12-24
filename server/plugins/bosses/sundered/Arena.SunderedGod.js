"use strict";

/**
 * The three places of the fight in one instance and one pinned scene, so that going from one to another needs no
 * loading: the Reliquary, the Unmade (the same arena on the other side) and the inside of the god.
 *
 * Tiles are written relative to a place's middle, {dx, dy}: the same pair is the same spot in both worlds.
 * The outer ring is eight sectors, 0 north and clockwise. One that is missing is a hole.
 */
const S = require("./Shared.SunderedGod");

const WORLDS = ["reliquary", "unmade"];
const RIM = 12.3, INNER = 6.35, HEART_RIM = 8.2;
const HEART_RINGS = [{ from: 5.0, to: 6.7, tile: { dx: 0, dy: 1 } }, { from: 6.7, to: 8.6, tile: { dx: 0, dy: -1 } }];
/** Every tile of an arena that can be stood on while its sector is there. */
const TILES = [], HEART_TILES = [];
for (let dx = -13; dx <= 13; dx++) for (let dy = -13; dy <= 13; dy++) {
  const r = Math.hypot(dx, dy);
  if (r <= RIM && Math.max(Math.abs(dx), Math.abs(dy)) > 2) TILES.push({ dx, dy, r, compass: compassOf(dx, dy), sector: sectorOf(dx, dy) });
  if (r <= HEART_RIM && Math.max(Math.abs(dx), Math.abs(dy)) > 1) HEART_TILES.push({ dx, dy, r, compass: compassOf(dx, dy) });
}

/** Degrees clockwise from north. */
function compassOf(dx, dy) { return (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360; }
function sectorOf(dx, dy) { return Math.hypot(dx, dy) <= INNER ? -1 : Math.round(compassOf(dx, dy) / 45) % 8; }
/** How far apart two bearings are, 0 to 180. */
function apart(a, b) { return Math.abs(((a - b) % 360 + 540) % 360 - 180); }
function polar(compass, r) { const a = compass * Math.PI / 180; return { dx: Math.round(r * Math.sin(a)), dy: Math.round(r * Math.cos(a)) }; }

let AreaClass = null;
function areaClass() {
  if (AreaClass) return AreaClass;
  const { PrivateArea, Boundary } = S.core();
  AreaClass = class SunderedGodArea extends PrivateArea {
    constructor(fight) { super([new Boundary(1024, 1151, 5120, 5247, 0)]); this.fight = fight; }
    getName() { return "The Sundered God"; }
    isMulti() { return true; }
    allowSummonPet() { return false; }
    pinnedSceneBase() { return { x: 1024, y: 5120 }; }
    /** Drawn as an instance, so that coming and going rebuilds the scene: otherwise a client keeps the last fight's floor. */
    identityInstanceRegions() { return Object.values(S.CENTRE).map(([x, y]) => ((x >> 6) << 8) | (y >> 6)); }
    getMusicTrack() { return this.fight.inHeart ? S.MUSIC.HEART : S.MUSIC.FIGHT; }
    canAttack(attacker) { return attacker?.isNpc?.() ? false : null; }
    postLeave(mobile, logout) {
      this.remove(mobile);
      if (mobile.isPlayer?.()) this.fight.left(mobile.getAsPlayer(), logout);
    }
  };
  return AreaClass;
}

class Arena {
  constructor(fight) {
    this.fight = fight;
    this.area = new (areaClass())(fight);
    this.sectors = { reliquary: Array(8).fill(null), unmade: Array(8).fill(null) };
    this.marks = new Set();
    this.rifts = [];
    this.heartRings = HEART_RINGS.map((ring, i) => this.place(S.LOC[`heart_ring${i}`], this.tile("heart", ring.tile)));
    this.heartRim = HEART_RIM;
    for (const world of WORLDS) for (let k = 0; k < 8; k++) {
      if (world === "reliquary" || k % 2 === 0) this.build(world, k); else this.close(world, k, true);
    }
  }

  // ---------------------------------------------------------------- places
  tile(place, { dx, dy }) { const [x, y] = S.CENTRE[place]; return { x: x + dx, y: y + dy, z: 0 }; }
  /** Where someone is: { place, dx, dy, r }, or null outside the fight's map. */
  whereIs(entity) {
    const l = entity.getLocation(), x = l.getX(), y = l.getY();
    for (const [place, [cx, cy]] of Object.entries(S.CENTRE)) if (Math.abs(x - cx) <= 27 && Math.abs(y - cy) <= 27) return { place, dx: x - cx, dy: y - cy, r: Math.hypot(x - cx, y - cy) };
    return null;
  }
  place(id, tile, face = 0) {
    const { GameObject, ObjectManager } = S.core(), object = new GameObject(id, S.loc(tile), 10, face, this.area);
    ObjectManager.register(object, true); return object;
  }
  unplace(object) { if (object) S.core().ObjectManager.deregister(object, true); }
  animate(object, name) { for (const player of this.fight.players) player.getPacketSender().sendObjectAnimation(object, S.animation(name)); }

  // ---------------------------------------------------------------- sectors
  has(world, k) { return k === -1 || Boolean(this.sectors[world][k]); }
  present(world) { return [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => this.sectors[world][k]); }
  shape(k) { return k % 2 ? "ne" : "n"; }
  spot(k, straight, slant) { let t = k % 2 ? { dx: slant, dy: slant } : { dx: 0, dy: straight }; for (let i = 0; i < Math.floor(k / 2); i++) t = { dx: t.dy, dy: -t.dx }; return t; }
  close(world, k, closed) {
    const { RegionManager } = S.core();
    for (const t of TILES) if (t.sector === k) closed ? this.area.setClip(S.loc(this.tile(world, t)), RegionManager.BLOCKED_TILE) : this.area.removeClip(S.loc(this.tile(world, t)));
  }
  build(world, k, rising = false) {
    if (this.sectors[world][k]) return;
    const object = this.place(S.LOC[`${world}_sector_${this.shape(k)}`], this.tile(world, this.spot(k, 9, 6)), Math.floor(k / 2));
    this.sectors[world][k] = object; this.close(world, k, false);
    if (rising) this.animate(object, `sector_${this.shape(k)}_rise`);
  }
  /** It cracks and drops; whoever is on it goes with it (Fight.catchFallers). */
  drop(world, k) {
    const object = this.sectors[world][k]; if (!object) return;
    this.sectors[world][k] = null; this.close(world, k, true);
    this.animate(object, `sector_${this.shape(k)}_fall`); this.fight.in(4, () => this.unplace(object), true);
  }
  /** The ground a world has from now on. */
  shapeTo(world, wanted) { for (let k = 0; k < 8; k++) wanted.includes(k) ? this.build(world, k, true) : this.drop(world, k); }
  /** Marks sectors for `ticks`: "safe" (there will be ground) or "doom" (there won't). */
  mark(world, ks, kind, ticks) {
    for (const k of ks) {
      const object = this.place(S.LOC[`mark_${kind}_${this.shape(k)}`], this.tile(world, this.spot(k, 8, 5)), Math.floor(k / 2)); this.marks.add(object);
      this.fight.in(ticks, () => { this.marks.delete(object); this.unplace(object); }, true);
    }
  }

  // ---------------------------------------------------------------- rifts and the heart
  openRifts() {
    this.closeRifts(); const bearing = S.pick([0, 45, 90, 135]);
    for (const world of WORLDS) for (const b of [bearing, bearing + 180]) this.rifts.push(this.place(S.LOC.rift, this.tile(world, polar(b, b % 90 ? 6 : 5)), b % 180 === 90 ? 1 : 0));
  }
  closeRifts() { this.rifts.forEach((r) => this.unplace(r)); this.rifts = []; }
  dropHeartRing(i) {
    const object = this.heartRings[i]; if (!object) return;
    this.heartRings[i] = null; this.heartRim = HEART_RINGS[i].from; const { RegionManager } = S.core();
    for (const t of HEART_TILES) if (t.r > this.heartRim) this.area.setClip(S.loc(this.tile("heart", t)), RegionManager.BLOCKED_TILE);
    this.animate(object, `heart_ring${i}_fall`); this.fight.in(4, () => this.unplace(object), true);
  }
}

module.exports = { Arena, WORLDS, TILES, HEART_TILES, INNER, compassOf, sectorOf, apart, polar };
