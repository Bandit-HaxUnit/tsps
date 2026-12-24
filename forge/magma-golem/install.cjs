"use strict";
// Installs forge/magma-golem/out into this worktree's server: the model and the idle animation as cache-editor
// assets and the NPC in custom-definitions.json. Re-running replaces the previous install.
//   node forge/magma-golem/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs"));
const Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const NPC = 60000, MODEL = 1000200, IDLE = 50000, MODEL_NAME = "magma-golem", IDLE_NAME = "magma_golem_idle";
const digest = (hash) => hash.digest("hex").slice(0, 32);
const store = path.join(root, "data/assets");

const document = Document.read(root);
const mine = document.assets.filter((a) => a.name === MODEL_NAME || a.name === IDLE_NAME);
const model = fs.readFileSync(path.join(out, "model.bin")), modelHash = digest(createHash("sha256").update(model));
const idle = Files.readFolder(path.join(out, "idle")), hash = createHash("sha256");
for (const name of [...idle.keys()].sort()) hash.update(`${name}\0${idle.get(name).length}\0`).update(idle.get(name));
const idleHash = digest(hash);
// The same check the server makes at startup; the stand-in has no cache frame maps, since this one is our own.
const checked = Files.animationFiles(idle, IDLE_NAME, { getFrameMapData: () => undefined });

for (const a of mine) fs.rmSync(path.join(store, a.file), { recursive: true, force: true });
fs.mkdirSync(path.join(store, "model"), { recursive: true });
fs.writeFileSync(path.join(store, "model", `${modelHash}.dat`), model);
for (const [name, bytes] of idle) {
  const file = path.join(store, "animation", idleHash, name);
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes);
}
const assets = document.assets.filter((a) => !mine.includes(a));
assets.push({ kind: "model", id: MODEL, name: MODEL_NAME, file: `model/${modelHash}.dat`, hash: modelHash, size: model.length });
assets.push({ kind: "animation", id: IDLE, name: IDLE_NAME, file: `animation/${idleHash}`, hash: idleHash,
  size: [...idle.values()].reduce((sum, bytes) => sum + bytes.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
const rows = document.rows.filter((r) => !(r.kind === "npc" && r.id === NPC));
rows.push({ kind: "npc", id: NPC, baseId: null, fields: { name: "Magma golem", desc: "It has a warm heart. And everything else.", modelIds: [MODEL],
  size: 4, combatLevel: 0, actions: [null, null, null, null, null], idleSeqId: IDLE, walkSeqId: IDLE, ambient: 30, contrast: 30, widthScale: 128, heightScale: 128,
  spawnDirection: 6, rotationSpeed: 32, isVisible: false, drawMapDot: true, isInteractable: true, isClickable: true, isClipped: true } });
rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id);
Document.write(root, { ...document, rows, assets });
console.log(`npc ${NPC}, model ${MODEL} (${model.length} bytes), animation ${IDLE} (${checked.ids.length} frames on frame map ${checked.framemaps})`);
