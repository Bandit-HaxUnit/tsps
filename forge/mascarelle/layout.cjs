"use strict";
// Mascarelle's map: the ground's colours and where every piece stands. ground.cjs has the lie of the land, below.cjs the rooms.
//   node layout.cjs            counts what stands where
const fs = require("node:fs"), path = require("node:path");
const { createMap, noise, dot, outside } = require("./map.cjs"), G = require("./ground.cjs");
const { CITY, SQUARE } = G, BASE = { x: 704, y: 6080 }, N = 192;
const WATER = 588, SETTS = 171, FLAGS = 324, WOOD = 273, PATH = 214, BANK = 281, RED = 255, GOLD = 79, MARBLE = 340;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
const kit = (n) => ({ door: `${n}_door`, window: [`${n}_window`], plain: [`${n}_pier`, `${n}_plain`, `${n}_mask`, `${n}_plain`] });
const KITS = { red: kit("red"), gold: kit("gold"), rose: kit("rose") };
const map = createMap({ N, BASE, PIECES, KITS, seed: 31, land: G.land });
const { height, i, overlay, under, flags, used, house, fence, paint, scatter, free, rng, deck } = map;
/** Pieces that have not been modelled yet are left out, so that the map can be looked at while it grows. */
const put = (name, ...rest) => PIECES[name] && map.put(name, ...rest), maybe = (name, ...rest) => PIECES[name] && map.maybe(name, ...rest), all = (list) => { for (const [n, x, y, r] of list) put(n, x, y, r ?? 0); };
const steep = (x, y) => { const h = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]; return Math.max(...h) - Math.min(...h); };
const GARDENS = [[38, 38, 64, 70], [76, 135, 118, 154]], garden = (x, y) => GARDENS.some(([a, b, c, d]) => x >= a && y >= b && x <= c && y <= d);

// ---------------------------------------------------------------- the ground's colours: water, sloping banks, paving, gardens
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const k = i(x, y), s = steep(x, y), low = height(x, y) < CITY - 1 && s < .5, m = noise(x, y, 3, 22);
  under[k] = garden(x, y) ? (m > .3 ? 126 : m < -.3 ? 92 : 38) : 174;
  if (low) { overlay[k] = WATER; flags[k] |= 1; used[k] |= 3; } else if (s > .5) { overlay[k] = BANK; flags[k] |= 1; used[k] |= 3; } else if (!garden(x, y)) overlay[k] = SETTS;
}
/** Over the canals: [piece, x, y, tiles along, tiles across, whether it runs west to east, how high its middle is]. */
const BRIDGES = [["bridge9", 95, 72, 9, 4, false, 15], ["bridge9", 49, 76, 9, 4, false, 15], ["bridge9", 139, 67, 9, 4, false, 15],
  ["bridge7x", 62, 94, 7, 3, true, 12], ["bridge7x", 61, 129, 7, 3, true, 12], ["bridge7x", 124, 96, 7, 3, true, 12], ["bridge7x", 65, 54, 7, 3, true, 12], ["bridge7x", 116, 51, 7, 3, true, 12]];
function bridges() {
  for (const [name, x, y, l, w, east, rise] of BRIDGES) {
    if (!PIECES[name]) continue; const [dx, dy] = east ? [l, w] : [w, l]; put(name, x, y, 0, { loose: true });
    deck(x, y, x + dx - 1, y + dy - 1, (a, b) => { const t = 2 * ((east ? a - x : b - y) / l) - 1; return CITY + rise * (1 - t * t); });
    for (let a = x - 1; a <= x + dx; a++) for (let b = y - 1; b <= y + dy; b++) used[i(a, b)] |= 2;
  }
}
/** Hedges along a box, with holes: "s4" is the fifth tile of its south side. */
function hedges(x0, y0, x1, y1, gaps = [], face = 9) { let n = 0; const add = (key, x, y) => { if (gaps.includes(key)) { used[i(x, y)] |= 2; return; } if (free(x, y, 1, 1, true)) put(n++ % face === 4 ? "hedge_face" : "hedge", x, y, key[0] === "n" ? 2 : key[0] === "w" ? 1 : key[0] === "e" ? 3 : 0); }; for (let x = x0; x <= x1; x++) { add(`s${x - x0}`, x, y0); add(`n${x - x0}`, x, y1); } for (let y = y0 + 1; y < y1; y++) { add(`w${y - y0}`, x0, y); add(`e${y - y0}`, x1, y); } }
/** Overlay for the free tiles of a box. */
const lay = (x0, y0, x1, y1, id) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!(flags[i(x, y)] & 1)) overlay[i(x, y)] = id; };
/** Keeps a way free of scattered things. */
const keep = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) used[i(x, y)] |= 2; };
function build() {
  bridges();
  // ---------------------------------------------------------------- the grand square: rings of paler stone, red and gold, and the palace at the end of it
  for (let y = 84; y < 124; y++) for (let x = 74; x < 121; x++) { if (overlay[i(x, y)] !== SETTS) continue; const d = Math.hypot(x + .5 - SQUARE[0], y + .5 - SQUARE[1]), a = Math.atan2(x + .5 - SQUARE[0], y + .5 - SQUARE[1]) * 4 / Math.PI; if (d < 19.5) overlay[i(x, y)] = d > 18.2 || (d > 10.8 && d < 12) ? RED : d > 10 && d < 13 ? GOLD : d < 4 ? RED : d < 10 && Math.abs(a - Math.round(a)) < .32 - d * .022 ? RED : d < 10 ? FLAGS : (x + y) % 5 === 0 ? FLAGS : SETTS; }
  lay(95, 113, 98, 123, RED); keep(93, 78, 100, 90); keep(92, 112, 101, 123);
  all([["fountain", 94, 99], ["bandstand", 83, 109], ["campanile", 112, 113], ["palace_mid", 91, 124], ["palace_wing", 81, 125], ["palace_wing", 103, 125], ["palace_tower", 76, 125], ["palace_tower", 113, 125]]); put("palace_door", 95, 123, 0, { loose: true });
  all([["lamp", 90, 121], ["lamp", 103, 121], ["lamp", 88, 94], ["lamp", 104, 94], ["lamp", 88, 108], ["lamp", 104, 108], ["lamp", 79, 101], ["lamp", 114, 101], ["lamp", 93, 83], ["lamp", 100, 83], ["statue_dance", 87, 121], ["statue_hold", 106, 121], ["statue_weep", 78, 95], ["statue_dance", 115, 94], ["maskpillar", 82, 90], ["maskpillar", 110, 90], ["banner", 92, 119], ["banner", 101, 119], ["bench", 89, 91], ["bench", 101, 91], ["cafe", 108, 98], ["cafe", 108, 104], ["cafe", 111, 96], ["signpost", 100, 86], ["walllamp", 110, 110], ["urn", 94, 121], ["urn", 99, 121]]);
  for (const [x, y, r] of [[93, 89, 0], [93, 115, 0], [76, 98, 1], [117, 98, 1]]) put("strings", x, y, r, { loose: true });
  // ---------------------------------------------------------------- the streets, from bridge to bridge
  for (const b of [[69, 95, 78, 96], [115, 97, 124, 98], [53, 94, 61, 96], [131, 96, 138, 98], [68, 129, 84, 131], [118, 129, 122, 131], [84, 131, 90, 134], [109, 131, 118, 133], [48, 127, 61, 131], [46, 101, 49, 111], [49, 83, 52, 90], [56, 125, 59, 128], [47, 125, 58, 126], [72, 54, 93, 56], [99, 51, 116, 53], [123, 52, 133, 54], [138, 57, 141, 66], [131, 93, 154, 95], [139, 87, 141, 95], [130, 98, 132, 133], [139, 74, 142, 78], [95, 72, 98, 73], [95, 80, 98, 87]]) for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) if (overlay[i(x, y)] === SETTS) { overlay[i(x, y)] = FLAGS; used[i(x, y)] |= 2; }
  // houses that keep their doors shut
  for (const [n, x, y, r] of [["far_house", 72, 88, 1], ["far_house", 72, 103, 1], ["far_house", 71, 110, 0], ["far_house", 71, 117, 1], ["far_house", 117, 88, 1], ["far_house", 119, 105, 1], ["far_house", 118, 116, 0], ["far_house", 114, 121, 0], ["far_house", 37, 88, 1], ["far_house", 37, 95, 1], ["far_house", 36, 103, 1], ["far_house", 35, 114, 1], ["far_house", 35, 121, 1], ["far_house", 37, 143, 0], ["far_house", 46, 144, 0], ["far_house", 53, 146, 0], ["far_house", 36, 133, 1], ["far_house", 57, 103, 0], ["far_house", 57, 112, 1], ["far_house", 132, 149, 0], ["far_house", 140, 150, 0], ["far_house", 148, 147, 0], ["far_house", 146, 131, 0], ["far_house", 151, 137, 1], ["far_house", 128, 105, 1], ["far_house", 128, 115, 1], ["far_house", 71, 60, 1], ["far_house", 72, 40, 1], ["far_house", 113, 58, 1], ["far_house", 112, 38, 1], ["far_house", 105, 36, 0], ["far_house", 124, 38, 1], ["far_house", 131, 38, 0], ["far_house", 140, 39, 0], ["far_house", 149, 41, 1], ["far_house", 150, 62, 1], ["far_house", 124, 60, 1], ["far_house", 40, 73, 0], ["far_house", 68, 136, 1], ["far_house", 70, 147, 0], ["far_house", 113, 151, 0], ["far_house", 101, 153, 0], ["far_house", 86, 153, 0], ["far_house", 143, 87, 0], ["far_house", 153, 84, 1]]) maybe(n, x, y, r);
  // ---------------------------------------------------------------- the mask market, west of the square over the canal
  lay(44, 86, 59, 101, SETTS); all([["stall_masks", 46, 98], ["stall_cloth", 51, 98], ["stall_sweets", 46, 87, 2], ["stall_potions", 51, 87, 2], ["stall_fish", 56, 98], ["maskpillar", 50, 92], ["lamp", 44, 93], ["lamp", 58, 91], ["crates", 55, 87], ["barrel", 57, 87], ["barrel", 44, 96], ["bench", 53, 93], ["banner", 44, 88], ["walllamp", 60, 97]]);
  for (const [x, y, r] of [[46, 94, 0], [52, 90, 0]]) put("strings", x, y, r, { loose: true });
  // ---------------------------------------------------------------- the opera house
  house("rose", 40, 112, 16, 12, ["s7", "s8"], "top_opera", WOOD, { h: CITY, pad: 1 }); lay(46, 105, 49, 111, RED); lay(47, 112, 48, 120, RED); keep(44, 104, 51, 111);
  all([["stage", 44, 122], ["seat", 43, 114], ["seat", 43, 116], ["seat", 43, 118], ["seat", 49, 114], ["seat", 49, 116], ["seat", 49, 118], ["portrait", 54, 121], ["candelabrum", 40, 112], ["candelabrum", 55, 112], ["mirror", 40, 121, 1], ["statue_weep", 44, 109], ["statue_dance", 51, 109], ["lamp", 45, 105], ["lamp", 50, 105], ["banner", 43, 107], ["banner", 52, 107]]);
  // ---------------------------------------------------------------- rich houses and the counting house, south of the grand canal
  house("gold", 80, 58, 9, 7, ["n4"], "top_c", MARBLE, { h: CITY, pad: 1 }); for (let x = 80; x <= 88; x++) if (x !== 84) put(x === 80 || x === 88 ? "counter" : "booth", x, 60); all([["chest", 81, 58, 2], ["chest", 86, 58, 2], ["books", 83, 58, 2], ["books", 88, 58, 2], ["candelabrum", 80, 64], ["candelabrum", 88, 64]]);
  house("red", 102, 57, 10, 8, ["w3"], "top_d", WOOD, { h: CITY, pad: 1 }); all([["harpsichord", 109, 62], ["rug", 105, 60], ["table", 105, 62], ["chair", 104, 62, 1], ["chair", 107, 62, 3], ["fireplace", 105, 64], ["bed", 110, 57], ["books", 102, 64], ["books", 103, 64], ["candelabrum", 108, 57], ["mirror", 107, 57, 2]]);
  house("rose", 79, 45, 7, 6, ["e3"], "top_a", WOOD, { h: CITY, pad: 1 }); all([["bed", 79, 49], ["table", 81, 46], ["chair", 81, 47], ["fireplace", 82, 50], ["candelabrum", 85, 50], ["rug", 81, 48]]);
  house("red", 104, 44, 6, 7, ["w3"], "top_b", WOOD, { h: CITY, pad: 1 }); all([["desk", 107, 48], ["books", 105, 50], ["books", 106, 50], ["chair", 108, 47, 2], ["candelabrum", 109, 50], ["rug", 105, 46], ["bed", 108, 44]]);
  house("gold", 81, 34 + 2, 6, 6, ["e3"], "top_e", WOOD, { h: CITY, pad: 1 }); all([["range", 82, 41], ["table", 82, 37], ["shelves", 84, 41], ["counter", 86, 40], ["barrel", 81, 40]]);
  // the landing, where everybody arrives
  lay(93, 38, 99, 71, SETTS); lay(95, 40, 97, 70, FLAGS); keep(93, 38, 100, 72); all([["lamp", 92, 41], ["lamp", 100, 41], ["lamp", 92, 53], ["lamp", 100, 53], ["lamp", 92, 66], ["lamp", 100, 66], ["maskpillar", 91, 46], ["maskpillar", 101, 46], ["statue_hold", 91, 60], ["statue_weep", 100, 60], ["orange", 92, 49], ["orange", 100, 49], ["orange", 92, 57], ["orange", 100, 56], ["orange", 92, 63], ["orange", 100, 63], ["signpost", 99, 43], ["bench", 90, 51], ["crates", 90, 40], ["crates", 102, 39], ["barrel", 102, 41], ["banner", 93, 40], ["banner", 99, 40]]);
  put("strings", 93, 45, 0, { loose: true }); put("strings", 93, 61, 0, { loose: true });
  // ---------------------------------------------------------------- the glassworks' island: furnace, anvil, a kitchen, and lines to fish with
  house("rose", 134, 48, 10, 8, ["n4", "n5"], "top_d", MARBLE, { h: CITY, pad: 1 }); all([["furnace", 134, 48], ["anvil", 137, 49], ["glassbench", 140, 48, 2], ["glassbench", 141, 52], ["range", 134, 55], ["shelves", 143, 55], ["shelves", 143, 48, 2], ["table", 138, 52], ["barrel", 140, 55]]);
  all([["crates", 131, 58], ["crates", 146, 50], ["barrel", 146, 52], ["lamp", 137, 58], ["lamp", 142, 58], ["bench", 148, 56], ["stall_fish", 128, 50, 1], ["pole2", 130, 62], ["signpost", 145, 59], ["cafe", 134, 60]]); lay(130, 45, 150, 63, SETTS); lay(134, 48, 143, 55, MARBLE);
  // ---------------------------------------------------------------- the gardens: a maze of hedges with a rose court in it
  hedges(41, 43, 59, 63, ["e10", "e11", "w10", "s9", "n9", "n10"]); hedges(45, 47, 55, 59, ["s5", "n5"], 7); lay(60, 53, 64, 55, PATH);
  for (let y = 44; y <= 62; y++) for (let x = 42; x <= 58; x++) if (!(used[i(x, y)] & 1) && !(x > 45 && x < 55 && y > 47 && y < 59)) overlay[i(x, y)] = PATH; lay(50, 47, 50, 59, PATH); lay(47, 53, 53, 53, PATH);
  all([["pergola", 49, 52], ["roses", 47, 49], ["roses", 48, 50], ["roses", 53, 49], ["roses", 52, 50], ["roses", 47, 57], ["roses", 48, 56], ["roses", 53, 57], ["roses", 52, 56], ["statue_dance", 47, 53], ["statue_weep", 53, 53], ["bench", 46, 55, 1], ["urn", 43, 45], ["urn", 57, 45], ["urn", 43, 61], ["urn", 57, 61], ["lamp", 60, 51], ["lamp", 60, 57], ["statue_hold", 62, 47], ["orange", 62, 60], ["orange", 62, 63], ["bench", 61, 65]]);
  // ---------------------------------------------------------------- behind the palace: another garden, for people who want to be alone
  hedges(86, 138, 108, 150, ["s10", "s11", "s12", "w5", "w6", "e5", "e6"], 6); lay(96, 135, 98, 149, PATH); all([["fountain", 94, 142, 0], ["statue_dance", 89, 141], ["statue_weep", 105, 141], ["statue_hold", 89, 147], ["statue_dance", 105, 147], ["bench", 91, 144], ["bench", 102, 144], ["lamp", 95, 137], ["lamp", 99, 137], ["roses", 92, 140], ["roses", 101, 140], ["roses", 92, 148], ["roses", 101, 148], ["pergola", 78, 140], ["orange", 82, 146], ["orange", 112, 146]]);
  // ---------------------------------------------------------------- north-west: more houses that have not slept
  house("gold", 42, 130, 7, 6, ["s3"], "top_a", WOOD, { h: CITY, pad: 1 }); all([["bed", 42, 134], ["books", 47, 135], ["table", 45, 131], ["candelabrum", 48, 130], ["mirror", 45, 135]]);
  house("red", 52, 131, 6, 6, ["s3"], "top_e", WOOD, { h: CITY, pad: 1 }); all([["workbench", 53, 136], ["workbench", 55, 134], ["shelves", 57, 136], ["counter", 52, 133], ["counter", 53, 133], ["candelabrum", 57, 131]]);
  all([["lamp", 50, 128], ["lamp", 41, 127], ["orange", 58, 127], ["statue_weep", 50, 140], ["crates", 44, 139], ["bench", 54, 127], ["cafe", 43, 126]]);
  // ---------------------------------------------------------------- north-east: the wall round the poor quarter, its gate, and the only chapel
  fence("plaguewall", 134, 98, 153, 128, ["s8", "s9", "s10", "s11", "s12"]); for (const x of [136, 140, 148, 151]) put("candles", x, 96, 0, { loose: true }); put("plaguegate", 142, 97); for (let y = 98; y <= 128; y++) for (let x = 134; x <= 153; x++) { const k = i(x, y); overlay[k] = noise(x, y, 4, 61) > .1 ? 126 : 184; flags[k] |= 1; used[k] |= 2; }
  for (const [n, x, y] of [["dead_house", 135, 101], ["dead_house", 142, 104], ["dead_house", 148, 101], ["dead_house", 136, 110], ["dead_house", 144, 113], ["dead_house", 148, 120], ["dead_house", 137, 120], ["deadcart", 141, 100]]) put(n, x, y, 0, { loose: true });
  all([["notice", 140, 95], ["notice", 149, 95], ["shrine", 147, 96], ["shrine", 138, 96], ["statue_weep", 151, 92], ["lamp", 136, 92], ["lamp", 150, 88]]);
  house("gold", 136, 78, 7, 9, ["n3"], "top_chapel", MARBLE, { h: CITY, pad: 1 }); all([["altar", 138, 78, 2], ["pew", 136, 81], ["pew", 140, 81], ["pew", 136, 83], ["pew", 140, 83], ["candelabrum", 136, 78], ["candelabrum", 142, 78], ["lectern", 141, 79]]); lay(139, 80, 139, 91, RED);
  // two sickbeds in the open, by the chapel; the sister has run out of floor
  all([["sickbed", 146, 82], ["sickbed", 148, 82], ["sickbed", 150, 82], ["candelabrum", 147, 85], ["bench", 151, 89]]);
  // ---------------------------------------------------------------- east of the square, two more palaces on the water
  house("red", 130, 134, 9, 7, ["s4"], "top_c", WOOD, { h: CITY, pad: 1 }); all([["harpsichord", 136, 138], ["rug", 133, 136], ["bed", 130, 139], ["fireplace", 133, 140], ["candelabrum", 138, 134]]);
  all([["orange", 141, 134], ["statue_hold", 143, 137], ["lamp", 134, 131], ["cypress", 144, 141], ["cypress", 128, 142]]);
  // ---------------------------------------------------------------- the edges of the water: kerbs, poles, boats
  const boats = [["gondola", 88, 76, 1], ["gondola", 104, 70, 1], ["gondola", 57, 80, 1], ["gondola", 127, 70, 1], ["gondola", 97, 33, 1], ["gondola_open", 76, 79, 1], ["gondola_open", 112, 74, 1], ["gondola", 63, 104, 0], ["gondola_open", 64, 118, 0], ["gondola", 125, 106, 0], ["gondola_sunk", 125, 122, 0], ["gondola_open", 70, 46, 0], ["gondola", 119, 40, 0], ["gondola_open", 34, 90, 0], ["gondola", 155, 70, 0], ["gondola_open", 88, 30, 1], ["gondola_sunk", 150, 156, 1]];
  for (const [n, x, y, r] of boats) if (PIECES[n]) { const [w, d] = map.size(n, r); let ok = true; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) if (overlay[i(x + a, y + b)] !== WATER || used[i(x + a, y + b)] & 4) ok = false; if (ok) put(n, x, y, r, { loose: true }); else boats.lost = (boats.lost ?? 0) + 1; }
  if (boats.lost) console.log(`${boats.lost} boats left out`);
  const dry = (x, y) => !(flags[i(x, y)] & 1) && x >= 32 && y >= 32 && x < 160 && y < 160, wetAt = (x, y) => overlay[i(x, y)] === BANK;
  for (let y = 33; y < 159; y++) for (let x = 33; x < 159; x++) { if (!dry(x, y) || BRIDGES.some(([, bx, by, l, w, east]) => x >= bx - 1 && y >= by - 1 && x <= bx + (east ? l : w) && y <= by + (east ? w : l)) || map.locs.some((l) => l.x === x && l.y === y && PIECES[l.name].shape === 0)) continue; let one = false; [[-1, 0, 0], [0, 1, 1], [1, 0, 2], [0, -1, 3]].forEach(([dx, dy, r]) => { if (!one && wetAt(x + dx, y + dy)) (one = true), map.wall((x * 7 + y * 3) % 11 < 4 && y > 66 && y < 124 ? "balustrade" : "kerb", x, y, r); }); }
  for (let y = 34; y < 158; y++) for (let x = 34; x < 158; x++) if (overlay[i(x, y)] === WATER && (x * 13 + y * 29) % 23 === 0 && [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => dry(x + a, y + b))) put(rng() < .7 ? "pole" : "pole2", x, y, 0, { loose: true });
  // ---------------------------------------------------------------- planting, and the lagoon outside with its lights
  const paved = (x, y) => overlay[i(x, y)] === SETTS && steep(x, y) < .5, green = (x, y) => garden(x, y) && overlay[i(x, y)] === 0;
  scatter(500, [34, 34, 158, 158], ["orange", "urn", "lamp", "cypress", "roses", "statue_hold", "cypress"], 3, paved); scatter(300, [36, 36, 118, 156], ["cypress", "cypress", "roses", "orange"], 1, green); scatter(120, [34, 34, 158, 158], ["crates", "barrel", "bench", "banner"], 3, paved);
  for (let k = 0; k < 420; k++) { const x = Math.floor(5 + rng() * 180), y = Math.floor(5 + rng() * 180), o = outside(x, y, 32, 32, 159, 159); if (o < 5 || o > 24 || used[i(x, y)] & 4) continue; const n = ["islet", "pole2", "far_house", "pole", "islet"][k % 5], [w, d] = PIECES[n].size; let ok = true; for (let a = -3; a < w + 3; a++) for (let b = -3; b < d + 3; b++) if (used[i(x + a, y + b)] & 4) ok = false; if (!ok) continue; put(n, x, y, k & 3, { loose: true }); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) used[i(x + a, y + b)] |= 4; }
}
if (Object.keys(PIECES).length) build();
map.soften([WATER, FLAGS, RED, GOLD, SETTS]);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 32 || y < 32 || x > 159 || y > 159) flags[i(x, y)] |= 1;   // the edge of the world
const below = fs.existsSync(path.join(__dirname, "below.cjs")) ? require("./below.cjs") : null;
module.exports = { ...map, G, steep, BRIDGES, below };
if (require.main === module) { const n = {}; for (const l of map.locs) n[l.name] = (n[l.name] ?? 0) + 1; console.log(Object.entries(n).map(([a, b]) => `${a}:${b}`).join(" ")); console.log(map.problems.length ? map.problems.join("\n") : "no problems", map.locs.length); }
