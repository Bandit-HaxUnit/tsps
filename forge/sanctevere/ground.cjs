"use strict";
// The lie of Sanctevere's land (tiles local to its 3x3 map squares, 0..191, x east, y north; players keep to 32..159): a hill in a
// silver lake, joined to the world by one causeway. A city wall round it, and inside three flat terraces, one on another, with
// the cathedral on the top one. 16 height units are one tile.
const { mix, ease, noise, outside, clamp } = require("./map.cjs");
const LAKE = 16, COUNTRY = 40, A = 52, B = 88, C = 124;
/** The terraces' flat tiles: [x0, y0, x1, y1, height]. The tile round each of them is the wall that holds it up. */
const TERRACES = [[62, 70, 130, 147, B], [74, 84, 118, 141, C]], CITY = [46, 48, 146, 152];
/** Stairs: [x, y, width, depth, along, low, high]; "x-" climbs to the west. */
const STAIRS = [[92, 66, 9, 4, "y", A, B], [92, 80, 9, 4, "y", B, C], [58, 106, 4, 4, "x", A, B], [131, 106, 4, 4, "x-", A, B], [70, 100, 4, 4, "x", B, C], [119, 112, 4, 4, "x-", B, C]];
/** How far a tile is from the shore, inwards. */
const shore = (x, y) => Math.min(x - 34, 158 - x, y - 33, 160 - y) + 2.4 * noise(x, y, 9, 31) + 1.2 * noise(x, y, 4, 32);
const onRoad = (x) => Math.abs(x - 96.5) < 5;
function land(x, y) {
  const out = outside(x, y, CITY[0] - 1, CITY[1] - 2, CITY[2] + 2, CITY[3] + 2), s = shore(x, y);
  let h = mix(COUNTRY + 3 * noise(x, y, 9, 3) + 1.5 * noise(x, y, 4, 4), LAKE + 8, ease(1 - s / 9)); h = s < 0 ? mix(LAKE + 6, LAKE, ease(-s / 2)) : h;
  h = mix(A, h, ease(out / 7)); if (out === 0) h = A;
  if (y < 48 && onRoad(x)) h = mix(26, A, ease((y - 26) / 20));                             // the causeway
  else if (y < 48 && Math.abs(x - 96.5) < 9 && s > 0) h = mix(mix(26, A, ease((y - 26) / 20)), h, ease((Math.abs(x - 96.5) - 5) / 4));
  for (const [x0, y0, x1, y1, high] of TERRACES) if (x >= x0 && x <= x1 + 1 && y >= y0 && y <= y1 + 1) h = high;
  for (const [x0, y0, w, d, along, low, high] of STAIRS) if (x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + d) h = along === "y" ? mix(low, high, (y - y0) / d) : along === "x" ? mix(low, high, (x - x0) / w) : mix(high, low, (x - x0) / w);
  return clamp(h, 4, 250);
}
module.exports = { LAKE, COUNTRY, A, B, C, TERRACES, CITY, STAIRS, shore, onRoad, land };
