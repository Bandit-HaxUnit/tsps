"use strict";
// The casino's floor plan, shared by the map (layout.cjs) and the plugin (place.json). Tiles local to the map, x east, y north.
// Rooms are [x0, y0, x1, y1], both ends included.
const ROOMS = {
  lobby: [88, 84, 103, 91], bar: [76, 84, 87, 91], shop: [104, 84, 115, 91], floor: [76, 92, 115, 119], stage: [86, 120, 105, 127], balcony: [90, 128, 101, 133],
  kitchen: [62, 84, 75, 93], west: [62, 94, 75, 97], teller: [72, 98, 75, 109], counting: [62, 98, 71, 109], laundry: [62, 110, 75, 119], backstage: [62, 120, 85, 133],
  dock: [116, 84, 129, 95], east: [116, 96, 119, 119], guards: [120, 96, 129, 109], office: [120, 110, 129, 119], rollers: [106, 120, 129, 133],
  vaults: [62, 134, 129, 137], archive: [62, 138, 79, 147], hoard: [80, 138, 111, 147], boiler: [112, 138, 129, 147],
};
/** Doors: [name, x, y, side of that tile it is on (0 west, 1 north, 2 east, 3 south), what it is, rooms on both sides]. */
const DOORS = {
  kitchen: [62, 88, 0, "door_lock", "outside", "kitchen"], stagedoor: [62, 126, 0, "door_lock", "outside", "backstage"], dock: [129, 89, 2, "door_lock", "outside", "dock"],
  kitchen_in: [68, 93, 1, "door_staff", "kitchen", "west"], west: [76, 95, 0, "door_staff", "west", "floor"], teller: [74, 97, 1, "door_lock", "west", "teller"], counting: [72, 103, 0, "door_lock", "teller", "counting"],
  laundry: [76, 114, 0, "door_staff", "laundry", "floor"], laundry_in: [68, 119, 1, "door_staff", "laundry", "backstage"], wing: [86, 123, 0, "door_staff", "backstage", "stage"], bar: [76, 88, 0, "door_staff", "kitchen", "bar"],
  east: [116, 106, 0, "door_staff", "floor", "east"], dock_in: [117, 95, 1, "door_staff", "dock", "east"], guards: [120, 103, 0, "door_staff", "east", "guards"], office: [120, 115, 0, "door_lock", "east", "office"],
  rollers: [110, 119, 1, "door_guest", "floor", "rollers"], rollers_back: [118, 119, 1, "door_code", "east", "rollers"], vaults_west: [70, 133, 1, "door_lock", "backstage", "vaults"], vaults_east: [122, 133, 1, "door_code", "rollers", "vaults"],
  archive: [72, 137, 1, "door_staff", "vaults", "archive"], boiler: [120, 137, 1, "door_staff", "vaults", "boiler"],
};
const VAULT = { x: 94, y: 138, w: 3 };                         // the vault door stands on the hoard's own south edge
/** What is in the way of nobody but guests: the heist's copy of the map has none of the doors, the plugin hangs them. */
const SPOT = { fountain: [96, 76], front: [95, 82], safe: [63, 108], strongbox: [126, 131], home: [44, 64], table: [62, 45], stand: [96, 131], chandelier: [94, 104] };
module.exports = { ROOMS, DOORS, VAULT, SPOT };
