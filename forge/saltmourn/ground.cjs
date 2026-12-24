"use strict";
// The lie of Saltmourn's land (tiles local to its 3x3 map squares, 0..191, x east, y north; players keep to 32..159).
// The high tide stands at SEA; whatever lies lower goes under with it. At low tide the water is at EBB, far out.
const { mix, ease, noise, outside, clamp } = require("./map.cjs");
const SEA = 32, EBB = 3, QUAY = 37, STREET = 9, TOWN = 66;
const CAVE = [116, 105], CHURCH = [106, 70, 10, 15], ROCK = [100, 45], LIGHT = [142, 86], STACK = [126.5, 98];
/** Where the cliff's foot runs, going east. */
const foot = (x) => 105.5 + 1.6 * noise(x, 0, 9, 31) + 1.2 * noise(x, 7, 4, 32);
const rise = (d, wide = 3.2) => ease(d / wide);
function land(x, y) {
  // the sea bed, and the low town and its sands above it
  let h = EBB - 1 + ease((y - 34 - 4 * noise(x, 0, 14, 1)) / 14) * 5 + 1.6 * noise(x, y, 9, 2) + .7 * noise(x, y, 4, 3);
  h = mix(h, STREET + .8 * noise(x, y, 8, 4), ease((7 - outside(x, y, 72, 65, 128, 104)) / 7));
  h = mix(h, 10 + 3 * noise(x, y, 7, 5), ease((8 - outside(x, y, 134, 58, 156, 76)) / 8) * .9);                                  // the seal beach
  // west: dunes that are always dry, the moor behind them
  const dune = 41 + 4 * noise(x, y, 8, 6) + 2 * noise(x, y, 4, 7); h = mix(h, dune, ease((49 - x - 3 * noise(0, y, 9, 8)) / 8) * ease((y - 40 - 3 * noise(x, 0, 8, 9)) / 14));
  h = mix(h, QUAY, ease((3 - outside(x, y, 40, 87, 67, 110)) / 3)); if (x >= 44 && x <= 67 && y >= 86) h = Math.max(h, y > 104 ? h : QUAY);
  if (y > 106) h = Math.max(h, mix(QUAY, TOWN, ease((y - 107) / 17)) * ease((74 - x) / 4));                                        // the bank up from the quay
  // the cliff, with the upper town on it, and the ridge out to the lighthouse
  const top = TOWN + 1.5 * noise(x, y, 12, 10) + 1.2 * noise(x, y, 5, 11) + ease((y - 142) / 34) * 34 * (1 + .4 * noise(x, y, 13, 12));
  if (x > 66) h = mix(h, top, rise(y - foot(x)) * ease((x - 67) / 5));
  if (y > 122) h = mix(h, top, ease((y - 122) / 8) * ease((x - 34) / 16)); if (x < 50 && y > 100) h = Math.max(h, mix(41, 60 + 5 * noise(x, y, 11, 13), ease((y - 100) / 26)) + ease((36 - x) / 30) * 30);
  const e = outside(x, y, 138, 90, 149, 120), r = Math.min(e, Math.hypot(x - LIGHT[0] - .5, y - LIGHT[1]) - 8.5) + .8 * noise(x, y, 4, 14); if (y < 122) h = Math.max(h, mix(top, h, rise(r)));
  if (x > 152) h = mix(h, EBB - 1, ease((x - 153 - 3 * noise(0, y, 8, 15)) / 7) * (y < 118 ? 1 : ease((150 - y) / 20)));            // the sea goes round the east
  { const q = Math.hypot(x - STACK[0], y - STACK[1]) - 3.6 + .5 * noise(x, y, 3, 17); h = Math.max(h, mix(TOWN + 1, STREET, rise(q, 2.2))); }                              // the stack at the end of the rope bridge
  // the rock where she sings
  const k = Math.hypot((x - ROCK[0]) / 5.5, (y - ROCK[1]) / 4.5); if (k < 1.6) h = Math.max(h, mix(13, 4, ease(k - .35)));
  // the harbour basin and its way out
  const b = Math.min(outside(x, y, 50, 60, 67, 85), outside(x, y, 54, 0, 66, 60)) + .9 * noise(x, y, 5, 16); if (y < 86) h = mix(EBB - 1, h, ease(b / 4));
  return clamp(h, 2, 250);
}
module.exports = { SEA, EBB, QUAY, STREET, TOWN, CAVE, CHURCH, ROCK, LIGHT, STACK, foot, land };
