"use strict";
/** The Gilded Claw's items: rows of custom-items.json, models in data/models/gildedclaw (clawitems.py). None of them can be sold or given away. */
const fs = require("node:fs"), path = require("node:path");
const LIST = (item) => {
  item(50770, 1037, "Dealer's visor", "Green, so that nobody can see where you're looking.", "visor", 1012800, { view: [1100, 100, 170, 0] });
  item(50771, 1037, "House top hat", "There's a claw on the band. It holds one small rabbit or one large sandwich.", "tophat", 1012802, { view: [1300, 60, 170, 0] });
  item(50773, 1379, "Loaded cane", "It always falls the same way.", "cane", 1012804, { view: [1500, 380, 300, 0], bonuses: [2, -1, 5, 4, 0, 1, 1, 1, 4, 0, 4, 0, 0, 0], wear: "Wield" });
  item(50772, 1019, "High roller's cloak", "Red outside, gold inside. You have to be seen leaving in it.", "cloak", 1012806, { view: [1500, 100, 1000, 0], bonuses: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0] });
  item(50775, 4310, "Soft shoes", "Felt soles. On a job, guards take a moment longer to notice you.", "shoes", 1012808, { view: [1200, 200, 300, 0], own: true });
  item(50776, 1543, "Skeleton key", "Not a real skeleton's. Fizzwick asked as well. On a job it opens one lock.", "key", 1012809, { view: [1300, 380, 300, 0], wear: null });
  item(50777, 1019, "Swag sack", "It says SWAG on it. On a job you can carry one bag more.", "sack", 1012810, { view: [1700, 60, 1000, 0] });
  item(50780, 13652, "Vermeil's manicure", "He files them every Tuesday. He was terribly good about it.", "claws", 1012812, { view: [1100, 380, 300, 0], bonuses: [46, 62, -4, 0, 0, 14, 28, 8, 0, 0, 62, 0, 0, 0], value: 300000, wear: "Wield" });
  item(50781, 1037, "Little chandelier", "All that's left of it. It still lights up when somebody loses.", "crown", 1012814, { view: [1200, 60, 170, 0], bonuses: [4, 6, 4, 4, 4, 26, 28, 25, 12, 26, 4, 3, 1, 4], value: 200000, defence: 65 });
  item(50785, 1767, "Vermeil the Lesser", "He charges you rent for the space he takes up.", "pet", 1012816, { view: [1500, 60, 1900, 0], wear: null });
  item(50786, 1171, "Farrow's master key", "It opens everything Pip has ever made, and she's made most of the doors round here.", "farrow", 1012818, { view: [1500, 380, 300, 0], bonuses: [0, 0, 0, 0, 0, 14, 15, 14, 6, 14, 2, 0, 0, 3], wear: "Wield" });
  item(50787, 1037, "The lucky coin", "It's worth about four copper, and it fits in the eye. Everybody who's had it has been fond of it.", "coin", 1012820, { view: [1100, 0, 0, 0], bonuses: [2, 2, 2, 2, 2, 4, 4, 4, 4, 4, 2, 2, 1, 7] });
  item(50788, 1037, "Head of Security's cap", "You'd only have to catch yourself.", "cap", 1012822, { view: [1200, 60, 170, 0], bonuses: [0, 0, 0, 0, 0, 12, 12, 12, 6, 12, 0, 0, 0, 3] });
};
exports.install = (root, [from, to]) => {
  if (!fs.existsSync(path.join(root, "data/models/gildedclaw/cap_worn.dat"))) return;
  const file = path.join(root, "data/definitions/custom-items.json"), kept = JSON.parse(fs.readFileSync(file, "utf8")).filter((r) => r.id < from || r.id > to), plain = { note: -1, noteTemplate: -1, unnotedId: -1, notedId: -1, placeholder: -1, placeholderTemplate: -1, isTradable: false, recolorFrom: [], recolorTo: [], retextureFrom: [], retextureTo: [], offsetX2d: 0, offsetY2d: 0, zan2d: 0 };
  LIST((id, base, name, examine, art, at, { view, bonuses, value = 1, defence = 0, wear = "Wear", own = false }) => {
    const [zoom2d, xan2d, yan2d, offsetY2d = 0] = view, worn = wear && !own ? at + 1 : -1, look = own ? {} : wear ? { maleModel: worn, femaleModel: worn, maleModel1: -1, maleModel2: -1, femaleModel1: -1, femaleModel2: -1, maleOffset: 0, femaleOffset: 0 } : { maleModel: -1, femaleModel: -1 };
    kept.push({ id, baseItemId: base, objType: { ...plain, name, examine, model: at, ...look, zoom2d, xan2d, yan2d, offsetY2d, inventoryActions: [wear, null, null, null, "Drop"] }, itemDef: { tradeable: false, sellable: false, bonuses: bonuses ?? Array(14).fill(0), requirements: [0, defence, ...Array(21).fill(0)], value }, models: worn > 0 ? { [at]: `gildedclaw/${art}_drop.dat`, [worn]: `gildedclaw/${art}_worn.dat` } : { [at]: `gildedclaw/${art}.dat` } });
  });
  fs.writeFileSync(file, `${JSON.stringify(kept.sort((a, b) => a.id - b.id), null, 2)}\n`);
};
