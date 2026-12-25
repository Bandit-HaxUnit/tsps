"use strict";
// Installs Sanctevere into this worktree's server: scenery as cache-editor assets and rows, its map squares, and what its plugin
// needs to know (ids.json and place.json in server/plugins/areas/sanctevere). Re-running replaces the last one.
//   forge/sanctevere/build.sh && node forge/sanctevere/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out"), store = path.join(root, "data/assets");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js")), town = require("./layout.cjs");
const START = { model: 1007000, effect: 1007900, animation: 57000, graphic: 57000, loc: 64400 }, ROOM = 280, NONE = [null, null, null, null, null], digest = (h) => h.digest("hex").slice(0, 32);
const document = Document.read(root), mine = document.assets.filter((a) => /^sanctevere[_/]/.test(a.name)), assets = document.assets.filter((a) => !mine.includes(a)), rows = document.rows.filter((r) => !(r.kind === "loc" && r.id >= START.loc && r.id < START.loc + ROOM));
const write = (file, bytes) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }, anims = {}, locs = {}; let next = START.loc;
const list = (name) => { const file = path.join(out, name); return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []; };
function model(id, name, file) { const bytes = fs.readFileSync(file), hash = digest(createHash("sha256").update(bytes)); write(path.join(store, "model", `${hash}.dat`), bytes); assets.push({ kind: "model", id, name, file: `model/${hash}.dat`, hash, size: bytes.length }); return id; }
(fs.existsSync(path.join(out, "anim")) ? fs.readdirSync(path.join(out, "anim")) : []).filter((n) => n.startsWith("sanctevere_")).sort().forEach((name, k) => {
  const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = createHash("sha256"); for (const f of [...files.keys()].sort()) hash.update(`${f}\0${files.get(f).length}\0`).update(files.get(f));
  const id = digest(hash); for (const [f, bytes] of files) write(path.join(store, "animation", id, f), bytes); anims[name] = START.animation + k; assets.push({ kind: "animation", id: anims[name], name, file: `animation/${id}`, hash: id, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
});
const row = (name, fields) => { locs[name] = next; rows.push({ kind: "loc", id: next++, baseId: null, fields }); };
Object.values(town.PIECES).forEach((p, k) => {
  model(START.model + k, `sanctevere/${p.name}`, path.join(out, "model", `${p.name}.bin`));
  const fields = { name: p.label ?? "null", ...(p.examine ? { desc: p.examine } : {}), models: [[START.model + k]], types: [p.shape], sizeX: p.size[0], sizeY: p.size[1], ambient: p.light[0], contrast: p.light[1], clipType: p.clip ? 2 : 0, blocksProjectile: p.clip === 2, isInteractive: p.actions.length || p.label ? 1 : 0, actions: [...p.actions, ...NONE].slice(0, 5) };
  row(p.name, { ...fields, ...(p.anim ? { seqId: anims[p.anim], seqRandomStart: false } : {}) });
});
list("effects.json").forEach((e, k) => {
  model(START.effect + k, `sanctevere/fx_${e.name}`, path.join(out, "effect", `${e.name}.bin`)); const shown = Buffer.from([7, e.ambient, 8, 20, 0]), id = digest(createHash("sha256").update(shown).update(e.name));
  write(path.join(store, "graphic", id, "spotanim.dat"), shown); assets.push({ kind: "graphic", id: START.graphic + k, name: `sanctevere_${e.name}`, file: `graphic/${id}`, hash: id, size: shown.length, model: START.effect + k, animation: anims[`sanctevere_${e.anim}`] });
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
squares(town, 3); for (const room of town.below?.maps ?? []) squares(room, 1);
// People and creatures come from the creature library, which keeps their numbers.
const npcs = {}; for (const c of require("../library/install.cjs").library()) { npcs[c.key] = c.npc; if (c.twin) npcs[`${c.key}_twin`] = c.npc + 200; }
// What it leaves behind: rows of custom-items.json. Their models are written by sitems.py into data/models/sanctevere.
const itemFile = path.join(root, "data/definitions/custom-items.json"), kept = JSON.parse(fs.readFileSync(itemFile, "utf8")).filter((r) => r.id < 50740 || r.id > 50749), plain = { note: -1, noteTemplate: -1, unnotedId: -1, notedId: -1, placeholder: -1, placeholderTemplate: -1, isTradable: false, recolorFrom: [], recolorTo: [], retextureFrom: [], retextureTo: [], offsetX2d: 0, offsetY2d: 0, zan2d: 0 };
const item = (id, base, name, examine, art, at, { view, bonuses, value, defence = 0, wear = "Wear" }) => { const [zoom2d, xan2d, yan2d, offsetY2d = 0] = view, worn = wear ? at + 1 : -1; kept.push({ id, baseItemId: base, objType: { ...plain, name, examine, model: at, ...(wear ? { maleModel: worn, femaleModel: worn, maleModel1: -1, maleModel2: -1, femaleModel1: -1, femaleModel2: -1, maleOffset: 0, femaleOffset: 0 } : { maleModel: -1, femaleModel: -1 }), zoom2d, xan2d, yan2d, offsetY2d, inventoryActions: [wear, null, null, null, "Drop"] }, itemDef: { tradeable: false, ...(bonuses ? { bonuses } : {}), ...(defence ? { requirements: [0, defence, ...Array(21).fill(0)] } : {}), value }, models: wear ? { [at]: `sanctevere/${art}_drop.dat`, [worn]: `sanctevere/${art}_worn.dat` } : { [at]: `sanctevere/${art}.dat` } }); };
if (fs.existsSync(path.join(root, "data/models/sanctevere/pet.dat"))) {
  item(50740, 1037, "Keeper's hood", "It has been washed so often that nobody can tell whose it was. That's what makes it useful.", "hood", 1007962, { view: [1050, 60, 200, 0], bonuses: [0, 0, 0, 2, 0, 2, 2, 2, 3, 2, 0, 0, 0, 3], value: 1 });
  item(50741, 1019, "Keeper's mantle", "White wool, blue at the hem. In this city people make room for it.", "mantle", 1007964, { view: [1500, 100, 1000, 0], bonuses: [0, 0, 0, 2, 0, 3, 3, 3, 3, 3, 0, 0, 0, 3], value: 1 });
  item(50742, 1391, "Ansgar's crosier", "They carried it for thirty years and never once hit anybody with it. You were the first.", "crosier", 1007966, { view: [1500, 380, 300, 0], bonuses: [0, 0, 18, 29, 0, 4, 5, 6, 25, 0, 46, 0, 15, 8], value: 200000, wear: "Wield" });
  item(50743, 1037, "Glory of the Hierarch", "It is only gilded brass. It's surprising how people stop talking when it comes into a room.", "glory", 1007968, { view: [1300, 0, 170, 0], bonuses: [0, 0, 0, 11, 0, 14, 13, 16, 21, 14, 0, 0, 2, 11], value: 150000, defence: 55 });
  item(50744, 1037, "The First's face", "It fits everybody. That is the worst thing about it.", "face", 1007970, { view: [1100, 0, 170, 0], bonuses: [8, 8, 8, 14, 8, 27, 28, 27, 28, 27, 6, 4, 4, 6], value: 300000, defence: 65 });
  item(50745, 1391, "Azrekhan's sceptre", "Two thousand years older than the city. The stone in it is awake.", "sceptre", 1007972, { view: [1500, 380, 300, 0], bonuses: [0, 0, 24, 35, 0, 2, 3, 6, 28, 0, 60, 0, 18, 4], value: 350000, wear: "Wield" });
  item(50746, 1201, "Candle for the vanished", "You know all their names now. It doesn't go out.", "candle", 1007974, { view: [900, 60, 1900, 0], bonuses: [0, 0, 0, 10, 6, 8, 8, 8, 10, 8, 0, 0, 2, 9], value: 1, wear: "Wield" });
  item(50747, 1019, "Cloak of silence", "Very warm, very soft, and heavier every time you put it on.", "silence", 1007976, { view: [1500, 100, 1000, 0], bonuses: [1, 1, 1, 5, 5, 9, 9, 9, 7, 9, 1, 1, 2, 4], value: 1 });
  item(50748, 1019, "Hierarch's vestment", "Cut for somebody else, a very long time ago. It has been let down for you.", "vestment", 1007978, { view: [1500, 100, 1000, 0], bonuses: [1, 1, 1, 7, 1, 8, 8, 8, 10, 8, 1, 1, 2, 8], value: 1 });
  item(50749, 1767, "Ringdove", "It has a ring round its neck, unbroken. It will not say what it has seen.", "pet", 1007960, { view: [900, 60, 1900, 0], value: 1, wear: null });
}
fs.writeFileSync(itemFile, `${JSON.stringify(kept.sort((a, b) => a.id - b.id), null, 2)}\n`);
const plugin = path.join(root, "plugins/areas/sanctevere"), rooms = town.below ?? {};
write(path.join(plugin, "ids.json"), `${JSON.stringify({ base: town.BASE, rooms: rooms.BASES ?? {}, npcs, locs }, null, 2)}\n`);
write(path.join(plugin, "place.json"), `${JSON.stringify({ size: town.N, ...(rooms.PLACE ?? {}) })}\n`);
console.log(`${Object.keys(locs).length} rows, ${town.locs.length} placed, squares ${sizes.join(" ")}`);
