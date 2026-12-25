"use strict";

/**
 * What each side thinks of somebody, from -50 to 100, shown at the top of the screen for as long as they are in Faelwyn.
 *   it rises  by carrying that side's dead home, by the errands of its captain, and a little by fighting its enemy
 *   it falls  by killing its elves
 * At 15 a side's gate opens, with its shop and its story in it. It never reaches the point at which they call anybody one of theirs,
 * and it never falls so low that the dead can't be carried and the captain at the gate has nothing for you to do.
 * Whoever fights in the truce is hunted by both armies until they have carried three of the dead home. Nobody ever loses anything by it.
 */
const S = require("./Shared.Faelwyn");
const Banner = require("./Banner.Faelwyn");
const Story = require("./Story.Faelwyn");
const Truce = require("./Truce.Faelwyn");

const LEAST = -50, MOST = 100, FIELD = [96, 69, 13], { homes: HOMES } = S.PLACE;
/** Where somebody who isn't welcome is put down again: outside the gate, on the road. */
const OUTSIDE = { silver: [68, 96], dusk: [123, 96] };
const LEVELS = [[Story.HONOUR, "honoured"], [30, "respected"], [Story.TRUST, "tolerated"], [0, "distrusted"], [-Infinity, "despised"]];
const level = (player, side) => Story.of(player).respect[side], word = (n) => LEVELS.find(([least]) => n >= least)[1], welcome = (player, side) => level(player, side) >= Story.TRUST;
const hunted = (player) => Story.of(player).amends > 0, inField = (location) => { const l = S.local(location); return Boolean(l) && location.getZ() === 0 && Math.hypot(l[0] - FIELD[0], l[1] - FIELD[1]) <= FIELD[2]; };
const SAID = { honoured: "They stand up when you come in. They still don't ask you to sit down.", respected: "They have stopped putting a hand on their swords when you walk past.", tolerated: "Their gate is open to you now, and so is their shop. They are watching your hands.", distrusted: "They wouldn't tell you if your cloak was on fire.", despised: "They know your face now. Their gate is shut." };
/** Adds to a side's respect and says so; `why` goes in front. */
function add(player, side, amount, why = "") {
  const was = level(player, side), now = Math.max(LEAST, Math.min(MOST, was + amount)); if (now === was) return now;
  Story.change(player, { respect: { ...Story.of(player).respect, [side]: now } });
  player.sendMessage(`<col=${now > was ? "2a5a4a" : "7a2020"}>${why}${S.SIDES[side]}: ${now > was ? "+" : ""}${now - was} respect (${now}, ${word(now)}).</col>`);
  if (word(now) !== word(was)) Story.tell(player, `The ${S.SIDES[side]}: ${SAID[word(now)]}`); show(player); return now;
}
/** Somebody has raised their hand in the truce. */
function breaks(player) {
  if (hunted(player)) return; Story.change(player, { amends: Story.AMENDS }); for (const side of Object.keys(S.SIDES)) add(player, side, -10);
  player.sendMessage("<col=a01010>Everybody in the forest has stopped, and is looking at you. Both armies pick up their swords. (You broke the truce, and both sides will hunt you. Carry three of the dead to the biers in the Quiet Field to make amends. You are safe in the field itself)</col>");
}
/** One of the dead has been carried home; whoever broke the truce owes that much less. */
function amends(player) {
  const left = Story.of(player).amends; if (!left) return; Story.change(player, { amends: left - 1 });
  Story.tell(player, left > 1 ? `Somebody nods to you. (${left - 1} more)` : "Aspen puts a hand on your shoulder, and takes it away again. It has been made good. Nobody is hunting you any more."); show(player);
}

let citadel = () => ({ side: "silver", share: 50 });
const setCitadel = (answer) => { citadel = answer; };
const cap = (text) => text[0].toUpperCase() + text.slice(1);
function lines(player) {
  const s = Story.of(player), { side, share } = citadel(), title = `Silverbough: ${cap(word(s.respect.silver))} ${s.respect.silver}     Duskbloom: ${cap(word(s.respect.dusk))} ${s.respect.dusk}`;
  return [title, s.amends ? `BOTH ARMIES ARE HUNTING YOU. Carry ${s.amends} more of the dead to the Quiet Field` : `${S.SIDES[side]} holds the citadel (${share}%)     ${Truce.active() ? `Truce for the dead: ${Truce.minutes(Truce.left())} left` : `The horn sounds in ${Truce.minutes(Truce.left())}`}`];
}
let quiet = () => false;                                       // the fight on the crown has a bar of its own there
const setQuiet = (answer) => { quiet = answer; };
const show = (player) => Banner.show(player, S.isHere(player) && !S.watching(player) && !quiet(player) ? lines(player) : null);

const warned = new WeakMap();
/** A gate has no door: whoever isn't welcome is turned round, and told how to become so. */
function gates(player) {
  if (player.getLocation().getZ() !== 0) return; const at = S.local(player.getLocation()), side = Object.keys(HOMES).find((k) => S.inBox(at, HOMES[k])); if (!side || welcome(player, side)) return;
  player.getMovementQueue().reset(); player.moveTo(S.at(...OUTSIDE[side])); if ((warned.get(player) ?? -20) + 10 > clock) return; warned.set(player, clock);
  player.sendMessage(`Two spears come down in front of you, quite gently, and you find that you are outside again. (The ${S.SIDES[side]}'s gate opens at ${Story.TRUST} respect; you have ${level(player, side)}. Carry their dead home, or ask the captain at the gate for something to do)`);
}
let clock = 0;
function tick() { clock++; for (const p of S.present()) { if (S.isHere(p) && !S.watching(p)) gates(p); if (clock % 2 === 0) show(p); } }
function command({ player }) { for (const side of Object.keys(S.SIDES)) Story.tell(player, `${S.SIDES[side]}: ${level(player, side)}, ${word(level(player, side))}. ${SAID[word(level(player, side))]}`); return true; }
function register(api) { api.registerCustomInterface(Banner.definition()); api.registerCommand("respect", command, api.core.PlayerRights.NONE, "What both sides of Faelwyn think of you"); }
module.exports = { LEAST, MOST, LEVELS, OUTSIDE, level, word, welcome, hunted, inField, add, breaks, amends, lines, setCitadel, setQuiet, gates, tick, register };
