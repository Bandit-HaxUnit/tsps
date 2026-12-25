"use strict";
// Asterfell's map: the ground's colours and where every piece stands. ground.cjs has the lie of the land, below.cjs the rooms.
//   node layout.cjs            counts what stands where
const fs = require("node:fs"), path = require("node:path");
const { createMap, noise, outside } = require("./map.cjs"), G = require("./ground.cjs");
const { VALE, CRATER, HALL, PEAK, TARN, STEPS, FIELDS } = G, BASE = { x: 1024, y: 6080 }, N = 192;
const SHADE = 102, WATER = 588, SETTS = 171, FLAGS = 324, WOOD = 273, PATH = 214, DARK = 126, SLAB = 144;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const KITS = { rock: { door: "rock_door", window: ["rock_window"], plain: ["rock_plain", "rock_star", "rock_plain"] }, frame: { door: "frame_door", window: ["frame_window"], plain: ["frame_plain", "frame_brace", "frame_cross"] } };
const map = createMap({ N, BASE, PIECES, KITS, seed: 41, land: G.land }), { height, i, overlay, under, flags, used, level, size, house, fence, wall, scatter, road, soften, free, walls } = map;
const put = (name, ...rest) => PIECES[name] && map.put(name, ...rest), all = (list) => { for (const [n, x, y, r] of list) put(n, x, y, r ?? 0); };
const steep = (x, y) => { const h = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]; return Math.max(...h) - Math.min(...h); };
const lay = (x0, y0, x1, y1, id) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!(flags[i(x, y)] & 1)) overlay[i(x, y)] = id; };
const keep = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) used[i(x, y)] |= 2; };
/** A veil and the dark ground under it. Whoever stands there is in the shade. */
const veil = (name, x, y, rot = 0) => { const [w, d] = size(name, rot); level(x, y, w, d, Math.round(height(x + 1, y + 1)), 2); put(name, x, y, rot, { loose: true }); lay(x, y, x + w - 1, y + d - 1, SHADE); keep(x, y, x + w - 1, y + d - 1); };
const far = (x, y) => Math.hypot(x + .5 - CRATER.x, y + .5 - CRATER.y), field = (x, y) => x >= 36 && x < 62 && y >= FIELDS[0] && y < FIELDS[1];

// ---------------------------------------------------------------- the houses first: they level the ground they stand on
function houses() {
  const at = (kit, x, y, w, d, doors, top, h = VALE, floor = WOOD) => house(kit, x, y, w, d, doors, top, floor, { h, pad: 2 });
  at("frame", 77, 57, 11, 8, ["n7"], "top_inn"); all([["counter", 78, 62], ["counter", 79, 62], ["counter", 80, 62], ["barrel", 77, 63], ["barrel", 77, 64], ["shelves", 79, 64], ["fireplace", 86, 58, 1], ["table", 82, 59], ["chair", 82, 60], ["chair", 83, 58, 2], ["table", 80, 58], ["table", 82, 62], ["chair", 84, 62, 3], ["range", 78, 57, 2], ["candelabrum", 87, 64], ["rug", 84, 60]]);
  at("rock", 105, 58, 9, 7, ["n4"], "top_c"); for (let x = 105; x <= 113; x++) if (x !== 109) put(x === 105 || x === 113 ? "counter" : "booth", x, 61, 2); all([["chest", 106, 58, 2], ["chest", 111, 58, 2], ["books", 108, 58, 2], ["books", 113, 58, 2], ["shelves", 105, 58, 2], ["candelabrum", 105, 64], ["candelabrum", 113, 64]]);
  at("rock", 65, 77, 8, 6, ["e3"], "top_d"); all([["furnace", 65, 81], ["anvil", 69, 80], ["barrel", 65, 77], ["crates", 72, 77], ["shelves", 68, 82], ["sacks", 70, 82], ["table", 67, 77]]);
  at("frame", 66, 90, 6, 6, ["e3"], "top_a"); all([["loom", 67, 95], ["bed", 66, 90], ["shelves", 69, 95], ["table", 69, 90], ["chair", 69, 91], ["rug", 67, 92]]);
  at("rock", 65, 109, 8, 6, ["e3"], "top_d"); all([["sickbed", 65, 112], ["sickbed", 67, 112], ["sickbed", 69, 112], ["shelves", 65, 109, 2], ["shelves", 66, 109, 2], ["table", 68, 109], ["candelabrum", 72, 114], ["fireplace", 70, 114]]);
  at("rock", 90, 133, 15, 9, ["s7", "s8"], "top_hall", HALL); all([["altar", 96, 141], ["lectern", 95, 139], ["pew", 92, 136], ["pew", 99, 136], ["pew", 92, 138], ["pew", 99, 138], ["candelabrum", 95, 141], ["candelabrum", 99, 141], ["books", 90, 133, 2], ["books", 91, 133, 2], ["desk", 102, 140], ["chair", 102, 139, 2], ["fireplace", 91, 141], ["bed", 104, 133], ["cradle", 102, 133], ["candelabrum", 90, 136], ["candelabrum", 104, 137], ["banner", 96, 133], ["banner", 99, 133]]); lay(97, 133, 98, 140, SHADE);
  at("rock", 135, 134, 9, 9, ["e4"], "top_observatory", PEAK.h); all([["telescope", 138, 137], ["chartable", 141, 135], ["books", 137, 142], ["books", 138, 142], ["books", 139, 142], ["desk", 141, 142], ["chair", 141, 141, 2], ["bed", 135, 138], ["candelabrum", 135, 142], ["candelabrum", 135, 134], ["shelves", 137, 134, 2]]);
  at("frame", 124, 98, 6, 6, ["w3"], "top_a"); all([["cradle", 127, 100], ["bed", 129, 102], ["bed", 129, 98], ["table", 125, 103], ["chair", 125, 102, 2], ["chest", 127, 98, 2], ["candles", 126, 100]]);
  at("frame", 117, 75, 6, 7, ["w3"], "top_b"); all([["bed", 122, 80], ["table", 119, 77], ["chair", 119, 78], ["barrel", 117, 81], ["fireplace", 119, 81], ["shelves", 121, 75, 2], ["sacks", 122, 76]]);
  at("frame", 70, 58, 6, 7, ["s2"], "top_t".replace("_t", "_b")); all([["bed", 70, 63], ["bed", 72, 63], ["table", 73, 60], ["chair", 73, 61], ["chest", 75, 64], ["fireplace", 74, 58, 2]]);
  at("rock", 126, 116, 5, 5, ["s2"], "top_hut"); all([["bed", 126, 119], ["table", 128, 120], ["sacks", 130, 116], ["shelves", 129, 116, 2].slice(0, 4)]);
}
// ---------------------------------------------------------------- the ground's colours
const spot = (x, y) => (flags[i(x, y)] & 4) !== 0;
function ground() {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = i(x, y), s = steep(x, y), h = height(x, y), m = noise(x, y, 5, 22) + .5 * noise(x, y, 2, 23), c = far(x, y), t = Math.hypot((x + .5 - TARN.x) / 1.25, y + .5 - TARN.y);
    under[k] = h > 150 && m + (h - 150) / 40 > .5 && y < 150 + 9 ? 57 : s > 10 ? 171 : m > .45 ? 44 : m > .1 ? 171 : m < -.35 ? 190 : 253;
    if (x < 32 || y < 32 || x > 159 || y > 159 || (s > 15 && !spot(x, y)) || !G.inReach(x, y)) { flags[k] |= 1; used[k] |= 2; }
    if (c < CRATER.r + 1) { under[k] = c < 6 ? 45 : m > 0 ? 43 : 23;   }
    if (t < 12 && h < TARN.h - .5) { overlay[k] = WATER; flags[k] |= 1; used[k] |= 3; }
    if (field(x, y) && s < 8) under[k] = m > .2 ? 171 : 191;
  }
}
/** The walls that hold the fields up, and what grows on them. */
function fields() {
  for (let y = FIELDS[0]; y < FIELDS[1]; y++) for (let x = 37; x < 64; x++) {
    if (G.onWay(G.WAYS.fields, x + .5, y + .5)[0] < 1.6) continue;
    if (steep(x, y) > 11 && height(x, y) - height(x + 1, y) > 9 && steep(x - 1, y) < 8 && !walls.has(`${x - 1},${y}`)) wall("terrace", x - 1, y, 2);
  }
  let n = 0; for (let y = FIELDS[0] + 1; y < FIELDS[1] - 1; y++) for (let x = 37; x < 62; x++) { const step = STEPS.findIndex(([foot]) => x >= foot), row = step < 0 ? 3 : step - 1; if (steep(x, y) > 5 || !free(x, y) || used[i(x, y)]) continue; const what = (y + row * 7) % 14; if (what > 11) { overlay[i(x, y)] = PATH; continue; } if (what % 3 === 2) continue; put(row === 1 && what < 6 ? "cabbage" : (n++ % 97 === 0 ? "sheaf" : "barley"), x, y, (x + y) & 3); }
}
function build() {
  houses(); level(95, 72, 5, 5, VALE, 2); level(103, 75, 2, 2, VALE, 2); ground();
  // ---------------------------------------------------------------- streets: from the gate up to the shrine, and round the rim
  road([[96, 36], [96, 40], [92, 48], [98, 57], [97, 66], [97, 72]], 4.4, SETTS); const ring = Array.from({ length: 25 }, (_, k) => [98 + 24.5 * Math.sin(k * Math.PI / 12), 98 + 24.5 * Math.cos(k * Math.PI / 12)]); road(ring, 2.8, PATH);
  for (const [name, wide, id] of [["hall", 3.4, SETTS], ["peak", 2.6, PATH], ["fields", 2.6, PATH], ["crater", 2.4, SLAB], ["quarry", 2.8, PATH], ["wood", 3, PATH], ["camp", 3.2, PATH]]) road(G.WAYS[name].slice(1).map(([x, y]) => [x, y]), wide, id);
  for (const line of [[[84, 65], [86, 68], [94, 69]], [[109, 65], [108, 68], [99, 69]], [[73, 80], [77, 82]], [[72, 93], [75, 94]], [[73, 112], [77, 109]], [[123, 101], [121, 101]], [[116, 78], [113, 80]], [[72, 57], [72, 55], [64, 60]], [[128, 115], [127, 112]]]) road(line, 2, PATH);
  for (let y = 64; y <= 76; y++) for (let x = 84; x <= 111; x++) if (Math.hypot((x - 97) / 1.25, y - 70) < 8.5 && !spot(x, y) && !(flags[i(x, y)] & 1)) { overlay[i(x, y)] = (x + y) % 5 === 0 ? FLAGS : SETTS; used[i(x, y)] |= 2; }
  lay(144, 134, 148, 143, SETTS); lay(90, 130, 104, 132, SETTS); keep(90, 129, 104, 132); keep(95, 60, 99, 80);
  // ---------------------------------------------------------------- the crater, the shrine and the square
  put("fallenstar", CRATER.x - 3, CRATER.y - 3); for (const [x, y] of [[90, 94], [93, 103], [102, 92], [99, 90]]) put("craterglow", x, y, 0, { loose: true }); put("cleft", 104, 97, 1); put("shrine", 95, 72, 0, { loose: true }); keep(95, 72, 99, 76); put("lift", 103, 75);
  all([["bigshard", 90, 90], ["bigshard", 103, 102], ["starshards", 94, 90], ["starshards", 89, 101], ["starshards", 105, 94], ["starshards", 99, 105], ["bigshard", 97, 104]].filter(([n, x, y]) => free(x, y, ...size(n, 0), true)));
  all([["stall_food", 87, 73], ["stall_wool", 86, 68, 0], ["stall_herbs", 104, 71, 0], ["stall_tools", 75, 79, 1], ["lamp", 93, 66], ["lamp", 101, 66], ["lamp", 91, 71], ["lamp", 103, 73], ["prayerpole", 94, 78], ["prayerpole", 100, 78], ["prayerpole", 92, 76], ["prayerpole", 102, 77], ["banner", 94, 70], ["banner", 100, 70], ["signpost", 94, 63], ["notice", 100, 62], ["well", 88, 69], ["bench", 91, 67], ["bench", 102, 68], ["kneeler", 96, 78], ["kneeler", 98, 78], ["crates", 90, 74], ["barrel", 107, 73], ["sacks", 85, 72]]);
  veil("veil_wide", 90, 60); veil("veil", 101, 58); veil("veil_long", 109, 70);
  // the ring round the rim: poles, standing stones, somewhere to kneel, and a roof of cloth never far away
  for (let k = 0; k < 12; k++) { const a = k * 30 + 12, x = Math.round(98 + 21.2 * Math.sin(a * Math.PI / 180)), y = Math.round(98 + 21.2 * Math.cos(a * Math.PI / 180)); if (free(x, y, 1, 1, true) && !(flags[i(x, y)] & 1)) put(["pillarstone", "prayerpole", "kneeler"][k % 3], x, y, 0); }
  for (let k = 0; k < 10; k++) { const a = k * 36 + 25, x = Math.round(98 + 27.6 * Math.sin(a * Math.PI / 180)), y = Math.round(98 + 27.6 * Math.cos(a * Math.PI / 180)); if (free(x, y, 1, 1) && !(flags[i(x, y)] & 1)) put("lamp", x, y, 0); }
  for (const [n, x, y, r] of [["veil", 74, 84], ["veil_long", 73, 98, 1], ["veil", 75, 116], ["veil", 87, 122], ["veil_long", 103, 122], ["veil", 119, 106], ["veil", 120, 92], ["veil", 118, 85], ["veil", 63, 104], ["veil", 52, 107], ["veil", 41, 98]]) if (free(x, y, ...size(n, r ?? 0), true)) veil(n, x, y, r ?? 0);
  // ---------------------------------------------------------------- the way in, the elder's shelf, the peak
  put("gate", 93, 43, 0, { loose: true }); for (const x of [93, 94, 98, 99]) for (const y of [43, 44]) { flags[i(x, y)] |= 1; used[i(x, y)] |= 1; } all([["lamp", 91, 53], ["lamp", 95, 57], ["pillarstone", 97, 51], ["pillarstone", 90, 47], ["prayerpole", 100, 55]]);
  all([["lamp", 95, 131], ["lamp", 100, 131], ["pillarstone", 92, 131], ["pillarstone", 103, 131], ["chime", 106, 133], ["bench", 88, 131], ["well", 106, 138], ["prayerpole", 88, 134], ["woodpile", 88, 138, 1]]); veil("veil", 106, 128);
  all([["lamp", 147, 142], ["lamp", 147, 135], ["prayerpole", 133, 133], ["bench", 133, 138, 1], ["woodpile", 145, 143]]); all([["bench", 149, 119, 1], ["pillarstone", 144, 116]]); veil("veil", 151, 126);
  // ---------------------------------------------------------------- camp, quarry, wood, tarn
  all([["tent", 119, 52], ["tent", 124, 51], ["tent", 130, 53], ["tent", 132, 58], ["tent", 118, 60], ["campfire", 126, 58], ["bench", 125, 60], ["bench", 128, 57, 1], ["bench", 124, 56], ["stall_star", 121, 65], ["cart", 129, 63], ["crates", 122, 57], ["sacks", 131, 57], ["prayerpole", 127, 55], ["kneeler", 123, 63], ["lamp", 122, 62], ["barrel", 134, 56]]); veil("veil_wide", 127, 47); veil("veil", 133, 62);
  all([["ore_iron", 46, 136], ["ore_iron", 46, 138], ["ore_iron", 48, 135], ["ore_coal", 46, 141], ["ore_coal", 47, 143], ["ore_coal", 49, 145], ["ore_coal", 51, 146], ["ore_mithril", 54, 146], ["ore_mithril", 56, 144], ["cart", 52, 137], ["crates", 55, 137], ["lamp", 53, 141], ["barrel", 57, 141], ["stone_small", 50, 141], ["boulder", 56, 134]]); veil("veil", 50, 131);
  put("jetty", 127, 86, 1, { loose: true }); map.deck(127, 86, 130, 87, () => VALE - 4); all([["reeds", 126, 94], ["reeds", 128, 97], ["reeds", 145, 95], ["reeds", 131, 78], ["reeds", 143, 79], ["barrel", 124, 88], ["crates", 124, 84], ["bench", 124, 90], ["beehive", 112, 86], ["beehive", 116, 88]].filter(([n, x, y]) => free(x, y, ...size(n, 0), true)));
  veil("veil", 50, 50); all([["woodpile", 57, 57], ["woodpile", 60, 56], ["lamp", 63, 58], ["cart", 58, 60]]);
  all([["hay", 60, 72], ["hay", 56, 79], ["scarecrow", 58, 92], ["scarecrow", 50, 116], ["scarecrow", 42, 90], ["cart", 63, 88], ["sheaf", 63, 99], ["sheaf", 64, 100], ["sacks", 64, 86], ["woodpile", 73, 88], ["beehive", 60, 126], ["beehive", 62, 126]].filter(([n, x, y]) => free(x, y, ...size(n, 0), true)));
  // a fold for the sheep, and yards behind the houses
  fence("wattle", 112, 112, 121, 120, ["s4", "s5"].map((g) => g)); fence("drystone", 60, 65, 66, 74, ["e4", "e5"]);
  fields();
  // ---------------------------------------------------------------- what grows, and the mountains
  const calm = (x, y) => !(flags[i(x, y)] & 1) && steep(x, y) < 7 && far(x, y) > 25 && !field(x, y);
  scatter(46, [42, 42, 64, 63], ["larch", "larch_tall", "larch"], 1, calm); scatter(420, [58, 50, 142, 128], ["ashen", "larch", "larch"], 2, calm); scatter(260, [44, 42, 146, 130], ["stone_small", "tuft", "starbloom", "rubble"], 0, calm); scatter(3600, [36, 40, 150, 146], ["heather", "tuft", "heather", "starbloom", "tuft"], 0, calm);
  const wild = (x, y) => (flags[i(x, y)] & 1) && !(used[i(x, y)] & 1) && far(x, y) > 26 && overlay[i(x, y)] !== WATER && !field(x, y);
  const plant = (tries, names, gap, test) => { for (let t = 0; t < tries; t++) { const x = 20 + Math.floor(map.rng() * 152), y = 20 + Math.floor(map.rng() * 152), n = names[Math.floor(map.rng() * names.length)], [w, d] = size(n, 0); let ok = true; for (let a = x - gap; a < x + w + gap; a++) for (let b = y - gap; b < y + d + gap; b++) if (!wild(a, b)) ok = false; if (ok && test(x, y)) { put(n, x, y, t & 3, { loose: true }); for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) used[i(a, b)] |= 1; } } };
  const edge = (x, y) => outside(x, y, 58, 52, 140, 126); plant(500, ["crag", "spire", "boulder"], 1, (x, y) => edge(x, y) > 2 && height(x, y) < 205); plant(900, ["larch", "larch_tall", "larch", "deadtree"], 0, (x, y) => edge(x, y) < 30 && height(x, y) < 170); plant(60, ["farpeak"], 1, (x, y) => edge(x, y) > 26);
  soften([PATH, SETTS, SLAB]);
}
/** Every tile in the shade: under a roof, or under a veil. */
function shade() {
  const out = new Set(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (spot(x, y)) out.add(y * N + x);
  for (const l of map.locs) if (PIECES[l.name].shade) { const [w, d] = size(l.name, l.rot); for (let a = l.x; a < l.x + w; a++) for (let b = l.y; b < l.y + d; b++) out.add(b * N + a); }
  return [...out].sort((a, b) => a - b);
}
build();
const below = require("./below.cjs");
module.exports = { ...map, G, steep, shade, below };
if (require.main === module) { const n = {}; for (const l of map.locs) n[l.name] = (n[l.name] ?? 0) + 1; console.log(map.locs.length, "placed,", shade().length, "tiles of shade", JSON.stringify(n)); if (map.problems.length) console.log("PROBLEMS", map.problems); }
