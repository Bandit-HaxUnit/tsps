"use strict";
// Installs Yulemourne into this worktree's server: scenery as cache-editor assets and rows, its map squares, and what its plugin
// needs to know (ids.json and place.json in server/plugins/areas/yulemourne). Re-running replaces the last one.
//   forge/yulemourne/build.sh && node forge/yulemourne/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out"), store = path.join(root, "data/assets");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js")), town = require("./layout.cjs");
const START = { model: 1004000, effect: 1004900, animation: 54000, graphic: 54000, loc: 64974 }, ROOM = 276, NONE = [null, null, null, null, null], digest = (h) => h.digest("hex").slice(0, 32);
const document = Document.read(root), mine = document.assets.filter((a) => /^yulemourne[_/]/.test(a.name)), assets = document.assets.filter((a) => !mine.includes(a)), rows = document.rows.filter((r) => !(r.kind === "loc" && r.id >= START.loc && r.id < START.loc + ROOM));
const write = (file, bytes) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }, anims = {}, locs = {}; let next = START.loc;
const list = (name) => { const file = path.join(out, name); return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []; };
function model(id, name, file) { const bytes = fs.readFileSync(file), hash = digest(createHash("sha256").update(bytes)); write(path.join(store, "model", `${hash}.dat`), bytes); assets.push({ kind: "model", id, name, file: `model/${hash}.dat`, hash, size: bytes.length }); return id; }
(fs.existsSync(path.join(out, "anim")) ? fs.readdirSync(path.join(out, "anim")) : []).filter((n) => n.startsWith("yulemourne_")).sort().forEach((name, k) => {
  const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = createHash("sha256"); for (const f of [...files.keys()].sort()) hash.update(`${f}\0${files.get(f).length}\0`).update(files.get(f));
  const id = digest(hash); for (const [f, bytes] of files) write(path.join(store, "animation", id, f), bytes); anims[name] = START.animation + k; assets.push({ kind: "animation", id: anims[name], name, file: `animation/${id}`, hash: id, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
});
const row = (name, fields) => { locs[name] = next; rows.push({ kind: "loc", id: next++, baseId: null, fields }); };
Object.values(town.PIECES).forEach((p, k) => {
  model(START.model + k, `yulemourne/${p.name}`, path.join(out, "model", `${p.name}.bin`));
  const fields = { name: p.label ?? "null", ...(p.examine ? { desc: p.examine } : {}), models: [[START.model + k]], types: [p.shape], sizeX: p.size[0], sizeY: p.size[1], ambient: p.light[0], contrast: p.light[1], clipType: p.clip ? 2 : 0, blocksProjectile: p.clip === 2, isInteractive: p.actions.length || p.label ? 1 : 0, actions: [...p.actions, ...NONE].slice(0, 5) };
  row(p.name, { ...fields, ...(p.anim ? { seqId: anims[p.anim], seqRandomStart: false } : {}) });
});
list("effects.json").forEach((e, k) => {
  model(START.effect + k, `yulemourne/fx_${e.name}`, path.join(out, "effect", `${e.name}.bin`)); const shown = Buffer.from([7, e.ambient, 8, 20, 0]), id = digest(createHash("sha256").update(shown).update(e.name));
  write(path.join(store, "graphic", id, "spotanim.dat"), shown); assets.push({ kind: "graphic", id: START.graphic + k, name: `yulemourne_${e.name}`, file: `graphic/${id}`, hash: id, size: shown.length, model: START.effect + k, animation: anims[`yulemourne_${e.anim}`] });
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
const plugin = path.join(root, "plugins/areas/yulemourne"), twins = town.locs.filter((l) => town.PIECES[l.name].twin).map((l) => [l.name, l.x, l.y, l.plane, town.PIECES[l.name].shape, l.rot]);
const kinds = Buffer.alloc(town.N * town.N); for (let y = 0; y < town.N; y++) for (let x = 0; x < town.N; x++) kinds[y * town.N + x] = town.onIce(x, y) ? 1 : town.mountain(x, y) ? 2 : 0;
write(path.join(plugin, "ids.json"), `${JSON.stringify({ base: town.BASE, below: town.below?.BASE ?? null, npcs, locs }, null, 2)}\n`);
write(path.join(plugin, "place.json"), `${JSON.stringify({ size: town.N, twins, beacons: town.BEACONS, hearths: town.below.HEARTHS, ground: zlib.deflateSync(kinds).toString("base64") })}\n`);
console.log(`${Object.keys(locs).length} rows, ${town.locs.length} placed, ${twins.length} change at midnight, squares ${sizes.join(" ")}`);
// Yule's things: rows of custom-items.json. Their models are written by yuleitems.py into data/models/yulemourne.
const itemFile = path.join(root, "data/definitions/custom-items.json"), kept = JSON.parse(fs.readFileSync(itemFile, "utf8")).filter((r) => r.id < 50710 || r.id > 50719), noted = { note: -1, noteTemplate: -1, unnotedId: -1, notedId: -1, placeholder: -1, placeholderTemplate: -1, isTradable: false, recolorFrom: [], recolorTo: [], retextureFrom: [], retextureTo: [], offsetX2d: 0, offsetY2d: 0, zan2d: 0 };
const worn = (id) => ({ maleModel: id, femaleModel: id, maleModel1: -1, maleModel2: -1, femaleModel1: -1, femaleModel2: -1, maleOffset: 0, femaleOffset: 0 });
kept.push(
  { id: 50710, baseItemId: 10828, objType: { ...noted, name: "Yule's antlered hood", examine: "The antlers are not part of the hood. They grow through it.", model: 1004960, ...worn(1004961), zoom2d: 1500, xan2d: 90, yan2d: 170, offsetY2d: 6, inventoryActions: ["Wear", null, null, null, "Drop"] }, itemDef: { tradeable: false, bonuses: [6, 6, 6, 6, 6, 34, 32, 36, 12, 34, 5, 2, 2, 4], value: 250000 }, models: { 1004960: "yulemourne/hood_drop.dat", 1004961: "yulemourne/hood_worn.dat" } },
  { id: 50711, baseItemId: 3842, objType: { ...noted, name: "Everburning lantern", examine: "It has not gone out in forty years. It would very much like to.", model: 1004962, ...worn(1004963), zoom2d: 780, xan2d: 90, yan2d: 160, offsetY2d: 0, inventoryActions: ["Wield", null, null, null, "Drop"] }, itemDef: { tradeable: false, bonuses: [6, 6, 6, 14, 6, 14, 14, 14, 20, 14, 3, 2, 2, 8], value: 200000 }, models: { 1004962: "yulemourne/lantern_drop.dat", 1004963: "yulemourne/lantern_worn.dat" } },
  { id: 50712, baseItemId: 1767, objType: { ...noted, name: "Tatters", examine: "A sewn bear. It is warm, and it is holding on to your thumb.", model: 1004964, maleModel: -1, femaleModel: -1, zoom2d: 1100, xan2d: 90, yan2d: 1900, offsetY2d: 0, inventoryActions: [null, null, null, null, "Drop"] }, itemDef: { tradeable: false, value: 1 }, models: { 1004964: "yulemourne/toy.dat" } },
);
fs.writeFileSync(itemFile, `${JSON.stringify(kept.sort((a, b) => a.id - b.id), null, 2)}\n`);
