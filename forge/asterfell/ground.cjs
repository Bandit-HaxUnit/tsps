"use strict";
// The lie of Asterfell's land (tiles local to its 3x3 map squares, 0..191, x east, y north; players keep to 32..159): a valley
// shut in by mountains, a crater in the middle of it with the village round its rim, fields in steps up the west side, the
// elder's hall on a shelf to the north and the observatory on a peak in the north-east. 16 height units are one tile.
const { mix, ease, noise, outside, clamp } = require("./map.cjs");
const VALE = 78, CRATER = { x: 98, y: 98, r: 17, floor: 22 }, HALL = 112, PEAK = { x: 140, y: 138, h: 206 }, TARN = { x: 137, y: 88, h: 64 }, GATE = 54;
/** The fields: each step's foot in x (it wanders a little), and how high it is. West is up. */
const STEPS = [[62, 78], [54, 96], [46, 114], [39, 132]], FIELDS = [84, 124];
/** Ways that are cut into whatever they cross: [half width, [x, y, height]...]. */
const WAYS = {
  pass: [2.6, [96, 30, 44], [96, 40, GATE], [92, 48, 60], [98, 57, 68], [97, 66, 76], [97, 74, VALE]],
  hall: [2.2, [112, 114, VALE], [115, 121, 88], [110, 127, 100], [103, 130, HALL], [98, 132, HALL]],
  peak: [1.8, [116, 112, VALE], [126, 110, 90], [137, 111, 106], [147, 114, 124], [152, 122, 144], [153, 131, 168], [152, 139, 192], [148, 139, PEAK.h], [145, 139, PEAK.h]],
  fields: [1.8, [74, 104, VALE], [63, 104, VALE], [56, 105, 96], [50, 101, 98], [47, 98, 114], [42, 102, 116], [38, 107, 132]],
  crater: [1.6, [98, 80, VALE], [106, 85, 72], [111, 94, 60], [109, 104, 48], [101, 109, 38], [92, 105, 28], [91, 98, CRATER.floor]],
  quarry: [1.9, [74, 118, VALE], [68, 128, 88], [60, 134, 96], [54, 139, 98]],
  wood: [2.0, [90, 73, VALE], [77, 71, 76], [66, 63, 72], [54, 54, 68]],
  camp: [2.2, [106, 72, VALE], [116, 66, 76], [124, 60, 76]],
};
const FLAT = [[118, 50, 136, 66, 76, 5], [45, 134, 58, 147, 98, 4], [88, 131, 109, 143, HALL, 3], [132, 132, 148, 144, PEAK.h, 3], [44, 44, 62, 60, 68, 7]];
/** How near a corner is to a way (0 in the middle of it) and how high the way is there. */
function onWay([half, ...points], x, y) {
  let best = [99, 0];
  for (let k = 0; k + 1 < points.length; k++) { const [ax, ay, ah] = points[k], [bx, by, bh] = points[k + 1], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), d = Math.hypot(x - ax - t * dx, y - ay - t * dy); if (d < best[0]) best = [d, mix(ah, bh, t)]; }
  return [Math.max(0, best[0] - half), best[1]];
}
/** Whether somebody may walk there: the valley, the ways and the shelves, but not the mountains. */
function inReach(x, y) { return outside(x, y, 58, 52, 140, 126) + 3 * noise(x, y, 9, 5) < 5 || FLAT.some(([a, b, c, d, , soft]) => outside(x, y, a, b, c, d) <= soft - 2) || (x >= 36 && x < 64 && y >= FIELDS[0] - 1 && y <= FIELDS[1]) || Object.values(WAYS).some((way) => onWay(way, x + .5, y + .5)[0] < .8); }
const fromCrater = (x, y) => Math.hypot(x - CRATER.x, y - CRATER.y) + .8 * noise(x, y, 5, 61);
function land(x, y) {
  let h = VALE + 2.2 * noise(x, y, 11, 2) + 1.2 * noise(x, y, 4, 3);
  // the mountains: they begin where the valley ends, and get broken towards the top
  const edge = outside(x, y, 58, 52, 140, 126) + 5 * noise(x, y, 13, 5); h += ease((edge - 4) / 30) * (150 + 46 * noise(x, y, 11, 6)) + ease(edge / 14) * 12 * noise(x, y, 5, 7);
  // fields in steps, each with a wall of earth in front of it
  const up = ease((y - FIELDS[0] + 3) / 3) * ease((FIELDS[1] + 3 - y) / 3);
  if (up > 0 && x < 70) { let step = VALE; for (const [foot, high] of STEPS) if (x < foot + 1.2 * noise(0, y, 9, 8)) step = high; h = mix(h, x < 36 ? Math.max(h, step) : step + .5 * noise(x, y, 5, 9), up); }
  for (const [x0, y0, x1, y1, high, soft] of FLAT) { const e = outside(x, y, x0, y0, x1, y1); if (e < soft) h = mix(high + .5 * noise(x, y, 6, 12), h, ease(e / soft)); }
  // the tarn, and the crater with its lip
  const t = Math.hypot((x - TARN.x) / 1.25, y - TARN.y) + noise(x, y, 5, 14); if (t < 12) h = mix(TARN.h - 6, h, ease((t - 6) / 6));
  const c = fromCrater(x, y); if (c < CRATER.r + 6) h = c > CRATER.r ? h + 5 * (1 - (c - CRATER.r) / 6) : mix(CRATER.floor + 1.5 * noise(x, y, 4, 15), VALE + 5, ease((c - 8) / (CRATER.r - 8)));
  for (const way of Object.values(WAYS)) { const [d, high] = onWay(way, x, y); if (d < 3) h = mix(high, h, ease(d / 3)); }
  return clamp(h, 4, 250);
}
module.exports = { VALE, CRATER, HALL, PEAK, TARN, GATE, STEPS, FIELDS, WAYS, FLAT, onWay, inReach, fromCrater, land };
