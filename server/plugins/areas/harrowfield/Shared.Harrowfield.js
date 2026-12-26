"use strict";

/**
 * Harrowfield, an original village: ids and the small helpers every unit uses. Its map, scenery and people are built by
 * forge/harrowfield and forge/library; a tile here is local to the map (0..191), as in forge/harrowfield/layout.cjs.
 */
const { base: BASE, npcs: NPC, locs: LOC } = require("./ids.json");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y) => ({ x: BASE.x + x, y: BASE.y + y, z: 0 });
const at = (x, y) => { const t = world(x, y); return new (core().Location)(t.x, t.y, 0); };
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
/** Whether an object event is about one of Harrowfield's own pieces: other places have signposts and bookcases too. */
const ours = (event, name) => event.objectId === LOC[name];

const Talk = require("../people/Talk.People");
const HEAD = 588;                                            // chatneu1; the custom heads don't move
function lineOf(player, index, who, text) {
  const { NpcDialogue, PlayerDialogue, StatementDialogue } = core();
  if (who === "box") return new StatementDialogue(index, text);
  if (who === "player") return new PlayerDialogue(index, text, HEAD);
  return new NpcDialogue(index, who.id, text, who.name, HEAD);
}
/** Plays [who, text] lines, then `then`. who: "player", "box" or { id, name }. */
function say(player, lines, then = null) {
  const { DialogueChainBuilder, ActionDialogue } = core(), builder = new DialogueChainBuilder();
  for (const line of Talk.voiced(player, lines, (index, who, text) => lineOf(player, index, who, text), Talk.NARRATORS.harrowfield)) builder.add(line);
  if (then) builder.add(new ActionDialogue(lines.length, { execute: () => { Talk.hush(player); player.getPacketSender().sendInterfaceRemoval(); then(); } }));
  player.getDialogueManager().startDialogues(builder);
}
const choose = (player, ...options) => api.sendMultiChatboxPrompt(player, "Select an option", ...options.flatMap(([label, action]) => [label, () => action()]));

/** Whether somebody is only watching the tour: the fight leaves them out. Tour.Harrowfield answers. */
let watcher = () => false;
const watching = (player) => watcher(player), setWatcher = (answer) => { watcher = answer; };

module.exports = { watching, setWatcher, BASE, NPC, LOC, bind, api: () => api, core, world, at, random, pick, ours, say, choose };
