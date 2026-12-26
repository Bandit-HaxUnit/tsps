// Writes what the cache has to dress people with (forge/people): the body kits, and everything that can be worn, with its models,
// head models, own recolours and the colours in them.       cd client && npx tsx scripts/people-wardrobe.ts OUT.json
import fs from "node:fs";
import { getCacheLoaderFactory } from "../rs/cache/loader/CacheLoaderFactory";
import { CacheSystem } from "../rs/cache/CacheSystem";
import { loadCache, loadCacheInfos, loadCacheList } from "./cache/load-util";

const info = loadCacheList(loadCacheInfos()).latest, factory: any = getCacheLoaderFactory(info, CacheSystem.fromFiles(info, loadCache(info).files));
const kits = factory.getIdkTypeLoader(), items = factory.getObjTypeLoader(), models = factory.getModelLoader(), colours: Record<number, [number, number][]> = {};
function look(id: number) {
    if (id < 0 || colours[id]) return; const m = models.getModel(id); if (!m) { colours[id] = []; return; }
    const n = new Map<number, number>(); for (let f = 0; f < m.faceCount; f++) n.set(m.faceColors[f], (n.get(m.faceColors[f]) ?? 0) + 1); colours[id] = [...n].sort((a, b) => b[1] - a[1]);
}
const out: any = { kits: [], items: [], colours };
for (let id = 0; id < kits.getCount(); id++) { const k = kits.load(id); if (!k?.modelIds) continue; k.modelIds.forEach(look); out.kits.push({ id, part: k.bodyPartyId, models: k.modelIds, heads: k.ifModelIds.filter((m: number) => m >= 0), hidden: k.nonSelectable, from: k.recolorFrom, to: k.recolorTo }); }
for (let id = 0; id < items.getCount(); id++) {
    const o = items.load(id); if (!o || o.noteTemplate > 0 || o.placeholderTemplate > 0 || !o.name || o.name === "null" || (o.maleModel < 0 && o.femaleModel < 0)) continue;
    const m = [o.maleModel, o.maleModel1, o.maleModel2].filter((x) => x >= 0), f = [o.femaleModel, o.femaleModel1, o.femaleModel2].filter((x) => x >= 0); [...m, ...f].forEach(look);
    out.items.push({ id, name: o.name, wear: [o.wearPos, o.wearPos2, o.wearPos3], m, f, mh: [o.maleHeadModel, o.maleHeadModel2].filter((x) => x >= 0), fh: [o.femaleHeadModel, o.femaleHeadModel2].filter((x) => x >= 0), from: o.recolorFrom, to: o.recolorTo, tex: Boolean(o.retextureFrom), resize: o.resizeX !== 128 || o.resizeY !== 128 || o.resizeZ !== 128, my: o.maleOffset, fy: o.femaleOffset, xoff: [o.manwearYOff, o.womanwearYOff] });
}
const npcs = factory.getNpcTypeLoader(); out.npcs = [];
for (let id = 0; id < npcs.getCount(); id++) { const n = npcs.load(id); if (!n?.modelIds?.length || !n.name || n.name === "null") continue; if (n.modelIds.length < 14) [...n.modelIds, ...(n.chatheadModelIds ?? [])].forEach(look); out.npcs.push({ id, name: n.name, models: n.modelIds, heads: n.chatheadModelIds, idle: n.idleSeqId, walk: n.walkSeqId, colour: 0, turn: [n.walkBackSeqId, n.walkLeftSeqId, n.walkRightSeqId, n.turnLeftSeqId], from: n.recolorFrom, to: n.recolorTo, scale: [n.widthScale, n.heightScale], size: n.size }); }
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.kits.length, "kits", out.items.length, "items", Object.keys(colours).length, "models");
