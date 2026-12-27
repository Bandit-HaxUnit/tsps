"use strict";
// The Gilded Claw's map: the Strip, the casino and the noodle shop. plan.cjs has the casino's rooms.
//   node layout.cjs            says what stands on something, and what cannot be reached
// The same land is laid twice: as everybody sees it (doors shut and locked), and as a crew has it to itself (no doors at all: the plugin hangs them).
const fs = require("node:fs"), path = require("node:path"), { createMap, noise } = require("../saltmourn/map.cjs"), { ROOMS, DOORS, VAULT, SPOT } = require("./plan.cjs");
const BASE = { x: 1024, y: 4736 }, JOB = { x: 640, y: 4416 }, N = 192, LOW = 44, HIGH = 72;
const STREET = 188, KERB = 650, PLAZA = 324, RED = 330, GOLDEN = 226, WOOD = 273, TILE = 340, DARK = 634, PLUM = 102, TEAL = 62, MARBLE = 270;
const listed = path.join(__dirname, "out/pieces.json"), PIECES = Object.fromEntries((fs.existsSync(listed) ? JSON.parse(fs.readFileSync(listed)) : []).map((p) => [p.name, p]));
function make(job) {
  const map = createMap({ N, BASE: job ? JOB : BASE, PIECES, seed: 41, land: (x, y) => (x >= 90 && x <= 102 && y >= 129 && y <= 134 ? HIGH : LOW) }), { i, overlay, under, flags, used, scatter } = map;
  const put = (name, x, y, r = 0, o) => map.put(name, x, y, r, o), all = (list) => { for (const [n, x, y, r = 0, loose] of list) put(n, x, y, r, loose ? { loose: true } : undefined); };
  const lay = (x0, y0, x1, y1, id) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { overlay[i(x, y)] = id; used[i(x, y)] |= 2; } }, shut = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { flags[i(x, y)] |= 1; used[i(x, y)] |= 2; } };
  // ---------------------------------------------------------------- walls on the edges of tiles
  const wide = (x, y, side) => [[x, y, side], side === 0 ? [x - 1, y, 2] : side === 2 ? [x + 1, y, 0] : side === 1 ? [x, y + 1, 3] : [x, y - 1, 1]];
  const edges = new Map(), key = (x, y, side) => (side === 0 ? `v${x},${y}` : side === 2 ? `v${x + 1},${y}` : side === 1 ? `h${x},${y + 1}` : `h${x},${y}`);
  const edge = (x, y, side, name) => { edges.set(key(x, y, side), { at: wide(x, y, side), name }); };
  function hang() {
    const taken = new Set(), left = [...edges.values()]; // a tile takes one wall: whoever has one place left goes first
    while (left.length) { left.sort((a, b) => a.at.filter(([x, y]) => !taken.has(`${x},${y}`)).length - b.at.filter(([x, y]) => !taken.has(`${x},${y}`)).length); const e = left.shift(), spot = e.at.find(([x, y]) => !taken.has(`${x},${y}`)); if (!spot) { map.problems.push(`no room for the wall ${e.name} at ${e.at[0]}`); continue; } taken.add(`${spot[0]},${spot[1]}`); map.wall(e.name, ...spot); }
  }
  const PATTERN = { cas: ["plain", "lamp", "plain", "pier"], out: ["plain", "window", "pier", "window"], staff: ["plain", "plain", "lamp", "plain"], vault: ["plain", "plain", "lamp", "plain"], strip: ["plain", "window", "plain", "window"], dive: ["plain", "window", "lamp", "plain"] };
  const kind = (kit, n) => `${kit}_${PATTERN[kit][n % 4]}`;
  /** The four sides of a box; what is there already stays (the better room goes first). open: "s4" is the fifth tile of the south side. */
  function room([x0, y0, x1, y1], kit, floor, { open = [], sides = "nesw", roof = true } = {}) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { overlay[i(x, y)] = floor; used[i(x, y)] |= 2; if (roof) flags[i(x, y)] |= 4; }
    const add = (s, n, x, y, side) => { if (sides.includes(s) && !open.includes(`${s}${n}`) && !edges.has(key(x, y, side))) edge(x, y, side, kind(kit, n)); };
    for (let x = x0; x <= x1; x++) { add("s", x - x0, x, y0, 3); add("n", x - x0, x, y1, 1); } for (let y = y0; y <= y1; y++) { add("w", y - y0, x0, y, 0); add("e", y - y0, x1, y, 2); }
  }
  const run = (s, a, b) => Array.from({ length: b - a + 1 }, (_, k) => `${s}${a + k}`);
  // ---------------------------------------------------------------- the ground
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = i(x, y), m = noise(x, y, 4, 9); under[k] = 174; overlay[k] = y >= 60 && y <= 69 ? STREET : m > .25 ? DARK : KERB; }
  for (let y = 70; y <= 83; y++) for (let x = 62; x <= 129; x++) { overlay[i(x, y)] = 0; under[i(x, y)] = 108; used[i(x, y)] |= 2; } lay(92, 70, 99, 83, RED); for (let y = 70; y < 83; y++) for (let x = 84; x < 109; x++) { const d = Math.hypot(x - 96, y - 76); if (d < 7.6) overlay[i(x, y)] = RED; } lay(32, 60, 159, 69, STREET); lay(32, 58, 159, 59, KERB);
  // ---------------------------------------------------------------- the casino. The outer wall first
  const inner = (name) => ROOMS[name]; const outer = [62, 84, 129, 147];
  for (const [x, y, side] of [...Array(68)].flatMap((_, k) => [[62 + k, 84, 3], [62 + k, 147, 1]]).concat([...Array(64)].flatMap((_, k) => [[62, 84 + k, 0], [129, 84 + k, 2]]))) { const n = side % 2 ? x - 62 : y - 84; edge(x, y, side, kind("out", n)); }
  for (const x of [93, 94, 95, 96, 97, 98]) edges.delete(key(x, 84, 3));
  room(inner("floor"), "cas", RED, { open: [...run("s", 13, 26), ...run("n", 10, 29)] }); room(inner("lobby"), "cas", MARBLE, { sides: "ew", open: ["w3", "w4", "e3", "e4"] }); room(inner("bar"), "cas", WOOD, { open: ["e3", "e4"] }); room(inner("shop"), "cas", WOOD, { open: ["w3", "w4"] }); room(inner("stage"), "cas", WOOD, { sides: "ew" }); room(inner("balcony"), "cas", GOLDEN, { sides: "" });
  room([86, 128, 89, 133], "cas", DARK, { sides: "wn" }); room([102, 128, 105, 133], "cas", DARK, { sides: "en" }); for (let x = 90; x <= 101; x++) if (!edges.has(key(x, 133, 1))) edge(x, 133, 1, kind("cas", x));
  for (const n of ["kitchen", "west", "teller", "counting", "laundry", "backstage", "dock", "east", "guards"]) room(inner(n), "staff", n === "kitchen" || n === "laundry" ? TILE : n === "backstage" ? WOOD : n === "counting" ? RED : KERB);
  room(inner("office"), "cas", TEAL); room(inner("rollers"), "cas", PLUM); for (const n of ["hoard", "vaults", "archive", "boiler"]) room(inner(n), "vault", n === "hoard" ? GOLDEN : n === "archive" ? WOOD : DARK, { open: n === "hoard" ? run("s", VAULT.x - 80, VAULT.x - 78) : [] });
  for (let x = VAULT.x; x < VAULT.x + 3; x++) edges.delete(key(x, 137, 1));
  for (const [name, [x, y, side, what]] of Object.entries(DOORS)) { if (job) edges.set(key(x, y, side), { at: wide(x, y, side), name: null }); else edge(x, y, side, what); void name; }
  // the edge of a door is kept free for the plugin, so that nothing else hangs on its tile
  const kept = []; for (const [k, e] of [...edges]) if (e.name === null) { edges.delete(k); kept.push(e.at[0]); }
  if (!job) put("vaultdoor", VAULT.x, 138, 0, { loose: true });
  // the teller's counter looks out on the floor
  for (let y = 101; y <= 107; y++) { edges.delete(key(76, y, 0)); put("cagebars", 75, y, 3); }
  // ---------------------------------------------------------------- houses on the Strip
  const house = (r, kit, floor, open, roof) => { room(r, kit, floor, { open: [] }); for (const s of open) { const n = Number(s.slice(1)), [x0, y0, x1, y1] = r, [x, y, side] = s[0] === "n" ? [x0 + n, y1, 1] : s[0] === "s" ? [x0 + n, y0, 3] : s[0] === "w" ? [x0, y0 + n, 0] : [x1, y0 + n, 2]; edge(x, y, side, `${kit}_door`); } put(roof, r[0], r[1], 0, { plane: 1 }); };
  house([56, 44, 69, 56], "dive", WOOD, ["n4"], "top_noodle"); house([76, 46, 87, 56], "strip", WOOD, ["n5"], "top_shop"); house([92, 46, 103, 56], "strip", WOOD, ["n5"], "top_dress"); house([110, 42, 133, 56], "strip", MARBLE, ["n11", "n12"], "top_hotel");
  hang();
  // ---------------------------------------------------------------- roofs of the casino: the front, then slabs with lights in them
  if (true) { put("front_wing", 62, 84, 0, { plane: 1 }); put("front_mid", 86, 84, 0, { plane: 1 }); put("front_wing", 106, 84, 0, { plane: 1 }); for (let a = 0; a < 7; a++) for (let b = 0; b < 6; b++) { const x = Math.min(62 + 10 * a, 120), y = Math.min(91 + 10 * b, 138); put((a + b) % 2 ? "roof_flat" : "roof_glass", x, y, 0, { plane: 1 }); } put("canopy", 92, 81, 0, { loose: true }); }
  // ---------------------------------------------------------------- the gaming floor
  if (!job) all([["chandelier", 94, 104, 0, true]]); all([["piano", 82, 116], ["pillar", 80, 96], ["pillar", 111, 96], ["pillar", 80, 114], ["pillar", 111, 114], ["pillar", 88, 92], ["pillar", 103, 92], ["wheeltable", 84, 108], ["wheeltable", 105, 108], ["cardtable", 84, 100, 2], ["cardtable", 105, 100, 2], ["dicetable", 89, 113], ["dicetable", 100, 113],
    ...[93, 94, 95, 96, 97, 98].map((y) => ["slots", 115, y, 1]), ...[109, 110, 111, 112, 113, 114, 115].map((y) => ["slots", 115, y, 1]), ...[79, 80, 81, 82, 83].map((x) => ["slots", x, 119, 0]),
    ["stool", 84, 107], ["stool", 86, 107], ["stool", 105, 107], ["stool", 107, 107], ["stool", 85, 103], ["stool", 83, 102], ["stool", 106, 103], ["stool", 108, 102], ["palm", 77, 92], ["palm", 114, 92], ["palm", 77, 118], ["palm", 107, 118], ["ropes", 88, 119], ["ropes", 90, 119], ["ropes", 101, 119], ["ropes", 103, 119], ["ropes", 108, 118, 1], ["ropes", 112, 118, 1],
    ["roundtable", 91, 116], ["roundtable", 98, 117], ["roundtable", 95, 116], ["roundtable", 84, 94], ["roundtable", 107, 94], ["stool", 85, 94], ["stool", 108, 94]]);
  all([["stage", 91, 121, 0, true], ["curtain", 86, 127], ["curtain", 88, 127], ["curtain", 102, 127], ["curtain", 104, 127], ["spotlight", 96, 122, 0, true], ["balcony_front", 90, 128, 0, true]]); shut(86, 127, 105, 128); if (!job) shut(86, 120, 105, 126);
  all([["hoard_show", 99, 130, 0, true], ["hoard_show", 90, 130, 1, true], ["hoard_flat", 92, 128, 0, true]]); shut(86, 128, 105, 133);
  for (let y = 92; y <= 119; y++) for (const x of [92, 99]) overlay[i(x, y)] = GOLDEN; for (let x = 76; x <= 115; x++) for (const y of [106]) overlay[i(x, y)] = GOLDEN; lay(93, 84, 98, 91, RED); lay(93, 81, 98, 83, RED);
  put("tube", 96, 118);
  // lobby, bar and chip shop
  all([["palm", 89, 85], ["palm", 102, 85], ["sofa", 89, 89, 1], ["sofa", 102, 89, 3], ["ropes", 92, 90, 1], ["ropes", 99, 90, 1], ["rug", 94, 86, 0, true]]);
  for (let x = 78; x <= 84; x++) put("bar", x, 86, 0); for (let x = 78; x <= 84; x++) put("barback", x, 84, 2); all([["roundtable", 79, 89], ["stool", 80, 89], ["roundtable", 83, 90], ["stool", 84, 90], ["palm", 86, 84]]);
  for (let x = 106; x <= 112; x++) put("counter", x, 86, 2); for (let x = 105; x <= 113; x++) put("shopshelf", x, 84, 2); all([["hatstand", 114, 90], ["costumes", 107, 91], ["palm", 105, 90]]);
  // kitchens, corridor, counting room
  all([["stove", 65, 92], ["stove", 66, 92], ["stove", 71, 92], ["sink", 73, 92], ["counter", 66, 87], ["counter", 67, 87], ["counter", 68, 87], ["counter", 69, 87], ["counter", 66, 88, 2], ["counter", 67, 88, 2], ["counter", 68, 88, 2], ["counter", 69, 88, 2], ["barrel", 62, 84], ["barrel", 63, 84], ["crates", 62, 91], ["crates", 74, 84], ["shelf_rec", 70, 84, 2], ["barrel", 75, 91], ["crates", 63, 96], ["barrel", 65, 97]]);
  if (!job) put("safe", 63, 108); all([["desk", 65, 104], ["desk", 68, 100, 2], ["crates", 62, 99], ["shelf_rec", 66, 109], ["shelf_rec", 67, 109], ["shelf_rec", 68, 109], ["stool", 74, 104, 0], ["stool", 74, 107], ["lockers", 73, 109]]);
  all([["chute", 65, 118], ["tub", 63, 112], ["tub", 66, 112], ["tub", 70, 116, 1], ["crates", 74, 111], ["barrel", 62, 118], ["shelf_rec", 72, 119]]);
  all([["mirror", 64, 133], ["mirror", 66, 133], ["mirror", 68, 133], ["costumes", 72, 131], ["costumes", 75, 131], ["sofa", 64, 128, 1], ["crates", 83, 121], ["crates", 82, 132], ["barrel", 84, 132], ["poster", 77, 121], ["roundtable", 72, 126], ["stool", 73, 126], ["rug", 70, 124, 0, true]]);
  // the other side: dock, guards, office, high rollers
  all([["crates", 118, 86], ["crates", 119, 86], ["crates", 118, 87], ["crates", 123, 85], ["barrel", 124, 85], ["barrel", 121, 93], ["crates", 122, 93], ["crates", 127, 94], ["barrel", 128, 94], ["crates", 125, 92]]);
  all([["roster", 122, 109], ["alarmbell", 129, 100, 1], ["lockers", 125, 109], ["lockers", 127, 109], ["bunk", 122, 96], ["bunk", 124, 96], ["bunk", 126, 96], ["dinertable", 124, 103], ["stool", 123, 103], ["stool", 126, 103], ["barrel", 129, 97]]);
  all([["desk", 124, 116], ["throne", 125, 111], ["palm", 129, 119], ["palm", 120, 110], ["shelf_rec", 122, 119], ["shelf_rec", 123, 119], ["mirror", 127, 119], ["rug", 121, 113, 0, true]]);
  all([["wheeltable", 115, 126], ["cardtable", 121, 124, 2], ["artcase", 108, 128], ["artcase", 108, 131], ["artcase", 112, 131], ["sofa", 113, 121, 2], ["sofa", 125, 121, 2], ["palm", 106, 133], ["palm", 129, 120], ["roundtable", 116, 122], ["stool", 116, 125], ["stool", 122, 127], ["bar", 127, 127, 3], ["bar", 127, 128, 3], ["barback", 129, 127, 1], ["barback", 129, 128, 1], ["rug", 109, 123, 0, true]]); if (!job) put("strongbox", 126, 132);
  // the vaults
  all([["artcase", 82, 134], ["artcase", 108, 134], ["barrel", 62, 134], ["crates", 129, 134], ["crates", 63, 134]]); for (let x = 64; x <= 76; x += 4) for (const y of [140, 144]) { put("shelf_rec", x, y, 0); put("shelf_rec", x + 1, y, 0); } all([["drain", 77, 145], ["desk", 63, 146], ["boiler", 122, 143], ["boiler", 126, 143], ["fusebox", 115, 147], ["barrel", 113, 139], ["crates", 128, 139]]);
  all([["hoard_big", 92, 140, 0, true], ["hoard_mid", 82, 143], ["hoard_mid", 106, 143], ["hoard_small", 88, 144], ["hoard_small", 102, 144], ["hoard_mid", 82, 138], ["hoard_mid", 106, 138], ["hoard_flat", 87, 138, 0, true], ["hoard_flat", 99, 138, 0, true]]);
  // ---------------------------------------------------------------- what stands along the walls: about as much as in the game's own rooms, and never within reach of a door
  const doors = [...Object.values(DOORS).flatMap(([x, y, s]) => [[x, y], [x + [-1, 0, 1, 0][s], y + [0, 1, 0, -1][s]]]), [94, 138], [95, 138], [96, 138], [60, 56], [81, 56], [97, 56], [121, 56], [122, 56]], clearOf = (x, y, r = 1) => doors.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) > r);
  /** names: "piece" or "piece:way to turn on the north wall". every: tiles between them. */
  function furnish([x0, y0, x1, y1], names, every, sides = "news", from = 1) { let n = 0; for (const s of sides) { const along = "ns".includes(s) ? [x0, x1] : [y0, y1]; for (let t = along[0] + from; t <= along[1] - 1; t += every) { const name = names[n % names.length], r = { n: 0, e: 1, s: 2, w: 3 }[s], [w, d] = map.size(name, r), x = s === "w" ? x0 : s === "e" ? x1 - w + 1 : t, y = s === "s" ? y0 : s === "n" ? y1 - d + 1 : t; let ok = x + w - 1 <= x1 && y + d - 1 <= y1; for (let a = x; ok && a < x + w; a++) for (let b = y; b < y + d; b++) if ((used[i(a, b)] & 1) || !clearOf(a, b, 2)) ok = false; if (ok) { put(name, x, y, r); n++; } } } }
  const group = (list) => { for (const [n, x, y, r = 0] of list) { const [w, d] = map.size(n, r); let ok = true; for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) if (used[i(a, b)] & 1) ok = false; if (ok) put(n, x, y, r); } };
  furnish(ROOMS.floor, ["slots", "slots", "palm", "slots", "slots", "sofa"], 3, "ew"); for (const [x, y] of [[80, 104], [80, 110], [111, 104], [111, 110], [90, 96], [100, 96], [89, 107], [101, 107], [103, 116], [78, 100], [113, 101]]) group([["roundtable", x, y], ["stool", x + 1, y], ["stool", x - 1, y]]);
  furnish(ROOMS.kitchen, ["shelf_rec", "barrel", "counter", "crates"], 2); furnish(ROOMS.counting, ["lockers", "shelf_rec", "crates", "desk"], 3); furnish(ROOMS.laundry, ["tub", "costumes", "crates", "barrel"], 3); group([["counter", 67, 114], ["counter", 68, 114], ["counter", 69, 114]]);
  furnish(ROOMS.backstage, ["costumes", "mirror", "crates", "barrel", "costumes", "sofa"], 3); group([["crates", 78, 127], ["crates", 79, 127], ["barrel", 78, 128], ["costumes", 66, 127], ["mirror", 73, 129], ["roundtable", 80, 124], ["stool", 81, 124]]); furnish(ROOMS.dock, ["crates", "barrel", "crates", "bin"], 2); group([["crates", 121, 88], ["crates", 122, 88], ["crates", 121, 89], ["barrel", 126, 87], ["crates", 125, 88]]);
  furnish(ROOMS.guards, ["lockers", "barrel", "crates", "shelf_rec"], 3); furnish(ROOMS.rollers, ["palm", "sofa", "artcase", "bar"], 4); group([["roundtable", 111, 124], ["stool", 112, 124], ["stool", 110, 124], ["roundtable", 120, 130], ["stool", 121, 130]]); furnish(ROOMS.boiler, ["barrel", "crates", "barrel", "lockers"], 3); furnish(ROOMS.archive, ["shelf_rec", "crates"], 3); furnish(ROOMS.lobby, ["palm", "sofa"], 3, "ew");
  furnish(ROOMS.east, ["palm", "crates", "barrel"], 5, "e"); furnish(ROOMS.west, ["barrel", "crates"], 6, "s"); furnish(ROOMS.vaults, ["crates", "barrel", "artcase", "shelf_rec"], 6, "s", 3);
  // ---------------------------------------------------------------- the Strip
  all([["fountain", 93, 73], ["arrivalgate", 38, 65, 1, true], ["signpost", 47, 59], ["lamp", 52, 58], ["poster", 89, 71], ["poster", 102, 71]]);
  for (const x of [40, 64, 74, 90, 106, 136, 148]) put("lamp", x, 58); for (const x of [36, 48, 60, 72, 84, 107, 119, 131, 143, 155]) put("lamp", x, 70); for (const [x, y] of [[66, 80], [78, 82], [88, 81], [103, 81], [113, 82], [125, 80]]) put("lamp", x, y);
  for (const x of [66, 78, 87, 104, 114, 126]) put("streetpalm", x, 72); for (const [x, y] of [[72, 78], [82, 78], [109, 78], [119, 78]]) { put("bench", x, y); put("hedge", x - 1, y + 2); put("hedge", x, y + 2); put("hedge", x + 1, y + 2); put("hedge", x + 2, y + 2); } for (const x of [89, 91, 100, 102]) put("bollard", x, 80);
  for (const l of [...map.locs]) if (l.name === "lamp" && l.y < 83) put("shine_warm", l.x - 1, l.y - 3, 0, { loose: true }); for (const [x, y] of [[90, 60], [95, 60], [86, 65], [100, 65], [94, 66]]) put("shine_gold", x, y, 0, { loose: true }); for (const [x, y] of [[80, 60], [104, 61], [74, 64], [110, 65], [58, 61], [118, 60], [128, 63]]) put("shine_red", x, y, 0, { loose: true });
  for (let k = 0; k < 40; k++) { const x = 34 + (k * 37) % 122, y = 58 + (k * 23) % 20; if (!(used[i(x, y)] & 1) && !(Math.hypot(x - 96, y - 76) < 6)) put(k % 2 ? "puddle1" : "puddle2", x, y, k & 1 ? 0 : 2, { loose: true }); }
  if (!job) put("cart", 60, 59, 0); all([["bin", 59, 86], ["bin", 59, 87], ["crates", 58, 92], ["bin", 131, 92], ["crates", 132, 87], ["bench", 58, 122, 1], ["lamp", 58, 98], ["lamp", 58, 126], ["lamp", 133, 90], ["lamp", 133, 112], ["lamp", 58, 112], ["lamp", 133, 134], ["bin", 59, 118], ["crates", 133, 126]]); for (const [x, y] of [[58, 98], [58, 112], [58, 126], [133, 90], [133, 112], [133, 134]]) put("shine_warm", x - 1, y - 3, 0, { loose: true });
  // inside the houses
  all([["plantable", 61, 48], ["noodlepot", 57, 45], ["counter", 58, 47], ["counter", 57, 47], ["stove", 58, 44, 2], ["stove", 59, 44, 2], ["records", 66, 56], ["blueprints", 66, 44, 2], ["dinertable", 57, 54], ["stool", 59, 54], ["dinertable", 63, 54], ["crates", 69, 45], ["crates", 69, 47], ["barrel", 69, 50], ["stool", 60, 49], ["stool", 64, 49], ["stool", 62, 50], ["stool", 62, 47], ["bunk", 69, 53]]);
  for (let x = 78; x <= 85; x++) put("counter", x, 49, 2); for (let x = 77; x <= 86; x++) put("shopshelf", x, 46, 2); all([["shopshelf", 76, 54, 3], ["shopshelf", 87, 54, 1], ["crates", 76, 51], ["rug", 80, 52, 0, true]]);
  for (let x = 94; x <= 101; x++) put("counter", x, 49, 2); all([["hatstand", 93, 53], ["hatstand", 102, 53], ["hatstand", 93, 55], ["mirror", 102, 47, 2], ["costumes", 94, 47], ["costumes", 97, 47], ["rug", 96, 52, 0, true]]);
  for (let x = 118; x <= 124; x++) put("bankdesk", x, 47, 2); all([["hotelbed", 111, 43], ["hotelbed", 114, 43], ["hotelbed", 129, 43], ["hotelbed", 126, 43], ["sofa", 111, 52, 1], ["sofa", 132, 52, 3], ["roundtable", 113, 52], ["palm", 110, 56], ["palm", 133, 56], ["palm", 116, 47], ["palm", 126, 47], ["rug", 120, 52, 0, true], ["pillar", 116, 51], ["pillar", 127, 51], ["shelf_rec", 119, 42, 2], ["shelf_rec", 123, 42, 2]]);
  // houses nobody goes into: along the back of the street, beside the casino, and behind it all
  const far = (n, x, y, r = 0) => { const [w, d] = map.size(n, r); for (let b = y; b < y + d; b++) for (let a = x; a < x + w; a++) if (used[i(a, b)] & 1 || overlay[i(a, b)] === STREET) return; put(n, x, y, r, { loose: true }); for (let b = y; b < y + d; b++) for (let a = x; a < x + w; a++) used[i(a, b)] |= 1; };
  for (const [n, x, y] of [["far_bar", 46, 49], ["far_house", 34, 49], ["far_tower2", 41, 50], ["far_tower1", 34, 40], ["far_tower2", 42, 40], ["far_house", 48, 40], ["far_theatre", 136, 48], ["far_tower1", 146, 50], ["far_bar", 153, 50], ["far_tower2", 137, 38], ["far_tower1", 144, 40], ["far_house", 152, 40], ["far_house", 48, 80], ["far_bar", 40, 74], ["far_tower1", 48, 90], ["far_tower2", 40, 84], ["far_house", 48, 100], ["far_tower1", 40, 96], ["far_house", 48, 112], ["far_tower2", 41, 108], ["far_tower1", 48, 124], ["far_house", 40, 120], ["far_bar", 48, 136], ["far_tower2", 41, 134], ["far_theatre", 138, 74], ["far_tower1", 148, 76], ["far_house", 138, 86], ["far_tower2", 147, 88], ["far_tower1", 138, 98], ["far_bar", 146, 100], ["far_house", 138, 110], ["far_tower2", 146, 112], ["far_tower1", 138, 122], ["far_house", 146, 124], ["far_bar", 138, 134], ["far_tower1", 146, 136]]) far(n, x, y);
  for (let x = 40; x < 154; x += 9) far(["far_tower1", "far_house", "far_tower2"][(x / 9 | 0) % 3], x, 152 + (x * 7) % 3); for (let k = 0; k < 90; k++) { const x = 6 + (k * 53) % 176, y = 6 + (k * 97) % 176; if (x > 30 && x < 162 && y > 34 && y < 162) continue; far(["far_tower1", "far_tower2", "far_house", "far_theatre", "far_bar"][k % 5], x, y); }
  // the pavements: benches and hedges by the kerb, so that no part of it lies empty
  for (let x = 38; x < 156; x += 7) { group([[["hedge", "bollard", "bench", "bin"][(x / 7 | 0) % 4], x, 71]]); if (x % 2) group([["bollard", x + 2, 59]]); } for (let x = 64; x < 128; x += 5) if (Math.abs(x - 96) > 9) group([[["hedge", "bollard"][x % 2], x, 74], [["bollard", "hedge"][x % 2], x + 2, 82]]);
  furnish([110, 42, 133, 56], ["palm", "sofa", "roundtable"], 4, "ews"); furnish([92, 46, 103, 56], ["hatstand", "costumes", "mirror"], 3, "ewn"); furnish([76, 46, 87, 56], ["crates", "barrel", "shopshelf"], 3, "ewn"); furnish([56, 44, 69, 56], ["crates", "barrel", "stool"], 3, "ews");
  map.soften([RED]);
  // nobody walks behind the houses
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 34 || x > 157 || y < 42 || y > 149 || (y < 57 && !(flags[i(x, y)] & 4)) || (y > 70 && (x < 57 || x > 135) && overlay[i(x, y)] !== STREET)) flags[i(x, y)] |= 1;
  return { ...map, BASE: job ? JOB : BASE, N };
}
const town = make(false), job = make(true);
/** Every walkable tile from the gate, going through walls only where there is a door. */
function reach(map, from = [44, 64], doors = true) {
  const { i, flags, locs } = map, solid = new Set(), blocked = new Set(), side = (x, y, s) => (s === 0 ? `v${x},${y}` : s === 2 ? `v${x + 1},${y}` : s === 1 ? `h${x},${y + 1}` : `h${x},${y}`);
  for (const l of locs) { const p = PIECES[l.name]; if (l.plane || !p.clip) continue; if (p.shape === 0) { if (!(doors && l.name.startsWith("door_"))) blocked.add(side(l.x, l.y, l.rot)); } else if (!(doors && l.name === "vaultdoor")) { const [w, d] = map.size(l.name, l.rot); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) solid.add(`${l.x + a},${l.y + b}`); } }
  const ok = (x, y) => x > 0 && y > 0 && x < N && y < N && !(flags[i(x, y)] & 1) && !solid.has(`${x},${y}`), seen = new Set([String(from)]), q = [from]; while (q.length) { const [x, y] = q.pop(); for (const [dx, dy, s] of [[-1, 0, 0], [0, 1, 1], [1, 0, 2], [0, -1, 3]]) { const t = `${x + dx},${y + dy}`; if (!seen.has(t) && ok(x + dx, y + dy) && !blocked.has(side(x, y, s))) { seen.add(t); q.push([x + dx, y + dy]); } } } return seen;
}
module.exports = { ...town, job, JOB, reach, PIECES };
if (require.main === module) {
  for (const [n, m] of [["town", town], ["job", job]]) {
    console.log(n, m.locs.length, "pieces", m.problems.length ? m.problems.join("\n") : "nothing in the way"); const seen = reach(m), bad = [];
    for (const l of m.locs) { const p = PIECES[l.name]; if (l.plane || !p.actions.length || l.name.startsWith("door_")) continue; const [w, d] = m.size(l.name, l.rot); let ok = false; for (let a = -1; a <= w; a++) for (let b = -1; b <= d; b++) if ((a < 0 || a >= w) !== (b < 0 || b >= d) && seen.has(`${l.x + a},${l.y + b}`)) ok = true; if (!ok) bad.push(`${l.name} ${l.x},${l.y}`); }
    const rooms = Object.entries(ROOMS).filter(([, [x0, y0, x1, y1]]) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) if (seen.has(`${x},${y}`)) return false; return true; }).map(([k]) => k); console.log(n, "reachable", seen.size, "| cut off rooms:", rooms.join(" ") || "none", "| things out of reach:", bad.join("; ") || "none");
  }
}
