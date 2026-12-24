"use strict";

/**
 * Saltmourn, an original drowned harbour town (map squares 19-21, 82-84, and the rooms under it in 23, 83), built by
 * forge/saltmourn and forge/library.
 *   ::saltmourntour plays a film of it.
 *   ::saltmourn goes there, and so does Old Pell, who waits with his boat at Port Sarim. ::tide tells when the low town opens.
 */
const S = require("./saltmourn/Shared.Saltmourn");
const Creatures = require("./saltmourn/Creatures.Saltmourn");
const Effects = require("./saltmourn/Effects.Saltmourn");
const Gulls = require("./saltmourn/Gulls.Saltmourn");
const Mood = require("./saltmourn/Mood.Saltmourn");
const Osric = require("./saltmourn/Osric.Saltmourn");
const People = require("./saltmourn/People.Saltmourn");
const Pet = require("./saltmourn/Pet.Saltmourn");
const Services = require("./saltmourn/Services.Saltmourn");
const Tour = require("./saltmourn/Tour.Saltmourn");
const Tide = require("./saltmourn/Tide.Saltmourn");
const Truth = require("./saltmourn/Truth.Saltmourn");

/** Net and bait off the first jetty, lobsters and the big ones off the second. */
const FISHING = [[1530, [51, 80], [54, 82]], [1519, [60, 79], [63, 82]]];

function start(api) {
  Services.openShops(); People.spawn(); Gulls.spawn(); Creatures.spawn();
  for (const [id, ...tiles] of FISHING) for (const [x, y] of tiles) api.spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
  const { Task, TaskManager } = api.core;
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { Effects.tick(); Creatures.tick(); Gulls.tick(); Mood.tick(); } })());
}
const visit = ({ player }) => { Services.travel(player, true); return true; };

module.exports = {
  name: "Saltmourn",
  description: "Saltmourn, an original drowned harbour town with its tide, people, creatures and Osric the Bellringer: ::saltmourn.",
  FISHING,
  register(api) {
    S.bind(api);
    Truth.register(api); Tide.register(api); Services.register(api); People.register(api); Gulls.register(api); Pet.register(api);
    S.setWatcher(Tour.isTouring); Tour.register(api);
    for (const area of Osric.areas()) api.registerArea(area);
    api.onServerStartup(() => start(api));
    api.registerCommand("saltmourn", visit, api.core.PlayerRights.NONE, "Go to Saltmourn");
    api.onObjectInteraction("Drowned altar", { Ring: Osric.ring });
    for (const id of [S.NPC.osric, S.NPC.osric_bare]) api.onNpcImmune(id, Osric.immune);
    api.onNpcBeforeDeath(Osric.beforeDeath);
    api.onNpcDeath(Osric.npcDied);
    api.onShouldDropItemsOnDeath(Osric.keepItems);
    api.onPlayerDeath(Osric.playerDied);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
  },
};
