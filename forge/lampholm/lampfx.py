"""What is seen in Lampholm when something happens: going through a gate, coming out of one, and a lamp's blessing."""
from ahouse import S_, C_, Model
from kit import Rig, keyed
import lightfx as L, math
FX = Rig(30718, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
WARM, HOT, DEEP, STAR = (7, 6, 74), (9, 4, 118), (41, 5, 46), (39, 2, 112)
def effect(name, anim, ambient=115):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def spark(c, x, y, z, s, col, bone="core"): c.hull([(x + a * s, y + b * s, z + h * s * 1.7) for a, b, h in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))], col, bone=bone)
@effect("gone", "rise")                                       # through a gate: what is left of you is light
def gone(): c = Model(FX, 1); [spark(c, S_(137.5 * k) * .38, C_(137.5 * k) * .38, .1 + .11 * k, .05 + .02 * (k % 3), [HOT, WARM, STAR][k % 3]) for k in range(18)]; L.ring_(c, .52, .09, .03, WARM, "ring", 18); return c
@effect("come", "burst")                                      # and out of one
def come(): c = Model(FX, 2); [c.tube([((0, 0, 0), r), ((0, 0, h), r)], 10, col, bone="core", alpha=al) for h, r, col, al in ((3.0, .16, HOT, 40), (2.8, .34, WARM, 140))]; L.rays(c, 12, .2, .8, .04, 7, [WARM, HOT], "ring"); return c
@effect("kit", "rise")                                        # what the chest gives you
def kit(): c = Model(FX, 3); [spark(c, S_(60 * k) * .42, C_(60 * k) * .42, .15 + .14 * k, .06, [HOT, STAR][k % 2]) for k in range(12)]; L.ring_(c, .5, .06, .03, HOT, "ring", 18); L.ring_(c, .38, .04, .03, STAR, "ring", 16); return c
def build(out, look=None):
    import json, os; from kit import animation, preview; [os.makedirs(os.path.join(out, d), exist_ok=True) for d in ("anim", "effect")]
    for n in ("rise", "burst"): cycles, hold, pose = L.ANIMS[n]; animation(os.path.join(out, "anim"), FX, "lampholm_fx_" + n, cycles, hold, pose, loop=False)
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=3.2, look=(0, 0, 1), pitch=66, background=(.05, .06, .12), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
    # what stands on the island: a veil that breathes, a flame that is never quite still, stones that drift, and the sky going round
    from lbase import RIG; import isle; S = math.sin; T = 2 * math.pi
    breathe = lambda t: {"veil": {"scale": (128 + 3 * S(T * t), 128 + 4 * S(T * t + 1), 128), "move": (0, 3 * S(T * t), 0)}}
    light = lambda t: {1: 7 * S(T * t * 2), 2: 5 * S(T * t * 3) + 3 * S(T * t * 7)}
    animation(os.path.join(out, "anim"), RIG, "lampholm_gate", 240, 6, breathe, light=light)
    animation(os.path.join(out, "anim"), RIG, "lampholm_drift", 480, 8, lambda t: {"all": {"move": (0, 26 * S(T * t), 0), "turn": (0, 3 * S(T * t), 0)}}, light=light)
    m = isle.make_sky(); turn = lambda t: {b: {"turn": (0, 256 * t, 0)} for b in ("far", "mid", "near")}; animation(os.path.join(out, "anim"), m.rig, "lampholm_sky", 2400, 8, turn, light=lambda t: {1: 5 * S(T * t * 4), 2: 9 * S(T * t * 6)})
