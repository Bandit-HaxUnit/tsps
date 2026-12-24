"use strict";
// The rooms under the town, one map square: the drowned church where Osric waits (x 0..33), and the tide caves (x 36..63).
const fs = require("node:fs"), path = require("node:path"), { createMap, noise, dot } = require("./map.cjs");
const N = 64, BASE = { x: 1472, y: 5312 }, PIECES = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname, "out/pieces.json"))).map((p) => [p.name, p]));
const FLAGS = 144, SETTS = 341, WATER = 588, FLOOR = 16, KITS = { nave: { door: "nave_plain", window: ["nave_window"], plain: ["nave_plain", "nave_pier", "nave_plain"] } };
/** The church's floor, x0..x1, y0..y1; the dry places in it when it floods (south-west corner of 3 by 3); its pillars (2 by 2). */
const NAVE = [5, 8, 28, 43], DRY = [[8, 19], [22, 19], [8, 30], [22, 30], [15, 25]], PILLARS = [[10, 14], [22, 14], [10, 24], [22, 24], [10, 35], [22, 35]];
const ROOMS = [[49, 8, 3.6], [46, 19, 5.5], [54, 31, 6.2], [45, 42, 5.5], [52, 54, 5]], WAY = [[49, 5], [49, 10], [46, 19], [54, 31], [45, 42], [52, 54]];
const inCave = (x, y) => { const px = x + .5, py = y + .5, w = .8 * noise(x, y, 4, 41); if (ROOMS.some(([a, b, r]) => Math.hypot(px - a, py - b) < r + w)) return true; for (let k = 0; k + 1 < WAY.length; k++) { const [ax, ay] = WAY[k], [bx, by] = WAY[k + 1], l = (bx - ax) ** 2 + (by - ay) ** 2, t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l)); if (Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)) < 2.1 + w * .5) return true; } return false; };
const mound = (x, y) => DRY.some(([a, b]) => x >= a && x <= a + 3 && y >= b && y <= b + 3);
const map = createMap({ N, BASE, PIECES, KITS, seed: 5, land: (x, y) => x < 34 ? FLOOR + (mound(x, y) ? 9 : 0) : FLOOR + 1.6 * noise(x, y, 5, 42) });
const { i, overlay, under, flags, used, put, maybe } = map, cave = (x, y) => x > 36 && x < 63 && y > 3 && y < 61 && inCave(x, y);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const k = i(x, y), church = x >= NAVE[0] && x <= NAVE[2] && y >= NAVE[1] && y <= NAVE[3];
  if (church) { overlay[k] = DRY.some(([a, b]) => x >= a && x < a + 3 && y >= b && y < b + 3) ? FLAGS : dot(x, y, 9) < .25 ? 340 : SETTS; under[k] = 161; }
  else if (x > 35 && cave(x, y)) { under[k] = noise(x, y, 4, 43) > .35 ? 243 : 161; const [a, b, r] = ROOMS[2]; if (Math.hypot(x + .5 - a - 1, y + .5 - b) < 2.6) { overlay[k] = WATER; flags[k] |= 1; used[k] |= 1; } void r; }
  else { flags[k] |= 1; if (x > 35) under[k] = 165; used[k] |= 0; }
}
map.house("nave", NAVE[0], NAVE[1], NAVE[2] - NAVE[0] + 1, NAVE[3] - NAVE[1] + 1, [], null, 0, { h: FLOOR, pad: 0, gaps: ["s11", "s12", "s13"] });
for (let y = NAVE[1]; y <= NAVE[3]; y++) for (let x = NAVE[0]; x <= NAVE[2]; x++) { const k = i(x, y); overlay[k] = DRY.some(([a, b]) => x >= a && x < a + 3 && y >= b && y < b + 3) ? FLAGS : dot(x, y, 9) < .25 ? 340 : SETTS; used[k] &= ~3; }
for (const [a, b] of DRY) for (let x = a; x <= a + 3; x++) for (let y = b; y <= b + 3; y++) map.raise(x, y, FLOOR + 9);
put("churchexit", 16, 7, 0, { loose: true }); put("altar", 15, 41); for (const [x, y] of PILLARS) put("pillar", x, y); for (const y of [11, 17, 22, 28, 33, 39]) { if (!DRY.some(([, b]) => Math.abs(b + 1 - y) < 0)) { put("pew", 5, y); put("pew", 26, y); } }
put("lamp", 13, 42, 0); put("lamp", 19, 42, 2); put("brazier", 14, 9); put("brazier", 19, 9); for (const [x, y] of [[8, 9], [25, 9], [7, 42], [26, 42], [9, 27], [24, 27], [17, 37]]) maybe("kelp", x, y, x & 3);
put("caveexit", 48, 3, 0, { loose: true }); put("ladder", 52, 58); for (const [n, x, y] of [["crates", 42, 45], ["barrels", 43, 46], ["chest", 41, 42], ["crates", 48, 46], ["brazier", 46, 45], ["loot", 41, 39], ["lamp", 50, 57], ["lamp", 50, 12]]) maybe(n, x, y);
for (let k = 0; k < 900; k++) { const x = Math.floor(37 + map.rng() * 26), y = Math.floor(3 + map.rng() * 58); if (!cave(x, y)) continue; const edge = [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => !cave(x + a, y + b)); if (edge && map.free(x, y) && map.rng() < .35) maybe(["glowcap", "stalagmite", "glowcap", "kelp", "shells"][k % 5], x, y, k & 3); }
// rock all round, two tiles into the dark
const near = (x, y) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (cave(x + a, y + b)) return true; return false; };
for (let y = 1; y < 62; y++) for (let x = 36; x < 63; x++) if (!cave(x, y) && near(x, y) && (x * 7 + y * 3) % 5 < 3) { const rot = cave(x, y - 2) || cave(x, y + 2) ? 0 : 1, name = (x + y) & 1 ? "cavewall" : "cavewall2", [w, d] = map.size(name, rot); let ok = x + w < 64 && y + d < 63; for (let a = 0; ok && a < w; a++) for (let b = 0; b < d; b++) if (cave(x + a, y + b) || used[i(x + a, y + b)] & 1) ok = false; if (ok) put(name, x, y, rot); }
module.exports = { ...map, NAVE, DRY, PILLARS, FLOOR, cave };
