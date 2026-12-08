// Where monsters can be fought: the places of a combat row or a slayer task, without those nobody
// can walk into (the monkeys in Ardougne zoo). Found once and shared by every player.
const Runtime = require("./Runtime.AutoSkill");
const WorldIndex = require("./WorldIndex.AutoSkill");
const Catalogue = require("./Catalogue.AutoSkill");
const Steps = require("./Steps.AutoSkill");
const { openSteps, BLOCKED } = require("../../world/travel/Routes.Travel");
const OVERRIDES = require("./data/slayer-places.json").tasks;

// How far around the player a monster's way is looked for, in tiles.
const REACH_RADIUS = 32;

let api = null;

/** a list of sites -> the promise of those that can be walked to */
const open = new WeakMap();

/**
 * The sites a monster can be walked up to at. A site's tile is then one of those monsters', to be
 * stood on exactly (`exact`): the tile beside it may be outside the fence. `key` is the site's own
 * siteKey, which the player's choice of place is kept by.
 */
function walkable(sites) {
  if (!open.has(sites)) {
    const found = findWalkable(sites);
    open.set(sites, found);
    found.catch(() => open.delete(sites));
  }
  return open.get(sites);
}

async function findWalkable(sites) {
  const { RegionManager } = api.core;
  const standable = sites.map((site) => site.locs.filter((loc) => !(RegionManager.getClipping(loc.x, loc.y, loc.z, null) & BLOCKED)));
  const cut = await Runtime.cutOff(standable.flat());
  if (!cut) return sites;
  let at = 0;
  return sites.flatMap((site, index) => {
    const locs = standable[index].filter(() => !cut[at++]);
    return locs.length ? [{ ...site, ...WorldIndex.middle(locs), key: Runtime.siteKey(site), count: locs.length, locs, exact: true }] : [];
  });
}

const within = (entries, site) => (entries ?? []).some((entry) => entry.z === site.z && Runtime.chebyshev(entry, site) <= entry.radius);

/** The sites as the overrides have them: { prefer, others }. */
function arrange(sites, rules = {}) {
  const left = sites.filter((site) => !within(rules.exclude, site));
  return { prefer: left.filter((site) => within(rules.prefer, site)), others: left.filter((site) => !within(rules.prefer, site)) };
}

/** task -> the promise of its places and monsters */
const tasks = new Map();

/**
 * A slayer task's places, as arrange() gives them, and `monsters`: npc id -> the Slayer level it
 * needs. `task` is "slayer:current-task"'s. The master and area are part of the key: Konar's
 * kills count in one area only, Krystilia's in the Wilderness.
 */
function ofTask(task) {
  const key = `slayer:${task.master}:${task.name}:${task.area ?? ""}`;
  if (!tasks.has(key)) {
    const found = findTask(key, task);
    tasks.set(key, found);
    found.catch(() => tasks.delete(key));
  }
  return tasks.get(key);
}

async function findTask(key, task) {
  const { NpcDefinition, Location } = api.core;
  const monsters = new Map();
  const tiles = [];
  for (const spawn of Catalogue.npcSpawns()) {
    const definition = NpcDefinition.forId(spawn.id);
    if (!definition?.isAttackable?.() || !task.counts(spawn.id, new Location(spawn.x, spawn.y, spawn.level ?? 0))) continue;
    monsters.set(spawn.id, definition.getSlayerLevel?.() ?? 1);
    tiles.push({ id: spawn.id, x: spawn.x, y: spawn.y, z: spawn.level ?? 0 });
  }
  WorldIndex.place(key, tiles);
  return { monsters, ...arrange(await walkable(WorldIndex.sites([key])), OVERRIDES[task.name]) };
}

/**
 * What the player can walk up to from where they stand, no door opened: { npc(npc), item(tile) }.
 * The tiles around them are flooded once; a monster is in reach from any of them beside it, an
 * item on one of them or on a table beside one.
 */
function reachOf(player) {
  const { RegionManager, RsmodRouteFinding } = api.core;
  const here = Runtime.tileOf(player);
  const privateArea = player.getPrivateArea?.() ?? null;
  const getFlag = (x, y, z) => RegionManager.getClipping(x, y, z, privateArea);
  const name = (x, y) => x * 16384 + y;
  const seen = new Set([name(here.x, here.y)]);
  const queue = [[here.x, here.y]];
  for (const [x, y] of queue) {
    for (const [nx, ny] of openSteps(getFlag, x, y, here.z)) {
      if (seen.has(name(nx, ny)) || Runtime.chebyshev({ x: nx, y: ny }, here) > REACH_RADIUS) continue;
      seen.add(name(nx, ny));
      queue.push([nx, ny]);
    }
  }
  const finder = new RsmodRouteFinding();
  const item = ({ x, y, z }) => z === here.z && (seen.has(name(x, y))
    || (getFlag(x, y, z) & BLOCKED) !== 0 && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => seen.has(name(x + dx, y + dy))));
  const beside = (npc) => {
    const at = Runtime.scene().tile(npc.getLocation());
    const size = Math.max(1, npc.getSize());
    if (at.z !== here.z) return false;
    for (let x = at.x - 1; x <= at.x + size; x++) {
      for (let y = at.y - 1; y <= at.y + size; y++) {
        // The route finder's own test of an Attack click's last tile: beside the monster, no wall between.
        if (seen.has(name(x, y)) && finder.reachedAbsolute({
          level: at.z, srcX: x, srcY: y, srcSize: 1, destX: at.x, destY: at.y, destWidth: size, destLength: size, locShape: -2, privateArea,
        })) return true;
      }
    }
    return false;
  };
  return { npc: beside, item };
}

module.exports = { attach: (pluginApi) => { api = pluginApi; }, walkable, ofTask, arrange, reachOf };
