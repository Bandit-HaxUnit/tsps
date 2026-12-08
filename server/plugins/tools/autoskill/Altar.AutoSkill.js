// Runecrafting at an altar inside its ruins: take essence out of the bank, walk to the ruins,
// go in with the talisman or tiara, craft, leave by the portal and do it again.
const Runtime = require("./Runtime.AutoSkill");
const Bank = require("./Bank.AutoSkill");
const Steps = require("./Steps.AutoSkill");

const { held, count, slotOf, carried, itemName, travelFailed, countClick } = Steps;

// The altar's own little map: anywhere this close to where the ruins lead is inside.
const INSIDE_REACH = 48;
const RUINS_REACH = 6;

const tileOf = ([x, y, z]) => ({ x, y, z: z ?? 0 });
const worn = (player, itemId) => player.getEquipment().getItems().some((item) => item && item.getId() === itemId && item.getAmount() > 0);

function missing(player, row) {
  if (Steps.levelOf(player, "Runecrafting") < row.level) {
    return `You need Runecraft ${row.level} for ${row.name.toLowerCase()}.`;
  }
  if (!(row.tiaraId && worn(player, row.tiaraId)) && count(player, row.talismanId) < 1) {
    return `You need ${itemName(row.talismanId).toLowerCase()} in your pack, or its tiara on your head.`;
  }
  return null;
}

async function restock(run, row) {
  const { player } = run;
  if (travelFailed(run, await Bank.open(run))) return;
  if (!Steps.core().Bank.isOpen(player)) return;
  await Bank.deposit(run, (itemId) => itemId === row.runeId || (!run.own.has(itemId) && !row.essenceIds.includes(itemId)));
  // The better essence first: it is the last in the altar's list.
  const essence = [...row.essenceIds].reverse().find((itemId) => Bank.banked(player, itemId) > 0);
  if (essence === undefined) {
    await Bank.close(run);
    Runtime.finish(run, "Auto-skill finished: you are out of essence.");
  }
  await Bank.withdraw(run, essence, "all");
  await Bank.close(run);
  run.trips++;
}

function script(row) {
  const inside = tileOf(row.inside);
  return async function step(run) {
    const { ruins } = run;
    await Runtime.sleep(run, 1);
    const { player } = run;
    if (await Steps.clearPopups(run)) return;
    const lacking = missing(player, row);
    if (lacking) Runtime.finish(run, `Auto-skill stopped: ${Steps.lower(lacking)}`);
    if (Runtime.busy(run)) return;
    const here = Runtime.tileOf(player);
    const essence = held(player).find((item) => row.essenceIds.includes(item.id));
    if (Runtime.chebyshev(here, inside) <= INSIDE_REACH) {
      const found = essence
        ? Steps.nearestObject(run, ["Altar"], ["Craft-rune", "Bind"], INSIDE_REACH)
        : Steps.nearestObject(run, ["Portal"], ["Use", "Exit"], INSIDE_REACH);
      if (!found) Runtime.finish(run, "Auto-skill stopped: the altar isn't where it should be.");
      countClick(run);
      Runtime.setStatus(run, essence ? `Crafting ${row.name.toLowerCase()}` : "Leaving the altar");
      Steps.objectClick(run, found.object, found.option);
      await Runtime.sleep(run, 4);
      return;
    }
    if (!essence) {
      await restock(run, row);
      return;
    }
    if (await Steps.goTo(run, ruins, RUINS_REACH, "the ruins")) return;
    const found = Steps.nearestObject(run, ["Mysterious ruins"], [], RUINS_REACH + 6);
    if (!found) Runtime.finish(run, "Auto-skill stopped: the ruins aren't where they should be.");
    countClick(run);
    Runtime.setStatus(run, "Entering the ruins");
    if (row.tiaraId && worn(player, row.tiaraId) && found.object.options.includes("Enter")) Steps.objectClick(run, found.object, "Enter");
    else Steps.useOnObject(run, slotOf(player, row.talismanId), found.object);
    await Runtime.sleep(run, 4);
  };
}

async function begin(player, row, settings) {
  const reason = missing(player, row);
  if (reason) return reason;
  await Steps.ensureIndexed();
  // The ruins' own tile is inside them: the way there ends on the floor beside it.
  const ruins = Steps.standableNear(tileOf(row.ruins)) ?? tileOf(row.ruins);
  const bank = await Bank.nearest(player, ruins);
  if (!bank) return "There is no bank you can get to from the ruins.";
  if (player.isRegistered?.() === false) return null;
  const run = Runtime.start(player, { activity: row, title: row.name, script: script(row) });
  Object.assign(run, { bank, ruins, settings, own: carried(player) });
  return run;
}

module.exports = { begin, missing, script };
