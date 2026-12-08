// Gathering at a site: trees, rocks, stalls. One step looks at where the player is and what
// they hold, and does the next thing a player would: answer a pop-up, bank or drop a full
// inventory, walk to the site, click the nearest tree. It keeps no place in a sequence, so a
// run paused anywhere carries on from wherever the player then stands.
const Runtime = require("./Runtime.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");
const Bank = require("./Bank.AutoSkill");
const Steps = require("./Steps.AutoSkill");

// The player works anything this close to the middle of the site.
const SITE_REACH = 14;
const SITE_SLACK = 8;
// Ticks after a click before the player counts as idle again (walking up, the first swing).
const CLICK_TICKS = 3;
// Coin pouches are opened at this many (the game refuses to steal with 28).
const POUCHES_TO_OPEN = 20;

const { carried, levelOf, itemName, clearPopups, dropAll, travelFailed, countClick, lower } = Steps;

let core = null;

/** Why this player can't do the row here and now, or null. */
function missing(player, row) {
  const level = levelOf(player, row.skill);
  if (level < row.level) return `You need ${row.skill} ${row.level} for ${row.name.toLowerCase()}.`;
  const held = carried(player);
  if (row.tools.length && !row.tools.some((tool) => held.has(tool.id) && tool.level <= level)) return `You need ${row.toolName} you can use.`;
  if (row.supplies.length && !row.supplies.some((id) => held.has(id))) {
    return `You need ${itemName(row.supplies[0]).toLowerCase()}.`;
  }
  return null;
}

const keyOf = (object) => `${object.id},${object.x},${object.y}`;
// A target clicked this many times with nothing to show for it can't be reached (a tree behind a
// fence): it is left alone for a while.
const TRIES_BEFORE_UNREACHABLE = 2;
const UNREACHABLE_TICKS = 500;

/**
 * Looks at the loc clicked last. Gone (a felled tree, a mined rock): the run moves on at once,
 * not when the last swing's animation has run out. Still there with no swing and nothing
 * gained since the click: the player could not get to it.
 */
function settleLast(run) {
  const last = run.last;
  if (!last) return;
  if (Runtime.cycle() - (run.unreachableAt ?? 0) > UNREACHABLE_TICKS) {
    run.unreachable = new Set();
    run.unreachableAt = Runtime.cycle();
  }
  const there = Runtime.scene().nearby(run.player, SITE_REACH).objects.some((object) => keyOf(object) === last.key);
  if (!there) {
    run.last = null;
    run.animatedAt = -Infinity;
    return;
  }
  // Once the skill has begun, the loc was reached, however long it takes to give anything.
  if (Runtime.gathering(run.player)) last.worked = true;
  if (Runtime.busy(run)) return;
  run.last = null;
  const worked = last.worked || run.animatedAt >= last.at || (run.gainedAt ?? -Infinity) >= last.at;
  const tries = worked ? 0 : (run.failed?.key === last.key ? run.failed.tries : 0) + 1;
  run.failed = worked ? null : { key: last.key, tries };
  if (tries >= TRIES_BEFORE_UNREACHABLE) {
    run.unreachable.add(last.key);
    run.failed = null;
  }
}

function target(run, row, except = null) {
  const { player, site } = run;
  const here = Runtime.tileOf(player);
  const names = new Set(row.names.map((name) => name.toLowerCase()));
  const options = new Set(row.options.map((option) => option.toLowerCase()));
  let best = null;
  const seen = Runtime.scene().nearby(player, SITE_REACH);
  if (row.kind === "npc") {
    const npcNames = new Set(row.npcNames);
    for (const npc of seen.npcs) {
      if (!npcNames.has(String(npc.name).toLowerCase()) || (row.spot && npc.options.join("/") !== row.spot)) continue;
      if (!npc.options.includes(row.options[0]) || Runtime.chebyshev(npc, site) > SITE_REACH) continue;
      const far = Runtime.chebyshev(npc, here);
      if (!best || far < best.far) best = { npc, option: row.options[0], far };
    }
    return best;
  }
  for (const object of seen.objects) {
    if (!names.has(String(object.name).toLowerCase()) || Runtime.chebyshev(object, site) > SITE_REACH) continue;
    if (run.unreachable?.has(keyOf(object)) || keyOf(object) === except) continue;
    const option = object.options.find((candidate) => options.has(candidate.toLowerCase()));
    if (!option) continue;
    const far = Runtime.chebyshev(object, here);
    if (!best || far < best.far) best = { object, option, far };
  }
  return best;
}

function script(row, settings) {
  const keep = new Set([...row.tools.map((tool) => tool.id), ...row.supplies, ...(settings.keep ?? [])]);
  return async function step(run) {
    // The run's own: what it picked up, and what it is here to make. Tools and Keep items stay.
    // Nor does the food brought along to eat.
    const mine = (itemId) => !keep.has(itemId) && !run.startFood?.has(itemId) && (run.items.has(itemId) || itemId === row.product);
    await Runtime.sleep(run, 1);
    const { player, site } = run;
    if (await clearPopups(run)) return;
    // Out of bait, or the axe was banked by hand: say so and stop; there is nothing to click.
    const lacking = missing(player, row);
    if (lacking) Runtime.finish(run, `Auto-skill stopped: ${lower(lacking)}`);
    // A pickpocket is hit when caught: eat, and stop before it gets dangerous.
    if (row.pouchId) {
      const ate = await Steps.eat(run, settings.eatAt ?? 50);
      if (ate === "ate") return;
      if (ate === "none" && Steps.hitpoints(player) * 100 <= Steps.maxHitpoints(player) * 30) {
        Runtime.finish(run, "Auto-skill stopped: your health is low and you have no food.");
      }
      if (player.getTimers().has(core.TimerKey.STUN)) return;
      const pouches = Steps.count(player, row.pouchId);
      if (pouches >= POUCHES_TO_OPEN) {
        Steps.inventoryClick(run, Steps.slotOf(player, row.pouchId), "Open-all");
        return;
      }
    }
    if (player.getInventory().getFreeSlots() === 0) {
      if (!run.player.getInventory().getItems().some((item) => item && item.getAmount() > 0 && mine(item.getId()))) {
        Runtime.finish(run, "Auto-skill stopped: your inventory is full of your own things.");
      }
      if (settings.whenFull === "drop") await dropAll(run, mine);
      else travelFailed(run, await Bank.trip(run, mine));
      return;
    }
    const here = Runtime.tileOf(player);
    // Working the far side of the site takes the player a little past its edge; that isn't leaving it.
    if (here.z !== site.z || Runtime.chebyshev(here, site) > SITE_REACH + SITE_SLACK) {
      Runtime.setStatus(run, `Walking to the ${row.name.toLowerCase()}`);
      travelFailed(run, await Runtime.travel(run, site));
      return;
    }
    // There now: the way to the bank is worked out while the first load is gathered.
    if (settings.whenFull !== "drop") Bank.prefetch(run);
    settleLast(run);
    if (Runtime.busy(run)) {
      // At work on one (the swing has begun): the mouse is already over the next.
      const next = run.last && (run.last.worked || run.animatedAt >= run.last.at) ? target(run, row, run.last.key) : null;
      if (next?.object) Runtime.hover(run, next.object);
      return;
    }
    const found = target(run, row);
    if (!found) {
      Runtime.setStatus(run, `Waiting for ${row.name.toLowerCase()}`);
      return;
    }
    countClick(run);
    Runtime.setStatus(run, `${row.verb} ${row.name.toLowerCase()}`);
    if (found.npc) Runtime.click(run, Runtime.scene().npcClick(player, core.World.getNpcs().get(found.npc.index), found.option));
    else {
      run.last = { key: keyOf(found.object), at: Runtime.cycle() };
      Runtime.click(run, { type: "object_option", id: found.object.id, x: found.object.x, y: found.object.y, action: found.option });
    }
    await Runtime.sleep(run, CLICK_TICKS);
  };
}

/**
 * Starts the row for the player: picks the site and bank, then runs. Resolves to the run, or to
 * a sentence saying why not. settings: { whenFull: "bank" | "drop", keep?: item ids }
 */
async function begin(player, row, settings) {
  const reason = missing(player, row);
  if (reason) return reason;
  await Steps.ensureIndexed();
  const site = await Runtime.pickSite(player, WorldIndex.sites(row.names), settings.where);
  if (typeof site === "string") return site;
  if (!site) return `There are no ${row.name.toLowerCase()} you can get to.`;
  if (player.isRegistered?.() === false) return null;
  const run = Runtime.start(player, { activity: row, title: row.name, script: script(row, settings) });
  Object.assign(run, { site, settings, startFood: new Set(Steps.held(player).filter((item) => Steps.foods().has(item.id)).map((item) => item.id)) });
  return run;
}

module.exports = { attach: (api) => { core = api.core; }, begin, missing, script };
