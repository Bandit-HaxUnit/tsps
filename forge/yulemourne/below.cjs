"use strict";
// The rooms, one map square: Yule's hall (x 0..37) and the inside of his Sack (x 38..63).
const fs = require("node:fs"), path = require("node:path"), { createMap, noise, dot } = require("./map.cjs");
const N = 64, BASE = { x: 640, y: 5760 }, listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const WOOD = 273, FLAGS = 144, FLOOR = 16, KITS = { hall: { door: "hall_plain", window: ["hall_trophy"], plain: ["hall_plain", "hall_pier", "hall_plain"] } };
/** The hall's floor (x0, y0, x1, y1); its fires, and what stands in it (south-west tiles); the Sack's middle and how wide it is. */
const HALL = [5, 8, 32, 39], HEARTHS = [[9, 13], [27, 13], [8, 23], [28, 23], [9, 33], [27, 33]], PILLARS = [[5, 18], [31, 18], [5, 28], [31, 28]], SACK = [51, 29, 9.5];
const inSack = (x, y) => Math.hypot(x + .5 - SACK[0], (y + .5 - SACK[1]) * .92) < SACK[2] + 1.1 * noise(x, y, 4, 41);
const map = createMap({ N, BASE, PIECES, KITS, seed: 6, land: (x, y) => x < 38 ? FLOOR : FLOOR + 5 * noise(x, y, 6, 42) + 2 * noise(x, y, 3, 43) });
const { i, overlay, under, flags, used } = map, put = (name, ...rest) => PIECES[name] && map.put(name, ...rest);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = i(x, y); if (x > 38 && inSack(x, y)) under[k] = noise(x, y, 4, 44) > .1 ? 177 : 200; else flags[k] |= 1; }
if (PIECES.hall_plain) {
  const [x0, y0, x1, y1] = HALL; map.house("hall", x0, y0, x1 - x0 + 1, y1 - y0 + 1, [], null, 0, { h: FLOOR, pad: 0, gaps: ["s12", "s13", "s14"] });
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = i(x, y), d = Math.min(...HEARTHS.map(([a, b]) => Math.max(Math.abs(x - a - .5), Math.abs(y - b - .5)))); overlay[k] = d < 2 || (Math.abs(x - 18.5) < 2 && dot(x, y, 9) < .85) ? FLAGS : WOOD; flags[k] = 0; used[k] &= ~3; }
  for (let y = 10; y < 38; y += 4) put("runner", 17, y); put("hallexit", 17, 7, 0, { loose: true }); for (const [x, y] of HEARTHS) put("hearth", x, y); for (const [x, y] of PILLARS) put("hallpillar", x, y);
  put("throne", 17, 38); put("listscroll", 13, 39); put("toyheap_big", 5, 37); put("toyheap_big", 30, 37); put("toyheap", 23, 38); put("longtable", 5, 9); put("longtable", 31, 9); put("sleigh", 22, 8, 1);
  for (const [n, x, y] of [["toyheap", 43, 33], ["toyheap", 57, 32], ["toyheap", 45, 22], ["toyheap", 56, 23], ["toyheap_big", 50, 20], ["toys", 47, 28], ["toys", 53, 33], ["toys", 55, 28], ["toys", 48, 34], ["toys", 51, 25]]) put(n, x, y);
  // cloth all round, two tiles into the dark
  const near = (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (inSack(x + a, y + b)) return true; return false; }; put("sackslit", 50, 39, 0, { loose: true });
  for (let y = 15; y < 45; y++) for (let x = 39; x < 63; x++) { if (inSack(x, y) || !near(x, y)) continue; const rot = inSack(x, y - 1) || inSack(x, y + 1) || inSack(x, y - 2) ? 0 : 1, name = (x + y) & 1 ? "sackwall" : "sackwall2", [w, d] = map.size(name, rot); let ok = x + w < 64; for (let a = 0; ok && a < w; a++) for (let b = 0; b < d; b++) if (inSack(x + a, y + b) || used[i(x + a, y + b)] & 1 || (x + a >= 50 && x + a < 53 && y + b === 39)) ok = false; if (ok) put(name, x, y, rot); }
}
module.exports = { ...map, HALL, HEARTHS, PILLARS, SACK, FLOOR, inSack };
