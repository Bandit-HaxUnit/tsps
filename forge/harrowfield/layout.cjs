"use strict";
// Harrowfield's map: heights, ground, and where every piece stands. Coordinates are local to its 3x3 map squares (0..191,
// x east, y north); players keep to 32..159, and the ring outside only gives them something to look at.
const N = 192, EDGE = [32, 160], BASE = { x: 960, y: 5504 }, SEA = 8;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * clamp(t), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dot = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, size, s = 1) { const a = x / size, b = y / size, i = Math.floor(a), j = Math.floor(b), u = ease(a - i), v = ease(b - j); return mix(mix(dot(i, j, s), dot(i + 1, j, s), u), mix(dot(i, j + 1, s), dot(i + 1, j + 1, s), u), v) * 2 - 1; }
const away = (x, y, a, b, rx, ry = rx) => Math.hypot((x - a) / rx, (y - b) / ry);
const river = (y) => 118.5 + 7 * Math.sin((y - 96) / 19) * (y > 90 ? 1 : .12), WIDE = 3.3, LAKE = [124, 44, 13, 10];

// ---------------------------------------------------------------- the ground
const height = new Float32Array((N + 1) * (N + 1)), at = (x, y) => y * (N + 1) + x, water = (y) => SEA + Math.max(0, y - 112) * .55;
const RING = [46, 76, 9.6], TOWN = [88, 92];
function land(x, y) {
  let h = 20 + 2.5 * noise(x, y, 17, 1) + 1.2 * noise(x, y, 7, 2);
  h += ease((y - 124) / 40) * 62 + 5 * ease((y - 126) / 14) * noise(x, y, 9, 3);                                         // the cold hills
  h += ease((y - 156) / 30) * 85 * (1 + .45 * noise(x, y, 14, 4)) + ease((38 - x) / 34) * 60 * (1 + .4 * noise(x, y, 13, 5)) + ease((x - 154) / 34) * 70 * (1 + .4 * noise(x, y, 13, 6)) * ease((y - 26) / 20);
  if (x > 126 && y > 84) h += 6 * ease((x - 126) / 8) * ease((y - 84) / 8) + 4 * noise(x, y, 8, 7) * ease((x - 128) / 6);     // barrow field
  if (x > 128 && y < 84) h += 3 * noise(x, y, 6, 8) - 4 * ease((x - 128) / 8);                                               // the hollow wood lies low
  h = mix(SEA, h, ease((y - 27 - 3 * noise(x, 0, 15, 9)) / 15));                                                             // down to the sea
  return Math.max(h, SEA);
}
for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) {
  let h = land(x, y); const d = Math.abs(x - river(y)), w = water(y); h = mix(w, h, ease((d - WIDE) / 7)); h = mix(SEA, h, ease((away(x, y, ...LAKE) - 1) * 1.6)); height[at(x, y)] = h;
}
const level = (x0, y0, w, d, h, soft = 4) => { for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { const e = Math.hypot(Math.max(x0 - x, 0, x - x0 - w), Math.max(y0 - y, 0, y - y0 - d)); if (e < soft) height[at(x, y)] = mix(h, height[at(x, y)], ease(e / soft)); } };
level(79, 84, 18, 18, 20, 6); level(RING[0] - 9, RING[1] - 9, 18, 18, 18, 6);

const overlay = new Uint16Array(N * N), shape = new Uint8Array(N * N), under = new Uint8Array(N * N), flags = new Uint8Array(N * N), over1 = new Uint16Array(N * N), rise1 = new Uint8Array(N * N), flags1 = new Uint8Array(N * N);
const i = (x, y) => y * N + x, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N, WATER = 5, COBBLE = 340, DIRT = 398, WOOD = 273, FLAGS = 171, SOIL = 432, CLEAR = 58;   // CLEAR takes clicks but is not drawn
const rng = random(77), used = new Uint8Array(N * N), walls = new Set(), locs = [], places = {}, spots = {};
const paint = (x, y, id, force) => { if (inside(x, y) && (force || overlay[i(x, y)] === 0)) overlay[i(x, y)] = id; };
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const cx = x + .5, cy = y + .5, n = noise(x, y, 6, 11), m = noise(x, y, 3, 12), h = height[at(x, y)]; let u = n > .25 ? 80 : n < -.3 ? 48 : m > .3 ? 50 : 51;
  if (x < 64 && y > 52 && y < 110) u = n > 0 ? 61 : 60;                                       // corn country
  if (y > 122 + 4 * n) u = m > .1 ? 48 : 84;  if (h > 48 + 8 * n) u = m > 0 ? 54 : 91;  if (h > 62 + 10 * n) u = m > .2 ? 54 : 57;  if (h > 74 + 8 * n) u = 57;
  if (x > 126 + 2 * n && y > 84 && h < 60 + 8 * n) u = m > .2 ? 91 : 84;  if (x > 128 + 3 * n && y <= 84 + 3 * m) u = n > .3 ? 133 : m > .1 ? 99 : 114;
  if (x < 58 + 4 * n && y > 112) u = h > 66 ? 57 : n > 0 ? 114 : 99;  if (y < 37 + 3 * n && h < 17) u = 61;
  if (Math.hypot(cx - RING[0], cy - RING[1]) < RING[2]) u = m > 0 ? 61 : 63;
  under[i(x, y)] = u;
  if (Math.abs(cx - river(cy)) < WIDE - .2 || away(cx, cy, ...LAKE) < 1 || (y < 31 + 3 * noise(x, 0, 15, 9) && [0, 1].every((a) => height[at(x + a, y)] < SEA + 1.2 && height[at(x + a, y + 1)] < SEA + 1.2))) { overlay[i(x, y)] = WATER; flags[i(x, y)] |= 1; used[i(x, y)] = 1; }
}
/** A road from point to point, a little uneven at the sides. */
function road(points, wide, id = DIRT) {
  for (let k = 0; k + 1 < points.length; k++) { const [ax, ay] = points[k], [bx, by] = points[k + 1], l = Math.hypot(bx - ax, by - ay); for (let t = 0; t <= l; t += .25) { const px = mix(ax, bx, t / l) + .5 * noise(t, k, 5, 20), py = mix(ay, by, t / l) + .5 * noise(t, k, 5, 21), r = wide / 2 + .2 * noise(px, py, 2, 22); for (let y = Math.floor(py - r); y <= py + r; y++) for (let x = Math.floor(px - r); x <= px + r; x++) if (Math.hypot(x + .5 - px, y + .5 - py) < r && overlay[i(x, y)] !== WATER) { overlay[i(x, y)] = id; used[i(x, y)] |= 2; } } }
}
road([[34, 96.5], [58, 96.5], [80, 96.5]], 3.2); road([[97, 96.5], [114, 96.5]], 3.4, COBBLE); road([[123, 96.5], [134, 98], [142, 104], [146, 114], [140, 126]], 2.8); road([[88.5, 103], [88.5, 114]], 3.4, COBBLE); road([[88.5, 82], [88, 70], [89, 58], [88, 44], [92, 36]], 3); road([[89, 58], [102, 56], [110, 46]], 2.2); road([[89, 60], [76, 58], [70, 50]], 2.2);
road([[56, 97], [50, 90], [46, 85]], 2.4); road([[80, 97], [66, 104], [62, 112], [62, 124], [66, 136]], 2.2); road([[66, 128], [82, 134], [100, 142]], 2); road([[88, 80], [101, 80], [107.5, 79]], 2.4); road([[128, 97], [130, 86], [136, 76], [139, 64], [148, 48]], 2, SOIL); road([[76, 114], [88, 111], [104, 111]], 2.2); road([[62, 124], [48, 128], [44, 140]], 1.8);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x + .5 - 88.5, y + .5 - 92.5) < 9.6 + .4 * noise(x, y, 3, 23)) { overlay[i(x, y)] = Math.hypot(x + .5 - 88.5, y + .5 - 92.5) > 7.6 && Math.hypot(x + .5 - 88.5, y + .5 - 92.5) < 8.7 ? 325 : COBBLE; used[i(x, y)] |= 2; }

// ---------------------------------------------------------------- standing things on it
const PIECES = Object.fromEntries(require("./out/pieces.json").map((p) => [p.name, p]));
const size = (name, rot) => { const [a, b] = PIECES[name].size; return rot & 1 ? [b, a] : [a, b]; };
const free = (x, y, w = 1, d = 1, roads = false) => { for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) if (!inside(a, b) || used[i(a, b)] & (roads ? 1 : 3)) return false; return true; };
function put(name, x, y, rot = 0, plane = PIECES[name].plane ?? 0, afloat = false) {
  if (!PIECES[name]) throw new Error(`no piece ${name}`); const [w, d] = size(name, rot);
  if (plane === 0 && !afloat && PIECES[name].shape === 10) { if (!free(x, y, w, d, true)) throw new Error(`${name} at ${x},${y} stands on something`); for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) used[i(a, b)] |= 1; }
  locs.push({ name, x, y, rot, plane }); return [x, y];
}
const wall = (name, x, y, rot) => { const key = `${x},${y}`; if (walls.has(key)) throw new Error(`two walls at ${key}`); walls.add(key); locs.push({ name, x, y, rot, plane: 0 }); if (!PIECES[name].name.endsWith("_door")) used[i(x, y)] |= 2; };
const maybe = (name, x, y, rot = 0, roads = false) => { const [w, d] = size(name, rot); if (x < 1 || y < 1 || x + w > N - 1 || y + d > N - 1 || !free(x, y, w, d, roads)) return false; put(name, x, y, rot); return true; };
const KITS = { cottage: { door: "cottage_door", window: ["cottage_window", "cottage_window2"], plain: ["cottage_brace", "cottage_plain", "cottage_cross"] }, stone: { door: "stone_door", window: ["stone_window"], plain: ["stone_plain", "stone_plain2"] }, barn: { door: "barn_door", window: ["barn_hatch"], plain: ["barn_plain"] } };
/** Four walls, a floor and a roof. doors: "s4" is the fifth tile of the south side. Side walls stand on the inside tiles, the others just outside, so no tile needs two. */
function house(kit, x0, y0, w, d, doors, roof, floor = WOOD, pad = 4) {
  const h = Math.round(height[at(x0 + (w >> 1), y0 + (d >> 1))]), k = KITS[kit]; level(x0, y0 - 1, w + 1, d + 2, h, pad);
  for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) { if (overlay[i(x, y)] === WATER) throw new Error(`${roof} is in the river`); overlay[i(x, y)] = floor; flags[i(x, y)] |= 4; used[i(x, y)] |= 2; }
  const side = (s, n, tile, rot) => { for (let j = 0; j < n; j++) { const edge = j === 0 || j === n - 1, open = !edge && j % 2 === (n > 7 ? 0 : 1) && !doors.includes(`${s}${j - 1}`) && !doors.includes(`${s}${j + 1}`); wall(doors.includes(`${s}${j}`) ? k.door : open ? k.window[(j >> 1) % k.window.length] : k.plain[j % k.plain.length], ...tile(j), rot); } };
  side("w", d, (j) => [x0, y0 + j], 0); side("e", d, (j) => [x0 + w - 1, y0 + j], 2); side("s", w, (j) => [x0 + j, y0 - 1], 1); side("n", w, (j) => [x0 + j, y0 + d], 3);
  for (let j = -1; j <= w; j++) for (const y of [y0 - 1, y0 + d]) used[i(x0 + j, y)] |= 2; for (let j = 0; j < d; j++) for (const x of [x0 - 1, x0 + w]) used[i(x, y0 + j)] |= 2;
  put(roof, x0, y0, 0, 1); return h;
}
/** A fence round x0..x1, y0..y1 (inclusive), with gaps given as on a house. */
function fence(kind, x0, y0, x1, y1, gaps = []) {
  const w = x1 - x0 + 1, d = y1 - y0 + 1, add = (key, x, y, rot) => { if (gaps.includes(key) || walls.has(`${x},${y}`) || overlay[i(x, y)] === WATER) return; wall(kind, x, y, rot); };
  for (let j = 0; j < d; j++) { add(`w${j}`, x0, y0 + j, 0); add(`e${j}`, x1, y0 + j, 2); } for (let j = 0; j < w; j++) { add(`s${j}`, x0 + j, y0 - 1, 1); add(`n${j}`, x0 + j, y1 + 1, 3); }
}
const soil = (x0, y0, x1, y1, id = SOIL) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { paint(x, y, id); used[i(x, y)] |= 2; } };

// the square
put("king_effigy", 87, 91); put("well", 81, 88); put("maypole", 94, 97); put("notice", 82, 98, 0); put("signpost", 97, 98); for (const [x, y] of [[80, 95], [97, 95], [86, 101], [91, 101], [86, 83], [91, 83]]) put("lamp", x, y, x > 88 ? 0 : 2);
put("stall_fruit", 80, 91, 3); put("stall_bread", 95, 91, 1); put("stall_pots", 92, 85, 0); put("cart", 84, 98, 1); for (const [x, y, r] of [[85, 88, 0], [91, 88, 0], [85, 96, 2], [91, 96, 2]]) put("bench", x, y, r); put("barrels", 78, 90, 1); put("crates", 97, 90); put("pumpkin", 86, 90); put("pumpkin", 90, 90, 1); put("sheaf", 86, 94); put("sheaf", 90, 94);
// the keep, on its rise
level(80, 112, 16, 15, 27, 7); for (const [x, y] of [[80, 112], [93, 112], [80, 123], [93, 123]]) { for (let a = x; a < x + 3; a++) for (let b = y; b < y + 3; b++) used[i(a, b)] &= ~1; put("tower", x, y, 0); }
house("stone", 82, 114, 12, 10, ["s6", "s7", "s5"], "roof_keep", FLAGS, 7); put("throne", 88, 122); put("rug", 87, 118, 1); for (const x of [85, 86, 91]) put("banner_post", x, 122); put("table", 84, 118, 1); put("table", 91, 117, 1); put("bench", 86, 118, 1); put("bench", 90, 118, 3); put("books", 87, 123); put("books", 90, 123); put("chest", 91, 123); put("banner_post", 86, 111); put("banner_post", 91, 111);
// the inn
house("cottage", 67, 100, 11, 8, ["s5"], "roof_inn"); put("range", 74, 107); [70, 71, 72].forEach((x) => put("counter", x, 105)); put("counter", 69, 105); put("barrels", 68, 107); put("shelves", 71, 107); put("shelves", 72, 107); put("table", 68, 101); put("table", 74, 102); put("bench", 68, 102); put("bench", 69, 102, 0); put("bench", 74, 101, 2); put("bench", 75, 103); put("rug", 71, 101); put("bed", 77, 104, 0); put("barrel", 66, 99); put("woodpile", 74, 98);
// the tithe barn, which is the bank
house("barn", 99, 99, 10, 8, ["s4", "s5"], "roof_bank", WOOD); for (let x = 99; x <= 108; x++) x % 2 && x !== 99 ? put("booth", x, 103) : put("counter", x, 103); for (const x of [100, 102, 106]) put("chest", x, 106); put("sacks", 108, 106); put("sacks", 99, 106); put("banner_post", 99, 100); put("banner_post", 108, 100); put("table", 105, 105);
// the general store, the smithy
house("cottage", 98, 85, 7, 7, ["w3"], "roof_shop"); [100, 101, 102, 103].forEach((x) => put("counter", x, 89)); [100, 101, 103].forEach((x) => put("shelves", x, 91)); put("shelves", 104, 86, 1); put("crates", 103, 85); put("barrel", 104, 85); put("sacks", 99, 85); put("rug", 100, 87);
house("stone", 71, 85, 7, 6, ["e3", "e2"], "roof_smithy", FLAGS); put("furnace", 72, 89); put("anvil", 74, 87); put("anvil", 75, 87, 1); put("barrel", 71, 86); put("crates", 71, 87); put("shelves", 75, 90); put("woodpile", 74, 85, 2); put("shelves", 76, 90);
// the church and its yard
house("stone", 104, 66, 7, 11, ["n3"], "roof_church", FLAGS); put("altar", 106, 67); for (const y of [70, 72, 74]) { put("pew", 104, y); put("pew", 109, y); } put("banner_post", 104, 66); put("banner_post", 110, 66); put("books", 110, 76); fence("drystone", 101, 63, 113, 78, ["n6", "n7"]); for (const [k, x, y] of [[0, 112, 65], [1, 113, 68], [2, 112, 71], [0, 113, 74], [1, 112, 76], [2, 102, 66], [0, 102, 69], [1, 102, 73]]) put(`grave${k}`, x, y); put("yew", 101, 75);
// cottages
house("cottage", 70, 71, 7, 6, ["e2"], "roof_cottage_a"); put("bed", 70, 75, 0); put("table", 73, 75); put("range", 71, 71, 2); put("rug", 73, 72); put("books", 75, 76);
house("cottage", 93, 70, 7, 6, ["w3"], "roof_cottage_a"); put("bed", 99, 74, 0); put("table", 95, 74); put("range", 95, 70, 2); put("chest", 98, 70, 2);
house("cottage", 100, 113, 6, 7, ["w1"], "roof_cottage_b"); put("bed", 105, 118, 0); put("table", 101, 117); put("range", 102, 113, 2); put("shelves", 103, 119);
house("cottage", 70, 114, 6, 7, ["s3"], "roof_cottage_b"); put("bed", 70, 119, 0); put("table", 72, 118); put("books", 75, 118, 1);
house("cottage", 77, 61, 6, 5, ["e2"], "roof_cottage_c"); put("bed", 77, 64, 0); put("table", 79, 62); put("chest", 82, 65);
house("cottage", 95, 60, 6, 5, ["w2"], "roof_cottage_c", WOOD); put("bed", 100, 63, 0); put("table", 97, 62); put("shelves", 98, 64);
// the mill and its shed
level(48, 107, 16, 6, 21, 5); put("windmill", 50, 107); house("barn", 56, 107, 5, 5, ["s2"], "roof_hut"); put("hopper", 57, 111); put("hopper_controls", 58, 111); put("flour_bin", 59, 111); put("sacks", 60, 108); put("sacks", 56, 110); put("cart", 53, 104, 1);
// the farm
house("cottage", 64, 50, 7, 6, ["e3"], "roof_cottage_a"); put("bed", 64, 54, 0); put("table", 66, 54); put("range", 67, 50, 2); put("shelves", 69, 55); house("barn", 50, 44, 10, 7, ["e2", "e3"], "roof_barn", SOIL); put("haybale", 51, 45); put("haybale", 51, 46, 1); put("haybale", 52, 49); put("haystack", 50, 48); put("sacks", 58, 50); put("crates", 57, 50); put("woodpile", 54, 50);
fence("wattle", 64, 37, 80, 46, ["n6", "n7"]); put("haystack", 66, 43); put("barrels", 77, 45); soil(73, 50, 81, 55); fence("wattle", 73, 50, 81, 55, ["w2", "e3"]); for (let y = 50; y <= 55; y++) for (let x = 74; x <= 80; x++) if (y !== 52 && y !== 53) put(y > 53 ? "pumpkin" : "cabbage", x, y, (x + y) & 3); put("scarecrow", 77, 52);
for (let y = 44; y <= 56; y += 3) for (let x = 94; x <= 107; x += 3) maybe("apple", x, y); put("cart", 90, 50, 0); put("barrels", 91, 54);
// wheat, and the threshing ring
const field = (x0, y0, x1, y1) => { fence("wattle", x0, y0, x1, y1, [`e${(y1 - y0) >> 1}`, `w${(y1 - y0) >> 1}`, `s${(x1 - x0) >> 1}`, `n${(x1 - x0) >> 1}`]); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (free(x, y) && y !== y0 + ((y1 - y0) >> 1)) put("wheat", x, y, (x * 3 + y) & 3); };
soil(34, 100, 47, 105, 434); field(34, 100, 47, 105); field(52, 89, 66, 93); field(34, 57, 56, 63); field(60, 66, 66, 82); put("scarecrow", 41, 107); put("scarecrow", 59, 87); put("scarecrow", 45, 65);
put("throne_ring", 46, 81); for (let a = 15; a < 360; a += 30) { const x = Math.round(RING[0] + 9.6 * Math.sin(a * Math.PI / 180)), y = Math.round(RING[1] + 9.6 * Math.cos(a * Math.PI / 180)); maybe(a % 60 === 15 ? "menhir" : "sheaf", x, y, (a / 30) & 3, true); }
for (let y = 66; y < 87; y++) for (let x = 35; x < 58; x++) { const d = Math.hypot(x + .5 - RING[0] - .5, y + .5 - RING[1] - .5); if (d < RING[2]) used[i(x, y)] |= 2; else if (d > 11 && d < 14.5 && dot(x, y, 5) < .75) maybe("wheat", x, y, x & 3); }
// the river, the lake and the sea shore
const deck = 14; level(110, 95, 4, 3, deck, 6); level(123, 95, 4, 3, deck, 5);
put("bridge", 114, 95, 0, 1); for (let x = 114; x <= 122; x++) for (let y = 95; y <= 97; y++) { flags1[i(x, y)] |= 2; over1[i(x, y)] = COBBLE; used[i(x, y)] |= 1; }
const top = new Map(), hump = (x) => deck + .55 * 16 * (1 - ((x - 118.5) / 4.5) ** 2);                   // corner heights of what is walked on over water
for (let x = 114; x <= 123; x++) for (let y = 95; y <= 98; y++) top.set(i(x, y), hump(x));
level(105, 43, 5, 4, 9, 4); for (let x = 110; x <= 114; x++) for (let y = 44; y <= 46; y++) { top.set(i(x, y), 11); if (x < 114 && y < 46) { flags1[i(x, y)] |= 2; over1[i(x, y)] = CLEAR; used[i(x, y)] |= 1; } }
for (let y = 44; y <= 46; y++) height[at(110, y)] = 8.5; put("jetty", 110, 44, 1, 1); put("rowboat", 112, 47, 1, 0, true); put("rowboat", 90, 27, 2, 0, true);
house("barn", 102, 38, 5, 5, ["n2"], "roof_hut"); put("bed", 102, 38, 0); put("barrel", 106, 38); put("table", 104, 38); put("crates", 101, 44); for (let k = 0; k < 9000; k++) { const x = Math.floor(80 + rng() * 60), y = Math.floor(rng() * N); if (overlay[i(x, y)] !== WATER || y < 34) continue; const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) && overlay[i(x + a, y + b)] !== WATER); if (shore && rng() < .3 && !(y > 92 && y < 100) && !locs.some((l) => l.x === x && l.y === y)) locs.push({ name: "reeds", x, y, rot: k & 3, plane: 0 }); else if (!shore && away(x, y, ...LAKE) < .9 && rng() < .3 && !locs.some((l) => Math.abs(l.x - x) < 2 && Math.abs(l.y - y) < 2)) locs.push({ name: "lily", x, y, rot: k & 3, plane: 0 }); }
// the hollow wood
put("great_tree", 140, 56); house("barn", 133, 70, 5, 5, ["e2"], "roof_hut"); put("range", 134, 74); put("shelves", 133, 71, 3); put("table", 134, 72); put("shrine", 150, 44, 0); put("menhir", 146, 50); put("menhir", 154, 50, 1); for (const [x, y] of [[138, 70], [146, 62], [148, 47]]) put("lamp", x, y);
// the barrow field
for (const [x, y, r] of [[131, 104, 0], [150, 104, 0], [148, 118, 1], [131, 117, 0], [152, 92, 0]]) put("barrow", x, y, r); put("gallows", 141, 108); put("gallows", 138, 121); for (const [k, x, y] of [[0, 138, 102], [2, 140, 101], [1, 146, 103], [2, 148, 111], [0, 139, 113], [1, 137, 115], [2, 145, 122], [0, 147, 100], [1, 134, 111]]) put(`grave${k}`, x, y, k);
// the hills: a mine, a stone circle
for (const [n, x, y] of [["copper", 60, 138], ["copper", 62, 141], ["copper", 64, 142], ["tin", 67, 142], ["tin", 69, 140], ["tin", 60, 135], ["iron", 70, 137], ["iron", 71, 135], ["iron", 66, 145], ["coal", 57, 140], ["coal", 58, 143], ["coal", 61, 145], ["coal", 70, 144]]) put(`rock_${n}`, x, y, (x + y) & 3); put("cart", 64, 134, 1); put("crates", 62, 133); put("lamp", 66, 138);
for (let a = 0; a < 360; a += 45) put("menhir", Math.round(102 + 6 * Math.sin(a * Math.PI / 180)), Math.round(146 + 6 * Math.cos(a * Math.PI / 180)), (a / 45) & 3); put("altar", 102, 146);
// gates and extras along the roads
put("signpost", 57, 99); put("signpost", 125, 99, 1); put("signpost", 91, 57, 2); put("lamp", 113, 99); put("lamp", 124, 94, 2); put("lamp", 67, 96, 1);

// ---------------------------------------------------------------- planting
const scatter = (tries, box, names, gap, test = () => true) => { for (let k = 0; k < tries; k++) { const x = Math.floor(box[0] + rng() * (box[2] - box[0])), y = Math.floor(box[1] + rng() * (box[3] - box[1])), name = names[Math.floor(rng() * names.length)], [w, d] = size(name, 0); if (!test(x, y) || !free(x - gap, y - gap, w + gap * 2, d + gap * 2)) continue; maybe(name, x, y, k & 3); } };
const calm = (x, y) => Math.hypot(x - RING[0], y - RING[1]) > 15 && !(x > 62 && x < 82 && y > 35 && y < 48) && height[at(x, y)] < 60, up = (x, y) => height[at(x, y)] >= 40;
scatter(60, [62, 34, 116, 124], ["oak", "maple", "tree", "tree_gold", "tree_green"], 1, calm); scatter(70, [34, 34, 116, 122], ["tree", "tree_gold", "tree_green", "tree"], 1, calm);
for (const y of [36, 40, 52, 56, 62, 70, 76, 84, 90, 104, 110]) for (const s of [-1, 1]) maybe("willow", Math.round((y < 56 ? LAKE[0] + s * 15 : river(y) + s * 5.5) + (s < 0 ? -1 : 0)), y, 0);
scatter(300, [127, 33, 160, 84], ["dark_tree", "tree_green", "yew", "dead", "dark_tree"], 1, (x, y) => away(x, y, 142, 58, 7) > 1 && away(x, y, 151, 46, 5) > 1); scatter(60, [127, 86, 160, 128], ["dead", "dead", "boulder"], 2);
scatter(220, [33, 112, 58, 160], ["pine", "far_pine", "pine_snow", "far_pine"], 1); scatter(110, [58, 126, 160, 160], ["pine", "pine_snow", "pine_snow", "boulder", "boulder"], 2);
scatter(900, [33, 33, 160, 126], ["grass", "grass", "flowers", "bush"], 0, (x, y) => x < 127 && calm(x, y)); scatter(420, [127, 33, 160, 84], ["mushrooms", "bramble", "grass", "mushrooms"], 0); scatter(200, [127, 86, 160, 130], ["bramble", "rubble", "grass"], 0); scatter(200, [33, 126, 160, 160], ["rubble", "grass"], 0);
// the ring outside: the way on is shut by trees, crags and the sea
const outer = (x, y) => x < EDGE[0] || y < EDGE[0] || x >= EDGE[1] || y >= EDGE[1];
for (let k = 0; k < 110; k++) { const s = Math.floor(rng() * 3), t = Math.floor(28 + rng() * 134), o = Math.floor(rng() * 5), [x, y] = s === 0 ? [27 - o * 3, t] : s === 1 ? [161 + o * 3, t] : [t, 161 + o * 3]; if (y > 120 || s === 1) maybe("crag", x, y, k & 3); }
for (let k = 0; k < 3400; k++) { const x = Math.floor(rng() * 190), y = Math.floor(28 + rng() * 162); if (!outer(x, y) || Math.min(x, 191 - x) < 3 || y > 186) continue; const near = x > 22 && x < 170 && y < 170; if (!near && k % 3) continue; if (free(x - 1, y - 1, 3, 3)) maybe(up(x, y) && y > 110 ? (k & 1 ? "far_pine" : "far_snow") : x > 150 && y < 84 ? "dark_tree" : x > 150 ? (k & 1 ? "dead" : "far_pine") : k & 1 ? "far_tree" : "far_pine", x, y, k & 3); }
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (outer(x, y)) flags[i(x, y)] |= 1;

// ---------------------------------------------------------------- roads get their corners cut
const soft = (id) => id === DIRT || id === COBBLE || id === SOIL || id === WATER; const orig = overlay.slice();
const spin = [[0, -1, -1, 0], [0, 1, -1, 0], [0, 1, 1, 0], [0, -1, 1, 0]];                      // which two neighbours a half tile leans on
for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (orig[i(x, y)] === 0 && !(flags[i(x, y)] & 4)) spin.forEach(([ax, ay, bx, by], r) => { const p = orig[i(x + ax, y + ay)], q = orig[i(x + bx, y + by)]; if (p && p === q && soft(p) && orig[i(x - ax, y - ay)] !== p && orig[i(x - bx, y - by)] !== p) { overlay[i(x, y)] = p; shape[i(x, y)] = 4 + r; } });

function terrain(rx, ry) {
  const out = []; const u16 = (v) => out.push((v >> 8) & 255, v & 255);
  for (let z = 0; z < 4; z++) for (let lx = 0; lx < 64; lx++) for (let ly = 0; ly < 64; ly++) {
    const x = rx * 64 + lx, y = ry * 64 + ly, k = i(x, y);
    if (z === 0) { if (overlay[k]) { u16(2 + shape[k]); u16(overlay[k] + 1); } if (flags[k]) u16(49 + flags[k]); u16(81 + under[k] + 1); u16(1); out.push(clamp(Math.round(height[at(x, y)]), 2, 255)); }
    else if (z === 1 && top.has(k)) { if (flags1[k]) { u16(2); u16(over1[k] + 1); u16(49 + flags1[k]); } u16(1); out.push(clamp(Math.round(top.get(k)) - clamp(Math.round(height[at(x, y)]), 2, 255), 2, 255)); }
    else u16(0);
  }
  return Buffer.from(out);
}
for (let k = locs.length - 1; k >= 0; k--) if (/^(reeds|lily)$/.test(locs[k].name) && flags1[i(locs[k].x, locs[k].y)]) locs.splice(k, 1);   // nothing grows through a deck
module.exports = { N, BASE, RING, locs, terrain, PIECES, overlay, used, flags, height: (x, y) => height[at(x, y)], WATER, free };
if (require.main === module) { const n = {}; for (const l of locs) n[l.name] = (n[l.name] || 0) + 1; let f = 0; for (const [k, v] of Object.entries(n)) f += v * PIECES[k].faces; console.log(locs.length, "locs", f, "faces", JSON.stringify(n)); }
