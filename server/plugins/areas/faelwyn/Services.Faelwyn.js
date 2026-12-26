"use strict";

/** Shops, healing, what can be picked, and everything there is to read or look at. Bank booths, ranges, furnaces, anvils and rocks work by their names. */
const S = require("./Shared.Faelwyn");
const E = require("./Effects.Faelwyn");
const Story = require("./Story.Faelwyn");

const SHOPS = {
  tessaly: { id: 64910, name: "Tessaly's Quiver", stock: [[884, 1000], [886, 800], [888, 600], [890, 300], [843, 10], [849, 10], [853, 8], [857, 5], [1777, 100], [314, 2000], [52, 2000], [1333, 3], [1343, 3], [1099, 5], [1065, 5]] },
  quillon: { id: 64911, name: "Ash and Moonwater", stock: [[2434, 30], [3024, 20], [2444, 15], [3040, 15], [2446, 15], [227, 100], [221, 100], [556, 2000], [555, 2000], [554, 2000], [557, 2000], [558, 1500], [562, 500], [560, 300], [1381, 5], [1387, 5]] },
  pell: { id: 64912, name: "Pell's Pack", stock: [[385, 60], [379, 80], [2434, 10], [1265, 10], [1351, 10], [303, 5], [309, 5], [313, 500], [314, 500], [590, 10], [946, 10], [954, 20], [2347, 10], [8007, 20], [1833, 5]] },
  linden: { id: 64913, name: "The Linden's Table", stock: [[2309, 60], [1891, 20], [1985, 30], [385, 30], [2327, 20], [1955, 40], [5972, 10], [954, 20], [884, 500], [1935, 20], [1931, 20], [1925, 20], [1733, 10], [1734, 200]] },
};
const open = (player, key) => S.core().ShopManager.open(player, SHOPS[key].id), close = (player) => player.getPacketSender().sendInterfaceRemoval(), box = (player, ...texts) => S.say(player, texts.map((text) => ["box", text]));
function openShops() { const { ShopDefinition, ShopManager } = S.core(); for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "faelwyn")); }
const refill = (player, skill) => { const skills = player.getSkillManager(); if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true); };
function heal(player) { close(player); refill(player, S.core().Skill.HITPOINTS); E.graphic([player], "mend", player.getLocation()); player.sendMessage("Nine stitches, and a leaf. You don't feel a thing. 'Next,' says the mender."); }
const tileOf = (event) => { const l = event.object?.getLocation?.() ?? event.location; return (l && S.local(l)) ?? [0, 0]; };
const AGAIN = 200, drunk = new WeakMap(), picked = new WeakMap(); let clock = 0;

// ---------------------------------------------------------------- what can be read
/** piece: [label, option, pages, clue, when the clue comes]. */
const both = (s) => Story.VERSIONS.every((c) => s.clues.includes(c));
const READING = {
  oathstone: ["Two-name stone", "Read", (s) => ["Two names, cut side by side by the same hand: ITHRENN. MAEVARA. And under them: 'Whoever falls first, the other carries home.'", ...(both(s) ? ["You go round to the back. There's moss on it. Under the moss are smaller letters, by somebody who was laughing: 'And SAEL, who will have to carry you both, if you're as slow as this.'"] : ["There is something on the back as well, under the moss. Three names, perhaps. It would mean more to you if you knew who they were."])], "stone", both],
  letterbox: ["Hollow root", "Reach-in", (s) => (both(s) ? ["You put your arm in up to the shoulder. There's a dead leaf. There's another. There is something flat, rolled up in waxed cloth, and it has been in here for so long that the root has grown round it.", "'M. I have put Sael in the pass, in my own cloak, as deep as I could with a sword. The ground is like iron. Come quickly. I can't do the words without you. I.'", "It has never been opened."] : ["You put your arm in up to the shoulder. Leaves. Somebody must have used these for messages, a very long time ago. You wouldn't know which one to look for."]), "letter", both],
  emptygrave: ["Empty grave", "Look-into", (s) => ["It isn't deep. It was dug with a sword; you can see where the point broke stones. And it was opened from above, by somebody without gloves.", ...(both(s) ? ["There's a cloak in it, silver and green. It has been folded. Whoever took Sael out of here folded the cloak first, and laid the clasp on top, and put a stone on that, so it wouldn't blow away.", "You sit there for a while. Nobody folds a cloak out of spite."] : ["There is a cloak in it. You don't know whose."])], "grave", both],
  seren: ["Seren, weeping", "Look-at", (s) => ["She stands in the water with her hands before her face. The water comes from between her fingers. It is quite warm.", ...(both(s) ? ["You wade in. She has no pedestal. Her feet go straight down into the ground, like roots, on either side of a small white stone. On it are a moon, and four letters: SAEL.", "This isn't a statue that somebody put up. It's a grave, and somebody dug it with great care. She grew here."] : [])], "pool", both],
  signpost: ["Waystone", "Read", () => ["West: ARGENLAS, of the Silverbough. East: NOCTHALAS, of the Duskbloom. North, on the hill: 'OURS'. (It has been scratched out and written again, in two different hands, a great many times.) South: 'the way out, if you are wise'."]],
  carvedtree: ["Carved stump", "Read", (s, [x, y]) => [["'O. was here. O. is still here. O. has been here for sixty years, please send somebody.'", "Lines, in bundles of five. Hundreds. Then a space, and one more word: 'Sorry.'", "Two rows of names, green and violet, one opposite the other. They've been paired up. Somebody has written 'good match' beside some of them.", "'DO NOT FIGHT HERE. THE THRUSH IS SITTING.' Under it, in the other side's letters: 'Agreed.'", "A heart, with three names in it. Two have been cut out. The third has been left, and there are fresh flowers in the crack: 'Sael'."][(x * 3 + y) % 5]]],
  ruinarch: ["Old arch", "Study", () => ["It was built when they were one people. On one side the stone leaves are silver, on the other they are violet, and at the top you can't tell which is which."]],
  cairn: ["Sword cairn", "Look-at", () => ["Two hundred swords, of both kinds, points down. Each one has been cleaned before it was put here. You can't tell which side built it."]],
  oldblood: ["Old leaves", "Look-under", () => ["Under the leaves the ground is dark, and it has been dark for a long time. The flowers do very well here."]],
  greathorn: ["The Horn of the Quiet", "Look-at", () => ["A horn as long as a boat. There isn't a mark on it. Everything else in this forest has been hit by something."]],
  silver_gate: ["The Leaf Gate", "Look-at", () => ["Two living trees, taught to lean on each other. It has never been closed. There are two spears in it instead, and they've been pointing at you for some time."]],
  dusk_gate: ["The Moon Gate", "Look-at", () => ["White wood, violet leaves, and a moon that isn't fastened to anything. 'COME IN' is written on it, and under that, in very small letters, 'if you must'."]],
  trebuchet: ["Moonthrower", "Look-at", () => ["It throws moonlight, in jars. There's a list hanging on it: 'NOT the lilies. NOT the thrush. NOT Aunt Isilde's house (she has moved, but still).'"]],
  loom: ["Loom", "Look-at", () => ["A cloak, half done. It is violet on the outside. The lining is green, and has been put in with very small, very secret stitches."]],
  sickbed: ["Bed", "Look-at", () => ["Two beds have been pushed together. The hollows in them face each other."]],
};
const LIBRARY = [148, 88, 159, 102], NOTE = ["You take down 'On the Pruning of Roses', since nobody would ever look there. Between it and 'On the Pruning of Roses, a Reply' there is one single page.", "'They had left Sael in a ditch. I took Sael out, and folded that rag they had thrown there, and I carried Sael down to the pool in my arms. It took all night. I did it properly, by the moon, on my own. I never told Ithrenn where. Ithrenn doesn't deserve to know.'", "It has been cut with a knife. The edge is as straight as a held breath."];
const BOOKS = ["'A Short History of the War', volume sixty. It begins: 'As we have seen.'", "'Why We Are Right'. Somebody has shelved it next to 'Why We Are Right', by the other side. They have the same binding.", "'Lilies, and How to Fight Around Them'. It has been borrowed by both armies this week.", "'A Thousand Songs of Sorrow'. The last one is about soup.", "'Names of the Fallen'. It is the biggest book you have ever seen. Every name has been written with care, in green or in violet, and at the bottom of every page: 'Carried home.'"];
const DESK = { silver: ["Halewin's desk. A knife, and a list: 'Days without loss, this year: 2.' The two has been underlined, very proudly."], dusk: ["Ennoveth's desk. 'Page ninety-one: STILL missing. Have looked behind: everything. Have not looked between the rose books, since nobody reads them.'"], other: ["A letter home. 'Dear Mother, I am well, I am eating. I saw you on the other side on Tuesday; you looked tired. Please hit less hard. Your loving son.'"] };
function read(name) { return (event) => {
  if (!S.ours(event, name)) return false; const { player } = event, [, , pages, clue, when] = READING[name], s = Story.of(player); S.say(player, pages(s, tileOf(event)).map((page) => ["box", page]), clue && when(s) ? () => Story.learn(player, clue) : null); return true;
}; }
function search(event) {
  if (!S.ours(event, "books")) return false; const { player } = event, t = tileOf(event), s = Story.of(player); if (S.inBox(t, LIBRARY) && both(s) && !Story.knows(player, "note")) { S.say(player, NOTE.map((page) => ["box", page]), () => Story.learn(player, "note")); return true; }
  box(player, BOOKS[(t[0] * 3 + t[1]) % BOOKS.length]); return true;
}
const desk = (event) => { if (!S.ours(event, "desk")) return false; const t = tileOf(event), side = Object.keys(S.PLACE.homes).find((k) => S.inBox(t, S.PLACE.homes[k])); box(event.player, ...DESK[side ?? "other"]); return true; };

// ---------------------------------------------------------------- what grows, and what can be drunk
const FLOWERS = { flower_silver: [1526, "silver", "Leafsilver. It rings a little when you let go of the stalk. (Snake weed's gentler cousin)"], flower_dusk: [5096, "dusk", "Duskbloom. It closes in your hand, as if it were going to sleep."], flower_pale: [2460, null, "Quietcup. It grows wherever somebody has lain."] }, LABEL = { flower_silver: "Leafsilver", flower_dusk: "Duskbloom", flower_pale: "Quietcup" };
let gathered = () => {}; const onPick = (listener) => { gathered = listener; };
const pick = (event) => {
  const name = Object.keys(FLOWERS).find((n) => S.ours(event, n)); if (!name) return false; const { player } = event, { Item, Animation } = S.core(), [item, side, said] = FLOWERS[name]; if ((picked.get(player) ?? 0) > clock) return true; picked.set(player, clock + 3); if (player.getInventory().getFreeSlots() < 1) { player.sendMessage("You have no room for it."); return true; }
  player.performAnimation(new Animation(827)); E.later(1, () => { if (!player.isRegistered?.()) return; player.getInventory().add(new Item(item, 1)); player.sendMessage(said); if (side) gathered(player, side); }); return true;
};
function drink(event) {
  if (!S.ours(event, "moonwell")) return false; const { player } = event; if ((drunk.get(player) ?? -AGAIN) + AGAIN > clock) { player.sendMessage("The moon in the water has gone behind something. (It will be back in a minute or two)"); return true; } drunk.set(player, clock); player.performAnimation(new (S.core().Animation)(827)); refill(player, S.core().Skill.PRAYER); player.setRunEnergy?.(100); player.getPacketSender().sendRunEnergy?.();
  E.graphic([player], "mend", player.getLocation()); player.sendMessage("It tastes of cold, and of being up late. (Prayer and run energy restored)"); return true;
}
function tick() { clock++; }
function register(api) {
  for (const [name, [label, option]] of Object.entries(READING)) api.onObjectInteraction(label, { [option]: read(name) });
  api.onObjectRoute((event) => { if (event.objectId === S.LOC.seren) event.approachRange = 4; });   // Seren stands in the water: she is looked at from the edge
  api.onObjectInteraction("Bookcase", { Search: search }); api.onObjectInteraction("Desk", { Read: desk }); for (const label of Object.values(LABEL)) api.onObjectInteraction(label, { Pick: pick }); api.onObjectInteraction("Moonwell", { "Drink-from": drink });
}
module.exports = { SHOPS, READING, FLOWERS, open, openShops, close, box, heal, refill, onPick, tick, register };
