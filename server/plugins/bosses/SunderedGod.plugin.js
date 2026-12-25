"use strict";

/**
 * The Sundered God, an original boss for one to five players: a floating god of broken pieces, fought in two worlds
 * and at last inside itself. Its assets come from forge/sundered; docs are at the top of each unit in ./sundered.
 *   ::sundered           starts a fight          ::sundered <name>   joins that player's fight, until it turns
 *   ::sundered <2-6>     practises from a later phase
 */
const S = require("./sundered/Shared.SunderedGod");
const { Fight, fights, fightOf, PRACTICE } = require("./sundered/Fight.SunderedGod");
const Rebuild = require("./sundered/Rebuild.SunderedGod");

function command({ player, parts }) {
  const wanted = parts.slice(1).join(" ").trim();
  if (fightOf(player)) { player.sendMessage("You are already there."); return; }
  if (wanted && !PRACTICE[wanted]) {
    const host = [...fights].find((fight) => fight.players.some((p) => p.getUsername().toLowerCase() === wanted.toLowerCase()));
    if (!host) player.sendMessage(`${wanted} isn't fighting the Sundered God.`);
    else if (!host.canJoin()) player.sendMessage("It is too late to join that fight, or it is full.");
    else host.add(player);
    return;
  }
  const fight = new Fight(); fight.add(player); fight.start(Number(wanted) || 1);
}
/** The dark gate on Lampholm asks whose fight can still be joined, and sends people in. */
function openFights(request) { request.open.push(...[...fights].filter((fight) => fight.canJoin()).map((fight) => fight.players[0]?.getUsername()).filter(Boolean)); }
const enter = ({ player, name }) => command({ player, parts: ["sundered", ...(name ? [name] : [])] });
/** The rifts between the worlds. */
function cross({ player }) {
  const fight = fightOf(player); if (!fight) return false;
  if (fight.arena.rifts.length && !fight.inHeart) fight.cross(player);
  return true;
}
function leave({ player }) { const fight = fightOf(player); if (!fight) return false; fight.leave(player); return true; }
function immune(event) { const fight = event.npc?.__sundered; if (fight?.bodies().includes(event.npc) && fight.immune) event.immune = true; }
/** Its bodies die when the fight says so; a piece breaks. */
function beforeDeath(event) {
  const fight = event.npc?.__sundered; if (!fight) return;
  event.preventDeath = true; if (fight.shards.has(event.npc)) Rebuild.broken(fight, event.npc);
}
function keepItems(event) { if (fightOf(event.player)) event.shouldDrop = false; }
function died(event) { const fight = fightOf(event.player); if (!fight) return; event.handled = true; fight.died(event.player); }
/** Nobody logs back in to a fight that is gone. */
function login({ player }) {
  const l = player.getLocation(); if (l.getX() >= 1024 && l.getX() <= 1151 && l.getY() >= 5120 && l.getY() <= 5247 && !fightOf(player)) player.moveTo(S.loc(S.OUTSIDE));
}

module.exports = {
  name: "SunderedGod",
  description: "The Sundered God, an original boss fight in two worlds: ::sundered starts it, ::sundered <name> joins someone's.",
  register(api) {
    S.bind(api);
    api.registerCommand("sundered", command, api.core.PlayerRights.NONE, "Fight the Sundered God (add a name to join them, or 2-6 to practise a phase)");
    api.onObjectInteraction("Tear in reality", { Cross: cross });
    api.onObjectInteraction("Fading rift", { Leave: leave });
    api.onNpcImmune(Object.values(S.NPC), immune);
    api.onNpcBeforeDeath(beforeDeath);
    api.onShouldDropItemsOnDeath(keepItems);
    api.onPlayerDeath(died);
    api.onPlayerLogin(login);
    api.onCustomEvent("sundered-god:open-fights", openFights);
    api.onCustomEvent("sundered-god:enter", enter);
  },
};
