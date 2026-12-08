// What every activity's script does the same way: read the player's levels and pack, answer the
// pop-ups in the way of the next click, click things near by, and give up when nothing comes of it.
const Runtime = require("./Runtime.AutoSkill");

// Clicks in a row that earned nothing before the run gives up.
const MAX_FRUITLESS_CLICKS = 12;
// Legs of a trip that failed in a row before the run gives up.
const MAX_TRAVEL_FAILURES = 3;
const MAKE_MENU_GROUP = 270;
const MAKE_MENU_FIRST_ITEM = 15;
const MAKE_ALL = 28;

let pluginApi = null;
let core = null;
let ensureIndexed = async () => {};

function skillOf(name) {
  return core.Skill.values().find((skill) => skill.getName().toLowerCase() === String(name).toLowerCase());
}

const levelOf = (player, skillName) => player.getSkillManager().getCurrentLevel(skillOf(skillName));
const itemName = (itemId) => core.ItemDefinition.forId(itemId)?.getName?.() ?? "item";

/** Item ids in the inventory and worn. */
function carried(player) {
  const ids = new Set();
  for (const container of [player.getInventory(), player.getEquipment()]) {
    for (const item of container.getItems()) if (item && item.getId() >= 0 && item.getAmount() > 0) ids.add(item.getId());
  }
  return ids;
}

/** Inventory items as [{ slot, id, amount }]. */
function held(player) {
  return player.getInventory().getItems()
    .map((item, slot) => (item && item.getId() >= 0 && item.getAmount() > 0 ? { slot, id: item.getId(), amount: item.getAmount() } : null))
    .filter(Boolean);
}

const count = (player, itemId) => held(player).filter((item) => item.id === itemId).reduce((sum, item) => sum + item.amount, 0);
const slotOf = (player, itemId) => held(player).find((item) => item.id === itemId)?.slot;

/**
 * Answers what stands between the player and the next click: a level-up or other "continue"
 * box, or the make menu (`products`: item ids the run wants, the first one on offer is made,
 * as many as it lets). True when it did something, so the step starts over.
 */
async function clearPopups(run, products = [], answers = []) {
  const { player } = run;
  const options = dialogueOptions(player);
  const pick = options ? options.findIndex((option) => answers.some((answer) => option.toLowerCase().includes(answer.toLowerCase()))) : -1;
  if (pick >= 0) {
    const prompt = core.MultiChatboxPrompt.getPending(player);
    const groupId = player.getPacketSender().getChatboxGroupId();
    Runtime.click(run, prompt || groupId === (core.OptionDialogue.OPTIONS_WIDGET_ID >>> 16)
      ? { type: "dialogue_continue", widgetId: core.MultiChatboxPrompt.OPTIONS_WIDGET_ID, childIndex: pick + 1 }
      : { type: "widget_action", widgetId: groupId << 16, groupId, childId: 0, buttonNum: pick + 1 });
    await Runtime.sleep(run, 1);
    return true;
  }
  const menu = player.getCreationMenu?.();
  if (menu && products.length) {
    const items = menu.getItems();
    const index = items.findIndex((id) => products.includes(id));
    if (index >= 0) {
      Runtime.click(run, { type: "dialogue_continue", widgetId: (MAKE_MENU_GROUP << 16) | (MAKE_MENU_FIRST_ITEM + index), childIndex: MAKE_ALL });
      await Runtime.sleep(run, 2);
      return true;
    }
  }
  const open = Runtime.waitingOn(player);
  if (!open) return false;
  if (open === "dialogue" && (options || menu)) {
    Runtime.pause(player, "A question needs your answer.");
    throw Runtime.PAUSE;
  }
  // A window the player opened is theirs to close; the run waits behind it.
  if (open === "interface") {
    Runtime.setStatus(run, "Waiting for you to close the window");
    return true;
  }
  Runtime.click(run, { type: "dialogue_continue", widgetId: player.getPacketSender().getChatboxGroupId() << 16, childIndex: -1 });
  await Runtime.sleep(run, 1);
  return true;
}

/** The options of an open question, or null. */
function dialogueOptions(player) {
  const prompt = core.MultiChatboxPrompt?.getPending(player);
  if (prompt) return prompt.options;
  const entry = player.getDialogueManager?.()?.getCurrent?.();
  return entry && core.OptionDialogue && entry instanceof core.OptionDialogue ? entry.getOptions() : null;
}

const hitpoints = (player) => player.getHitpoints();
const maxHitpoints = (player) => player.getSkillManager().getMaxLevel(core.Skill.HITPOINTS);

let foodIds = null;
/** Item ids that are eaten, as the server's food plugin lists them (none when it doesn't say). */
function foods(api) {
  if (foodIds) return foodIds;
  const event = {};
  api.emitCustomEvent("food:describe", event);
  foodIds = new Set((event.source?.foods ?? []).map((food) => food.itemId));
  return foodIds;
}

/**
 * Eats when health is at or under `percent` of the maximum. Returns "ate", "none" (hungry
 * with nothing to eat) or null (no need, or told never to eat with percent 0).
 */
async function eat(run, percent) {
  const { player } = run;
  if (!(percent > 0) || hitpoints(player) * 100 > maxHitpoints(player) * percent) return null;
  const food = held(player).find((item) => foods(pluginApi).has(item.id));
  if (!food) return "none";
  Runtime.setStatus(run, "Eating");
  inventoryClick(run, food.slot, "Eat");
  await Runtime.sleep(run, 3);
  return "ate";
}

/** Ground items this player can see and take within `reach` of them: [{ id, amount, stackId, x, y, z }]. */
function groundItems(player, reach) {
  const here = Runtime.tileOf(player);
  const found = [];
  for (const item of core.World.getItems()) {
    const at = Runtime.scene().tile(item.getPosition());
    if (at.z !== here.z || Runtime.chebyshev(at, here) > reach || !core.ItemOnGroundManager.canSee(player, item)) continue;
    found.push({ id: item.getItem().getId(), amount: item.getItem().getAmount(), stackId: item.getId(), ...at });
  }
  return found;
}

function take(run, item) {
  Runtime.click(run, { type: "ground_item_action", itemId: item.id, x: item.x, y: item.y, stackId: item.stackId, option: "Take" });
}

/** Clicks an inventory item's option, by slot. */
function inventoryClick(run, slot, option) {
  const item = run.player.getInventory().getItems()[slot];
  Runtime.click(run, { type: "inventory_action", slot, itemId: item.getId(), widgetId: 3214, option });
}

/** Uses the inventory item in `slot` on another inventory slot. */
function useOnItem(run, slot, otherSlot) {
  const items = run.player.getInventory().getItems();
  Runtime.click(run, { type: "inventory_use_on", slot, itemId: items[slot].getId(), target: { kind: "inventory", slot: otherSlot, itemId: items[otherSlot].getId() } });
}

/** Uses the inventory item in `slot` on a loc from nearby(). */
function useOnObject(run, slot, object) {
  const item = run.player.getInventory().getItems()[slot];
  const here = Runtime.tileOf(run.player);
  Runtime.click(run, { type: "inventory_use_on", slot, itemId: item.getId(), target: { kind: "loc", id: object.id, x: object.x, y: object.y, level: here.z } });
}

function objectClick(run, object, option) {
  Runtime.click(run, { type: "object_option", id: object.id, x: object.x, y: object.y, action: option });
}

function npcClick(run, npc, option) {
  Runtime.click(run, Runtime.scene().npcClick(run.player, core.World.getNpcs().get(npc.index), option));
}

/** Drops every inventory item `mine(itemId)` says the run made, one a tick. */
async function dropAll(run, mine) {
  Runtime.setStatus(run, "Dropping");
  for (const item of held(run.player)) {
    if (!mine(item.id)) continue;
    inventoryClick(run, item.slot, "Drop");
    await Runtime.sleep(run, 1);
  }
}

/**
 * The nearest loc within `reach` of the player with one of the names and one of the options
 * (any option when none are given), and no farther than `reach` from `around` when given.
 */
function nearestObject(run, names, options = [], reach = 14, around = null) {
  const here = Runtime.tileOf(run.player);
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  const menu = new Set(options.map((option) => option.toLowerCase()));
  let best = null;
  for (const object of Runtime.scene().nearby(run.player, reach).objects) {
    if (!wanted.has(String(object.name).toLowerCase()) || (around && Runtime.chebyshev(object, around) > reach)) continue;
    const option = menu.size ? object.options.find((candidate) => menu.has(candidate.toLowerCase())) : object.options[0];
    if (menu.size && !option) continue;
    const far = Runtime.chebyshev(object, here);
    if (!best || far < best.far) best = { object, option, far };
  }
  return best;
}

/** Counts a travel report: ends the run when the way is closed to this player or keeps failing. */
function travelFailed(run, report) {
  if (["arrived", "dialogue", "interface", "cancelled", "in-progress"].includes(report.result)) {
    run.travelFailures = 0;
    return false;
  }
  run.travelFailures = (run.travelFailures ?? 0) + 1;
  if (report.result === "needs-requirements") {
    Runtime.finish(run, `Auto-skill stopped: the way there needs ${report.needs?.[0]?.unmet?.join(", ") ?? "something you lack"}.`);
  }
  if (run.travelFailures >= MAX_TRAVEL_FAILURES) {
    Runtime.finish(run, `Auto-skill stopped: can't get there${report.reason ? ` (${report.reason})` : ""}.`);
  }
  return true;
}

/** Walks to `goal` unless the player is within `reach` of it on its floor. True when it had to walk. */
async function goTo(run, goal, reach, what) {
  const here = Runtime.tileOf(run.player);
  if (here.z === goal.z && Runtime.chebyshev(here, goal) <= reach) return false;
  Runtime.setStatus(run, `Walking to ${what}`);
  travelFailed(run, await Runtime.travel(run, goal));
  return true;
}

/**
 * Call before each working click: ends the run when the last dozen earned nothing (the game is
 * refusing something the script can't see).
 */
function countClick(run) {
  run.fruitless = run.gainedAt > (run.clickedAt ?? -1) ? 0 : (run.fruitless ?? 0) + 1;
  if (run.fruitless > MAX_FRUITLESS_CLICKS) Runtime.finish(run, "Auto-skill stopped: nothing is coming of it.");
  run.clickedAt = Runtime.cycle();
}

// Floor a player can stand on: no loc and no blocked ground (the map's collision flags).
const SOLID = 0x100 | 0x200000 | 0x40000;
function standableNear(loc) {
  const { RegionManager } = core;
  for (let ring = 0; ring <= 4; ring++) {
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const [x, y] = [loc.x + dx, loc.y + dy];
        if (RegionManager.getRegion(x, y) !== undefined && !(RegionManager.getClipping(x, y, loc.z, null) & SOLID)) return { ...loc, x, y };
      }
    }
  }
  return null;
}

const lower = (sentence) => `${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;

module.exports = {
  attach: (api) => { pluginApi = api; core = api.core; },
  dialogueOptions, hitpoints, maxHitpoints, foods: () => foods(pluginApi), eat, groundItems, take,
  core: () => core,
  ensureIndexed: () => ensureIndexed(),
  setEnsureIndexed: (ready) => { ensureIndexed = ready; },
  skillOf, levelOf, itemName, carried, held, count, slotOf, clearPopups, inventoryClick, useOnItem, useOnObject, objectClick, npcClick,
  dropAll, nearestObject, standableNear, travelFailed, goTo, countClick, lower,
};
