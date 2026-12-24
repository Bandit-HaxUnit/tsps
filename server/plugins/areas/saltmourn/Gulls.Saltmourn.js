"use strict";

/** The herring gulls. They take a raw fish out of an open pack now and then; Shoo keeps them off for a while. */
const S = require("./Shared.Saltmourn");
const E = require("./Effects.Saltmourn");
const People = require("./People.Saltmourn");

/** Small fish only: nobody misses a shark to a bird. */
const FISH = [317, 327, 345, 321, 353, 335, 341, 349, 331, 339, 325, 315, 319];
const REACH = 2, CHANCE = 1 / 20, FULL = 100, SHOOED = 100;    // tiles; each tick; ticks after a meal; ticks after a Shoo
const SAID = ["MINE!", "Kyow-kyow-kyow!", "Mine. Mine. Mine."];
const gulls = [], safe = new WeakMap();
let clock = 0;
function spawn() { const [, wanderRadius, ...tiles] = People.FOLK.salt_gull; for (const t of tiles) gulls.push({ npc: S.api().spawnNpc({ id: S.NPC.salt_gull, ...S.world(...t), wanderRadius }), fed: 0 }); }
function tick() {
  clock++;
  for (const gull of gulls) {
    if (!gull.npc || clock < gull.fed) continue;
    for (const player of E.around(gull.npc.getLocation(), REACH)) {
      if (clock < (safe.get(player) ?? 0) || Math.random() >= CHANCE) continue;
      const inventory = player.getInventory(), fish = FISH.find((id) => inventory.containsNumber(id)); if (!fish) continue;
      inventory.deleteNumber(fish, 1); gull.fed = clock + FULL; safe.set(player, clock + FULL); gull.npc.forceChat(S.pick(SAID));
      player.sendMessage("A gull takes a fish straight out of your pack, and looks at you while it swallows."); break;
    }
  }
}
function shoo({ player, npc }) { safe.set(player, clock + SHOOED); npc?.forceChat?.("Kyow!"); player.sendMessage("You clap your hands. The gulls decide you are not worth it, for now."); return true; }
const register = (api) => api.onNpcInteraction("Herring gull", { Shoo: shoo });
module.exports = { FISH, gulls, spawn, tick, register, _test: { always(player) { safe.delete(player); } } };
