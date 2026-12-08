// Making things out of the bank: cooking, smelting, fletching, herblore, burying bones. One step
// does the next thing a player would: answer the make menu, work what is in the pack, or go to
// the bank, put the made things away and take out the next load. It ends when the bank runs out.
//
// Row (kind "process"):
//   inputs: [{ id, count }] used up per item made; requires: item ids that must be carried and
//   are kept (a hammer, a knife); menuIds: item ids to pick in the make menu;
//   trigger: how it is started -
//     { type: "item-on-item", use, on }       use one inventory item on another
//     { type: "item-on-object", item, names } use an item on a loc (raw food on a range)
//     { type: "object", names, options }      click a loc (a furnace's Smelt)
//     { type: "inventory", item, option }     an item's own option, once per item (Bury, Clean)
//     { type: "light", item, tool }           light a log, then feed the fire with the rest
//     answer: { group, quantity, product }    the trigger opens this interface, not the make
//                                             menu: click these two components of it
//   interval: ticks between two items once it is going; no new click while they keep coming
const Runtime = require("./Runtime.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");
const Bank = require("./Bank.AutoSkill");
const Steps = require("./Steps.AutoSkill");

const { levelOf, itemName, count, slotOf, carried, clearPopups, travelFailed, countClick, lower } = Steps;

const FIRE_NAMES = ["Fire", "Forester's Campfire"];
// A log is lit where the player stands; a fire this close is fed and no new one lit.
const FIRE_REACH = 2;
// Lighting refused this often (a bank floor, a doorway): try a few steps away.
const LIGHT_REFUSALS = 2;

// The loc is worked from this close; the bank trip starts from anywhere.
const SITE_REACH = 10;
// Sites weighed against how far their bank is, this many nearest the player.
const SITE_CANDIDATES = 4;

/** Why this player can't do the row at all, or null. Materials are checked at the bank. */
function missing(player, row) {
  if (levelOf(player, row.skill) < row.level) return `You need ${row.skill} ${row.level} for ${row.name.toLowerCase()}.`;
  return null;
}

// How many items the pack's materials make.
function makeable(player, row) {
  return Math.min(...row.inputs.map((input) => Math.floor(count(player, input.id) / input.count)));
}

const stackable = (itemId) => Steps.core().ItemDefinition.forId(itemId)?.isStackable?.() === true;

// Puts away what was made and takes out the next load. Ends the run when the bank has run out.
async function restock(run, row, mine) {
  const { player } = run;
  if (travelFailed(run, await Bank.open(run))) return;
  if (!Steps.core().Bank.isOpen(player)) return;
  await Bank.deposit(run, mine);
  if (player.getInventory().getFreeSlots() === 0) {
    await Bank.close(run);
    Runtime.finish(run, "Auto-skill stopped: your inventory is full of your own things.");
  }
  for (const itemId of row.requires) {
    if (count(player, itemId) > 0) continue;
    if (await Bank.withdraw(run, itemId, stackable(itemId) ? "all" : 1) < 1) {
      await Bank.close(run);
      Runtime.finish(run, `Auto-skill stopped: you need ${itemName(itemId).toLowerCase()}.`);
    }
  }
  // Each item made takes this many pack slots of materials; stackable ones take one slot in all.
  const slotsEach = row.inputs.filter((input) => !stackable(input.id)).reduce((sum, input) => sum + input.count, 0);
  const free = player.getInventory().getFreeSlots() - row.inputs.filter((input) => stackable(input.id) && count(player, input.id) === 0).length;
  const inBank = Math.min(...row.inputs.map((input) => Math.floor((Bank.banked(player, input.id) + count(player, input.id)) / input.count)));
  const load = slotsEach > 0 ? Math.min(inBank, Math.floor(free / slotsEach)) : inBank;
  if (load < 1) {
    await Bank.close(run);
    const short = row.inputs.find((input) => Bank.banked(player, input.id) + count(player, input.id) < input.count);
    Runtime.finish(run, short ? `Auto-skill finished: you are out of ${itemName(short.id).toLowerCase()}.` : "Auto-skill stopped: your inventory has no room for the materials.");
  }
  for (const input of row.inputs) {
    const want = stackable(input.id) ? "all" : load * input.count - count(player, input.id);
    if (want === "all" || want > 0) await Bank.withdraw(run, input.id, want);
  }
  await Bank.close(run);
  run.trips++;
  if (makeable(player, row) < 1) {
    Runtime.finish(run, "Auto-skill stopped: the materials came out of the bank as notes. Turn off noted withdrawal and start again.");
  }
}

// A few tiles from the bank, where a fire may be lit.
async function stepAway(run) {
  const from = run.bank ?? Runtime.tileOf(run.player);
  const offset = () => (Math.random() < 0.5 ? -1 : 1) * (3 + Math.floor(Math.random() * 5));
  Runtime.setStatus(run, "Looking for somewhere to light a fire");
  await Runtime.travel(run, { x: from.x + offset(), y: from.y + offset(), z: from.z });
  run.fruitless = 0;
}

function trigger(run, row) {
  const { player } = run;
  const { trigger: how } = row;
  if (how.type === "light") {
    const [log, tool] = [slotOf(player, how.item), slotOf(player, how.tool)];
    if (log === undefined) return false;
    const fire = Steps.nearestObject(run, FIRE_NAMES, [], FIRE_REACH);
    if (fire) Steps.useOnObject(run, log, fire.object);
    else if (tool === undefined) return false;
    else Steps.useOnItem(run, tool, log);
    return true;
  }
  if (how.type === "inventory") {
    const slot = slotOf(player, how.item);
    if (slot === undefined) return false;
    Steps.inventoryClick(run, slot, how.option);
    return true;
  }
  if (how.type === "item-on-item") {
    const [slot, other] = [slotOf(player, how.use), slotOf(player, how.on)];
    if (slot === undefined || other === undefined) return false;
    Steps.useOnItem(run, slot, other);
    return true;
  }
  const found = Steps.nearestObject(run, how.names, how.options ?? [], SITE_REACH, run.site);
  if (!found) return false;
  if (how.type === "item-on-object") {
    const slot = slotOf(player, how.item);
    if (slot === undefined) return false;
    Steps.useOnObject(run, slot, found.object);
  } else Steps.objectClick(run, found.object, found.option);
  return true;
}

// The interface a trigger opened (the anvil's): pick the amount, then the thing to make.
async function answer(run, { group, quantity, product }) {
  const press = (childId) => Runtime.click(run, { type: "widget_action", widgetId: (group << 16) | childId, groupId: group, childId, buttonNum: 1 });
  press(quantity);
  await Runtime.sleep(run, 1);
  press(product);
  await Runtime.sleep(run, 2);
}

function script(row) {
  const keep = new Set([...row.requires, ...row.inputs.map((input) => input.id)]);
  const interval = row.interval ?? 3;
  return async function step(run) {
    // Everything that came into the pack since the start goes to the bank, but for what is worked with.
    const mine = (itemId) => !keep.has(itemId) && !run.own.has(itemId);
    await Runtime.sleep(run, 1);
    const { player } = run;
    if (row.trigger.answer && player.getInterfaceId?.() === row.trigger.answer.group) {
      await answer(run, row.trigger.answer);
      return;
    }
    if (await clearPopups(run, row.menuIds)) return;
    if (levelOf(player, row.skill) < row.level) Runtime.finish(run, `Auto-skill stopped: ${lower(missing(player, row))}`);
    if (makeable(player, row) < 1 || row.requires.some((itemId) => count(player, itemId) < 1)) {
      await restock(run, row, mine);
      return;
    }
    if (run.site && await Steps.goTo(run, run.site, SITE_REACH, `the ${row.trigger.names[0].toLowerCase()}`)) return;
    // Still at it: items keep coming, or the click is too fresh to have made the first.
    if (Runtime.busy(run) || Runtime.cycle() - Math.max(run.clickedAt ?? -Infinity, run.gainedAt ?? -Infinity) <= interval + 1) return;
    if (row.trigger.type === "light" && (run.fruitless ?? 0) >= LIGHT_REFUSALS) {
      await stepAway(run);
      return;
    }
    countClick(run);
    Runtime.setStatus(run, `${row.verb} ${row.name.toLowerCase()}`);
    if (!trigger(run, row)) {
      Runtime.setStatus(run, `Looking for the ${row.trigger.names?.[0]?.toLowerCase() ?? "materials"}`);
      return;
    }
    await Runtime.sleep(run, 2);
  };
}

// The loc to work at: of the few nearest, the one whose bank is closest to it.
async function pickSite(player, row) {
  const here = Runtime.tileOf(player);
  const straight = (a, b) => Math.abs(a.z - b.z) * 15 + Runtime.chebyshev(a, b);
  const sites = WorldIndex.sites(row.trigger.names).sort((a, b) => straight(a, here) - straight(b, here)).slice(0, SITE_CANDIDATES);
  let best = null;
  for (const loc of sites) {
    // A big loc's own tile is inside it, where no route starts: stand on open floor beside it.
    const site = Steps.standableNear(loc);
    const bank = site ? await Bank.nearest(player, site) : null;
    if (!bank) continue;
    // A long walk there once matters less than a long walk on every load.
    const cost = bank.cost + straight(site, here) / 8;
    if (!best || cost < best.cost) best = { site, bank, cost };
  }
  return best;
}

/** Starts the row for the player. Resolves to the run, or to a sentence saying why not. */
async function begin(player, row, settings) {
  const reason = missing(player, row);
  if (reason) return reason;
  await Steps.ensureIndexed();
  let site = null;
  let bank = null;
  if (row.trigger.names) {
    const picked = await pickSite(player, row);
    if (!picked) return `There is no ${row.trigger.names[0].toLowerCase()} near a bank you can get to.`;
    ({ site, bank } = picked);
  } else bank = await Bank.nearest(player, Runtime.tileOf(player));
  if (!bank) return "There is no bank you can get to.";
  if (player.isRegistered?.() === false) return null;
  const run = Runtime.start(player, { activity: row, title: row.name, script: script(row) });
  // What the player carried in: it stays in the pack whatever the run makes.
  Object.assign(run, { site, bank, settings, own: carried(player) });
  return run;
}

module.exports = { begin, missing, script };
