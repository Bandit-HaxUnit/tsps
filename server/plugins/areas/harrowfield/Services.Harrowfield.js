"use strict";

/** Shops, the harvest, reading matter and the way in and out. Bank, trees, rocks, furnace and mill work by their names. */
const S = require("./Shared.Harrowfield");

const SHOPS = {
  store: { id: 64850, name: "Threadgold's General Store", stock: [[1931, 30], [1925, 30], [590, 10], [1755, 10], [2347, 10], [946, 10], [954, 10], [1735, 5], [1351, 10], [1265, 10], [1933, 20], [36, 20]] },
  inn: { id: 64851, name: "The Last Sheaf", stock: [[1917, 50], [2309, 40], [2003, 20], [1891, 10], [2142, 30], [1985, 20], [1965, 20], [1959, 3]] },
  smith: { id: 64852, name: "Brand's Forge", stock: [[2347, 10], [1267, 5], [1269, 5], [1349, 5], [1353, 5], [1323, 3], [1325, 2], [1153, 3], [1157, 2], [1115, 2], [1119, 1], [1191, 3], [1193, 2], [2351, 20], [2353, 10]] },
  fishing: { id: 64853, name: "Wenna's Tackle", stock: [[303, 10], [307, 10], [309, 10], [313, 1000], [314, 1000], [335, 10], [317, 20]] },
  witch: { id: 64854, name: "Granny Nettle's Oddments", stock: [[554, 1000], [555, 1000], [556, 1000], [557, 1000], [558, 1000], [559, 1000], [562, 250], [561, 100], [560, 100], [221, 50], [227, 50], [233, 5]] },
};
const TRAVEL = { away: { x: 3231, y: 3222, z: 0 }, home: [94, 100] };
const REGROW = 25;                                           // ticks until a picked stalk stands again

function open(player, key) { S.core().ShopManager.open(player, SHOPS[key].id); }
function openShops() {
  const { ShopDefinition, ShopManager } = S.core();
  for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "harrowfield"));
}

/** Pulls something up; it is back after a while. */
function harvest(piece, item, said, stubble) {
  return (event) => {
    if (!S.ours(event, piece)) return false;
    const { player, object } = event, { Animation, GameObject, Item, TaskManager, TimedObjectReplacementTask } = S.core();
    if (player.getInventory().isFull()) { player.sendMessage("You don't have enough space for that."); return true; }
    if (object.__harrowfieldPicked) return true;
    object.__harrowfieldPicked = true; player.performAnimation(new Animation(827)); player.getInventory().add(new Item(item, 1)); player.sendMessage(said);
    TaskManager.submit(new TimedObjectReplacementTask(object, new GameObject(S.LOC[stubble], object.getLocation(), object.getType(), object.getFace(), null), REGROW, true));
    const { Task } = S.core(); TaskManager.submit(new (class extends Task { constructor() { super(REGROW, null, false); } execute() { object.__harrowfieldPicked = false; this.stop(); } })());
    return true;
  };
}
const read = (texts) => (event) => { const key = Object.keys(texts).find((name) => S.ours(event, name)); if (!key) return false; S.say(event.player, texts[key].map((t) => ["box", t])); return true; };
const READING = {
  signpost: ["North: Harrow Keep, and the hills. East: the bridge, and the barrows. South: the farms and the lake.", "West: the fields. Somebody has scratched underneath: 'not after dark'."],
  notice: ["LOST: one cat. Answers to nothing. FOUND: one cat.", "WANTED: hands for the harvest. Bring your own scythe. Payment on survival.", "The Reeve reminds everybody that offerings at the Threshing Stone are at the offerer's own risk."],
  king_effigy: ["'He gives the summer. We give him something back.'", "The straw is this year's. The stone beneath it is a great deal older than the village."],
  books: ["You read a page of 'Harvest Rites, vol. IV'. 'When he kneels, his straw men will bring him their strength. Do not let them arrive.'", "Somebody has written in the margin: 'STAND BEHIND HIM. Behind. Not in front. We lost Osric.'"],
};

function travel(player, home) {
  const to = home ? S.world(...TRAVEL.home) : TRAVEL.away;
  player.getMovementQueue().reset(); player.moveTo(new (S.core().Location)(to.x, to.y, 0));
  player.sendMessage(home ? "Tam sets you down in Harrowfield. The air smells of straw and apples." : "Tam sets you down by Lumbridge Castle, a little out of breath.");
}

module.exports = { SHOPS, TRAVEL, READING, open, openShops, harvest, read, travel };
