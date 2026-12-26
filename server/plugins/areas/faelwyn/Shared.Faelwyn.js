"use strict";

/**
 * Faelwyn, an original elven forest where two bands of one people have been at war for a thousand years: ids and the small helpers
 * every unit uses. Its map, scenery and elves are built by forge/faelwyn and forge/library; a tile here is local to the map
 * (0..191), as in forge/faelwyn/layout.cjs. Plane 1 is the treetops, and the crown of the citadel.
 */
const { base: BASE, npcs: NPC, locs: LOC } = require("./ids.json");
const PLACE = require("./place.json");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y, z = 0) => ({ x: BASE.x + x, y: BASE.y + y, z });
const at = (x, y, z = 0) => new (core().Location)(BASE.x + x, BASE.y + y, z);
/** A tile's place on the map, or null when it isn't in Faelwyn. */
const local = (location) => { const x = location.getX() - BASE.x, y = location.getY() - BASE.y; return x < 0 || y < 0 || x >= PLACE.size || y >= PLACE.size ? null : [x, y]; };
const inBox = ([x, y], [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
/** The top of the citadel is a place of its own: nobody down in the forest is seen or shot from there. */
const CROWN = [84, 88, 108, 112], onCrown = (location) => { const l = local(location); return Boolean(l) && location.getZ() === 1 && inBox(l, CROWN); };
const present = (test = () => true) => [...core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && test(p));
/** Whether somebody is on the map itself, and not in a scene of their own. */
const isHere = (player) => !player.getPrivateArea?.() && Boolean(local(player.getLocation()));
const everybody = () => present(isHere);
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const apart = (a, b) => Math.max(Math.abs(a.getX() - b.getX()), Math.abs(a.getY() - b.getY()));
/** Whether an object event is about one of Faelwyn's own pieces: other places have ladders and signposts too. */
const ours = (event, name) => event.objectId === LOC[name];
/** The two sides, and what they are called. */
const SIDES = { silver: "Silverbough", dusk: "Duskbloom" }, other = (side) => (side === "silver" ? "dusk" : "silver");

const Talk = require("../people/Talk.People");
const HEAD = 588;                                            // chatneu1; the custom heads don't move
function lineOf(player, index, who, text) {
  const { NpcDialogue, PlayerDialogue, StatementDialogue } = core();
  if (who === "box") return new StatementDialogue(index, text);
  if (who === "player") return new PlayerDialogue(index, text, HEAD);
  return new NpcDialogue(index, who.id, text, who.name, HEAD);
}
const PAGE = 165;                                            // what fits a chatbox page with a head on it
/** A long line is said in more pages, broken after a sentence. */
function pages([who, text]) {
  const out = [""];
  for (const sentence of text.split(/(?<=[^.\s][.!?]+['"*]*\s+)/)) if (out.at(-1) && (out.at(-1) + sentence).trim().length > PAGE) out.push(sentence); else out[out.length - 1] += sentence;
  return out.map((page) => [who, page.trim()]);
}
/** Plays [who, text] lines, then `then`. who: "player", "box" or { id, name }. */
function say(player, lines, then = null) {
  const { DialogueChainBuilder, ActionDialogue } = core(), builder = new DialogueChainBuilder();
  const said = lines.flatMap(pages);
  for (const line of Talk.voiced(player, said, (index, who, text) => lineOf(player, index, who, text))) builder.add(line);
  if (then) builder.add(new ActionDialogue(said.length, { execute: () => { Talk.hush(player); player.getPacketSender().sendInterfaceRemoval(); then(); } }));
  player.getDialogueManager().startDialogues(builder);
}
const choose = (player, ...options) => api.sendMultiChatboxPrompt(player, "Select an option", ...options.flatMap(([label, action]) => [label, () => action()]));

/** Whether somebody is only watching the tour: fights and rules leave them out. Tour.Faelwyn answers. */
let watcher = () => false;
const watching = (player) => watcher(player), setWatcher = (answer) => { watcher = answer; };

module.exports = { PLACE, BASE, NPC, LOC, CROWN, SIDES, other, bind, api: () => api, core, world, at, inBox, onCrown, local, present, isHere, everybody, random, pick, apart, ours, pages, say, choose, watching, setWatcher };
