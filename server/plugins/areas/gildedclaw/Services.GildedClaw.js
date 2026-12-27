"use strict";

/** The bank, the prize counter, the records, and everything on the Strip there is to read, look at or touch; and what a crew can do with the same things. */
const S = require("./Shared.GildedClaw");
const R = require("./Rules.GildedClaw");
const E = require("./Effects.GildedClaw");
const H = require("./Heist.GildedClaw");
const Plan = require("./Plan.GildedClaw");
const Doors = require("./Doors.GildedClaw");
const Purse = require("./Purse.GildedClaw");
const People = require("./People.GildedClaw");
const Records = require("./Records.GildedClaw");
const { counter, board } = require("./Panels.GildedClaw");
const { GOODS, has } = require("./Goods.GildedClaw");

const box = (player, ...texts) => S.say(player, texts.map((t) => ["box", t]));
/** label: [option, the piece, what it says]. */
const READING = {
  signpost: ["Signpost", "Read", "The Gilded Claw, straight ahead. The Claw Hotel, on the right. Hats. Groceries. Noodles, says the last arm, and somebody has added: 'if you must'."],
  poster: ["Poster", "Read", "TONIGHT, and every night: CELESTINE. The name has been pasted over somebody else's name. That one was pasted over a third."],
  cart: ["Noodle cart", "Look-in", "Six bowls, a blanket, and a good deal of room for something that isn't noodles."],
  noodlepot: ["Noodle pot", "Taste", "It tastes of warm. That's the most that can be said, and the least."],
  blueprints: ["Blueprints", "Study", "The back of a menu. The casino is drawn in pencil, the guards are drawn as sausages, and there's a circle round one little room that says DAD'S COIN."],
  hotelbed: ["Hotel bed", "Rest", "The sheets are still folded from the day they were bought. You lie down for a moment, and feel better."],
  hatstand: ["Hat stand", "Look-at", "One of them is a very small hat. The label says 'ferret, special order'."],
  artcase: ["Glass case", "Study", "The first chip that was ever lost here. There's a name on the card, and flowers."],
  piano: ["Grand piano", "Listen-to", "It's the second song. In a moment it'll be the third."],
  stove: ["Range", "Cook-at", "Eleven pots, and all of them are noodles. The duck is for the balcony."], sink: ["Sink", "Use", "There's a stack of bowls in it as high as your chin. You decide you were never here."],
  shelf_rec: ["Archive shelves", "Search", "Contracts. 'I, the undersigned, bet my boat.' 'I, the undersigned, bet my other boat.' They're in order of size of boat."],
};
const WISHES = ["You toss a chip in. Something under the water catches it.", "You toss a chip in, and wish. The dragon seems to wink, but that's the water.", "You toss a chip in. A passing guest says that's how it starts."];
const LOOKS = "Chips, coins, a wedding ring, a set of keys, and one shoe. Quite a lot of people seem to have left through here.";

// ---------------------------------------------------------------- the prize counter and the board
const chosen = new WeakMap();
function drawCounter(player) { const w = counter, k = chosen.get(player) ?? 0, g = GOODS[k], n = Purse.chips(player), own = has(player, g.id), had = (Purse.of(player).goods ?? []).includes(g.key), price = had ? 0 : g.price; GOODS.forEach((x, i) => { w.show(player, w.slots[i].lit, i === k); w.show(player, w.slots[i].rim, i === k); w.words(player, w.slots[i].own, (Purse.of(player).goods ?? []).includes(x.key) ? "Owned" : ""); }); w.words(player, w.chips, n.toLocaleString("en-US")); w.item(player, w.big, g.id); w.words(player, w.name, g.name); w.words(player, w.about, g.about); w.words(player, w.gear, g.gear ?? ""); w.words(player, w.left, own ? "You have it with you, or in the bank" : had ? "You've bought it already" : n >= price ? `Leaves you with ${(n - price).toLocaleString("en-US")}` : `You're ${(price - n).toLocaleString("en-US")} short`); w.set(player, "buy", { words: had ? "Get another" : `Buy for ${g.price.toLocaleString("en-US")}`, chosen: !own && n >= price, can: !own && n >= price }); }
function shop(player) { if (!chosen.has(player)) chosen.set(player, 0); counter.open(player); drawCounter(player); }
function buys(player, key) { if (key.startsWith("good:")) { chosen.set(player, Number(key.slice(5))); return drawCounter(player); } const g = GOODS[chosen.get(player) ?? 0], s = Purse.of(player), had = (s.goods ?? []).includes(g.key); if (has(player, g.id)) return; if (player.getInventory().getFreeSlots() < 1) { player.sendMessage("You haven't got room for it."); return; } if (!had) { if (!Purse.take(player, g.price)) return; const now = Purse.of(player); now.goods = [...(now.goods ?? []), g.key]; Purse.save(player, now); } player.getInventory().add(new (S.core().Item)(g.id, 1)); E.sound([player], 2266); player.sendMessage(`${g.name}: it's yours.`); drawCounter(player); }
function records(player) { const w = board, own = Purse.of(player).best, all = Records.all(), show = (what, b) => (!b ? "-" : what === "loot" ? b.n.toLocaleString("en-US") : Records.clock(b.n)); board.open(player); w.lines.forEach((row, job) => row.forEach((c) => { const best = all[job][c.what]; w.words(player, c.own, show(c.what, own[job]?.[c.what])); w.words(player, c.best, best ? `${show(c.what, best)}  ${best.who}` : "Nobody yet"); })); }
const SHOPS = {
  noodle: { id: 64914, name: "Mei's Noodles", stock: [[2003, 60], [2011, 30], [1883, 30], [1985, 30], [1935, 20], [1978, 60], [1923, 20]] },
  hatter: { id: 64915, name: "Brimble's Hats", stock: [[1949, 5], [579, 5], [1017, 5], [740, 3], [3327, 3], [3329, 3], [3331, 3], [3333, 3], [2900, 3], [2910, 3]] },
  grocer: { id: 64916, name: "Open All Night", stock: [[1265, 10], [1351, 10], [590, 10], [946, 10], [954, 20], [1933, 60], [1942, 60], [1957, 60], [1887, 10], [1931, 20], [8007, 20], [2434, 10], [385, 50]] },
};
const open = (player, key) => S.core().ShopManager.open(player, SHOPS[key].id);
function openShops() { const { ShopDefinition, ShopManager } = S.core(); for (const { id, name, stock } of Object.values(SHOPS)) if (!ShopManager.hasShop(id)) ShopManager.registerShop(new ShopDefinition(id, name, "COINS", stock.map(([item, amount]) => ({ id: item, amount })), 100, 100, 100, "gildedclaw")); }
const cashier = (player) => S.say(player, [[{ id: S.NPC.gc_teller, name: "Cashier" }, Purse.lend(player) ? People.KIND[0] : People.KIND[1]], ["box", `You have ${Purse.chips(player).toLocaleString("en-US")} chips.`]]);
const bank = (player) => player.getBank(player.getCurrentBankTab()).open();

// ---------------------------------------------------------------- the same things, in the middle of a job
const once = (h, player, what, run, none) => { const t = S.jobLocal(player.getLocation()), key = `${what}:${t && R.roomAt(...t)}`; h.used ??= new Set(); if (h.used.has(key)) { player.sendMessage(none); return; } h.labour(player, 4, null, () => { if (h.used.has(key)) return; h.used.add(key); run(t && R.roomAt(...t)); }, 832); };
const JOB = {
  roster: (h, p) => { h.clues.add("patrol"); box(p, "Who walks where, and at what time, in a very neat hand. Now you know, they'll have a harder time noticing you."); },
  lockers: (h, p) => once(h, p, "lockers", () => { h.keys++; h.tellAll("There was a ring of keys in a guard's other trousers. It opens one lock."); }, "Only trousers are left."),
  alarmbell: (h, p) => { if (h.muffled) { p.sendMessage("There's already a sock in it."); return; } h.labour(p, 6, "You take off a sock.", () => { h.muffled = true; h.tellAll("The alarm bell has a sock in it. Whatever is seen now takes longer to get round."); }, 832); },
  desk: (h, p) => once(h, p, "desk", (room) => { if (room === "office") { h.clues.add("wheels"); h.tellAll("On his blotter, in gold ink: 'My height, my weight, my age', and three numbers. That's the vault door."); } else if (room === "counting") { h.clues.add("combination"); h.tellAll("Under the mints there's a birthday card, with the date underlined. That's the combination."); } else p.sendMessage("Pencils. A great many pencils."); }, "You've had what was worth having."),
  boiler: (h, p) => once(h, p, "boiler", () => { h.add(5, "The pipes are banging"); h.tellAll("Every pipe under the house begins to bang. The guards in the vaults have gone to look at the wrong end of it."); for (const g of h.guards) if (/^vaults/.test(g.beat)) g.distract(34, [122, 135]); }, "It's banging as hard as it can."),
  costumes: (h, p) => { const m = h.mind.get(p); if (m.dressed) { p.sendMessage("You've had the only one that fits."); return; } h.labour(p, 5, "You go along the rail.", () => { m.dressed = true; m.guise = h.clock + 70; S.tell(p, "You're a waiter! Nobody looks at waiters. It'll hold for forty seconds or so, as long as you aren't carrying a bag."); }, 832); },
  shelf_rec: (h, p) => box(p, READING.shelf_rec[2]), artcase: (h, p) => box(p, READING.artcase[2]), stove: (h, p) => box(p, READING.stove[2]), sink: (h, p) => box(p, READING.sink[2]), piano: (h, p) => box(p, READING.piano[2]),
};
const JOB_LABELS = { roster: ["Duty roster", "Read", "Guards' names, and next to each of them the word 'walks'."], lockers: ["Lockers", "Search", "They're locked. They're lockers."], alarmbell: ["Alarm bell", "Muffle", "Not with everybody looking."], desk: ["Desk", "Search", "Pencils, a ledger and mints."], boiler: ["Boiler", "Meddle-with", "It's hot, and it's none of your business."], costumes: ["Costume rail", "Search", "Feathers, tails, and something with a great many buttons."] };
/** Taking from the hoard; and what's left when everything loose has gone. */
function hoard(h, player) {
  if (h.spec.target !== "hoard") { box(player, "It goes on for as far as you can see. It isn't what you came for tonight."); return; } if (h.left_ > 0 || h.fight) return h.load(player); if (h.woken) return;
  S.choose(player, "There's one more bag. He's holding it.", ["Pull it out from under him (he'll wake up)", () => { if (h.over || h.fight || h.woken || !h.players.includes(player)) return; h.woken = true; h.full("woken"); }], ["Leave it, and go", () => {}]);
}

function register(api) {
  counter.register(api, buys); board.register(api, () => {}); Object.assign(People.doors, { shop, bank, trade: open, chips: cashier }); api.onServerStartup(() => { openShops(); People.spawn(); });
  Doors.setListens((player, event, name, option) => { const say = { door_staff: "STAFF ONLY, says the door. Under it, in pencil: 'and that means you, Marlow'.", door_lock: "It's locked. From behind it comes the sound of somebody counting.", door_code: "A brass dial with ten numbers on it. The four, the seven and the one have been polished by a great many thumbs.", door_guest: "'By invitation,' says the door, in very small gold letters.", vaultdoor: "It's the biggest door you've ever seen. It hums." }[name]; if (option !== "Listen-at") return box(player, say); E.act(player, 832); box(player, "Feet. Up the corridor, eleven steps, a cough, and back down it. After a while you could draw it."); People.learn(player, "patrol"); });
  const both = (piece, label, option, idle) => api.onObjectInteraction(label, { [option]: (event) => { if (!S.ours(event, piece)) return false; const h = H.of(event.player); if (h && JOB[piece]) JOB[piece](h, event.player, event); else if (typeof idle === "function") idle(event.player); else box(event.player, idle); return true; } });
  for (const [piece, [label, option, text]] of Object.entries(READING)) both(piece, label, option, piece === "hotelbed" ? (p) => { E.act(p, 827); p.setHitpoints?.(Math.max(p.getHitpoints(), p.getSkillManager().getMaxLevel(S.core().Skill.HITPOINTS))); box(p, text); } : text); for (const [piece, [label, option, text]] of Object.entries(JOB_LABELS)) both(piece, label, option, text);
  const hall = (event, ...names) => S.ours(event, ...names); api.onObjectInteraction("The hoard", { "Take-from": (event) => { if (!hall(event, "hoard_big", "hoard_mid", "hoard_small", "hoard_flat", "hoard_show")) return false; const h = H.of(event.player); if (h) hoard(h, event.player); return true; } }); api.onObjectInteraction("Gold", { "Take-from": (event) => { if (!hall(event, "hoard_mid", "hoard_small", "hoard_flat", "hoard_show")) return false; const h = H.of(event.player); if (h) hoard(h, event.player); return true; } });
  api.onObjectInteraction("The fountain", { "Look-into": (e) => (S.ours(e, "fountain") ? (box(e.player, LOOKS), true) : false), "Toss-chip": (e) => { if (!S.ours(e, "fountain")) return false; if (!Purse.take(e.player, 1)) { e.player.sendMessage("You haven't got a chip to toss."); return true; } E.act(e.player, 827); E.graphic([e.player], "ding", S.at(96, 73)); e.player.sendMessage(S.pick(WISHES)); return true; } });
  api.onObjectInteraction("Cashier", { Bank: (e) => (S.isHere(e.player) ? (bank(e.player), true) : false), Chips: (e) => { if (!S.isHere(e.player)) return false; cashier(e.player); return true; } });
  api.onObjectInteraction("Hotel safe-deposit", { Bank: (e) => (S.isHere(e.player) ? (bank(e.player), true) : false) }); api.onObjectInteraction("Speaking tube", { "Speak-into": (e) => { if (!S.ours(e, "tube")) return false; if (S.isHere(e.player)) People.tube(e.player); else e.player.sendMessage("Perhaps not just now."); return true; } });
  api.onObjectInteraction("Records board", { Read: (e) => (S.ours(e, "records") ? (records(e.player), true) : false) }); api.onObjectInteraction("Planning table", { Plan: (e) => { if (!S.ours(e, "plantable")) return false; if (!Purse.of(e.player).met) { S.say(e.player, [["box", "It's the back of a menu, with a great deal of pencil on it. A young woman in a cap puts her elbow on it. She'd like a word first."]]); return true; } Plan.sit(e.player); return true; }, Records: (e) => (S.ours(e, "plantable") ? (records(e.player), true) : false) });
}
module.exports = { READING, WISHES, LOOKS, JOB, JOB_LABELS, shop, records, bank, hoard, register };
