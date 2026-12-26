"use strict";

/**
 * Asterfell, an original village high in the mountains that prays to a fallen star: ids and the small helpers every unit uses. Its
 * map, scenery and people are built by forge/asterfell and forge/library; a tile here is local to the map (0..191), as in
 * forge/asterfell/layout.cjs.
 */
const { base: BASE, rooms: ROOMS, npcs: NPC, locs: LOC } = require("./ids.json");
const PLACE = require("./place.json");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y) => ({ x: BASE.x + x, y: BASE.y + y, z: 0 });
const at = (x, y) => new (core().Location)(BASE.x + x, BASE.y + y, 0);
/** A tile in one of the rooms (forge/asterfell/below.cjs); each is a map square of its own. */
const inside = (room, x, y) => new (core().Location)(ROOMS[room].x + x, ROOMS[room].y + y, 0);
const within = (location, base) => { if (!base) return null; const x = location.getX() - base.x, y = location.getY() - base.y; return x < 0 || y < 0 || x >= 64 || y >= 64 ? null : [x, y]; };
/** The name of the room a tile is in, else null. */
const roomAt = (location) => Object.keys(ROOMS).find((name) => within(location, ROOMS[name])) ?? null;
/** A tile's place on the map, or null when it isn't in Asterfell. */
const local = (location) => { const x = location.getX() - BASE.x, y = location.getY() - BASE.y; return x < 0 || y < 0 || x >= PLACE.size || y >= PLACE.size ? null : [x, y]; };
const present = (test = () => true) => [...core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && test(p));
/** Whether somebody is on the map itself, and not in a scene of their own. */
const isOutdoors = (player) => !player.getPrivateArea?.() && Boolean(local(player.getLocation()));
const outdoors = () => present(isOutdoors);
/** Everybody in the village, its rooms too, and not in a scene of their own. */
const everybody = () => present((p) => !p.getPrivateArea?.() && Boolean(local(p.getLocation()) || roomAt(p.getLocation())));
const SHADE = new Set(PLACE.shade);
/** Whether a tile of the map is under a roof or a veil. */
const shaded = (location) => { const l = local(location); return Boolean(l) && SHADE.has(l[1] * PLACE.size + l[0]); };
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
/** Whether an object event is about one of Asterfell's own pieces: other places have signposts and bookcases too. */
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

/** Whether somebody is only watching the tour: fights and rules leave them out. Tour.Asterfell answers. */
let watcher = () => false;
const watching = (player) => watcher(player), setWatcher = (answer) => { watcher = answer; };

module.exports = { PLACE, BASE, ROOMS, NPC, LOC, bind, api: () => api, core, world, at, inside, within, roomAt, local, present, isOutdoors, outdoors, everybody, shaded, random, pick, ours, pages, say, choose, watching, setWatcher };
