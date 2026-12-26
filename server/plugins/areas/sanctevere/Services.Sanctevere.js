"use strict";

/** Shops, the altar, the listening boxes, what can be picked, and everything above ground there is to read or look at. Bank booths, range, furnace, anvil, altar, trees and rocks work by their names. */
const S = require("./Shared.Sanctevere");
const E = require("./Effects.Sanctevere");
const Story = require("./Story.Sanctevere");
const Suspicion = require("./Suspicion.Sanctevere");

const SHOPS = {
  inn: { id: 64900, name: "The Open Hand", stock: [[2003, 30], [2327, 30], [1985, 30], [2309, 60], [1917, 30], [1993, 30], [379, 60], [385, 40]] },
  smithy: { id: 64901, name: "Garrick, Rings and Locks", stock: [[2347, 10], [1267, 5], [1269, 5], [1273, 3], [1353, 5], [1355, 3], [2351, 50], [2353, 40], [453, 100], [1165, 3], [1125, 2], [1195, 3]] },
  bread: { id: 64902, name: "Bread for Everybody", stock: [[2309, 100], [1891, 20], [2325, 20], [1933, 30], [1944, 20], [1927, 10], [1985, 20]] },
  cloth: { id: 64903, name: "Wool, White and Blue", stock: [[1733, 10], [1734, 200], [1735, 5], [1757, 5], [1019, 10], [1021, 10], [950, 20], [1061, 10], [1059, 10], [544, 10], [542, 10]] },
  herbs: { id: 64904, name: "The Infirmarer's Table", stock: [[2434, 30], [3024, 20], [2446, 15], [2428, 20], [113, 20], [2432, 20], [227, 100], [233, 5], [221, 100], [231, 60], [225, 40]] },
  relics: { id: 64905, name: "Rings and Knuckles", stock: [[1718, 10], [36, 100], [526, 100], [1635, 10], [1637, 5], [590, 10], [552, 5]] },
  tools: { id: 64906, name: "Good Plain Things", stock: [[590, 10], [946, 10], [2347, 10], [954, 20], [1351, 10], [1265, 10], [303, 5], [305, 5], [309, 5], [311, 5], [301, 5], [313, 500], [314, 500]] },
  fruit: { id: 64907, name: "The Hierarch's Orchard", stock: [[2102, 60], [2108, 40], [1987, 40], [1955, 40], [1965, 30], [1982, 40], [5972, 10]] },
};
const open = (player, key) => S.core().ShopManager.open(player, SHOPS[key].id);
function openShops() { const { ShopDefinition, ShopManager } = S.core(); for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "sanctevere")); }
const close = (player) => player.getPacketSender().sendInterfaceRemoval(), box = (player, ...texts) => S.say(player, texts.map((text) => ["box", text]));
/** Where an object is, on the map; null in the rooms underneath. */
const place = (event) => { const l = event.object?.getLocation?.() ?? event.location; return l ? S.local(l) : null; }, tileOf = (event) => place(event) ?? [0, 0];
const refill = (player, skill) => { const skills = player.getSkillManager(); if (skills.getCurrentLevel(skill) < skills.getMaxLevel(skill)) skills.setCurrentLevel(skill, skills.getMaxLevel(skill), true); };
function heal(player) { refill(player, S.core().Skill.HITPOINTS); E.graphic([player], "mend", player.getLocation()); player.sendMessage("Clean water, clean linen, and hands that know what they are doing."); }
const AGAIN = 1000, blessed = new WeakMap(), picked = new WeakMap(); let clock = 0;
function bless(player) {
  if ((blessed.get(player) ?? -AGAIN) + AGAIN > clock) { player.sendMessage("You have been blessed already. It hasn't worn off."); return; } const { Skill } = S.core();
  blessed.set(player, clock); refill(player, Skill.HITPOINTS); refill(player, Skill.PRAYER); player.setRunEnergy?.(100); player.getPacketSender().sendRunEnergy?.(); E.graphic([player], "mend", player.getLocation()); player.sendMessage("It is warm, and for a moment you really do believe it. (Health, prayer and run restored)");
}

// ---------------------------------------------------------------- what can be read
/** piece: { label, option, pages, clue, wrong }. pages may be a question about the player; `wrong` is what it is worth to whoever sees you read it. */
const READING = {
  citygate: { label: "The Open Gate", option: "Read", pages: ["Over the arch, in gold: 'THIS GATE HAS NO DOOR.' It hasn't. There are hinges, though, and they are on the outside."] },
  signpost: { label: "Signpost", option: "Read", pages: ["North, up the steps: the Hall of the Hierarchs, the Archive, the Cathedral of the Unbroken Ring. West: the candlemaker, the barracks, homes. East: the Almonry's bank, the smith, the House of Rest, the Hierarch's garden (closed)."] },
  notice: { label: "Notice board", option: "Read", pages: ["SOUP: always. SHOES: ask the Almoner. BELLS: at dawn, noon and dusk; please be glad. CLOSED TO VISITORS: the barracks, the garden, the Hierarch's house, the sacristy, the choir.", (p) => (Story.gone(p, "tobias") ? "One notice has been taken down. It left a clean square, and in the wax round the edge somebody has drawn a candle with a fingernail." : "'CANDLES. Any size. Ask for Tobias, west of the market. NO I DO NOT DO CRYPTS ON FRIDAYS ANY MORE.'")] },
  statue_bless: { label: "Statue of a Hierarch", option: "Study", pages: ["White marble, a gold ring behind the head, one hand lifted. The little finger is crooked. You look at the next statue. So is that one's."] },
  statue_pray: { label: "Statue of a Hierarch", option: "Study", pages: ["High brow, long nose, and a very small smile, as if somebody had just said something that they had heard before."] },
  fountain: { label: "Fountain of the Open Hand", option: "Look-into", pages: ["Coins at the bottom, hundreds of years of them. The Hierarch's head is on every one. They might all have been struck on the same day."] },
  waystone: { label: "Waystone", option: "Read", pages: ["'PILGRIM, YOU ARE EXPECTED.'"] },
  candlevat: { label: "Tallow vat", option: "Look-into", pages: [(p) => (Story.gone(p, "tobias") ? "It has been scrubbed. In the bottom there is one drop of wax, with a thumbprint in it." : "Good white wax. A wick is hanging in it. If you listen you can hear Tobias telling it a story.")] },
  loom: { label: "Loom", option: "Look-at", pages: ["White wool for a habit. The measure pinned to the frame says 'EVERYBODY'."] },
  sickbed: { label: "Rest bed", option: "Look-at", clue: "rest", pages: ["The bed is made. On the pillow there is a ring in gold thread and, very small, a name. It has been unpicked, and another name has been sewn over it, and that has been unpicked too.", "On the hook by the door hang two sheets. 'CAME IN': eleven names this month. 'WENT HOME': it is a clean sheet of paper. It isn't new. It is yellow."] },
  toyknight: { label: "Wooden knight", option: "Look-at", clue: "denied", needs: (p) => Story.gone(p, "tobias"), pages: [(p) => (Story.gone(p, "tobias") ? "The house is empty. The bed has gone, or the blankets have; the pegs are bare. Nobody has lived here, they'll tell you, for years. But nobody has thought to look at the toys. The paint is still wet." : "A knight as long as your hand, with a very worried face. One of the arms isn't glued on yet."), (p) => (Story.gone(p, "tobias") ? "Under the foot is burnt a T, and 'for Wren, so she has one that stays'." : "Under the foot is burnt a T.")] },
  hierseat: { label: "Seat of the Hierarch", option: "Study", clue: "hand", wrong: 10, pages: ["Forty-three people have sat here. The arms are marble. On the left there is no mark at all. On the right there are four hollows and a thumb, as deep as a spoon.", "You put your hand to it. It is much too long for you. It would have to be the same hand, in the same place, for a very long time."] },
  organ: { label: "Organ", option: null, pages: [] },
  desk: { label: "Desk", option: "Read", pages: [] }, lectern: { label: "Lectern", option: "Read", pages: [] },
};
const GALLERY = ["Odile's desk. A list of frames, a list of nails, and a long letter from the painter: 'I have painted Hierarch Ansgar four times now, and each time I find that I have painted the other one.'"], PALACE = ["Ansgar's desk. Letters from people who can't write very well, and answers, each of them long. 'Dear Marta, I don't know why the baby died either.'", "Under them is a diary. 'I prayed below again. I was so happy. I asked it what became of the woman with the red shawl, and for the first time it didn't answer.'"];
const ROLL = ["The Roll of Hierarchs. 'ANSELIN. Reigned 51 years. Died in his sleep, on the ninth night of the ninth month. OSMUND. Reigned 44 years. Died in his sleep, on the ninth night of the ninth month.'", "You run your finger down the column. The ninth. The ninth. The ninth. In the margin a tailor has written, a very long time ago: 'Robe will do again. No alterations.' And under it in another hand: 'Nor this time.' And another. And another."], REPORT = ["Barracks papers. 'Item: one night in a cell, no more, and everything given back. Item: on the second night, the Almoner's people will come for them. Item: do not wait up.'"], BOOK = ["The Book of the Ring. 'It goes round you, and you are inside it. What is inside a ring? Everything that it loves. What is outside? Do not ask what is outside.'", "Somebody has turned down the corner of one page. 'Let the great bell be rung when the ring is broken, so that all may come and see.'"], CRIB = ["The lectern in the choir. Tonight's prayer is marked with a ribbon: 'For those who have gone to their rest, that they may be of use.'"];
const inBox = (t, [x0, y0, x1, y1]) => t[0] >= x0 && t[0] <= x1 && t[1] >= y0 && t[1] <= y1;
function papers(name, event) {
  const t = tileOf(event); if (name === "lectern") return inBox(t, [110, 71, 124, 78]) ? { pages: ROLL, clue: "roll", wrong: 8 } : inBox(t, [88, 128, 104, 139]) ? { pages: CRIB } : { pages: BOOK };
  if (inBox(t, [107, 97, 118, 109])) return { pages: PALACE, wrong: 8 }; if (inBox(t, [48, 84, 57, 98])) return { pages: REPORT, clue: "rest", wrong: 8 }; if (inBox(t, [65, 71, 81, 78])) return { pages: GALLERY }; if (inBox(t, [110, 71, 124, 78])) return { pages: ["The archivist's desk. A pen, a knife for scraping out names, and a saucer full of what it has scraped."] };
  return { pages: ["Almonry accounts. 'Received, from everybody: enough. Paid out, to everybody: enough.' It goes on like that for as long as you can bear to look."] };
}
/** Reading what one oughtn't to only matters if somebody sees it. */
const spotted = (player, amount, why) => { if (amount && Suspicion.witnesses(player).length) Suspicion.add(player, amount, why); };
const PAPERS = new Set(["desk", "lectern"]);           // what lies on these underground is Under.Sanctevere's
const readPiece = (name) => (event) => {
  if (!S.ours(event, name)) return false; if (!place(event) && PAPERS.has(name)) return deep(event, name); const { player } = event, it = { ...READING[name], ...(name === "desk" || name === "lectern" ? papers(name, event) : {}) }, pages = it.pages.map((page) => (typeof page === "function" ? page(player) : page));
  spotted(player, it.wrong, "Somebody saw what you were reading"); S.say(player, pages.map((page) => ["box", page]), it.clue && (!it.needs || it.needs(player)) && !Story.of(player).last ? () => Story.learn(player, it.clue) : null); return true;
};
const BOOKS = ["'Lives of the Hierarchs', volume nine. He was wise and gentle, and he died in his sleep.", "'Lives of the Hierarchs', volume thirty-one. She was wise and gentle, and she died in her sleep.", "'On Silence'. It is blank. It has been taken out a great many times.", "'Why the North Fell to War, and the South, and the East, and We Did Not'. The last chapter has been cut out, neatly, with a small knife.", "'A Child's Book of Bells'. Somebody has coloured in the great one."];
function books(event) { if (!S.ours(event, "books")) return false; if (!place(event)) return deep(event, "books"); const [x, y] = tileOf(event); box(event.player, BOOKS[(x * 3 + y) % BOOKS.length]); return true; }
/** The portraits: after three of them it is hard not to see it. */
const LOOKS = ["'ANSELIN THE FIRST.' The oldest of them, brown with smoke. A long face, a small smile, pale eyes. It feels as though they had been waiting for you to look up.", "'OSMUND, NINETEENTH OF THE LINE.' A beard, and a blue robe. A long face. Pale eyes.", "'IRMELIN, TWENTY-SEVENTH OF THE LINE.' She is wearing red. A long face, a small smile. Pale eyes.", "'ANSELIN THE SIXTH.' They must have used the same name again. They seem to have used the same nose.", "'THEODRIC, FORTY-SECOND OF THE LINE.' The paint is hardly dry. A long face. A small smile. You have seen it today already, and he has been dead for thirty years."];
const looked = new WeakMap();
function portrait(event) {
  const k = [0, 1, 2, 3, 4].find((n) => S.ours(event, `portrait${n}`)); if (k === undefined) return false; const { player } = event, seen = looked.get(player) ?? looked.set(player, new Set()).get(player); seen.add(k);
  const all = seen.size >= 3 && !Story.of(player).last && !Story.knows(player, "faces"); S.say(player, [["box", LOOKS[k]], ...(all ? [["box", "You go back to the first one. Then to this one. You hold up your thumb, and cover the beard. It isn't a likeness. It is the same person."]] : [])], all ? () => Story.learn(player, "faces") : null); return true;
}

// ---------------------------------------------------------------- the cathedral
const SINS = ["I was unkind to a dog.", "I have been proud.", "I took more soup than I needed."];
let below = () => false, deep = () => false;
/** The false back of the left-hand box, and what is written on the desks underneath: both are Under.Sanctevere's. */
const setBelow = (box, papers) => { below = box; deep = papers; };
function confess(event) {
  if (!S.ours(event, "listenbox")) return false; const { player } = event, last = Story.of(player).last;
  if (last === "expose") { box(player, "Both curtains are open. Somebody has put flowers on the seat, on the side where they used to listen."); return true; } if (last === "seat") { box(player, "You sit down on the right-hand side. It is very interesting. You stay a good deal longer than you had meant to."); return true; }
  const said = { hunted: "You reach for the curtain. There is a pair of steel boots standing behind it. Not now!", nothing: "You sit in the dark, and can't think of anything that they don't know. 'Go in the light,' says the voice, a little disappointed.", again: "'You have only just been,' says the voice. 'It will still be there tomorrow. So shall I.' (Come back in a few minutes)" };
  S.say(player, [["box", "It is dark in here, and smells of wax. Somebody on the other side of the curtain breathes in. 'Tell me,' they say. 'It stays with me.'"]], () => S.choose(player, ...SINS.map((sin) => [sin, () => { const did = Suspicion.unburden(player); if (did === "heard") E.graphic([player], "mend", player.getLocation()); S.say(player, [["player", sin], ["box", said[did] ?? "'Is that all?' There is the scratch of a pen, and then it stops. 'Is that ALL? Go in the light, friend.' You can hear them smiling. (They suspect you a good deal less)"]]); }]))); return true;
}
function backOfBox(event) { if (!S.ours(event, "listenbox")) return false; const { player } = event; if ((tileOf(event)[0] <= 82) && below(player)) return true; box(player, "The back of the box is oak, and a little loose. When you put your ear against it there is air moving on the other side. It must open from there."); return true; }
const candle = (event) => { if (!S.ours(event, "candlerack")) return false; const { player } = event; player.performAnimation(new (S.core().Animation)(827)); E.graphic([player], "flare", player.getLocation()); player.sendMessage(Story.gone(player, "tobias") ? "You light one for Tobias. The Keeper beside you asks who that is." : "You light a candle. It burns very straight."); return true; };
const offering = (event) => { if (!S.ours(event, "offering")) return false; const { player } = event, bag = player.getInventory(); if (!bag.contains(995)) { player.sendMessage("You have no coins on you. Nobody minds."); return true; } bag.deleteNumber(995, 1); player.sendMessage("Your coin goes down a long way before it lands."); return true; };
let great = () => null;
/** The other rope belongs to Endings.Sanctevere. */
const setGreat = (action) => { great = action; };
function ropes(event) {
  if (!S.ours(event, "bellropes")) return false; const { player } = event; player.performAnimation(new (S.core().Animation)(832)); if (great(player)) return true;
  toll(player); player.sendMessage("You pull the rope for the hours. High over your head something enormous clears its throat."); return true;
}
function toll(player) { const near = E.around(player.getLocation(), 30); E.sound(near, 1959); E.graphic(near, "bell", player.getLocation(), { height: 60 }); for (const [x, y] of [[88, 74], [104, 74], [76, 101]]) E.graphic(S.outdoors(), "doves", S.at(x, y), { height: 100 }); }
const hourbell = (event) => { if (!S.ours(event, "bellpost")) return false; toll(event.player); event.player.sendMessage("It rings a clear, small note. All over the market people look up, and smile, and go on."); return true; };
function altar(event) {
  if (!S.ours(event, "highaltar") || !place(event)) return false; const { player } = event, { Skill, Animation } = S.core(); player.performAnimation(new Animation(645)); refill(player, Skill.PRAYER);
  player.sendMessage("You kneel. The flame doesn't move at all. Your prayers come back to you."); return true;
}
const behind = (event) => { if (!S.ours(event, "highaltar") || !place(event)) return false; spotted(event.player, 8, "Somebody saw you behind the altar"); box(event.player, "There is a small pipe behind the flame, going down into the floor. Now and then the flame leans, the way that a candle does when somebody below it breathes out."); return true; };
function chest(event) {
  if (!S.ours(event, "vestments")) return false; const { player } = event, { Item } = S.core(), bag = player.getInventory(), has = (id) => bag.contains(id) || Suspicion.worn(player, id), want = [Suspicion.HOOD, Suspicion.MANTLE].filter((id) => !has(id));
  if (!want.length) { player.sendMessage("Folded habits, all alike. You have one already."); return true; } if (bag.getFreeSlots() < want.length) { player.sendMessage("You have no room for it."); return true; }
  player.performAnimation(new (S.core().Animation)(827)); for (const id of want) bag.add(new Item(id, 1)); spotted(player, 12, "Somebody saw you at the vestment chest"); player.sendMessage("You take a Keeper's hood and mantle. In both of them nobody looks at you twice, as long as no knight comes too close."); return true;
}

// ---------------------------------------------------------------- what grows
function pick(name, item, said) { return (event) => {
  if (!S.ours(event, name)) return false; const { player } = event, { Item, Animation } = S.core(); if ((picked.get(player) ?? 0) > clock) return true; picked.set(player, clock + 3); if (player.getInventory().getFreeSlots() < 1) { player.sendMessage("You have no room for it."); return true; }
  player.performAnimation(new Animation(827)); E.later(1, () => { if (!player.isRegistered?.()) return; player.getInventory().add(new Item(item, 1)); player.sendMessage(said); }); return true;
}; }
const STALLS = { stall_bread: "bread", stall_cloth: "cloth", stall_herbs: "herbs", stall_relics: "relics", stall_tools: "tools", stall_fruit: "fruit" };
const trade = (event) => { const key = Object.keys(STALLS).find((name) => S.ours(event, name)); if (!key) return false; open(event.player, STALLS[key]); return true; };
const well = (event) => { if (!S.ours(event, "well")) return false; box(event.player, "Very clear, and very deep. A long way down there is a light in it. It goes from left to right, slowly, like somebody walking with a lamp."); return true; };
function tick() { clock++; }
function register(api) {
  for (const [name, { label, option }] of Object.entries(READING)) if (option) api.onObjectInteraction(label, { [option]: readPiece(name) });
  const on = (label, option, run) => api.onObjectInteraction(label, { [option]: run });
  on("Portrait", "Study", portrait); on("Bookcase", "Search", books); on("Listening box", "Confess", confess); on("Listening box", "Search", backOfBox); on("Candle rack", "Light", candle); on("Offering box", "Give", offering); on("Bell ropes", "Pull", ropes); on("Hour bell", "Ring", hourbell); on("High altar", "Pray-at", altar); on("High altar", "Look-behind", behind); on("Vestment chest", "Search", chest); on("Well", "Look-into", well);
  on("White roses", "Pick", pick("roses", 2474, "You pick a white rose. By the time you have turned round there is another in its place.")); on("Vines", "Pick", pick("vine", 1987, "White grapes, very sweet."));
  for (const label of ["Baker's stall", "Vestment stall", "Infirmarer's stall", "Relic seller's stall", "Tool stall", "Orchard stall"]) on(label, "Trade", trade);
}
module.exports = { SHOPS, READING, LOOKS, open, openShops, close, box, heal, bless, refill, toll, place, setBelow, setGreat, tick, register };
