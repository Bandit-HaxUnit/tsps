// Draws people as the client's own code makes them (merge, recolour, light, animate): a sheet of pictures without starting anything.
//   cd client && npx tsx scripts/people-look.ts LIST.json OUT.png [columns] [height in pixels]
// LIST: [{ label, models, from, to, seq, frame, yaw, scale: [w, h], head: true, ambient, contrast }]
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { getCacheLoaderFactory } from "../rs/cache/loader/CacheLoaderFactory";
import { CacheSystem } from "../rs/cache/CacheSystem";
import { NpcModelLoader } from "../rs/config/npctype/NpcModelLoader";
import { NpcType } from "../rs/config/npctype/NpcType";
import { ModelData } from "../rs/model/ModelData";
import { HSL_RGB_MAP } from "../rs/util/ColorUtil";
import { loadCache, loadCacheInfos, loadCacheList } from "./cache/load-util";

const [listFile, outFile, columns = "8", tall = "260"] = process.argv.slice(2), list = JSON.parse(fs.readFileSync(listFile, "utf8"));
const info = loadCacheList(loadCacheInfos()).latest, factory: any = getCacheLoaderFactory(info, CacheSystem.fromFiles(info, loadCache(info).files)), raw = factory.getModelLoader();
const root = path.resolve(__dirname, "../../server/data"), assets = new Map<number, string>(JSON.parse(fs.readFileSync(path.join(root, "definitions/custom-definitions.json"), "utf8")).assets.filter((a: any) => a.kind === "model").map((a: any) => [a.id, a.file]));
const files: Record<string, string> = {}; for (const e of list) Object.assign(files, e.files ?? {});
const models: any = { missCount: 0, getModel: (id: number) => { const own = files[id] ?? (assets.has(id) ? path.join(root, "assets", assets.get(id)!) : null); return own ? ModelData.decode(new Int8Array(fs.readFileSync(own))) : raw.getModel(id); } };
const loader = new NpcModelLoader({} as any, models, factory.getTextureLoader(), factory.getSeqTypeLoader(), factory.getSeqFrameLoader(), factory.getSkeletalSeqLoader(), {} as any, 1);
const C = Number(columns), H = Number(tall), W = Math.round(H * .74), rows = Math.ceil(list.length / C), px = new Uint8Array(C * W * rows * H * 3).fill(92), depth = new Float32Array(C * W * rows * H).fill(1e9), wide = C * W;
const rgb = (hsl: number) => { const v = HSL_RGB_MAP[hsl & 0xffff]; return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
list.forEach((e: any, n: number) => {
    const t: any = new NpcType(1000 + n, info); Object.assign(t, { modelIds: e.models, recolorFrom: e.from, recolorTo: e.to, ambient: e.ambient ?? 0, contrast: e.contrast ?? 0, widthScale: e.scale?.[0] ?? 128, heightScale: e.scale?.[1] ?? 128 });
    let m: any; try { m = loader.getModel(t, e.seq ?? -1, e.frame ?? -1); } catch (error) { console.log(e.label, String(error)); } if (!m) { console.log("nothing for", e.label); return; }
    const yaw = (e.yaw ?? 20) * Math.PI / 180, pitch = (e.pitch ?? 8) * Math.PI / 180, X: number[] = [], Y: number[] = [], Z: number[] = [];
    for (let i = 0; i < m.verticesX.length; i++) { const x = m.verticesX[i], y = m.verticesY[i], z = m.verticesZ[i], a = x * Math.cos(yaw) + z * Math.sin(yaw), b = -x * Math.sin(yaw) + z * Math.cos(yaw); X.push(a); Y.push(y * Math.cos(pitch) + b * Math.sin(pitch)); Z.push(b * Math.cos(pitch) - y * Math.sin(pitch)); }
    let k = H / (e.tall ?? 250), ox = (n % C + .5) * W, oy = Math.floor(n / C) * H + H * .93; if (e.head) { const lo = Math.min(...Y.slice(0, m.usedVertexCount || Y.length)), hi = Math.max(...Y.slice(0, m.usedVertexCount || Y.length)); k = H * .85 / Math.max(1, hi - lo); oy = Math.floor(n / C) * H + H * .93 - hi * k; }
    for (let f = 0; f < m.faceCount; f++) {
        if (m.faceColors3[f] === -2 || (m.faceAlphas && (m.faceAlphas[f] & 255) > 250)) continue; const v = [m.indices1[f], m.indices2[f], m.indices3[f]], P = v.map((i) => [ox + X[i] * k, oy + Y[i] * k, Z[i]]), tex = m.faceTextures && m.faceTextures[f] !== -1;
        const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]); if (area >= 0) continue;
        const flat = m.faceColors3[f] === -1, cs = [m.faceColors1[f], flat ? m.faceColors1[f] : m.faceColors2[f], flat ? m.faceColors1[f] : m.faceColors3[f]].map((c) => tex ? [c * 1.6, c * 1.5, c * 1.4].map((q) => Math.min(255, q)) : rgb(c)), bias = (m.faceRenderPriorities?.[f] ?? 0) * .35;
        const x0 = Math.max((n % C) * W, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), x1 = Math.min((n % C + 1) * W - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0]))), y0 = Math.max(Math.floor(n / C) * H, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), y1 = Math.min((Math.floor(n / C) + 1) * H - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const w0 = ((P[1][0] - x) * (P[2][1] - y) - (P[1][1] - y) * (P[2][0] - x)) / area, w1 = ((P[2][0] - x) * (P[0][1] - y) - (P[2][1] - y) * (P[0][0] - x)) / area, w2 = 1 - w0 - w1; if (w0 < -.001 || w1 < -.001 || w2 < -.001) continue;
            const z = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2] - bias, o = y * wide + x; if (z >= depth[o]) continue; depth[o] = z; for (let c = 0; c < 3; c++) px[o * 3 + c] = w0 * cs[0][c] + w1 * cs[1][c] + w2 * cs[2][c];
        }
    }
});
const HH = rows * H, body = Buffer.alloc(HH * (wide * 3 + 1)); for (let y = 0; y < HH; y++) Buffer.from(px.buffer, y * wide * 3, wide * 3).copy(body, y * (wide * 3 + 1) + 1);
const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = (b: Buffer) => { let c = ~0; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (type: string, data: Buffer) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(wide, 0); head.writeUInt32BE(HH, 4); head.set([8, 2, 0, 0, 0], 8);
fs.writeFileSync(outFile, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(body)), chunk("IEND", Buffer.alloc(0))])); console.log(outFile, wide, HH, list.map((e: any, n: number) => `${n % C === 0 ? "\n" : ""}${e.label}`).join(" | "));
