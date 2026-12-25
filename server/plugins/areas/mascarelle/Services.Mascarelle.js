"use strict";

/** Shops, gondolas, the doors, and everything there is to read or look at. Bank booths, range, furnace, anvil and altar work by their names. */
const S = require("./Shared.Mascarelle");
const E = require("./Effects.Mascarelle");
const Freeze = require("./Freeze.Mascarelle");
const Story = require("./Story.Mascarelle");

const SHOPS = {
  masks: { id: 64880, name: "Morosin, Masks (No Refunds)", stock: [[1037, 10], [6335, 5], [6337, 5], [6339, 5], [1949, 10], [1005, 10], [1007, 10], [2631, 2], [12412, 2], [1733, 10], [1734, 200]] },
  sweets: { id: 64881, name: "Sugar for the Small Hours", stock: [[1973, 40], [1891, 20], [1897, 20], [2309, 40], [1993, 40], [1935, 20], [1933, 20], [1944, 20], [1927, 10], [2130, 10], [4242, 15]] },
  potions: { id: 64882, name: "Something for the Headache", stock: [[2428, 20], [113, 20], [2432, 20], [2434, 25], [3024, 15], [2446, 15], [227, 100], [233, 5], [221, 100], [6018, 1]] },
  cloth: { id: 64883, name: "Silk, Mostly", stock: [[950, 20], [1757, 5], [1761, 40], [1007, 10], [1019, 10], [1021, 10], [1023, 10], [1759, 40], [1755, 5], [2349, 20], [1775, 50]] },
  fish: { id: 64884, name: "Caught This Century", stock: [[303, 5], [305, 5], [309, 5], [313, 500], [314, 500], [311, 5], [385, 60], [379, 60], [317, 100], [335, 30], [590, 10]] },
};
/** Where the gondolas put in: [name, x, y]. */
const STOPS = [["The landing", 96, 44], ["The grand square", 96, 90], ["The mask market", 56, 94], ["The opera house", 48, 107], ["The rose garden", 61, 54], ["The glassworks", 136, 58], ["The chapel and the plague gate", 142, 90], ["Behind the palace", 97, 137]];
const DOOR = { palace: [96, 121], gate: [144, 94], ball: [31, 13], low: [31, 6] };

function open(player, key) { S.core().ShopManager.open(player, SHOPS[key].id); }
function openShops() {
  const { ShopDefinition, ShopManager } = S.core();
  for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "mascarelle"));
}
function go(player, location, said) { player.getCombat().reset(); player.getMovementQueue().reset(); player.moveTo(location); if (said) player.sendMessage(said); }
const close = (player) => player.getPacketSender().sendInterfaceRemoval();
/** Whether an object is this piece, gold or grey. */
const isPiece = (event, name) => S.ours(event, name) || S.ours(event, `${name}_still`);

/** Which way to go: the stops, a page at a time. */
function travel(player, from = 0) {
  const page = STOPS.slice(from, from + 4).map(([name, x, y]) => [name, () => { close(player); go(player, S.at(x, y), Freeze.isStill() ? "The gondolier doesn't move. The gondola does." : "He sings all the way there. It is always the same verse."); }]);
  S.choose(player, ...page, from + 4 < STOPS.length ? ["Somewhere else.", () => travel(player, from + 4)] : ["Somewhere else.", () => travel(player, 0)]);
}

// ---------------------------------------------------------------- what can be read
const paper = (clue, before, after) => (player) => [...before, Story.proof(player, clue), ...after];
/** piece: { pages, clue }. pages may be a question about the player. */
const READING = {
  signpost: { pages: ["North: the grand square, the palace. West: the mask market, the opera, the rose garden. East: the glassworks, the chapel.", "Under them a fourth arm has been sawn off. You can still read the first word: 'Low'."] },
  fountain: { pages: ["The Fountain of the Host. The Count in gilded bronze, one hand held out to a partner. There is nobody in the other half of the statue.", "'TO VALCORIN, WHO ASKED THE LAST GUEST TO DANCE.' The water is warm."] },
  notice: { clue: "gate", pages: ["BY ORDER OF THE COUNT. The Low Quarter is closed on account of the sickness. The gate will be opened when the sickness is over. A ball will be held meanwhile, to keep up the spirits of the city.", "It is dated a hundred years ago. Somebody has written under it with a fingernail: 'we can hear you'."] },
  lectern: { clue: "nobody", pages: ["The burial book. The writing stops half way down a page, in the middle of the plague. After that somebody has only drawn a line for every day.", "The lines go on to the end of the book, and on over the back cover, and down the leg of the lectern."] },
  desk: { clue: "way", pages: paper("way", ["The guest book of the ball. Nine hundred names in gold ink, each with the hour they came and how.", "The last line has no name in it. The ink is still wet."], ["You look at your finger. It has left no print on the page."]) },
  portrait: { clue: "hand", pages: paper("hand", ["The portrait of the last guest. The painter has finished the hall, the candles and the clothes. Where the face should be there is only canvas; it has been painted and scraped off many times.", "What the painter was sure about is the hands."], ["In the corner, very small: 'They stood quite still for me. Nobody has ever stood so still.'"]) },
  ledger: { clue: "flower", pages: paper("flower", ["The plague ledger. Names, beds, hours. Corvane's writing, small and straight. 'Bed 4, midnight. Bed 9, one o'clock. Bed 2.' Each has a small cross after it.", "Then the last night: 'A visitor sat with bed 6. I didn't see them come in. When bed 6 was over they thanked me, and asked where the music came from.'"], ["After that there are no more crosses."]) },
  bandstand: { pages: ["Violins, a harp, a drum. The players don't look at their hands. The strings have cut right through the tips of their gloves.", "Under the music, if you put your ear to the boards, there is another music, slower, coming up from below. Somebody is ringing bells."] },
  glassbench: { pages: ["Glass eyes, a whole tray, sorted by colour. They were made for the masks. They all roll over to look at you."] },
  workbench: { pages: ["Half-finished masks. On the inside of each there is a name, and a few dark threads that you decide are glue."] },
  mirror: { pages: ["You look in. You look back out. You could swear that one of you was a little late."] },
  sickbed: { clue: "nobody", pages: ["Somebody lies here with their eyes open. The skin is like paper. They were very ill, a hundred years ago, and they still are.", "'Is it over?' they say. You don't know which thing they mean."] },
  shrine: { pages: ["Candles, a child's mask, a heel of bread. It isn't a shrine to anybody who has died. It is for somebody to come."] },
};
const BOOKS = ["'On the Waltz'. One partner leads. It is considered very rude to let go before the music has ended.", "'Accounts of the House of Valcorin'. Candles, nine thousand. Wine, nine thousand. Then the same page, copied out again, and again, and again.", "'Of the Lagoon and What Lives in It'. Most of the pages about people have been cut out.", "A diary. 'Still the same evening. My shoes have worn through. My feet have worn through. It is a lovely ball.'"];
function readPiece(name) {
  return (event) => {
    if (!isPiece(event, name)) return false;
    const { player } = event, { pages, clue } = READING[name], text = typeof pages === "function" ? pages(player) : pages;
    S.say(player, text.map((page) => ["box", page]), clue && !Story.knows(player, clue) ? () => Story.learn(player, clue) : null); return true;
  };
}
function books(event) { if (!isPiece(event, "books")) return false; const l = event.object?.getLocation?.() ?? event.player.getLocation(); S.say(event.player, [["box", BOOKS[(l.getX() * 3 + l.getY()) % BOOKS.length]]]); return true; }
function plays(event) {
  if (!isPiece(event, "harpsichord")) return false; const { player } = event;
  if (Freeze.isStill()) { player.sendMessage("You press a key. In every house in the city, a head turns."); return true; }
  player.performAnimation(new (S.core().Animation)(2748)); E.graphic([player], "note", player.getLocation(), { height: 160 }); player.sendMessage("You play a few bars. Without meaning to, you have picked up the waltz where it was."); return true;
}

// ---------------------------------------------------------------- the two doors out of the evening
function gate(event) {
  if (!isPiece(event, "plaguegate")) return false; const { player } = event, story = Story.of(player);
  if (!story.key) { S.say(player, [["box", "Two hands thick, and locked. The bolts are on this side. Through the grille comes a smell of smoke and lilies, and a cough."], ["box", "There is a chapel just south of here. Somebody has to have a key."]], () => Story.learn(player, "gate")); return true; }
  go(player, S.under(...DOOR.low), "The sister's key turns as if it had been oiled every day. The steps go down a long way."); return true;
}
const listens = (event) => { if (isPiece(event, "plaguegate")) { S.say(event.player, [["box", "Somebody on the other side is listening too."]]); return true; } if (isPiece(event, "palace_door")) { S.say(event.player, [["box", "One, two, three. One, two, three. A great many feet, and one pair that doesn't make any sound."]]); return true; } return false; };
function palace(event) {
  if (!isPiece(event, "palace_door")) return false; const { player } = event, story = Story.of(player);
  if (Freeze.isSilent()) { player.sendMessage("The doors are locked. For the first time in a hundred years nobody is at home."); return true; }
  if (!story.accused && !Story.ended(story)) { S.say(player, [["box", "Two guards cross their halberds. The same gold face, twice."], ["box", "'Couples only,' one of them says. 'Find your partner first.'"]]); return true; }
  go(player, S.inside(...DOOR.ball), "Nine thousand candles. A golden man on the other side of the floor bows to you, and only to you."); return true;
}
const leaves = (event) => { if (!isPiece(event, "balldoor")) return false; go(event.player, S.at(...DOOR.palace), "The evening is exactly where you left it."); return true; };
const trade = (event) => {
  const key = Object.keys(SHOPS).find((name) => isPiece(event, `stall_${name}`)); if (!key) return false;
  if (Freeze.isStill() || Freeze.isSilent()) { event.player.sendMessage(Freeze.isStill() ? "Whoever keeps the stall stands with a hand held out, and looks at you." : "There is nobody behind the stall. The money is still in the dish."); return true; }
  open(event.player, key); return true;
};
/** More than one kind of piece may share a word; each handler says whether it was its own. */
function register(api) {
  const on = (label, option, handler) => api.onObjectInteraction(label, { [option]: handler });
  const words = { signpost: ["Signpost", "Read"], fountain: ["Fountain of the Host", "Read"], notice: ["Plague notice", "Read"], lectern: ["Lectern", "Read"], desk: ["Guest book", "Read"], portrait: ["Portrait of the last guest", "Study"], ledger: ["Plague ledger", "Read"], bandstand: ["Musicians' stand", "Listen"], glassbench: ["Glassblower's bench", "Search"], workbench: ["Mask maker's bench", "Search"], mirror: ["Mirror", "Look-in"], sickbed: ["Sickbed", "Look-at"] };
  for (const [name, [label, option]] of Object.entries(words)) on(label, option, readPiece(name));
  on("Bookcase", "Search", books); on("Harpsichord", "Play", plays);
  api.onObjectInteraction("Plague gate", { Open: gate, Listen: listens, Read: (event) => { if (!isPiece(event, "plaguegate")) return false; S.say(event.player, READING.notice.pages.map((page) => ["box", page]), () => Story.learn(event.player, "gate")); return true; } });
  api.onObjectInteraction("Palace doors", { Enter: palace, Listen: listens, Leave: leaves });
  for (const label of ["Mask stall", "Cloth stall", "Sugar stall", "Apothecary's stall", "Fish stall"]) on(label, "Trade", trade);
}
module.exports = { SHOPS, STOPS, DOOR, READING, open, openShops, travel, go, close, isPiece, register };
