// Where things are: every bank and every loc an activity uses, found by reading the map's
// regions once after startup, a few milliseconds a tick (the whole map takes under a second of
// work). Nothing is loaded into the live world: regions are read from the cache.
//
// Locs are grouped into sites, one per cell of SITE_CELL tiles, so "willows at Draynor" is a
// place with a count rather than forty separate trees.
const SLICE_MS = 8;
const SITE_CELL = 24;
const BANK_NAMES = new Set(["bank booth", "bank chest"]);
const BANK_OPTIONS = ["Bank", "Use"];

let core = null;
let task = null;
let pending = null;
let done = false;
/** lower-case loc name -> [{ id, x, y, z }] */
const placements = new Map();
/** object id -> lower-case name when it is one we keep, else null */
const wanted = new Map();
const wantedNames = new Set(BANK_NAMES);
const siteCache = new Map();
const waiting = [];

function nameOf(id) {
  if (wanted.has(id)) return wanted.get(id);
  const name = core.ObjectDefinition.forId(id)?.getName?.()?.toLowerCase() ?? "";
  const kept = wantedNames.has(name) ? name : null;
  wanted.set(id, kept);
  return kept;
}

function readRegion(regionId) {
  const template = core.readTemplateRegion(regionId);
  if (!template) return;
  const baseX = (regionId >> 8) << 6;
  const baseY = (regionId & 0xff) << 6;
  for (const chunk of template.chunks) {
    for (const loc of chunk) {
      const name = nameOf(loc.id);
      if (!name) continue;
      // A bridge tile's locs stand a floor lower than they are stored.
      const bridge = template.settings[(1 << 12) | (loc.localX << 6) | loc.localY] & 2;
      const z = loc.plane - (bridge ? 1 : 0);
      if (z < 0 || z > 3) continue;
      const x = baseX + loc.localX;
      const y = baseY + loc.localY;
      if (core.Wilderness.isInLocation(new core.Location(x, y, z))) continue;
      if (!placements.has(name)) placements.set(name, []);
      placements.get(name).push({ id: loc.id, x, y, z });
    }
  }
}

function slice() {
  const started = performance.now();
  while (pending.length && performance.now() - started < SLICE_MS) readRegion(pending.pop());
  if (pending.length) return;
  done = true;
  task.stop();
  siteCache.clear();
  for (const resolve of waiting.splice(0)) resolve();
}

/** Resolves once the whole map has been read (at once when it already has). */
function whenReady() {
  return done ? Promise.resolve() : new Promise((resolve) => waiting.push(resolve));
}

/** Tiles found some other way (NPC spawns), kept under `name` like a loc's. */
function place(name, tiles) {
  placements.set(String(name).toLowerCase(), tiles.filter((tile) => !core.Wilderness.isInLocation(new core.Location(tile.x, tile.y, tile.z))));
  siteCache.clear();
}

/** Names of locs to index, lower or mixed case. Call before start(). */
function want(names) {
  for (const name of names) wantedNames.add(String(name).toLowerCase());
}

/** Starts reading the map; `atOnce` reads it all now (at startup, under a second) and not in slices. */
function start(coreApi, atOnce = false) {
  core = coreApi;
  pending = [...core.RegionManager.regions.keys()];
  if (atOnce) {
    while (pending.length) readRegion(pending.pop());
    done = true;
    return;
  }
  class AutoSkillIndex extends core.Task {
    execute() { slice(); }
  }
  task = new AutoSkillIndex(1);
  core.TaskManager.submit(task);
}

/** The one of the locs nearest the middle of them all. */
function middle(locs) {
  const cx = locs.reduce((sum, loc) => sum + loc.x, 0) / locs.length;
  const cy = locs.reduce((sum, loc) => sum + loc.y, 0) / locs.length;
  const { x, y, z } = locs.reduce((best, loc) => (Math.hypot(loc.x - cx, loc.y - cy) < Math.hypot(best.x - cx, best.y - cy) ? loc : best));
  return { x, y, z };
}

/** Sites of the locs with these names: [{ x, y, z, count, locs }], the tile being a loc near the middle. */
function sites(names) {
  const key = names.map((name) => name.toLowerCase()).sort().join("|");
  if (done && siteCache.has(key)) return siteCache.get(key);
  const cells = new Map();
  for (const name of key.split("|")) {
    for (const loc of placements.get(name) ?? []) {
      const cell = `${Math.floor(loc.x / SITE_CELL)},${Math.floor(loc.y / SITE_CELL)},${loc.z}`;
      if (!cells.has(cell)) cells.set(cell, []);
      cells.get(cell).push(loc);
    }
  }
  const found = [...cells.values()].map((locs) => ({ ...middle(locs), count: locs.length, locs }));
  if (done) siteCache.set(key, found);
  return found;
}

/** Every bank booth and chest outside the Wilderness: [{ id, name, x, y, z, option }]. */
function banks() {
  const found = [];
  for (const name of BANK_NAMES) {
    for (const loc of placements.get(name) ?? []) {
      const options = core.ObjectDefinition.forId(loc.id)?.getInteractions?.() ?? [];
      const option = BANK_OPTIONS.find((wantedOption) => options.includes(wantedOption));
      if (option) found.push({ ...loc, name, option });
    }
  }
  return found;
}

/** Every loc with this name: [{ id, x, y, z }]. */
const locs = (name) => placements.get(String(name).toLowerCase()) ?? [];

module.exports = { attach: (api) => { core = api.core; }, locs, want, place, start, sites, middle, banks, whenReady, ready: () => done };
