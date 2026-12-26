"use strict";

/**
 * Mascarelle, an original canal city where the masked ball has lasted a hundred years: ids and the small helpers every unit uses. Its map, scenery and people are built by
 * forge/mascarelle and forge/library; a tile here is local to the map (0..191), as in forge/mascarelle/layout.cjs.
 */
const { base: BASE, below: BELOW, ballroom: BALLROOM, npcs: NPC, locs: LOC } = require("./ids.json");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y) => ({ x: BASE.x + x, y: BASE.y + y, z: 0 });
const at = (x, y) => { const t = world(x, y); return new (core().Location)(t.x, t.y, 0); };
/** A tile in the Low Quarter, or in the palace's ballroom (forge/mascarelle/below.cjs); each is a map square of its own. */
const under = (x, y) => new (core().Location)(BELOW.x + x, BELOW.y + y, 0);
const inside = (x, y) => new (core().Location)(BALLROOM.x + x, BALLROOM.y + y, 0);
const within = (location, base) => { if (!base) return null; const x = location.getX() - base.x, y = location.getY() - base.y; return x < 0 || y < 0 || x >= 64 || y >= 64 ? null : [x, y]; };
/** "low" or "ballroom" for a tile in one of the two, else null. */
const roomAt = (location) => (within(location, BELOW) ? "low" : within(location, BALLROOM) ? "ballroom" : null);
const PLACE = require("./place.json");
/** A tile's place on the map, or null when it isn't in Mascarelle. */
const local = (location) => { const x = location.getX() - BASE.x, y = location.getY() - BASE.y; return x < 0 || y < 0 || x >= PLACE.size || y >= PLACE.size ? null : [x, y]; };
const present = (test = () => true) => [...core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && test(p));
/** Everybody on the map itself, and not in a scene of their own. */
const outdoors = () => present((p) => !p.getPrivateArea?.() && local(p.getLocation()));
/** Everybody in the city, its rooms too, and not in a scene of their own. */
const everybody = () => present((p) => !p.getPrivateArea?.() && (local(p.getLocation()) || roomAt(p.getLocation())));
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
/** Whether an object event is about one of Mascarelle's own pieces: other places have signposts and bookcases too. */
const ours = (event, name) => event.objectId === LOC[name];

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

/** Whether somebody is only watching the tour: the fight leaves them out. Tour.Mascarelle answers. */
let watcher = () => false;
const watching = (player) => watcher(player), setWatcher = (answer) => { watcher = answer; };

module.exports = { PLACE, local, within, present, outdoors, everybody, watching, setWatcher, BASE, BELOW, BALLROOM, under, inside, roomAt, NPC, LOC, bind, api: () => api, core, world, at, random, pick, ours, pages, say, choose };
