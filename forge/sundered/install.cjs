"use strict";
// Installs forge/sundered/out into this worktree's server: models, animations and graphics as cache-editor assets,
// the god, its shards and its world as rows, and the three map squares. Re-running replaces the previous install.
//   node forge/sundered/install.cjs     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs"));
const Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const { encodeLocs } = require(path.join(root, "plugins/world/seasonal/Scene.BirthdayAnniversary.js"));
const info = JSON.parse(fs.readFileSync(path.join(out, "info.json"), "utf8"));
const START = { model: 1000300, animation: 50010, graphic: 50010, npc: 60010, loc: 64750 }, ROOM = 100;
const store = path.join(root, "data/assets"), digest = (hash) => hash.digest("hex").slice(0, 32);

const document = Document.read(root), next = { ...START };
const mine = document.assets.filter((a) => a.name.startsWith("sundered/") || a.name.startsWith("sundered_"));
const assets = document.assets.filter((a) => !mine.includes(a));
const rows = document.rows.filter((r) => !(START[r.kind] !== undefined && r.id >= START[r.kind] && r.id < START[r.kind] + ROOM));
const models = {}, anims = {}, locs = {}, npcs = {};
function put(kind, hash, files) {
  for (const [name, bytes] of files) { const file = path.join(store, kind, hash, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }
}
function folderHash(files) {
  const hash = createHash("sha256");
  for (const name of [...files.keys()].sort()) hash.update(`${name}\0${files.get(name).length}\0`).update(files.get(name));
  return digest(hash);
}
for (const file of fs.readdirSync(path.join(out, "model")).sort()) {
  const bytes = fs.readFileSync(path.join(out, "model", file)), hash = digest(createHash("sha256").update(bytes)), name = file.replace(".bin", "");
  fs.mkdirSync(path.join(store, "model"), { recursive: true }); fs.writeFileSync(path.join(store, "model", `${hash}.dat`), bytes);
  assets.push({ kind: "model", id: next.model, name: `sundered/${name}`, file: `model/${hash}.dat`, hash, size: bytes.length }); models[name] = next.model++;
}
for (const name of fs.readdirSync(path.join(out, "anim")).sort()) {
  const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = folderHash(files);
  put("animation", hash, files);
  assets.push({ kind: "animation", id: next.animation, name, file: `animation/${hash}`, hash, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps }); anims[name] = next.animation++;
}
for (const fx of info.graphics) {
  const bytes = Buffer.from([7, fx.ambient, 8, 20, 0]), files = new Map([["spotanim.dat", bytes]]), hash = folderHash(new Map([["spotanim.dat", bytes], ["name", Buffer.from(fx.name)]]));
  put("graphic", hash, files);
  assets.push({ kind: "graphic", id: next.graphic++, name: `sundered_${fx.name}`, file: `graphic/${hash}`, hash, size: bytes.length, model: models[fx.model], animation: anims[fx.anim] });
}

const NONE = [null, null, null, null, null];
// No combat level: with one above the player's, the client makes Attack a right-click option.
function npc(key, fields) {
  rows.push({ kind: "npc", id: next.npc, baseId: null, fields: { actions: NONE, combatLevel: 0, ambient: 30, contrast: 20, widthScale: 128, heightScale: 128, spawnDirection: 6, rotationSpeed: 24,
    isVisible: false, drawMapDot: true, isInteractable: true, isClickable: true, isClipped: true, ...fields } }); npcs[key] = next.npc++;
}
// The god in both worlds, with every combination of what it can lose: bit 1 its left hand, 2 its right hand, 4 its crown.
const [recolorFrom, recolorTo] = info.god_recolour, attack = [null, "Attack", null, null, null];
for (const world of ["reliquary", "unmade"]) for (let lost = 0; lost < 8; lost++) {
  npc(`god_${world}_${lost}`, { name: "The Sundered God", desc: world === "unmade" ? "This is what it looks like from behind the world." : "It was whole once. So was everything else.", size: 5, actions: attack,
    modelIds: ["god_base", ...(lost & 1 ? [] : ["god_hand_l"]), ...(lost & 2 ? [] : ["god_hand_r"]), ...(lost & 4 ? [] : ["god_crown"])].map((name) => models[name]),
    idleSeqId: anims.sundered_idle, walkSeqId: anims.sundered_idle, ...(world === "unmade" ? { recolorFrom, recolorTo } : {}) });
}
npc("shard_hand", { name: "Severed hand", desc: "It knows the way back.", size: 2, actions: attack, modelIds: [models.shard_hand], idleSeqId: anims.sundered_shard_idle, walkSeqId: anims.sundered_shard_crawl });
npc("shard_crown", { name: "Crown shard", desc: "Heavy is the head it is looking for.", size: 2, actions: attack, modelIds: [models.shard_crown], idleSeqId: anims.sundered_wheel_roll, walkSeqId: anims.sundered_wheel_roll });
npc("heart", { name: "Heart of the Sundered God", desc: "It is the only part of it that was never broken.", size: 3, actions: attack, modelIds: [models.heart], idleSeqId: anims.sundered_heart_beat, walkSeqId: anims.sundered_heart_beat });

const placements = { reliquary: [], unmade: [], heart: [] }, centre = Object.fromEntries(info.regions.map((r) => [r.place, r.centre]));
for (const l of [...info.locs, ...info.marks, ...info.skies]) {
  if (/_(fall|rise)$/.test(l.name)) continue;                 // played on the placed loc instead
  const acts = Boolean(l.actions);
  rows.push({ kind: "loc", id: next.loc, baseId: null, fields: { name: l.label ?? "null", ...(l.desc ? { desc: l.desc } : {}), models: [[models[l.model]]], types: [10], sizeX: 1, sizeY: 1, ambient: 25, contrast: 20, clipType: 0,
    blocksProjectile: false, isInteractive: acts ? 1 : 0, actions: acts ? [...l.actions, null, null, null, null] : NONE, ...(l.anim ? { seqId: anims[l.anim] } : {}) } });
  locs[l.name] = next.loc++;
  if (l.place && l.tile) { const [cx, cy] = centre[l.place]; placements[l.place].push([locs[l.name], (((cx & 63) + l.tile[0]) << 6) | ((cy & 63) + l.tile[1]), 10 << 2]); }
}
for (const kind of ["npc", "loc"]) if (next[kind] > START[kind] + ROOM) throw new Error(`${kind} rows ran out of room`);
rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id);
Document.write(root, { ...document, rows, assets });
const used = new Set(assets.map((a) => a.file));
for (const a of mine) if (!used.has(a.file)) fs.rmSync(path.join(store, a.file), { recursive: true, force: true });

fs.mkdirSync(path.join(root, "data/regions"), { recursive: true });
for (const { place, region } of info.regions) {
  const objects = Buffer.from(encodeLocs(null, placements[place])), terrain = fs.readFileSync(path.join(out, `terrain_${place}.bin`)), pack = Buffer.alloc(28 + objects.length + terrain.length);
  [1, -1, -1, region >> 8, region & 255, objects.length].forEach((v, i) => pack.writeInt32BE(v, i * 4));
  objects.copy(pack, 24); pack.writeInt32BE(terrain.length, 24 + objects.length); terrain.copy(pack, 28 + objects.length); fs.writeFileSync(path.join(root, `data/regions/${region}.pack`), pack);
}
// What the fight needs to know, by name.
const target = path.join(root, "plugins/bosses/sundered"); fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(path.join(target, "ids.json"), `${JSON.stringify({ npcs, locs, centre }, null, 2)}\n`);
console.log(`${Object.keys(models).length} models, ${Object.keys(anims).length} animations, ${info.graphics.length} graphics, ${Object.keys(npcs).length} npcs, ${Object.keys(locs).length} locs, regions ${info.regions.map((r) => r.region).join(" ")}`);
