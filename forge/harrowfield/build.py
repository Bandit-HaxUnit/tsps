"""blender -b -P build.py -- <toolkit> [names|--look OUT.png names...]: models into out/model, the list into out/pieces.json."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, ".."), os.path.join(HERE, "../library")]
from town import *; import kit
args = sys.argv[sys.argv.index("--") + 2:]; look = args[args.index("--look") + 1] if "--look" in args else None; names = [a for a in args if a in PIECES] or ([] if "--effects" in args else list(PIECES)); OUT = os.path.join(HERE, "out"); made = {}; failed = []
for n in names:
    p = PIECES[n]
    try: m = made[n] = p["make"](); m.save(os.path.join(OUT, "model", n + ".bin"), (0, 0, p.get("up", 0))); p["faces"] = len(m.tris)
    except Exception: import traceback; traceback.print_exc(); failed.append(n)
if "windmill" in made: animation(os.path.join(OUT, "anim"), SAILS, "harrowfield_sails", 640, 8, lambda t: {"hub": {"turn": (0, 0, 256 * t)}})
if not any(a in PIECES for a in args):
    import effects
    for n, (rig_, cycles, hold, pose, loop) in effects.ANIMS_.items(): animation(os.path.join(OUT, "anim"), rig_, "harrowfield_" + n, cycles, hold, pose, loop=loop)
    for n, e in effects.EFFECTS.items(): m = e["make"](); m.save(os.path.join(OUT, "effect", n + ".bin")); look and kit.preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=300, ortho=4 if n in ("awaken", "mend") else 1.6, look=(0, 0, .3), pitch=55, background=(.12, .13, .10), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in effects.EFFECTS.values()], open(os.path.join(OUT, "effects.json"), "w"), indent=1)
if names == list(PIECES): json.dump([{k: v for k, v in p.items() if k != "make"} for p in PIECES.values()], open(os.path.join(OUT, "pieces.json"), "w"), indent=1)
if look:
    for n in names:
        if n in made: g = made[n].game_verts; big = max(max(abs(v[0]) for v in g) * 2, max(abs(v[2]) for v in g) * 2, max(-v[1] for v in g)) / 128; kit.preview(look + n + "-%d.png", [([made[n]], None, -30)], size=300, ortho=big * 1.5 + .3, look=(0, 0, max(-v[1] for v in g) / 256 - PIECES[n].get("up", 0) * 0), pitch=62, background=(.12, .13, .10), samples=4)
print("FAILED:" if failed else "all built", *failed)
