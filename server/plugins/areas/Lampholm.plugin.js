"use strict";

/**
 * Lampholm, the island between the worlds (map square 12,76), built by forge/lampholm and forge/library: where new players begin,
 * with a gate to every original area.
 *   ::lampholm goes there. ::lamptour plays its film.
 * "Lampholm:start" in world.json's pluginConfig makes it the place where new players, the dead and home teleports arrive.
 */
const S = require("./lampholm/Shared.Lampholm");
const Gates = require("./lampholm/Gates.Lampholm");
const Kit = require("./lampholm/Kit.Lampholm");
const Talk = require("./lampholm/Talk.Lampholm");
const Spoken = require("./people/Talk.People");
const Keeper = require("./lampholm/Keeper.Lampholm");
const Arrive = require("./lampholm/Arrive.Lampholm");
const Mood = require("./lampholm/Mood.Lampholm");
const Tour = require("./lampholm/Tour.Lampholm");

const SONG = 327;                                             // Dream
function area() {
  const { Area, Boundary } = S.core(); return new (class extends Area { getName() { return "Lampholm"; } getMusicTrack() { return SONG; } })([new Boundary(S.BASE.x, S.BASE.x + 63, S.BASE.y, S.BASE.y + 63, 0)]);
}
function start(api) {
  Gates.stand(); Keeper.spawn(); Talk.start(); Spoken.start(); const { Task, TaskManager } = api.core, units = [S, Arrive, Mood, Keeper, Talk, Spoken];
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { for (const unit of units) try { unit.tick(); } catch (error) { console.error("[Lampholm] a tick broke off", error); } } })());
}
const firstLamp = ({ player, objectId }) => {
  if (objectId !== S.LOC.firstlamp) return false;
  S.say(player, [["box", "It was the first one lit, and it has never gone out. When you look into the flame, it's warm in there, and a very long way down."], ["box", "Round the foot of it somebody has scratched a row of small marks, one for every world. The last mark isn't finished."]]); return true;
};
const visit = ({ player }) => { const { CombatFactory, TeleportHandler } = S.core(), to = S.at(...S.ARRIVE); if (CombatFactory.inCombat(player)) { player.sendMessage("You can't do that in the middle of a fight."); return true; } if (TeleportHandler.checkReqs(player, to)) { player.getMovementQueue().reset(); player.moveTo(to); S.graphic("come", to); } return true; };

module.exports = {
  name: "Lampholm",
  description: "Lampholm, the island between the worlds, where new players begin and a gate leads to every original area: ::lampholm.",
  config: { "Lampholm:start": { type: "boolean", label: "Start in Lampholm", default: false, help: "New players begin on the island and see its film; the dead and home teleports arrive there." } },
  register(api) {
    S.bind(api); Keeper.setFilm(Tour.play); Arrive.setFilm(Tour.play);
    for (const unit of [Gates, Kit, Keeper, Arrive]) unit.register(api); Tour.tour.register(api);
    api.onObjectInteraction("Book of lamps", { Watch: ({ player, objectId }) => { if (objectId !== S.LOC.lampbook) return false; Tour.play(player); return true; } });
    api.onObjectInteraction("The first lamp", { "Look-at": firstLamp });
    api.registerArea(area()); api.onServerStartup(() => start(api));
    api.registerCommand("lampholm", visit, api.core.PlayerRights.NONE, "Go to Lampholm, the island between the worlds");
  },
};
