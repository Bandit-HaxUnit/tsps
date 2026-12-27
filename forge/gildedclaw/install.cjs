"use strict";
// Installs the Gilded Claw into this worktree's server: scenery as cache-editor assets and rows, its map squares (twice: everybody's, and
// the one a crew has to itself), and what its plugin needs to know (ids.json, place.json in server/plugins/areas/gildedclaw).
//   forge/gildedclaw/build.sh && node forge/gildedclaw/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out"), store = path.join(root, "data/assets");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js")), town = require("./layout.cjs"), Plan = require("./plan.cjs");
// The loc numbers the other areas have left between them; Faelwyn's and Lampholm's installers keep off these.
const START = { model: 1012000, effect: 1012900, animation: 60000, graphic: 60000 }, FREE = [[64625, 64689], [64349, 64399], [64158, 64199], [64734, 64749], [64810, 64849]], ITEMS = [50770, 50799], NONE = [null, null, null, null, null], digest = (h) => h.digest("hex").slice(0, 32);
const document = Document.read(root), mine = document.assets.filter((a) => /^gildedclaw[_/]/.test(a.name)), assets = document.assets.filter((a) => !mine.includes(a)), spare = FREE.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k)), room = new Set(spare), rows = document.rows.filter((r) => !(r.kind === "loc" && room.has(r.id)));
const write = (file, bytes) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }, anims = {}, locs = {}; let next = 0;
const list = (name) => { const file = path.join(out, name); return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : []; };
function model(id, name, file) { const bytes = fs.readFileSync(file), hash = digest(createHash("sha256").update(bytes)); write(path.join(store, "model", `${hash}.dat`), bytes); assets.push({ kind: "model", id, name, file: `model/${hash}.dat`, hash, size: bytes.length }); return id; }
(fs.existsSync(path.join(out, "anim")) ? fs.readdirSync(path.join(out, "anim")) : []).filter((n) => n.startsWith("gildedclaw_")).sort().forEach((name, k) => {
  const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = createHash("sha256"); for (const f of [...files.keys()].sort()) hash.update(`${f}\0${files.get(f).length}\0`).update(files.get(f));
  const id = digest(hash); for (const [f, bytes] of files) write(path.join(store, "animation", id, f), bytes); anims[name] = START.animation + k; assets.push({ kind: "animation", id: anims[name], name, file: `animation/${id}`, hash: id, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
});
const row = (name, fields) => { if (next >= spare.length) throw new Error(`more than ${spare.length} loc rows`); locs[name] = spare[next++]; rows.push({ kind: "loc", id: locs[name], baseId: null, fields }); };
Object.values(town.PIECES).forEach((p, k) => {
  model(START.model + k, `gildedclaw/${p.name}`, path.join(out, "model", `${p.name}.bin`));
  const fields = { name: p.label ?? "null", ...(p.examine ? { desc: p.examine } : {}), models: [[START.model + k]], types: [p.shape], sizeX: p.size[0], sizeY: p.size[1], ambient: p.light[0], contrast: p.light[1], clipType: p.clip ? 2 : 0, blocksProjectile: p.clip === 2, isInteractive: p.actions.length || p.label ? 1 : 0, actions: [...p.actions, ...NONE].slice(0, 5) };
  row(p.name, { ...fields, ...(p.anim ? { seqId: anims[p.anim], seqRandomStart: false } : {}) });
});
list("effects.json").forEach((e, k) => {
  model(START.effect + k, `gildedclaw/fx_${e.name}`, path.join(out, "effect", `${e.name}.bin`)); const shown = Buffer.from([7, e.ambient, 8, 20, 0]), id = digest(createHash("sha256").update(shown).update(e.name));
  write(path.join(store, "graphic", id, "spotanim.dat"), shown); assets.push({ kind: "graphic", id: START.graphic + k, name: `gildedclaw_${e.name}`, file: `graphic/${id}`, hash: id, size: shown.length, model: START.effect + k, animation: anims[`gildedclaw_${e.anim}`] });
});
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
squares(town, 3); squares(town.job, 3);
// People and creatures come from the creature library, which keeps their numbers.
const npcs = {}; for (const c of require("../library/install.cjs").library().filter((c) => c.theme === "The Gilded Claw")) { npcs[c.key] = c.npc; if (c.twin) npcs[`${c.key}_twin`] = c.npc + 200; }
if (fs.existsSync(path.join(__dirname, "items.cjs"))) require("./items.cjs").install(root, ITEMS);
const plugin = path.join(root, "plugins/areas/gildedclaw");
write(path.join(plugin, "ids.json"), `${JSON.stringify({ base: town.BASE, job: town.JOB, npcs, locs }, null, 2)}\n`);
write(path.join(plugin, "place.json"), `${JSON.stringify({ size: town.N, rooms: Plan.ROOMS, doors: Plan.DOORS, vault: Plan.VAULT, spot: Plan.SPOT })}\n`);
console.log(`${Object.keys(locs).length} rows of ${spare.length}, ${town.locs.length} placed, squares ${sizes.join(" ")}`);
