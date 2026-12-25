"use strict";
// The lie of Mascarelle's land (tiles local to its 3x3 map squares, 0..191, x east, y north; players keep to 32..159): a flat
// city of six islands in a lagoon, cut apart by canals. A canal's banks slope down to the water over one tile.
const { noise, outside, clamp } = require("./map.cjs");
const CITY = 44, WATER = 33, SQUARE = [96.5, 101.5], S = Math.sin;
/** Each canal: how far a corner is from its middle, less half its width; below 0 is water. */
const grand = (x) => 76 + 6 * S((x - 32) / 128 * 2 * Math.PI);
const CANALS = [
  (x, y) => Math.abs(y - grand(x)) - 4,
  (x, y) => y > grand(x) ? Math.abs(x - 64 - 2 * S(y / 14)) - 2.6 : 9, (x, y) => y > grand(x) ? Math.abs(x - 126 - 2 * S(y / 14)) - 2.6 : 9,
  (x, y) => y < grand(x) ? Math.abs(x - 70 - 2 * S(y / 14)) - 2.6 : 9, (x, y) => y < grand(x) ? Math.abs(x - 120 - 2 * S(y / 14)) - 2.6 : 9,
];
const wet = (x, y) => Math.min(...CANALS.map((f) => f(x, y)), outside(x, y, 38, 39, 154, 154) <= 0 ? 9 : 1.2 + 1.4 * noise(x, y, 9, 3) - outside(x, y, 36, 37, 156, 156)) < 0;
const land = (x, y) => clamp(wet(x, y) ? WATER : CITY, 4, 253);
module.exports = { CITY, WATER, SQUARE, grand, wet, land };
