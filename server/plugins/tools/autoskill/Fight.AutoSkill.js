// Fighting a chosen monster where it lives: attack one, pick up what it drops, eat when hurt,
// bury the bones, and go to the bank when the pack is full or the food has run out. The
// character fights with whatever it wields; the script only picks targets.
const Runtime = require("./Runtime.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");
const Bank = require("./Bank.AutoSkill");
const Steps = require("./Steps.AutoSkill");
const Grounds = require("./Grounds.AutoSkill");

const { held, count, slotOf, carried, clearPopups, travelFailed, countClick } = Steps;

const SITE_REACH = 12;
const SITE_SLACK = 8;
const LOOT_REACH = 10;
// Tries at one drop before it is left (behind a fence, taken by someone else).
const LOOT_TRIES = 3;
// With no food left, the character leaves at this share of its health.
const FLEE_PERCENT = 40;
const LOOT_FORGET_TICKS = 100;
// A monster behind a fence is walked round to (through a gate) when the way is no longer than
// this and is found within so many tiles of searching; otherwise it is left alone for a while.
const WAY_ROUND = 80;
const WAY_ROUND_TILES = 20000;
const UNREACHABLE_TICKS = 500;
// What can be walked up to is looked at again after this many ticks on the same tile.
const REACH_TICKS = 5;

let api = null;
let buryable = null;

// Bones and ashes: item id -> the option that buries or scatters them.
function remains() {
  if (buryable) return buryable;
  const event = {};
  api.emitCustomEvent("prayer:describe", event);
  buryable = new Map([...(event.source?.bones ?? []), ...(event.source?.ashes ?? [])].map((entry) => [entry.itemId, entry.option]));
  return buryable;
}

const valueOf = (item) => (Steps.core().ItemDefinition.forId(item.id)?.getValue?.() ?? 0) * item.amount;

// Bones the settings say to bury, ashes they say to scatter.
const buries = (itemId, settings) => (remains().get(itemId) === "Scatter" ? settings.scatter : remains().has(itemId) && settings.bury);

/**
 * Whether the settings say to pick this drop up: everything, but for what the player unticked
 * (settings.skip), and that too when it is worth settings.lootOver or more.
 */
function wanted(item, settings) {
  if (buries(item.id, settings)) return true;
  if (!settings.skip?.has(item.id)) return true;
  return settings.lootOver > 0 && valueOf(item) >= settings.lootOver;
}

/**
 * What lies near by that is the run's loot: the stacks the server has down as this player's (a
 * kill's drops belong to the killer), but for those they had lying there before the run or
 * dropped themselves. Not the world's own item spawns, nor anyone else's drops.
 */
function ownLoot(run) {
  const { player } = run;
  const mine = new Set(stacksOf(player).map((stack) => stack.getId()));
  return Steps.groundItems(player, LOOT_REACH).filter((item) => mine.has(item.stackId) && !run.leave.has(item.stackId));
}

const stacksOf = (player) => Steps.core().ItemOnGroundManager.ownedBy(player.getUsername());

// The player dropped something ("item:discarded" comes once it lies there): it stays there.
function discarded({ player, item }) {
  const run = Runtime.get(player);
  if (!run?.leave) return;
  const here = Runtime.tileOf(player);
  for (const stack of stacksOf(player)) {
    const at = Runtime.scene().tile(stack.getPosition());
    if (stack.getItem().getId() === item.getId() && at.x === here.x && at.y === here.y && at.z === here.z) run.leave.add(stack.getId());
  }
}

function missing() {
  return null;
}

// The bank trip of a fight: put the loot away and take out as much food as the run began with.
async function restock(run) {
  const { player } = run;
  const mine = (itemId) => !run.own.has(itemId);
  if (travelFailed(run, await Bank.open(run))) return;
  if (!Steps.core().Bank.isOpen(player)) return;
  await Bank.deposit(run, mine);
  const carriedFood = () => held(player).filter((item) => Steps.foods().has(item.id)).reduce((sum, item) => sum + item.amount, 0);
  for (const itemId of run.food.ids) {
    const short = run.food.count - carriedFood();
    if (short <= 0) break;
    await Bank.withdraw(run, itemId, short);
  }
  await Bank.close(run);
  run.trips++;
  if (run.food.count > 0 && carriedFood() === 0 && run.settings.eatAt > 0) {
    Runtime.finish(run, "Auto-skill finished: you are out of food.");
  }
}

// What the player can walk up to from here, kept a few ticks while they stand still.
function reachOf(run) {
  const here = Runtime.tileOf(run.player);
  const key = `${here.x},${here.y},${here.z}`;
  if (run.reach?.key !== key || Runtime.cycle() - run.reach.at > REACH_TICKS) run.reach = { key, at: Runtime.cycle(), near: Grounds.reachOf(run.player) };
  return run.reach.near;
}

/**
 * The monster to attack: the one already on us, else the nearest that nobody else is fighting.
 * Only one that can be hit from here or walked up to; `behind` is the nearest that can't be.
 */
function target(run, ids) {
  const { player, site } = run;
  const { World, CombatFactory, CombatRange, CanAttackResponse } = Steps.core();
  const here = Runtime.tileOf(player);
  const attacker = player.getCombat().getAttacker?.();
  const found = [];
  for (const seen of Runtime.scene().nearby(player, SITE_REACH + SITE_SLACK).npcs) {
    if (!ids.has(seen.id) || !seen.options.includes("Attack")) continue;
    const npc = World.getNpcs().get(seen.index);
    if (!npc || npc.getHitpoints() <= 0 || npc.isDyingFunction?.()) continue;
    if (npc !== attacker) {
      if (site && Runtime.chebyshev(seen, site) > SITE_REACH + SITE_SLACK) continue;
      if (CombatFactory.canAttackPermission(player, npc) !== CanAttackResponse.CAN_ATTACK) continue;
    }
    found.push({ npc, far: npc === attacker ? -1 : Runtime.chebyshev(seen, here) });
  }
  found.sort((a, b) => a.far - b.far);
  const method = found.length ? CombatFactory.getMethod(player) : null;
  const npc = found.find((each) => CombatRange.canReach(player, method, each.npc) || reachOf(run).npc(each.npc))?.npc ?? null;
  const behind = npc ? null : found.find((each) => !(run.unreachable.get(each.npc) > Runtime.cycle()))?.npc ?? null;
  return { npc, behind };
}

// Goes to where a monster behind a fence or a closed door stands, when there is a short way round.
async function walkRound(run, npc, name) {
  // Not again for a while, whatever comes of it: once there, it is in reach.
  run.unreachable.set(npc, Runtime.cycle() + UNREACHABLE_TICKS);
  const goal = Runtime.scene().tile(npc.getLocation());
  const { cost } = await Runtime.estimate(run.player, Runtime.tileOf(run.player), goal, { exact: true, maxTiles: WAY_ROUND_TILES });
  // The search may have taken a few ticks: the run could be paused by now.
  await Runtime.sleep(run, 1);
  if (cost === null || cost > WAY_ROUND) return;
  Runtime.setStatus(run, `Walking to the ${name}`);
  await Runtime.travel(run, goal, { exact: true });
}

/**
 * One step of fighting monsters with these NPC ids around run.site. Returns "idle" when there
 * was nothing to fight this step, so a caller (the slayer script) can tell a quiet spot from a fight.
 */
async function fightStep(run, ids, name, answers = []) {
  const { player, site, settings } = run;
  // The way to the bank is worked out while there is nothing to wait for it, not when hungry.
  if (site && Runtime.chebyshev(Runtime.tileOf(player), site) <= SITE_REACH + SITE_SLACK) Bank.prefetch(run);
  if (await clearPopups(run, [], answers)) return "busy";
  const ate = await Steps.eat(run, settings.eatAt);
  if (ate === "ate") return "busy";
  const inCombat = !!player.getCombat().getTarget?.() || !!player.getCombat().getAttacker?.();
  // Hungry with nothing to eat: leave for the bank while there is health to leave with.
  if (ate === "none") {
    if (run.food.count > 0 && await Bank.ensure(run)) {
      await restock(run);
      return "busy";
    }
    if (Steps.hitpoints(player) * 100 <= Steps.maxHitpoints(player) * FLEE_PERCENT) {
      Runtime.finish(run, "Auto-skill stopped: your health is low and you have no food.");
    }
  }
  const current = player.getCombat().getTarget?.();
  if (current && current.getHitpoints?.() > 0 && !current.isDyingFunction?.()) {
    Runtime.setStatus(run, `Fighting ${name}`);
    return "busy";
  }
  // Between fights: bones, loot, then the next one.
  const bones = held(player).find((item) => buries(item.id, settings) && !run.own.has(item.id));
  if (bones) {
    Runtime.setStatus(run, "Burying bones");
    Steps.inventoryClick(run, bones.slot, remains().get(bones.id));
    await Runtime.sleep(run, 2);
    return "busy";
  }
  const full = player.getInventory().getFreeSlots() === 0;
  // A full pack goes to the bank, unless the player said to stay and fight on without looting.
  if (full && settings.fullLoot !== "stay" && held(player).some((item) => !run.own.has(item.id)) && await Bank.ensure(run)) {
    await restock(run);
    return "busy";
  }
  // A drop that could not be reached is tried again later: the next one lands on the same tile.
  if (Runtime.cycle() - (run.lootTriesAt ?? 0) > LOOT_FORGET_TICKS) {
    run.lootTries.clear();
    run.lootTriesAt = Runtime.cycle();
  }
  if (!full && !Runtime.busy(run)) {
    const here = Runtime.tileOf(player);
    const drop = ownLoot(run)
      .filter((item) => wanted(item, settings) && (run.lootTries.get(`${item.id}@${item.x},${item.y}`) ?? 0) < LOOT_TRIES)
      .sort((a, b) => Runtime.chebyshev(a, here) - Runtime.chebyshev(b, here))
      .find((item) => reachOf(run).item(item));
    if (drop) {
      const key = `${drop.id}@${drop.x},${drop.y}`;
      run.lootTries.set(key, (run.lootTries.get(key) ?? 0) + 1);
      Runtime.setStatus(run, "Picking up loot");
      Steps.take(run, drop);
      await Runtime.sleep(run, Math.min(6, 1 + Runtime.chebyshev(drop, here)));
      return "busy";
    }
  }
  const here = Runtime.tileOf(player);
  if (site && (here.z !== site.z || Runtime.chebyshev(here, site) > SITE_REACH + SITE_SLACK) && !inCombat) {
    Runtime.setStatus(run, `Walking to the ${name}`);
    travelFailed(run, await Runtime.travel(run, site, { exact: site.exact }));
    return "busy";
  }
  if (Runtime.busy(run) && !inCombat) return "busy";
  const { npc, behind } = target(run, ids);
  if (behind) {
    await walkRound(run, behind, name);
    return "busy";
  }
  if (!npc) {
    Runtime.setStatus(run, `Waiting for ${name}`);
    return "idle";
  }
  countClick(run);
  Runtime.setStatus(run, `Fighting ${name}`);
  Runtime.click(run, Runtime.scene().npcClick(player, npc, "Attack"));
  await Runtime.sleep(run, 3);
  return "busy";
}

// The attack style the player asked to train with, picked on the combat tab as they would.
const STYLE_BUTTONS = [6, 10, 14, 18];
const COMBAT_TAB = 593;
function pickStyle(run, style) {
  if (!style) return;
  const { player } = run;
  const types = player.getWeapon?.()?.getFightType?.() ?? [];
  const { FightStyle } = Steps.core();
  const index = types.findIndex((type) => String(FightStyle?.[type.getStyle()] ?? type.getStyle()).toLowerCase() === style);
  if (index < 0 || index >= STYLE_BUTTONS.length || types[index] === player.getFightType?.()) return;
  Runtime.click(run, { type: "widget_action", widgetId: (COMBAT_TAB << 16) | STYLE_BUTTONS[index], groupId: COMBAT_TAB, childId: STYLE_BUTTONS[index], buttonNum: 1 });
}

/** What a fighting run remembers; `site` and `bank` may be set later by the caller. */
function prepare(run, player, settings) {
  const food = held(player).filter((item) => Steps.foods().has(item.id));
  Object.assign(run, {
    settings: { eatAt: 50, bury: true, scatter: true, lootOver: 0, ...settings }, own: carried(player), lootTries: new Map(), unreachable: new WeakMap(),
    leave: new Set(stacksOf(player).map((stack) => stack.getId())),
    food: { ids: [...new Set(food.map((item) => item.id))], count: food.reduce((sum, item) => sum + item.amount, 0) },
  });
  pickStyle(run, run.settings.train);
}

function script(row) {
  const ids = new Set(row.npcIds);
  const name = row.name.toLowerCase();
  return async function step(run) {
    await Runtime.sleep(run, 1);
    await fightStep(run, ids, name);
  };
}

/** Starts the row for the player. Resolves to the run, or to a sentence saying why not. */
async function begin(player, row, settings) {
  await Steps.ensureIndexed();
  const sites = WorldIndex.sites(row.names);
  const open = await Grounds.walkable(sites);
  // The place the player chose is one nobody can walk into.
  if (sites.some((site) => Runtime.siteKey(site) === settings.where) && !open.some((site) => (site.key ?? Runtime.siteKey(site)) === settings.where)) {
    return `You can't walk up to the ${row.name.toLowerCase()} at that place.`;
  }
  const site = await Runtime.pickSite(player, open, settings.where);
  if (typeof site === "string") return site;
  if (!site) return `There are no ${row.name.toLowerCase()} you can get to.`;
  if (player.isRegistered?.() === false) return null;
  const run = Runtime.start(player, { activity: row, title: row.name, script: script(row) });
  prepare(run, player, settings);
  Object.assign(run, { site });
  return run;
}

function attach(pluginApi) {
  api = pluginApi;
  api.onCustomEvent("item:discarded", discarded);
}

module.exports = { attach, begin, missing, script, fightStep, prepare, wanted, target, ownLoot };
