"use strict";

/**
 * The blizzard on the mountain. Away from a fire you get colder with every tick, twice as fast when a gust comes; at nothing it
 * begins to hurt. Fires burn down after a while, and midnight blows them all out: whoever comes by lights them again. Nobody
 * dies of it: who would, wakes at the last fire they sat by.
 */
const S = require("./Shared.Yulemourne");
const E = require("./Effects.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");

const NEAR = 3, WARMS = 12, LOSES = 2.5, GUST = { EVERY: 24, LASTS: 5, TIMES: 2 }, HURTS = [3, 7], BURNS = 700, FOOT = [92, 108], WIND = 2453, LIGHTING = 733;
/** Things that keep the cold out a little, and the one that keeps out half of it. */
const WARM_THINGS = new Set([6862, 6863, 6856, 6857, 10065, 10067, 1059, 1061, 50710]), LANTERN = 50711;
const FIRES = S.PLACE.beacons.map(([x, y]) => ({ x, y, lit: true, shown: null, until: 0 }));
const state = new Map();                                      // player -> { warmth, fire, told }
let clock = 0;

const windy = (l) => { const t = S.local(l); return Boolean(t) && l.getZ() === 0 && S.groundAt(l) === "mountain" && t[1] > 113; };
const gusting = () => clock % GUST.EVERY < GUST.LASTS;
const apart = (l, f) => { const [x, y] = S.local(l) ?? [-99, -99], gap = (p, a) => (p < a ? a - p : p > a + 1 ? p - a - 1 : 0); return Math.max(gap(x, f.x), gap(y, f.y)); };
const fireBy = (l) => FIRES.find((f) => f.lit && apart(l, f) <= NEAR);
function set(fire, lit) {
  if (fire.lit === lit) return;
  const { GameObject, ObjectManager } = S.core(), next = new GameObject(S.LOC[lit ? "beacon" : "beacon_dark"], S.at(fire.x, fire.y), 10, fire.face ?? 0, null);
  if (fire.shown) ObjectManager.replaceInPlace(fire.shown, next); else ObjectManager.register(next, true);
  fire.shown = next; fire.lit = lit; fire.until = clock + BURNS;
}
/** How much of the cold gets through what somebody wears: 1 is all of it. */
function thin(player) {
  const worn = player.getEquipment().getItems().filter((i) => i && i.getId() > 0).map((i) => i.getId());
  return Math.max(0.4, 1 - 0.08 * worn.filter((id) => WARM_THINGS.has(id)).length) * (worn.includes(LANTERN) ? 0.5 : 1);
}
/** 0 warm, 1 cold, 2 freezing: the snow closes in with it (Mood.Yulemourne). */
const stage = (player) => { const w = state.get(player)?.warmth ?? 100; return w > 55 ? 0 : w > 20 ? 1 : 2; };
const warmth = (player) => state.get(player)?.warmth ?? 100;
const TOLD = ["", "You can't feel your fingers. Find a fire.", "You are freezing. It would be so nice to sit down in the snow."];

function wake(player, mine) {
  const fire = mine.fire; player.getCombat().reset(); player.getMovementQueue().reset();
  player.moveTo(fire ? S.at(fire.x + (fire.x > 90 ? -1 : 2), fire.y) : S.at(...FOOT)); if (fire) set(fire, true);
  player.setHitpoints(Math.max(player.getHitpoints(), Math.ceil(player.getSkillManager().getMaxLevel(S.core().Skill.HITPOINTS) / 3))); mine.warmth = 100; mine.told = 0;
  player.sendMessage(fire ? "You sit down in the snow. Then there is a crackling, and you are lying by the last fire, and there are boot prints all round you. Very big ones." : "You wake at the foot of the mountain. Somebody has put your hat back on.");
}
function tick() {
  clock++;
  for (const fire of FIRES) if (fire.lit && fire.until && clock >= fire.until) { set(fire, false); E.graphic(E.around(S.at(fire.x, fire.y), 16), "snuff", S.at(fire.x, fire.y)); }
  const here = new Set(S.outdoors().filter((p) => E.alive(p) && windy(p.getLocation())));
  for (const player of state.keys()) if (!here.has(player)) state.delete(player);
  for (const player of here) {
    const l = player.getLocation(); if (!Midnight.isMorning()) for (let k = gusting() ? 3 : 2; k > 0; k--) E.graphic([player], "flurry", E.beside(l, S.random(-6, 5), S.random(-4, 7)));
    let mine = state.get(player);
    if (!mine) { state.set(player, mine = { warmth: 100, fire: null, told: 0 }); if (!Midnight.isMorning()) player.sendMessage("The wind takes your breath away. The way up goes from fire to fire: get warm at each before you go on."); }
    const fire = fireBy(l);
    if (fire) { if (mine.warmth < 100 && mine.warmth + WARMS >= 100) player.sendMessage("The feeling comes back into your fingers."); mine.fire = fire; mine.warmth = Math.min(100, mine.warmth + WARMS); if (stage(player) === 0) mine.told = 0; continue; }
    if (Midnight.isMorning()) { mine.warmth = 100; continue; }
    if (gusting() && clock % 2 === 0) E.graphic([player], "gust", l);
    if (clock % GUST.EVERY === 0) E.sound([player], WIND);
    mine.warmth = Math.max(0, mine.warmth - LOSES * thin(player) * (gusting() ? GUST.TIMES : 1));
    const now = stage(player); if (now > mine.told) { mine.told = now; player.sendMessage(`<col=2f5f8f>${TOLD[now]}</col>`); }
    if (mine.warmth <= 0 && clock % 3 === 0) { const blow = E.roll(HURTS); E.graphic([player], "chill", l); if (blow >= player.getHitpoints()) wake(player, mine); else E.hurt(player, blow); }
  }
}
function light(event) {
  if (!S.ours(event, "beacon_dark")) return false;
  const { player } = event, fire = FIRES.find((f) => apart(event.object?.getLocation?.() ?? player.getLocation(), f) === 0) ?? FIRES.find((f) => apart(player.getLocation(), f) <= 1); if (!fire) return false;
  player.performAnimation(new (S.core().Animation)(LIGHTING)); player.sendMessage("You kneel out of the wind and strike a light.");
  E.later(2, () => { if (fire.lit || !player.isRegistered?.() || apart(player.getLocation(), fire) > 2) return; set(fire, true); E.graphic(E.around(player.getLocation(), 16), "kindle", S.at(fire.x, fire.y)); player.sendMessage("It catches. You could cry, but it would freeze."); });
  return true;
}
function warmBy(event) { if (!S.ours(event, "beacon")) return false; event.player.sendMessage(warmth(event.player) >= 100 ? "You are as warm as you are going to get up here." : "You hold your hands so close that it hurts, and it is lovely."); return true; }
function register(api) {
  api.onObjectInteraction("Mountain fire", { Light: light, "Warm-by": warmBy });
  Midnight.onChange((hour) => { if (hour === "night") for (const fire of FIRES) set(fire, false); if (hour === "morning") for (const fire of FIRES) set(fire, true); });
}
module.exports = { FIRES, NEAR, windy, stage, warmth, thin, set, tick, register };
