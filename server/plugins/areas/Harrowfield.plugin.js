"use strict";

/**
 * Harrowfield, an original harvest village (map squares 15-17, 86-88), built by forge/harrowfield and forge/library.
 *   ::harrowfield goes there, and so does Tam Wayland, who waits with his cart by Lumbridge Castle.
 *   ::harrowtour plays a film of it.
 */
const S = require("./harrowfield/Shared.Harrowfield");
const People = require("./harrowfield/People.Harrowfield");
const Creatures = require("./harrowfield/Creatures.Harrowfield");
const Services = require("./harrowfield/Services.Harrowfield");
const King = require("./harrowfield/King.Harrowfield");
const Tour = require("./harrowfield/Tour.Harrowfield");

/** Net and bait by the jetty, lure and bait along the river. */
const FISHING = [[1530, [112, 47], [111, 42]], [1526, [115, 88], [114, 84], [115, 105]]];

function start() {
  Services.openShops(); People.spawn(); Creatures.spawn();
  for (const [id, ...tiles] of FISHING) for (const [x, y] of tiles) S.api().spawnNpc({ id, ...S.world(x, y), wanderRadius: 0 });
}
const visit = ({ player }) => Services.travel(player, true);
const { READING } = Services;

module.exports = {
  name: "Harrowfield",
  description: "Harrowfield, an original harvest village with its people, shops, creatures and the Harvest King: ::harrowfield.",
  FISHING,
  register(api) {
    S.bind(api);
    api.onServerStartup(start);
    for (const area of King.areas()) api.registerArea(area);
    api.registerCommand("harrowfield", visit, api.core.PlayerRights.NONE, "Go to Harrowfield");
    S.setWatcher(Tour.isTouring);
    Tour.register(api);
    People.register(api);
    api.onObjectInteraction("Ripe wheat", { Pick: Services.harvest("wheat", 1947, "You pick some grain.", "wheat_cut") });
    api.onObjectInteraction("Prize cabbage", { Pick: Services.harvest("cabbage", 1965, "You pick a prize cabbage. Third place now, at best.", "grass") });
    api.onObjectInteraction("Signpost", { Read: Services.read({ signpost: READING.signpost }) });
    api.onObjectInteraction("Notice board", { Read: Services.read({ notice: READING.notice }) });
    api.onObjectInteraction("The Harvest Idol", { Read: Services.read({ king_effigy: READING.king_effigy }) });
    api.onObjectInteraction("Bookcase", { Search: Services.read({ books: READING.books }) });
    api.onObjectInteraction("Threshing stone", { Offer: King.offer });
    api.onNpcImmune(S.NPC.harvest_king, King.immune);
    api.onNpcBeforeDeath(King.beforeDeath);
    api.onNpcDeath(King.npcDied);
    api.onShouldDropItemsOnDeath(King.keepItems);
    api.onPlayerDeath(King.playerDied);
    api.onCustomEvent("npc-drops:add", Creatures.addDrops);
  },
};
