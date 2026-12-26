"use strict";

/** "Prospect" on the rocks of the original areas: a look at them, and what they hold. Mining itself is the Mining skill's. */
const HOLDS = { iron: "iron", coal: "coal", mithril: "mithril" }, LOOK = 3;
function register(api, S) {
  for (const [ore, name] of Object.entries(HOLDS)) api.onObjectInteraction(`${name[0].toUpperCase()}${name.slice(1)} rocks`, { Prospect: (event) => {
    if (!S.ours(event, `ore_${ore}`)) return false; const { player } = event, { Task, TaskManager } = S.core(), at = player.getLocation().clone();
    player.sendMessage("You examine the rock for ores...");
    TaskManager.submit(new (class extends Task { execute() { this.stop(); if (player.isRegistered() && player.getLocation().equals(at)) player.sendMessage(`This rock contains ${name}.`); } })(LOOK)); return true;
  } });
}
module.exports = { register };
