"use strict";
// Installs Harrowfield into this worktree's server: its scenery as cache-editor assets and rows, its nine map squares, and
// what its plugin needs to know (server/plugins/areas/harrowfield/ids.json). Re-running replaces the previous install.
//   forge/harrowfield/build.sh && node forge/harrowfield/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out"), store = path.join(root, "data/assets");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js")), map = require("./layout.cjs");
const START = { model: 1001000, effect: 1001900, animation: 52000, graphic: 52000, loc: 64850 }, ROOM = 400, NONE = [null, null, null, null, null], digest = (h) => h.digest("hex").slice(0, 32);
const document = Document.read(root), mine = document.assets.filter((a) => /^harrowfield[_/]/.test(a.name)), assets = document.assets.filter((a) => !mine.includes(a)), rows = document.rows.filter((r) => !(r.kind === "loc" && r.id >= START.loc && r.id < START.loc + ROOM));
const write = (file, bytes) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }, anims = {}, locs = {};
fs.readdirSync(path.join(out, "anim")).filter((n) => n.startsWith("harrowfield_")).sort().forEach((name, k) => {
  const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = createHash("sha256"); for (const f of [...files.keys()].sort()) hash.update(`${f}\0${files.get(f).length}\0`).update(files.get(f));
  const id = digest(hash); for (const [f, bytes] of files) write(path.join(store, "animation", id, f), bytes); anims[name] = START.animation + k; assets.push({ kind: "animation", id: anims[name], name, file: `animation/${id}`, hash: id, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
});
Object.values(map.PIECES).forEach((p, k) => {
  const bytes = fs.readFileSync(path.join(out, "model", `${p.name}.bin`)), hash = digest(createHash("sha256").update(bytes)); write(path.join(store, "model", `${hash}.dat`), bytes);
  assets.push({ kind: "model", id: START.model + k, name: `harrowfield/${p.name}`, file: `model/${hash}.dat`, hash, size: bytes.length }); locs[p.name] = START.loc + k;
  rows.push({ kind: "loc", id: START.loc + k, baseId: null, fields: { name: p.label ?? "null", ...(p.examine ? { desc: p.examine } : {}), models: [[START.model + k]], types: [p.shape], sizeX: p.size[0], sizeY: p.size[1], ambient: p.light[0], contrast: p.light[1], clipType: p.clip ? 2 : 0, blocksProjectile: p.clip === 2, isInteractive: p.actions.length || p.label ? 1 : 0, actions: [...p.actions, ...NONE].slice(0, 5), ...(p.anim ? { seqId: anims[p.anim] } : {}) } });
});
JSON.parse(fs.readFileSync(path.join(out, "effects.json"), "utf8")).forEach((e, k) => {
  const bytes = fs.readFileSync(path.join(out, "effect", `${e.name}.bin`)), hash = digest(createHash("sha256").update(bytes)), shown = Buffer.from([7, e.ambient, 8, 20, 0]), id = digest(createHash("sha256").update(shown).update(e.name));
  write(path.join(store, "model", `${hash}.dat`), bytes); assets.push({ kind: "model", id: START.effect + k, name: `harrowfield/fx_${e.name}`, file: `model/${hash}.dat`, hash, size: bytes.length });
  write(path.join(store, "graphic", id, "spotanim.dat"), shown); assets.push({ kind: "graphic", id: START.graphic + k, name: `harrowfield_${e.name}`, file: `graphic/${id}`, hash: id, size: shown.length, model: START.effect + k, animation: anims[`harrowfield_${e.anim}`] });
});
if (Object.keys(locs).length > ROOM) throw new Error("loc rows ran out of room");
rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id); Document.write(root, { ...document, rows, assets });
const used = new Set(assets.map((a) => a.file)); for (const a of mine) if (!used.has(a.file)) fs.rmSync(path.join(store, a.file), { recursive: true, force: true });
const zlib = require("node:zlib"), sizes = [];
for (let rx = 0; rx < 3; rx++) for (let ry = 0; ry < 3; ry++) {
  const region = (((map.BASE.x >> 6) + rx) << 8) | ((map.BASE.y >> 6) + ry), placed = map.locs.filter((l) => l.x >> 6 === rx && l.y >> 6 === ry).map((l) => [locs[l.name], (l.plane << 12) | ((l.x & 63) << 6) | (l.y & 63), (map.PIECES[l.name].shape << 2) | l.rot]);
  const objects = Buffer.from(encodeLocs(null, placed)), terrain = map.terrain(rx, ry), pack = Buffer.alloc(28 + objects.length + terrain.length); [1, -1, -1, region >> 8, region & 255, objects.length].forEach((v, k) => pack.writeInt32BE(v, k * 4));
  objects.copy(pack, 24); pack.writeInt32BE(terrain.length, 24 + objects.length); terrain.copy(pack, 28 + objects.length); write(path.join(root, `data/regions/${region}.pack`), pack); sizes.push(`${region}:${Math.round(zlib.gzipSync(pack).length / 1024)}K`);
}
// People and animals come from the creature library, which keeps their numbers.
const npcs = {}; for (const c of require("../library/install.cjs").library()) { npcs[c.key] = c.npc; if (c.twin) npcs[`${c.key}_twin`] = c.npc + 200; }
write(path.join(root, "plugins/areas/harrowfield/ids.json"), `${JSON.stringify({ base: map.BASE, npcs, locs }, null, 2)}\n`);
console.log(`${Object.keys(locs).length} pieces, ${map.locs.length} placed, squares ${sizes.join(" ")}`);
