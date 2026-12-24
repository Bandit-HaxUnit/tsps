"""blender -b -P build.py -- <toolkit> [--part K/N] [--look PREFIX] [names...]: models into out/model, the list into out/pieces.json.
--part builds every Nth piece only (build.sh runs the parts side by side); the list is written by part 0."""
import os, sys, json, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "../harrowfield"), os.path.join(HERE, ".."), os.path.join(HERE, "../library"), os.path.join(HERE, "../library/creatures")]
from yhouse import *; import kit
for m in ("ytown", "ywild", "yrooms"):
    if os.path.exists(os.path.join(HERE, m + ".py")): importlib.import_module(m)
args = sys.argv[sys.argv.index("--") + 2:]; take = lambda flag: args[args.index(flag) + 1] if flag in args else None
look, part = take("--look"), take("--part"); extra = [a for a in args if a in ("--effects", "--items")]; args = [a for a in args if a not in extra and a not in (look, part, "--look", "--part")]; k, n = map(int, part.split("/")) if part else (0, 1)
if "--list" in args: json.dump([{a: b for a, b in p.items() if a != "make"} for p in PIECES.values()], open(os.path.join(HERE, "out/pieces.json"), "w"), indent=1); sys.exit()
named = [a for a in args if a in PIECES]; names = named or ([] if extra else list(PIECES)[k::n]); OUT = os.path.join(HERE, "out"); made, failed = {}, [a for a in args if a not in PIECES]
for name in names:
    p = PIECES[name]
    try:
        m = made[name] = p["make"](); m.save(os.path.join(OUT, "model", name + ".bin"), (0, 0, p.get("up", 0))); faces = len(m.tris)
        if faces > 9000: print("HEAVY", name, faces)
    except Exception: import traceback; traceback.print_exc(); failed.append(name)
if k == 0 and not extra and "MACH" in dir(sys.modules.get("yrooms")):
    M = sys.modules["yrooms"].MACH; saw = lambda t: 0 if t < .5 else (1 if .55 < t < .62 else (t - .5) / .05 if t < .56 else max(0, 1 - (t - .62) / .3))
    kit.animation(os.path.join(OUT, "anim"), M, "yulemourne_machine", 240, 5, lambda t: {"wheel": {"turn": (0, 0, 256 * t)}, "wheel2": {"turn": (0, 0, -(256 * t * 2 % 256))}, "table": {"turn": (0, 256 * t, 0)}, "belt": {"move": (.95 * 2 * 128 * t % 243, 0, 0)}, "press": {"move": (0, .62 * 128 * saw(t), 0)}})
if (extra or (k == 0 and not named)) and os.path.exists(os.path.join(HERE, "yulefx.py")):
    import yulefx, yuleitems
    if extra != ["--items"]: yulefx.build(OUT, look)
    if extra != ["--effects"]: yuleitems.build(os.path.join(HERE, "../../server/data/models/yulemourne"), look)
if not named and not extra and k == 0: json.dump([{a: b for a, b in p.items() if a != "make"} for p in PIECES.values()], open(os.path.join(OUT, "pieces.json"), "w"), indent=1)
if look:
    for name in made: g = made[name].game_verts; big = max(max(abs(v[0]) for v in g) * 2, max(abs(v[2]) for v in g) * 2, max(-v[1] for v in g) - min(-v[1] for v in g)) / 128; mid = (max(-v[1] for v in g) + min(-v[1] for v in g)) / 256; kit.preview(look + name + "-%d.png", [([made[name]], None, -32)], size=360, ortho=big * 1.35 + .3, look=(0, 0, mid), pitch=66, background=(.10, .14, .22), samples=4); print("faces", name, len(made[name].tris))
print("FAILED:" if failed else "all built", *failed)
