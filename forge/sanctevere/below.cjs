"use strict";
// What lies under Sanctevere, a map square each: the undercroft with its five rooms and the cell, Ansgar's chapel, and the First's hall.
const fs = require("node:fs"), path = require("node:path"), { createMap, noise } = require("./map.cjs");
const N = 64, listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const FLOOR = 16, SHADE = 102, SLAB = 144, FLAGS = 340, SETTS = 171, MARBLE = 197, DARK = 126, PALE = 196, GOLDEN = 75, CARPET = 381;
const BASES = { under: { x: 1408, y: 5888 }, chapel: { x: 1536, y: 5888 }, hall: { x: 1408, y: 5760 } };
const open = (map) => { map.flags.fill(1); return { ...map, put: (name, ...rest) => PIECES[name] && map.put(name, ...rest), all(list) { for (const [n, x, y, r, o] of list) if (PIECES[n]) map.put(n, x, y, r ?? 0, o); else console.log("no piece", n); },
  floor(x0, y0, x1, y1, id) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = map.i(x, y); map.overlay[k] = typeof id === "function" ? id(x, y) : id; map.flags[k] = 0; map.used[k] &= ~3; } } }; };

// ---------------------------------------------------------------- the undercroft
/** room: x0, y0, x1, y1. Doors go through two rows (north) or two columns (west, east) of rock. */
const ROOMS = { crypts: [24, 3, 41, 20], bones: [3, 3, 21, 25], cells: [3, 28, 21, 51], works: [24, 30, 44, 51], laboratory: [47, 31, 61, 48], landing: [47, 9, 61, 28], cell: [25, 55, 31, 60] };
/** name: [piece, south-west tile, rot, the tile before it, the tile beyond]. Named after the room that has to be solved. */
const DOORS = { crypts: ["gate_tombs", 22, 9, 1, [24, 10], [21, 10]], bones: ["gate_bone", 11, 26, 0, [12, 25], [12, 28]], cells: ["gate_iron", 22, 45, 1, [21, 46], [24, 46]], works: ["gate_brass", 45, 38, 1, [44, 39], [47, 39]], laboratory: ["gate_ring", 53, 29, 0, [54, 31], [54, 28]], chapel: ["gate_ring", 53, 7, 0, [54, 9], [54, 6]] };
const PASSAGES = [[22, 9, 23, 11], [11, 26, 13, 27], [22, 45, 23, 47], [45, 38, 46, 40], [53, 29, 55, 30], [53, 7, 55, 8]];
/** The seven tombs of the crypts, and whose they are: the number is the order they reigned in. */
const TOMBS = [[26, 15, 3], [30, 15, 0], [34, 15, 5], [38, 15, 1], [26, 9, 6], [38, 9, 2], [34, 9, 4]];
/** Tiles strewn with bones: nobody walks on them without being heard. */
const STREWN = []; for (const [x0, y0, x1, y1] of [[17, 13, 21, 14], [10, 6, 11, 12], [3, 14, 7, 15], [12, 17, 13, 21], [15, 21, 18, 22], [5, 19, 6, 23], [14, 7, 16, 8]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) STREWN.push([x, y]);
const LISTENERS = [[[15, 4], [15, 11], [19, 11], [19, 4]], [[4, 5], [8, 5], [8, 12], [4, 12]], [[8, 17], [20, 17], [20, 19], [8, 19]]], DISH = [4, 24];
/** Where the turnkeys go, round and round, and the hook their keys are on. */
const TURNKEYS = [[[8, 31], [8, 48], [11, 48], [11, 31]], [[17, 48], [17, 31], [14, 31], [14, 48]]], HOOK = [9, 51], NOOKS = [[3, 35], [3, 41], [3, 47], [21, 36], [21, 41]];
const VALVES = [[26, 34], [33, 32], [42, 34]], GAUGE = [33, 50], JARS = { salt: [48, 46], silver: [60, 46], oil: [48, 33], ash: [60, 33] }, ALEMBIC = [53, 40];
const under = open(createMap({ N, BASE: BASES.under, PIECES, KITS: Object.fromEntries(Object.entries({ crypts: ["crypt_plain", ["crypt_niche", "crypt_sign", "crypt_niche"], ["crypt_pier", "crypt_plain"]], bones: ["oss_plain", ["oss_skulls"], ["oss_plain", "oss_plain"]], cells: ["cell_plain", ["cell_torch", "cell_ring"], ["cell_plain", "cell_plain", "cell_ring"]], works: ["works_plain", ["works_pipe", "works_glass", "works_pipe"], ["works_plain", "works_pipe"]], laboratory: ["lab_plain", ["lab_jars", "lab_chart"], ["lab_plain", "lab_jars"]], landing: ["crypt_plain", ["crypt_sign", "crypt_niche"], ["crypt_plain", "crypt_pier"]], cell: ["cell_plain", ["cell_ring"], ["cell_plain"]] }).map(([k, [door, window, plain]]) => [k, { door, window, plain }])), seed: 61, land: () => FLOOR }));
function gapsOf([x0, y0, x1, y1]) {
  const out = [];
  for (const [a, b, c, d] of PASSAGES) {
    if (b === y1 + 1 && a >= x0 && c <= x1) for (let x = a; x <= c; x++) out.push(`n${x - x0}`); if (d === y0 - 1 && a >= x0 && c <= x1) for (let x = a; x <= c; x++) out.push(`s${x - x0}`);
    if (a === x1 + 1 && b >= y0 && d <= y1) for (let y = b; y <= d; y++) out.push(`e${y - y0}`); if (c === x0 - 1 && b >= y0 && d <= y1) for (let y = b; y <= d; y++) out.push(`w${y - y0}`);
  }
  return out;
}
const chess = (x, y) => (x + y) & 1 ? MARBLE : SLAB, rough = (x, y) => noise(x, y, 4, 91) > .1 ? SLAB : FLAGS, GROUND = { crypts: chess, landing: chess, bones: (x, y) => noise(x, y, 3, 92) > .2 ? FLAGS : SLAB, cells: () => SETTS, works: (x, y) => (x * 2 + y) % 5 ? FLAGS : DARK, laboratory: (x, y) => (x + y) & 1 ? SLAB : FLAGS, cell: () => SETTS };
if (PIECES.crypt_plain) {
  for (const [name, r] of Object.entries(ROOMS)) { under.house(name, r[0], r[1], r[2] - r[0] + 1, r[3] - r[1] + 1, [], null, 0, { h: FLOOR, pad: 0, gaps: gapsOf(r) }); under.floor(...r, GROUND[name]); }
  for (const p of PASSAGES) under.floor(...p, SLAB);
  for (const [piece, x, y, r] of Object.values(DOORS)) under.put(piece, x, y, r);
  under.all([["upstairs", 31, 3, 2], ...TOMBS.map(([x, y]) => ["tomb", x, y]), ["statue_pray", 29, 12], ["statue_bless", 36, 12], ["candelabrum", 24, 20], ["candelabrum", 41, 20], ["candelabrum", 24, 3], ["candelabrum", 41, 3], ["altar", 32, 20], ["ledger", 27, 4, 2], ["bench", 38, 4], ["lilies", 29, 15], ["lilies", 33, 16], ["lilies", 37, 15]]);
  under.all([...STREWN.map(([x, y], k) => ["bones", x, y, k & 3]), ["singlebowl", ...DISH], ["bonepillar", 9, 8], ["bonepillar", 13, 4], ["bonepillar", 17, 9], ["bonepillar", 10, 15], ["bonepillar", 15, 19], ["bonepillar", 7, 21], ["bonepillar", 20, 24], ["candles", 21, 8], ["candles", 21, 12], ["lanternpost", 3, 3], ["lanternpost", 15, 25], ["lanternpost", 3, 17]]);
  // the cells: a row of them down either side, some with their doors standing open for somebody to hide in
  for (const y of [34, 37, 40, 43, 46, 49]) { under.put("cell_stub", 3, y, 1); under.wall("cell_plain", 4, y, 1); under.wall("cell_plain", 5, y, 1); } for (const y of [35, 38, 41, 44, 47, 50]) for (const [d, x] of [[0, 5], [1, 5]]) if (!(d === 1 && [35, 41, 47].includes(y))) under.wall(d === 1 && y !== 50 ? "barsdoor" : "bars", x, y + d, 2);
  for (const y of [34, 39, 44]) { for (const x of [19, 20]) under.wall("cell_plain", x, y, 1); under.put("cell_stub", 21, y, 1); } for (const y of [35, 36, 37, 38, 40, 41, 42, 43]) if (y !== 36 && y !== 41) under.wall(y === 38 || y === 43 ? "barsdoor" : "bars", 19, y, 0);
  under.all([["strawbed", 3, 38], ["strawbed", 3, 44], ["strawbed", 3, 50], ["keyhook", ...HOOK], ["table", 18, 29], ["chair", 18, 28, 0], ["barrel", 21, 28], ["lanternpost", 6, 29], ["lanternpost", 7, 51], ["lanternpost", 18, 51], ["crates", 20, 49], ["sacks", 9, 39], ["crates", 12, 36], ["barrel", 13, 43], ["shoes", 13, 51], ["clothes", 16, 51]]);
  under.all([["vat", 28, 36], ["vat", 37, 36], ["vat", 28, 43], ["vat", 37, 43], ["valve", ...VALVES[0]], ["valve", ...VALVES[1]], ["valve", ...VALVES[2]], ["gauge", ...GAUGE], ["bellows", 25, 49], ["frame", 33, 37], ["frame", 33, 43], ["shoes", 27, 30, 2], ["shoes", 30, 30, 2], ["clothes", 37, 30, 2], ["clothes", 40, 30, 2], ["shoes", 40, 51], ["lanternpost", 24, 30], ["lanternpost", 44, 51], ["cart", 41, 47], ["desk", 24, 40, 1]]);
  under.all([["alembic", ...ALEMBIC], ...Object.entries(JARS).map(([k, [x, y]]) => [`jar_${k}`, x, y]), ["lectern", 51, 47], ["lectern", 57, 47], ["desk", 57, 32, 2], ["maskstand", 49, 48], ["maskstand", 53, 48], ["maskstand", 55, 48], ["maskstand", 59, 48], ["maskstand", 47, 43], ["maskstand", 47, 35], ["column", 60, 41], ["column", 60, 37], ["frame", 50, 35, 0], ["books", 51, 31, 2], ["candelabrum", 61, 48], ["candelabrum", 47, 31], ["candelabrum", 61, 31]]);
  under.all([["upstairs", 58, 25, 0], ["ledger", 50, 27], ["statue_bless", 49, 20], ["statue_bless", 59, 20], ["statue_pray", 49, 14], ["statue_pray", 59, 14], ["bench", 51, 17, 1], ["bench", 58, 17, 1], ["candelabrum", 51, 10], ["candelabrum", 57, 10], ["bed", 47, 24], ["desk", 48, 28], ["candelabrum", 47, 9], ["candelabrum", 61, 9], ["lilies", 48, 20], ["lilies", 60, 20], ["lilies", 48, 14], ["lilies", 60, 14]]);
  under.all([["strawbed", 25, 59], ["cellmarks", 28, 60], ["loosewall", 31, 58, 1], ["lanternpost", 31, 55]]);
}

/** A room of any shape: floor where `inside`, and a wall on every edge of it. */
function shaped(map, [x0, y0, x1, y1], inside, id, wall) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) map.floor(x, y, x, y, id(x, y));
  let n = 0; const taken = new Set(), stand = (x, y, rot) => { if (taken.has(`${x},${y}`)) return false; taken.add(`${x},${y}`); map.wall(wall(n++, x, y), x, y, rot); return true; };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) for (const [dx, dy, rot] of [[-1, 0, 0], [0, 1, 1], [1, 0, 2], [0, -1, 3]]) if (!inside(x + dx, y + dy) && !stand(x, y, rot) && !stand(x + dx, y + dy, (rot + 2) & 3)) console.log("no wall at", x, y, rot);
}
// ---------------------------------------------------------------- Ansgar's chapel: long and white, four pillars, the ring let into its floor
const CHAPEL = [19, 14, 44, 45], CHAPEL_MIDDLE = [32, 30], PILLARS = [[24, 22], [38, 22], [24, 36], [38, 36]];
const chapel = open(createMap({ N, BASE: BASES.chapel, PIECES, KITS: {}, seed: 62, land: () => FLOOR }));
if (PIECES.crypt_plain) {
  const r = (x, y) => Math.hypot(x + .5 - CHAPEL_MIDDLE[0], y + .5 - CHAPEL_MIDDLE[1]), inside = (x, y) => x >= 19 && x <= 44 && y >= 17 && y <= 43 && Math.abs(x + .5 - 32) + Math.abs(y + .5 - 30) < 22 || (Math.abs(x - 31.5) < 4 && y >= 14 && y <= 45);
  shaped(chapel, CHAPEL, inside, (x, y) => { const d = r(x, y); return d > 7 && d < 8.4 ? GOLDEN : d < 7 ? PALE : Math.abs(x - 31.5) < 1.6 ? CARPET : chess(x, y); }, (n) => ["cath_window", "cath_plain", "cath_pier", "cath_plain"][n % 4]);
  for (const [x, y] of PILLARS) chapel.put("navepillar", x, y, 0, { loose: true }); chapel.put("gate_ring", 31, 14, 0, { loose: true });
  chapel.all([["highaltar", 30, 44], ["candelabrum", 28, 43], ["candelabrum", 35, 43], ["candelabrum", 20, 27], ["candelabrum", 43, 27], ["candelabrum", 20, 33], ["candelabrum", 43, 33], ["statue_pray", 21, 21], ["statue_pray", 42, 21], ["statue_bless", 21, 39], ["statue_bless", 42, 39]].map((l) => [...l.slice(0, 3), l[3] ?? 0, { loose: true }]));
}
// ---------------------------------------------------------------- the First's hall: round, and as big as the crossing overhead
const HALL = [14, 13, 49, 48], HALL_MIDDLE = [32, 30], WIDE = 16.2, POSTS = [[21, 25], [42, 25], [21, 35], [42, 35], [27, 41], [36, 41]];
const hall = open(createMap({ N, BASE: BASES.hall, PIECES, KITS: {}, seed: 63, land: () => FLOOR }));
if (PIECES.hall_plain) {
  const r = (x, y) => Math.hypot(x + .5 - HALL_MIDDLE[0], y + .5 - HALL_MIDDLE[1]);
  shaped(hall, HALL, (x, y) => r(x, y) < WIDE, (x, y) => { const d = r(x, y), a = Math.atan2(x + .5 - 32, y + .5 - 30) * 6 / Math.PI; return d < 2.6 ? GOLDEN : d < 4 ? DARK : d > 12.2 && d < 13.4 ? GOLDEN : d > 4 && d < 12.2 && Math.abs(a - Math.round(a)) < .16 ? DARK : chess(x, y); }, (n) => ["hall_plain", "hall_pier", "hall_mask", "hall_pier", "hall_banner", "hall_pier"][n % 6]);
  hall.all([["firstseat", 30, 43], ["upstairs", 31, 14, 2], ["candelabrum", 28, 44], ["candelabrum", 36, 44], ["maskstand", 25, 44], ["maskstand", 39, 44], ["column", 17, 29], ["column", 46, 29], ["candelabrum", 19, 22], ["candelabrum", 44, 22], ["candelabrum", 19, 38], ["candelabrum", 44, 38]].map((l) => [...l.slice(0, 3), l[3] ?? 0, { loose: true }]));
}
const PLACE = { under: { rooms: ROOMS, doors: DOORS, tombs: TOMBS, strewn: STREWN, listeners: LISTENERS, dish: DISH, turnkeys: TURNKEYS, hook: HOOK, nooks: NOOKS, valves: VALVES, gauge: GAUGE, jars: JARS, alembic: ALEMBIC }, chapel: { floor: CHAPEL, middle: CHAPEL_MIDDLE, pillars: PILLARS }, hall: { floor: HALL, middle: HALL_MIDDLE } };
/** What stands where: for the map of a room as letters (node below.cjs NAME). */
function draw(map, [x0, y0, x1, y1] = [0, 0, 63, 63]) {
  const no = new Map(); for (const l of map.locs) { const p = PIECES[l.name]; if (l.plane || p.shape !== 10) continue; const [w, d] = map.size(l.name, l.rot); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) no.set(`${l.x + a},${l.y + b}`, p.clip ? l.name[0].toUpperCase() : l.name[0]); }
  const out = []; for (let y = y1; y >= y0; y--) out.push(`${String(y).padStart(2)} ${Array.from({ length: x1 - x0 + 1 }, (_, k) => no.get(`${x0 + k},${y}`) ?? (map.flags[map.i(x0 + k, y)] & 1 ? " " : ".")).join("")}`); return out.join("\n");
}
module.exports = { BASES, PLACE, maps: [under, chapel, hall], under, chapel, hall, draw };
if (require.main === module) for (const [n, m] of Object.entries({ under, chapel, hall })) { console.log(n, m.locs.length, "placed", m.problems.join("\n") || "no problems"); if (process.argv[2] === n) console.log(draw(m)); }
