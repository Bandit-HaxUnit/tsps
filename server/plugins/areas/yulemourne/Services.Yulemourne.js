"use strict";

/** Shops, the hall door and everything there is to read or search. Bank booths, ranges, furnace, anvil, altar, rocks, trees and fishing work by their names. */
const S = require("./Shared.Yulemourne");
const Midnight = require("./Midnight.Yulemourne");
const Truth = require("./Truth.Yulemourne");

const SHOPS = {
  toys: { id: 64870, name: "Wick's Toys (please don't ask)", stock: [[7759, 20], [7763, 20], [7767, 20], [673, 5], [688, 50], [1759, 30], [1733, 10], [1734, 200], [1755, 5], [946, 10]] },
  bakery: { id: 64871, name: "Crumb & Daughter", stock: [[2309, 50], [1891, 20], [1897, 15], [2325, 15], [2327, 15], [1973, 30], [1933, 20], [1944, 20], [1927, 10], [1887, 5], [2313, 5]] },
  inn: { id: 64872, name: "The Full Glass", stock: [[1917, 50], [5763, 20], [2017, 20], [1993, 20], [712, 40], [4239, 20], [2003, 30], [6705, 40], [351, 40]] },
  furs: { id: 64873, name: "Warm Things", stock: [[6862, 10], [6863, 10], [6856, 10], [6857, 10], [10065, 5], [10067, 5], [1059, 10], [1061, 10], [958, 20], [948, 20], [6814, 20]] },
  candles: { id: 64874, name: "Candles for the Windows", stock: [[36, 200], [590, 20], [4529, 10], [4548, 5], [1511, 100], [954, 10], [385, 60], [2434, 20], [3024, 15], [24437, 1]] },
};
const HALL = { in: [18, 10], out: [92, 149] };

function open(player, key) { S.core().ShopManager.open(player, SHOPS[key].id); }
function openShops() {
  const { ShopDefinition, ShopManager } = S.core();
  for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "yulemourne"));
}
function go(player, location, said) { player.getMovementQueue().reset(); player.moveTo(location); if (said) player.sendMessage(said); }
const close = (player) => player.getPacketSender().sendInterfaceRemoval();

// ---------------------------------------------------------------- what can be read
/** piece: the pages, and the clue it gives. `at` tells pieces of one kind apart by where they stand. */
const READING = [
  ["signpost", { pages: ["North: the square, the chapel, the workshop. Then the mountain, and don't.", "East: the lake. South: the gate, the woods. Somebody has carved a small sleigh into the post, and somebody else has scratched it out."] }],
  ["giver", { clue: "giver", pages: ["The Giver. An old man in a hood, bent under a sack, holding out a loaf. The village has polished his hands until they shine.", "'TO HIM WHO CAME IN THE HUNGRY WINTER, when we had eaten the horses. He asked for so little.'", "It doesn't say what he asked for."] }],
  ["listboard", { clue: "board", pages: ["THE LIST. A single sheet, nailed at a height a child could reach. One name on it, crossed out: 'O. Linde'.", "Under it are the holes of many other nails, and scraps of many other sheets. You compare a few. No two were written by the same hand.", "'EVERY HOUSE WILL HAVE ITS LIGHTS LIT. EVERY HOUSE WILL SING. By order, B. Holle, Mayor.'"] }],
  ["carol_stand", { pages: ["The carollers' book. The tune is an old one: come in, come in, the night is cold.", "The words are only names. There are a great many verses."] }],
  ["angel", { clue: "graves", pages: ["A stone angel with its face in its hands. The snow on the graves is deep and quite smooth.", "You read the dates. The winter of the hunger fills four rows: old people first, then very small ones. After that year there isn't one grave.", "Forty years. You think of all the lit windows. Nobody has died in Yulemourne. 'Away for Christmas', it says on the last stone, and nothing else."] }],
  ["lectern", { pages: ["The parish book. 'Rung at midnight, as always, for the whole of the time it takes him to come and go. They must not have to hear it. A.'", "The same sentence, every night, for forty years. Tonight's is already written."] }],
  ["desk", { clue: "desk", pages: ["The mayor's desk. Seals, wax, a bowl of nuts. In the bottom drawer, tied up in red ribbon like letters from somebody loved: the lists.", "Each night's is a handful of folded papers. One name on each, from every house. The one that comes up most is copied out clean.", "They disguise their writing, at first. After the third or fourth year nobody bothers."] }],
  ["workbench", { clue: "toys", pages: ["A half-mended doll. You turn it over. Under the dress, in thread so small you have to tilt it to the light, is a name: 'Osk. Linde'.", "There is a name in the bear as well. And in the wooden soldier. The oldest are worn quite smooth.", "The doll is warm. You put it down. You are fairly sure you put it down the other way up."] }],
  ["cot", { clue: "bed", pages: ["A small bed, very neatly made. A wooden horse is tucked in where a child would be.", "Under the pillow are eleven sheets of paper, and on every sheet the same word, over and over, getting better: 'Pip. Pip. Pip.'"] }],
  ["frozenman", { clue: "letter", at: [[71, 44]], pages: ["He is sitting against a tree with his hat in his lap. In the hat is a letter, stiff as a plate.", "'Sir. You have my brother since last Christmas. He was not bad. We only had to write somebody. I have brought my own name to change for his.'"] }],
  ["frozenman", { clue: "letter", at: [[152, 73]], pages: ["She had almost got across the lake. There is a small shoe in each of her pockets.", "'If found: tell them in the village it wasn't the cold. Tell them I looked back.'"] }],
  ["frozenman", { clue: "letter", at: [[84, 150]], pages: ["He died in sight of the door, kneeling, one hand still up to knock.", "A letter is pinned to his coat: 'To Father Yule. I wrote my wife's name because she had written mine. Please advise.'"] }],
  ["frozenboat", { pages: ["A rowing boat, frozen in up to its oars. Two blankets, a loaf, a child's sledge.", "Somebody was going to leave. The oars are still out."] }],
  ["gingerhouse", { pages: ["The sugar on the windows is dirty and very old. You break off a corner. It bleeds a little jam.", "Inside there is a row of gingerbread people on a shelf. Each has a different face. Somebody took trouble over them."] }],
  ["sleigh", { pages: ["A sleigh, big enough for something very big. The harness has been cut through with a kitchen knife.", "Eight collars hang from the pole. Something has been chewing them."] }],
];
const READ = new Map();
for (const [piece, page] of READING) READ.set(piece, [...(READ.get(piece) ?? []), page]);
/** The page of a piece, by the name of its loc without its midnight ending. */
function pageOf(event) {
  const l = event.object?.getLocation?.() ?? event.location, t = l && S.local(l);
  for (const [piece, all] of READ) if (S.ours(event, piece) || S.ours(event, `${piece}_dark`)) return all.find((page) => !page.at || (t && page.at.some(([x, y]) => Math.abs(x - t[0]) <= 1 && Math.abs(y - t[1]) <= 1))) ?? all[0];
  return null;
}
function read(event) {
  const page = pageOf(event); if (!page) return false;
  S.say(event.player, page.pages.map((text) => ["box", text]), page.clue && !Truth.knows(event.player, page.clue) ? () => Truth.learn(event.player, page.clue) : null);
  return true;
}
const BOOKS = [[[77, 109], "Forty years of accounts. Flour in, sugar in, meat in: 'by gift'. Nothing out. In the last column, every night, the number 1."], [[85, 109], "'The Proper Keeping of Christmas'. Chapter one: Lights. Chapter two: Song. Chapter three: On Not Looking Up."], [[107, 68], "A ledger of what people have put away for somebody's return. Not one of them has ever been collected."]];
function books(event) {
  if (!S.ours(event, "books")) return false;
  const l = event.object?.getLocation?.() ?? event.player.getLocation(), [x, y] = S.local(l) ?? [0, 0], near = [...BOOKS].sort((a, b) => Math.hypot(a[0][0] - x, a[0][1] - y) - Math.hypot(b[0][0] - x, b[0][1] - y))[0];
  S.say(event.player, [["box", near[1]]]); return true;
}

// ---------------------------------------------------------------- the hall
/** Whether somebody may go in; Yule's fight answers. */
let doorOpen = () => true;
const setDoor = (answer) => { doorOpen = answer; };
function knock(event) {
  if (!S.ours(event, "halldoor")) return false;
  const { player } = event;
  if (Midnight.isMorning()) { S.say(player, [["box", "The door is open. There is nobody in the chair. Sunlight has got in, and doesn't seem to know what to do there."]], () => go(player, S.under(...HALL.in))); return true; }
  if (!doorOpen()) { player.sendMessage("Something very heavy is moving about in there. The door won't give."); return true; }
  S.say(player, [["box", "You knock. The sound goes in a long way. After a while a voice says, quite kindly: 'It is open. It has always been open. Nobody ever came to talk.'"]], () => S.choose(player,
    ["Go in.", () => { close(player); go(player, S.under(...HALL.in), "It is hardly warmer inside. Six fires burn along the walls, and there is a chair."); }],
    ["Not yet.", () => close(player)]));
  return true;
}
function peek(event) {
  if (!S.ours(event, "halldoor")) return false;
  S.say(event.player, [["box", Midnight.isMorning() ? "An empty chair, and a great many toys, sitting in the sun." : "Six fires. A table laid for more people than there are left in the village. And in the big chair, somebody very old, reading."]]);
  return true;
}
function leave(event) { if (!S.ours(event, "hallexit")) return false; go(event.player, S.at(...HALL.out), "The cold outside is only the ordinary kind."); return true; }
const trade = (event) => { const key = ["toys", "bread", "furs", "candles"].find((k) => S.ours(event, `stall_${k}`) || S.ours(event, `stall_${k}_dark`)); if (!key) return false; if (Midnight.isNight()) { event.player.sendMessage("Nobody is behind the stall. What is laid out on it is not what was there before."); return true; } open(event.player, key === "bread" ? "bakery" : key); return true; };

function register(api) {
  const on = (label, option, handler) => api.onObjectInteraction(label, { [option]: handler });
  for (const label of ["Signpost", "The Giver", "Village board", "Carollers' stand", "Weeping angel", "Lectern"]) on(label, "Read", read);
  for (const label of ["Mayor's desk", "Workbench", "Small bed", "Frozen traveller", "Frozen boat", "Gingerbread house", "Old sleigh"]) on(label, "Search", read);
  on("Bookcase", "Search", books); on("Hall door", "Knock", knock); on("Hall door", "Peek", peek); on("Hall door", "Leave", leave);
  for (const label of ["Toy stall", "Baker's stall", "Fur stall", "Candle stall"]) on(label, "Trade", trade);
}
module.exports = { SHOPS, HALL, READING, open, openShops, go, close, setDoor, register };
