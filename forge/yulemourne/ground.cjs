"use strict";
// The lie of Yulemourne's land (tiles local to its 3x3 map squares, 0..191, x east, y north; players keep to 32..159).
// A village on a shelf of snow, a frozen lake below it to the east, woods to the south, and to the north a mountain made of
// terraces: every place on it lies as high as the nearest bit of the path that winds up it, so that between two bends stands a cliff.
const { mix, ease, noise, outside, clamp } = require("./map.cjs");
const VILLAGE = 46, ICE = 34, SQUARE = [92.5, 88.5], LAKE = [139, 76, 18.5, 21.5], ISLET = [141, 79], HALL = 184;
/** The way up, bend by bend, and how high it has climbed there. */
const WAY = [[92, 111], [84, 116], [70, 120], [58, 129], [66, 134.5], [90, 131], [114, 129], [131, 134], [135, 142], [122, 146.5], [104, 147], [92.5, 149]];
const LONG = WAY.slice(1).reduce((all, p, k) => [...all, all[k] + Math.hypot(p[0] - WAY[k][0], p[1] - WAY[k][1])], [0]), LENGTH = LONG.at(-1);
/** The nearest point of the path: how far off it is, and how far along (0..1). */
function way(x, y) {
  let best = [Infinity, 0];
  for (let k = 0; k + 1 < WAY.length; k++) { const [ax, ay] = WAY[k], [bx, by] = WAY[k + 1], l = (bx - ax) ** 2 + (by - ay) ** 2, t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l), d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); if (d < best[0]) best = [d, (LONG[k] + t * Math.sqrt(l)) / LENGTH]; }
  return best;
}
const climb = (t) => mix(VILLAGE + 1, HALL, t);
/** Where the mountain's foot runs, going east. */
const foot = (x) => mix(110.5, 117.5, ease((x - 93) / 6)) + (x > 100 ? 1 : .3) * noise(x, 0, 6, 31);
function land(x, y) {
  let h = VILLAGE + 1.6 * noise(x, y, 13, 1) + .7 * noise(x, y, 5, 2);
  h = mix(h, VILLAGE, ease((26 - Math.hypot(x - SQUARE[0], y - SQUARE[1])) / 8));
  h += ease((66 - y) / 20) * (7 * noise(x, y, 12, 3) + 3 * noise(x, y, 5, 4)) + ease((52 - x) / 12) * 5 * noise(x, y, 9, 5);           // the woods roll
  const e = Math.hypot((x - LAKE[0]) / LAKE[2], (y - LAKE[1]) / LAKE[3]) + .07 * noise(x, y, 6, 6); h = mix(ICE, h, ease((e - 1) / .32)); if (e < 1) h = ICE;
  const s = Math.hypot(x - ISLET[0], y - ISLET[1]) + .5 * noise(x, y, 3, 7); if (s < 5) h = Math.max(h, mix(ICE + 13, ICE, ease((s - 1.4) / 3)));
  // the mountain
  if (y > foot(x)) { const [d, t] = way(x, y), m = climb(t) + ease((d - 3) / 6) * (4 * noise(x, y, 6, 8) + 3 * noise(x, y, 3, 9)) + ease((d - 9) / 16) * 26 * (1 + .5 * noise(x, y, 9, 10)); h = mix(h, m, x < 93 ? ease((y - foot(x)) / 2.2) : 1); }
  h = mix(h, HALL, ease((4 - outside(x, y, 84, 146, 101, 159)) / 3));
  // the ring round it all: hills to the south, west and east, peaks to the north
  const o = outside(x, y, 34, 34, 158, 156); if (o > 0) h = y > 118 ? mix(h, 240 + 14 * noise(x, y, 7, 11), ease(o / 12)) : h + ease(o / 14) * (38 + 22 * noise(x, y, 11, 12));
  return clamp(h, 4, 253);
}
module.exports = { VILLAGE, ICE, SQUARE, LAKE, ISLET, HALL, WAY, LENGTH, climb, way, foot, land };
