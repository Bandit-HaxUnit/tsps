"use strict";
// Saltmourn's map: the ground, the tide's reach, and where every piece stands. ground.cjs has the lie of the land, below.cjs
// the rooms under it.
//   node layout.cjs            counts what stands where
//   node layout.cjs --tide     writes out/tide.json, which tide.py makes the sea from
const fs = require("node:fs"), path = require("node:path");
const { createMap, noise, dot, outside } = require("./map.cjs"), G = require("./ground.cjs");
const { SEA, EBB, QUAY, STREET, TOWN } = G, BASE = { x: 1216, y: 5248 }, N = 192, EDGE = [32, 160];
const WATER = 588, CLEAR = 58, WOOD = 273, FLAGS = 144, SETTS = 341, MUD = 118, SAND = 214, PATH = 105;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const KITS = {
  tar: { door: "tar_door", window: ["tar_window", "tar_window2"], plain: ["tar_post", "tar_plain", "tar_plain", "tar_net"] }, flint: { door: "flint_door", window: ["flint_window"], plain: ["flint_plain", "flint_plain2"] },
  ruin: { door: "ruin_door", window: ["ruin_window"], plain: ["ruin_high", "ruin_mid", "ruin_low", "ruin_high", "ruin_mid"] }, ship: { door: "ship_door", window: ["ship_port"], plain: ["ship_plain", "ship_plain2"] },
};
const map = createMap({ N, BASE, PIECES, KITS, land: G.land });
const { height, i, overlay, under, flags, used, level, ramp, put, house, fence, road, paint, maybe, scatter, free, rng } = map;

// ---------------------------------------------------------------- the two ways down, and the ground's colours
ramp(67, 91, 9, 4, "x", QUAY, STREET); level(63, 90, 4, 6, QUAY, 0); level(76, 90, 3, 6, STREET, 2);
ramp(100, 100, 3, 14, "y", STREET, TOWN); level(99, 97, 5, 3, STREET, 2); level(99, 114, 5, 3, TOWN, 2);
level(121, 95, 1, 1, height(121, 95), 0); level(138, 95, 3, 5, TOWN + 1, 1);
const steep = (x, y) => { const h = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]; return Math.max(...h) - Math.min(...h); };
const middle = (x, y) => (height(x, y) + height(x + 1, y) + height(x, y + 1) + height(x + 1, y + 1)) / 4;
const stairs = (x, y) => (x >= 67 && x < 76 && y >= 91 && y < 95) || (x >= 100 && x < 103 && y >= 100 && y < 114);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const k = i(x, y), n = noise(x, y, 7, 21), m = noise(x, y, 3, 22), h = middle(x, y), s = steep(x, y); let u;
  if (h > 48 || (h > 42 && y > 104)) u = n > .3 ? 134 : n < -.35 ? 132 : m > .25 ? 188 : 263; else if (h >= SEA) u = x < 52 || y < 84 ? (m > .2 ? 244 : 123) : 171; else u = h > 13 ? (m > 0 ? 243 : 252) : n > .25 ? 253 : m > .2 ? 161 : 183;
  if (h > 80 + 9 * n) u = m > 0 ? 160 : 189; if (s > 9 && !stairs(x, y)) { u = m > .15 ? 188 : m < -.2 ? 189 : 160; flags[k] |= 1; used[k] |= 2; }
  under[k] = u;
  if (stairs(x, y)) { overlay[k] = FLAGS; used[k] |= 1; }
  if (h <= EBB + .6 && s < 2.5) { overlay[k] = WATER; flags[k] |= 1; used[k] |= 1; }
}
/** Each square's sheet of water hangs on one tile, out of the way under the sea. */
const squares = [[0, 0, 20, 20], [1, 0, 34, 12], [2, 0, 40, 16], [0, 1, 58, 10], [1, 1, 0, 12], [2, 1, 48, 20], [2, 2, 50, 2]].map(([rx, ry, ax, ay]) => { const x = rx * 64 + ax, y = ry * 64 + ay; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) map.raise(x + a, y + b, 2); used[i(x, y)] |= 1; return { name: `sea_${rx}${ry}`, at: [ax, ay], x, y, ground: 2 }; });

function build() {
  // ---------------------------------------------------------------- roads and squares
  for (let y = 86; y <= 97; y++) for (let x = 43; x <= 66; x++) if (steep(x, y) < 9 && (y < 97 || dot(x, y, 3) < .7)) paint(x, y, x, y, SETTS);
  road([[56, 97], [56, 106], [59, 115], [68, 122], [80, 124.5]], 4, SETTS); road([[95, 124.5], [104, 117], [112, 116], [128, 116.5], [141, 113], [144, 104], [143.5, 92]], 2.8, PATH); road([[101.5, 114], [101.5, 118]], 3.2, SETTS); road([[90, 132], [88, 139], [98, 143], [112, 142], [118, 136]], 2.2, PATH); road([[80, 126], [70, 129], [58, 130], [48, 134], [42, 142]], 2.2, PATH);
  road([[42, 92], [38, 84], [40, 72], [44, 62]], 2.2, SAND);
  for (let y = 112; y < 137; y++) for (let x = 76; x < 100; x++) if (Math.hypot(x + .5 - 87.5, y + .5 - 124.5) < 8.6 + .5 * noise(x, y, 3, 23)) paint(x, y, x, y, Math.abs(Math.hypot(x + .5 - 87.5, y + .5 - 124.5) - 7.2) < .5 ? FLAGS : SETTS);
  road([[76, 92.5], [90, 91], [104, 92], [118, 90], [128, 88]], 3.6, SETTS); road([[101.5, 100], [101.5, 92], [102, 78], [101, 66], [100, 58]], 3.4, SETTS); road([[102, 78], [92, 76], [84, 77], [76, 76]], 2.6, SETTS); road([[101, 67], [111.5, 66]], 3, SETTS); road([[116, 91], [115.5, 102]], 2.6, SETTS); road([[90, 92], [88.5, 101]], 2, SETTS);
  // ---------------------------------------------------------------- the quay
  for (let x = 44; x <= 66; x++) if (![52, 53, 61, 62].includes(x)) map.wall("seawall", x, 85, 1);
  for (const x of [52, 61]) for (const y of [82, 78]) { put("jetty", x, y); map.deck(x, y, x + 1, y + 3, () => QUAY); }
  put("ferry", 54, 76); put("rowboat", 59, 79); put("rowboat", 64, 74, 1); put("rowboat", 58, 71, 3); put("buoy", 59, 56); put("buoy", 62, 42);
  house("ship", 42, 98, 12, 6, ["s5", "s6"], "roof_ship", WOOD, { h: QUAY }); for (let x = 42; x <= 53; x++) put(x % 3 === 1 ? "booth" : "counter", x, 101); for (const x of [43, 46, 49, 52]) put("chest", x, 103); put("barrels", 42, 98); put("ropes", 53, 98); put("bench", 44, 98, 0);
  house("flint", 58, 98, 9, 7, ["w3", "s4"], "roof_office", WOOD, { h: QUAY }); put("maps", 62, 102); put("shelves", 60, 104); put("shelves", 65, 104); put("chest", 66, 103, 1); put("bench", 63, 99); put("notice", 57, 96, 0);
  put("stall_fish", 45, 93); put("stall_finds", 50, 93); put("stall_nets", 61, 94); put("crane", 65, 87); put("crates", 64, 89); put("crates", 47, 87); put("barrels", 48, 87); put("pots", 50, 87); put("pots", 51, 88); put("ropes", 55, 87); for (const x of [51, 54, 60, 63]) put("bollard", x, 86); for (const [x, y, r] of [[57, 90, 0], [45, 90, 2], [66, 95, 2], [55, 104, 0], [58, 86, 1]]) put("lamp", x, y, r);
  put("rack", 41, 95); put("nets", 57, 87, 0); put("anchor", 63, 91); put("signpost", 66, 90, 1); put("barrel", 54, 96); put("brazier", 59, 92);
  house("tar", 35, 89, 7, 6, ["e2"], "roof_a", WOOD); put("nets", 36, 94); put("hammock", 35, 91); put("table", 38, 91); put("shelves", 40, 94); put("stove", 36, 89, 2); house("tar", 35, 76, 5, 5, ["e2"], "roof_shack", WOOD); put("hammock", 35, 78); put("shelves", 37, 80); put("chest", 38, 80); put("pots", 41, 80); put("rack", 41, 76, 1);
  // ---------------------------------------------------------------- the upper town
  put("monument", 86, 123); for (const [x, y, r] of [[80, 121, 0], [95, 127, 2], [80, 129, 0], [94, 119, 2], [104, 114, 1], [126, 118, 0], [138, 112, 2], [140, 97, 0], [66, 119, 0]]) put("lamp", x, y, r); for (const [x, y, r] of [[84, 118, 0], [90, 118, 0], [82, 131, 2]]) put("bench", x, y, r); put("signpost", 95, 122);
  house("tar", 70, 132, 9, 6, ["s4", "s5"], "roof_boat", WOOD); for (const y of [133, 135]) { put("bench", 71, y); put("bench", 76, y); } put("altar_small", 74, 137); put("barrel", 79, 131); house("tar", 92, 130, 11, 7, ["s5"], "roof_inn", WOOD); for (const x of [93, 94, 95, 96]) put("counter", x, 134); put("shelves", 93, 136); put("shelves", 94, 136); put("barrels", 95, 136); put("stove", 100, 136); put("table", 93, 131); put("bench", 93, 132); put("table", 99, 131); put("bench", 99, 132); put("table", 100, 134, 0); put("barrel", 91, 129); put("barrels", 104, 131);
  house("tar", 73, 113, 7, 6, ["n3"], "roof_a", WOOD); put("hammock", 73, 114); put("table", 76, 114); put("stove", 77, 113, 2); put("chest", 79, 117); house("flint", 105, 119, 6, 7, ["w3"], "roof_c", FLAGS); put("hammock", 110, 123); put("table", 107, 120); put("shelves", 108, 125); put("stove", 106, 119, 2);
  house("tar", 61, 132, 6, 5, ["s2"], "roof_b", WOOD); put("hammock", 61, 134); put("shelves", 64, 136); put("table", 64, 134); house("flint", 108, 131, 6, 5, ["n2"], "roof_b", FLAGS); put("hammock", 113, 133); put("table", 109, 132); put("chest", 108, 135); house("tar", 84, 144, 7, 6, ["s3"], "roof_a", WOOD); put("hammock", 84, 147); put("table", 87, 148); put("stove", 85, 144, 2); put("shelves", 89, 149); house("tar", 118, 121, 6, 7, ["w3"], "roof_c", WOOD); put("hammock", 123, 125); put("table", 120, 122); put("shelves", 121, 127); put("nets", 114, 128); put("rack", 115, 121, 1);
  // the lighthouse, and the stack at the end of the rope bridge
  put("lighthouse", 140, 81, 2); put("hatch", 139, 89); put("barrels", 146, 88); put("woodpile" in PIECES ? "woodpile" : "crates", 147, 85); put("bench", 144, 90); for (let k = 0; k < 9; k++) map.wall("rail", 137 + k, 78, 1);
  put("ropebridge", 130, 97); map.deck(130, 97, 137, 98, (x) => TOWN + 1 - 8.8 * (1 - ((x - 134) / 4) ** 2)); for (let x = 130; x <= 137; x++) used[i(x, 97)] |= 1; put("grave3", 125, 99, 0); put("totem", 123, 97); put("lamp", 127, 96, 1); put("bench", 125, 95);
  // the graveyard
  fence("seawall", 40, 122, 56, 137, ["e7", "e8", "s4"]); for (const [k, x, y] of [[0, 43, 125], [1, 46, 125], [2, 49, 125], [0, 52, 125], [2, 43, 129], [3, 46, 129], [1, 49, 130], [0, 52, 129], [1, 43, 134], [0, 46, 134], [2, 49, 134], [3, 53, 133]]) put(`grave${k}`, x, y); put("emptygrave", 41, 131); put("thorn", 54, 135); put("deadtree", 40, 124); put("lamp", 55, 128, 2);
  // the wreckers' camp
  put("falselight", 36, 148); put("tent", 40, 150, 0); put("tent", 45, 146, 1); put("brazier", 42, 147); put("hooks", 38, 145); put("loot", 43, 153); put("loot", 48, 150, 1); for (const [x, y] of [[35, 142], [46, 141], [50, 146]]) put("totem", x, y); put("crates", 47, 153); put("driftwood", 41, 144);

  // ---------------------------------------------------------------- Low Saltmourn
  const wreckage = (kit, x, y, w, d, doors, gaps) => house(kit, x, y, w, d, doors, null, MUD, { gaps, pad: 2 });
  wreckage("ruin", 79, 95, 7, 6, ["s3"], ["n2", "n3", "e4"]); wreckage("ruin", 91, 95, 7, 5, ["s3"], ["w3", "n5"]); wreckage("ruin", 105, 95, 8, 6, ["s3"], ["n6", "e1", "w5"]); wreckage("ruin", 79, 80, 7, 6, ["n3"], ["s1", "s2", "w0"]); wreckage("ruin", 89, 80, 8, 7, ["n4"], ["e2", "s5", "s6"]); wreckage("ruin", 78, 68, 6, 6, ["n2"], ["s3", "w4"]); wreckage("ruin", 88, 67, 7, 6, ["n4"], ["s1", "e5"]); wreckage("ruin", 118, 78, 6, 7, ["n2"], ["e3", "e4", "s2"]); wreckage("ruin", 122, 66, 6, 6, ["w2"], ["n1", "e4"]);
  wreckage("ruin", 106, 71, 11, 13, [], ["s4", "s5", "s6", "w8", "e3", "e4"]); put("church_door", 110, 71); put("steeple", 109, 84); for (const [x, y, r] of [[107, 74, 0], [113, 75, 2], [107, 78, 0], [113, 79, 0]]) put("pew", x, y, r); put("altar", 110, 81); put("bench", 118, 74, 1);
  for (const [x, y, r] of [[99, 88, 0], [104, 82, 2], [86, 89, 1], [116, 87, 0], [99, 70, 0], [78, 90, 0]]) put("lamp", x, y, r);
  put("cave_mouth", 114, 103); put("nook", 86, 102); put("crates", 91, 101); put("barrels", 85, 102); put("brazier", 92, 102); for (const [n, x, y] of [["table", 81, 97], ["table", 91, 83], ["stove", 108, 99], ["chest", 80, 72], ["chest", 95, 98], ["rowboat", 82, 86], ["anchor", 95, 88], ["barrels", 84, 73], ["shelves", 120, 84], ["hammock", 79, 98]]) put(n, x, y, n === "rowboat" ? 1 : 0);
  // ---------------------------------------------------------------- the ship graveyard, the rock, the seal beach
  put("wreck_stern", 110, 48); put("log", 114, 54); put("wreck_bow", 82, 42); put("wreck_ribs", 73, 50); put("wreck_ribs", 88, 53, 1); put("wreck_mast", 104, 55); put("wreck_mast", 122, 44, 1); put("wreck_ribs", 121, 51, 2); put("anchor", 95, 50); put("loot", 86, 50); put("barrels", 108, 56); put("crates", 118, 47); put("driftwood", 78, 60);
  put("seastack", 96, 47); put("seastack", 103, 42); put("tiderock", 98, 42); put("tiderock", 102, 47); put("arch", 133, 72, 0); put("whale", 140, 60); put("seastack", 151, 66); put("tiderock", 146, 56);
  // ---------------------------------------------------------------- the cliff in stone
  const taken = (x) => (x > 95 && x < 106) || (x > 109 && x < 121) || (x > 82 && x < 92);
  for (let x = 70; x < 137; x += 3) if (!taken(x + 1)) maybe(x % 2 ? "cliff" : "crag2", x, Math.floor(G.foot(x + 2)) - 1, 0, true); for (const x of [97, 103, 110, 119]) maybe("crag2", x, Math.floor(G.foot(x)) - 1, 0, true);
  for (let y = 76; y < 104; y += 4) { maybe("cliff", 132, y, 1, true); maybe("cliff", 152, y, 3, true); } for (const a of [200, 240, 280, 160, 120]) maybe("crag2", Math.round(125 + 5 * Math.sin(a * Math.PI / 180)), Math.round(96.5 + 5 * Math.cos(a * Math.PI / 180)), a & 3, true); for (const [x, y] of [[69, 96], [69, 100], [70, 88], [69, 85]]) maybe("crag", x, y, 0, true);
  // ---------------------------------------------------------------- planting
  const h = (x, y) => middle(x, y), dry = (x, y) => h(x, y) > SEA + 2, upper = (x, y) => h(x, y) > 55, low = (x, y) => h(x, y) < 26;
  const inner = [33, 33, 158, 158];
  scatter(90, [58, 111, 158, 158], ["thorn", "thorn", "deadtree"], 2, upper); scatter(45, [33, 98, 58, 158], ["thorn", "deadtree", "boulder"], 2, dry); scatter(60, [58, 136, 158, 158], ["boulder", "crag"], 2, upper);
  scatter(700, [58, 108, 158, 158], ["heath", "heath", "gorse"], 0, upper); scatter(260, [33, 98, 60, 158], ["heath", "gorse", "heath"], 0, (x, y) => h(x, y) > 44); scatter(300, [33, 40, 52, 98], ["marram", "marram", "shells"], 0, dry); scatter(30, [33, 36, 52, 84], ["driftwood", "boulder"], 2, (x, y) => h(x, y) > 10);
  scatter(420, [70, 36, 158, 104], ["kelp", "kelp", "shells"], 0, low); scatter(46, [70, 36, 158, 70], ["tiderock", "pool", "pool", "driftwood"], 2, low); scatter(14, [72, 64, 130, 100], ["pool", "tiderock"], 2, low);
  // the ring outside: rock in the sea, and the moor going up behind
  const outer = (x, y) => outside(x + .5, y + .5, ...EDGE.flatMap((e) => [e, e]).slice(0, 2), EDGE[1], EDGE[1]) > 0 && Math.min(x, y, N - 1 - x, N - 1 - y) > 3;
  for (let k = 0; k < 1500; k++) { const x = Math.floor(rng() * 188), y = Math.floor(rng() * 188); if (!outer(x, y) || outside(x, y, ...[32, 32, 160, 160]) > 22) continue; const v = h(x, y); if (v < 5) { if (k % 26 === 0) maybeSea(["seastack", "tiderock", "seastack"][k % 3], x, y, k & 3); } else if (free(x - 1, y - 1, 4, 4)) maybe(["thorn", "crag2", "crag", "thorn", "boulder"][k % 5], x, y, k & 3); }
}
/** A rock standing in the sea. */
function maybeSea(name, x, y, rot) { const [w, d] = map.size(name, rot); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (overlay[i(x + a, y + b)] !== WATER || map.locs.some((l) => Math.abs(l.x - x) < 4 && Math.abs(l.y - y) < 4)) return; put(name, x, y, rot, { loose: true }); }
if (Object.keys(PIECES).length) build();
// ---------------------------------------------------------------- the edge, and the tide
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < EDGE[0] || y < EDGE[0] || x >= EDGE[1] || y >= EDGE[1]) flags[i(x, y)] |= 1;
map.soften([WATER, SETTS, MUD, SAND, PATH]);
/** What the high tide covers, by tile: its height, or 0 where it stays dry. */
const flood = Buffer.alloc(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const h = middle(x, y); if (h < SEA - 1 && !(flags[i(x, y)] & 1) && !map.flags1[i(x, y)]) flood[i(x, y)] = Math.max(1, Math.round(h)); }
const tide = { sea: SEA, low: 1, moves: 24, texture: 178, alpha: 70, squares, church: { name: "church_water", at: [16, 25], ground: 25, sea: 24, deep: 9, over: [5, 6, 29, 46] } };
module.exports = { ...map, tide, flood, stairs, middle, WATER, below: fs.existsSync(path.join(__dirname, "below.cjs")) && Object.keys(PIECES).length ? require("./below.cjs") : null };
if (require.main === module) {
  if (process.argv.includes("--tide")) { fs.mkdirSync(path.join(__dirname, "out"), { recursive: true }); fs.writeFileSync(path.join(__dirname, "out/tide.json"), JSON.stringify(tide)); console.log(flood.filter(Boolean).length, "tiles go under"); }
  else { const n = {}; for (const l of map.locs) n[l.name] = (n[l.name] || 0) + 1; console.log(map.locs.length, "placed", JSON.stringify(n)); }
}
