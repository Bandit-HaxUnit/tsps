"""blender -b -P build.py -- <toolkit> [--part K/N] [--look PREFIX] [--effects] [--items] [names...]: models into out/model, the
list into out/pieces.json. --part builds every Nth piece only (build.sh runs the parts side by side); part 0 writes the list."""
import os, sys, json, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "../harrowfield"), os.path.join(HERE, ".."), os.path.join(HERE, "../library"), os.path.join(HERE, "../library/creatures"), os.path.join(HERE, "../sanctevere")]
from fbase import *; import kit as forge
there = lambda m: os.path.exists(os.path.join(HERE, m + ".py"))
for m in ("ftree", "ftown", "fcity", "fwild"):
    if there(m): importlib.import_module(m)
args = sys.argv[sys.argv.index("--") + 2:]; take = lambda flag: args[args.index(flag) + 1] if flag in args else None
look, part = take("--look"), take("--part"); extra = [a for a in args if a in ("--effects", "--items")]; args = [a for a in args if a not in extra and a not in (look, part, "--look", "--part")]; k, n = map(int, part.split("/")) if part else (0, 1)
OUT = os.path.join(HERE, "out"); listing = lambda: json.dump([{a: b for a, b in p.items() if a != "make"} for p in PIECES.values()], open(os.path.join(OUT, "pieces.json"), "w"), indent=1)
if "--list" in args: listing(); sys.exit()
named = [a for a in args if a in PIECES]; names = named or ([] if extra else list(PIECES)[k::n]); made, failed = {}, [a for a in args if a not in PIECES]
for name in names:
    p = PIECES[name]
    try:
        m = made[name] = p["make"](); m.save(os.path.join(OUT, "model", name + ".bin"), (0, 0, p.get("up", 0)))
        if len(m.tris) > 9000: print("HEAVY", name, len(m.tris))
    except Exception: import traceback; traceback.print_exc(); failed.append(name)
if (extra or (k == 0 and not named)):
    if extra != ["--items"] and there("duskfx"): import duskfx; duskfx.build(OUT, look)
    if extra != ["--effects"] and there("fitems"): import fitems; fitems.build(os.path.join(HERE, "../../server/data/models/faelwyn"), look)
if not extra and k == 0: listing()
if look:
    for name in made:
        g = made[name].game_verts; big = max(max(abs(v[0]) for v in g) * 2, max(abs(v[2]) for v in g) * 2, max(-v[1] for v in g) - min(-v[1] for v in g)) / 128; mid = (max(-v[1] for v in g) + min(-v[1] for v in g)) / 256
        forge.preview(look + name + "-%d.png", [([made[name]], None, -32)], size=360, ortho=big * 1.35 + .3, look=(0, 0, mid), pitch=66, background=(.10, .13, .15), samples=4); print("faces", name, len(made[name].tris))
print("FAILED:" if failed else "all built", *failed)
