"use strict";
// What lies under Asterfell, a map square each: the Hollow with its five puzzles, the elder's vigil, and the bowl of the star.
const fs = require("node:fs"), path = require("node:path"), { createMap, noise } = require("./map.cjs");
const N = 64, listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const FLOOR = 16, SHADE = 102, SLAB = 144, FLAGS = 324, SETTS = 171, PALE = 122, DARK = 126;
const BASES = { hollow: { x: 1024, y: 5888 }, cradle: { x: 1152, y: 5888 }, vigil: { x: 1280, y: 5888 } };
const open = (map) => { map.flags.fill(1); return { ...map, put: (name, ...rest) => PIECES[name] && map.put(name, ...rest), all(list) { for (const [n, x, y, r, o] of list) if (PIECES[n]) map.put(n, x, y, r ?? 0, o); else console.log("no piece", n); },
  floor(x0, y0, x1, y1, id) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = map.i(x, y); map.overlay[k] = typeof id === "function" ? id(x, y) : id; map.flags[k] = 0; map.used[k] &= ~3; } },
  paint(x0, y0, x1, y1, id) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) map.overlay[map.i(x, y)] = id; } }; };

// ---------------------------------------------------------------- the Hollow
/** room: x0, y0, x1, y1. Doors go through two rows (north) or two columns (west, east) of rock. */
const ROOMS = { threshold: [26, 3, 37, 12], shadows: [22, 15, 41, 30], bowls: [3, 15, 19, 30], echo: [3, 33, 19, 46], gallery: [22, 33, 41, 48], lens: [44, 30, 60, 48], landing: [44, 15, 60, 27] };
/** name: [piece, south-west tile, rot, the tile before it, the tile beyond]. Named after the room that has to be solved. */
const DOORS = { shadows: ["hdoor_eye", 20, 27, 1, [22, 28], [19, 28]], bowls: ["hdoor_drop", 10, 31, 0, [11, 30], [11, 33]], echo: ["hdoor_echo", 20, 39, 1, [19, 40], [22, 40]], gallery: ["hdoor_lamp", 42, 39, 1, [41, 40], [44, 40]], lens: ["hdoor_lens", 51, 28, 0, [52, 30], [52, 27]], vigil: ["hdoor_star", 51, 13, 0, [52, 15], [52, 12]] };
const PASSAGES = [[30, 13, 32, 14], [20, 27, 21, 29], [10, 31, 12, 32], [20, 39, 21, 41], [42, 39, 43, 41], [51, 28, 53, 29], [51, 13, 53, 14]];
/** Middles of the 3x3 shadows that come and go: two sets, turn about. SAFE is always dark. */
const SWING = [[[29, 19], [38, 23], [30, 27], [24, 22]], [[34, 20], [35, 27], [26, 24], [39, 18]]], SAFE = [[28, 15, 34, 16], [22, 27, 25, 30]];
const BOWLS = { blade: [6, 28], arrow: [4, 22], flame: [6, 16] }, ECHOES = [[11, 44], [15, 41], [13, 36], [9, 36], [7, 41]], VEIN = [24, 47], LAMPS = [[38, 35], [39, 46], [30, 35]], LENS = [51, 38], SEALS = { root: [46, 47], slab: [57, 47], basin: [58, 33] };
const hollow = open(createMap({ N, BASE: BASES.hollow, PIECES, KITS: { hol: { door: "hol_plain", window: ["hol_vein", "hol_plain", "hol_shard", "hol_plain", "hol_lamp"], plain: ["hol_plain", "hol_rough", "hol_plain"] } }, seed: 51, land: () => FLOOR }));
function gapsOf([x0, y0, x1, y1]) {
  const out = [];
  for (const [a, b, c, d] of PASSAGES) {
    if (b === y1 + 1 && a >= x0 && c <= x1) for (let x = a; x <= c; x++) out.push(`n${x - x0}`); if (d === y0 - 1 && a >= x0 && c <= x1) for (let x = a; x <= c; x++) out.push(`s${x - x0}`);
    if (a === x1 + 1 && b >= y0 && d <= y1) for (let y = b; y <= d; y++) out.push(`e${y - y0}`); if (c === x0 - 1 && b >= y0 && d <= y1) for (let y = b; y <= d; y++) out.push(`w${y - y0}`);
  }
  return out;
}
const rough = (x, y) => (noise(x, y, 4, 91) > .1 ? SLAB : FLAGS);
if (PIECES.hol_plain) {
  for (const [name, r] of Object.entries(ROOMS)) { hollow.house("hol", r[0], r[1], r[2] - r[0] + 1, r[3] - r[1] + 1, [], null, 0, { h: FLOOR, pad: 0, gaps: gapsOf(r) }); hollow.floor(...r, name === "gallery" ? (x, y) => ((x + y) & 1 ? SLAB : 138) : rough); }
  for (const p of PASSAGES) hollow.floor(...p, SLAB);
  for (const s of SAFE) hollow.paint(...s, SHADE); hollow.paint(44, 15, 60, 16, SETTS);
  for (const [piece, x, y, r] of Object.values(DOORS)) hollow.put(piece, x, y, r);
  hollow.all([["hstairs", 30, 3, 2], ["scratches", 27, 12], ["drawing", 35, 6], ["candles", 34, 11], ["hpillar", 27, 8], ["hpillar", 36, 9], ["starshards", 26, 5], ["crates", 37, 3], ["kneeler", 34, 5]]);
  hollow.all([["shutter", 23, 30], ["bigshard", 40, 29], ["starshards", 22, 17], ["starshards", 40, 15], ["starshards", 34, 30]]);
  hollow.all([["bowl_blade", ...BOWLS.blade], ["bowl_arrow", ...BOWLS.arrow, 3], ["bowl_flame", ...BOWLS.flame, 2], ["altar", 14, 16, 2], ["candelabrum", 12, 16], ["candelabrum", 18, 16], ["hpillar", 12, 21], ["hpillar", 12, 26], ["kneeler", 14, 19], ["kneeler", 16, 19], ["scratches", 17, 30]]);
  ECHOES.forEach(([x, y]) => hollow.put("echo_cold", x, y)); hollow.all([["starshards", 3, 33], ["starshards", 18, 45], ["bigshard", 3, 45], ["hpillar", 18, 34]]);
  hollow.put("starvein", ...VEIN); LAMPS.forEach(([x, y]) => hollow.put("hlamp_cold", x, y)); hollow.all([["hpillar", 28, 41], ["hpillar", 35, 41], ["rubble", 23, 34], ["drawing", 40, 38], ["sacks", 22, 36]]);
  hollow.put("greatlens", ...LENS); hollow.all([["root_dry", ...SEALS.root], ["slab_whole", ...SEALS.slab], ["basin_dry", ...SEALS.basin, 1], ["hpillar", 47, 34], ["hpillar", 47, 43], ["hpillar", 57, 43], ["candles", 45, 31], ["books", 45, 36, 1], ["books", 45, 35, 1]]);
  hollow.all([["lift", 58, 25], ["desk", 45, 26], ["chair", 45, 25, 2], ["books", 48, 27], ["candelabrum", 47, 27], ["bed", 44, 21], ["chains", 51, 20, 0, { loose: true }], ["candelabrum", 49, 15], ["candelabrum", 55, 15], ["pillarstone", 47, 16], ["pillarstone", 57, 16], ["kneeler", 50, 17], ["kneeler", 54, 17], ["hpillar", 47, 20], ["hpillar", 57, 20], ["shelves", 60, 19, 1]]);
}

// ---------------------------------------------------------------- the vigil: a round hall, four veils in it, and a hole in the roof
const HALL = [18, 16, 45, 43], HALL_MIDDLE = [32, 30], ROUND = 14.2, VEILS = [[23, 22], [38, 22], [23, 36], [38, 36]];
const vigil = open(createMap({ N, BASE: BASES.vigil, PIECES, KITS: {}, seed: 52, land: () => FLOOR }));
/** A room of any shape: floor where `inside`, and a wall on every edge of it. */
function shaped(map, [x0, y0, x1, y1], inside, id, wall) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) map.floor(x, y, x, y, id(x, y));
  // one wall to a tile: the second at a corner stands on the tile outside, looking back in
  let n = 0; const taken = new Set(), stand = (x, y, rot) => { if (taken.has(`${x},${y}`)) return false; taken.add(`${x},${y}`); map.wall(wall(n++, x, y), x, y, rot); return true; };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) for (const [dx, dy, rot] of [[-1, 0, 0], [0, 1, 1], [1, 0, 2], [0, -1, 3]]) if (!inside(x + dx, y + dy) && !stand(x, y, rot) && !stand(x + dx, y + dy, (rot + 2) & 3)) console.log("no wall at", x, y, rot);
}
if (PIECES.vig_plain) {
  const r = (x, y) => Math.hypot(x + .5 - HALL_MIDDLE[0], y + .5 - HALL_MIDDLE[1]), dark = (x, y) => VEILS.some(([a, b]) => x >= a && x < a + 4 && y >= b && y < b + 4);
  shaped(vigil, HALL, (x, y) => r(x, y) < ROUND, (x, y) => { const X = x + .5 - HALL_MIDDLE[0], Y = y + .5 - HALL_MIDDLE[1], a = Math.atan2(X, Y) * 4 / Math.PI; return dark(x, y) ? SHADE : r(x, y) < 3 ? PALE : r(x, y) < 10 && Math.abs(a - Math.round(a)) < .30 * (1 - r(x, y) / 12) ? 79 : r(x, y) > 11 && r(x, y) < 12.4 ? SETTS : FLAGS; }, (n) => ["vig_plain", "vig_pier", "vig_plain", "vig_window", "vig_plain", "vig_banner"][n % 6]);
  for (const [x, y] of VEILS) vigil.put("veil_wide", x, y, 0, { loose: true }); vigil.floor(31, 14, 33, 15, SETTS);
  vigil.put("hdoor_star", 31, 17, 0, { loose: true }); vigil.all([["chime", 31, 42], ["candelabrum", 29, 42], ["candelabrum", 35, 42], ["books", 27, 41], ["books", 37, 41], ["candelabrum", 20, 25], ["candelabrum", 44, 25], ["candelabrum", 20, 35], ["candelabrum", 44, 35]]);
}

// ---------------------------------------------------------------- the star's bowl, open to the sky
const BOWL = [14, 12, 49, 47], BOWL_MIDDLE = [32, 30], WIDE = 16.4, LEDGES = [[21, 26], [41, 26], [25, 38], [37, 38], [31, 18]];
const cradle = open(createMap({ N, BASE: BASES.cradle, PIECES, KITS: {}, seed: 53, land: (x, y) => FLOOR + Math.max(0, Math.min(160, (Math.hypot(x - BOWL_MIDDLE[0], y - BOWL_MIDDLE[1]) - WIDE - 1.5) * 9)) }));
if (PIECES.cra_plain) {
  const r = (x, y) => Math.hypot(x + .5 - BOWL_MIDDLE[0], y + .5 - BOWL_MIDDLE[1]) + .7 * noise(x, y, 6, 77), dark = (x, y) => LEDGES.some(([a, b]) => Math.abs(x - a) <= 1 && Math.abs(y - b) <= 1);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cradle.under[cradle.i(x, y)] = noise(x, y, 5, 78) > 0 ? 43 : 23;
  shaped(cradle, BOWL, (x, y) => r(x, y) < WIDE, (x, y) => (dark(x, y) ? SHADE : r(x, y) < 4 ? PALE : noise(x, y, 4, 79) > .25 ? 138 : noise(x, y, 3, 80) > .3 ? SLAB : 0), (n) => ["cra_plain", "cra_tall", "cra_shard", "cra_plain", "cra_tall"][n % 5]);
  for (const [x, y] of [[21, 20], [43, 21], [20, 34], [44, 35], [28, 45], [37, 45]]) cradle.put("craterglow", x, y, 0, { loose: true });
  cradle.put("hstairs", 31, 14, 2, { loose: true });
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + .2, x = Math.round(32 + 21 * Math.sin(a)), y = Math.round(30 + 21 * Math.cos(a)); cradle.put(["bigshard", "crag", "spire"][k % 3], x - 1, y - 1, k & 3, { loose: true }); }
}
const PLACE = { hollow: { rooms: ROOMS, doors: DOORS, swing: SWING, safe: SAFE, bowls: BOWLS, echoes: ECHOES, vein: VEIN, lamps: LAMPS, lens: LENS, seals: SEALS, lift: [58, 25] }, vigil: { floor: HALL, middle: HALL_MIDDLE, veils: VEILS }, cradle: { floor: BOWL, middle: BOWL_MIDDLE, ledges: LEDGES } };
module.exports = { BASES, PLACE, maps: [hollow, vigil, cradle], hollow, vigil, cradle };
if (require.main === module) for (const [n, m] of Object.entries({ hollow, vigil, cradle })) console.log(n, m.locs.length, "placed", m.problems.join("\n") || "no problems");
