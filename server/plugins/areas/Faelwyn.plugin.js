"use strict";

/**
 * Faelwyn, an original elven forest where two bands of one people have been at war for a thousand years (map squares 14-16,
 * 70-72), built by forge/faelwyn and forge/library.
 *   ::faeltour plays a film of it. ::faelstory says what you know and what to do next. ::respect says what both sides think of you.
 *   ::faelwyn goes there.
 */
const S = require("./faelwyn/Shared.Faelwyn");
const Effects = require("./faelwyn/Effects.Faelwyn");
const Mood = require("./faelwyn/Mood.Faelwyn");
const Trees = require("./faelwyn/Trees.Faelwyn");
const Story = require("./faelwyn/Story.Faelwyn");
const Truce = require("./faelwyn/Truce.Faelwyn");
const Respect = require("./faelwyn/Respect.Faelwyn");
const War = require("./faelwyn/War.Faelwyn");
const Dead = require("./faelwyn/Dead.Faelwyn");
const Hazards = require("./faelwyn/Hazards.Faelwyn");
const Boss = require("./faelwyn/Boss.Faelwyn");
const Ore = require("./Ore.Areas");
const Services = require("./faelwyn/Services.Faelwyn");
const Tasks = require("./faelwyn/Tasks.Faelwyn");
const People = require("./faelwyn/People.Faelwyn");
const Creatures = require("./faelwyn/Creatures.Faelwyn");
const Endings = require("./faelwyn/Endings.Faelwyn");
const Pet = require("./faelwyn/Pet.Faelwyn");
const Tour = require("./faelwyn/Tour.Faelwyn");

const HOME = [96, 38];
/** Lines let down from the jetty on the mere: net and bait. */
const FISHING = [[1530, [128, 62]], [1530, [128, 63]]];
/** Music, by what is going on; and everywhere in the forest more than one may join a fight. */
function areas() {
  const { Area, Boundary } = S.core(), box = (x0, y0, x1, y1, z) => new Boundary(S.BASE.x + x0, S.BASE.x + x1, S.BASE.y + y0, S.BASE.y + y1, z);
  const make = (name, song, boxes) => new (class extends Area { getName() { return name; } getMusicTrack() { return song; } isMulti() { return true; } })(boxes), [x0, y0, x1, y1] = S.CROWN;
  return [make("The crown of the citadel", 380, [box(x0, y0, x1, y1, 1)]), make("Faelwyn", 33, [box(0, 0, 191, 191, 0), box(0, 0, 191, y0 - 1, 1), box(0, y1 + 1, 191, 191, 1), box(0, y0, x0 - 1, y1, 1), box(x1 + 1, y0, 191, y1, 1)])];
}
function start(api) {
  Services.openShops(); People.spawn(); War.spawn(); Creatures.spawn(); Boss.rest(); for (const [id, [x, y]] of FISHING) api.spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
  const { Task, TaskManager } = api.core, units = [Effects, Truce, War, Dead, Hazards, Creatures, Boss, Services, Tasks, People, Respect, Mood];
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { for (const unit of units) try { unit.tick(); } catch (error) { console.error("[Faelwyn] a tick broke off", error); } } })());
}
const visit = ({ player }) => { player.getMovementQueue().reset(); player.moveTo(S.at(...HOME)); return true; };
/** For testing: ::faelwar horn, quiet, silver, dusk, rest, and film silver (or dusk, truth) for an ending's scene. */
function direct({ player, parts }) {
  const what = parts?.[1]; if (what === "horn") Truce.set(true); else if (what === "quiet") Truce.set(false); else if (S.SIDES[what]) War.takes(what); else if (what === "rest") Boss.skip(); else if (what === "film" && Tour.endings[parts[2]]) Tour.endings[parts[2]].start({ player, parts: [] }); else player.sendMessage("::faelwar horn, quiet, silver, dusk, rest or film <ending>."); return true;
}

module.exports = {
  name: "Faelwyn",
  description: "Faelwyn, an original elven forest where two bands of one people have been at war for a thousand years: ::faelwyn.",
  register(api) {
    S.bind(api); S.setWatcher(Tour.isTouring);
    Dead.onLaid((player, side) => Tasks.did(player, "dead", side)); Hazards.onDisarm((player) => Tasks.did(player, "traps")); Services.onPick((player, side) => Tasks.did(player, "flowers", side)); Creatures.setTogether((npc) => npc?.__together === true);
    Mood.setVoice((player) => (S.onCrown(player.getLocation()) && Boss.fight() ? "storm" : S.onCrown(player.getLocation()) ? null : Respect.hunted(player) && !Respect.inField(player.getLocation()) ? "hunted" : Truce.active() ? "truce" : War.raining() ? "rain" : null));
    Ore.register(api, S); for (const unit of [Trees, Story, Respect, War, Dead, Hazards, Boss, Services, Tasks, People, Endings, Pet, Tour]) unit.register(api);
    for (const area of areas()) api.registerArea(area);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
    api.onServerStartup(() => start(api));
    api.registerCommand("faelwyn", visit, api.core.PlayerRights.NONE, "Go to Faelwyn");
    api.registerCommand("faelwar", direct, api.core.PlayerRights.ADMINISTRATOR, "Test Faelwyn's war: horn, quiet, silver, dusk, rest, film");
  },
};
