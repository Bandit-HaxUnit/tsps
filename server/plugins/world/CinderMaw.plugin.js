"use strict";

/** The Cinder Maw, an original lava boss room (map square 5912). Built by forge/cinder-maw. */
const ENTRANCE = { x: 1504, y: 1551, z: 0 };
const OUTSIDE = { x: 3222, y: 3218, z: 0 };

/** The magma golem (forge/magma-golem), on the bronze star: its south-west tile, as it is four wide. */
const GOLEM = { id: 60000, x: 1502, y: 1566, z: 0, wanderRadius: 0 };

function moveTo(core, player, tile) {
  player.moveTo(new core.Location(tile.x, tile.y, tile.z));
}

function enter(api, { player }) {
  moveTo(api.core, player, ENTRANCE);
  player.getPacketSender().sendMessage("The heat of the Cinder Maw hits you like a wall.");
}

function leave(api, { player }) {
  moveTo(api.core, player, OUTSIDE);
}

module.exports = {
  name: "CinderMaw",
  description: "The Cinder Maw, an original lava boss room: ::cindermaw goes in, its Molten rift leads out.",
  register(api) {
    api.onServerStartup(() => api.spawnNpc(GOLEM));
    api.registerCommand("cindermaw", enter.bind(null, api), api.core.PlayerRights.NONE, "Enter the Cinder Maw boss room");
    api.onObjectInteraction("Molten rift", { Leave: leave.bind(null, api) });
  },
};
