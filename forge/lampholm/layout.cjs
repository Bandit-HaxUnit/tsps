"use strict";
// Lampholm's map: one square of dark, and a round island in the middle of it. Tiles are local (0..63); the first lamp is at 32,32.
//   node layout.cjs            says what stands on something
const fs = require("node:fs"), path = require("node:path"), { createMap, noise } = require("../saltmourn/map.cjs");
const BASE = { x: 12 * 64, y: 76 * 64 }, N = 64, C = 32, R = 14.7, WALK = 13.6, FLOOR = 90;
const WHITE = 400, MARBLE = 253, GRAVEL = 145;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
/** Where every gate stands, as a bearing from the first lamp (0 north, 90 east): the way in is from the south. gates.py turns them the same way. */
const RING = { harrowfield: 216, saltmourn: 252, yulemourne: 288, mascarelle: 324, sundered: 0, asterfell: 36, sanctevere: 72, faelwyn: 108, gildedclaw: 144 }, OUT = 12;
const polar = (bearing, d) => [Math.round(C + d * Math.sin(bearing * Math.PI / 180)), Math.round(C + d * Math.cos(bearing * Math.PI / 180))];
const map = createMap({ N, BASE, PIECES, seed: 5, land: () => FLOOR }), { i, overlay, under, flags, used } = map, put = (name, x, y, r = 0, o) => PIECES[name] && map.put(name, x, y, r, o);
const from = (x, y) => Math.hypot(x - C, y - C);
/** Where somebody stands who comes out of each gate: two steps from it, towards the lamp. */
const gates = Object.fromEntries(Object.entries(RING).map(([key, bearing]) => { const [x, y] = polar(bearing, OUT); return [key, { x, y, front: polar(bearing, OUT - 3) }]; }));
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const k = i(x, y), d = from(x, y); if (d > WALK) { flags[k] |= 1; used[k] |= 2; } if (d > R) continue;
  const m = noise(x, y, 5, 3) + .5 * noise(x, y, 2, 4); under[k] = m > .35 ? 83 : m < -.3 ? 1 : 194;
  if (d < 4.6) { overlay[k] = (x * 3 + y * 5) % 7 < 2 ? MARBLE : WHITE; used[k] |= 2; continue; }
  const path = [...Object.values(RING), 180].some((b) => { const a = b * Math.PI / 180, ux = Math.sin(a), uy = Math.cos(a), dx = x - C, dy = y - C, along = dx * ux + dy * uy; return along > 0 && along < (b === 180 ? 12 : 11) && Math.abs(dx * uy - dy * ux) < .95 + .2 * noise(x, y, 2, 8); });
  if (path) { overlay[k] = GRAVEL; used[k] |= 2; }
}
map.soften([GRAVEL]);
put("isle", 32, 29, 0, { loose: true }); put("sky", 32, 35, 0, { loose: true }); put("firstlamp", 31, 31);
for (const [key, { x, y }] of Object.entries(gates)) put(`gate_${key}`, x - 1, y - 1);
put("kitchest", 27, 25, 0); put("bankchest", 36, 25, 0); put("lampbook", 35, 28, 0);
for (const [n, x, y, r = 0] of [["bench", 27, 30, 1], ["bench", 37, 34, 1], ["bench", 30, 38, 0], ["lowlamp", 30, 21], ["lowlamp", 34, 21, 2], ["boulder", 24, 24, 1], ["boulder", 41, 32, 2], ["boulder", 36, 41], ["boulder", 27, 41, 3], ["boulder", 22, 32, 1]]) put(n, x, y, r);
for (const [n, x, y, r] of [["drift1", 53, 45, 0], ["drift2", 13, 50, 1], ["drift3", 52, 14, 2], ["drift2", 8, 22, 3], ["drift1", 22, 57, 2], ["drift2", 44, 58, 0], ["drift1", 10, 9, 1]]) put(n, x, y, r, { loose: true });
if (PIECES.tuft) map.scatter(160, [18, 18, 46, 46], ["tuft", "starflower", "tuft"], 0, (x, y) => from(x, y) < 13.2 && from(x, y) > 5);
module.exports = { ...map, BASE, N, gates, FLOOR };
if (require.main === module) console.log(map.locs.length, "pieces", map.problems.length ? map.problems : "nothing in the way", JSON.stringify(gates));
