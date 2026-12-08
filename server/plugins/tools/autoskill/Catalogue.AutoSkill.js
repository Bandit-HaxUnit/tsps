// What can be auto-skilled: one row per activity, built once every plugin has loaded from what
// the skill plugins say about themselves (<skill>:describe) and where the map has it
// (WorldIndex). A skill whose plugin doesn't answer is simply absent.
//
// Row: { id, skill, name, verb, level, xp, kind, where, needs, settings, ... }
//   kind "object": names/options are the locs to click and the menu options that work them
//   kind "npc": npcNames/spot name the NPCs (a fishing spot is told apart by its whole menu),
//     names is the key their tiles are indexed under
//     tools: [{ id, level }] any one of which is needed (empty: none)
//     supplies: item ids any one of which is needed and used up (bait)
//   kind "process": see Process.AutoSkill; "fight": npcIds; "slayer": a master; "course": an
//     agility course's obstacles; "altar": a runecrafting altar
//   where: the names its places are indexed under (null: nowhere to show)
//   needs: what the window says it takes; settings: the options the window offers for it
//   badge: what the list shows beside the name when it isn't the level
const fs = require("node:fs");
const path = require("node:path");
const WorldIndex = require("./WorldIndex.AutoSkill");

/** id -> row */
const rows = new Map();

let core = null;
const itemNameOf = (id) => core.ItemDefinition.forId(id)?.getName?.() ?? "item";

const title = (text) => String(text).charAt(0).toUpperCase() + String(text).slice(1);
const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function describe(api, skill) {
  const event = {};
  api.emitCustomEvent(`${skill}:describe`, event);
  return event.source ?? null;
}

function add(row) {
  row.supplies ??= [];
  row.tools ??= [];
  row.level = Math.max(1, row.level ?? 1);
  if (row.kind === "process") {
    row.requires ??= [];
    row.where ??= row.trigger.names ?? null;
    if (row.trigger.names) WorldIndex.want(row.trigger.names);
    const list = (ids) => ids.map((id) => itemNameOf(id).toLowerCase()).join(", ");
    row.needs ??= `${list(row.inputs.map((input) => input.id))} in the bank${row.requires.length ? `, and ${list(row.requires)}` : ""}`;
    row.settings ??= [];
  }
  row.where = row.where === undefined ? row.names ?? null : row.where;
  row.needs ??= row.tools.length ? row.toolName : "nothing";
  row.settings ??= ["whenFull"];
  // The picture beside it in the window: an item, or an NPC.
  if (row.npcIcon === undefined) row.icon ??= row.kind === "process" ? row.menuIds[0] ?? row.inputs[0].id : row.product ?? -1;
  // The number is the row's id in the window's list, which only carries integers.
  row.number = rows.size + 1;
  rows.set(row.id, row);
  if (row.kind === "object") WorldIndex.want(row.names);
}

function woodcutting(api) {
  const source = describe(api, "woodcutting");
  for (const tree of source?.trees ?? []) {
    add({
      id: `woodcutting:${slug(tree.name)}`, skill: "Woodcutting", name: `${title(tree.name)}${/tree$/.test(tree.name) ? "s" : " trees"}`,
      verb: "Chopping", level: tree.level, xp: tree.xp, kind: "object", names: tree.objectNames, options: tree.options,
      tools: source.axes, toolName: "an axe", product: tree.logId,
    });
  }
}

function mining(api) {
  const source = describe(api, "mining");
  for (const rock of source?.rocks ?? []) {
    add({
      id: `mining:${slug(rock.objectName)}`, skill: "Mining", name: rock.objectName,
      verb: "Mining", level: rock.level, xp: rock.xp, kind: "object", names: [rock.objectName], options: [rock.option],
      tools: source.pickaxes, toolName: "a pickaxe", product: rock.oreId,
    });
  }
}

function thieving(api) {
  const source = describe(api, "thieving");
  for (const stall of source?.stalls ?? []) {
    add({
      id: `thieving:${slug(stall.name)}`, skill: "Thieving", name: `${stall.name}s`,
      verb: "Stealing from", level: stall.level, xp: stall.xp, kind: "object", names: [stall.name], options: ["Steal-from", "Steal-From"],
      tools: [], product: null,
    });
  }
}

// NPCs are spawned as players come near, so where they stand is read from the server's spawn
// definitions. A server that keeps them elsewhere simply has no NPC activities.
let spawnList = null;
function npcSpawns() {
  if (spawnList) return spawnList;
  try {
    const spawns = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "definitions", "npc-spawns.json"), "utf8"));
    spawnList = Array.isArray(spawns) ? spawns.filter((spawn) => Number.isInteger(spawn.id)) : [];
  } catch {
    spawnList = [];
  }
  return spawnList;
}

const tileOfSpawn = (spawn) => ({ id: spawn.id, x: spawn.x, y: spawn.y, z: spawn.level ?? 0 });

// ---- Made at the bank -------------------------------------------------------------------------

function cooking(api) {
  const source = describe(api, "cooking");
  for (const food of source?.foods ?? []) {
    if (!(food.xp > 0) || food.rawId === food.cookedId) continue;
    add({
      id: `cooking:${food.rawId}`, skill: "Cooking", name: title(itemNameOf(food.cookedId)), verb: "Cooking", level: food.level, xp: food.xp,
      kind: "process", inputs: [{ id: food.rawId, count: 1 }], menuIds: [food.cookedId, food.rawId], interval: 4,
      trigger: { type: "item-on-object", item: food.rawId, names: source.cookerNames },
    });
  }
}

function firemaking(api) {
  const source = describe(api, "firemaking");
  for (const log of source?.logs ?? []) {
    add({
      id: `firemaking:${log.logId}`, skill: "Firemaking", name: title(itemNameOf(log.logId)), verb: "Burning", level: log.level, xp: log.xp,
      kind: "process", inputs: [{ id: log.logId, count: 1 }], requires: [source.toolId], menuIds: [log.logId], interval: 9,
      trigger: { type: "light", item: log.logId, tool: source.toolId },
    });
  }
}

function prayer(api) {
  const source = describe(api, "prayer");
  for (const [entries, verb] of [[source?.bones ?? [], "Burying"], [source?.ashes ?? [], "Scattering"]]) {
    for (const entry of entries) {
      add({
        id: `prayer:${entry.itemId}`, skill: "Prayer", name: title(itemNameOf(entry.itemId)), verb, level: entry.level, xp: entry.xp,
        kind: "process", inputs: [{ id: entry.itemId, count: 1 }], menuIds: [], interval: 1,
        trigger: { type: "inventory", item: entry.itemId, option: entry.option },
      });
    }
  }
}

function herblore(api) {
  const source = describe(api, "herblore");
  for (const herb of source?.herbs ?? []) {
    add({
      id: `herblore:clean:${herb.grimyId}`, skill: "Herblore", name: `Clean ${itemNameOf(herb.cleanId).toLowerCase()}`, verb: "Cleaning", level: herb.level, xp: herb.xp,
      kind: "process", inputs: [{ id: herb.grimyId, count: 1 }], menuIds: [], interval: 0,
      trigger: { type: "inventory", item: herb.grimyId, option: herb.option },
    });
  }
  for (const recipe of source?.recipes ?? []) {
    if (recipe.manual || recipe.quest || recipe.unlock || recipe.ingredients.length !== 2 || !(recipe.xp > 0)) continue;
    const [first, second] = recipe.ingredients;
    add({
      id: `herblore:${recipe.productId}:${first.id}`, skill: "Herblore", name: title(itemNameOf(recipe.productId)), verb: "Mixing", level: recipe.level, xp: recipe.xp,
      kind: "process", inputs: recipe.ingredients.map(({ id, count }) => ({ id, count })), menuIds: [recipe.productId], interval: 2,
      trigger: { type: "item-on-item", use: first.id, on: second.id },
    });
  }
}

function smithing(api) {
  const source = describe(api, "smithing");
  if (!source) return;
  for (const recipe of source.smelting) {
    if (recipe.quest) continue;
    add({
      id: `smelting:${recipe.barId}`, skill: recipe.crafting ? "Crafting" : "Smithing", name: title(recipe.name), verb: "Smelting", level: recipe.level, xp: recipe.xp,
      kind: "process", inputs: recipe.ingredients.map(({ id, amount }) => ({ id, count: amount })), menuIds: [recipe.barId], interval: 5,
      trigger: { type: "object", names: source.furnaceNames, options: ["Smelt"] },
    });
  }
  const hammer = api.core.ItemIdentifiers.HAMMER;
  for (const { barId, products } of source.anvil) {
    const metal = itemNameOf(barId).replace(/ bar$/i, "");
    for (const product of products) {
      if (product.quest || !(product.xp > 0)) continue;
      add({
        id: `smithing:${barId}:${product.component}`, skill: "Smithing", name: `${metal} ${product.label.toLowerCase()}`, verb: "Smithing", level: product.level, xp: product.xp,
        kind: "process", inputs: [{ id: barId, count: product.bars }], requires: [hammer], menuIds: [product.itemId], interval: 5,
        trigger: { type: "item-on-object", item: barId, names: source.anvilNames, answer: { group: source.interfaceId, quantity: 7, product: product.component } },
      });
    }
  }
}

function fletching(api) {
  const source = describe(api, "fletching");
  for (const recipe of source?.recipes ?? []) {
    if (recipe.quest || recipe.unlock || !(recipe.xp > 0)) continue;
    const tool = recipe.tool ? source.tools[recipe.tool]?.[0] : null;
    const materials = recipe.materials.map((material) => ({ id: material.ids[0], count: material.amount }));
    if (recipe.tool ? tool == null || materials.length !== 1 : materials.length !== 2) continue;
    const from = recipe.group === "logs" ? ` (${itemNameOf(materials[0].id).toLowerCase()})` : "";
    add({
      id: `fletching:${recipe.outputId}:${materials[0].id}`, skill: "Fletching", name: `${title(itemNameOf(recipe.outputId))}${from}`, verb: "Fletching",
      level: recipe.level, xp: recipe.xp, kind: "process", inputs: materials, requires: tool == null ? [] : [tool], menuIds: [recipe.outputId], interval: 3,
      trigger: { type: "item-on-item", use: tool ?? materials[0].id, on: tool == null ? materials[1].id : materials[0].id },
    });
  }
}

function crafting(api) {
  const source = describe(api, "crafting");
  if (!source) return;
  const { data, itemIds } = source;
  const id = (name) => itemIds[name] ?? api.core.ItemIdentifiers[name];
  const row = (key, product, level, xp, extra) => {
    if (product == null || extra.inputs.some((input) => input.id == null) || (extra.requires ?? []).some((item) => item == null)) return;
    add({ id: `crafting:${key}:${product}`, skill: "Crafting", name: title(itemNameOf(product)), verb: "Crafting", level, xp, kind: "process", menuIds: [product, ...extra.inputs.map((input) => input.id)], ...extra });
  };
  const chisel = id("CHISEL");
  for (const gem of data.gems?.recipes ?? []) {
    row("gem", id(gem.cut), gem.level, gem.xp, { inputs: [{ id: id(gem.uncut), count: 1 }], requires: [chisel], interval: 2, trigger: { type: "item-on-item", use: chisel, on: id(gem.uncut) } });
  }
  const [needle, thread] = [id("NEEDLE"), id("THREAD")];
  for (const [material, items] of Object.entries(data.leather ?? {})) {
    if (!Array.isArray(items) || id(material) == null) continue;
    for (const item of items) {
      if (item.quest || item.unlock) continue;
      const inputs = [{ id: id(material), count: item.leather ?? 1 }, ...(item.materials ?? []).map(([name, amount]) => ({ id: id(name), count: amount }))];
      row("leather", id(item.item), item.level, item.xp, { inputs, requires: [needle, thread], interval: 3, trigger: { type: "item-on-item", use: needle, on: id(material) } });
    }
  }
  const pipe = id("GLASSBLOWING_PIPE");
  const glass = id("MOLTEN_GLASS");
  for (const item of data.glassblowing?.recipes ?? []) {
    if (item.quest || item.unlock) continue;
    row("glass", id(item.item), item.level, item.xp, { inputs: [{ id: glass, count: item.glass ?? 1 }], requires: [pipe], interval: 3, trigger: { type: "item-on-item", use: pipe, on: glass } });
  }
  for (const item of data.spinning?.recipes ?? []) {
    row("spin", id(item.item), item.level, item.xp, { inputs: [{ id: id(item.materials[0]), count: item.amount ?? 1 }], interval: 3, trigger: { type: "object", names: ["Spinning wheel"], options: ["Spin"] } });
  }
  const staff = id("BATTLESTAFF");
  for (const item of data.battlestaves?.recipes ?? []) {
    row("staff", id(item.item), item.level, item.xp, { inputs: [{ id: id(item.orb), count: 1 }, { id: staff, count: 1 }], interval: 2, trigger: { type: "item-on-item", use: id(item.orb), on: staff } });
  }
}

// ---- Combat, thieving from people, slayer -----------------------------------------------------

// Monsters with a few spawns outside the Wilderness, one row per name and combat level.
const MIN_SPAWNS = 3;
function combat(api) {
  const { NpcDefinition } = api.core;
  const groups = new Map();
  for (const spawn of npcSpawns()) {
    const definition = NpcDefinition.forId(spawn.id);
    const level = definition?.getCombatLevel?.() ?? 0;
    if (!definition?.isAttackable?.() || !(level > 0) || !(definition.getHitpoints?.() > 0)) continue;
    const key = `${String(definition.getName()).toLowerCase()}:${level}`;
    if (!groups.has(key)) groups.set(key, { name: definition.getName(), level, hitpoints: definition.getHitpoints(), maxHit: definition.getMaxHit?.() ?? 0, slayer: definition.getSlayerLevel?.() ?? 1, ids: new Set(), tiles: [] });
    const group = groups.get(key);
    group.ids.add(spawn.id);
    group.tiles.push(tileOfSpawn(spawn));
  }
  for (const [key, group] of [...groups].sort(([, a], [, b]) => a.level - b.level || a.name.localeCompare(b.name))) {
    const place = `npc:fight:${key}`;
    WorldIndex.place(place, group.tiles);
    if (WorldIndex.locs(place).length < MIN_SPAWNS) continue;
    add({
      id: `combat:${slug(key)}`, skill: "Combat", name: title(group.name), verb: "Fighting", level: 1, xp: group.hitpoints * 4, kind: "fight",
      names: [place], npcIds: [...group.ids], npcIcon: [...group.ids][0], combatLevel: group.level, hitpoints: group.hitpoints, maxHit: group.maxHit, slayerLevel: group.slayer,
      needs: "your own weapon and armour, and food if you want it eaten", settings: ["train", "eatAt", "loot", "fullLoot"],
    });
  }
}

function pickpocketing(api) {
  const source = describe(api, "thieving");
  if (!source?.pickpockets) return;
  const { NpcDefinition } = api.core;
  const tilesByName = new Map();
  for (const spawn of npcSpawns()) {
    const name = String(NpcDefinition.forId(spawn.id)?.getName?.() ?? "").toLowerCase();
    if (!tilesByName.has(name)) tilesByName.set(name, []);
    tilesByName.get(name).push(tileOfSpawn(spawn));
  }
  for (const target of source.pickpockets) {
    const names = target.npcs.map((name) => name.toLowerCase());
    const tiles = names.flatMap((name) => tilesByName.get(name) ?? []);
    if (!tiles.length) continue;
    const place = `npc:pickpocket:${target.key}`;
    WorldIndex.place(place, tiles);
    add({
      id: `thieving:pickpocket:${slug(target.key)}`, skill: "Thieving", name: `Pickpocket ${target.npcs[0].toLowerCase()}`, verb: "Pickpocketing",
      level: target.level, xp: target.xp, kind: "npc", names: [place], npcNames: names, options: [target.option], product: null,
      pouchId: target.coinPouchId ?? -1, icon: target.coinPouchId ?? -1, needs: "nothing, and food if you want it eaten", settings: ["eatAt", "whenFull"],
    });
  }
}

function slayer(api) {
  const source = describe(api, "slayer");
  const { NpcDefinition } = api.core;
  for (const master of source?.masters ?? []) {
    const names = new Set(master.names.map((name) => name.toLowerCase()));
    const spawn = npcSpawns().find((candidate) => names.has(String(candidate.name ?? NpcDefinition.forId(candidate.id)?.getName?.() ?? "").toLowerCase())
      && !api.core.Wilderness.isInLocation(new api.core.Location(candidate.x, candidate.y, candidate.level ?? 0)));
    if (!spawn) continue;
    const name = spawn.name ?? NpcDefinition.forId(spawn.id).getName();
    const place = `npc:slayer-master:${master.id}`;
    WorldIndex.place(place, [tileOfSpawn(spawn)]);
    add({
      id: `slayer:${master.id}`, skill: "Slayer", name: `Tasks from ${name}`, verb: "Slaying", level: master.slayer, xp: 0, kind: "slayer",
      names: [place], master: name, masterNames: master.names, masterTile: tileOfSpawn(spawn), combat: master.combat,
      npcIcon: spawn.id, needs: "your own weapon and armour, and food if you want it eaten", settings: ["train", "eatAt", "fullLoot"],
    });
  }
}

// ---- Agility and runecrafting -----------------------------------------------------------------

function agility(api) {
  const source = describe(api, "agility");
  for (const course of source?.courses ?? []) {
    const obstacles = [...course.obstacles].filter((obstacle) => obstacle.option).sort((a, b) => a.index - b.index);
    if (obstacles.length < 2) continue;
    WorldIndex.want(obstacles.map((obstacle) => obstacle.name).filter(Boolean));
    add({
      id: `agility:${course.key}`, skill: "Agility", name: course.name.replace(/ Agility$/, " course"), verb: "Running", level: obstacles[0].level, xp: course.lapXp,
      kind: "course", obstacles, where: null, needs: "nothing", settings: [], icon: 11849,
    });
  }
}

function runecrafting(api) {
  const source = describe(api, "runecrafting");
  for (const altar of source?.altars ?? []) {
    const [x, y, z] = altar.ruins;
    if (api.core.Wilderness.isInLocation(new api.core.Location(x, y, z ?? 0))) continue;
    add({
      ...altar, id: `runecrafting:${altar.runeId}`, skill: "Runecrafting", name: `${title(itemNameOf(altar.runeId))}s`, verb: "Crafting", level: altar.level, xp: altar.xp,
      kind: "altar", icon: altar.runeId, where: null, needs: `essence in the bank, and the ${altar.name.toLowerCase()} talisman or tiara`, settings: [],
    });
  }
}

// A fishing spot is an NPC whose menu says what can be done there ("Small Net/Bait"); each way
// of fishing it is an activity. Spots told apart by NPC id (the special ones) are left out.
function fishing(api) {
  const source = describe(api, "fishing");
  if (!source) return;
  const { NpcDefinition, ItemDefinition } = api.core;
  const spotNames = new Set(source.spotNames.map((name) => name.toLowerCase()));
  const tiles = new Map();
  for (const spawn of npcSpawns()) {
    const definition = Number.isInteger(spawn.id) ? NpcDefinition.forId(spawn.id) : null;
    if (!definition || !spotNames.has(String(definition.getName()).toLowerCase())) continue;
    const menu = (definition.getActions() ?? []).filter(Boolean).join("/");
    if (!tiles.has(menu)) tiles.set(menu, []);
    tiles.get(menu).push({ id: spawn.id, x: spawn.x, y: spawn.y, z: spawn.level ?? 0 });
  }
  for (const spot of source.spots) {
    if (!spot.options || !tiles.has(spot.options)) continue;
    const key = `npc:fishing spot:${spot.options}`;
    WorldIndex.place(key, tiles.get(spot.options));
    for (const method of spot.methods) {
      if (!method.fish.length || method.worn.length) continue;
      const fish = [...method.fish].sort((a, b) => a.level - b.level);
      const names = fish.slice(0, 3).map((entry) => ItemDefinition.forId(entry.id)?.getName?.() ?? "fish").map((name) => name.replace(/^Raw /i, ""));
      add({
        id: `fishing:${slug(spot.options)}:${slug(method.option)}`, skill: "Fishing", name: `${title(names.join(", "))} (${method.option.toLowerCase()})`,
        verb: "Fishing", level: Math.max(method.level ?? 1, fish[0].level), xp: fish[0].xp, kind: "npc", names: [key],
        npcNames: [...spotNames], spot: spot.options, options: [method.option],
        tools: method.toolIds.map((id) => ({ id, level: 1 })), toolName: "the fishing gear", supplies: method.bait, product: null, icon: fish[0].id,
      });
    }
  }
}

/** Builds the rows; call once every plugin has registered. */
function build(api) {
  core = api.core;
  rows.clear();
  // A skill whose rows can't be built is left out; the rest still work.
  for (const skill of [combat, slayer, woodcutting, mining, fishing, cooking, firemaking, smithing, crafting, fletching, herblore, prayer, thieving, pickpocketing, agility, runecrafting]) {
    try {
      skill(api);
    } catch (error) {
      api.log("catalogue", { skill: skill.name, error: String(error?.stack ?? error) });
    }
  }
  // Things made from different materials under one name are told apart by the material.
  const named = new Map();
  for (const row of rows.values()) {
    const key = `${row.skill}|${row.name}`;
    named.set(key, [...(named.get(key) ?? []), row]);
  }
  for (const same of named.values()) {
    if (same.length < 2) continue;
    const material = (row) => itemNameOf(row.inputs[0].id).toLowerCase();
    let kept = false;
    for (const row of same) {
      if (row.kind !== "process") continue;
      if (material(row) !== row.name.toLowerCase()) row.name = `${row.name} (${material(row)})`;
      // The same item under several ids (a quest's own bones): the first, the ordinary one, stands for all.
      else if (kept) rows.delete(row.id);
      else kept = true;
    }
  }
}

const wordsOf = (text) => String(text ?? "").toLowerCase().split(/[^a-z0-9']+/).filter(Boolean);
// "bury" is Burying, "mine" is Mining, "cook" is Cooking: the same word but for its ending.
function sameWord(word, other) {
  let shared = 0;
  while (shared < word.length && shared < other.length && word[shared] === other[shared]) shared++;
  return shared >= Math.max(3, Math.min(word.length, other.length) - 1);
}

/**
 * Rows for a typed request such as "bury bones", "agility gnome" or "willow". Every word must
 * be the row's skill or what it does ("prayer", "bury") or start a word of its name. The name
 * the request spells out comes first ("bury bones" is Bones, not Alan's bones), then names
 * that begin with it, then the shortest name and the lowest level.
 */
function searchRows(list, query) {
  const words = wordsOf(query);
  const scored = [];
  for (const row of list) {
    const name = wordsOf(row.name);
    const label = wordsOf(`${row.skill} ${row.verb}`);
    const inName = (word) => name.some((part) => part.startsWith(word));
    if (!words.every((word) => inName(word) || label.some((part) => sameWord(word, part)))) continue;
    // What is asked of the name: the request without the words that only say the skill.
    const asked = words.filter(inName);
    const exact = asked.length === name.length && name.every((part) => asked.some((word) => part === word || part === `${word}s`));
    const starts = asked.length > 0 && name.join(" ").startsWith(asked.join(" "));
    scored.push({ row, rank: exact ? 0 : starts ? 1 : asked.length ? 2 : 3, length: name.length });
  }
  return scored
    .sort((a, b) => a.rank - b.rank || a.length - b.length || a.row.level - b.row.level || a.row.name.localeCompare(b.row.name))
    .map((entry) => entry.row);
}

const search = (query) => searchRows(rows.values(), query);

module.exports = {
  build, search, searchRows, npcSpawns, get: (id) => rows.get(id) ?? null, all: () => [...rows.values()],
  byNumber: (number) => [...rows.values()].find((row) => row.number === number) ?? null,
};
