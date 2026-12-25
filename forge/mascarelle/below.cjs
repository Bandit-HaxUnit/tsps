"use strict";
// Mascarelle's two sets of rooms, a map square each: the sealed Low Quarter under the city, and the Count's ballroom.
const fs = require("node:fs"), path = require("node:path"), { createMap, noise } = require("./map.cjs");
const N = 64, listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const FLOOR = 16, SLAB = 144, BRICKS = 326, WATER = 588, DARK = 126, MARBLE = 340, PALE = 122, RED = 255, GOLD = 79;
const open = (map) => { map.flags.fill(1); return { ...map, put: (name, ...rest) => PIECES[name] && map.put(name, ...rest), all(list) { for (const [n, x, y, r] of list) if (PIECES[n]) map.put(n, x, y, r ?? 0); else console.log("no piece", n); },
  /** Makes a box of floor to stand on. */
  floor(x0, y0, x1, y1, id) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = map.i(x, y); map.overlay[k] = typeof id === "function" ? id(x, y) : id; map.flags[k] = 0; map.used[k] &= ~3; } } }; };

// ---------------------------------------------------------------- the Low Quarter
const BASE = { x: 768, y: 5888 };
/** room: x0, y0, x1, y1. Doors go north through two rows of wall, or east through two columns of nothing. */
const ROOMS = { gate: [26, 3, 37, 12], ward: [22, 15, 37, 30], street: [22, 33, 37, 44], mirrors: [3, 15, 19, 30], smoke: [3, 33, 19, 42], dance: [3, 45, 19, 60], bells: [22, 47, 35, 60], apothecary: [38, 52, 60, 60], landing: [42, 45, 57, 49], lab: [39, 20, 60, 42] };
/** name: [piece, south-west tile, rot, the tile south or west of it, the tile beyond]. */
const DOORS = { mask: ["maskdoor", 30, 13, 0, [31, 12], [31, 15]], mirror: ["mirrordoor", 4, 31, 0, [5, 30], [5, 33]], smoke: ["smokedoor", 15, 43, 0, [16, 42], [16, 45]], dance: ["dancedoor", 20, 57, 1, [19, 58], [22, 58]], bells: ["belldoor", 36, 55, 1, [35, 56], [38, 56]], lab: ["labdoor", 47, 50, 0, [48, 52], [48, 49]], boss: ["labdoor", 49, 43, 0, [50, 45], [50, 42]] };
const PASSAGES = [[30, 13, 32, 14], [30, 31, 32, 32], [20, 22, 21, 24], [4, 31, 6, 32], [15, 43, 17, 44], [20, 57, 21, 59], [36, 55, 37, 57], [47, 50, 49, 51], [49, 43, 51, 44]];
const LANTERN = [4, 17], EYE = [4, 26], MIRRORS = [[11, 17], [11, 22], [16, 22], [16, 26], [16, 17], [6, 22]];
/** Bands of vents across the smoke room (their two columns), and the valve behind them. */
const BANDS = [[6, 7], [9, 10], [12, 13]], VALVE = [18, 41];
/** The dance floor (x0, y0, x1, y1): everything beside it is deep water. */
const DANCE = [8, 49, 14, 55], BELLS = [[24, 58], [26, 58], [28, 58], [30, 58], [32, 58]];
const low = open(createMap({ N, BASE, PIECES, KITS: { low: { door: "low_plain", window: ["low_lamp", "low_plain", "low_pipe", "low_plain", "low_cross"], plain: ["low_plain", "low_crack", "low_plain", "low_plain"] } }, seed: 12, land: () => FLOOR }));
function gapsOf([x0, y0, x1, y1]) {
  const out = [];
  for (const [a, b, c, d] of PASSAGES) {
    if (b === y1 + 1 && a >= x0 && c <= x1) for (let x = a; x <= c; x++) out.push(`n${x - x0}`); if (d === y0 - 1 && a >= x0 && c <= x1) for (let x = a; x <= c; x++) out.push(`s${x - x0}`);
    if (a === x1 + 1 && b >= y0 && d <= y1) for (let y = b; y <= d; y++) out.push(`e${y - y0}`); if (c === x0 - 1 && b >= y0 && d <= y1) for (let y = b; y <= d; y++) out.push(`w${y - y0}`);
  }
  return out;
}
const slabs = (x, y) => (noise(x, y, 4, 71) > .15 ? BRICKS : SLAB);
if (PIECES.low_plain) {
  for (const [name, r] of Object.entries(ROOMS)) { low.house("low", r[0], r[1], r[2] - r[0] + 1, r[3] - r[1] + 1, [], null, 0, { h: FLOOR, pad: 0, gaps: gapsOf(r) }); low.floor(...r, name === "apothecary" || name === "bells" ? BRICKS : slabs); }
  for (const p of PASSAGES) low.floor(...p, SLAB);
  for (const [piece, x, y, r] of Object.values(DOORS)) low.put(piece, x, y, r);
  low.all([["lowstairs", 30, 3, 2], ["maskrack", 27, 11], ["lift", 35, 10], ["puddle", 28, 6], ["candles", 34, 4], ["notice", 34, 12], ["rubble", 26, 3], ["lowpillar", 26, 9], ["barrel", 37, 5], ["cage", 36, 3]]);
  // the ward, where nobody has died for a hundred years
  low.all([["sickbed", 22, 16], ["sickbed", 24, 16], ["sickbed", 26, 16], ["sickbed", 33, 16], ["sickbed", 35, 16], ["sickbed", 37, 16], ["sickbed", 23, 28], ["sickbed", 25, 28], ["sickbed", 34, 28], ["sickbed", 36, 28], ["ledger", 36, 23, 1], ["candles", 30, 19], ["candles", 28, 27], ["candles", 34, 22], ["lowpillar", 26, 22], ["lowpillar", 33, 25], ["barrel", 22, 20], ["crates", 37, 20]]);
  // the drowned street
  low.all([["deadcart", 23, 35], ["deadcart", 34, 41], ["rubble", 26, 42], ["rubble", 35, 34], ["cage", 25, 38], ["cage", 33, 37], ["puddle", 28, 36], ["puddle", 31, 40], ["crates", 22, 43], ["barrel", 37, 38], ["candles", 30, 43], ["lowpillar", 27, 39], ["lowpillar", 33, 34]]);
  // light and mirrors
  low.put("lantern", ...LANTERN); low.put("eye", ...EYE, 1); for (const m of MIRRORS) low.put("turnmirror", ...m); low.all([["rubble", 8, 19], ["puddle", 13, 24], ["candles", 19, 29], ["barrel", 3, 15], ["crates", 19, 16]]);
  // smoke
  for (const band of BANDS) for (const x of band) for (let y = 33; y <= 42; y += 2) low.put("vent", x, y + (x & 1), 0, { loose: true }); low.put("valve", ...VALVE, 0); low.all([["rubble", 18, 33], ["candles", 3, 42]]);
  // the dance floor in its water
  { const [x0, y0, x1, y1] = DANCE; for (let y = y0; y <= y1; y++) for (let x = 3; x <= 19; x++) if (x < x0 || x > x1) { const k = low.i(x, y); low.overlay[k] = WATER; low.flags[k] = 1; } for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) low.put("plate", x, y, 0, { loose: true }); }
  low.all([["musicbox", 5, 47], ["candles", 4, 46], ["candles", 18, 47], ["mirror", 6, 60], ["mirror", 11, 60], ["mirror", 16, 60], ["candles", 9, 60], ["candles", 13, 60], ["rubble", 3, 58]]);
  // bells, and the five jars
  BELLS.forEach(([x, y], k) => low.put(`bell${k}`, x, y)); low.all([["score", 28, 53], ["candles", 23, 48], ["candles", 34, 48], ["lowpillar", 23, 52], ["lowpillar", 34, 52], ["crates", 22, 60], ["pew", 27, 48], ["pew", 30, 48]]);
  low.all([["herb_lily", 42, 60], ["herb_ash", 45, 60], ["herb_wine", 48, 60], ["herb_salt", 51, 60], ["herb_gold", 54, 60], ["alembic", 47, 56], ["desk", 57, 56], ["books", 58, 60], ["books", 59, 60], ["shelves", 39, 60], ["shelves", 40, 60], ["shelves", 60, 60], ["candles", 52, 53], ["sickbed", 40, 53], ["barrel", 60, 53]]);
  low.all([["lift", 55, 47], ["candles", 43, 48], ["candles", 53, 46], ["notice", 45, 48], ["crates", 42, 46], ["deadcart", 42, 47 - 0]].filter(([n]) => n !== "deadcart"));
  // the doctor's laboratory
  low.all([["distill", 39, 40], ["distill", 59, 40], ["distill", 39, 21], ["distill", 59, 21], ["lowpillar", 44, 37], ["lowpillar", 55, 37], ["lowpillar", 44, 25], ["lowpillar", 55, 25], ["sickbed", 48, 20], ["sickbed", 51, 20], ["shelves", 45, 42], ["shelves", 46, 42], ["shelves", 54, 42], ["shelves", 55, 42], ["alembic", 39, 31, 1], ["alembic", 60, 31, 1], ["candles", 47, 42], ["candles", 53, 42], ["candles", 42, 20], ["candles", 57, 20]]);
}

// ---------------------------------------------------------------- the ballroom
/** The floor (x0, y0, x1, y1), its middle, and the columns round it. */
const BALL = [15, 12, 48, 45], MIDDLE = [32, 28], COLUMNS = [[18, 16], [18, 23], [18, 31], [18, 38], [44, 16], [44, 23], [44, 31], [44, 38]];
const hall = open(createMap({ N, BASE: { x: 896, y: 5888 }, PIECES, KITS: { ball: { door: "ball_plain", window: ["ball_window"], plain: ["ball_pier", "ball_plain", "ball_pier"] } }, seed: 13, land: () => FLOOR }));
if (PIECES.ball_plain) {
  const [x0, y0, x1, y1] = BALL, w = x1 - x0 + 1, d = y1 - y0 + 1; hall.house("ball", x0, y0, w, d, [], null, 0, { h: FLOOR, pad: 0, gaps: Array.from({ length: w }, (_, k) => `s${k}`) });
  for (let x = x0; x <= x1; x++) if (x < 30 || x > 32) hall.wall("ball_low", x, y0 - 1, 1);
  hall.floor(...BALL, (x, y) => { const X = x - MIDDLE[0] + .5, Y = y - MIDDLE[1] + .5, r = Math.hypot(X, Y), a = Math.atan2(X, Y) * 6 / Math.PI; return r < 3 ? GOLD : r < 9.4 && Math.abs(a - Math.round(a)) < .36 * (1 - r / 10.5) ? GOLD : r > 11.6 && r < 12.8 ? RED : r > 10.6 && r < 11.6 ? GOLD : Math.abs(X) < 1.6 && Y < 0 ? RED : (x + y) & 1 ? MARBLE : PALE; });
  hall.floor(30, 11, 32, 11, RED); hall.put("balldoor", 30, 10, 0, { loose: true }); for (const c of COLUMNS) hall.put("ball_column", ...c);
  hall.all([["orchestrion", 29, 44], ["sunthrone", 23, 44], ["statue_dance", 37, 44], ["statue_hold", 39, 44], ["candelabrum", 27, 44], ["candelabrum", 35, 44], ["candelabrum", 16, 13], ["candelabrum", 47, 13], ["candelabrum", 16, 44], ["candelabrum", 47, 44], ["urn", 28, 12], ["urn", 34, 12], ["seat", 16, 28, 1], ["seat", 47, 28, 3], ["table", 42, 45], ["table", 44, 45]]);
  for (const [x, y] of [[20, 19], [41, 19], [20, 35], [41, 35]]) hall.put("chandelier", x, y, 0, { loose: true });
}
const PLACE = { rooms: ROOMS, doors: DOORS, lantern: LANTERN, eye: EYE, mirrors: MIRRORS, bands: BANDS, valve: VALVE, dance: DANCE, bells: BELLS, ball: BALL, middle: MIDDLE, columns: COLUMNS };
module.exports = { ...low, hall, PLACE };
if (require.main === module) console.log(low.problems.join("\n") || "low: no problems", "\n", hall.problems.join("\n") || "hall: no problems", low.locs.length, hall.locs.length);
