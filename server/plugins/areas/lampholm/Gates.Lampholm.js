"use strict";

/**
 * The gates. On the island each is a piece of its own (gate_<area>); near where an area's visitors arrive stands the same gate
 * again (back_<area>), put there when the server starts, so that the areas' own maps stay as they are.
 */
const S = require("./Shared.Lampholm");

/** name; base: the area's own south-west corner; back: the south-west tile of its 3 by 1 gate there, which looks south; hint: what the box says when you arrive. */
const WORLDS = {
  harrowfield: { name: "Harrowfield", base: require("../harrowfield/ids.json").base, back: [92, 103], hint: "Harrowfield. ::harrowtour shows you round." },
  saltmourn: { name: "Saltmourn", base: require("../saltmourn/ids.json").base, back: [47, 91], hint: "Saltmourn. ::saltmourntour shows you round. Mind the tide." },
  yulemourne: { name: "Yulemourne", base: require("../yulemourne/ids.json").base, back: [95, 35], hint: "Yulemourne. ::yuletour shows you round. Be indoors by midnight." },
  mascarelle: { name: "Mascarelle", base: require("../mascarelle/ids.json").base, back: [102, 85], hint: "Mascarelle. ::masktour shows you round. Keep your mask on." },
  asterfell: { name: "Asterfell", base: require("../asterfell/ids.json").base, back: [89, 54], hint: "Asterfell. ::startour shows you round." },
  sanctevere: { name: "Sanctevere", base: require("../sanctevere/ids.json").base, back: [100, 40], hint: "Sanctevere. ::sanctour shows you round. Watch what you ask." },
  faelwyn: { name: "Faelwyn", base: require("../faelwyn/ids.json").base, back: [91, 45], hint: "Faelwyn. ::faeltour shows you round. It isn't your war." },
};
const STEP = 2;
const going = new Set();
const frontOf = ({ base, back: [x, y] }) => new (S.core().Location)(base.x + x + 1, base.y + y - 1, 0);
const landing = (key) => S.at(...S.PLACE.gates[key].front);

/** Through a gate: a little light, and then you are somewhere else. */
function pass(player, to, then = null) {
  if (going.has(player)) return true; const { CombatFactory, TeleportHandler } = S.core();
  if (CombatFactory.inCombat(player)) { player.sendMessage("Not in the middle of a fight. The light goes out when you come near."); return true; }
  if (!TeleportHandler.checkReqs(player, to)) return true;
  going.add(player); player.getMovementQueue().reset().setBlockMovement(true); S.graphic("gone", player.getLocation());
  S.later(STEP, () => {
    going.delete(player); if (player.isRegistered?.() === false) return; player.getMovementQueue().setBlockMovement(false); if (player.getHitpoints() <= 0) return;
    player.moveTo(to); S.graphic("come", to); then?.();
  });
  return true;
}
const enter = (key) => ({ player }) => pass(player, frontOf(WORLDS[key]), () => player.sendMessage(`<col=7f3f00>${WORLDS[key].hint}</col>`));
const home = (key) => ({ player }) => pass(player, landing(key));

/** The dark one: the Sundered God's own plugin starts the fight, or lets you join somebody's. */
function dark({ player }) {
  const request = { player, open: [] }; S.api().emitCustomEvent("sundered-god:open-fights", request); const go = (name) => () => { S.close(player); S.api().emitCustomEvent("sundered-god:enter", { player, name }); };
  S.say(player, [["box", "There is something on the other side, and it has noticed you. It is in pieces. It would like not to be."]], () => S.choose(player, "Step through the dark gate?", ["Fight the Sundered God.", go("")], ...request.open.slice(0, 3).map((name) => [`Join ${name}.`, go(name)]), ["Not today.", () => S.close(player)]));
  return true;
}
function unlit({ player }) { S.say(player, [["box", "One post, some good stone, and a lamp with a clean new wick. There's nothing on the other side yet. If you stand very still, you can hear somebody a long way off, hammering."]]); return true; }

/** An event on one of our own pieces: other places may have a gate of the same name. */
function handlers() {
  const by = {}; for (const key of Object.keys(WORLDS)) { by[S.LOC[`gate_${key}`]] = enter(key); by[S.LOC[`back_${key}`]] = home(key); } by[S.LOC.gate_sundered] = dark; by[S.LOC.gate_unlit] = unlit; return by;
}
function stand() { const { GameObject, ObjectManager } = S.core(); for (const [key, { base, back: [x, y] }] of Object.entries(WORLDS)) ObjectManager.register(new GameObject(S.LOC[`back_${key}`], new (S.core().Location)(base.x + x, base.y + y, 0), 10, 0, null), true); }
function register(api, labels) { const by = handlers(), on = (event) => by[event.objectId]?.(event) ?? false; for (const [label, option] of labels) api.onObjectInteraction(label, { [option]: on }); }
/** Gate labels as forge/lampholm/gates.py gives them. */
const LABELS = [["Harvest gate", "Enter"], ["Drowned gate", "Enter"], ["Winter gate", "Enter"], ["Masked gate", "Enter"], ["Fallen gate", "Enter"], ["Blessed gate", "Enter"], ["Two-tree gate", "Enter"], ["Dark gate", "Enter"], ["Unfinished gate", "Look-at"], ["Lampholm gate", "Enter"]];
module.exports = { WORLDS, LABELS, frontOf, landing, pass, enter, home, dark, stand, register: (api) => register(api, LABELS) };
