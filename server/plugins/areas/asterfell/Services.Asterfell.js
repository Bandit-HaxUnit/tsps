"use strict";

/** Shops, the shrine and its blessing, what can be picked, and everything there is to read or look at. Bank booths, range, furnace, anvil, altar, trees and rocks work by their names. */
const S = require("./Shared.Asterfell");
const E = require("./Effects.Asterfell");
const Star = require("./Star.Asterfell");
const Story = require("./Story.Asterfell");

const SHOPS = {
  inn: { id: 64890, name: "The Weighed Lamb", stock: [[2003, 30], [2327, 30], [1985, 30], [2309, 40], [1917, 30], [1993, 20], [379, 60], [385, 40]] },
  smithy: { id: 64891, name: "Harl, Smith (Pans)", stock: [[2347, 10], [1267, 5], [1269, 5], [1273, 3], [1349, 5], [1353, 5], [1355, 3], [2351, 50], [2353, 40], [453, 100], [1159, 3], [1121, 2]] },
  food: { id: 64892, name: "Bread for the Fasting", stock: [[2309, 60], [1891, 20], [2325, 20], [1933, 30], [1944, 20], [1927, 10], [1965, 40], [1942, 40], [1985, 20]] },
  wool: { id: 64893, name: "Veils and Mending", stock: [[1733, 10], [1734, 200], [1735, 5], [1757, 5], [1007, 10], [1019, 10], [1023, 10], [950, 20], [1061, 10], [1059, 10]] },
  herbs: { id: 64894, name: "For Burns, Mostly", stock: [[2434, 25], [3024, 15], [2446, 15], [2428, 20], [113, 20], [2432, 20], [227, 100], [233, 5], [221, 100], [231, 60], [225, 40]] },
  tools: { id: 64895, name: "Good Plain Iron", stock: [[590, 10], [946, 10], [2347, 10], [954, 20], [1351, 10], [1265, 10], [303, 5], [305, 5], [309, 5], [311, 5], [301, 5], [313, 500], [314, 500]] },
  star: { id: 64896, name: "Blessed by Being Near It", stock: [[1718, 10], [36, 50], [544, 10], [542, 10], [1837, 5], [590, 10], [2309, 20], [6, 0]].filter(([, n]) => n) },
};
function open(player, key) { S.core().ShopManager.open(player, SHOPS[key].id); }
function openShops() {
  const { ShopDefinition, ShopManager } = S.core();
  for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "asterfell"));
}
const close = (player) => player.getPacketSender().sendInterfaceRemoval();
const box = (player, ...texts) => S.say(player, texts.map((text) => ["box", text]));
const where = (event) => { const l = event.object?.getLocation?.() ?? event.location ?? event.player.getLocation(); return [l.getX(), l.getY()]; };

// ---------------------------------------------------------------- what can be read
/** piece: { label, option, pages, clue }. pages may be a question about the player. */
const READING = {
  signpost: { label: "Signpost", option: "Read", pages: ["North: the shrine, the crater, the elder's hall. West: the smithy, the healer, the fields, the quarry. East: the pilgrims' camp, the tarn, and the way up to the observatory.", "Somebody has cut a small eight-pointed star after every name."] },
  notice: { label: "Notice board", option: "Read", clue: "season", pages: ["WHEN IT CRIES. Low and deep: pray less, for prayer is paid in blood. Sharp: do no harm, for harm comes back. White: stand under a veil, unless you are ready. GIVE THANKS.", "WHO HAS BEEN LET INTO THE LIGHT THIS YEAR: Marn. Ada. Tobias Teller. Jon Teller. Beside each name somebody has drawn a pair of boots."] },
  gate: { label: "Mountain gate", option: "Read", pages: ["Over the gate: 'ASTERFELL. COME AND BE WEIGHED.' Under that there is an older board, which has been turned round. If you put your head on one side you can make it out: 'Asterfell. Good cheese.'"] },
  lectern: { label: "Lectern", option: "Read", clue: "season", pages: ["The Book of the Season, in the elder's hand. 'It cries, therefore it hears. It hurts, therefore it cares. We suffer, therefore it is nearly over.'", "The ink of the word 'nearly' has been gone over so many times that it has worn through the page."] },
  prayerpole: { label: "Prayer pole", option: "Read", pages: ["Strips of violet cloth, with a prayer sewn on each. 'Thank you for my hands.' 'Thank you for the burn.' 'Thank you for Ada. We are trying to be glad.'"] },
  chartable: { label: "Star chart", option: "Study", clue: "newborn", pages: ["Hesper's chart. Nine columns of figures, the same sum done nine times, and under it, very small: '11 yrs. ELEVEN.' It has been underlined until the pen broke.", "In the corner is a thing that goes round and round in a circle, over an empty bit of sky: 'still there. still singing. looking??'"] },
  cradle: { label: "Cradle", option: "Look-at", pages: ["A cradle. It isn't empty: there is wool in it, and it is still rocking a little."] },
  loom: { label: "Loom", option: "Look-at", pages: ["Violet, and more violet, and one pale gold thread that goes through every veil she has ever made. It doesn't seem to be part of the pattern."] },
  sickbed: { label: "Sickbed", option: "Look-at", clue: "cries", pages: ["Somebody is asleep here with their eyes bandaged. Round the edges of the bandage there is a light.", "On the table is Ysolde's book. 'Cried 02:14. Hurt 02:15. Cried 06:40. Hurt 06:41.' It goes on like that for four years. On the last page: 'It is not DOING this. This is what it is LIKE.'"] },
  starshards: { label: "Star shards", option: "Look-at", pages: ["Splinters of something like glass. They have grown out of the ground here, pointing away from the crater, as if something had pushed."] },
  bigshard: { label: "Star shard", option: "Look-at", pages: ["As tall as you are. It is warm. A long way inside there is a small light that comes and goes, about as fast as breathing."] },
  well: { label: "Well", option: "Look-into", pages: ["There are stars down there. You look up: there are stars up here as well, in the middle of the day. You are used to it already, and that is what frightens you."] },
  telescope: { label: "Great telescope", option: "Look-through", pages: [] },
  scratches: { label: "Scratched wall", option: "Read", clue: "cries", pages: ["Marks on the rock, hundreds, in fives. Somebody has been counting the times it cried. The first ones are neat. Later they are only scratches.", "Lower down, in the same hand: 'It stops if I sit with it. Why did I think it wouldn't stop if I sat with it.'"] },
  drawing: { label: "Chalk drawing", option: "Look-at", clue: "drawing", pages: ["A child has been in here with a piece of chalk. A star with a face, and big wet eyes. Round it stand small people holding ropes. They are all smiling. It isn't."] },
  chains: { label: "Star chains", option: "Look-at", clue: "chains", pages: ["Iron, thick as your leg, coming through the rock from the direction of the elder's door and going out again towards the crater. It is bright with oil. When something above you cries, it goes tight.", "On one link is a smith's mark, an H, and under the H, very small, he has scratched: 'sorry'."] },
  desk: { label: "Desk", option: "Read", pages: [] },
};
const DIARY = ["Elder Oriel's diary. 'First winter. It is a child. I have known since I first heard it, I knew it like my own name. I'll tell them when it is well enough to be moved.'", "'Second winter. Tam asked me whether it was a god. He had been crying. He looked so much better when I said yes.'", "'Sixth winter. It pulls. If it goes, what have they been bleeding for? Harl has made something to hold it. Only till the spring.'", "'Eleventh winter. I sit with it at night. It holds on to my finger. It is the only one that doesn't thank me.'"];
const LETTER = ["The elder's desk. Letters, tied up in bundles, all of them kind. 'We'd love to have you.' 'Bring a warm coat.' 'Not yet, my dear. Not yet.'", "Under them is a list of nine names with ages. The oldest was seven. The youngest just says '4 d.'"], NOTES = ["Hesper's desk. Three cups of cold tea and a letter that has been begun many times. 'To whoever is singing: I think we have something of yours.'"];
const BOOKS = ["'Asterfell: Its Cheeses'. It hasn't been taken down in eleven years.", "'On the Weighing of Souls', by a pilgrim. The first half is very certain. The second half is blank.", "'Lambing in Hard Weather'. Somebody has marked the page about the ones that are left behind.", "'Songs for the Very Small'. One page has been torn out, carefully, along the fold."];
function glass(player) {
  if (Star.isSilent()) return ["There is a new star, low in the north, beside two very big ones. It won't keep still."];
  return ["You look at the empty place that Hesper has pointed it at. Nothing. Then a flicker, gold, long and short. It stops, and it begins again from the beginning.", ...(Story.knows(player, "newborn") ? ["It takes you a moment to see what it is like. It's like somebody walking up and down outside in the dark with a lantern, calling."] : [])];
}
const pagesOf = (name, event) => {
  if (name === "telescope") return [glass(event.player), null];
  if (name === "desk") { if (S.roomAt(event.player.getLocation())) return [DIARY, "knows"]; return [S.shaded(event.player.getLocation()) && S.local(event.player.getLocation())[0] < 120 ? LETTER : NOTES, null]; }
  return [READING[name].pages, READING[name].clue];
};
const readPiece = (name) => (event) => { if (!S.ours(event, name)) return false; const [pages, clue] = pagesOf(name, event), { player } = event; S.say(player, pages.map((page) => ["box", page]), clue && !Story.knows(player, clue) ? () => Story.learn(player, clue) : null); return true; };
function books(event) { if (!S.ours(event, "books")) return false; const [x, y] = where(event); box(event.player, BOOKS[(x * 3 + y) % BOOKS.length]); return true; }
const STONES = ["'HERE IT WAS FIRST SEEN.' The stone is clean. Fresh flowers.", "'HERE IT FIRST SPOKE.' Under it, scratched with a nail: 'cried'.", "'HERE MARN WAS LET IN.' A pair of boots stands beside it, filled with snow.", "The stone is much older than the star. A ring, and in it a mother and a child. The child's face has been cut into a star, not long ago.", "'GIVE THANKS.' The hollow in front of it was made by knees.", "Nine small names, close together. This one has no star on it. Somebody comes here often."];
function stone(event) { if (!S.ours(event, "pillarstone")) return false; const [x, y] = where(event); box(event.player, STONES[(x + y * 2) % STONES.length]); return true; }

// ---------------------------------------------------------------- the shrine, the bells and what grows
const AGAIN = 1000, blessed = new WeakMap(), picked = new WeakMap(); let clock = 0;
/** At the star's own shrine. Kept, and calm, it gives something back once in a while. */
function shrine(event) {
  if (!S.ours(event, "shrine")) return false; const { player } = event, { Skill, Animation } = S.core(), skills = player.getSkillManager(), story = Story.of(player); player.performAnimation(new Animation(645));
  if (Star.isSilent()) { box(player, "You kneel down in front of an empty place. It is the quietest prayer you have ever said."); return true; }
  const fill = (skill) => { if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true); }; fill(Skill.PRAYER);
  if (story.last !== "keep") { player.sendMessage("You kneel, and your prayer comes back to you. So does the feeling that something down there has looked up."); return true; }
  if ((blessed.get(player) ?? -AGAIN) + AGAIN > clock) { player.sendMessage("It hums, half asleep. It has given you what it had. Come back in a while."); return true; }
  blessed.set(player, clock); fill(Skill.HITPOINTS); player.setRunEnergy?.(100); player.getPacketSender().sendRunEnergy?.(); E.graphic([player], "mend", player.getLocation()); Star.cheer(player); player.sendMessage("<col=6a4a9a>Down in the crater it sees that it's you. It goes bright all over. (Health, prayer and run restored; for ten minutes the star's rules cost you nothing)</col>"); return true;
}
function chime(event) { if (!S.ours(event, "chime")) return false; const { player } = event; E.graphic(E.around(player.getLocation(), 14), "note", S.at(...where(event).map((v, k) => v - [S.BASE.x, S.BASE.y][k])), { height: 120 }); E.sound([player], 1959); player.sendMessage(Star.isSilent() ? "The bells ring, very small and clear, and something a long way up twinkles." : "Cradle bells, as big as pots. They ring, and down in the crater something stops for a breath, to listen."); return true; }
function pick(name, item, said, after = null) { return (event) => {
  if (!S.ours(event, name)) return false; const { player } = event, { Item, Animation } = S.core(); if ((picked.get(player) ?? 0) > clock) return true; picked.set(player, clock + 3); if (player.getInventory().getFreeSlots() < 1) { player.sendMessage("You have no room for it."); return true; }
  player.performAnimation(new Animation(827)); E.later(1, () => { if (!player.isRegistered?.()) return; player.getInventory().add(new Item(item, 1)); player.sendMessage(said); after?.(event); }); return true;
}; }
/** Cut barley stands up again after a while. */
function cut(event) {
  const { GameObject, ObjectManager } = S.core(), was = event.object, l = was?.getLocation?.(); if (!l || !S.LOC.barley_cut) return;
  const stubble = new GameObject(S.LOC.barley_cut, l, was.getType(), was.getFace(), null); ObjectManager.replaceInPlace(was, stubble); E.later(50, () => ObjectManager.replaceInPlace(stubble, new GameObject(S.LOC.barley, l, was.getType(), was.getFace(), null)));
}
const STALLS = { stall_food: "food", stall_wool: "wool", stall_herbs: "herbs", stall_tools: "tools", stall_star: "star" };
const trade = (event) => { const key = Object.keys(STALLS).find((name) => S.ours(event, name)); if (!key) return false; open(event.player, STALLS[key]); return true; };
function tick() { clock++; }
function register(api) {
  for (const [name, { label, option }] of Object.entries(READING)) api.onObjectInteraction(label, { [option]: readPiece(name) });
  const on = (label, option, run) => api.onObjectInteraction(label, { [option]: run });
  on("Bookcase", "Search", books); on("Standing stone", "Read", stone); on("Star shrine", "Pray-at", shrine); on("Cradle bells", "Ring", chime);
  on("Pale barley", "Pick", pick("barley", 6006, "You pull up a handful of barley. The grains shine a little in your palm.", cut)); on("Mountain cabbage", "Pick", pick("cabbage", 1965, "You pick a cabbage. It is only a cabbage. You find that you are grateful."));
  for (const label of ["Baker's stall", "Weaver's stall", "Herbalist's stall", "Smith's stall", "Pilgrims' stall"]) on(label, "Trade", trade);
}
module.exports = { SHOPS, READING, STONES, open, openShops, close, box, tick, register };
