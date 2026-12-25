"use strict";

/**
 * Mascarelle, an original canal city where the masked ball has lasted a hundred years (map squares 11-13, 95-97, the Low Quarter
 * in 12, 92 and the palace's ballroom in 14, 92), built by forge/mascarelle and forge/library.
 *   ::masktour plays a film of it.
 *   ::mascarelle goes there. ::maskstory says what you know and what to do next. ::stillness tells when the music stops.
 */
const S = require("./mascarelle/Shared.Mascarelle");
const Boss = require("./mascarelle/Boss.Mascarelle");
const Corvane = require("./mascarelle/Corvane.Mascarelle");
const Creatures = require("./mascarelle/Creatures.Mascarelle");
const Effects = require("./mascarelle/Effects.Mascarelle");
const Endings = require("./mascarelle/Endings.Mascarelle");
const Freeze = require("./mascarelle/Freeze.Mascarelle");
const Guests = require("./mascarelle/Guests.Mascarelle");
const Low = require("./mascarelle/Low.Mascarelle");
const Mood = require("./mascarelle/Mood.Mascarelle");
const People = require("./mascarelle/People.Mascarelle");
const Pet = require("./mascarelle/Pet.Mascarelle");
const Services = require("./mascarelle/Services.Mascarelle");
const Story = require("./mascarelle/Story.Mascarelle");
const Tour = require("./mascarelle/Tour.Mascarelle");
const Valcorin = require("./mascarelle/Valcorin.Mascarelle");

const HOME = [97, 85];
/** Lines let down from two bridges: net and bait, and the big ones on the far side. */
const FISHING = [[1530, [138, 70], [94, 76]], [1519, [143, 71]]];
/** The city's own music is the ball's (Freeze.Mascarelle); its rooms, and where more than one may join a fight. */
const SONG = { low: 84, lab: 277, ballroom: 380 };
function areas() {
  const { Area, Boundary } = S.core(), box = ({ x, y }, [x0, y0, x1, y1]) => new Boundary(x + x0, x + x1, y + y0, y + y1, 0);
  const area = (name, song, boundary) => new (class extends Area { getName() { return name; } getMusicTrack() { return song; } isMulti() { return true; } })([boundary]);
  return [area("Corvane's laboratory", SONG.lab, box(S.BELOW, S.PLACE.rooms.lab)), area("The Low Quarter", SONG.low, box(S.BELOW, [0, 0, 63, 63]))];
}
function start(api) {
  Services.openShops(); Guests.spawn(); People.spawn(); Creatures.spawn(); for (const boss of Boss.bosses) boss.rest();
  for (const [id, ...tiles] of FISHING) for (const [x, y] of tiles) api.spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
  const { Task, TaskManager } = api.core, units = [Effects, Freeze, Guests, People, Creatures, Low, Boss, Mood];
  TaskManager.submit(new (class extends Task { constructor() { super(1, null, false); } execute() { for (const unit of units) unit.tick(); } })());
}
const visit = ({ player }) => { player.getMovementQueue().reset(); player.moveTo(S.at(...HOME)); return true; };

module.exports = {
  name: "Mascarelle",
  description: "Mascarelle, an original canal city where the masked ball never ends, Doctor Corvane and Count Valcorin: ::mascarelle.",
  FISHING,
  register(api) {
    S.bind(api);
    for (const unit of [Story, Freeze, Services, People, Low, Corvane, Boss, Endings, Pet, Tour]) unit.register(api);
    S.setWatcher(Tour.isTouring);
    Mood.setRooms((player, room) => (room === "ballroom" && Valcorin.boss.fight ? "ballroom" : null));     // gold and red have to be told apart in there
    Freeze.setSong((player) => (Valcorin.boss.fight && S.roomAt(player.getLocation()) === "ballroom" ? SONG.ballroom : null));
    for (const area of areas()) api.registerArea(area);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
    api.onServerStartup(() => start(api));
    api.registerCommand("mascarelle", visit, api.core.PlayerRights.NONE, "Go to Mascarelle");
  },
};
