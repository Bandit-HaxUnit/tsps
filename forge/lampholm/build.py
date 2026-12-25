"""blender -b -P build.py -- <toolkit> [--part K/N] [--look PREFIX] [--effects] [names...]: models into out/model, the list into
out/pieces.json. --part builds every Nth piece only (build.sh runs the parts side by side); part 0 writes the list."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from lbase import *; import kit as forge, gates, isle; HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index("--") + 2:]; take = lambda flag: args[args.index(flag) + 1] if flag in args else None
look, part = take("--look"), take("--part"); effects = "--effects" in args; args = [a for a in args if a not in (look, part, "--look", "--part", "--effects")]; k, n = map(int, part.split("/")) if part else (0, 1)
OUT = os.path.join(HERE, "out"); os.makedirs(os.path.join(OUT, "model"), exist_ok=True); names = args or ([] if effects else list(PIECES)[k::n]); made, failed = {}, [a for a in args if a not in PIECES]
for name in names:
    if name in failed: continue
    try:
        m = made[name] = PIECES[name]["make"](); m.save(os.path.join(OUT, "model", name + ".bin"), (0, 0, 0))
        if len(m.tris) > 9000: print("HEAVY", name, len(m.tris))
    except Exception: import traceback; traceback.print_exc(); failed.append(name)
if effects or (k == 0 and not args): import lampfx; lampfx.build(OUT, look)
if k == 0: json.dump([{a: b for a, b in p.items() if a != "make"} for p in PIECES.values()], open(os.path.join(OUT, "pieces.json"), "w"), indent=1)
if look:
    for name in made:
        g = made[name].game_verts; big = max(max(abs(v[0]) for v in g) * 2, max(abs(v[2]) for v in g) * 2, max(-v[1] for v in g) - min(-v[1] for v in g)) / 128; mid = (max(-v[1] for v in g) + min(-v[1] for v in g)) / 256
        turn = {f"gate_{q}": a for q, a in gates.RING.items()}.get(name, 0); forge.preview(look + name + "-%d.png", [([made[name]], None, turn - 24)], size=400, ortho=big * 1.25 + .3, look=(0, 0, mid), pitch=74, background=(.05, .06, .12), samples=4); print("faces", name, len(made[name].tris))
print("FAILED:" if failed else "all built", *failed)
