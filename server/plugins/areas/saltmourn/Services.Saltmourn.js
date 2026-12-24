"use strict";

/** Shops, doors, the ferry and everything there is to read or search. Bank booths, the range and fishing work by their names. */
const S = require("./Shared.Saltmourn");
const Tide = require("./Tide.Saltmourn");
const Truth = require("./Truth.Saltmourn");

const SHOPS = {
  tackle: { id: 64860, name: "Nan Tully's Nets", stock: [[303, 20], [305, 10], [307, 20], [309, 10], [301, 20], [311, 10], [313, 1500], [314, 1000], [954, 20], [590, 10], [36, 30], [1925, 20], [946, 10]] },
  finds: { id: 64861, name: "Isla's Finds (some still wet)", stock: [[407, 5], [411, 3], [401, 30], [405, 2], [1635, 3], [1637, 2], [1623, 3], [1635, 3], [670, 5], [1203, 5], [1323, 3], [1153, 3], [1061, 5], [954, 10]].filter(([id], k, all) => all.findIndex(([other]) => other === id) === k) },
  inn: { id: 64862, name: "The Dry Bed", stock: [[1917, 50], [1993, 20], [2309, 30], [339, 30], [351, 20], [325, 40], [2140, 20], [1891, 10], [2003, 15]] },
  hole: { id: 64863, name: "Finch's Low-tide Goods", stock: [[1523, 20], [385, 80], [2434, 25], [3024, 15], [2444, 10], [5952, 10], [892, 500], [560, 500], [565, 500], [561, 500], [5698, 3], [6570, 0]].filter(([, n]) => n > 0) },
};
const TRAVEL = { away: { x: 3041, y: 3235, z: 0 }, home: [55, 88] };

function open(player, key) {
  if (key === "hole" && !Tide.isLow()) { player.sendMessage("Finch has already nailed the shutters down. Come back when the tide is out."); return; }
  S.core().ShopManager.open(player, SHOPS[key].id);
}
function openShops() {
  const { ShopDefinition, ShopManager } = S.core();
  for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "saltmourn"));
}
function bank(player) { const { Bank } = S.core(); if (!Bank.isOpen(player)) player.getBank(player.getCurrentBankTab()).open(); }

function go(player, location, said) { player.getMovementQueue().reset(); player.moveTo(location); if (said) player.sendMessage(said); }
function travel(player, home) {
  if (home) go(player, S.at(...TRAVEL.home), "Pell counts you onto the quay. Then he counts you again.");
  else go(player, new (S.core().Location)(TRAVEL.away.x, TRAVEL.away.y, 0), "Pell rows without a word, and sets you down at Port Sarim.");
}
/** Whether a player is somewhere in Saltmourn, over the ground or under it. */
const here = (player) => { const l = player.getLocation(), x = l.getX() - S.BASE.x, y = l.getY() - S.BASE.y; return (x >= 0 && y >= 0 && x < 192 && y < 192) || S.roomAt(l) !== null; };

/** Doors between the streets and what lies under them. Coming out at high tide, you come up on the steps instead. */
const DOORS = {
  church_door: { to: () => S.under(16, 9), said: "You squeeze through the drowned door. The water in here has never gone down." },
  churchexit: { out: [111, 69] }, cave_mouth: { to: () => S.under(49, 5), said: "The cave breathes in, and you go with it." }, caveexit: { out: [116, 102] },
  ladder: { to: () => S.at(138, 89), said: "You climb a great many rungs, and come up under the lighthouse." }, hatch: { to: () => S.under(52, 57), said: "The ladder goes down a long way. It is wet the whole way." },
};
function through(name) {
  return (event) => {
    if (!S.ours(event, name)) return false;
    const { player } = event, door = DOORS[name];
    if (door.to) { go(player, door.to(), door.said); return true; }
    const out = S.at(...door.out);
    if (Tide.isLow()) go(player, out); else go(player, Tide.shoreFor(out), "The sea is over the street. You swim up through it, and it lets you go.");
    return true;
  };
}

// ---------------------------------------------------------------- what can be read
const GRAVES = {
  grave0: ["'ANNA REEVE, wife of the harbour master. Coming home, aboard the Homeward.'"],
  grave1: ["'THE TULLY BOYS, 9 and 11. Aboard the Homeward. The net was not wide enough.'"],
  grave2: ["'ELIAS HOLT, mate of the Homeward. She kept the light for him every night but one.'"],
  grave3: ["The name has been scratched out with a knife. Underneath, small: 'she knew my voice'."],
};
/** piece: the pages, and the clue it gives (or a function that decides both). */
const READING = {
  signpost: { pages: ["North, up the hill: the square, the chapel, the inn. Further: the graveyard.", "East, down the Drowned Stair: LOW SALTMOURN. Somebody has painted over it: 'WHEN THE BELL RINGS, CLIMB.'"] },
  notice: { pages: ["TIDES. The low town is open while the water is out. The Harbour accepts no claims, on behalf of the living or otherwise.", "LOST, from the upper town, this month: A. Marsh, the younger Pike girl, the baker. If you hear the bell at night, STAY INDOORS.", "The storm of eleven years ago was a STORM. Asking about it again will be charged as loitering. - D. Reeve, Harbour Master"] },
  monument: { clue: "monument", pages: ["The Watching Wife. She holds up a lantern that has never been lit.", "'To the hundred and twelve lost with the HOMEWARD, eleven years ago, in the great storm.' You count the names. A hundred and twelve.", "Under the last name somebody has scratched: 'there was no wind'."] },
  ...Object.fromEntries(Object.entries(GRAVES).map(([name, pages]) => [name, { clue: "graves", pages }])),
  falselight: { clue: "falselight", pages: ["A ship's lantern on a pole, on the edge of the cliff. The glass is clean and the oil is fresh.", "From the sea, it would look exactly like a harbour light. There is no harbour under it. There are only rocks."] },
  maps: { clue: "desk", pages: ["Tide tables, eleven years of them, in a very neat hand. One night has been cut out with a knife.", "The page after it says only: 'Light relit. Bell rope could not be recovered. Osric could not be recovered.'"] },
  log: { clue: "log", pages: ["The Homeward's log. The ink has run, but the last page was written hard enough to feel.", "'Clear night, no wind to speak of. The boys are on deck, looking for their mothers. No light on the headland. Odd.'", "'We can hear the church bell. Osric is ringing us in, bless him. Steering for the bell.'", "There is no more."] },
  loot: { clue: "loot", pages: ["Rope. Brass fittings. A sea chest somebody broke open and didn't find anything in.", "At the bottom, dry and in pairs: children's shoes. Nobody has sold them. Nobody has thrown them away either."] },
};
function read(name) {
  return (event) => {
    const page = READING[name]; if (!page || !S.ours(event, name)) return false;
    S.say(event.player, page.pages.map((text) => ["box", text]), page.clue && !Truth.knows(event.player, page.clue) ? () => Truth.learn(event.player, page.clue) : null);
    return true;
  };
}
/** Several pieces share a name on the map (three kinds of gravestone): the first that is really it answers. */
const any = (...handlers) => (event) => handlers.some((handler) => handler(event));
function knock(event) {
  if (!S.ours(event, "lighthouse")) return false;
  const { player } = event;
  S.say(player, [["box", Truth.knows(player, "osric") ? "Nobody answers. Through the door you hear somebody snoring, for the first time in eleven years." : "'It's open,' says a voice at once, as if it had been standing behind the door. 'It is always open. I'm round the side.'"]]);
  return true;
}
function board(event) {
  if (!["ferry", "ferry_rise", "ferry_high", "ferry_fall"].some((name) => S.ours(event, name))) return false;
  S.choose(event.player, ["Take the ferry to Port Sarim.", () => { event.player.getPacketSender().sendInterfaceRemoval(); travel(event.player, false); }], ["Stay on dry land.", () => event.player.getPacketSender().sendInterfaceRemoval()]);
  return true;
}
const trade = (name, key) => (event) => { if (!S.ours(event, name)) return false; open(event.player, key); return true; };

function register(api) {
  const on = (label, option, ...handlers) => api.onObjectInteraction(label, { [option]: any(...handlers) });
  on("Drowned door", "Enter", through("church_door")); on("Church door", "Leave", through("churchexit")); on("Tide cave", "Enter", through("cave_mouth"));
  on("Way out", "Leave", through("caveexit")); on("Ladder", "Climb-up", through("ladder")); on("Hatch", "Climb-down", through("hatch"));
  on("Signpost", "Read", read("signpost")); on("Harbour board", "Read", read("notice")); on("The Watching Wife", "Read", read("monument"));
  on("Gravestone", "Read", ...Object.keys(GRAVES).map(read)); on("False light", "Inspect", read("falselight")); on("Harbour master's desk", "Search", read("maps"));
  on("Ship's log", "Read", read("log")); on("Salvage", "Search", read("loot")); on("Lighthouse", "Knock", knock); on("Pell's ferry", "Board", board);
  on("Isla's finds", "Trade", trade("stall_finds", "finds")); on("Nan's stall", "Trade", trade("stall_nets", "tackle"));
}
module.exports = { SHOPS, TRAVEL, READING, DOORS, open, openShops, bank, travel, here, register };
