"use strict";
// Installs Saltmourn into this worktree's server: its scenery and its sea as cache-editor assets and rows, its map squares,
// and what its plugin needs to know (ids.json and tide.json in server/plugins/areas/saltmourn). Re-running replaces the last one.
//   forge/saltmourn/build.sh && node forge/saltmourn/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out"), store = path.join(root, "data/assets");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js")), town = require("./layout.cjs");
const START = { model: 1003000, tide: 1003800, effect: 1003900, animation: 53000, graphic: 53000, loc: 65250 }, ROOM = 285, NONE = [null, null, null, null, null], digest = (h) => h.digest("hex").slice(0, 32);
const document = Document.read(root), mine = document.assets.filter((a) => /^saltmourn[_/]/.test(a.name)), assets = document.assets.filter((a) => !mine.includes(a)), rows = document.rows.filter((r) => !(r.kind === "loc" && r.id >= START.loc && r.id < START.loc + ROOM));
const write = (file, bytes) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }, anims = {}, locs = {}; let next = START.loc;
const list = (name) => { const file = path.join(out, name); return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []; };
function model(id, name, file) { const bytes = fs.readFileSync(file), hash = digest(createHash("sha256").update(bytes)); write(path.join(store, "model", `${hash}.dat`), bytes); assets.push({ kind: "model", id, name, file: `model/${hash}.dat`, hash, size: bytes.length }); return id; }
fs.readdirSync(path.join(out, "anim")).filter((n) => n.startsWith("saltmourn_")).sort().forEach((name, k) => {
  const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = createHash("sha256"); for (const f of [...files.keys()].sort()) hash.update(`${f}\0${files.get(f).length}\0`).update(files.get(f));
  const id = digest(hash); for (const [f, bytes] of files) write(path.join(store, "animation", id, f), bytes); anims[name] = START.animation + k; assets.push({ kind: "animation", id: anims[name], name, file: `animation/${id}`, hash: id, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
});
const row = (name, fields) => { locs[name] = next; rows.push({ kind: "loc", id: next++, baseId: null, fields }); };
/** Whatever rides on the water is three locs: it goes up with the tide, stays there, and comes down. */
const tidal = (name, fields) => { for (const move of ["rise", "high", "fall"]) row(`${name}_${move}`, { ...fields, clipType: 0, blocksProjectile: false, seqId: anims[`saltmourn_tide_${move}`], seqRandomStart: false }); };
Object.values(town.PIECES).forEach((p, k) => {
  model(START.model + k, `saltmourn/${p.name}`, path.join(out, "model", `${p.name}.bin`));
  const fields = { name: p.label ?? "null", ...(p.examine ? { desc: p.examine } : {}), models: [[START.model + k]], types: [p.shape], sizeX: p.size[0], sizeY: p.size[1], ambient: p.light[0], contrast: p.light[1], clipType: p.clip ? 2 : 0, blocksProjectile: p.clip === 2, isInteractive: p.actions.length || p.label ? 1 : 0, actions: [...p.actions, ...NONE].slice(0, 5) };
  row(p.name, { ...fields, ...(p.anim ? { seqId: anims[p.anim] } : {}) }); if (p.floats) tidal(p.name, fields);
});
town.tide.squares.forEach((s, k) => { const id = model(START.tide + k, `saltmourn/${s.name}`, path.join(out, "tide", `${s.name}.bin`)); tidal(s.name, { name: "null", models: [[id]], types: [10], sizeX: 1, sizeY: 1, ambient: 20, contrast: 0, isInteractive: 0, actions: NONE }); });
{ const s = town.tide.church, id = model(START.tide + 50, `saltmourn/${s.name}`, path.join(out, "tide", `${s.name}.bin`)); for (const move of ["rise", "high", "fall"]) row(`${s.name}_${move}`, { name: "null", models: [[id]], types: [10], sizeX: 1, sizeY: 1, ambient: 20, contrast: 0, clipType: 0, blocksProjectile: false, isInteractive: 0, actions: NONE, seqId: anims[`saltmourn_flood_${move}`], seqRandomStart: false }); }
list("effects.json").forEach((e, k) => {
  model(START.effect + k, `saltmourn/fx_${e.name}`, path.join(out, "effect", `${e.name}.bin`)); const shown = Buffer.from([7, e.ambient, 8, 20, 0]), id = digest(createHash("sha256").update(shown).update(e.name));
  write(path.join(store, "graphic", id, "spotanim.dat"), shown); assets.push({ kind: "graphic", id: START.graphic + k, name: `saltmourn_${e.name}`, file: `graphic/${id}`, hash: id, size: shown.length, model: START.effect + k, animation: anims[`saltmourn_${e.anim}`] });
});
if (next > START.loc + ROOM) throw new Error(`${next - START.loc} loc rows, room for ${ROOM}`);
rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id); Document.write(root, { ...document, rows, assets });
const used = new Set(assets.map((a) => a.file)); for (const a of mine) if (!used.has(a.file)) fs.rmSync(path.join(store, a.file), { recursive: true, force: true });
const zlib = require("node:zlib"), sizes = [];
function squares(map, wide) {
  for (let rx = 0; rx < wide; rx++) for (let ry = 0; ry < wide; ry++) {
    const region = (((map.BASE.x >> 6) + rx) << 8) | ((map.BASE.y >> 6) + ry), placed = map.locs.filter((l) => l.x >> 6 === rx && l.y >> 6 === ry).map((l) => [locs[l.name], (l.plane << 12) | ((l.x & 63) << 6) | (l.y & 63), (map.PIECES[l.name].shape << 2) | l.rot]);
    const objects = Buffer.from(encodeLocs(null, placed)), terrain = map.terrain(rx, ry), pack = Buffer.alloc(28 + objects.length + terrain.length); [1, -1, -1, region >> 8, region & 255, objects.length].forEach((v, k) => pack.writeInt32BE(v, k * 4));
    objects.copy(pack, 24); pack.writeInt32BE(terrain.length, 24 + objects.length); terrain.copy(pack, 28 + objects.length); write(path.join(root, `data/regions/${region}.pack`), pack); sizes.push(`${region}:${Math.round(zlib.gzipSync(pack).length / 1024)}K`);
  }
}
squares(town, 3); if (town.below) squares(town.below, 1);
// People and creatures come from the creature library, which keeps their numbers.
const npcs = {}; for (const c of require("../library/install.cjs").library()) { npcs[c.key] = c.npc; if (c.twin) npcs[`${c.key}_twin`] = c.npc + 200; }
const plugin = path.join(root, "plugins/areas/saltmourn"), { sea, low, moves } = town.tide;
write(path.join(plugin, "ids.json"), `${JSON.stringify({ base: town.BASE, below: town.below?.BASE ?? null, npcs, locs }, null, 2)}\n`);
write(path.join(plugin, "tide.json"), `${JSON.stringify({ sea, low, moves, sheets: town.tide.squares.map(({ name, x, y }) => [name, x, y]), floats: town.locs.filter((l) => town.PIECES[l.name].floats).map((l) => [l.name, l.x, l.y, l.rot]), size: town.N, flood: town.flood.toString("base64") })}\n`);
console.log(`${Object.keys(locs).length} rows, ${town.locs.length} placed, squares ${sizes.join(" ")}`);

// Osric's things: rows of custom-items.json. Their models are written by saltitems.py into data/models/saltmourn.
const itemFile = path.join(root, "data/definitions/custom-items.json"), kept = JSON.parse(fs.readFileSync(itemFile, "utf8")).filter((r) => r.id < 50700 || r.id > 50709), noted = { note: -1, noteTemplate: -1, unnotedId: -1, notedId: -1, placeholder: -1, placeholderTemplate: -1, isTradable: false, recolorFrom: [], recolorTo: [], retextureFrom: [], retextureTo: [], offsetX2d: 0, offsetY2d: 0, zan2d: 0 };
const worn = (id) => ({ maleModel: id, femaleModel: id, maleModel1: -1, maleModel2: -1, femaleModel1: -1, femaleModel2: -1, maleOffset: 0, femaleOffset: 0 });
kept.push(
  { id: 50700, baseItemId: 4153, objType: { ...noted, name: "Osric's bell-hammer", examine: "Half a church bell on a roof beam. It hums when the tide turns.", model: 1003960, ...worn(1003961), zoom2d: 1700, xan2d: 380, yan2d: 300, offsetY2d: -14, inventoryActions: ["Wield", null, null, null, "Drop"] }, itemDef: { tradeable: false, bonuses: [0, 0, 92, 0, 0, 0, 0, 0, 0, 0, 98, 0, 0, 4], value: 200000 }, models: { 1003960: "saltmourn/hammer_drop.dat", 1003961: "saltmourn/hammer_worn.dat" } },
  { id: 50701, baseItemId: 3842, objType: { ...noted, name: "Drowned lantern", examine: "It burned all the way down, and it is burning still.", model: 1003962, ...worn(1003963), zoom2d: 780, xan2d: 90, yan2d: 160, offsetY2d: 0, inventoryActions: ["Wield", null, null, null, "Drop"] }, itemDef: { tradeable: false, bonuses: [4, 4, 4, 10, 4, 10, 10, 10, 14, 10, 2, 0, 1, 6], value: 150000 }, models: { 1003962: "saltmourn/lantern_drop.dat", 1003963: "saltmourn/lantern_worn.dat" } },
  { id: 50702, baseItemId: 11995, objType: { ...noted, name: "Osric's handbell", examine: "Something white comes when you ring it.", model: 1003964, zoom2d: 900, xan2d: 90, yan2d: 100, offsetY2d: 0, inventoryActions: [null, null, null, null, "Drop"] }, itemDef: { tradeable: false }, models: { 1003964: "saltmourn/handbell.dat" } },
);
fs.writeFileSync(itemFile, `${JSON.stringify(kept, null, 2)}\n`);
