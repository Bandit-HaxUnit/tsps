"use strict";

/**
 * The star's crying. Every few minutes it cries, and for a minute one rule covers everybody on the map; then it is calm again.
 *   blood  prayers don't use prayer points: they take it out of your health instead
 *   pain   you hit half as hard again, and a fifth of what you deal comes back to you
 *   light  out in the light you hit harder and it burns; in the shade (a roof, a violet veil) you are safe and hit weaker
 * A rule belongs to where somebody stands, so it is over the moment they leave, and it holds nowhere else. What a rule takes never
 * kills: it stops at 1 for somebody in a fight, and at half their health for somebody who isn't.
 * The rooms may have a rule of their own (setRooms): the puzzles and both fights use the same three.
 */
const path = require("path");
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Banner = require("./Banner.Asterfell");
const Voice = require("../tour/Voice.Tour");

/** Ticks each part lasts. "silence": somebody has sent the star home. */
const LASTS = { calm: 300, cry: 9, rule: 100, silence: 500 };
const NEXT = { calm: "cry", cry: "rule", rule: "calm", silence: "calm" };
const RULES = {
  blood: { name: "Blood prayer", colour: "c0304a", under: "Your prayers cost health, not prayer points", cries: "The star cries, low and deep. Your heart answers it. (Blood prayer: prayers will cost health, not prayer points)", sound: "starblood", mark: "blood" },
  pain: { name: "Shared pain", colour: "d0609a", under: "You hit much harder, and a part of it comes back", cries: "The star cries out, sharp, as if somebody had struck it. (Shared pain: you will hit much harder, and a part of it comes back)", sound: "starpain", mark: "echo" },
  light: { name: "Starlight and shadow", colour: "b08a20", under: "Light: strong, but it burns. Shade: safe, but weak", cries: "The star cries, and the light goes white. Get under a roof or a veil. (Starlight and shadow: the light burns but you hit harder in it; the shade is safe)", sound: "starlight", mark: "burn" },
};
const ORDER = Object.keys(RULES);
const PAIN = { deals: 1.5, returns: 0.2 }, LIGHT = { deals: 1.35, shade: 0.7, burn: [2, 3], every: 4 }, BLOOD = { health: 2 }, SPARES = 0.5;

const state = { phase: "calm", clock: 0, rule: null, last: null };
const listeners = [];
const phase = () => state.phase, isSilent = () => state.phase === "silence";
/** Called with the new part and the one before, whenever it changes. */
const onChange = (listener) => { listeners.push(listener); };
let rooms = () => null, gentle = () => false;
/** rooms(player, room): the rule in there, or null. gentle(player): whether the star knows them and goes easy on them. */
const setRooms = (answer) => { rooms = answer; }, setGentle = (answer) => { gentle = answer; };

/** The rule somebody is under: "blood", "pain", "light" or null. */
function ruleOf(player) {
  if (!player?.isPlayer?.() || player.getPrivateArea?.() || S.watching(player)) return null;
  const room = S.roomAt(player.getLocation());
  if (room) return rooms(player, room);
  return state.phase === "rule" && S.local(player.getLocation()) ? state.rule : null;
}
let shadeIn = () => false;
/** shadeIn(player, room): whether they are in the dark in one of the rooms. */
const setShade = (answer) => { shadeIn = answer; };
const inShade = (player) => { const room = S.roomAt(player.getLocation()); return room ? shadeIn(player, room) : S.shaded(player.getLocation()); };

const isFighting = (player) => { const combat = player.getCombat(); return Boolean(combat.getTarget() || combat.getAttacker()); };
/** For ten minutes the rules take nothing from somebody the star knows (its blessing, Services). */
let ticks = 0;
const cheered = new WeakMap(), CHEER = 1000;
const cheer = (player) => { cheered.set(player, ticks + CHEER); }, isCheered = (player) => (cheered.get(player) ?? 0) > ticks;
/** Takes health, but leaves 1 to somebody who is fighting and half of it to somebody who isn't. Says how much it took. */
function cost(player, amount) {
  if (isCheered(player) && !S.roomAt(player.getLocation())) return 0;
  const left = player.getHitpoints(), floor = isFighting(player) ? 1 : Math.ceil(player.getSkillManager().getMaxLevel(S.core().Skill.HITPOINTS) * SPARES);
  const taken = Math.min(Math.floor(amount * (gentle(player) ? 0.5 : 1)), left - floor);
  if (taken > 0) E.hurt(player, taken); return Math.max(0, taken);
}

// ---------------------------------------------------------------- the three rules
const owed = new WeakMap();                                    // player -> what their prayers have used since they last paid
function onDrain(player, drain) {
  if (ruleOf(player) !== "blood") return drain;
  const point = 60 + 2 * player.getBonusManager().getOtherBonus()[S.core().BonusManager.PRAYER], sum = (owed.get(player) ?? 0) + drain, due = Math.floor(sum / Math.max(1, point));
  owed.set(player, sum - due * Math.max(1, point));
  if (due > 0 && cost(player, due * BLOOD.health) > 0) E.graphic([player], "blood", player.getLocation());
  return 0;
}
function onDamage({ attacker, target, damage }) {
  if (!attacker?.isPlayer?.() || !target?.isNpc?.()) return;
  const rule = ruleOf(attacker);
  if (rule === "pain") damage.multiplyDamage(PAIN.deals); else if (rule === "light") damage.multiplyDamage(inShade(attacker) ? LIGHT.shade : LIGHT.deals);
}
function onResolved({ attacker, target, hit }) {
  if (!attacker?.isPlayer?.() || !target?.isNpc?.() || ruleOf(attacker) !== "pain") return;
  const back = Math.floor(hit.getTotalDamage() * PAIN.returns); if (back > 0) E.later(1, () => { if (E.alive(attacker) && ruleOf(attacker) === "pain" && cost(attacker, back) > 0) E.graphic([attacker], "echo", attacker.getLocation()); });
}
function burn() {
  if (++ticks % LIGHT.every) return;
  for (const p of S.everybody()) if (ruleOf(p) === "light" && !inShade(p) && E.alive(p) && cost(p, E.roll(LIGHT.burn)) > 0) E.graphic([p], "burn", p.getLocation());
}

// ---------------------------------------------------------------- the clock, and what is seen and heard of it
const colour = (rule, text) => `<col=${RULES[rule].colour}>${text}</col>`;
const hears = (players, name) => { for (const p of players) if (!S.watching(p)) Voice.play(p, name); };
const tell = (text) => { for (const p of S.outdoors()) if (!S.watching(p)) p.sendMessage(text); };
function enter(next, rule = null) {
  const before = state.phase; state.phase = next; state.clock = 0;
  if (next === "cry") {
    state.rule = rule ?? S.pick(ORDER.filter((r) => r !== state.last)); state.last = state.rule;
    const here = S.outdoors(); tell(colour(state.rule, RULES[state.rule].cries)); hears(here, "starcry");
    for (const p of here) if (!S.watching(p)) { E.graphic([p], "cry", p.getLocation()); E.shake([p], 2); }
  } else if (next === "rule") {
    if (rule) state.rule = rule; state.rule ??= ORDER[0]; tell(colour(state.rule, `${RULES[state.rule].name}. ${RULES[state.rule].under}.`)); const here = S.outdoors(); hears(here, RULES[state.rule].sound);
    for (const p of here) if (!S.watching(p)) E.graphic([p], RULES[state.rule].mark, p.getLocation());
  } else { state.rule = null; if (before === "rule") { tell("<col=6a4a9a>The star has cried itself out. The sky lets go of you.</col>"); hears(S.outdoors(), "starcalm"); } }
  for (const listener of listeners) listener(next, before);
}
const seconds = (count) => Math.max(5, Math.ceil(count * 0.6 / 5) * 5);
/** What stands at the top of somebody's screen. */
function banner(player) {
  if (S.watching(player)) return null; const room = S.roomAt(player.getLocation()), rule = ruleOf(player);
  if (room) return rule ? [RULES[rule].name, RULES[rule].under] : null;
  if (!S.isOutdoors(player)) return null;
  if (state.phase === "cry") return ["The star is crying", `${RULES[state.rule].name}: ${RULES[state.rule].under.toLowerCase()}`];
  return rule ? [RULES[rule].name, `${RULES[rule].under} (${seconds(LASTS.rule - state.clock)}s)`] : null;
}
const loaded = new WeakSet();
function tick() {
  if (++state.clock >= LASTS[state.phase]) enter(NEXT[state.phase]);
  burn();
  for (const p of S.present()) { Banner.show(p, banner(p)); if (S.isOutdoors(p) && !loaded.has(p)) { loaded.add(p); Voice.load(p, ["starcry", "starcalm", ...ORDER.map((r) => RULES[r].sound)]); } }
}
/** Goes to a part at once, or to one of the rules. */
function turn(next) { if (RULES[next]) enter("rule", next); else enter(next); }

function command({ player, parts }) {
  const [word, more] = [parts?.[1], parts?.[2]].map((v) => String(v ?? "").toLowerCase());
  if (player.getRights() !== S.core().PlayerRights.NONE) { if (word === "cry") { enter("cry", RULES[more] ? more : null); return true; } if (RULES[word] || LASTS[word] && word !== "rule") { turn(word); return true; } }
  const left = Math.round((LASTS[state.phase] - state.clock) * 0.6), wait = left >= 90 ? `${Math.round(left / 60)} minutes` : `${left} seconds`;
  player.sendMessage(state.phase === "calm" ? `The star over Asterfell is quiet. It will cry again in about ${wait}.` : isSilent() ? "There is no star over Asterfell tonight." : state.phase === "cry" ? "The star over Asterfell is crying." : `${RULES[state.rule].name} lies over Asterfell for another ${left} seconds.`);
  return true;
}
/** Once every tour has been set up: the first of them clears the recordings. */
const start = () => Voice.add(path.join(__dirname, "cries"));
function register(api) {
  api.registerCustomInterface(Banner.definition());
  api.registerPrayerDrainRateModifier(onDrain);
  api.onCombatHitDamage(onDamage); api.onCombatHitResolved(onResolved);
  api.registerCommand("star", command, api.core.PlayerRights.NONE, "When the star over Asterfell cries");
}
module.exports = { LASTS, RULES, ORDER, BLOOD, PAIN, LIGHT, state, phase, isSilent, onChange, setRooms, setShade, setGentle, ruleOf, inShade, cheer, isFighting, cost, onDrain, onDamage, onResolved, turn, enter, tick, start, register };
