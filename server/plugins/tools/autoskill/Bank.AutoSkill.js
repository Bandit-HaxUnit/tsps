// Banking as a player does it: walk to the bank, click it, deposit what the run made (never the
// tools or anything else the player was carrying), take out what the next round needs, close it.
const Runtime = require("./Runtime.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");

const OPEN_TICKS = 12;

let core = null;

/** The bank with the shortest way to it from `from`, or null when none can be reached. */
const nearest = (player, from) => Runtime.nearestByRoute(player, from, WorldIndex.banks());

/** site tile -> the bank found for it: the way from a place to its bank is the same for everyone. */
const bankOf = new Map();

/**
 * The run's bank: the nearest to its site, found the first time it is asked for and not when the
 * run starts, so the character is already on its way while this is worked out. Null when no
 * bank can be reached. `prefetch` starts the search without waiting for it.
 */
function ensure(run) {
  if (run.bank !== undefined) return Promise.resolve(run.bank);
  const site = run.site ?? Runtime.tileOf(run.player);
  const key = `${site.x},${site.y},${site.z}`;
  if (run.bankFor !== key) {
    run.bankFor = key;
    run.bankSearch = bankOf.has(key) ? Promise.resolve(bankOf.get(key)) : nearest(run.player, site).then((bank) => {
      if (bank) bankOf.set(key, bank);
      return bank ?? null;
    }, () => null);
    run.bankSearch.then((bank) => { if (run.bankFor === key) run.bank = bank; }, () => {});
  }
  return run.bankSearch;
}
const prefetch = (run) => { ensure(run).catch(() => {}); };

function held(player) {
  return player.getInventory().getItems()
    .map((item, slot) => (item && item.getId() >= 0 && item.getAmount() > 0 ? { slot, id: item.getId(), amount: item.getAmount() } : null))
    .filter(Boolean);
}

/** How many of the item the player carries in the inventory. */
const count = (player, itemId) => held(player).filter((item) => item.id === itemId).reduce((sum, item) => sum + item.amount, 0);

/** The open bank's items: [{ slot, id, itemId, amount }], `slot` and `itemId` as its widget actions take them. */
function entries(player) {
  const { Bank } = core;
  return Bank.layout(player).map(({ item }, slot) => ({ slot, id: item.getId(), itemId: Bank.displayItemId(item), amount: item.getAmount() }))
    .filter((entry) => entry.id >= 0 && entry.amount > 0);
}

/** How many of the item the open bank holds. */
const banked = (player, itemId) => entries(player).filter((entry) => entry.id === itemId).reduce((sum, entry) => sum + entry.amount, 0);

/** Walks to the run's bank and opens it. Returns the travel report; `arrived` means it is open. */
async function open(run) {
  const { player } = run;
  const bank = await ensure(run);
  if (!bank) return { result: "blocked", reason: "there is no bank you can get to from here" };
  const { Bank } = core;
  if (Bank.isOpen(player)) return { result: "arrived" };
  Runtime.setStatus(run, "Walking to the bank");
  const report = await Runtime.travel(run, bank);
  if (report.result !== "arrived") return report;
  Runtime.setStatus(run, "Banking");
  Runtime.click(run, { type: "object_option", id: bank.id, x: bank.x, y: bank.y, action: bank.option });
  for (let ticks = 0; ticks < OPEN_TICKS && !Bank.isOpen(player); ticks++) await Runtime.sleep(run, 1);
  return Bank.isOpen(player) ? { result: "arrived" } : { result: "blocked", reason: "the bank did not open" };
}

/** Deposits every inventory item `mine(itemId)` says the run made. */
async function deposit(run, mine) {
  const { Bank } = core;
  for (const itemId of new Set(held(run.player).map((item) => item.id))) {
    if (!mine(itemId)) continue;
    const slot = held(run.player).find((item) => item.id === itemId)?.slot;
    if (slot === undefined) continue;
    Runtime.click(run, {
      type: "widget_action", widgetId: (Bank.SIDE_INTERFACE_ID << 16) | Bank.SIDE_ITEMS_CHILD, groupId: Bank.SIDE_INTERFACE_ID,
      childId: Bank.SIDE_ITEMS_CHILD, slot, itemId, buttonNum: 1, option: "Deposit-All",
    });
    await Runtime.sleep(run, 1);
  }
}

/**
 * Takes `amount` of the item (a number, or "all") out of the open bank. Returns how many the
 * inventory gained: less than asked when the bank or the inventory ran out.
 */
async function withdraw(run, itemId, amount) {
  const { player } = run;
  const { Bank } = core;
  const entry = entries(player).find((candidate) => candidate.id === itemId);
  if (!entry) return 0;
  const before = count(player, itemId);
  const all = amount === "all" || amount >= entry.amount;
  const click = (option) => Runtime.click(run, {
    type: "widget_action", widgetId: (Bank.MAIN_INTERFACE_ID << 16) | Bank.ITEMS_CHILD, groupId: Bank.MAIN_INTERFACE_ID,
    childId: Bank.ITEMS_CHILD, slot: entry.slot, itemId: entry.itemId, buttonNum: 1, option,
  });
  if (all) click("Withdraw-All");
  else {
    // In tens, fives and ones: the player's own Withdraw-X amount is left as they set it.
    let left = amount;
    for (const step of [10, 5, 1]) {
      for (; left >= step; left -= step) {
        click(`Withdraw-${step}`);
        await Runtime.sleep(run, 1);
      }
    }
  }
  await Runtime.sleep(run, 1);
  return count(player, itemId) - before;
}

async function close(run) {
  if (!core.Bank.isOpen(run.player)) return;
  Runtime.closeInterface(run);
  await Runtime.sleep(run, 1);
}

/** A whole trip for a run that only gathers: open, deposit what it made, close. */
async function trip(run, mine) {
  const report = await open(run);
  if (report.result !== "arrived") return report;
  await deposit(run, mine);
  await close(run);
  run.trips++;
  return { result: "arrived" };
}

module.exports = { attach: (api) => { core = api.core; }, nearest, ensure, prefetch, open, deposit, withdraw, close, trip, banked, count, held, entries };
