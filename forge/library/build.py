"""Builds the creature library into out/: models, animations, and what the gallery shows.
    blender -b --python-exit-code 1 -P forge/library/build.py -- <toolkit>/asset-process [names or themes...]
Without names it builds everything. Numbers once given to a creature or a skeleton (ids.json) never change.
"""
import sys, os, json, importlib, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.dirname(HERE), HERE, os.path.join(HERE, "creatures")]; sys.dont_write_bytecode = True
import kit, rigs
from catalogue import LIBRARY
OUT, IDS = os.path.join(HERE, "out"), os.path.join(HERE, "ids.json"); want = set(sys.argv[sys.argv.index("--") + 2:])
ids = json.load(open(IDS)) if os.path.exists(IDS) else {"creatures": {}, "builds": {}}
class Bind(dict): pass
def number(table, name): return ids[table].setdefault(name, 1 + max(ids[table].values(), default=-1))
make_rig = rigs.rig
def rig(name, plan, **size):
    fresh = name not in rigs.RIGS; b = make_rig(name, plan, **size)
    if fresh: b.bind(kit.FRAME_MAP_START + 500 + number("builds", name))
    return b
rigs.rig = rig
for f in sorted(os.listdir(os.path.join(HERE, "creatures"))):
    if f.endswith(".py"): importlib.import_module(f[:-3])
def frames(folder, count, slots):
    """What the game reads back from the written files: per frame the slots that do something."""
    rest = {kit.SCALE: 128}; out = []
    for k in range(count):
        d = open(os.path.join(folder, "frames", f"0-{k}.dat"), "rb").read(); n = d[2]; flags = d[3:3 + n]; p = 3 + n; rows = []
        for i, fl in enumerate(flags):
            v = [rest.get(slots[i][0], 0)] * 3
            for a in range(3):
                if fl >> a & 1:
                    if d[p] < 128: v[a] = d[p] - 64; p += 1
                    else: v[a] = int.from_bytes(d[p:p + 2], "big") - 49152; p += 2
            if fl: rows.append([i, *v])
        out.append(rows)
    return out
game = lambda p: (p[0] * 128, -p[2] * 128, p[1] * 128)     # tiles to the game's units and axes
write_json = lambda path, data: (os.makedirs(os.path.dirname(path), exist_ok=True), json.dump(data, open(path, "w"), separators=(",", ":")))
path = os.path.join(OUT, "library.json"); listed = json.load(open(path)) if os.path.exists(path) else {}
chosen = [c for c in LIBRARY.values() if not want or want & {c["key"], c["theme"], c["build"].name}]; done = set()
def save(): write_json(path, {k: listed[k] for k in LIBRARY if k in listed}); json.dump(ids, open(IDS, "w"), indent=1)
failed = []; looks = []
def head(key, b, v, grow=2.35):
    """The head on its own, as large as the game's own chatheads, for when it talks. Its label moves with nothing."""
    from kit import native_codec, write
    labels = {b.rig.label[n] for n in ("head", "jaw")}; x0, y0, z0 = game(b.at("head")); keep = [k for k, f in enumerate(v["faces"]) if all(v["labels"][i] in labels for i in f)]; index = {}; verts = []
    for k in keep:
        for i in v["faces"][k]:
            if i not in index: index[i] = len(verts); p = v["vertices"][i]; verts.append((round((p[0] - x0) * grow), round((p[1] - y0) * grow) + 34, round((p[2] - z0) * grow)))
    g = dict(vertices=verts, faces=[tuple(index[i] for i in v["faces"][k]) for k in keep], colors=[v["colors"][k] for k in keep], priority=4, vertex_skins=[250] * len(verts))
    if any(v["flat"]): g["render_types"] = [v["flat"][k] for k in keep]
    write(os.path.join(OUT, "head", key + ".bin"), native_codec.model(g)); print("   head", len(keep), "f", [(min(p[a] for p in verts), max(p[a] for p in verts)) for a in range(3)])
def make(c):
    t = time.time(); m = c["make"](); m.body = c["build"]; looks.append((c["key"], m, c["size"])) if os.environ.get("LOOK") else None; m.save(os.path.join(OUT, "model", c["key"] + ".bin")); b = c["build"]; v = m.out
    if b.name in ("gaunt", "ringknight", "hierarch", "azrekhan", "elf", "elflord"): head(c["key"], b, v)
    write_json(os.path.join(OUT, "view", c["key"] + ".json"), dict(v=[x for p in v["vertices"] for x in p], f=[x for p in v["faces"] for x in p], c=v["colors"], flat=v["flat"], l=v["labels"]))
    if b.name not in done:
        done.add(b.name); view = {}
        for n, a in b.anims().items():
            name = f"library_{b.name}_{n}"; kit.animation(os.path.join(OUT, "anim"), b.rig, name, **a); count = max(1, round(a["cycles"] / a["hold"])); view[n] = dict(hold=a["hold"], loop=a["loop"], frames=frames(os.path.join(OUT, "anim", name), count, b.rig.slots))
        write_json(os.path.join(OUT, "view", "build-" + b.name + ".json"), dict(slots=[[t, l] for t, l in b.rig.slots], anims=view))
    xs = v["vertices"]; row = {k: x for k, x in c.items() if k not in ("make", "build")}
    listed[c["key"]] = dict(row, build=b.name, id=number("creatures", c["key"]), faces=len(v["faces"]), colours=len(set(v["colors"])), height=-min(p[1] for p in xs), anims=[*b.anims()], head=[round(x) for x in game(b.at("head" if "head" in b.bones else "root"))])
    print(f"{c['key']:22} {len(xs):5} v {len(v['faces']):5} f {len(set(v['colors'])):3} colours {time.time() - t:5.1f} s", flush=True)
    save()
def tidy():
    """Blender keeps what nobody uses any more: a whole library of it is many gigabytes."""
    import bpy, gc; gc.collect(); [bpy.data.meshes.remove(me) for me in [*bpy.data.meshes] if not me.users]
for c in chosen:                                              # one that fails doesn't stop the others
    try: make(c); tidy()
    except Exception as e: import traceback; failed.append(c["key"]); traceback.print_exc()
if os.environ.get("LOOK"):                                    # LOOK=folder: a front and a side picture of each
    from types import SimpleNamespace
    whole = lambda m: SimpleNamespace(rig=None, skins=None, game_verts=m.out["vertices"], tris=[(tuple(f), (k >> 10 & 63, k >> 7 & 7, k & 127), None, None) for f, k in zip(m.out["faces"], m.out["colors"])])
    for key, m, _ in [(k, whole(m), z) for k, m, z in looks]: big = -min(v[1] for v in m.game_verts) / 128; wide = max(big, max(v[2] for v in m.game_verts) / 64); kit.preview(os.path.join(os.environ["LOOK"], key + "-%d.png"), [([m], None, -28), ([m], None, 205)], size=360, ortho=wide * 1.25, look=(0, 0, big / 2), pitch=74, background=(.2, .21, .18), samples=4)
if failed: print("FAILED:", *failed); sys.exit(1)
