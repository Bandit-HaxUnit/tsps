"use strict";

/**
 * The Gilded Claw, a dragon's casino that can be robbed: ids and the small helpers every unit uses. Its map, scenery and people are
 * built by forge/gildedclaw, forge/library and forge/people. The map is there twice: the Strip as everybody knows it (BASE), and a
 * copy without doors in which every crew has its own instance (JOB). A tile here is local to either (0..191), as in
 * forge/gildedclaw/layout.cjs.
 */
const { base: BASE, job: JOB, npcs: NPC, locs: LOC } = require("./ids.json");
const PLACE = require("./place.json");
const Talk = require("../people/Talk.People");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const at = (x, y) => new (core().Location)(BASE.x + x, BASE.y + y, 0);
const jobAt = (x, y) => new (core().Location)(JOB.x + x, JOB.y + y, 0);
const within = (location, base) => { const x = location.getX() - base.x, y = location.getY() - base.y; return x < 0 || y < 0 || x >= PLACE.size || y >= PLACE.size ? null : [x, y]; };
const local = (location) => within(location, BASE), jobLocal = (location) => within(location, JOB);
const present = (test = () => true) => [...core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && test(p));
const isHere = (player) => !player.getPrivateArea?.() && Boolean(local(player.getLocation()));
const everybody = () => present(isHere);
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const apart = ([a, b], [c, d]) => Math.max(Math.abs(a - c), Math.abs(b - d));
/** Whether an object event is about one of the Gilded Claw's own pieces: other places have desks too. */
const ours = (event, ...names) => names.some((name) => event.objectId === LOC[name]);

const HEAD = 588, PAGE = 165;                                 // chatneu1; what fits a chatbox page with a head on it
function lineOf(player, index, who, text) {
  const { NpcDialogue, PlayerDialogue, StatementDialogue } = core();
  if (who === "box") return new StatementDialogue(index, text);
  if (who === "player") return new PlayerDialogue(index, text, HEAD);
  return new NpcDialogue(index, who.id, text, who.name, HEAD);
}
/** A long line is said in more pages, broken after a sentence. */
function pages([who, text]) {
  const out = [""];
  for (const sentence of text.split(/(?<=[^.\s][.!?]+['"*]*\s+)/)) if (out.at(-1) && (out.at(-1) + sentence).trim().length > PAGE) out.push(sentence); else out[out.length - 1] += sentence;
  return out.map((page) => [who, page.trim()]);
}
/** Plays [who, text] lines, then `then`. who: "player", "box" or { id, name }. */
function say(player, lines, then = null) {
  const { DialogueChainBuilder, ActionDialogue } = core(), builder = new DialogueChainBuilder(), said = lines.flatMap(pages);
  for (const line of Talk.voiced(player, said, (index, who, text) => lineOf(player, index, who, text))) builder.add(line);
  if (then) builder.add(new ActionDialogue(said.length, { execute: () => { Talk.hush(player); player.getPacketSender().sendInterfaceRemoval(); then(); } }));
  player.getDialogueManager().startDialogues(builder);
}
const choose = (player, title, ...options) => api.sendMultiChatboxPrompt(player, title, ...options.flatMap(([label, action]) => [label, () => action()]));
const tell = (player, text) => player.sendMessage(`<col=8a1c1c>${text}</col>`);

module.exports = { PLACE, BASE, JOB, NPC, LOC, bind, api: () => api, core, at, jobAt, local, jobLocal, present, isHere, everybody, random, pick, apart, ours, pages, say, choose, tell };
