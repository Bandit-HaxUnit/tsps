"use strict";
// Faelwyn's map: the ground's colours and where every piece stands. ground.cjs has the lie of the land.
//   node layout.cjs            counts what stands where
const fs = require("node:fs"), path = require("node:path");
const { createMap, noise, outside, mix } = require("./map.cjs"), G = require("./ground.cjs");
const BASE = { x: 896, y: 4480 }, N = 192, OPEN = 58;
const WATER = 5, GRAVEL = 145, WHITE = 400, MARBLE = 253, WOOD = 273, DUSKPATH = 651, EARTH = 101;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const KITS = Object.fromEntries(['silver', 'dusk', 'pale'].map((w) => [w, { door: `${w}_door`, window: [`${w}_window`], plain: [`${w}_plain`, `${w}_pier`, `${w}_plain`] }]));
const map = createMap({ N, BASE, PIECES, KITS, seed: 91, land: G.land, floors: true }), { height, i, overlay, under, flags, used, level, size, wall, scatter, road, soften, free, house, fence } = map;
const put = (name, ...rest) => PIECES[name] && map.put(name, ...rest), all = (list) => { for (const [n, x, y, r] of list) put(n, x, y, r ?? 0); };
const steep = (x, y) => { const h = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]; return Math.max(...h) - Math.min(...h); };
const keep = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) used[i(x, y)] |= 2; };
const block = (x0, y0, x1 = x0, y1 = y0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { flags[i(x, y)] |= 1; used[i(x, y)] |= 3; } };
const shaded = (x, y) => (flags[i(x, y)] & 4) !== 0, node = Object.fromEntries(G.NODES.map(([name, x, y, r, who]) => [name, { name, x, y, r, who }]));

/** The treetops: a second floor at plane 1. Under it the ground is shaded, so that it is hidden from whoever walks there. */
const up = [];                                                // tiles somebody can stand on up there
function treetops() {
  for (const n of Object.values(node)) {
    n.low = Math.round(height(n.x, n.y)); level(n.x - 2, n.y - 3, 5, 5, n.low, 4); n.high = n.low + G.LIFT;
    for (let y = -n.r; y <= n.r; y++) for (let x = -n.r; x <= n.r; x++) if (Math.hypot(x, y) <= n.r + .5) { const a = n.x + x, b = n.y + y; flags[i(a, b)] |= 4; used[i(a, b)] |= 2; if (Math.abs(x) <= 1 && Math.abs(y) <= 1) continue; map.floorTile(a, b, () => n.high, OPEN); up.push([a, b]); }
    for (let y = 0; y <= 1; y++) for (let x = 0; x <= 1; x++) map.top.set(`${n.x + x},${n.y + y}`, n.high);    // under the trunk nobody walks, but a platform is drawn at the height of its middle
    put(`great_${n.who}`, n.x - 1, n.y - 1, (n.x + n.y) & 3); block(n.x - 1, n.y - 1, n.x + 1, n.y + 1); put("ladder", n.x, n.y - 2, 0); put("hatch", n.x, n.y - 2, 0, { plane: 1 }); keep(n.x - 1, n.y - 4, n.x + 1, n.y - 2);
    put(`plat${n.r}_${n.who}`, n.x - n.r, n.y - n.r, 0, { loose: true }); n.open = new Set();
  }
  for (const [from, to] of G.LINKS) {
    const a = node[from], b = node[to], along = a.y === b.y, p = along ? a.x + a.r + 1 : a.y + a.r + 1, q = along ? b.x - b.r - 1 : b.y - b.r - 1, length = q - p + 1, across = along ? a.y : a.x;
    a.open.add(along ? 3 : 2); b.open.add(along ? 1 : 0);    // which side of the platform a bridge leaves from: 0 south, 1 west, 2 north, 3 east
    const h = (v) => { const t = (v - p) / length; return mix(a.high, b.high, t) - Math.min(14, length) * 4 * t * (1 - t); };
    for (let v = p; v <= q; v++) {
      for (let s = -1; s <= 1; s++) { const [x, y] = along ? [v, across + s] : [across + s, v]; map.floorTile(x, y, (cx, cy) => h(along ? cx : cy), OPEN); flags[i(x, y)] |= 4; up.push([x, y]); if (height(x, y) + 44 > h(v)) map.problems.push(`the bridge ${from}-${to} hangs too low at ${x},${y}`); }
      const kind = (v - p) % 4 === 2 ? "bridge3" : v % 2 ? "bridge1" : "bridge2"; put(kind, along ? v : across - 1, along ? across - 1 : v, along ? 0 : 1, { loose: true });
    }
  }
  for (const n of Object.values(node)) [[-1, -n.r], [-n.r, -1], [-1, n.r], [n.r, -1]].forEach(([x, y], r) => { if (!n.open.has(r)) put(`rail${n.r}_${n.who}`, n.x + x, n.y + y, r, { loose: true }); });
}
function ground() {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = i(x, y), s = steep(x, y), h = height(x, y), m = noise(x, y, 6, 22) + .5 * noise(x, y, 2, 23), side = (x - 96) / 40 + .35 * noise(x, y, 12, 24), stair = G.STAIRS.some(([a, b, w, d]) => x >= a && x < a + w && y >= b && y < b + d);
    if (!under[k]) under[k] = y > 131 && (s > 9 || h > 100) ? (s > 22 ? 156 : m > .2 ? 195 : 227) : h < G.WATER + 4 ? 24 : Math.hypot(x - 96, y - 69) < 12 ? (m > .1 ? 59 : 194) : side < -.45 ? (m > .3 ? 1 : m < -.4 ? 83 : 194) : side > .45 ? (m > .3 ? 156 : m < -.35 ? 193 : 228) : m > .35 ? 1 : m < -.35 ? 83 : 194;
    if (x < 32 || y < 32 || x > 159 || y > 159 || (s > 15 && !stair && !(flags[k] & 4) && outside(x, y, ...G.CITADEL) > 0)) { flags[k] |= 1; used[k] |= 2; }
    if (h < G.WATER) { overlay[k] = WATER; flags[k] |= 1; used[k] |= 3; }
  }
}
const HOMES = { silver: [34, 84, 64, 116], dusk: [128, 84, 158, 116] }, CROWN = { x: 96, y: 102 };
/** The white tower and its hill. The floor at the top is the map's second floor, like a platform. */
const inCrown = (x, y) => Math.abs(x) <= 8 && Math.abs(y) <= 8 && Math.abs(x) + Math.abs(y) <= 12;
function citadel() {
  const [x0, y0, x1, y1] = G.CITADEL, { x: cx, y: cy } = CROWN, onStairs = (x, y) => G.STAIRS.some(([a, b, w, d]) => x >= a - 1 && x < a + w + 1 && y >= b - 1 && y < b + d + 1);
  for (const [x, y, w, d, along] of G.STAIRS) { put(w === 9 ? "cit_stairs" : "cit_stairs_side", x, y, { y: 0, "y-": 2, x: 1, "x-": 3 }[along], { loose: true }); keep(x - 2, y - 2, x + w + 1, y + d + 1); if (along[0] === "y") { block(x - 1, y, x - 1, y + d - 1); block(x + w, y, x + w, y + d - 1); } else { block(x, y - 1, x + w - 1, y - 1); block(x, y + d, x + w - 1, y + d); } }
  const rail = (x, y, rot, ox, oy) => { if (!onStairs(ox, oy)) map.locs.push({ name: "cit_rail", x, y, rot, plane: 0 }); };
  if (PIECES.cit_rail) { for (let y = y0; y <= y1; y++) { rail(x0, y, 0, x0 - 1, y); rail(x1, y, 2, x1 + 1, y); } for (let x = x0; x <= x1; x++) { rail(x, y0, 3, x, y0 - 1); rail(x, y1, 1, x, y1 + 1); } }
  put("cit_tower", cx - 6, cy - 6); block(cx - 6, cy - 6, cx + 6, cy + 6); keep(cx - 1, cy - 9, cx + 1, cy - 7); put("cit_door", cx - 1, cy - 7, 0, { loose: true }); block(cx - 1, cy - 7, cx + 1, cy - 7); for (const n of ["cit_deck", "cit_crown"]) put(n, cx - 9, cy - 9, 0, { loose: true });
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (inCrown(x, y)) map.floorTile(cx + x, cy + y, () => G.HILL + 144, OPEN); put("cit_stairdown", cx - 1, cy - 8, 0, { plane: 1 });
  put("cit_arch", 92, 88, 0, { loose: true }); put("cit_arch", 92, 112, 0, { loose: true }); for (const x of [92, 100]) for (const y of [88, 112]) block(x, y);
  all([["cit_pillar", 86, 91], ["cit_pillar", 106, 92], ["cit_pillar", 87, 110], ["cairn", 88, 93], ["cairn", 104, 90], ["barricade", 86, 89], ["barricade", 103, 94], ["arrows", 90, 91], ["arrows", 101, 92], ["arrows", 85, 100], ["arrows", 107, 106], ["torn_silver", 85, 95], ["torn_dusk", 107, 97], ["torn_dusk", 86, 106], ["torn_silver", 106, 110], ["cit_pillar", 107, 101]]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) overlay[i(x, y)] ||= (x * 3 + y * 5) % 7 < 2 ? MARBLE : (x + y * 2) % 5 === 0 ? 0 : WHITE;
}
const at = (kit, x, y, w, d, doors, top, floor = WOOD) => house(kit, x, y, w, d, doors, PIECES[top] ? top : null, floor, { pad: 2 });
function bases() {
  for (const [who, box] of Object.entries(HOMES)) if (PIECES[`${who}_fence`]) fence(`${who}_fence`, ...box, [94, 95, 96, 97, 98].map((y) => `${who === "silver" ? "e" : "w"}${y - box[1]}`));
  put("silver_gate", 64, 94, 1, { loose: true }); put("dusk_gate", 127, 94, 1, { loose: true }); for (const x of [64, 65, 127, 128]) for (const y of [94, 98]) block(x, y); keep(56, 94, 70, 98); keep(122, 94, 136, 98);
  // ---- Argenlas, the Silverbough's
  at("silver", 35, 90, 8, 11, ["e5"], "silver_top_c"); all([["table", 38, 94], ["table", 38, 96], ["chair", 38, 95], ["chair", 39, 97], ["chair", 39, 93, 2], ["fireplace", 38, 100], ["weaponrack", 35, 98, 1], ["banner_silver", 35, 91], ["banner_silver", 35, 100], ["booth", 41, 99, 3], ["booth", 41, 100, 3], ["chest", 42, 90], ["rug", 37, 91], ["desk", 38, 90, 2], ["books", 35, 95, 3], ["candelabrum", 42, 92]]);
  at("silver", 36, 105, 8, 8, ["e4"], "silver_top_b"); all([["bed", 36, 111], ["bed", 38, 111], ["bed", 40, 111], ["bed", 36, 105], ["bed", 38, 105], ["weaponrack", 40, 105, 2], ["table", 39, 108], ["chair", 39, 109], ["candelabrum", 43, 112]]);
  at("silver", 56, 104, 7, 7, ["w3"], "silver_top_a"); all([["counter", 59, 105], ["counter", 59, 106], ["counter", 59, 107], ["counter", 59, 108], ["shelves", 62, 105, 1], ["shelves", 62, 107, 1], ["weaponrack", 60, 110], ["crates", 62, 104], ["candelabrum", 56, 110]]);
  at("silver", 56, 85, 8, 7, ["n3"], null); all([["furnace", 61, 86], ["anvil", 59, 87], ["anvil", 59, 89], ["barrel", 56, 86], ["crates", 57, 85], ["range", 56, 90, 1], ["sacks", 63, 90], ["weaponrack", 58, 85, 2]].filter(([n, x, y, r]) => free(x, y, ...size(n, r ?? 0), true)));
  all([["dummy", 46, 104], ["dummy", 46, 107], ["dummy", 46, 110], ["target", 53, 112], ["target", 48, 113], ["bench", 52, 103], ["banner_silver", 62, 93], ["banner_silver", 62, 99], ["banner_silver", 44, 103], ["roofhorn", 59, 101], ["well", 40, 86], ["cairn", 46, 88], ["bench", 44, 89], ["woodpile", 53, 86], ["weaponrack", 52, 107]]);
  // ---- Nocthalas, the Duskbloom's
  at("dusk", 150, 90, 8, 11, ["w5"], "dusk_top_c", MARBLE); all([["books", 157, 91, 1], ["books", 157, 93, 1], ["books", 157, 97, 1], ["books", 157, 99, 1], ["desk", 153, 100], ["table", 152, 94], ["table", 152, 96], ["chair", 152, 95], ["chair", 153, 97], ["booth", 151, 99, 1], ["booth", 151, 100, 1], ["chest", 150, 90], ["rug", 153, 91], ["banner_dusk", 157, 95], ["candelabrum", 150, 92], ["shelves", 154, 90, 2], ["shelves", 155, 90, 2]]);
  at("dusk", 149, 105, 8, 8, ["w4"], "dusk_top_b", MARBLE); all([["bed", 149, 111], ["bed", 151, 111], ["bed", 153, 111], ["bed", 155, 111], ["books", 151, 105, 2], ["books", 152, 105, 2], ["desk", 154, 105, 2], ["table", 152, 108], ["chair", 152, 109], ["candelabrum", 156, 106]]);
  at("dusk", 130, 104, 7, 7, ["e3"], "dusk_top_a", MARBLE); all([["counter", 133, 105], ["counter", 133, 106], ["counter", 133, 107], ["counter", 133, 108], ["shelves", 130, 105, 3], ["shelves", 130, 107, 3], ["books", 131, 110], ["candelabrum", 136, 110]]);
  at("dusk", 129, 85, 7, 7, ["n3"], "dusk_top_a", MARBLE); all([["loom", 130, 86], ["loom", 133, 86], ["table", 131, 89], ["chair", 131, 88, 2], ["shelves", 129, 90, 3], ["candelabrum", 135, 85]]);
  all([["trebuchet", 138, 103], ["trebuchet", 143, 109], ["trebuchet", 137, 111], ["moonwell", 139, 86], ["banner_dusk", 130, 93], ["banner_dusk", 130, 99], ["banner_dusk", 148, 103], ["roofhorn", 133, 101], ["bench", 146, 88], ["cairn", 146, 86], ["crates", 147, 110], ["crates", 141, 107], ["barrel", 148, 86], ["bench", 142, 104]]);
}
function settlements() {
  // ---- Linden Low
  at("pale", 60, 50, 7, 6, ["e2"], "pale_top_a"); all([["booth", 63, 50, 3], ["booth", 63, 51, 3], ["booth", 63, 52, 3], ["booth", 63, 53, 3], ["booth", 63, 54, 3], ["booth", 63, 55, 3], ["chest", 60, 50], ["books", 60, 53, 3], ["candelabrum", 66, 55]]);
  at("pale", 60, 61, 6, 7, ["e3"], "pale_top_b"); all([["bed", 60, 66], ["bed", 62, 66], ["table", 61, 63], ["chair", 61, 62, 2], ["range", 62, 61, 2], ["shelves", 60, 61, 2]]);
  at("pale", 81, 60, 7, 6, ["w3"], "pale_top_a"); all([["counter", 84, 61], ["counter", 84, 62], ["counter", 84, 63], ["counter", 84, 64], ["shelves", 87, 61, 1], ["shelves", 87, 63, 1], ["barrel", 86, 65], ["sacks", 85, 65]]);
  all([["signpost", 82, 53], ["bench", 70, 64], ["campfire", 69, 67], ["woodpile", 66, 58], ["target", 64, 58], ["banner_silver", 68, 48], ["roofhorn", 79, 49], ["well", 66, 68], ["cairn", 80, 68]]);
  // ---- Mournmere
  at("pale", 125, 47, 7, 6, ["w3"], "pale_top_a"); all([["range", 127, 52], ["table", 128, 49], ["chair", 128, 50], ["bed", 131, 47], ["shelves", 129, 52], ["candelabrum", 125, 47], ["loom", 126, 47, 2]]);
  at("pale", 142, 58, 6, 7, ["w3"], "pale_top_b"); all([["bed", 146, 63], ["bed", 146, 58], ["table", 143, 63], ["chair", 143, 62, 2], ["books", 144, 64], ["chest", 142, 58]]);
  at("pale", 124, 72, 7, 6, ["w3"], "pale_top_a"); all([["sickbed", 127, 72], ["sickbed", 129, 72], ["sickbed", 127, 76], ["sickbed", 129, 76], ["shelves", 124, 72, 2], ["shelves", 125, 72, 2], ["table", 124, 77]]);
  all([["signpost", 111, 53], ["bench", 122, 67], ["campfire", 121, 70], ["sacks", 124, 54], ["banner_dusk", 123, 48], ["roofhorn", 112, 48], ["cairn", 112, 68], ["bench", 134, 70]]);
  // ---- Lanternfall
  at("pale", 83, 127, 7, 6, ["e2"], "pale_top_a"); all([["furnace", 84, 130], ["anvil", 86, 128], ["barrel", 83, 127], ["crates", 84, 127], ["weaponrack", 87, 132]]);
  at("pale", 103, 127, 7, 6, ["w2"], "pale_top_a"); all([["bed", 108, 131], ["bed", 108, 127], ["table", 105, 128], ["chair", 105, 129], ["desk", 104, 132], ["books", 106, 132], ["candelabrum", 103, 127]]);
  all([["signpost", 98, 116], ["bench", 90, 128], ["campfire", 101, 127], ["banner_silver", 88, 124], ["banner_dusk", 104, 124], ["flower_pale", 91, 127], ["flower_pale", 99, 130], ["ruinarch", 94, 129]]);
}
/** The Quiet Field: Seren in her pool, and the beds of leaves for both sides' dead. */
function field() {
  put("seren", 95, 68, 0, { loose: true }); block(95, 68, 97, 70); for (let k = 0; k < 4; k++) { put("bier_silver", 86, 64 + 3 * k); put("bier_dusk", 105, 64 + 3 * k); } put("greathorn", 95, 77); put("oathstone", 95, 60); put("letterbox", 100, 58); put("bench", 91, 61); put("bench", 100, 61);
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, x = Math.round(96 + 5.6 * Math.cos(a)), y = Math.round(69 + 5.6 * Math.sin(a)); if (free(x, y) && k % 6 !== 0) put("flower_pale", x, y, k & 3); }
  for (let y = 58; y <= 80; y++) for (let x = 85; x <= 107; x++) if (Math.hypot(x - 96, y - 69) < 12) used[i(x, y)] |= 2;
}
const GRAVE = [89, 155];
const TRAPS = [["snare", 88, 42], ["snare", 104, 45], ["spikes", 82, 40], ["spikes", 110, 41], ["snare", 72, 43], ["snare", 120, 42], ["spikes", 90, 51], ["spikes", 102, 52], ["snare", 60, 42], ["spikes", 133, 41], ["spikes", 92, 143], ["snare", 60, 144], ["spikes", 131, 144], ["snare", 78, 150], ["snare", 108, 150]].filter(([n, x, y]) => PIECES[n]);
function build() {
  treetops(); citadel(); bases(); settlements(); field();
  for (const [x, y] of [[96, 38]]) keep(x - 6, y - 8, x + 6, y + 6); for (const [n, x, y] of TRAPS) { put(n, x, y, 0, { loose: true }); keep(x - 1, y - 1, x + 1, y + 1); }
  put("emptygrave", ...GRAVE, 0, { loose: true }); keep(GRAVE[0] - 1, GRAVE[1] - 1, GRAVE[0] + 1, GRAVE[1] + 2);
  const pave = (points, wide = 2.6, id = GRAVEL) => road(points, wide, id, (x, y) => !G.STAIRS.some(([a, b, w, d]) => x >= a && x < a + w && y >= b && y < b + d) && outside(x, y, ...G.CITADEL) > 0 && !overlay[i(x, y)]);
  pave([[96.5, 34], [96.5, 50], [104, 56], [103.5, 62]]); pave([[96.5, 50], [89, 56], [89.5, 62]]); pave([[89.5, 76], [96.5, 81]]); pave([[103.5, 76], [96.5, 81]]);
  pave([[89, 57], [80, 53], [68, 52.5]]); pave([[104, 57], [112, 53], [123, 51]]); pave([[68, 52], [68, 72], [67, 96.5]]); pave([[123, 51], [122, 70], [126, 82], [125, 96.5]]); pave([[56, 96.5], [78, 96.5]]); pave([[115, 96.5], [136, 96.5]]); pave([[67, 96], [66, 118], [80, 116], [96.5, 119]]); pave([[125, 96], [126, 118], [112, 116], [96.5, 119]]); pave([[96.5, 119], [91, 124], [91, 130], [96.5, 134], [96.5, 139]]); pave([[91, 129], [81, 127], [72, 131]]); pave([[96.5, 134], [112, 130], [120, 131]]); pave([[90, 71], [80, 70], [68, 70]], 2); pave([[103, 71], [112, 70], [122, 70]], 2);
  pave([[47, 103], [47, 90], [44, 95]], 1.8, WHITE); pave([[145, 103], [145, 90], [149, 95]], 1.8, WHITE);
  ground();
  if (PIECES.jetty) { put("jetty", 124, 62, 1, { loose: true }); for (let x = 124; x <= 127; x++) for (let y = 62; y <= 63; y++) flags[i(x, y)] &= ~1; }
  const calm = (x, y) => !(flags[i(x, y)] & 1) && steep(x, y) < 9 && !shaded(x, y), inHill = (x, y) => outside(x, y, ...G.CITADEL) < 6, inField = (x, y) => Math.hypot(x - 96, y - 69) < 14, home = (x, y) => Object.values(HOMES).some((b) => outside(x, y, ...b) < 1);
  /** Plants where nobody can walk anyway. */
  const beyond = (tries, [x0, y0, x1, y1], names, gap, test = () => true) => { for (let k = 0; k < tries; k++) { const x = Math.floor(x0 + map.rng() * (x1 - x0)), y = Math.floor(y0 + map.rng() * (y1 - y0)), name = names[k % names.length], [w, d] = size(name, 0); if (test(x, y) && free(x - gap, y - gap, w + 2 * gap, d + 2 * gap, true)) put(name, x, y, k & 3); } };
  // the peaks: ore in the crevices' sides, and rock on top
  const rocky = []; for (let y = 134; y < 158; y++) for (let x = 38; x < 155; x++) { const d = G.crevice(x + .5, y + .5); if (d > 1.1 && d < 1.9 && !(flags[i(x, y)] & 1) && free(x, y)) rocky.push([x, y]); } const ores = ["ore_iron", "ore_coal", "ore_iron", "ore_coal", "ore_mithril"]; for (let k = 0; k < 16; k++) { const [x, y] = rocky[Math.floor((k + .5) * rocky.length / 16)] ?? []; if (x && free(x, y)) put(ores[k % 5], x, y, k & 3); }
  beyond(420, [30, 134, 162, 170], ["crag", "boulder", "crag"], 0, (x, y) => (flags[i(x, y)] & 1) !== 0 && G.crevice(x + 2, y + 2) > 4.2);
  const wood = (x, y) => calm(x, y) && !inHill(x, y) && !inField(x, y) && !home(x, y), of = (kind) => (x, y) => { const side = (x - 96) / 40 + .35 * noise(x, y, 12, 24); return wood(x, y) && (kind === "silver" ? side < -.2 : kind === "dusk" ? side > .2 : Math.abs(side) < .55); };
  for (const who of ["silver", "dusk", "pale"]) { scatter(520, [33, 33, 159, 134], [`tall_${who}`, `tree_${who}`, `tree_${who}`], 1, of(who)); scatter(90, [33, 33, 159, 134], [`sapling_${who}`], 1, of(who)); scatter(200, [33, 33, 159, 138], [`flower_${who}`], 0, of(who)); }
  // outside the walk, so that the wood doesn't end where the players do
  beyond(330, [22, 20, 170, 32], ["tall_silver", "tall_pale", "tree_pale"], 1, (x) => x < 110); beyond(330, [22, 20, 170, 32], ["tall_dusk", "tall_pale"], 1, (x) => x > 96); beyond(300, [18, 32, 31, 135], ["tall_silver", "tree_silver"], 1); beyond(300, [160, 32, 173, 135], ["tall_dusk", "tree_dusk"], 1);
  scatter(110, [36, 36, 156, 132], ["oldblood"], 0, wood); scatter(110, [36, 36, 156, 132], ["arrows", "cairn", "rootarch", "barricade", "boulder"], 1, wood); scatter(14, [40, 40, 150, 130], ["carvedtree", "letterbox"], 2, wood); scatter(6, [44, 36, 150, 76], ["ruinarch"], 2, wood);
  scatter(900, [33, 33, 159, 134], ["fern", "tuft", "fern", "stone_small", "mushrooms"], 0, wood); scatter(200, [34, 85, 158, 115], ["flower_silver", "tuft"], 0, (x, y) => calm(x, y) && outside(x, y, ...HOMES.silver) === 0); scatter(200, [34, 85, 158, 115], ["flower_dusk", "fern"], 0, (x, y) => calm(x, y) && outside(x, y, ...HOMES.dusk) === 0); scatter(80, [120, 54, 142, 72], ["reeds"], 0, (x, y) => height(x, y) < 47 && calm(x, y));
  soften([GRAVEL]);
}
build();
/** The client draws no more than five locs on a tile and drops the rest without a word; one is left free for the dead. */
const crowd = new Map(); for (const l of map.locs) { if ((map.PIECES[l.name].shape ?? 10) !== 10) continue; const [w, d] = map.size(l.name, l.rot); for (let x = l.x; x < l.x + w; x++) for (let y = l.y; y < l.y + d; y++) { const key = `${x},${y},${l.plane ?? 0}`, n = (crowd.get(key) ?? 0) + 1; crowd.set(key, n); if (n === 5) map.problems.push(`more than four locs at ${key}`); } }
if (map.problems.some((p) => p.startsWith("more than four"))) throw new Error(map.problems.join("; ").slice(0, 400));
module.exports = { ...map, G, node, up, steep, PLACE: { up, homes: HOMES, crown: CROWN, traps: TRAPS, grave: GRAVE } };
if (require.main === module) { const n = {}; for (const l of map.locs) n[l.name] = (n[l.name] ?? 0) + 1; console.log(map.locs.length, "placed", up.length, "tiles in the trees", JSON.stringify(n)); if (map.problems.length) console.log("PROBLEMS", map.problems.length, map.problems.slice(0, 40)); }
