"use strict";
// Installs forge/cinder-maw/out into this worktree's server: the models as cache-editor assets, their
// objects in custom-definitions.json, and the map square as data/regions/5912.pack. Re-running replaces
// the previous install (the rows it owns are the models named "cinder-maw/..." and loc ids LOC..LOC+49).
//   node forge/cinder-maw/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out");
const { createHash } = require("node:crypto");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js"));
const LOC = 64700, MODEL = 1000100, PREFIX = "cinder-maw/", SCENERY = 10, FIRE = 26185;
const room = JSON.parse(fs.readFileSync(path.join(out, "room.json"), "utf8"));

const document = Document.read(root);
const mine = document.assets.filter((a) => a.name.startsWith(PREFIX));
const assets = document.assets.filter((a) => !mine.includes(a));
const rows = document.rows.filter((r) => !(r.kind === "loc" && r.id >= LOC && r.id < LOC + 50));
const store = path.join(root, "data/assets/model"); fs.mkdirSync(store, { recursive: true });
let model = MODEL, loc = LOC;
function addModel(file) {
  const bytes = fs.readFileSync(path.join(out, file)), hash = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
  fs.writeFileSync(path.join(store, `${hash}.dat`), bytes);
  assets.push({ kind: "model", id: model, name: PREFIX + file.replace(".bin", ""), file: `model/${hash}.dat`, hash, size: bytes.length });
  return model++;
}
function addLoc(baseId, fields) { rows.push({ kind: "loc", id: loc, baseId, fields }); return loc++; }

// The way out has a fixed id: CinderMaw.plugin.js finds it by name, the pack by this order.
const placements = [];
const place = (id, x, z, rotation = 0) => placements.push([id, (x << 6) | z, (SCENERY << 2) | rotation]);
place(addLoc(null, { name: "Molten rift", desc: "It smells of home. Somebody's home, anyway.", models: [[addModel("rift.bin")]], types: [SCENERY],
  sizeX: 2, sizeY: 1, ambient: 25, contrast: 20, clipType: 2, actions: ["Leave", null, null, null, null], isInteractive: 1 }), 31, 13);
const fire = addLoc(FIRE, { name: "Brazier", offsetHeight: -(room.bowl - 14), modelSizeHeight: 190, clipType: 0, actions: [null, null, null, null, null] });
for (const [x, z] of room.pylons) place(fire, x, z);
for (const chunk of room.chunks) {
  place(addLoc(null, { name: "null", models: [[addModel(chunk.file)]], types: [SCENERY], sizeX: 8, sizeY: 8, ambient: 15, contrast: 25,
    clipType: 0, blocksProjectile: false, isInteractive: 0 }), chunk.x, chunk.z);
}
rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id);
Document.write(root, { ...document, rows, assets });
const used = new Set(assets.map((a) => a.file));
for (const a of mine) if (!used.has(a.file)) fs.rmSync(path.join(root, "data/assets", a.file), { force: true });

const objects = Buffer.from(encodeLocs(null, placements)), terrain = fs.readFileSync(path.join(out, "terrain.bin"));
const pack = Buffer.alloc(28 + objects.length + terrain.length);
[1, -1, -1, room.region >> 8, room.region & 255, objects.length].forEach((v, i) => pack.writeInt32BE(v, i * 4));
objects.copy(pack, 24); pack.writeInt32BE(terrain.length, 24 + objects.length); terrain.copy(pack, 28 + objects.length);
fs.mkdirSync(path.join(root, "data/regions"), { recursive: true });
fs.writeFileSync(path.join(root, `data/regions/${room.region}.pack`), pack);
console.log(`${room.chunks.length} chunks, ${loc - LOC} locs, ${model - MODEL} models, pack ${pack.length} bytes`);
