"use strict";
/** The air: always night, a warm one, and nobody can see the stars for the lamps. */
const S = require("./Shared.GildedClaw");
const Air = require("../Air.Areas");
const NIGHT = { sky: 0x16101e, fog: [110, 160], view: 90, tint: [56, 42, 36], weather: "Clear" }, given = new WeakMap(), READY = 4, seen = new WeakMap();
const here = (player) => Boolean(S.local(player.getLocation()) || S.jobLocal(player.getLocation()));
function tick() { for (const player of S.present()) { const age = (seen.get(player) ?? 0) + 1; seen.set(player, age); if (age < READY) continue; const now = here(player); if (now === (given.get(player) ?? false)) continue; given.set(player, now); Air.give(S.core(), player, "gildedclaw", now ? NIGHT : { off: true }); } }
module.exports = { NIGHT, tick, here };
