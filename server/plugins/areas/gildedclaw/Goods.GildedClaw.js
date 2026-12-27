"use strict";
/** What chips buy, what Vermeil leaves behind and what the story gives: none of it can be sold or given away. gear: what it does on a job. */
const GOODS = [
  { key: "visor", id: 50770, price: 800, name: "Dealer's visor", about: "Green, so that nobody can see where you're looking. You were looking at the noodles." },
  { key: "tophat", id: 50771, price: 2500, name: "House top hat", about: "It's what the hotel porters wear, only yours doesn't have a number in it." },
  { key: "cane", id: 50773, price: 4000, name: "Loaded cane", about: "It always falls the same way. Nobody has asked you to lean on it at the dice table." },
  { key: "cloak", id: 50772, price: 7500, name: "High roller's cloak", about: "Red outside, gold inside. You have to be seen leaving in it." },
  { key: "shoes", id: 50775, price: 3000, name: "Soft shoes", gear: "On a job: guards take a moment longer to notice you.", about: "Felt soles. Celestine says they're for ballet. Pip says nothing at all." },
  { key: "key", id: 50776, price: 4500, name: "Skeleton key", gear: "In your pack on a job: you begin with a key that opens one lock.", about: "Not a real skeleton's. Fizzwick asked as well." },
  { key: "sack", id: 50777, price: 6000, name: "Swag sack", gear: "Worn on a job: you can carry one bag more.", about: "It says SWAG on it. Marlow thinks that's where people went wrong." },
];
const DROPS = { claws: 50780, crown: 50781, pet: 50785 }, REWARDS = { pip: 50786, keep: 50787, vermeil: 50788 }, byKey = Object.fromEntries(GOODS.map((g) => [g.key, g]));
const worn = (player, id) => (player.getEquipment?.()?.getItems?.() ?? []).some((i) => i?.getId?.() === id), packed = (player, id) => (player.getInventory?.()?.getAmount?.(id) ?? 0) > 0;
/** Anywhere at all: worn, in the pack or in the bank. */
const has = (player, id) => worn(player, id) || packed(player, id) || [...Array(10).keys()].some((k) => { try { return (player.getBank?.(k)?.getAmount?.(id) ?? 0) > 0; } catch { return false; } });
module.exports = { GOODS, DROPS, REWARDS, byKey, worn, packed, has };
