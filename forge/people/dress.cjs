"use strict";
// Dresses somebody the way the game itself does: body kits and worn items out of the cache, recoloured, with the chathead that goes
// with them. A person is plain data (people.cjs); dress() gives the models, head models and recolours of an NPC definition.
const fs = require("node:fs"), path = require("node:path");
const W = JSON.parse(fs.readFileSync(path.join(__dirname, "out/wardrobe.json"), "utf8")), KITS = new Map(W.kits.map((k) => [k.id, k])), byName = new Map();
for (const i of W.items) { const k = i.name.toLowerCase(); if (!byName.has(k)) byName.set(k, i); }
/** Worn places, as items name them; the kit part each hides. */
const PLACE = { head: 0, cape: 1, neck: 2, hand: 3, torso: 4, shield: 5, arms: 6, legs: 7, hair: 8, hands: 9, feet: 10, jaw: 11 }, PART = { hair: 0, jaw: 1, torso: 2, arms: 3, hands: 4, legs: 5, feet: 6 };
/** The five colours of the character designer: what the kits have in them. */
const DESIGN = { hair: [6798, 55232], top: [8741, 9104], legs: [25238], feet: [4626], skin: [4550] }, BODY = { m: { hair: 3, jaw: 10, torso: 18, arms: 26, hands: 33, legs: 36, feet: 42 }, f: { hair: 45, torso: 56, arms: 61, hands: 67, legs: 70, feet: 79 } };
/** Hair and cloth of every elf in the game, in three shades each: what their own definitions recolour. */
const ELF = [[16 << 10 | 5 << 7 | 37, 36 << 10 | 4 << 7 | 41, 1 << 10 | 7 << 7 | 37], [26 << 10 | 4 << 7 | 68, 9 << 10 | 7 << 7 | 39, 60 << 10 | 6 << 7 | 78]];
const hsl = (h, s, l) => (h & 63) << 10 | (s & 7) << 7 | (l & 127), parts = (c) => [c >> 10 & 63, c >> 7 & 7, c & 127], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** "Name" (the first of that name), { id } or a number. */
/** "Name", "Name@7" (the one worn in place 7, when two things share a name) or a number. */
function item(name) { const [plain, at] = String(name).split("@"), i = /^\d+$/.test(plain) ? W.items.find((q) => q.id === +plain) : at ? W.items.find((q) => q.name.toLowerCase() === plain.toLowerCase() && q.wear[0] === +at) : byName.get(plain.toLowerCase()); if (!i) throw new Error(`nothing to wear called ${name}`); return i; }
const native = (i) => new Map((i.from ?? []).map((c, k) => [c, i.to[k]]));
/** Every colour of `models` painted: `to` is one colour [h, s, l] for all of it, or { "from hue-to hue": [h, s, l], ... }; light and dark stay apart. */
function tint(models, own, to, keep = [4550]) {
  const seen = new Map(); for (const m of models) for (const [c, n] of W.colours[m] ?? []) if (!keep.includes(c)) seen.set(c, (seen.get(c) ?? 0) + n);
  const now = (c) => own.get(c) ?? c, groups = Array.isArray(to) ? [["all", to]] : Object.entries(to), out = new Map(own), WORD = { all: () => true, grey: ([, s]) => s <= 1, colour: ([, s]) => s > 1, light: ([, , l]) => l >= 60, dark: ([, , l]) => l < 60 };
  for (const [key, [h, s, l]] of groups) {
    const [a, b = a] = key.split("-").map(Number), fits = WORD[key] ?? (key.startsWith("=") ? null : ([q]) => a <= b ? q >= a && q <= b : q >= a || q <= b), mine = [...seen].filter(([c]) => fits ? fits(parts(now(c))) : key.slice(1).split(",").map(Number).includes(c)); if (!mine.length) continue; const total = mine.reduce((n, [, k]) => n + k, 0), mean = mine.reduce((n, [c, k]) => n + parts(now(c))[2] * k, 0) / total;
    for (const [c] of mine) out.set(c, hsl(h, s, clamp(Math.round(l + (parts(now(c))[2] - mean) * .8), 4, 118)));
  }
  return out;
}
/**
 * person: { sex: "m" | "f", kits: { hair, jaw, torso, arms, hands, legs, feet }, wear: [names], skin, hair, top, legs, feet: colours [h, s, l],
 *   paint: { item name: see tint }, swap: [[from, to]] for single colours, extra: [custom model numbers], heads: [custom head models] }
 */
/** Garments that need a model of their own, as their colours are somebody else's too: "model|from>to,..." -> number. Numbers stay as they were given (bakes.json). */
const BAKES = path.join(__dirname, "bakes.json"), bakes = fs.existsSync(BAKES) ? JSON.parse(fs.readFileSync(BAKES, "utf8")) : [], BAKED = 1011000;
function bake(model, map) { const key = `${model}|${[...map].filter(([a, b]) => a !== b).sort((x, y) => x[0] - y[0]).map((q) => q.join(">")).join()}`; if (key.endsWith("|")) return model; let k = bakes.indexOf(key); if (k < 0) k = bakes.push(key) - 1; return BAKED + k; }
const coloursOf = (models) => new Set(models.flatMap((m) => (W.colours[m] ?? []).map(([c]) => c)));
function dress(p) {
  const base = p.like ? W.npcs.find((n) => n.id === p.like) : null; if (p.like && !base) throw new Error(`no NPC ${p.like}`);
  const kits = base ? {} : { ...BODY[p.sex], ...p.kits }, worn = (p.wear ?? []).filter(Boolean).map((n) => ({ n, i: item(n) })), hidden = new Set(), models = [], heads = [], colour = new Map(), raw = new Set(), own = [];
  const use = (ms, hs, map) => { models.push(...ms); heads.push(...hs); for (const c of coloursOf([...ms, ...hs])) raw.add(c); for (const [a, b] of map) if (!colour.has(a)) colour.set(a, b); };
  const design = new Map(); for (const [key, value] of [["hair", p.hair], ["top", p.top], ["legs", p.legs], ["feet", p.feet], ["skin", p.skin]]) if (value) for (const c of DESIGN[key]) design.set(c, hsl(value[0], value[1], clamp(Math.round(value[2] + (c === DESIGN[key][0] ? 0 : -8)), 2, 120)));
  for (const { i } of worn) for (const w of i.wear) if (w >= 0) hidden.add(w);
  // Dressed like one of the game's own NPCs: its models and colours, less what is taken off, with new cloth.
  if (base) {
    const ms = [...base.models.filter((v) => !(p.without ?? []).includes(v)), ...(p.also ?? [])], hs = p.head ?? base.heads ?? []; let map = new Map((base.from ?? []).map((c, k) => [c, base.to[k]]));
    if (p.cloth) ELF.forEach((set, k) => p.cloth[k] && set.forEach((c, n) => map.set(c, hsl(p.cloth[k][0], p.cloth[k][1], clamp(p.cloth[k][2] - n * 4, 4, 118))))); if (p.tone) map = tint([...ms, ...hs], map, p.tone, p.bare ?? [4550]); use(ms, hs, map);
  }
  for (const [part, id] of Object.entries(kits)) { if (id === null || id === undefined || hidden.has(PLACE[part])) continue; const k = KITS.get(id); use(k.models, k.heads, new Map([...(k.from ?? []).map((c, n) => [c, k.to[n]]), ...design])); }
  if (p.skin && !colour.has(4550)) colour.set(4550, design.get(4550));
  for (const { n, i } of worn) {
    const ms = p.sex === "f" ? i.f : i.m, hs = p.sex === "f" ? i.fh : i.mh, wear = ms.length ? ms : i.m; if (!wear.length) throw new Error(`${n} has nothing to show`);
    const map = p.paint?.[n] ? tint([...wear, ...hs], native(i), p.paint[n], p.bare ?? [4550]) : native(i), all = coloursOf([...wear, ...hs]); map.delete(4550);
    // Somebody's colour already means something else: this garment gets a model of its own, painted for good.
    if ([...all].some((c) => c !== 4550 && ((colour.has(c) || raw.has(c)) && (colour.get(c) ?? c) !== (map.get(c) ?? c)))) own.push({ n, ms: wear, hs, map }); else use(wear, hs, map);
  }
  for (const [a, b] of p.swap ?? []) colour.set(a, Array.isArray(b) ? hsl(...b) : b);
  // A wash over the whole of somebody: frost, death, marble, old age.
  const w = p.wash, washed = (c, to) => { if (!w || (w.keep ?? []).includes(c)) return to; if (c === 4550 && w.skin) return hsl(...w.skin); const [h, s, l] = parts(to); return l < 4 && !w.black ? to : hsl(w.hue ?? h, clamp((w.tone ?? s) + (w.sat ?? 0), 0, 7), clamp(Math.round(l * (w.dim ?? 1) + (w.lift ?? 0)), 3, 122)); };
  if (w) for (const c of raw) colour.set(c, washed(c, colour.get(c) ?? c)); if (w?.skin) colour.set(4550, hsl(...w.skin));
  // The client goes through the pairs one after another: what has been painted must not be taken for something still to be painted.
  const from = [], to = [], sources = new Set(colour.keys()), clear = (v, c) => { let t = v; for (let k = 1; sources.has(t) && t !== c && k < 8; k++) t = v + (k % 2 ? 1 : -1) * Math.ceil(k / 2); return t; };
  for (const [c, t] of colour) { if (t === c) continue; from.push(c); to.push(clear(t, c)); }
  // Bare arms in such a garment are painted along with the rest of the body.
  for (const { ms, hs, map } of own) { const m = new Map(); for (const c of coloursOf([...ms, ...hs])) { if (c === 4550) continue; const t = washed(c, map.get(c) ?? c); m.set(c, clear(t, -1)); } models.push(...ms.map((q) => bake(q, new Map([...m].filter(([c]) => coloursOf([q]).has(c)))))); heads.push(...hs.map((q) => bake(q, new Map([...m].filter(([c]) => coloursOf([q]).has(c)))))); }
  return { models: [...models, ...(p.extra ?? [])], heads: [...heads, ...(p.heads ?? [])], from, to, own: own.map((o) => o.n) };
}
module.exports = { W, KITS, PLACE, PART, DESIGN, BODY, hsl, parts, item, dress, tint, bakes, BAKED, saveBakes: () => fs.writeFileSync(BAKES, `${JSON.stringify(bakes, null, 1)}\n`) };
