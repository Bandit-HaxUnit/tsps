"use strict";
// What a map is made of: heights, ground, walls and standing things on a square grid, and its bytes for the game.
// layout.cjs uses it twice, for the town and for what is under it. 16 height units are one tile.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * clamp(t), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
function random(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const dot = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, size, s = 1) { const a = x / size, b = y / size, i = Math.floor(a), j = Math.floor(b), u = ease(a - i), v = ease(b - j); return mix(mix(dot(i, j, s), dot(i + 1, j, s), u), mix(dot(i, j + 1, s), dot(i + 1, j + 1, s), u), v) * 2 - 1; }
/** How far x, y is outside a box; 0 inside it. */
const outside = (x, y, x0, y0, x1, y1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));

/** N tiles a side at BASE. land(x, y) is the height of a corner. PIECES: out/pieces.json by name. KITS: which walls a kind of house has. */
function createMap({ N, BASE, PIECES, KITS = {}, seed = 77, land, floors = false }) {
  const height = new Float32Array((N + 1) * (N + 1)), at = (x, y) => y * (N + 1) + x, i = (x, y) => y * N + x, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const overlay = new Uint16Array(N * N), shape = new Uint8Array(N * N), under = new Uint8Array(N * N), flags = new Uint8Array(N * N), over1 = new Uint16Array(N * N), flags1 = new Uint8Array(N * N), floor1 = new Uint8Array(N * N), used = new Uint8Array(N * N);
  const problems = [], walls = new Set(), locs = [], top = new Map(), rng = random(seed);                    // used: 1 something stands there, 2 kept clear of planting
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) height[at(x, y)] = land(x, y);
  const eachCorner = (test) => { for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) test(x, y, at(x, y)); };
  /** Makes a box flat at height h, easing out over `soft` tiles. */
  const level = (x0, y0, w, d, h, soft = 3) => eachCorner((x, y, k) => { const e = outside(x, y, x0, y0, x0 + w, y0 + d); if (e < soft || e === 0) height[k] = mix(h, height[k], soft ? ease(e / soft) : 0); });
  /** A straight slope inside a box, from h0 at its low side to h1 at its high side. along: "x" or "y". */
  const ramp = (x0, y0, w, d, along, h0, h1) => eachCorner((x, y, k) => { if (outside(x, y, x0, y0, x0 + w, y0 + d) === 0) height[k] = mix(h0, h1, along === "x" ? (x - x0) / w : (y - y0) / d); });
  const paint = (x0, y0, x1, y1, id, keep = 2) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) { overlay[i(x, y)] = id; used[i(x, y)] |= keep; } };
  function road(points, wide, id, over = () => true) {
    for (let k = 0; k + 1 < points.length; k++) { const [ax, ay] = points[k], [bx, by] = points[k + 1], l = Math.hypot(bx - ax, by - ay); for (let t = 0; t <= l; t += .25) { const px = mix(ax, bx, t / l) + .5 * noise(t, k, 5, 20), py = mix(ay, by, t / l) + .5 * noise(t, k, 5, 21), r = wide / 2 + .25 * noise(px, py, 2, 22); for (let y = Math.floor(py - r); y <= py + r; y++) for (let x = Math.floor(px - r); x <= px + r; x++) if (inside(x, y) && Math.hypot(x + .5 - px, y + .5 - py) < r && !(flags[i(x, y)] & 1) && over(x, y)) { overlay[i(x, y)] = id; used[i(x, y)] |= 2; } } }
  }
  const size = (name, rot) => { const [a, b] = PIECES[name].size; return rot & 1 ? [b, a] : [a, b]; };
  const free = (x, y, w = 1, d = 1, roads = false) => { for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) if (!inside(a, b) || used[i(a, b)] & (roads ? 1 : 3)) return false; return true; };
  /** Stands a piece with its south-west corner on x, y. loose: it may share its tiles. */
  function put(name, x, y, rot = 0, { plane = PIECES[name]?.plane ?? 0, loose = PIECES[name]?.floats ?? false } = {}) {
    if (!PIECES[name]) throw new Error(`no piece ${name}`); const [w, d] = size(name, rot);
    if (plane === 0 && !loose && PIECES[name].shape === 10) { if (!free(x, y, w, d, true)) problems.push(`${name} at ${x},${y} stands on something`); for (let a = x; a < x + w; a++) for (let b = y; b < y + d; b++) used[i(a, b)] |= 1; }
    locs.push({ name, x, y, rot, plane }); return [x, y];
  }
  const wall = (name, x, y, rot) => { const key = `${x},${y}`; if (!PIECES[name]) throw new Error(`no wall ${name}`); if (walls.has(key)) { problems.push(`two walls at ${key} (${name})`); return; } walls.add(key); locs.push({ name, x, y, rot, plane: 0 }); if (!name.endsWith("_door")) used[i(x, y)] |= 2; };
  const maybe = (name, x, y, rot = 0, roads = false) => { const [w, d] = size(name, rot); if (x < 1 || y < 1 || x + w > N - 1 || y + d > N - 1 || !free(x, y, w, d, roads)) return false; put(name, x, y, rot); return true; };
  /** Four walls, a floor and a roof (null for a ruin). doors: "s4" is the fifth tile of the south side. gaps: wall tiles that fell down. */
  function house(kit, x0, y0, w, d, doors, roof, floor, { pad = 3, gaps = [], h = Math.round(height[at(x0 + (w >> 1), y0 + (d >> 1))]) } = {}) {
    const k = KITS[kit]; level(x0, y0 - 1, w + 1, d + 2, h, pad);
    for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) { if (used[i(x, y)] & 1) problems.push(`the house at ${x0},${y0} stands on something at ${x},${y}`); overlay[i(x, y)] = floor; if (roof) flags[i(x, y)] |= 4; used[i(x, y)] |= 2; }
    const side = (s, n, tile, rot) => { for (let j = 0; j < n; j++) { const key = `${s}${j}`; if (gaps.includes(key)) continue; const edge = j === 0 || j === n - 1, open = !edge && j % 2 === (n > 7 ? 0 : 1) && !doors.includes(`${s}${j - 1}`) && !doors.includes(`${s}${j + 1}`); wall(doors.includes(key) ? k.door : open ? k.window[(j >> 1) % k.window.length] : k.plain[(j + x0) % k.plain.length], ...tile(j), rot); } };
    side("w", d, (j) => [x0, y0 + j], 0); side("e", d, (j) => [x0 + w - 1, y0 + j], 2); side("s", w, (j) => [x0 + j, y0 - 1], 1); side("n", w, (j) => [x0 + j, y0 + d], 3);
    for (let j = -1; j <= w; j++) for (const y of [y0 - 1, y0 + d]) used[i(x0 + j, y)] |= 2; for (let j = 0; j < d; j++) for (const x of [x0 - 1, x0 + w]) used[i(x, y0 + j)] |= 2;
    if (roof) put(roof, x0, y0, 0, { plane: 1 }); return h;
  }
  function fence(kind, x0, y0, x1, y1, gaps = []) {
    const w = x1 - x0 + 1, d = y1 - y0 + 1, add = (key, x, y, rot) => { if (gaps.includes(key) || walls.has(`${x},${y}`) || flags[i(x, y)] & 1) return; wall(kind, x, y, rot); };
    for (let j = 0; j < d; j++) { add(`w${j}`, x0, y0 + j, 0); add(`e${j}`, x1, y0 + j, 2); } for (let j = 0; j < w; j++) { add(`s${j}`, x0 + j, y0 - 1, 1); add(`n${j}`, x0 + j, y1 + 1, 3); }
  }
  /** Something to walk on over water: tiles x0..x1, y0..y1 at height(x, y), drawn by a piece of its own. */
  function deck(x0, y0, x1, y1, h, id = 58) {
    for (let x = x0; x <= x1 + 1; x++) for (let y = y0; y <= y1 + 1; y++) top.set(`${x},${y}`, h(x, y));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { flags1[i(x, y)] |= 2; over1[i(x, y)] = id; used[i(x, y)] |= 1; }
  }
  /** One tile of a real second floor (needs `floors`): walked on at plane 1, with the ground under it still walked on too. h(x, y) is the height of a corner. */
  function floorTile(x, y, h, id = 58) { for (const [a, b] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) top.set(`${a},${b}`, h(a, b)); floor1[i(x, y)] = 1; over1[i(x, y)] = id; }
  const scatter = (tries, [x0, y0, x1, y1], names, gap, test = () => true) => { for (let k = 0; k < tries; k++) { const x = Math.floor(x0 + rng() * (x1 - x0)), y = Math.floor(y0 + rng() * (y1 - y0)), name = names[Math.floor(rng() * names.length)], [w, d] = size(name, 0); if (test(x, y) && free(x - gap, y - gap, w + gap * 2, d + gap * 2)) maybe(name, x, y, k & 3); } };
  /** Cuts the corners of the grounds named, so that roads do not run in steps. */
  function soften(ids) {
    const orig = overlay.slice(), spin = [[0, -1, -1, 0], [0, 1, -1, 0], [0, 1, 1, 0], [0, -1, 1, 0]];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (orig[i(x, y)] === 0 && !(flags[i(x, y)] & 4)) spin.forEach(([ax, ay, bx, by], r) => { const p = orig[i(x + ax, y + ay)], q = orig[i(x + bx, y + by)]; if (p && p === q && ids.includes(p) && orig[i(x - ax, y - ay)] !== p && orig[i(x - bx, y - by)] !== p) { overlay[i(x, y)] = p; shape[i(x, y)] = 4 + r; } });
  }
  function terrain(rx, ry) {
    const out = [], u16 = (v) => out.push((v >> 8) & 255, v & 255), low = (x, y) => clamp(Math.round(height[at(x, y)]), 2, 255);
    for (let z = 0; z < 4; z++) for (let lx = 0; lx < 64; lx++) for (let ly = 0; ly < 64; ly++) {
      const x = rx * 64 + lx, y = ry * 64 + ly, k = i(x, y), key = `${x},${y}`;
      if (z === 0) { if (overlay[k]) { u16(2 + shape[k]); u16(overlay[k] + 1); } if (flags[k]) u16(49 + flags[k]); if (under[k]) u16(81 + under[k] + 1); u16(1); out.push(low(x, y)); }
      else if (z === 1 && floors) {                           // everywhere there is no floor is closed, so nobody can walk off one
        const closed = flags1[k] | (floor1[k] ? 0 : 1); if (over1[k]) { u16(2); u16(over1[k] + 1); } if (closed) u16(49 + closed);
        if (top.has(key)) { u16(1); out.push(clamp(Math.round(top.get(key)) - low(x, y), 2, 255)); } else u16(0);
      }
      else if (z === 1 && top.has(key)) { if (flags1[k]) { u16(2); u16(over1[k] + 1); u16(49 + flags1[k]); } u16(1); out.push(clamp(Math.round(top.get(key)) - low(x, y), 2, 255)); }
      else u16(0);
    }
    return Buffer.from(out);
  }
  return { N, BASE, PIECES, locs, overlay, shape, under, flags, flags1, floor1, floorTile, used, walls, top, problems, rng, i, inside, height: (x, y) => height[at(x, y)], raise: (x, y, h) => { height[at(x, y)] = h; }, level, ramp, paint, road, size, free, put, wall, maybe, house, fence, deck, scatter, soften, terrain };
}
module.exports = { createMap, clamp, mix, ease, random, dot, noise, outside };
