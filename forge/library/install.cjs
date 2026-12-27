"use strict";
// Puts chosen creatures from the library into this worktree's server: models and animations as cache-editor assets, NPCs as
// custom definitions, and what they fight with in npc-combat-defs.json. The list given is the whole list: others are taken out.
//   node forge/library/install.cjs highland_cow masked_bandit ...   (--all, --list)     then restart the server
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../../server"), out = path.join(__dirname, "out"), store = path.join(root, "data/assets"), COMBAT = path.join(root, "data/definitions/npc-combat-defs.json");
const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), Files = require(path.join(root, "plugins/world/CustomAnimationFiles.cjs"));
const START = { npc: 60200, model: 1000500, animation: 50300, head: 1002000, twin: 200, more: 60600 }, ROOM = 800, MOVES = 16, PREFIX = "library";   // a build has room for 16 animations; creatures from number 195 on are NPCs from `more` on, clear of the twins
const SHOT = { magic: 109, ranged: 10 };                         // the game's own projectiles: a dark curse, an arrow
const ORDER = ["idle", "walk", "block", "death", "swing", "stab", "slam", "cast", "shoot", "bite", "ram", "rear", "peck", "invoke", "dance", "still", "kneel"];     // "kneel" is the seventeenth: it takes the number of "peck", as nothing with a beak kneels
const WHOLE = new Set(["harvest_king", "osric", "osric_bare", "siren", "y_yule", "y_yule_night", "y_hunter", "y_lakething", "y_caller", "y_toy_doll", "m_corvane", "m_valcorin", "m_valcorin_copy", "m_valcorin_bare", "m_death", "m_dancer", "m_guard", "st_oriel", "st_newborn", "st_newborn_calm", "st_husk", "sv_ansgar", "sv_ansgar_free", "sv_first", "sv_first_free", "sv_azrekhan", "sv_azrekhan_free", "sv_knight", "sv_knight2", "sv_roswitha", "fw_blade", "fw_bow", "fw_dancer", "fw_mage", "fw_night", "fw_weaver", "fw_ithrenn", "fw_ithrenn_free", "fw_maevara", "fw_maevara_free", "gc_vermeil", "gc_boss", "gc_pet"]);                       // fights with a script of his own, so he gets every move he has
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8")), digest = (hash) => hash.digest("hex").slice(0, 32);

/** Fitting numbers for a combat level: all levels alike, a little more health on what is big. */
function stats(creature) {
  const base = Math.max(1, Math.round(creature.level / 1.15)), hitpoints = Math.max(3, Math.round(base * (0.9 + 0.12 * creature.size) * (creature.boss ? 1.6 : 1)));
  return { attackLevel: base, strengthLevel: base, defenceLevel: Math.max(1, Math.round(base * 0.85)), rangedLevel: creature.style === "ranged" ? base : 1, magicLevel: creature.style === "magic" ? base : 1, hitpoints, maxHit: Math.max(1, Math.floor(0.5 + (base + 9) / 10 * (creature.boss ? 1.3 : 1))), attackSpeed: creature.size > 2 ? 6 : creature.size > 1 ? 5 : 4 };
}
function library() {
  const listed = read(path.join(out, "library.json")), ids = read(path.join(__dirname, "ids.json"));
  return Object.values(listed).map((c) => ({ ...c, npc: c.id < 195 ? START.npc + c.id : START.more + c.id - 195, model: START.model + c.id, buildId: ids.builds[c.build], stats: stats(c) }));
}
const mine = (row) => row.kind === "npc" && row.id >= START.npc && row.id < START.npc + ROOM;
function installed() { const have = new Set(Document.read(root).rows.filter(mine).map((r) => r.id)); return library().filter((c) => have.has(c.npc)).map((c) => c.key); }

function install(keys) {
  const all = library(), unknown = keys.filter((k) => !all.some((c) => c.key === k)); if (unknown.length) throw new Error(`not in the library: ${unknown.join(", ")}`);
  const chosen = all.filter((c) => keys.includes(c.key)), document = Document.read(root), old = document.assets.filter((a) => a.name.startsWith(`${PREFIX}/`) || a.name.startsWith(`${PREFIX}_`));
  const assets = document.assets.filter((a) => !old.includes(a)), rows = document.rows.filter((r) => !mine(r)), combat = read(COMBAT), animations = {};
  for (const key of Object.keys(combat.npcs)) if (Number(key) >= START.npc && Number(key) < START.npc + ROOM) delete combat.npcs[key];
  const put = (kind, folder, files) => { for (const [name, bytes] of files) { const file = path.join(store, kind, folder, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); } };
  for (const c of chosen) for (const move of new Set([c.idle ?? "idle", "walk", "block", "death", ...(c.peaceful && !fs.existsSync(path.join(out, "anim", `${PREFIX}_${c.build}_${c.attack}`)) ? [] : [c.attack]), ...(WHOLE.has(c.key) ? ORDER.filter((m) => fs.existsSync(path.join(out, "anim", `${PREFIX}_${c.build}_${m}`))) : [])])) {
    const name = `${PREFIX}_${c.build}_${move}`; if (animations[name]) continue;
    const files = Files.readFolder(path.join(out, "anim", name)), checked = Files.animationFiles(files, name, { getFrameMapData: () => undefined }), hash = createHash("sha256");
    for (const file of [...files.keys()].sort()) hash.update(`${file}\0${files.get(file).length}\0`).update(files.get(file));
    const id = digest(hash); put("animation", id, files); animations[name] = START.animation + c.buildId * MOVES + ORDER.indexOf(move === "kneel" ? "peck" : move) % MOVES;
    if (assets.some((a) => a.kind === "animation" && a.id === animations[name])) throw new Error(`animation id ${animations[name]} is taken twice (${name})`);
    assets.push({ kind: "animation", id: animations[name], name, file: `animation/${id}`, hash: id, size: [...files.values()].reduce((n, b) => n + b.length, 0), frames: checked.ids.length, framemaps: checked.framemaps });
  }
  for (const c of chosen) {
    const bytes = fs.readFileSync(path.join(out, "model", `${c.key}.bin`)), hash = digest(createHash("sha256").update(bytes)), s = c.stats, move = (name) => animations[`${PREFIX}_${c.build}_${name}`];
    const headFile = path.join(out, "head", `${c.key}.bin`), heads = (c.peaceful || c.twin) && fs.existsSync(headFile) ? START.head + c.id : 0;
    if (heads) { const b = fs.readFileSync(headFile), h = digest(createHash("sha256").update(b)); put("model", "", new Map([[`${h}.dat`, b]])); assets.push({ kind: "model", id: heads, name: `${PREFIX}/${c.key}_head`, file: `model/${h}.dat`, hash: h, size: b.length }); }
    put("model", "", new Map([[`${hash}.dat`, bytes]])); assets.push({ kind: "model", id: c.model, name: `${PREFIX}/${c.key}`, file: `model/${hash}.dat`, hash, size: bytes.length });
    rows.push({ kind: "npc", id: c.npc, baseId: null, fields: { name: c.name, desc: c.examine, modelIds: [c.model], size: c.size, combatLevel: c.level, actions: [...(c.options ?? [null, "Attack"]), null, null, null, null].slice(0, 5), ...(heads ? { chatheadModelIds: [heads] } : {}), idleSeqId: move(c.idle ?? "idle"), walkSeqId: move("walk"),
      attackLevel: s.attackLevel, strengthLevel: s.strengthLevel, defenceLevel: s.defenceLevel, rangedLevel: s.rangedLevel, magicLevel: s.magicLevel, hitpoints: s.hitpoints, ambient: c.light[0], contrast: c.light[1], widthScale: c.scale, heightScale: c.scale,
      spawnDirection: 6, rotationSpeed: 32, isVisible: false, drawMapDot: true, isInteractable: true, isClickable: true, isClipped: true } });
    // The same body, but somebody to talk to: same look, own name, nothing to fight.
    if (c.twin) { const row = rows.at(-1); rows.push({ ...row, id: c.npc + START.twin, fields: { ...row.fields, name: c.twin.name, desc: c.twin.examine, combatLevel: 0, actions: [...c.twin.options, null, null, null, null].slice(0, 5) } }); }
    if (c.peaceful) continue;
    const cycles = read(path.join(out, "view", `build-${c.build}.json`)).anims.death; combat.npcs[c.npc] = { name: c.name, maxHit: s.maxHit, attackSpeed: s.attackSpeed, attackType: c.style, ...(SHOT[c.style] ? { attackRange: 7, projectile: c.projectile ?? SHOT[c.style] } : {}), deathTicks: Math.max(2, Math.ceil(cycles.frames.length * cycles.hold / 30)), anims: { attack: move(c.attack), block: move("block"), death: move("death") } };
  }
  const skeletons = new Set(assets.filter((a) => a.kind === "animation" && !a.name.startsWith(`${PREFIX}_`)).flatMap((a) => a.framemaps));
  for (const a of assets) if (a.name.startsWith(`${PREFIX}_`)) for (const id of a.framemaps) if (skeletons.has(id)) throw new Error(`${a.name}: skeleton number ${id} is already used by something else`);
  rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.id - b.id); Document.write(root, { ...document, rows, assets }); fs.writeFileSync(COMBAT, `${JSON.stringify(combat, null, 2)}\n`);
  const used = new Set(assets.map((a) => a.file)); for (const a of old) if (!used.has(a.file)) fs.rmSync(path.join(store, a.file), { recursive: true, force: true });
  require("../people/install.cjs").apply(chosen);          // people wear the game's own bodies and clothes (forge/people)
  return chosen.map((c) => c.key);
}
module.exports = { library, installed, install };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === "--list") { const have = new Set(installed()); for (const c of library()) console.log(`${have.has(c.key) ? "*" : " "} ${c.npc} ${c.key.padEnd(24)} level ${String(c.level).padStart(3)}  ${c.name}`); }
  else console.log(`installed ${install(args[0] === "--all" ? library().map((c) => c.key) : args).length} creatures; restart the server`);
}
