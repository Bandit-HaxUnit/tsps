"use strict";

/**
 * Sanctevere, an original cathedral city that has kept the peace for two thousand years (map squares 21-23, 95-97), built by
 * forge/sanctevere and forge/library.
 *   ::sanctour plays a film of it. ::sanctstory says what you know and what to do next. ::suspicion says what they think of you.
 *   ::sanctevere goes there.
 */
const S = require("./sanctevere/Shared.Sanctevere");
const Effects = require("./sanctevere/Effects.Sanctevere");
const Mood = require("./sanctevere/Mood.Sanctevere");
const Story = require("./sanctevere/Story.Sanctevere");
const Suspicion = require("./sanctevere/Suspicion.Sanctevere");
const Under = require("./sanctevere/Under.Sanctevere");
const Boss = require("./sanctevere/Boss.Sanctevere");
const Ansgar = require("./sanctevere/Ansgar.Sanctevere");
const First = require("./sanctevere/First.Sanctevere");
const Creatures = require("./sanctevere/Creatures.Sanctevere");
const Ore = require("./Ore.Areas");
const Services = require("./sanctevere/Services.Sanctevere");
const People = require("./sanctevere/People.Sanctevere");
const Endings = require("./sanctevere/Endings.Sanctevere");
const Pet = require("./sanctevere/Pet.Sanctevere");
const Tour = require("./sanctevere/Tour.Sanctevere");

const HOME = [96, 44];
/** Lines let down from the western jetty: net and bait. */
const FISHING = [[1530, [32, 70]], [1530, [32, 71]]];
/** Its own music in the rooms under it, where more than one may join a fight. */
const SONG = { under: 84, chapel: 277, hall: 380 };
function areas() {
  const { Area, Boundary } = S.core(), box = ({ x, y }) => new Boundary(x, x + 63, y, y + 63, 0);
  return Object.entries({ under: "The undercroft", chapel: "The Hierarch's chapel", hall: "The hall of the First" }).map(([room, name]) => new (class extends Area { getName() { return name; } getMusicTrack() { return SONG[room]; } isMulti() { return true; } })([box(S.ROOMS[room])]));
}
/** Out of the rooms of the fights: from the chapel to the last door, from the hall to the chapel. */
function leave(event) {
  const room = S.roomAt(event.player.getLocation());
  if (room === "chapel" && S.ours(event, "gate_ring")) { Under.go(event.player, Under.at(54, 10)); return true; }
  if (room === "hall" && S.ours(event, "upstairs")) { Under.go(event.player, Ansgar.boss.tile(32, 40)); return true; } return false;
}
/** Behind the altar of the chapel is the stair to the First. */
function altar(event) { if (!S.ours(event, "highaltar") || S.roomAt(event.player.getLocation()) !== "chapel") return false; First.enter(event.player, Under.go, Under.box); return true; }
function start(api) {
  Services.openShops(); People.spawn(); Under.spawn(); Creatures.spawn(); for (const boss of Boss.bosses) boss.rest(); First.waits();
  for (const [id, [x, y]] of FISHING) api.spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
  const { Task, TaskManager } = api.core, units = [Effects, Under, Services, People, Suspicion, Creatures, Boss, Endings, Mood];
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { for (const unit of units) try { unit.tick(); } catch (error) { console.error("[Sanctevere] a tick broke off", error); } } })());
}
const visit = ({ player }) => { player.getMovementQueue().reset(); player.moveTo(S.at(...HOME)); return true; };

module.exports = {
  name: "Sanctevere",
  description: "Sanctevere, an original cathedral city that has kept the peace for two thousand years, and what that costs: ::sanctevere.",
  register(api) {
    S.bind(api);
    Object.assign(Under, { chapel: (player) => Ansgar.enter(player, Under.go, Under.box), leave }); Services.setBelow(Under.shortcut, Under.deep);
    Ore.register(api, S); for (const unit of [Story, Suspicion, Under, Services, People, Boss, Endings, Pet, Tour]) unit.register(api);
    S.setWatcher(Tour.isTouring); Mood.setRooms((player, room) => (room === "hall" && First.boss.fight?.unmasked ? "unmasked" : null));
    for (const option of ["Pray-at", "Look-behind"]) api.onObjectInteraction("High altar", { [option]: altar });
    for (const area of areas()) api.registerArea(area);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
    api.onServerStartup(() => start(api));
    api.registerCommand("sanctevere", visit, api.core.PlayerRights.NONE, "Go to Sanctevere");
  },
};
