// What a player has chosen in the Auto Skill window, kept between visits: the list's sort and
// filters, and the settings an activity runs with (food, loot, what to do when full, when to stop).
const Steps = require("./Steps.AutoSkill");

const ATTRIBUTE = "auto-skill:options";
const DEFAULTS = {
  skill: null, sort: 0, nearLevel: false, myTask: false, hideLocked: false,
  whenFull: "bank", fullLoot: "bank", eatAt: 50, train: "", stopAfter: 0,
  lootOver: 0, bury: true, scatter: true,
  // The cursor shown for the run's clicks: "fast" follows each click, "natural" gets there first, "off".
  mouse: "fast",
  // The status box folded to one line.
  hudFolded: false,
  // activity id -> item ids the player unticked in its loot
  skip: {},
  // activity id -> the place the player chose for it (a site key); none is the nearest
  where: {},
};
// "Always loot over": a drop worth this much is taken though it is unticked. 0 is off.
const OVER_STEPS = [0, 1000, 5000, 10000, 50000, 100000];

let api = null;

function of(player) {
  let saved = {};
  try {
    saved = JSON.parse(player.getAttribute(ATTRIBUTE) || "{}") ?? {};
  } catch {
    saved = {};
  }
  return { ...DEFAULTS, ...saved };
}

function set(player, key, value) {
  player.setAttribute(ATTRIBUTE, JSON.stringify({ ...of(player), [key]: value }));
}

/** The food in the pack: how many, and what the first of it is called. */
function foodCarried(player) {
  const food = Steps.held(player).filter((item) => Steps.foods().has(item.id));
  return { count: food.reduce((sum, item) => sum + item.amount, 0), name: food.length ? Steps.itemName(food[0].id) : "" };
}

function rarityOf(entry) {
  if (entry.always) return "Always";
  if (!(entry.rarity > 0)) return "Rare";
  const oneIn = Math.round(1 / entry.rarity);
  return oneIn <= 1 ? "Common" : `1 in ${oneIn.toLocaleString("en-GB")}`;
}

/** What the row's monster drops, as the server's drop tables say: [{ id, name, rarity }], commonest first. */
function drops(player, row) {
  const request = { player, npc: null, npcId: row.npcIds?.[0], source: null };
  api.emitCustomEvent("npc-drops:describe", request);
  const table = request.source?.table;
  const seen = new Map();
  for (const entry of [...(table?.entries ?? []), ...(table?.tertiary ?? [])]) {
    if (!Number.isInteger(entry.item_id) || entry.item_id < 0 || seen.has(entry.item_id)) continue;
    seen.set(entry.item_id, { id: entry.item_id, name: entry.name ?? Steps.itemName(entry.item_id), rarity: rarityOf(entry), chance: entry.always ? 2 : entry.rarity ?? 0 });
  }
  return [...seen.values()].sort((a, b) => b.chance - a.chance);
}

const skipped = (player, row) => new Set(of(player).skip[row.id] ?? []);

function toggleDrop(player, row, itemId) {
  const now = skipped(player, row);
  if (!now.delete(itemId)) now.add(itemId);
  const skip = { ...of(player).skip, [row.id]: [...now] };
  if (!now.size) delete skip[row.id];
  set(player, "skip", skip);
}

function lootLine(player, row) {
  const all = drops(player, row);
  if (!all.length) return "Takes whatever drops";
  const off = skipped(player, row);
  return `Takes ${all.filter((drop) => !off.has(drop.id)).length} of ${all.length} drops`;
}

const overLabel = (value) => (value > 0 ? `${value / 1000}k` : "Off");

/** The settings a run of this row starts with. */
function settings(player, row) {
  const { whenFull, fullLoot, eatAt, train, stopAfter, lootOver, bury, scatter } = of(player);
  return { whenFull, fullLoot, eatAt, train, stopAfter, lootOver, bury, scatter, skip: skipped(player, row), where: of(player).where[row.id] ?? null };
}

function attach(pluginApi) {
  api = pluginApi;
  api.persistAttribute(ATTRIBUTE, "{}");
}

module.exports = { attach, of, set, foodCarried, drops, skipped, toggleDrop, lootLine, overLabel, OVER_STEPS, settings };
