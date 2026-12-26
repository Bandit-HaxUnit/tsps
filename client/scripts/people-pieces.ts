// Takes parts of the library's old custom models over onto the game's own skeleton (forge/people): masks, crowns, lamps, wings.
//   npx tsx scripts/people-pieces.ts list MODEL.bin...            the loose parts of a model: number, bone, faces, where, colours
//   npx tsx scripts/people-pieces.ts make JOBS.json OUT_FOLDER     JOBS: [{ name, from, pick: [numbers] | "bone:3", move, turn, scale, at, label, tint }]
import fs from "node:fs"; import path from "node:path"; import { ModelData } from "../rs/model/ModelData"; import { NpcModelLoader } from "../rs/config/npctype/NpcModelLoader"; import { NpcType } from "../rs/config/npctype/NpcType"; import { getCacheLoaderFactory } from "../rs/cache/loader/CacheLoaderFactory"; import { CacheSystem } from "../rs/cache/CacheSystem"; import { loadCache, loadCacheInfos, loadCacheList } from "./cache/load-util";
const open = (file: string) => ModelData.decode(new Int8Array(fs.readFileSync(file)));
type Part = { bone: number; faces: number[]; verts: number[]; box: number[]; hue: string };
/** Faces that hang together: they share a point (by place) and a bone. */
function parts(m: any): Part[] {
    const up = Array.from({ length: m.verticesCount }, (_, i) => i), find = (i: number): number => up[i] === i ? i : (up[i] = find(up[i])), seen = new Map<string, number>();
    for (let i = 0; i < m.verticesCount; i++) { const k = `${m.verticesX[i]},${m.verticesY[i]},${m.verticesZ[i]},${m.vertexSkins?.[i]}`; if (seen.has(k)) up[find(i)] = find(seen.get(k)!); else seen.set(k, i); }
    for (let f = 0; f < m.faceCount; f++) { up[find(m.indices1[f])] = find(m.indices2[f]); up[find(m.indices3[f])] = find(m.indices2[f]); }
    const by = new Map<number, number[]>(); for (let f = 0; f < m.faceCount; f++) { const k = find(m.indices1[f]); if (!by.has(k)) by.set(k, []); by.get(k)!.push(f); }
    return [...by.values()].map((faces) => { const verts = [...new Set(faces.flatMap((f) => [m.indices1[f], m.indices2[f], m.indices3[f]]))], n = new Map<number, number>(), r = (v: Int32Array) => [Math.min(...verts.map((i) => v[i])), Math.max(...verts.map((i) => v[i]))]; faces.forEach((f) => { const c = m.faceColors[f], k = c >> 7 << 7; n.set(k, (n.get(k) ?? 0) + 1); });
        const c = [...n].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, q]) => { const l = faces.filter((f) => m.faceColors[f] >> 7 << 7 === k).map((f) => m.faceColors[f] & 127); return `${k >> 10}/${k >> 7 & 7}/${Math.round(l.reduce((a, b) => a + b, 0) / l.length)}x${q}`; }); const bones = verts.map((i) => m.vertexSkins?.[i] ?? 0);
        return { bone: bones.sort((a, b) => a - b)[bones.length >> 1], faces, verts, box: [...r(m.verticesX), ...r(m.verticesY), ...r(m.verticesZ)], hue: c.join(" ") }; });
}
const smart = (v: number) => v >= -64 && v < 64 ? [v + 64] : [(v + 49152) >> 8 & 255, (v + 49152) & 255], u16 = (v: number) => [v >> 8 & 255, v & 255];
/** The oldest model format: enough for points, bones, faces, colours, flat faces and see-through ones. */
function encode(g: { v: number[][]; skin: number[]; f: number[][]; colour: number[]; flat: number[]; alpha: number[]; prio: number; prios?: number[] }) {
    const flags: number[] = [], x: number[] = [], y: number[] = [], z: number[] = []; let last = [0, 0, 0]; for (const p of g.v) { const d = p.map((q, i) => q - last[i]); flags.push((d[0] ? 1 : 0) | (d[1] ? 2 : 0) | (d[2] ? 4 : 0)); if (d[0]) x.push(...smart(d[0])); if (d[1]) y.push(...smart(d[1])); if (d[2]) z.push(...smart(d[2])); last = p; }
    const index: number[] = []; let l = 0; for (const [a, b, c] of g.f) { index.push(...smart(a - l), ...smart(b - a), ...smart(c - b)); l = c; } const clear = g.alpha.some(Boolean), n = g.f.length;
    return Buffer.from([...flags, ...Array(n).fill(1), ...(g.prios ?? []), ...g.flat, ...g.skin, ...(clear ? g.alpha : []), ...index, ...g.colour.flatMap(u16), ...x, ...y, ...z, ...u16(g.v.length), ...u16(n), 0, 1, g.prios ? 255 : g.prio, clear ? 1 : 0, 0, 1, ...u16(x.length), ...u16(y.length), ...u16(z.length), ...u16(index.length)]);
}
const [mode, ...rest] = process.argv.slice(2);
if (mode === "list") for (const file of rest) { console.log(path.basename(file)); parts(open(file)).forEach((p, i) => { if (p.faces.length > 3) console.log(`  ${i} b${p.bone} ${p.faces.length}f x${p.box[0]}..${p.box[1]} y${p.box[2]}..${p.box[3]} z${p.box[4]}..${p.box[5]} ${p.hue}`); }); }
// Copies of the game's own models in other colours, for garments that share theirs with something else: bake BAKES.json OUT_FOLDER FIRST
else if (mode === "bake") {
    const info = loadCacheList(loadCacheInfos()).latest, models = (getCacheLoaderFactory(info, CacheSystem.fromFiles(info, loadCache(info).files)) as any).getModelLoader();
    JSON.parse(fs.readFileSync(rest[0], "utf8")).forEach((key: string, n: number) => {
        const [id, pairs] = key.split("|"), map = new Map(pairs.split(",").map((q) => q.split(">").map(Number) as [number, number])), m: any = models.getModel(+id); if (m.animMayaGroups) throw new Error(`model ${id} is bound to a newer skeleton`); if (m.faceTextures && [...m.faceTextures].some((t: number) => t !== -1)) console.log(`model ${id}: its textures are left out`);
        const bytes = encode({ v: Array.from({ length: m.verticesCount }, (_, i) => [m.verticesX[i], m.verticesY[i], m.verticesZ[i]]), skin: Array.from(m.vertexSkins ?? new Array(m.verticesCount).fill(0)), f: Array.from({ length: m.faceCount }, (_, f) => [m.indices1[f], m.indices2[f], m.indices3[f]]), colour: Array.from(m.faceColors as number[], (c) => map.get(c) ?? c), flat: Array.from({ length: m.faceCount }, (_, f) => m.faceRenderTypes?.[f] === 1 ? 1 : 0), alpha: Array.from({ length: m.faceCount }, (_, f) => (m.faceAlphas?.[f] ?? 0) & 255), prio: m.priority, prios: m.faceRenderPriorities ? Array.from(m.faceRenderPriorities as number[], (v) => v & 255) : undefined });
        const back: any = ModelData.decode(new Int8Array(bytes)); if (back.verticesCount !== m.verticesCount || back.indices3.some((v: number, i: number) => v !== m.indices3[i]) || back.verticesZ.some((v: number, i: number) => v !== m.verticesZ[i])) throw new Error(`model ${id} does not read back as written`); fs.writeFileSync(path.join(rest[1], `baked-${+rest[2] + n}.bin`), bytes);
    });
}
// Two of them in each other's arms, stood in one frame of the game's own and put on the library's "couple" skeleton: couple JOBS.json OUT_FOLDER
else if (mode === "couple") {
    const info = loadCacheList(loadCacheInfos()).latest, factory: any = getCacheLoaderFactory(info, CacheSystem.fromFiles(info, loadCache(info).files)), raw = factory.getModelLoader(), jobs = JSON.parse(fs.readFileSync(rest[0], "utf8")), files: any = Object.assign({}, ...jobs.flatMap((j: any) => j.two.map((o: any) => o.files)));
    const models: any = { missCount: 0, getModel: (id: number) => files[id] ? ModelData.decode(new Int8Array(fs.readFileSync(files[id]))) : raw.getModel(id) }, loader = new NpcModelLoader({} as any, models, factory.getTextureLoader(), factory.getSeqTypeLoader(), factory.getSeqFrameLoader(), factory.getSkeletalSeqLoader(), {} as any, 1);
    jobs.forEach((job: any, n: number) => {
        // the little thing the whole turns round, inside the two of them
        const g = { v: [[-1, -92, -1], [1, -92, -1], [0, -92, 1], [0, -93, 0]] as number[][], skin: [1, 1, 1, 1], f: [[0, 1, 2], [0, 3, 1], [1, 3, 2], [2, 3, 0]], colour: [0, 0, 0, 0] as number[], flat: [0, 0, 0, 0] as number[], alpha: [0, 0, 0, 0] as number[], prio: 0, prios: [1, 1, 1, 1] as number[] };
        job.two.forEach((one: any, k: number) => {
            const t: any = new NpcType(3000 + n * 2 + k, info); Object.assign(t, { modelIds: one.models, recolorFrom: one.from, recolorTo: one.to, ambient: 0, contrast: 0, widthScale: 128, heightScale: 128 });
            const plain: any = ModelData.merge(one.models.map((id: number) => models.getModel(id)), one.models.length), posed: any = loader.getModel(t, one.seq, one.frame); one.from.forEach((c: number, i: number) => plain.recolor(c, one.to[i]));
            if (posed.faceCount !== plain.faceCount || posed.indices3.some((v: number, i: number) => i < plain.faceCount && v !== plain.indices3[i])) throw new Error(`${job.name}: the posed body is put together differently`);
            const at = g.v.length, side = k ? 1 : -1, [head, trunk, hem] = k ? [5, 3, 8] : [4, 2, 7];     // the lord looks along +z, the lady at him; her arms are his in a mirror
            for (let i = 0; i < plain.verticesCount; i++) { const s = plain.vertexSkins[i]; g.v.push([-posed.verticesX[i], posed.verticesY[i], side * (posed.verticesZ[i] + job.apart)]); g.skin.push([1, 2, 3, 15].includes(s) ? head : s >= 31 && s <= 48 ? hem : trunk); }
            for (let f = 0; f < plain.faceCount; f++) { const [a, b, c] = [plain.indices1[f] + at, plain.indices2[f] + at, plain.indices3[f] + at]; g.f.push(k ? [a, c, b] : [a, b, c]); g.colour.push(plain.faceColors[f]); g.flat.push(plain.faceRenderTypes?.[f] === 1 ? 1 : 0); g.alpha.push((plain.faceAlphas?.[f] ?? 0) & 255); g.prios.push(plain.faceRenderPriorities ? plain.faceRenderPriorities[f] & 255 : plain.priority); }
        });
        const bytes = encode(g), back: any = ModelData.decode(new Int8Array(bytes)); if (back.verticesCount !== g.v.length || g.f.some((f, i) => f[2] !== back.indices3[i])) throw new Error(`${job.name} does not read back as written`); fs.writeFileSync(path.join(rest[1], `${job.name}.bin`), bytes); console.log(job.name, g.v.length, g.f.length);
    });
} else for (const job of JSON.parse(fs.readFileSync(rest[0], "utf8"))) {
    const g = { v: [] as number[][], skin: [] as number[], f: [] as number[][], colour: [] as number[], flat: [] as number[], alpha: [] as number[], prio: job.prio ?? 7 };
    for (const one of job.of ?? [job]) {
        const m: any = open(one.from), all = parts(m), chosen = all.filter((p, i) => (one.pick ?? []).includes(i) || (one.bones ?? []).includes(p.bone)).filter((p) => !(one.drop ?? []).includes(all.indexOf(p)) && !(one.hue && !one.hue.includes(p.hue.split("/")[0])));
        const s = Array.isArray(one.scale) ? one.scale : [one.scale ?? 1, one.scale ?? 1, one.scale ?? 1], at = one.at ?? [0, 0, 0], to = one.move ?? [0, 0, 0], [rx, ry, rz] = (one.turn ?? [0, 0, 0]).map((a: number) => a * Math.PI / 180), id = new Map<number, number>();
        const place = (i: number) => { let [a, b, c] = [(m.verticesX[i] - at[0]) * s[0], (m.verticesY[i] - at[1]) * s[1], (m.verticesZ[i] - at[2]) * s[2]]; [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)]; [a, c] = [a * Math.cos(ry) + c * Math.sin(ry), -a * Math.sin(ry) + c * Math.cos(ry)]; [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)]; return [a + to[0], b + to[1], c + to[2]].map(Math.round); };
        // Every face of one bone instead, where the parts have grown together; `not` leaves colours ("hue/sat") out, `box` keeps what lies inside.
        if (one.only) { const o = one.only, faces: number[] = []; for (let f = 0; f < m.faceCount; f++) { const v = [m.indices1[f], m.indices2[f], m.indices3[f]], c = m.faceColors[f]; if (!v.every((i: number) => o.bones.includes(m.vertexSkins[i])) || (o.not ?? []).includes(`${c >> 10}/${c >> 7 & 7}`)) continue; if (o.box && !v.every((i: number) => [m.verticesX[i], m.verticesY[i], m.verticesZ[i]].every((q, k) => q >= o.box[k][0] && q <= o.box[k][1]))) continue; faces.push(f); } chosen.push({ bone: 0, faces, verts: [], box: [], hue: "" }); }
        if (!chosen.some((p) => p.faces.length)) throw new Error(`${job.name}: nothing chosen from ${one.from}`);
        for (const p of chosen) for (const f of p.faces) { const t = [m.indices1[f], m.indices2[f], m.indices3[f]].map((i) => { if (!id.has(i)) { id.set(i, g.v.length); g.v.push(place(i)); g.skin.push(one.label ?? job.label); } return id.get(i)!; }); const c = m.faceColors[f], h = one.tint; g.f.push(s[0] * s[1] * s[2] < 0 ? [t[0], t[2], t[1]] : t); g.colour.push(h ? (h[0] & 63) << 10 | (h[1] & 7) << 7 | Math.max(3, Math.min(120, (c & 127) + h[2])) : c); g.flat.push(m.faceRenderTypes?.[f] === 1 ? 1 : 0); g.alpha.push((m.faceAlphas?.[f] ?? 0) & 255); }
    }
    const bytes = encode(g), back: any = ModelData.decode(new Int8Array(bytes)); if (back.verticesCount !== g.v.length || back.faceCount !== g.f.length || back.verticesX.some((x: number, i: number) => x !== g.v[i][0]) || back.indices3.some((x: number, i: number) => x !== g.f[i][2])) throw new Error(`${job.name} does not read back as written`);
    fs.writeFileSync(path.join(rest[1], `${job.name}.bin`), bytes); console.log(job.name, g.v.length, "points", g.f.length, "faces");
}
