"use strict";

/** The Sundered God: ids and the small helpers every unit uses. Its assets are built by forge/sundered. */
const { npcs: NPC, locs: LOC, centre: CENTRE } = require("./ids.json");

const state = { api: null, found: new Map() };
const bind = (api) => { state.api = api; };
const api = () => state.api;
const core = () => state.api.core;

/** Where players go when they fall, leave or win: in front of the dark gate on Lampholm. */
const OUTSIDE = { x: 800, y: 4905, z: 0 };
const MUSIC = { FIGHT: 894, HEART: 893 };
const SOUND = { SLAM: 12513, SHATTER: 12454, BLAST: 12512, STAR: 12543, ROAR: 12619 };
/** Animation lengths and hit moments, in ticks, as forge/sundered/god.py times them. */
const PLANES = [0];

function named(kind, name) {
  const key = `${kind}:${name}`;
  if (!state.found.has(key)) {
    const { CacheDefinitions } = core();
    const id = { seq: () => CacheDefinitions.getSeqId(name), fx: () => CacheDefinitions.getCustomSpotanimId(name),
      iface: () => CacheDefinitions.getInterfaceId(name), component: () => CacheDefinitions.getComponentId(name) }[kind]();
    if (id === null || id === undefined) throw new Error(`[SunderedGod] no ${kind} named ${name}: run forge/sundered/install.cjs`);
    state.found.set(key, id);
  }
  return state.found.get(key);
}

const loc = (tile) => new (core().Location)(tile.x, tile.y, tile.z ?? 0);
const animation = (name) => new (core().Animation)(named("seq", `sundered_${name}`));
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
}

function graphic(players, name, tile, { delay = 0, height = 0 } = {}) {
  const { Graphic } = core();
  const at = loc(tile);
  for (const player of players) player.getPacketSender().sendGraphic(Object.assign(new Graphic(named("fx", `sundered_${name}`)), { delay, height }), at);
}

/** A shot that lands `end` client cycles from now (30 to a tick). Heights are in quarter tiles of 32. */
function shoot(area, from, to, name, { delay = 0, end = 90, startHeight = 0, endHeight = 32, angle = 12 } = {}) {
  const { Projectile } = core();
  const start = from.getLocation ? Projectile.centreOf(from) : loc(from);
  const target = to.getLocation ? Projectile.centreOf(to) : loc(to);
  new Projectile(start, target, to.getLocation ? to : null, named("fx", `sundered_${name}`), delay, end, startHeight, endHeight, area).withAngle(angle).sendProjectile();
}

/** Damage with no style, now. */
function hurt(player, amount) {
  const { HitDamage, HitMask } = core();
  if (amount <= 0 || player.getHitpoints() <= 0) return;
  player.addTickHit(player.decrementHealth(new HitDamage(Math.trunc(amount), HitMask.RED)));
}

function isProtected(player, style) {
  const { PrayerHandler } = core();
  return PrayerHandler.isActivated(player, style === "magic" ? PrayerHandler.PROTECT_FROM_MAGIC : PrayerHandler.PROTECT_FROM_MISSILES);
}

/** The whole screen tinted one colour, fading away over `cycles`; with `into`, it fades up to solid instead. */
function flash(player, colour, cycles = 40, into = false, solid = false) {
  const sender = player.getPacketSender(), overlay = named("iface", "fade_overlay");
  sender.sendSubInterface(named("component", "toplevel_osrs_stretch:overlay_atmosphere"), overlay, 1, {
    postScripts: [{ scriptId: 948, args: into ? [colour, 255, colour, 0, cycles] : [colour, solid ? 0 : 110, colour, 255, cycles] }],
  });
}
const endFlash = (player) => player.getPacketSender().closeSubInterface(named("component", "toplevel_osrs_stretch:overlay_atmosphere"));

function shake(players, amount) {
  for (const player of players) for (const slot of [0, 1, 2]) player.getPacketSender().sendCameraShake(slot, 0, slot === 1 ? amount : Math.ceil(amount / 2), 40);
}
const sound = (players, id, delay = 0) => { for (const player of players) player.getPacketSender().sendSound(id, 1, delay); };

function restore(player) {
  const { Skill } = core(), skills = player.getSkillManager();
  for (const skill of [Skill.HITPOINTS, Skill.PRAYER]) if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true);
}

module.exports = { NPC, LOC, CENTRE, OUTSIDE, MUSIC, SOUND, PLANES, bind, api, core, named, loc, animation, random, pick, shuffle, graphic, shoot, hurt, isProtected, flash, endFlash, shake, sound, restore };
