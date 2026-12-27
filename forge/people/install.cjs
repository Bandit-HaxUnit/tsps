"use strict";
// Gives the people of the areas their bodies out of the game's own wardrobe. Runs at the end of every forge/library/install.cjs; the
// library's own models and animations stay installed.   node forge/people/install.cjs [--old]     --old brings the library's bodies back
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto"), { execFileSync } = require("node:child_process"), OUT = path.join(__dirname, "out"), OFF = path.join(OUT, "old-bodies");
const root = path.resolve(__dirname, "../../server"), store = path.join(root, "data/assets/model"), COMBAT = path.join(root, "data/definitions/npc-combat-defs.json"), MOVES = path.join(root, "plugins/areas/people/moves.json");
const PREFIX = "people/", TWIN = 200, name = (key) => `${PREFIX}${key}`;
const PAIRED = 1010500, HOLD = { seq: 3547, frame: 8 };
/** Pieces, repainted garments and dancing couples, made anew. */
function make(couples) {
  const D = require("./dress.cjs"), Q = require("./pieces.cjs"), client = path.join(__dirname, "../../client"), run = (...args) => execFileSync("npx", ["tsx", ...args], { cwd: client, encoding: "utf8" });
  if (!fs.existsSync(path.join(OUT, "wardrobe.json"))) { fs.mkdirSync(OUT, { recursive: true }); run("scripts/people-wardrobe.ts", path.join(OUT, "wardrobe.json")); }
  fs.writeFileSync(path.join(OUT, "pieces.json"), JSON.stringify(Q.list)); run("scripts/people-pieces.ts", "make", path.join(OUT, "pieces.json"), OUT);
  D.saveBakes(); run("scripts/people-pieces.ts", "bake", path.join(__dirname, "bakes.json"), OUT, String(D.BAKED));
  const file = (n) => path.join(OUT, `${n}.bin`), jobs = Object.entries(couples).map(([key, two]) => ({ name: key, apart: 17, two: two.map(([p, r]) => { const own = (p.piece ?? []).map((n) => [Q.id(n), file(n)]); return { models: [...r.models, ...own.map(([id]) => id)], from: r.from, to: r.to, ...HOLD, files: Object.fromEntries([...own, ...r.models.filter((id) => id >= D.BAKED).map((id) => [id, file(`baked-${id}`)])]) }; }) }));
  fs.writeFileSync(path.join(OUT, "couples.json"), JSON.stringify(jobs)); run("scripts/people-pieces.ts", "couple", path.join(OUT, "couples.json"), OUT);
}
function apply(library) {
  const Document = require(path.join(root, "plugins/tools/cache-editor/Document.CacheEditor.cjs")), document = Document.read(root), before = document.assets.filter((a) => a.name.startsWith(PREFIX)), assets = document.assets.filter((a) => !before.includes(a)), table = {};
  const finish = () => { Document.write(root, { ...document, assets }); fs.mkdirSync(path.dirname(MOVES), { recursive: true }); fs.writeFileSync(MOVES, `${JSON.stringify(table, null, 1)}\n`); const used = new Set(assets.map((a) => a.file)); for (const a of before) if (!used.has(a.file)) fs.rmSync(path.join(root, "data/assets", a.file), { force: true }); };
  if (fs.existsSync(OFF)) { finish(); return 0; }
  if (!fs.existsSync(path.join(OUT, "wardrobe.json"))) { fs.mkdirSync(OUT, { recursive: true }); execFileSync("npx", ["tsx", "scripts/people-wardrobe.ts", path.join(OUT, "wardrobe.json")], { cwd: path.join(__dirname, "../../client") }); }
  const D = require("./dress.cjs"), Q = require("./pieces.cjs"), { P, COUPLES } = require("./people.cjs"), { SETS, BUILDS, SLOW } = require("./moves.cjs"), rows = new Map(document.rows.filter((r) => r.kind === "npc").map((r) => [r.id, r])), combat = JSON.parse(fs.readFileSync(COMBAT, "utf8")), used = new Map(), dressed = [];
  for (const c of library) { const p = P[c.key], row = rows.get(c.npc); if (p && row) dressed.push([c, p, row, D.dress(p)]); }
  make(Object.fromEntries(Object.entries(COUPLES).map(([key, two]) => [key, two.map((p) => [p, D.dress(p)])])));
  const own = (id, file) => { used.set(id, file); return id; };
  for (const [c, p, row, r] of dressed) {
    const set = SETS[c.idle === "still" ? "still" : p.set ?? "plain"], moves = { ...set, ...(c.boss && set.walk !== 9866 ? { walk: SLOW } : {}), ...BUILDS[c.build] }, file = (id) => id >= D.BAKED ? own(id, `baked-${id}`) : id, plain = (m) => typeof m === "object" ? m.seq : m;
    const models = [...r.models.map(file), ...(p.piece ?? []).map((n) => own(Q.id(n), n))], heads = [...r.heads.map(file), ...(p.piece ?? []).filter((n) => Q.list.some((q) => q.name === `${n}_face`)).map((n) => own(Q.id(`${n}_face`), `${n}_face`))];
    const [wide, tall] = p.scale ?? [128, 128], look = { modelIds: models, recolorFrom: r.from, recolorTo: r.to, idleSeqId: moves.idle, walkSeqId: moves.walk, runSeqId: moves.walk === SLOW ? -1 : typeof moves.run === "string" ? assets.find((a) => a.kind === "animation" && a.name === moves.run)?.id ?? -1 : moves.run ?? -1, ambient: 0, contrast: 0, widthScale: wide, heightScale: tall };
    for (const id of [c.npc, c.npc + TWIN]) { const q = id === c.npc ? row : c.twin && rows.get(id); if (!q) continue; const talks = q.fields.chatheadModelIds?.length; q.fields = { ...q.fields, ...look, ...(talks && heads.length ? { chatheadModelIds: heads } : {}) }; if (talks && !heads.length) console.log(`${c.key} keeps the old head`); table[id] = moves; }
    const fights = combat.npcs[c.npc]; if (fights) fights.anims = { attack: plain(moves[c.attack] ?? moves.swing), block: moves.block, death: moves.death };
  }
  Object.keys(COUPLES).forEach((key, k) => { for (const c of library) if (c.key === `m_${key}` || c.key === `m_${key}_still`) { const row = rows.get(c.npc); if (row) row.fields = { ...row.fields, modelIds: [own(PAIRED + k, key)], ambient: 0, contrast: 0 }; } });
  for (const [id, file] of [...used].sort((a, b) => a[0] - b[0])) {
    const bytes = fs.readFileSync(path.join(OUT, `${file}.bin`)), hash = createHash("sha256").update(bytes).digest("hex").slice(0, 32); fs.writeFileSync(path.join(store, `${hash}.dat`), bytes);
    assets.push({ kind: "model", id, name: name(file), file: `model/${hash}.dat`, hash, size: bytes.length });
  }
  const twice = assets.filter((a) => a.kind === "model" && a.name.startsWith(PREFIX) && assets.some((b) => b !== a && b.kind === "model" && b.id === a.id)); if (twice.length) throw new Error(`model numbers taken twice: ${twice.map((a) => `${a.id} ${a.name}`).join(", ")}`);
  finish(); fs.writeFileSync(COMBAT, `${JSON.stringify(combat, null, 2)}\n`); return dressed.length;
}
module.exports = { apply };
if (require.main === module) {
  const L = require("../library/install.cjs"); fs.mkdirSync(OUT, { recursive: true }); if (process.argv.includes("--old")) fs.writeFileSync(OFF, ""); else fs.rmSync(OFF, { force: true });
  L.install(L.installed()); console.log(process.argv.includes("--old") ? "the library's own bodies are back; restart the server" : "everybody is dressed; restart the server");
}
