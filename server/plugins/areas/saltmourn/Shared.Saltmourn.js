"use strict";

/**
 * Saltmourn, an original drowned harbour town: ids and the small helpers every unit uses. Its map, scenery and people are built by
 * forge/saltmourn and forge/library; a tile here is local to the map (0..191), as in forge/saltmourn/layout.cjs.
 */
const { base: BASE, below: BELOW, npcs: NPC, locs: LOC } = require("./ids.json");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y) => ({ x: BASE.x + x, y: BASE.y + y, z: 0 });
const at = (x, y) => { const t = world(x, y); return new (core().Location)(t.x, t.y, 0); };
/** A tile in the rooms under the town (forge/saltmourn/below.cjs), which are a map square of their own. */
const under = (x, y) => new (core().Location)(BELOW.x + x, BELOW.y + y, 0);
/** "church" or "caves" for a tile under the town, else null. */
const roomAt = (location) => {
  if (!BELOW) return null;
  const x = location.getX() - BELOW.x, y = location.getY() - BELOW.y;
  return x < 0 || y < 0 || x >= 64 || y >= 64 ? null : x < 34 ? "church" : "caves";
};
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
/** Whether an object event is about one of Saltmourn's own pieces: other places have signposts and bookcases too. */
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
  for (const line of Talk.voiced(player, said, (index, who, text) => lineOf(player, index, who, text), Talk.NARRATORS.saltmourn)) builder.add(line);
  if (then) builder.add(new ActionDialogue(said.length, { execute: () => { Talk.hush(player); player.getPacketSender().sendInterfaceRemoval(); then(); } }));
  player.getDialogueManager().startDialogues(builder);
}
const choose = (player, ...options) => api.sendMultiChatboxPrompt(player, "Select an option", ...options.flatMap(([label, action]) => [label, () => action()]));

/** Whether somebody is only watching the tour: the fight leaves them out. Tour.Saltmourn answers. */
let watcher = () => false;
const watching = (player) => watcher(player), setWatcher = (answer) => { watcher = answer; };

module.exports = { watching, setWatcher, BASE, BELOW, under, roomAt, NPC, LOC, bind, api: () => api, core, world, at, random, pick, ours, pages, say, choose };
