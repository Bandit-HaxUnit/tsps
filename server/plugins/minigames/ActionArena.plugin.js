"use strict";

/**
 * The action arena, a playground for direct combat: WASD, a camera behind the player, dodge rolls, and a
 * sword, a bow or a staff in hand.
 * Which enemies to fight is picked in the arena.
 *   ::action                      goes in, or out again
 *   ::action set <name> <value>   changes one part of how it feels; ::action set lists them, ::action reset undoes it
 */
const { CHANNEL, LENT_ATTRIBUTE, sessions, Session, login, canEquip, canUnequip, bind } = require("./actionarena/Session.ActionArena");
const { TUNING } = require("./actionarena/Motion.ActionArena");

function command({ player, parts }) {
  const session = sessions.get(player), [, verb, name, value] = parts;
  if (!verb) { if (session) session.leave(); else new Session(player); return; }
  if (!session) { player.sendMessage("Type ::action to go to the arena first."); return; }
  if (verb === "reset") { for (const key of Object.keys(TUNING)) session.tune(key, TUNING[key]); player.sendMessage("Everything feels as it was."); return; }
  const key = Object.keys(TUNING).find((k) => k.toLowerCase() === name?.toLowerCase());
  if (verb !== "set" || !key) {
    player.sendMessage("::action set <name> <value>, ::action reset. Now:");
    const list = Object.keys(TUNING).map((k) => [k, session.tuning[k]]).map(([k, v]) => `${k} ${v}`);
    for (let i = 0; i < list.length; i += 5) player.sendMessage(list.slice(i, i + 5).join(", "));
    return;
  }
  const number = Number(value), most = Math.max(1, TUNING[key]) * 10;
  if (value === undefined || !(number >= 0) || number > most || (key === "rollMs" && number < 40)) { player.sendMessage(`${key} takes a number from 0 to ${most}. It is ${session.tuning[key]}.`); return; }
  session.tune(key, number); player.sendMessage(`${key} is now ${number}.`);
}
function receive(event) {
  if (event.channel !== CHANNEL) return;
  event.handled = true;
  const session = sessions.get(event.player);
  if (!session) return;
  const { t, r, q, c, name } = event.data;
  if (t === "in") session.input(r, q, c);
  else if (t === "fight" && typeof name === "string") session.begin(name);
  else if (t === "out") session.leave();
}

module.exports = {
  name: "ActionArena",
  description: "The action arena, a playground for direct combat with WASD, a camera behind the player, dodge rolls, a sword, a bow, a staff and a few enemies: ::action goes in and out.",
  register(api) {
    bind(api);
    api.persistAttribute(LENT_ATTRIBUTE, null);
    api.onPlayerLogin(login);
    api.onCanEquip(canEquip);
    api.onCanUnequip(canUnequip);
    api.registerCommand("action", command, api.core.PlayerRights.NONE, "Go to the action arena, or leave it (set <name> <value> tunes how it feels)");
    api.onCustomEvent("network:plugin-message", receive);
  },
};
