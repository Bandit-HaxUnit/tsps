// What a place is called: the world map's own label when one stands close by ("Lumbridge
// Swamp", "Mining Guild"), else the nearest town with the way from it ("South-west of
// Varrock"). The labels are the cache's; a server without that reader names places by tile.
const CLOSE = 32;
const AT_TOWN = 20;
const SAME_PLACE = 40;
// Labels that name water, or are a remark on the map and not a place.
const NOT_A_PLACE = /\b(ocean|sea|bay|strait|sound|basin|gulf|passage|river|lagoon|lake|coast)\b|^(beware|access|here be|exit|to )|[&,]/i;
const WAYS = ["East", "North-east", "North", "North-west", "West", "South-west", "South", "South-east"];

let core = null;
let labels = null;

function all() {
  if (!labels) {
    let read = [];
    try { read = core.worldMapLabels?.() ?? []; } catch { read = []; }
    // Kingdoms and oceans (size 2) say too little; the rest are towns (1) and spots (0).
    labels = read.filter((label) => label.size < 2 && !NOT_A_PLACE.test(label.text));
  }
  return labels;
}

const far = (label, tile) => Math.max(Math.abs(label.x - tile.x), Math.abs(label.y - tile.y));
const way = (from, to) => WAYS[((Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4)) % 8) + 8) % 8];

// Dungeons lie 6400 tiles north of the ground above them, so a cave is named for what is over it.
const UNDERGROUND = 6400;
const isUnderground = (tile) => tile.y >= UNDERGROUND + 2400 && tile.y < UNDERGROUND + 4200;

const SHORT_WAYS = { "North-east": "NE", "North-west": "NW", "South-east": "SE", "South-west": "SW", North: "N", South: "S", East: "E", West: "W" };
/** A name for a narrow column: "South-east of Varrock" as "SE of Varrock". */
const short = (name) => name.replace(/^(North|South)(-east|-west)?(?= of )|^(East|West)(?= of )/, (wayName) => SHORT_WAYS[wayName] ?? wayName);

const named = new Map();
/** The tile's name. */
function nameOf(tile) {
  const key = `${tile.x},${tile.y}`;
  if (!named.has(key)) named.set(key, findName(tile));
  return named.get(key);
}

function findName(tile) {
  const below = isUnderground(tile);
  const at = below ? { x: tile.x, y: tile.y - UNDERGROUND } : tile;
  let spot = null;
  let town = null;
  for (const label of all()) {
    // Under the ground only a town says where: the spots above are buildings, not caves.
    if (below && label.size === 0) continue;
    const distance = far(label, at);
    if (label.size === 0 ? !spot || distance < spot.distance : !town || distance < town.distance) {
      const found = { label, distance };
      if (label.size === 0) spot = found; else town = found;
    }
  }
  const from = (found) => `${way(found.label, at)} of ${found.label.text}`;
  if (spot && spot.distance <= 16) return spot.label.text;
  if (town && town.distance <= 48) return town.distance <= AT_TOWN ? town.label.text : from(town);
  if (spot && spot.distance <= CLOSE) return spot.label.text;
  if (town && town.distance <= 250) return from(town);
  if (spot && spot.distance <= 250) return from(spot);
  return "Unmapped place";
}

/**
 * The places as a player would list them: [{ site, name, underground }], in the sites' order. A
 * second site of the same name close to the first is the same place cut in two by the index's
 * grid, and is left out; one far away keeps the name with a number.
 */
function list(sites) {
  const kept = [];
  const seen = new Map();
  for (const site of sites) {
    const name = nameOf(site);
    const same = kept.filter((entry) => entry.base === name);
    if (same.some((entry) => entry.site.z === site.z && far(entry.site, site) <= SAME_PLACE)) continue;
    seen.set(name, (seen.get(name) ?? 0) + 1);
    kept.push({ site, base: name, name: seen.get(name) === 1 ? name : `${name} (${seen.get(name)})`, underground: isUnderground(site) });
  }
  return kept.map(({ site, name, underground }) => ({ site, name, underground }));
}

module.exports = { attach: (api) => { core = api.core; labels = null; named.clear(); }, nameOf, short, list };
