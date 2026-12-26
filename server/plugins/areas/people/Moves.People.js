"use strict";

/**
 * How people of the custom areas move: those with bodies out of the game's own wardrobe (forge/people) use the game's own animations,
 * everybody else the library's. moves.json is written by forge/people/install.cjs; without somebody in it, nothing changes for them.
 */
const TABLE = require("./moves.json");
let turn = 0;

/** What `npc` plays for a move of the library ("swing", "kneel"), or null when their body is the library's own. */
const nativeMove = (id, move) => TABLE[id]?.[move] ?? null;

/** Plays a move; `fallback()` gives the library's animation number. */
function play(core, npc, move, fallback) {
  const own = nativeMove(npc.getId(), move), show = (seq) => npc.performAnimation(new core.Animation(seq)), mine = ++turn;
  npc.__moveTurn = mine;
  if (own === null) return show(fallback());
  if (typeof own === "number") return show(own);
  show(own.seq);
  if (own.then === undefined) return undefined;
  const after = (ticks, what) => core.TaskManager.submit(new (class extends core.Task { execute() { this.stop(); if (npc.__moveTurn === mine && npc.isRegistered?.() !== false) what(); } })(ticks, false));
  after(2, () => show(own.then));
  if (own.ticks) after(own.ticks, () => show(-1));
  return undefined;
}

module.exports = { play, nativeMove };
