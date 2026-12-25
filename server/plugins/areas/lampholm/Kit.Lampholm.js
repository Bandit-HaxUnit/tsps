"use strict";

/** The chest of things that were left behind: a whole outfit for one way of fighting, and the levels to use it. What you had goes to your bank. */
const S = require("./Shared.Lampholm");
const { applySetup, planSetup } = require("../../accounts/setup/Setup.AccountSetup");

const LEVEL = 99, SKILLS = ["attack", "strength", "defence", "ranged", "prayer", "magic", "hitpoints"];
const FOOD = (free) => Array.from({ length: free }, () => "Shark"), CARE = ["Saradomin brew(4)", "Saradomin brew(4)", "Super restore(4)", "Super restore(4)", "Super restore(4)", "Super restore(4)", "Stamina potion(4)", "Antidote++(4)"];
const KITS = {
  melee: { label: "A fighter's.", equipment: ["Helm of neitiznot", "Amulet of torture", "Fire cape", "Bandos chestplate", "Bandos tassets", "Abyssal whip", "Dragon defender", "Barrows gloves", "Primordial boots", "Berserker ring (i)"], inventory: ["Dragon claws", "Super combat potion(4)", "Super combat potion(4)", ...CARE, ...FOOD(16)] },
  ranged: { label: "An archer's.", equipment: ["Armadyl helmet", "Necklace of anguish", "Ava's assembler", "Armadyl chestplate", "Armadyl chainskirt", "Armadyl crossbow", "Odium ward", ["Diamond bolts (e)", 1000], "Barrows gloves", "Pegasian boots", "Archers ring (i)"], inventory: ["Ranging potion(4)", "Ranging potion(4)", ...CARE, ...FOOD(17)] },
  magic: { label: "A mage's.", equipment: ["Ahrim's hood", "Occult necklace", "Imbued saradomin cape", "Ahrim's robetop", "Ahrim's robeskirt", "Kodai wand", "Mage's book", "Tormented bracelet", "Eternal boots", "Seers ring (i)"], inventory: [["Wrath rune", 1000], ["Air rune", 10000], ["Fire rune", 10000], ["Blood rune", 1000], ["Death rune", 1000], "Magic potion(4)", "Magic potion(4)", ...CARE, ...FOOD(12)], spellbook: "normal" },
};
/** Levels only ever go up. */
function levels(player) { const { Skill } = S.core(), skills = player.getSkillManager(); return Object.fromEntries(SKILLS.filter((name) => skills.getMaxLevel(Skill[name.toUpperCase()]) < LEVEL).map((name) => [name, LEVEL])); }
const setupOf = (player, key) => { const { label, ...kit } = KITS[key]; return { ...kit, skills: levels(player), heal: true, postQuestEquipment: true }; };
const holds = (container) => container.getItems().some((item) => item && item.getId() > 0);
function take(player, key) {
  S.close(player); const core = S.core(), plan = planSetup(setupOf(player, key), core), { Bank } = core;   // everything is looked up before anything is moved
  for (const own of [player.getInventory(), player.getEquipment()]) if (holds(own)) Bank.depositItems(player, own, true);
  if (holds(player.getInventory()) || holds(player.getEquipment())) { player.sendMessage("Your bank has no room for what you are carrying. Make some first."); return; }
  applySetup(player, plan, core); S.graphic("kit", player.getLocation()); player.sendMessage("It fits as if it had been yours. What you were carrying is in your bank.");
}
/** Food, potions and health again, for whoever comes back from a gate with nothing left. */
function refill(player) { S.close(player); const core = S.core(), room = player.getInventory().getFreeSlots(); applySetup(player, { heal: true, inventory: [...CARE.slice(0, 7), ...FOOD(28)].slice(0, room) }, core); S.graphic("kit", player.getLocation()); player.sendMessage(room ? "You fill your bag, and feel a good deal better." : "Your bag is full, but you feel a good deal better."); }
function open({ player, objectId }) {
  if (objectId !== S.LOC.kitchest) return false;
  const outfit = () => S.choose(player, "Whose things? (sets your combat levels to 99)", ...Object.keys(KITS).map((key) => [KITS[key].label, () => take(player, key)]), ["Nobody's.", () => S.close(player)]);
  S.choose(player, "Things people left behind", ["Take a whole outfit.", outfit], ["Take only food and potions.", () => refill(player)], ["Leave it alone. I'd rather start with nothing.", () => S.close(player)]); return true;
}
module.exports = { KITS, SKILLS, LEVEL, setupOf, take, refill, open, register: (api) => api.onObjectInteraction("Lost and found", { Open: open }) };
