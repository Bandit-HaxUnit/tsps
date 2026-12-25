"use strict";
// The lie of Faelwyn's land (tiles local to its 3x3 map squares, 0..191, x east, y north; players keep to 32..159): a forest
// valley with a white hill in the middle of it, a mere, a pool where Seren stands, and a wall of peaks in the north with
// crevices running into it. 16 height units are one tile.
const { mix, ease, noise, outside, clamp } = require("./map.cjs");
const LOW = 50, HILL = 112, FIELD = 46, WATER = 33, LIFT = 72;
/** The trees with a platform round them: [name, x, y, half width, whose]. They stand in rows, so that bridges can be straight. */
const NODES = [["w1", 50, 78, 4, "silver"], ["w2", 50, 96, 5, "silver"], ["w3", 50, 122, 4, "silver"], ["linden", 74, 56, 5, "silver"], ["w5", 74, 78, 4, "pale"], ["w6", 74, 96, 4, "pale"], ["lantern_w", 74, 122, 5, "silver"], ["lookout", 96, 56, 4, "pale"], ["lantern", 96, 122, 4, "pale"], ["mere", 118, 56, 5, "dusk"], ["e5", 118, 78, 4, "pale"], ["e6", 118, 96, 4, "pale"], ["lantern_e", 118, 122, 5, "dusk"], ["e1", 142, 78, 4, "dusk"], ["e2", 142, 96, 5, "dusk"], ["e3", 142, 122, 4, "dusk"]];
const LINKS = [["w1", "w5"], ["w2", "w6"], ["w3", "lantern_w"], ["linden", "lookout"], ["lookout", "mere"], ["lantern_w", "lantern"], ["lantern", "lantern_e"], ["e5", "e1"], ["e6", "e2"], ["lantern_e", "e3"], ["w1", "w2"], ["w2", "w3"], ["linden", "w5"], ["w5", "w6"], ["w6", "lantern_w"], ["e1", "e2"], ["e2", "e3"], ["mere", "e5"], ["e5", "e6"], ["e6", "lantern_e"]];
const CITADEL = [84, 88, 108, 112];
/** Stairs up the hill: [x, y, width, depth, along]; "x-" climbs to the west, "y-" to the south. */
const STAIRS = [[92, 82, 9, 6, "y"], [92, 113, 9, 6, "y-"], [78, 94, 6, 5, "x"], [109, 94, 6, 5, "x-"]];
/** Ways into the peaks: points, and how high they climb. */
const CREVICES = [[[96, 130], [96, 138], [90, 143], [93, 150], [89, 157]], [[72, 130], [70, 137], [62, 141], [64, 149], [56, 153], [47, 150], [44, 142]], [[120, 130], [122, 137], [130, 141], [128, 149], [136, 153], [145, 150], [148, 142]], [[93, 150], [102, 152], [109, 148], [114, 153], [121, 150], [128, 149]], [[90, 143], [82, 148], [76, 154], [69, 151], [64, 149]]];
const MERE = [131, 62, 7.5, 5.5], POOL = [96, 69, 3.2];
const line = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
/** How far a corner is from the nearest crevice's middle. */
const crevice = (x, y) => { let d = 99; for (const way of CREVICES) for (let k = 0; k + 1 < way.length; k++) d = Math.min(d, line(x, y, way[k], way[k + 1])); return d + .45 * noise(x, y, 3, 61); };
const floorOf = (y) => mix(54, 122, (y - 132) / 24);
function land(x, y) {
  let h = LOW + 5 * noise(x, y, 14, 3) + 2.2 * noise(x, y, 5, 4);
  h += 16 * ease(1 - Math.hypot((x - 46) / 24, (y - 96) / 34)) * 1.4 + 16 * ease(1 - Math.hypot((x - 146) / 24, (y - 96) / 34)) * 1.4;   // both bases lie a little higher
  h -= 8 * ease((52 - y) / 14);
  h = mix(FIELD, h, ease((Math.hypot(x - 96, y - 69) - 11) / 6));                               // where the dead are brought
  // the hill, its cliffs, and the stairs that go up it
  const out = outside(x, y, CITADEL[0], CITADEL[1], CITADEL[2] + 1, CITADEL[3] + 1); h = out === 0 ? HILL : out < 3.4 + noise(x, y, 4, 9) ? mix(HILL, 54, ease(out / 3)) : mix(54, h, ease((out - 3) / 8));
  for (const [x0, y0, w, d, along] of STAIRS) if (x >= x0 && x <= x0 + w && y >= y0 && y <= y0 + d) h = along === "y" ? mix(54, HILL, (y - y0) / d) : along === "y-" ? mix(HILL, 54, (y - y0) / d) : along === "x" ? mix(54, HILL, (x - x0) / w) : mix(HILL, 54, (x - x0) / w);
  // the peaks
  const edge = y - 133 - 3 * noise(x, y, 9, 11) + 9 * ease((Math.abs(x - 96) - 40) / 20), d = crevice(x, y);
  if (edge > 0 || d < 3) { const rock = 150 + 46 * noise(x, y, 8, 12) + 24 * noise(x, y, 3.4, 13) + 1.4 * (y - 140), high = mix(h, rock, ease(edge / 7)); h = d < 1.9 ? mix(h, floorOf(y), ease((y - 128) / 6)) : mix(Math.min(high, floorOf(y)), high, ease((d - 1.7) / 1.3)); }
  // water
  const m = Math.hypot((x - MERE[0]) / MERE[2], (y - MERE[1]) / MERE[3]) + .12 * noise(x, y, 3, 15); if (m < 1.35) h = mix(WATER - 6, Math.min(h, 50), ease((m - .86) / .4)); const p = Math.hypot(x - 96.5, y - 69.5); if (p < POOL[2] + 1.6) h = mix(WATER - 4, FIELD, ease((p - POOL[2]) / 1.4));
  // the edge of the world is steep wood
  const rim = Math.min(x - 33, 159 - x, y - 27); if (rim < 0) h += 5 * Math.min(8, -rim);
  const pond = m < 1.35 || p < POOL[2] + 1.6; return clamp(h, pond ? 6 : 37, 250);
}
module.exports = { LOW, HILL, FIELD, WATER, LIFT, NODES, LINKS, CITADEL, STAIRS, CREVICES, MERE, POOL, crevice, land };
