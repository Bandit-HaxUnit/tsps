"use strict";
// Sanctevere's map: the ground's colours and where every piece stands. ground.cjs has the lie of the land, below.cjs the rooms.
//   node layout.cjs            counts what stands where
const fs = require("node:fs"), path = require("node:path");
const { createMap, noise, outside } = require("./map.cjs"), G = require("./ground.cjs");
const { LAKE, A, B, C, TERRACES, CITY, STAIRS } = G, BASE = { x: 1344, y: 6080 }, N = 192;
const WATER = 5, SETTS = 122, FLAGS = 197, WOOD = 273, PATH = 214, SLAB = 196, MARBLE = 253, CARPET = 381, GOLDEN = 75;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const KITS = { white: { door: "white_door", window: ["white_window"], plain: ["white_plain", "white_pier", "white_plain"] }, cream: { door: "cream_door", window: ["cream_window"], plain: ["cream_plain", "cream_plain", "cream_pier"] }, cath: { door: "cath_door", window: ["cath_window"], plain: ["cath_pier"] } };
const map = createMap({ N, BASE, PIECES, KITS, seed: 57, land: G.land }), { height, i, overlay, under, flags, used, level, size, house, fence, wall, scatter, road, soften, free, walls } = map;
const put = (name, ...rest) => PIECES[name] && map.put(name, ...rest), all = (list) => { for (const [n, x, y, r] of list) put(n, x, y, r ?? 0); };
const steep = (x, y) => { const h = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]; return Math.max(...h) - Math.min(...h); };
const lay = (x0, y0, x1, y1, id) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!(flags[i(x, y)] & 1)) overlay[i(x, y)] = id; };
const keep = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) used[i(x, y)] |= 2; };
const block = (x0, y0, x1 = x0, y1 = y0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { flags[i(x, y)] |= 1; used[i(x, y)] |= 3; } };
const roofed = (x, y) => (flags[i(x, y)] & 4) !== 0, inCity = (x, y) => x >= CITY[0] && x <= CITY[2] && y >= CITY[1] && y <= CITY[3];

/** The cathedral. Its nave is x 88..104; NAVE, CROSS and CHOIR are where its parts begin. */
const CATH = { x0: 88, x1: 104, front: 90, nave: 95, cross: 119, choir: 128, end: 139, west: 79, east: 113 };
function cathedral() {
  const { x0, x1, front, nave, cross, choir, end, west, east } = CATH, inside = (x, y) => (x >= x0 && x <= x1 && y >= nave && y <= end) || (x >= west && x <= east && y >= cross && y < choir);
  const doors = { [`s95,${nave}`]: 1, [`s96,${nave}`]: 1, [`s97,${nave}`]: 1, [`w${west},123`]: 1, [`e${east},123`]: 1, [`w${x0},133`]: 1, [`e${x1},133`]: 1 };
  for (let y = nave - 1; y <= end + 1; y++) for (let x = west - 1; x <= east + 1; x++) {
    if (inside(x, y)) { overlay[i(x, y)] = Math.abs(x - 96) <= 1 ? CARPET : (x + y) & 1 ? MARBLE : SLAB; flags[i(x, y)] |= 4; used[i(x, y)] |= 2; }
    const kind = (key, n) => doors[key] ? "cath_door" : n % 4 === 1 ? "cath_window" : n % 4 === 3 ? "cath_pier" : "cath_plain";
    const add = (side, dx, dy, tx, ty, rot, n) => { if (inside(x, y) && !inside(x + dx, y + dy)) { const name = kind(`${side}${x},${y}`, n), key = `${tx},${ty},${rot}`; if (!walls.has(key)) { walls.add(key); map.locs.push({ name, x: tx, y: ty, rot, plane: 0 }); used[i(tx, ty)] |= 2; } } };
    add("w", -1, 0, x, y, 0, y); add("e", 1, 0, x, y, 2, y); add("s", 0, -1, x, y - 1, 1, x); add("n", 0, 1, x, y + 1, 3, x);
  }
  const up = (name, x, y, rot = 0) => put(name, x, y, rot, { plane: 1 });
  put("cath_towerbase", x0, front); put("cath_towerbase", x1 - 4, front); up("cath_tower", x0, front); up("cath_tower", x1 - 4, front); up("cath_front", x0, nave - 1); put("cath_portal", 94, nave - 1, 0, { loose: true });
  for (let k = 0; k < 3; k++) up("cath_nave", x0, nave + 8 * k); up("cath_cross", x0, cross); up("cath_arm", west, cross); up("cath_arm", x1 + 1, cross, 2); up("cath_choir", x0, choir);
  for (const y of [nave + .5, nave + 4.5].flatMap((b) => [0, 8, 16].map((d) => Math.floor(b) + d)).concat([129, 133 + 2, 138])) for (const x of [x0 - 1, x1 + 1]) if (!(used[i(x, y)] & 1) && Math.abs(y - 133) > 1) put("buttress", x, y, 0, { loose: true }), block(x, y);
  // ---- inside
  for (const y of [97, 101, 105, 109, 113, 117]) for (const x of [91, 101]) put("navepillar", x, y); for (const [x, y] of [[91, 119], [101, 119], [91, 127], [101, 127], [91, 131], [101, 131], [91, 136], [101, 136]]) put("navepillar", x, y);
  for (let y = 99; y <= 115; y += 2) if (y !== 107) { const w = size("pew", 0)[0]; put("pew", 95 - w, y); put("pew", 98, y); }
  all([["highaltar", 94, 134], ["hierseat", 95, 137], ["lectern", 99, 130], ["pulpit", 98, 120], ["candelabrum", 92, 134], ["candelabrum", 100, 134], ["organ", 80, 126 - 1, 0], ["listenbox", 81, 120], ["listenbox", 84, 120], ["candlerack", 107, 120], ["candlerack", 110, 120], ["altar", 109, 126], ["candelabrum", 107, 126], ["candelabrum", 112, 126], ["offering", 94, 96], ["offering", 98, 96], ["bellropes", 102, 96], ["statue_pray", 89, 97], ["statue_bless", 89, 105], ["statue_pray", 103, 105], ["statue_bless", 103, 113], ["statue_pray", 89, 113], ["candelabrum", 93, 118], ["candelabrum", 99, 118], ["banner", 92, 139], ["banner", 100, 139]]);
  for (let x = x0; x <= x1; x++) if (x < 95 || x > 97) wall("rail", x, 128, 3); keep(95, nave, 97, 133);
}
/** Terraces: a wall a tile thick round each, with piers where its faces meet. */
function terraces() {
  const onStairs = (x, y) => STAIRS.some(([a, b, w, d]) => x >= a && x < a + w && y >= b && y < b + d);
  for (const [x0, y0, x1, y1] of TERRACES) {
    for (let y = y0 - 1; y <= y1 + 1; y++) for (const x of [x0 - 1, x1 + 1]) if (!onStairs(x, y)) block(x, y); for (let x = x0 - 1; x <= x1 + 1; x++) for (const y of [y0 - 1, y1 + 1]) if (!onStairs(x, y)) block(x, y);
    const face = (x, y, rot, bx, by) => { if (!onStairs(bx, by) && !onStairs(x, y)) wall("rampart", x, y, rot); };
    for (let y = y0; y <= y1; y++) { face(x0 - 2, y, 2, x0 - 1, y); face(x1 + 2, y, 0, x1 + 1, y); } for (let x = x0; x <= x1; x++) { face(x, y0 - 2, 1, x, y0 - 1); face(x, y1 + 2, 3, x, y1 + 1); }
    for (const [x, y] of [[x0 - 1, y0 - 1], [x1 + 1, y0 - 1], [x0 - 1, y1 + 1], [x1 + 1, y1 + 1]]) put("pier_statue", x, y, 0, { loose: true });
  }
  for (const [x, y, w, d, along] of STAIRS) {
    put(w === 9 ? "stairs_main" : "stairs_side", x, y, along === "y" ? 0 : along === "x" ? 1 : 3, { loose: true }); keep(x - 1, y - 1, x + w, y + d);
    if (along === "y") { block(x - 1, y, x - 1, y + d - 1); block(x + w, y, x + w, y + d - 1); } else { block(x, y - 1, x + w - 1, y - 1); block(x, y + d, x + w - 1, y + d); }
  }
}
function citywall() {
  const [x0, y0, x1, y1] = CITY, gate = (x) => x >= 92 && x <= 100, kind = (n) => ["plain", "pier", "plain", "banner", "plain", "pier", "plain", "plain"][n % 8];
  for (let y = y0; y <= y1; y++) for (const [x, rot] of [[x0, 0], [x1, 2]]) wall(y === 98 || y === 99 ? "cwall_door" : `cwall_${kind(y)}`, x, y, rot);
  for (let x = x0; x <= x1; x++) { if (!gate(x)) wall(`cwall_${kind(x)}`, x, y0 - 1, 1); wall(x === 82 || x === 83 ? "cwall_door" : `cwall_${kind(x + 3)}`, x, y1 + 1, 3); }
  for (const [x, y] of [[x0 - 1, y0 - 2], [x1 - 1, y0 - 2], [x0 - 1, y1], [x1 - 1, y1], [70, y0 - 2], [120, y0 - 2], [70, y1], [120, y1], [x0 - 1, 72], [x1 - 1, 72], [x0 - 1, 124], [x1 - 1, 124]]) { put("walltower", x, y, 0, { loose: true }); block(x, y, x + 2, y + 2); }
  put("citygate", 92, y0 - 2, 0, { loose: true }); for (const x of [92, 93, 99, 100]) block(x, y0 - 2, x, y0); keep(93, y0 - 6, 99, y0 + 3);
}
function houses() {
  const at = (kit, x, y, w, d, doors, top, h, floor = WOOD) => house(kit, x, y, w, d, doors, top, floor, { h, pad: 0 });
  // ---- by the market
  at("cream", 70, 52, 12, 9, ["e4"], "top_inn", A); all([["counter", 71, 57], ["counter", 72, 57], ["counter", 73, 57], ["barrel", 70, 58], ["barrel", 70, 59], ["shelves", 72, 60], ["shelves", 73, 60], ["fireplace", 76, 60], ["table", 76, 54], ["chair", 76, 55], ["chair", 77, 53, 2], ["table", 79, 58], ["chair", 79, 57, 2], ["table", 71, 53], ["chair", 71, 54], ["range", 74, 52, 2], ["candelabrum", 81, 60], ["candelabrum", 81, 52], ["rug", 78, 55]]);
  at("white", 110, 52, 10, 8, ["w4"], "top_c", A); for (let y = 52; y <= 58; y++) put("booth", 114, y, 3); all([["chest", 118, 52], ["chest", 118, 58], ["books", 119, 54, 1], ["books", 119, 56, 1], ["desk", 116, 55, 1], ["candelabrum", 110, 52], ["candelabrum", 110, 59]]);
  at("cream", 124, 52, 9, 8, ["w4"], "top_d", A); all([["furnace", 130, 57], ["anvil", 128, 56], ["barrel", 132, 52], ["crates", 130, 52], ["shelves", 126, 59], ["sacks", 124, 59], ["table", 126, 52], ["weaponrack", 128, 59]]);
  at("white", 60, 54, 7, 6, ["e3"], "top_a", A); all([["candlevat", 61, 58], ["candlevat", 64, 58], ["table", 61, 55], ["shelves", 60, 57, 3], ["candles", 63, 55], ["bed", 65, 54], ["toyknight", 64, 56], ["crates", 60, 54]]);
  // ---- west: the barracks and three homes
  at("white", 48, 84, 10, 15, ["e7", "e8"], "top_keep", A); all([["bed", 48, 85], ["bed", 50, 85], ["bed", 52, 85], ["bed", 54, 85], ["bed", 48, 97], ["bed", 50, 97], ["weaponrack", 54, 98]]); all([["table", 50, 91], ["chair", 50, 90, 2], ["chair", 51, 92], ["desk", 49, 94], ["chair", 49, 93, 2], ["chest", 56, 84, 2], ["fireplace", 50, 88, 2], ["candelabrum", 57, 84], ["candelabrum", 57, 98], ["banner", 48, 91], ["books", 48, 95, 3]]);
  at("cream", 48, 107, 6, 7, ["e3"], "top_b", A); all([["bed", 48, 112], ["bed", 50, 112], ["table", 49, 108], ["chair", 49, 109], ["fireplace", 51, 107, 2], ["chest", 52, 113]]);
  at("white", 48, 118, 7, 6, ["e3"], "top_a", A); all([["bed", 48, 122], ["table", 50, 119], ["chair", 50, 120], ["loom", 51, 123], ["shelves", 48, 118, 2], ["rug", 50, 121]]);
  at("cream", 48, 129, 6, 7, ["e3"], "top_b", A); all([["bed", 48, 134], ["table", 49, 130], ["chair", 49, 131], ["barrel", 48, 129], ["shelves", 52, 135]]);
  // ---- east: the House of Rest, two homes
  at("white", 133, 70, 11, 9, ["s2"], "top_rest", A); all([["sickbed", 136, 70], ["sickbed", 138, 70], ["sickbed", 140, 70], ["sickbed", 142, 70], ["sickbed", 136, 76], ["sickbed", 138, 76], ["sickbed", 140, 76], ["sickbed", 142, 76], ["table", 134, 77], ["shelves", 133, 70, 2], ["shelves", 134, 70, 2], ["candelabrum", 143, 73], ["altar", 142, 73]]);
  at("cream", 137, 84, 7, 6, ["w3"], "top_a", A); all([["bed", 142, 84], ["bed", 142, 88], ["table", 138, 85], ["chair", 138, 86], ["fireplace", 139, 89], ["chest", 137, 89]]);
  at("white", 138, 96, 6, 7, ["w3"], "top_b", A); all([["bed", 142, 96], ["table", 140, 101], ["chair", 140, 100, 2], ["books", 138, 102], ["books", 139, 102], ["rug", 139, 98]]);
  // ---- on the first terrace: the Hall of the Hierarchs and the archive
  at("white", 65, 71, 17, 8, ["n12", "n13"], "top_gallery", B, FLAGS); for (let k = 0; k < 7; k++) put(`portrait${k % 5}`, 66 + 2 * k + (k > 4 ? 1 : 0), 71, 2); for (let k = 0; k < 5; k++) put(`portrait${(k + 2) % 5}`, 66 + 2 * k, 78, 0); all([["statue_bless", 73, 75], ["statue_pray", 68, 75], ["candelabrum", 65, 71], ["candelabrum", 81, 71], ["candelabrum", 65, 78], ["candelabrum", 81, 78], ["desk", 78, 74, 1], ["bench", 70, 75], ["bench", 75, 74]]);
  at("white", 110, 71, 15, 8, ["n4"], "top_archive", B); for (const x of [110, 111, 116, 117, 118, 119, 120, 121, 122, 123]) put("books", x, 71, 2); for (const x of [112, 113, 117, 118, 119, 122, 123]) put("books", x, 78); all([["lectern", 114, 72], ["table", 117, 74], ["chair", 117, 75], ["chair", 118, 73, 2], ["desk", 121, 75], ["chair", 121, 74, 2], ["candelabrum", 124, 71], ["candelabrum", 110, 78], ["rug", 113, 75]]);
  at("cream", 63, 86, 6, 6, ["e3"], "top_e", B); all([["bed", 63, 90], ["table", 65, 87], ["chair", 65, 88], ["books", 67, 91]]);;
  at("cream", 63, 120, 6, 6, ["e3"], "top_e", B); all([["bed", 63, 124], ["table", 65, 121], ["chair", 65, 122], ["chest", 66, 125]]);
  at("white", 124, 86, 6, 6, ["w3"], "top_e", B); all([["bed", 128, 90], ["table", 126, 87], ["chair", 126, 88], ["shelves", 125, 91]]);
  at("white", 124, 126, 6, 6, ["w3"], "top_e", B); all([["bed", 128, 126], ["bed", 128, 130], ["table", 125, 131], ["fireplace", 126, 126, 2]]);
  // ---- at the top: the Hierarch's palace, and the sacristy against the choir's west side
  at("white", 107, 97, 12, 13, ["w6"], "top_palace", C, FLAGS); all([["desk", 112, 107], ["chair", 112, 106, 2], ["bed", 117, 107], ["books", 108, 109], ["books", 109, 109], ["books", 110, 109], ["fireplace", 114, 109], ["table", 110, 99], ["chair", 110, 98, 2], ["chair", 111, 100], ["chest", 117, 97, 2], ["candelabrum", 107, 97], ["candelabrum", 118, 101], ["candelabrum", 107, 109], ["portrait0", 114, 97, 2], ["portrait3", 116, 97, 2], ["banner", 118, 104], ["rug", 112, 103], ["lectern", 108, 105]]);
  sacristy();
}
/** A room against the choir's west side. Its east wall is the cathedral's own. */
function sacristy() {
  const [x0, y0, w, d] = [80, 130, 8, 9]; for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) { overlay[i(x, y)] = (x + y) & 1 ? MARBLE : SLAB; flags[i(x, y)] |= 4; used[i(x, y)] |= 2; }
  const kind = (n) => ["cath_plain", "cath_window", "cath_plain", "cath_pier"][n % 4]; for (let y = y0; y < y0 + d; y++) wall(kind(y), x0, y, 0); for (let x = x0; x < x0 + w; x++) { wall(kind(x), x, y0 - 1, 1); wall(kind(x), x, y0 + d, 3); }
  put("top_sacristy", x0, y0, 0, { plane: 1 }); all([["cryptdoor", 81, 136], ["vestments", 84, 130], ["shelves", 80, 130, 3], ["candles", 81, 132], ["candelabrum", 80, 134], ["candelabrum", 86, 138]]);
}
function ground() {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = i(x, y), s = steep(x, y), h = height(x, y), m = noise(x, y, 5, 22) + .5 * noise(x, y, 2, 23), city = inCity(x, y);
    if (!under[k]) under[k] = city ? (m > .2 ? 51 : 47) : h < LAKE + 9 ? 24 : s > 10 ? 83 : m > .35 ? 51 : m < -.4 ? 83 : 47;
    if (x < 32 || y < 32 || x > 159 || y > 159 || (s > 15 && !roofed(x, y) && !STAIRS.some(([a, b, w, d]) => x >= a && x < a + w && y >= b && y < b + d))) { flags[k] |= 1; used[k] |= 2; }
    if (h < LAKE + 3.5 && !(G.onRoad(x) && y < 50)) { overlay[k] = WATER; flags[k] |= 1; used[k] |= 3; }
  }
}
function build() {
  houses(); cathedral(); terraces(); citywall(); ground();
  const clear = (x, y) => !roofed(x, y), pave = (points, wide, id = SETTS) => road(points, wide, id, clear);
  // ---------------------------------------------------------------- streets
  for (let y = 0; y < 48; y++) for (let x = 93; x <= 99; x++) { overlay[i(x, y)] = Math.abs(x - 96) === 3 ? SLAB : FLAGS; used[i(x, y)] |= 2; if (y >= 32) flags[i(x, y)] &= ~1; } for (let y = 6; y < 44; y++) if (y % 6 === 0) for (const x of [92, 100]) put("lamp", x, y, 0, { loose: true }), block(x, y);
  for (let y = 48; y < 95; y++) for (let x = 93; x <= 99; x++) if (clear(x, y) && !(flags[i(x, y)] & 1)) { overlay[i(x, y)] = Math.abs(x - 96) === 3 ? SLAB : FLAGS; used[i(x, y)] |= 2; }
  for (let y = 50; y <= 65; y++) for (let x = 84; x <= 108; x++) if (clear(x, y)) { overlay[i(x, y)] ||= (x * 3 + y * 5) % 7 === 0 ? SLAB : SETTS; used[i(x, y)] |= 2; }
  for (let y = 84; y <= 94; y++) for (let x = 76; x <= 116; x++) if (clear(x, y) && !(flags[i(x, y)] & 1)) { overlay[i(x, y)] ||= x % 4 === 0 || y % 4 === 0 ? SETTS : SLAB; used[i(x, y)] |= 2; }
  const ring = (x0, y0, x1, y1, wide, id) => pave([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], wide, id);
  pave([[57, 63], [84, 62]], 3); pave([[108, 62], [135, 63]], 3); pave([[57, 63], [57, 102], [56, 148], [96, 150.5], [135, 148], [134.5, 102], [135, 63]], 3); pave([[67, 57], [69, 62]], 2); pave([[122, 56], [122, 62]], 2); pave([[82, 56], [86, 56]], 2); pave([[109, 56], [106, 56]], 2); pave([[47, 99], [57, 99]], 2.4); pave([[146, 99], [135, 99]], 2.4); pave([[83, 152], [83, 150]], 2.4); pave([[57, 108], [60, 108]], 3); pave([[136, 108], [132, 108]], 3);
  for (const [x, y] of [[54, 110], [55, 121], [54, 132]]) pave([[x, y], [57, y]], 1.6); for (const [x, y] of [[136, 87], [137, 99], [132, 74]]) pave([[x, y], [135, y]], 1.6); pave([[77, 80], [78, 82], [92, 79]], 2.6); pave([[114, 80], [114, 82], [101, 79]], 2.6);
  pave([[71, 81.5], [70, 90], [70, 140], [71, 145], [122, 145], [122, 140], [122, 90], [121, 81.5]], 2.4); pave([[71, 82], [121, 82]], 2.4); for (const [a, b] of [[[69, 89], [70, 89]], [[69, 123], [70, 123]], [[123, 89], [122, 89]], [[123, 129], [122, 129]]]) pave([a, b], 1.6); pave([[62, 108], [70, 108]], 2.4); pave([[130, 108], [122, 108]], 2.4);
  pave([[86, 90], [85, 100], [84, 112], [78, 116], [77, 123], [78.5, 123]], 2.2, SLAB); pave([[106, 91], [106, 114], [115, 116], [115, 123], [113.5, 123]], 2, SLAB); pave([[74, 102], [84, 102]], 2, SLAB); pave([[118, 114], [114, 115]], 2, SLAB); pave([[115, 123], [115, 134], [105, 133]], 2, SLAB);
  // ---------------------------------------------------------------- the market square
  put("fountain", 94, 57); keep(92, 55, 100, 63); all([["stall_bread", 86, 60, 0], ["stall_fruit", 86, 54, 0], ["stall_cloth", 104, 60, 0], ["stall_herbs", 104, 54, 0], ["stall_relics", 102, 50, 2], ["notice", 88, 51, 2], ["signpost", 91, 50], ["bellpost", 101, 64], ["lamp", 91, 55], ["lamp", 101, 55], ["lamp", 91, 64], ["lamp", 85, 65], ["lamp", 107, 65], ["bench", 92, 64], ["bench", 98, 64], ["banner", 91, 65], ["banner", 101, 65], ["well", 122, 58], ["crates", 90, 60], ["sacks", 84, 54], ["barrel", 107, 54], ["dovecote", 88, 57], ["cart", 116, 63], ["barrel", 83, 51], ["crates", 68, 60]]);
  put("stall_tools", 126, 62, 0); all([["woodpile", 133, 54, 1], ["barrel", 68, 55], ["beehive", 60, 62], ["bench", 111, 61], ["bench", 74, 63], ["lamp", 109, 60], ["lamp", 83, 62], ["statue_bless", 64, 64], ["statue_pray", 128, 65]]);
  // ---------------------------------------------------------------- the knights' yard
  for (let y = 71; y <= 81; y++) for (let x = 48; x <= 55; x++) { overlay[i(x, y)] = PATH; used[i(x, y)] |= 2; } all([["dummy", 49, 73], ["dummy", 49, 76], ["dummy", 49, 79], ["weaponrack", 52, 81], ["bench", 52, 71], ["banner", 55, 71], ["banner", 55, 81], ["barrel", 48, 81], ["lamp", 59, 82], ["lamp", 59, 92]]);
  // ---------------------------------------------------------------- the first terrace
  for (let y = 95; y <= 139; y += 8) { for (const [x, r] of [[67, 1], [125, 3]]) if (free(x, y, 1, 1, true) && Math.abs(y - 108) > 3) put(y % 16 === 15 ? "statue_bless" : "statue_pray", x, y, r); } for (const y of [94, 102, 114, 134, 142]) for (const x of [71, 121]) if (free(x, y, 1, 1)) put("lamp", x, y);
  all([["bench", 83, 80], ["bench", 107, 80], ["lamp", 90, 78], ["lamp", 102, 78], ["dovecote", 88, 74], ["dovecote", 104, 74], ["statue_pray", 90, 72], ["statue_bless", 102, 72]]); for (let x = 76; x <= 118; x += 6) if (free(x, 144, 1, 1, true)) put("lamp", x, 143);
  // ---------------------------------------------------------------- the top: cloister garden on the west, the Hierarch's own garden on the east
  all([["lamp", 91, 86], ["lamp", 101, 86], ["banner", 91, 89], ["banner", 101, 89], ["statue_bless", 85, 87], ["statue_pray", 107, 87], ["bench", 80, 86], ["bench", 111, 86], ["pergola", 78, 96], ["pergola", 78, 105], ["dovecote", 76, 101], ["bench", 79, 109], ["well", 75, 112], ["cypress", 75, 87], ["cypress", 117, 87], ["cypress", 75, 94], ["cypress", 117, 94], ["cypress", 75, 106], ["cypress", 75, 118], ["cypress", 75, 126], ["cypress", 75, 134]]);
  for (let y = 129; y <= 140; y++) if (y !== 133 && y !== 134) wall("rail", 109, y, 0); all([["pergola", 111, 129], ["bench", 114, 137], ["statue_pray", 117, 134], ["dovecote", 113, 139], ["cypress", 117, 129], ["cypress", 117, 140], ["cypress", 110, 140]]);
  for (const [x0, y0, x1, y1] of [[76, 90, 79, 93], [112, 90, 115, 93], [81, 96, 83, 99], [76, 114, 78, 114], [110, 134, 116, 136], [82, 104, 84, 106], [66, 138, 68, 140]]) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (free(x, y, 1, 1)) put((x + y) % 3 ? "roses" : "lilies", x, y, (x * y) & 3);
  // ---------------------------------------------------------------- Fennick's garden in the north-east of the city, behind a hedge
  for (let x = 137; x <= 145; x++) if (x !== 140 && x !== 141) put("hedge", x, 107); for (let y = 108; y <= 146; y++) if (y !== 126 && y !== 127 && y !== 124 && y !== 125) put("hedge", 137, y, 1); all([["pergola", 140, 112], ["pergola", 140, 132], ["fountain", 139, 119], ["statue_bless", 144, 110], ["statue_pray", 144, 130], ["bench", 142, 126], ["dovecote", 143, 138], ["beehive", 140, 140], ["beehive", 143, 142]]); for (let y = 109; y <= 145; y++) for (const x of [138, 145]) if (y % 5 < 3 && free(x, y, 1, 1, true) && x !== 138) put("roses", x, y, y & 3);
  for (const [n, x, y] of [["lemon", 139, 116], ["lemon", 143, 116], ["lemon", 139, 129], ["lemon", 143, 134], ["lemon", 139, 137], ["lemon", 139, 143]]) if (free(x, y, 1, 1, true)) put(n, x, y);
  // ---------------------------------------------------------------- outside the wall
  for (const [x0, x1] of [[37, 62]]) for (let y = 37; y <= 44; y += 2) for (let x = x0; x + 2 <= x1; x += 4) if (free(x, y, 3, 1) && steep(x, y) < 14) put("vine", x, y); all([["cart", 66, 40], ["barrel", 65, 43], ["bench", 69, 43], ["lamp", 72, 41], ["waystone", 90, 36], ["waystone", 102, 42]]);
  all([["tent", 108, 36], ["tent", 113, 38], ["tent", 118, 36], ["tent", 124, 37], ["tent", 121, 42], ["campfire", 116, 42], ["bench", 114, 44], ["bench", 118, 41, 1], ["cart", 128, 41], ["crates", 111, 42], ["sacks", 125, 41], ["lamp", 107, 41], ["banner", 105, 43], ["barrel", 123, 40]].filter(([n, x, y, r]) => free(x, y, ...size(n, r ?? 0), true)));
  all([["marbleblock", 38, 122], ["marbleblock", 41, 126], ["marbleblock", 38, 131], ["ore_iron", 37, 137], ["ore_iron", 39, 139], ["ore_iron", 37, 141], ["ore_coal", 41, 143], ["ore_coal", 38, 145], ["ore_coal", 43, 146], ["ore_mithril", 40, 149], ["ore_mithril", 43, 151], ["cart", 41, 134], ["crates", 44, 138], ["lamp", 42, 130], ["boulder", 36, 127]].filter(([n, x, y, r]) => free(x, y, ...size(n, r ?? 0), true)));
  const jetty = (x, y, rot, box) => { put("jetty", x, y, rot, { loose: true }); map.deck(...box, () => LAKE + 14); for (let a = box[0]; a <= box[2]; a++) for (let b = box[1]; b <= box[3]; b++) flags[i(a, b)] &= ~1; }; jetty(155, 70, 1, [155, 70, 158, 71]); jetty(33, 70, 1, [33, 70, 36, 71]);
  for (let y = 100; y <= 118; y++) for (let x = 149; x <= 156; x++) if ((x + y) % 2 === 0 && free(x, y, 1, 1) && steep(x, y) < 12 && x !== 152) put("lantern", x, y, (x * y) & 3); put("bench", 151, 97); put("statue_pray", 152, 119);
  // ---------------------------------------------------------------- what grows
  const calm = (x, y) => !(flags[i(x, y)] & 1) && steep(x, y) < 9 && !roofed(x, y), country = (x, y) => calm(x, y) && outside(x, y, ...CITY) > 2, city = (x, y) => calm(x, y) && inCity(x, y);
  for (let y = 66; y <= 146; y += 5) for (const x of [59, 132]) if (free(x, y, 1, 1, true) && !(flags[i(x, y)] & 1) && Math.abs(y - 108) > 4 && !overlay[i(x, y)]) put("cypress", x, y);
  scatter(330, [34, 34, 158, 158], ["birch", "olive", "birch"], 1, country); scatter(70, [47, 49, 145, 151], ["olive", "lemon", "cypress"], 1, city); scatter(60, [34, 34, 158, 158], ["boulder", "stone_small", "crag"], 1, country); scatter(500, [47, 49, 145, 151], ["roses", "lilies", "tuft", "lilies"], 0, city); scatter(2600, [34, 34, 158, 158], ["tuft", "tuft", "lilies", "reeds", "tuft"], 0, (x, y) => country(x, y) && !(height(x, y) > LAKE + 12 && noise(x, y, 6, 55) < -.2));
  soften([SETTS, SLAB, PATH]);
}
build();
let below = {}; try { below = require("./below.cjs"); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
module.exports = { ...map, G, steep, CATH, below };
if (require.main === module) { const n = {}; for (const l of map.locs) n[l.name] = (n[l.name] ?? 0) + 1; console.log(map.locs.length, "placed", JSON.stringify(n)); if (map.problems.length) console.log("PROBLEMS", map.problems.length, map.problems.slice(0, 40)); }
