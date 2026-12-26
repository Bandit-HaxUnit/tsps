"use strict";

/**
 * Asterfell, an original village high in the mountains that prays to a fallen star (map squares 16-18, 95-97), built by
 * forge/asterfell and forge/library.
 *   ::startour plays a film of it. ::starstory says what you know and what to do next.
 *   ::asterfell goes there. ::star tells when the star will cry, and what holds until it stops.
 */
const S = require("./asterfell/Shared.Asterfell");
const Effects = require("./asterfell/Effects.Asterfell");
const Mood = require("./asterfell/Mood.Asterfell");
const Star = require("./asterfell/Star.Asterfell");
const Story = require("./asterfell/Story.Asterfell");
const Hollow = require("./asterfell/Hollow.Asterfell");
const Boss = require("./asterfell/Boss.Asterfell");
const Creatures = require("./asterfell/Creatures.Asterfell");
const Endings = require("./asterfell/Endings.Asterfell");
const Newborn = require("./asterfell/Newborn.Asterfell");
const Oriel = require("./asterfell/Oriel.Asterfell");
const People = require("./asterfell/People.Asterfell");
const Pet = require("./asterfell/Pet.Asterfell");
const Ore = require("./Ore.Areas");
const Services = require("./asterfell/Services.Asterfell");
const Tour = require("./asterfell/Tour.Asterfell");

const HOME = [96, 54], FIGHTS = { vigil: Oriel.boss, cradle: Newborn.boss };
/** Lines let down from the jetty: net and bait. */
const FISHING = [[1530, [126, 86]], [1530, [126, 88]]];
/** Its own music in the rooms under it, where more than one may join a fight. */
const SONG = { hollow: 84, vigil: 277, cradle: 380 };
function areas() {
  const { Area, Boundary } = S.core(), box = ({ x, y }) => new Boundary(x, x + 63, y, y + 63, 0);
  return Object.entries({ hollow: "The Hollow", vigil: "The elder's vigil", cradle: "The star's bowl" }).map(([room, name]) => new (class extends Area { getName() { return name; } getMusicTrack() { return SONG[room]; } isMulti() { return true; } })([box(S.ROOMS[room])]));
}
function start(api) {
  Star.start(); Services.openShops(); People.spawn(); Creatures.spawn(); for (const boss of Boss.bosses) boss.rest();
  for (const [id, ...tiles] of FISHING) for (const [x, y] of tiles) api.spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
  const { Task, TaskManager } = api.core, units = [Effects, Hollow, Star, Services, People, Creatures, Boss, Mood];
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { for (const unit of units) unit.tick(); } })());
}
const visit = ({ player }) => { player.getMovementQueue().reset(); player.moveTo(S.at(...HOME)); return true; };

module.exports = {
  name: "Asterfell",
  description: "Asterfell, an original mountain village that prays to a fallen star, and what the star does to them: ::asterfell.",
  register(api) {
    S.bind(api);
    Object.assign(Hollow, { fights: (player, room) => FIGHTS[room]?.fight?.rule ?? null, fightShade: (player, room) => FIGHTS[room]?.dark(player) ?? false, vigil: (player) => Oriel.enter(player, Hollow.go, Hollow.box), leave: (event) => { if (!S.ours(event, "hdoor_star") || S.roomAt(event.player.getLocation()) !== "vigil") return false; Hollow.go(event.player, Hollow.at(52, 16)); return true; } });
    Ore.register(api, S); for (const unit of [Star, Story, Hollow, Services, People, Boss, Endings, Pet, Tour]) unit.register(api);
    S.setWatcher(Tour.isTouring);
    api.onNpcInteraction("Star ewe", { Shear: Creatures.shear });
    for (const area of areas()) api.registerArea(area);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
    api.onServerStartup(() => start(api));
    api.registerCommand("asterfell", visit, api.core.PlayerRights.NONE, "Go to Asterfell");
  },
};
