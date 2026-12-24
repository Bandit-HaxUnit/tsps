"use strict";
// Yulemourne's map: the ground's colours and where every piece stands. ground.cjs has the lie of the land, below.cjs the rooms.
//   node layout.cjs            counts what stands where
const fs = require("node:fs"), path = require("node:path");
const { createMap, noise, dot, outside } = require("./map.cjs"), G = require("./ground.cjs");
const { VILLAGE, ICE, SQUARE, LAKE, ISLET, HALL, WAY } = G, BASE = { x: 640, y: 5248 }, N = 192;
const FROZEN = 150, DEEP = 37, SETTS = 341, FLAGS = 144, TRODDEN = 141, WOOD = 273;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const KITS = {
  log: { door: "log_door", window: ["log_window", "log_window2"], plain: ["log_post", "log_plain", "log_plain2", "log_plain"] },
  stone: { door: "stone_door", window: ["stone_window"], plain: ["stone_plain", "stone_plain2"] },
  barn: { door: "barn_door", window: ["barn_half"], plain: ["barn_plain"] },
};
const map = createMap({ N, BASE, PIECES, KITS, seed: 24, land: G.land });
const { height, i, overlay, under, flags, used, house, fence, road, paint, scatter, free, rng, level } = map;
/** Pieces that have not been modelled yet are left out, so that the map can be looked at while it grows. */
const put = (name, ...rest) => PIECES[name] && map.put(name, ...rest), maybe = (name, ...rest) => PIECES[name] && map.maybe(name, ...rest);
const steep = (x, y) => { const h = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]; return Math.max(...h) - Math.min(...h); };
const middle = (x, y) => (height(x, y) + height(x + 1, y) + height(x, y + 1) + height(x + 1, y + 1)) / 4;
const onIce = (x, y) => Math.hypot((x + .5 - LAKE[0]) / LAKE[2], (y + .5 - LAKE[1]) / LAKE[3]) < 1.3 && steep(x, y) < .6 && Math.abs(middle(x, y) - ICE) < .6;
const mountain = (x, y) => y > G.foot(x) + 1;

// ---------------------------------------------------------------- the ground's colours
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const k = i(x, y), n = noise(x, y, 7, 21), m = noise(x, y, 3, 22), s = steep(x, y);
  let u = n > .25 || m > .6 ? 207 : m < -.45 ? 206 : 203; if (y < 66 && n < .1) u = m > .1 ? 206 : 203;   // floors of one saturation: anything else shows hard edges
  if (s > 9) { u = m > .15 ? 206 : 209; flags[k] |= 1; used[k] |= 2; }
  under[k] = u; if (onIce(x, y)) { overlay[k] = noise(x, y, 5, 23) > .5 ? DEEP : noise(x, y, 4, 25) > .45 ? 108 : FROZEN; used[k] |= 2; }
}
/** A tile beside the path: `far` from its middle, on its left (1) or right (-1) going up. */
function beside(t, far, side) { let l = t * G.LENGTH, k = 0; for (; k + 2 < WAY.length; k++) { const d = Math.hypot(WAY[k + 1][0] - WAY[k][0], WAY[k + 1][1] - WAY[k][1]); if (l <= d) break; l -= d; } const [ax, ay] = WAY[k], [bx, by] = WAY[k + 1], d = Math.hypot(bx - ax, by - ay), u = (bx - ax) / d, v = (by - ay) / d; return [Math.floor(ax + u * l - v * far * side), Math.floor(ay + v * l + u * far * side)]; }
/** The fires on the mountain, from the bottom up (south-west tile of each 2 by 2). */
const BEACONS = [[.10, 1], [.27, 1], [.40, -1], [.52, -1], [.65, -1], [.80, 1], [.93, -1]].map(([t, side]) => beside(t, 3.2, side));
const flatten = ([x, y]) => { const h = Math.round(G.climb(G.way(x + 1, y + 1)[1])); for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) map.raise(x + a, y + b, h); }; BEACONS.forEach(flatten);
function build() {
  // ---------------------------------------------------------------- roads and the square
  road([[92.5, 30], [92.5, 42], [90, 54], [94, 66], [92.5, 78]], 3.4, TRODDEN); road([[92.5, 98], [92.5, 104], [92, 111]], 3.4, TRODDEN); road(WAY, 2.8, TRODDEN);
  road([[100, 92], [112, 98], [111, 102]], 3, TRODDEN); road([[102, 86], [106, 87]], 2.6, TRODDEN); road([[104, 81], [112, 80], [121, 78]], 2.6, TRODDEN); road([[82, 90], [70, 94], [61, 94], [60.5, 97]], 2.8, TRODDEN); road([[70, 94], [58, 92], [51, 86], [51, 82]], 2.6, TRODDEN); road([[90, 54], [76, 52], [60, 52], [50, 50]], 2, TRODDEN); road([[92, 46], [104, 46], [114, 50]], 2, TRODDEN); road([[74, 74], [80, 78], [84, 82]], 2.2, TRODDEN);
  for (let y = 74; y < 104; y++) for (let x = 78; x < 108; x++) { const d = Math.hypot(x + .5 - SQUARE[0], y + .5 - SQUARE[1]) + .6 * noise(x, y, 3, 24); if (d < 11.6) paint(x, y, x, y, Math.abs(d - 9.6) < .6 || Math.abs(d - 5) < .5 ? FLAGS : SETTS); }
  put("great_tree", 89, 85); for (const [n, x, y, r] of [["stall_toys", 82, 93, 0], ["stall_bread", 98, 94, 0], ["stall_furs", 82, 82, 2], ["stall_candles", 100, 82, 2]]) put(n, x, y, r);
  put("giver", 91, 95); put("listboard", 86, 98); put("carol_stand", 91, 80, 0); put("well", 102, 88); put("signpost", 95, 77); put("arch", 90, 36, 0, { loose: true }); put("nutcracker_statue", 88, 77); put("nutcracker_statue", 96, 100);
  for (const [x, y, r] of [[84, 88, 1], [101, 91, 3], [89, 99, 0], [88, 80, 2], [97, 81, 2], [95, 66, 0], [88, 56, 1], [94, 46, 3], [72, 92, 0], [62, 95, 3], [54, 88, 0], [110, 99, 3], [104, 97, 0], [118, 81, 2], [95, 106, 3], [77, 80, 0], [90, 105, 1], [98, 58, 3]]) put("lamp", x, y, r);
  for (const [x, y, r] of [[90, 74, 0], [90, 70, 0], [90, 101, 0], [77, 93, 1], [105, 94, 1]]) put("garland", x, y, r, { loose: true });
  for (const [x, y, r] of [[86, 90, 1], [98, 86, 3], [94, 82, 2]]) put("bench", x, y, r); for (const [x, y] of [[85, 84], [100, 97], [81, 87], [104, 87]]) put("brazier", x, y); for (const [x, y] of [[80, 85], [98, 78], [74, 80], [110, 95]]) put("snowman", x, y); put("sled", 87, 79, 1); put("sled", 77, 82, 0); put("crates", 81, 96); put("crates", 103, 84); put("barrel", 97, 97); put("barrel", 85, 81);
  // ---------------------------------------------------------------- houses
  house("log", 77, 102, 9, 8, ["s4"], "roof_mayor", WOOD, { h: VILLAGE + 1 }); house("log", 104, 103, 14, 10, ["s6", "s7"], "roof_shop", WOOD, { h: VILLAGE }); house("log", 106, 84, 12, 8, ["w3"], "roof_inn", WOOD, { h: VILLAGE }); house("stone", 100, 68, 9, 7, ["n4"], "roof_bank", FLAGS, { h: VILLAGE });
  house("log", 81, 67, 7, 6, ["n3"], "roof_a", WOOD, { h: VILLAGE }); house("log", 68, 71, 6, 5, ["n3"], "roof_b", WOOD, { h: VILLAGE }); house("log", 69, 81, 6, 7, ["e3"], "roof_c", WOOD, { h: VILLAGE }); house("log", 104, 57, 7, 6, ["w3"], "roof_a", WOOD); house("log", 96, 38, 6, 5, ["w2"], "roof_b", WOOD);
  house("stone", 56, 98, 9, 13, ["s4"], "roof_chapel", FLAGS, { h: VILLAGE }); house("barn", 43, 76, 13, 6, ["n6", "n7"], "roof_stable", WOOD, { h: VILLAGE });
  const all = (list) => { for (const [n, x, y, r] of list) put(n, x, y, r ?? 0); };
  all([["desk", 80, 107], ["books", 77, 109], ["books", 78, 109], ["books", 85, 109], ["rug", 80, 104], ["bed", 85, 106], ["table", 77, 104], ["chair", 81, 108], ["chest", 77, 107, 1]]);                       // the mayor's
  all([["cogs", 105, 112], ["furnace", 108, 111], ["toyshelf", 110, 112], ["toyshelf", 111, 112], ["cogs", 113, 112], ["toyshelf", 117, 112], ["anvil", 107, 110], ["stamper", 105, 107], ["conveyor", 112, 109], ["turntable", 107, 104], ["workbench", 113, 104], ["toyheap", 116, 106], ["toys", 105, 104], ["toys", 112, 106], ["toys", 110, 108], ["toys", 116, 104], ["workbench", 104, 110, 1]]);   // the workshop
  all([["counter", 112, 89], ["counter", 113, 89], ["counter", 114, 89], ["shelves", 112, 91], ["shelves", 113, 91], ["range", 115, 91], ["table", 108, 85], ["chair", 109, 84, 2], ["chair", 108, 86], ["table", 113, 85], ["chair", 114, 86], ["table", 108, 90], ["bed", 117, 84], ["bed", 117, 87], ["barrel", 106, 91]]);                             // the inn
  for (let x = 100; x <= 108; x++) put(x === 100 || x === 108 ? "counter" : "booth", x, 71); all([["chest", 101, 68, 2], ["chest", 103, 68, 2], ["chest", 105, 68, 2], ["books", 107, 68, 2]]);              // the counting house
  all([["range", 81, 72], ["shelves", 87, 72], ["table", 85, 68], ["counter", 82, 69], ["counter", 83, 69], ["shelves", 81, 67, 2], ["barrel", 87, 70]]);                                                        // the bakery
  all([["bed", 68, 72], ["table", 72, 72], ["chair", 72, 73], ["shelves", 68, 75], ["chest", 73, 74, 1]]); all([["cot", 69, 85], ["bed", 69, 82], ["table", 72, 82], ["range", 71, 87], ["toys", 70, 84], ["shelves", 74, 87]]);   // Edda's, Pip's
  all([["bed", 110, 58], ["table", 107, 58], ["range", 107, 62], ["shelves", 110, 62]]); all([["bed", 101, 39], ["table", 98, 39], ["chest", 99, 42], ["barrel", 101, 42]]);
  for (const y of [100, 102, 104, 106]) { put("pew", 56, y); put("pew", 62, y); } put("altar", 59, 109); put("lectern", 62, 108);
  all([["hay", 43, 77], ["hay", 45, 80], ["trough", 47, 77], ["trough", 52, 77], ["hay", 53, 80], ["barrel", 55, 79]]); fence("fence", 40, 84, 57, 91, ["n11", "n12", "s9", "s10", "s11"]); put("sleigh", 41, 85, 0); put("trough", 54, 85); put("hay", 47, 89);
  // the graveyard
  fence("railing", 39, 96, 53, 108, ["e4", "e5", "e6"]); [[41, 98], [44, 98], [47, 98], [50, 98], [41, 102], [44, 102], [47, 102], [41, 106], [50, 106]].forEach(([x, y], k) => put(`grave${k % 4}`, x, y)); put("angel", 45, 105); put("opengrave", 50, 101); put("lamp", 52, 107, 3); put("dead", 40, 100);
  // the wood: the Hunter's clearing, and somebody's house
  for (const [cx, cy, r] of [[48, 48, 7], [114, 50, 6]]) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) < r) used[i(x, y)] |= 2;
  all([["huntlair", 43, 51], ["huntrack", 50, 53], ["cage", 42, 45], ["cage", 54, 48], ["bones", 48, 43], ["bones", 53, 45, 1], ["trap", 60, 50], ["trap", 66, 53], ["brazier", 49, 50], ["gingerhouse", 112, 51], ["trap", 108, 47], ["frozenman", 71, 44], ["waymark", 60, 53]]);
  // the lake
  all([["fishinghole", 130, 72], ["fishinghole", 133, 90], ["icehut", 127, 86, 1], ["hangtree", 140, 78], ["frozenboat", 147, 68], ["icespire", 151, 88], ["icespire", 146, 60], ["icespire", 128, 62], ["frozenman", 152, 73], ["reedice", 122, 72], ["reedice", 123, 84], ["reedice", 143, 82]]);
  // the diggings at the mountain's foot
  all([["rock_iron", 98, 110], ["rock_coal", 100, 113], ["rock_iron", 101, 110], ["rock_coal", 97, 113], ["rock_silver", 99, 115], ["crates", 96, 108], ["barrel", 102, 108]]);
  // ---------------------------------------------------------------- the way up: fires to run between, and marks to follow in the snow
  for (const [x, y] of BEACONS) { for (let a = -1; a <= 2; a++) for (let b = -1; b <= 2; b++) used[i(x + a, y + b)] |= 2; put("beacon", x, y); }
  for (const t of [.05, .13, .22, .36, .44, .56, .68, .76, .90]) { const [x, y] = beside(t, 2.6, -1); maybe("waymark", x, y, 0, true); }
  put("hallfront", 85, 152); put("halldoor", 91, 152, 0, { loose: true }); all([["brazier", 88, 150], ["brazier", 97, 150], ["nutcracker_statue", 86, 147], ["nutcracker_statue", 98, 147], ["frozenman", 84, 150], ["sled", 100, 150]]);
  const off = (x, y, w, d) => { for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) if (!(flags[i(a, b)] & 1) && G.way(a + .5, b + .5)[0] < 3.2) return false; return true; };
  for (let k = 0; k < 5200; k++) { const x = Math.floor(33 + rng() * 124), y = Math.floor(108 + rng() * 52); if (!mountain(x, y) || !off(x, y, 4, 2) || !(steep(x, y) > 9 || steep(x + 2, y) > 9)) continue; const n = ["cliff", "cliff2", "crag2", "crag", "cliff"][k % 5], [w, d] = PIECES[n].size; let clear = true; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (used[i(x + a, y + b)] & 1) clear = false; if (clear) maybe(n, x, y, 0, true); }
  // ---------------------------------------------------------------- planting
  const low = (x, y) => !mountain(x, y) && steep(x, y) < 7 && overlay[i(x, y)] === 0 && !onIce(x, y), wood = (x, y) => low(x, y) && (y < 64 - 5 * noise(x, 0, 9, 41) || x < 40);
  scatter(420, [32, 32, 128, 72], ["pine", "pine_big", "pine", "pine_small", "dead"], 1, wood); scatter(60, [32, 60, 42, 112], ["pine", "pine_small"], 1, low); scatter(26, [62, 60, 124, 116], ["pine", "pine_small"], 2, low);
  scatter(26, [122, 34, 158, 56], ["crag", "boulder", "pine_small", "icespire"], 3, low); scatter(40, [120, 94, 158, 116], ["pine", "boulder", "pine_big", "crag"], 1, low); scatter(16, [32, 32, 158, 70], ["boulder", "hangtree"], 3, low);
  scatter(420, [33, 33, 158, 116], ["snowheap", "twigs", "snowheap", "holly"], 0, low); scatter(200, [33, 112, 158, 158], ["snowheap", "snowheap", "icespire", "boulder"], 1, (x, y) => mountain(x, y) && steep(x, y) < 9 && G.way(x + 1, y + 1)[0] > 3);
  // the ring outside
  for (let k = 0; k < 2400; k++) { const x = Math.floor(5 + rng() * 180), y = Math.floor(5 + rng() * 180); if (outside(x, y, 33, 33, 157, 158) < 1 || outside(x, y, 32, 32, 159, 159) > 24) continue; if (y > 118) { if (free(x, y, 3, 3)) maybe(["peak", "crag2", "peak", "crag2", "pine"][k % 5], x, y, k & 3); } else if (free(x - 1, y - 1, 3, 3)) maybe(["far_pine", "far_pine", "pine_big", "far_pine", "crag2"][k % 5], x, y, k & 3); }
}
if (Object.keys(PIECES).length) build();
map.soften([108, FROZEN, DEEP, SETTS, TRODDEN]);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 32 || y < 32 || x > 159 || y > 159) flags[i(x, y)] |= 1;   // the edge of the world
const below = require("./below.cjs");
module.exports = { ...map, G, mountain, onIce, BEACONS, below };
if (require.main === module) { const n = {}; for (const l of map.locs) n[l.name] = (n[l.name] ?? 0) + 1; console.log(Object.entries(n).map(([a, b]) => `${a}:${b}`).join(" ")); console.log(map.problems.length ? map.problems.join("\n") : "no problems", map.locs.length); }
