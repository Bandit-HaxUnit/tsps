"use strict";

/**
 * Yulemourne, an original snowed-in village where it is always Christmas Eve: ids and the small helpers every unit uses. Its map, scenery and people are built by
 * forge/yulemourne and forge/library; a tile here is local to the map (0..191), as in forge/yulemourne/layout.cjs.
 */
const { base: BASE, below: BELOW, npcs: NPC, locs: LOC } = require("./ids.json");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y) => ({ x: BASE.x + x, y: BASE.y + y, z: 0 });
const at = (x, y) => { const t = world(x, y); return new (core().Location)(t.x, t.y, 0); };
/** A tile in the rooms (forge/yulemourne/below.cjs), which are a map square of their own. */
const under = (x, y) => new (core().Location)(BELOW.x + x, BELOW.y + y, 0);
/** "hall" (where Yule sits) or "sack" (what he carries) for a tile in the rooms, else null. */
const roomAt = (location) => {
  if (!BELOW) return null;
  const x = location.getX() - BELOW.x, y = location.getY() - BELOW.y;
  return x < 0 || y < 0 || x >= 64 || y >= 64 ? null : x < 38 ? "hall" : "sack";
};
const PLACE = require("./place.json"), GROUND = require("node:zlib").inflateSync(Buffer.from(PLACE.ground, "base64"));
/** A tile's place on the map, or null when it isn't in Yulemourne. */
const local = (location) => { const x = location.getX() - BASE.x, y = location.getY() - BASE.y; return x < 0 || y < 0 || x >= PLACE.size || y >= PLACE.size ? null : [x, y]; };
/** "snow", "ice" or "mountain" for a tile of the map; null outside it. */
const groundAt = (location) => { const t = local(location); return t && ["snow", "ice", "mountain"][GROUND[t[1] * PLACE.size + t[0]]]; };
const present = (test = () => true) => [...core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && test(p));
/** Everybody on the map itself, and not in a scene of their own. */
const outdoors = () => present((p) => !p.getPrivateArea?.() && local(p.getLocation()));
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
/** Whether an object event is about one of Yulemourne's own pieces: other places have signposts and bookcases too. */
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

/** Whether somebody is only watching the tour: the fight leaves them out. Tour.Yulemourne answers. */
let watcher = () => false;
const watching = (player) => watcher(player), setWatcher = (answer) => { watcher = answer; };

module.exports = { PLACE, local, groundAt, present, outdoors, watching, setWatcher, BASE, BELOW, under, roomAt, NPC, LOC, bind, api: () => api, core, world, at, random, pick, ours, pages, say, choose };
