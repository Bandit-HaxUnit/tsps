"use strict";

/**
 * Lampholm, the island between the worlds: ids and the small helpers every unit uses. Its island, gates and keeper are built by
 * forge/lampholm and forge/library; a tile here is local to its map square (0..63), as in forge/lampholm/layout.cjs.
 */
const { base: BASE, npcs: NPC, locs: LOC } = require("./ids.json");
const PLACE = require("./place.json");
const { pages } = require("../faelwyn/Shared.Faelwyn");
const Spoken = require("../people/Talk.People");

let api = null;
const bind = (value) => { api = value; };
const core = () => api.core;
const world = (x, y, z = 0) => ({ x: BASE.x + x, y: BASE.y + y, z });
const at = (x, y, z = 0) => new (core().Location)(BASE.x + x, BASE.y + y, z);
const isHere = (player) => { const l = player.getLocation(), x = l.getX() - BASE.x, y = l.getY() - BASE.y; return x >= 0 && y >= 0 && x < PLACE.size && y < PLACE.size; };
const present = (test = () => true) => [...core().World.getPlayers()].filter((p) => p && p.isRegistered?.() !== false && test(p));
/** Where new players, the dead and everybody who goes home arrive: south of the first lamp, looking at it. */
const ARRIVE = [32, 24];

const HEAD = 588;
/** Plays [who, text] lines, then `then`. who: "player", "box" or { id, name }. */
function say(player, lines, then = null) {
  const { DialogueChainBuilder, ActionDialogue, NpcDialogue, PlayerDialogue, StatementDialogue } = core(), builder = new DialogueChainBuilder(), said = lines.flatMap(pages);
  const line = (k, who, text) => (who === "box" ? new StatementDialogue(k, text) : who === "player" ? new PlayerDialogue(k, text, HEAD) : new NpcDialogue(k, who.id, text, who.name, HEAD));
  for (const one of Spoken.voiced(player, said, line)) builder.add(one);
  if (then) builder.add(new ActionDialogue(said.length, { execute: () => { Spoken.hush(player); player.getPacketSender().sendInterfaceRemoval(); then(); } }));
  player.getDialogueManager().startDialogues(builder);
}
const choose = (player, title, ...options) => api.sendMultiChatboxPrompt(player, title, ...options.flatMap(([label, action]) => [label, () => action()]));
const close = (player) => player.getPacketSender().sendInterfaceRemoval();

const found = new Map();
function graphic(name, location) {
  const { CacheDefinitions, Graphic } = core(); if (!found.has(name)) found.set(name, CacheDefinitions.getCustomSpotanimId(`lampholm_${name}`));
  const id = found.get(name); if (id === null || id === undefined) throw new Error(`[Lampholm] no graphic named ${name}: run forge/lampholm/install.cjs`);
  for (const p of present((other) => other.getLocation().getZ() === location.getZ() && Math.max(Math.abs(other.getLocation().getX() - location.getX()), Math.abs(other.getLocation().getY() - location.getY())) < 16)) p.getPacketSender().sendGraphic(new Graphic(id), location);
}
let clock = 0, queue = [];
function later(ticks, run) { queue.push({ at: clock + ticks, run }); }
function tick() { clock++; const due = queue.filter((e) => e.at <= clock); queue = queue.filter((e) => e.at > clock); for (const e of due) try { e.run(); } catch (error) { console.error("[Lampholm] something broke off", error); } }

module.exports = { BASE, NPC, LOC, PLACE, ARRIVE, bind, api: () => api, core, world, at, isHere, present, say, choose, close, graphic, later, tick };
