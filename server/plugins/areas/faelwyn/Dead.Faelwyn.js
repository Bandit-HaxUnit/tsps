"use strict";

/** Carrying the dead home: one at a time, at a walk, to a bier of their own side by Seren's pool. It is worth more in the truce, and it is how somebody who broke it makes amends. */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Respect = require("./Respect.Faelwyn");
const Story = require("./Story.Faelwyn");
const Truce = require("./Truce.Faelwyn");
const War = require("./War.Faelwyn");
const ITEM = { silver: 50760, dusk: 50761 }, HOME = 5, TRUCE = 8;
const carrying = (player) => Object.keys(ITEM).find((side) => player.getInventory().contains(ITEM[side])) ?? null, carriers = new Set(); let laid = () => {};
const onLaid = (listener) => { laid = listener; };
function carry(event) {
  const side = Object.keys(ITEM).find((k) => S.ours(event, `fallen_${k}`)); if (!side) return false; const { player } = event, { Item, Animation } = S.core();
  if (carrying(player)) { player.sendMessage("You have somebody in your arms already. One at a time."); return true; } if (player.getInventory().getFreeSlots() < 1) { player.sendMessage("You need both your hands for this. (Make one free space in your pack)"); return true; }
  const l = event.object?.getLocation?.() ?? event.location, body = l && War.bodyAt(l); if (!body || !War.lift(body)) return true;
  player.performAnimation(new Animation(827)); player.getInventory().add(new Item(ITEM[side], 1)); carriers.add(player); player.sendMessage(`You pick them up. They weigh hardly anything. (Take them to a ${S.SIDES[side]} bier in the Quiet Field, by the statue of Seren, in the south)`); return true;
}
function down(event) {
  const side = Object.keys(ITEM).find((k) => S.ours(event, `bier_${k}`)); if (!side) return false; const { player } = event, has = carrying(player);
  if (!has) { player.sendMessage("A bed of fresh leaves. Somebody will need it before evening."); return true; } if (has !== side) { player.sendMessage(`This bier is the ${S.SIDES[side]}'s. An elf of the other side takes your elbow, and turns you round, without a word.`); return true; }
  player.getInventory().deleteNumber(ITEM[side], 1); carriers.delete(player); player.performAnimation(new (S.core().Animation)(827)); const at = event.object?.getLocation?.() ?? player.getLocation(); E.graphic(E.around(player.getLocation(), 20), "petals", at);
  const truce = Truce.active(); player.sendMessage(S.pick(["You lay them down, and somebody you hadn't noticed puts a leaf on their eyes.", "You lay them down. From the other side of the pool an enemy of theirs bows, very low.", "You lay them down. Nobody says anything. It is the kindest silence you have ever been in."]));
  Respect.add(player, side, truce ? TRUCE : HOME); Respect.add(player, S.other(side), truce ? 3 : 1); Respect.amends(player); Story.change(player, { carried: Story.of(player).carried + 1 }); laid(player, side); return true;
}
/** Nobody runs with the dead, or takes them out of the forest. */
function tick() {
  for (const p of [...carriers]) {
    if (p.isRegistered?.() === false) { carriers.delete(p); continue; } const side = carrying(p); if (!side) { carriers.delete(p); continue; }
    if (S.isHere(p)) { if (p.isRunningReturn?.()) { p.setRunning(false); p.getPacketSender().sendRunStatus?.(); p.sendMessage("Nobody runs with the dead."); } continue; }
    p.getInventory().deleteNumber(ITEM[side], 1); carriers.delete(p); p.sendMessage("At the edge of the trees an elf is waiting, with their arms out. You give them what you were carrying. They don't belong out there.");
  }
}
function register(api) {
  for (const side of Object.keys(ITEM)) { api.onObjectInteraction(`Fallen ${S.SIDES[side]}`, { Carry: carry }); api.onObjectInteraction(`${S.SIDES[side]} bier`, { "Lay-down": down }); }
  api.onPlayerLogin(({ player }) => { if (carrying(player)) carriers.add(player); });
}
module.exports = { ITEM, carrying, carry, down, onLaid, tick, register };
