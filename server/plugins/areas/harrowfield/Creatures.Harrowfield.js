"use strict";

/** What lives around Harrowfield and what it drops: easy by the farms, hard in the hills and among the barrows. */
const S = require("./Shared.Harrowfield");
const { NPC } = S;

/** [creature, wander, ...local tiles] */
const SPAWNS = [
  // the farms
  ["field_hen", 4, [88, 53], [85, 52], [87, 47], [83, 49], [62, 48]], ["field_pig", 5, [70, 40], [73, 43], [76, 39]], ["field_cow", 6, [67, 39], [74, 41], [71, 44]],
  ["field_goose", 5, [106, 49], [107, 46], [107, 52], [105, 35]], ["barn_rat", 3, [53, 47], [56, 48], [58, 45], [55, 46], [58, 108]], ["plague_cockerel", 5, [62, 60], [58, 64], [84, 57], [61, 85]],
  ["town_warden", 4, [86, 108], [91, 108], [111, 98], [110, 94], [62, 98]], ["mossback_boar", 6, [98, 40], [92, 40], [58, 114], [42, 111], [84, 38]],
  // the hollow wood
  ["hedge_witch", 5, [131, 76], [137, 77], [146, 71]], ["idol_toad", 5, [140, 45], [143, 40], [138, 40], [145, 45]], ["shrine_fox", 5, [148, 43], [154, 46], [150, 49]], ["birch_maiden", 5, [151, 57], [155, 64], [149, 66], [153, 72]], ["hollow_stag", 4, [137, 63]],
  // the barrow field
  ["grave_robber", 5, [128, 100], [132, 101], [135, 97], [130, 109], [138, 105]], ["reliquary_raven", 6, [143, 101], [136, 108], [141, 114], [133, 122]], ["gallows_deserter", 5, [138, 109], [144, 108], [142, 119], [137, 124]], ["bone_priest", 5, [150, 110], [152, 113], [146, 116]], ["barrow_ox", 6, [155, 99], [147, 124], [156, 119]],
  // the cold hills
  ["rune_ram", 6, [76, 130], [82, 132], [74, 138], [88, 130]], ["ash_salamander", 5, [58, 137], [64, 144], [69, 147], [72, 142]], ["frost_wolf", 7, [50, 128], [45, 132], [39, 125], [52, 136]], ["menhir_ogre", 5, [98, 152], [108, 150], [94, 144]], ["rime_draugr", 6, [128, 140], [134, 146], [140, 138], [131, 134], [146, 144]], ["war_bear", 6, [42, 146], [49, 151], [38, 140]],
];

/** Drops: `always`, then one of `main` by weight (null is nothing), and `rare` at one in so many. [item, least, most, weight] */
const COINS = 995, BONES = 526, BIG = 532;
const meat = (...always) => ({ always });
const DROPS = {
  field_hen: { always: [BONES, 2138], main: [[314, 5, 15, 3], [1944, 1, 1, 1], [null, 0, 0, 2]] },
  field_pig: meat(BONES, 2132), field_cow: meat(BONES, 2132, 1739), barn_rat: meat(BONES, 2134),
  field_goose: { always: [BONES, 2138], main: [[314, 10, 30, 4], [1944, 1, 1, 2]] },
  plague_cockerel: { always: [BONES, 2138], main: [[314, 10, 25, 3], [COINS, 5, 30, 3], [558, 5, 15, 2], [221, 1, 1, 1]] },
  town_warden: { always: [BONES], main: [[COINS, 20, 90, 6], [2309, 1, 1, 2], [1917, 1, 1, 2], [1203, 1, 1, 1], [1153, 1, 1, 1], [554, 10, 25, 2]] },
  skep_keeper: { always: [BONES], main: [[COINS, 10, 50, 4], [1935, 1, 1, 1]] },
  mossback_boar: { always: [BONES, 2132], main: [[COINS, 10, 60, 4], [5291, 1, 1, 1], [1951, 1, 2, 2], [null, 0, 0, 2]] },
  grave_robber: { always: [BONES], main: [[COINS, 15, 100, 6], [1623, 1, 1, 1], [952, 1, 1, 2], [558, 8, 20, 2], [1637, 1, 1, 1]] },
  reliquary_raven: { always: [BONES], main: [[314, 5, 20, 4], [COINS, 10, 80, 3], [1635, 1, 1, 1], [1623, 1, 1, 1]] },
  rune_ram: { always: [BONES, 1737], main: [[1436, 5, 15, 4], [559, 10, 30, 2], [557, 10, 30, 2], [561, 2, 5, 1]] },
  hedge_witch: { always: [BONES], main: [[561, 2, 6, 3], [562, 4, 10, 3], [221, 1, 3, 2], [5291, 1, 2, 2], [199, 1, 1, 3], [COINS, 20, 120, 3]] },
  idol_toad: { always: [BONES, 2152], main: [[COINS, 30, 150, 4], [199, 1, 1, 2], [555, 15, 40, 3], [1621, 1, 1, 1]] },
  frost_wolf: { always: [2859], main: [[COINS, 20, 120, 3], [555, 15, 40, 2], [null, 0, 0, 3]] },
  gallows_deserter: { always: [BONES], main: [[COINS, 50, 220, 5], [1323, 1, 1, 1], [1153, 1, 1, 1], [560, 2, 6, 2], [954, 1, 1, 2], [1621, 1, 1, 1]] },
  shrine_fox: { always: [BONES], main: [[554, 30, 80, 4], [560, 3, 8, 3], [COINS, 60, 250, 3], [1619, 1, 1, 1]] },
  ash_salamander: { always: [BONES, 592], main: [[554, 40, 90, 4], [453, 2, 6, 4], [440, 2, 6, 3], [1619, 1, 1, 1]] },
  birch_maiden: { always: [1511], main: [[1521, 2, 6, 4], [5312, 1, 1, 1], [561, 5, 14, 4], [205, 1, 1, 2], [5295, 1, 1, 0.3], [COINS, 80, 320, 3]] },
  bone_priest: { always: [BONES], main: [[560, 6, 16, 4], [565, 2, 8, 2], [532, 1, 3, 3], [207, 1, 1, 1], [COINS, 100, 450, 4], [1619, 1, 1, 1]] },
  barrow_ox: { always: [BIG, 1739], main: [[COINS, 120, 500, 4], [1351, 1, 1, 1], [453, 4, 10, 3], [1121, 1, 1, 0.5]] },
  rime_draugr: { always: [BONES], main: [[555, 60, 140, 4], [560, 8, 20, 3], [565, 4, 10, 2], [COINS, 150, 700, 4], [1371, 1, 1, 1], [1161, 1, 1, 1], [1303, 1, 1, 0.1]] },
  menhir_ogre: { always: [BIG], main: [[COINS, 200, 900, 5], [561, 10, 25, 3], [5295, 1, 1, 0.5], [1617, 1, 1, 0.6], [447, 2, 5, 3], [1319, 1, 1, 0.1]] },
  war_bear: { always: [BIG, 2136, 948], main: [[COINS, 250, 1000, 5], [565, 6, 18, 3], [1617, 1, 1, 0.8], [1373, 1, 1, 0.3], [2361, 1, 3, 2]] },
  hollow_stag: { always: [BIG], main: [[COINS, 5000, 20000, 4], [561, 80, 200, 3], [5295, 1, 3, 2], [5300, 1, 1, 1], [1514, 30, 80, 2], [1618, 3, 8, 2]], rare: [[40, 2577], [80, 6739]] },
  harvest_king: { always: [BIG, 1947], main: [[COINS, 8000, 30000, 4], [1948, 40, 120, 2], [560, 100, 250, 3], [565, 80, 180, 3], [5295, 2, 4, 2], [5321, 5, 15, 2], [5300, 1, 2, 1], [1514, 40, 100, 2], [1276, 1, 1, 1]], rare: [[12, 1959], [25, 13646], [25, 13642], [25, 13640], [25, 13644], [64, 1419]] },
};

function roll(table) {
  const out = (table.always ?? []).map((itemId) => ({ itemId, amount: 1, noted: false }));
  if (table.main) {
    let left = Math.random() * table.main.reduce((n, row) => n + row[3], 0);
    const row = table.main.find((r) => (left -= r[3]) < 0) ?? table.main[0];
    if (row[0] !== null) out.push({ itemId: row[0], amount: S.random(row[1], row[2]), noted: false });
  }
  for (const [chance, itemId] of table.rare ?? []) if (Math.random() < 1 / chance) out.push({ itemId, amount: 1, noted: false });
  return out;
}
const TABLES = new Map(Object.entries(DROPS).map(([key, table]) => [NPC[key], table]));
function addDrops({ npcId, drops }) { const table = TABLES.get(npcId); if (table) drops.push(...roll(table)); }

function spawn() { for (const [key, wanderRadius, ...tiles] of SPAWNS) for (const [x, y] of tiles) S.api().spawnNpc({ id: NPC[key], ...S.world(x, y), wanderRadius }); }

module.exports = { SPAWNS, DROPS, roll, addDrops, spawn };
