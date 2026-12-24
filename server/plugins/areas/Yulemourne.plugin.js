"use strict";

/**
 * Yulemourne, an original snowed-in mountain village where it has been Christmas Eve for forty years (map squares 10-12, 82-84,
 * and the rooms in 10, 90), built by forge/yulemourne and forge/library.
 *   ::yuletour plays a film of it.
 *   ::yulemourne goes there. ::midnight tells when the bells ring.
 */
const S = require("./yulemourne/Shared.Yulemourne");
const Cold = require("./yulemourne/Cold.Yulemourne");
const Creatures = require("./yulemourne/Creatures.Yulemourne");
const Effects = require("./yulemourne/Effects.Yulemourne");
const Ice = require("./yulemourne/Ice.Yulemourne");
const Midnight = require("./yulemourne/Midnight.Yulemourne");
const Mood = require("./yulemourne/Mood.Yulemourne");
const People = require("./yulemourne/People.Yulemourne");
const Pet = require("./yulemourne/Pet.Yulemourne");
const Services = require("./yulemourne/Services.Yulemourne");
const Tour = require("./yulemourne/Tour.Yulemourne");
const Truth = require("./yulemourne/Truth.Yulemourne");
const Yule = require("./yulemourne/Yule.Yulemourne");

const HOME = [92, 40];
/** Through the holes in the ice: net and bait at the near one, lobsters and the big ones at the far one. */
const FISHING = [[1530, [130, 72]], [1519, [133, 90]]];
function start(api) {
  Services.openShops(); People.spawn(); Creatures.spawn(); Yule.spawn();
  for (const [id, ...tiles] of FISHING) for (const [x, y] of tiles) api.spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
  const { Task, TaskManager } = api.core;
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { Effects.tick(); Midnight.tick(); People.tick(); Creatures.tick(); Ice.tick(); Cold.tick(); Yule.sweep(); Mood.tick(); } })());
}
const visit = ({ player }) => { player.getMovementQueue().reset(); player.moveTo(S.at(...HOME)); return true; };

module.exports = {
  name: "Yulemourne",
  description: "Yulemourne, an original snowed-in village where it is always Christmas Eve, and Old Father Yule: ::yulemourne.",
  register(api) {
    S.bind(api);
    Truth.register(api); Midnight.register(api); Services.register(api); People.register(api); Cold.register(api); Pet.register(api); Yule.register(api);
    S.setWatcher(Tour.isTouring); Tour.register(api);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
    api.onServerStartup(() => start(api));
    api.registerCommand("yulemourne", visit, api.core.PlayerRights.NONE, "Go to Yulemourne");
  },
};
