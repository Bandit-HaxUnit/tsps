"""What each world hangs in: a slow funnel of light under the floor, clouds of colour and stars round the horizon, and
one great thing in the sky. The three places are 56 tiles apart on the map, so each sky ends in a dark wall half way
(WALLS) that hides its neighbour. A wall faces inward only: a camera outside it looks straight through."""
import math, os
from mathutils import Vector
from kit import *
import arena
from arena import pol
WALLS = {"reliquary": ((1, 0), (0, 1)), "unmade": ((-1, 0),), "heart": ((0, -1),)}      # where a neighbour is
def edge(name, a, far=46.0):
    """How far the sky reaches along a bearing."""
    x, y, _ = pol(a, 1); return min([far] + [27.6 / (x * u + y * v) for u, v in WALLS[name] if x * u + y * v > .01])
SHIFT = {"reliquary": (0, 1), "unmade": (0, 1), "heart": (1, 0)}      # the tile of the pit each stands on; two locs on one tile replace each other
def rig(name, i): p = lambda z: (-SHIFT[name][0], -SHIFT[name][1], z); return Rig(FRAME_MAP_START + 50 + i, {"far": (None, p(0)), "mid": (None, p(0)), "near": (None, p(0)), "sky": (None, p(0))}, faces=2)
INWARD = 1                                                        # winding of the walls
LOOKS = {  # arms, radius, depth at the rim and at the middle; colours from the middle out; clouds; stars
    "reliquary": dict(arms=3, r=27, z=(-10, -23), arm=[(7, 2, 116), (7, 5, 88), (6, 6, 58), (38, 5, 52), (41, 6, 38), (44, 6, 24)], cloud=[(43, 5, 22), (40, 5, 27), (47, 5, 25), (45, 5, 18), (6, 5, 24)], star=[(7, 2, 118), (40, 3, 112), (47, 5, 96)]),
    "unmade": dict(arms=4, r=27, z=(-9, -28), arm=[(56, 2, 120), (55, 6, 90), (54, 7, 58), (52, 7, 42), (49, 7, 30), (48, 6, 18)], cloud=[(50, 5, 22), (54, 6, 26), (48, 6, 17), (57, 6, 22)], star=[(55, 5, 96), (56, 2, 118), (49, 6, 80)]),
    "heart": dict(arms=5, r=25, z=(-8, -20), arm=[(5, 7, 90), (1, 7, 66), (0, 7, 48), (62, 7, 34), (61, 7, 22), (60, 6, 12)], cloud=[(61, 6, 9), (60, 6, 12)], star=[(1, 7, 70), (62, 7, 60)]),
}
def sky(name, i):
    k = LOOKS[name]; m = Model(rig(name, i), 300 + i); u = m.rng.uniform; R = k["r"]; z1, z0 = k["z"]
    height = lambda r: z0 + (z1 - z0) * min(1, r / R) ** .55
    def ribbon(bone, a0, w, lift, colours, alpha, steps=30, wind=4.4, r0=1.6):
        """One arm of the funnel: a band that winds out from the middle, thinning into nothing."""
        for s in range(steps):
            t0, t1 = s / steps, (s + 1) / steps; q = []
            for t, side in ((t0, -1), (t1, -1), (t1, 1), (t0, 1)):
                r = r0 + (R - r0) * t ** 1.35; a = a0 - wind * t ** .7; b = a + side * w * (1 - .55 * t) * (1 + .12 * math.sin(9 * t + a0)); q.append(pol(b, r, height(r) + lift))
            c = colours[min(len(colours) - 1, int(t0 * len(colours)))]; m.face(q, c, both=True, bone=bone, face=1, flat=False, alpha=min(238, int(alpha + (242 - alpha) * t0 ** 2.2)))
    n = k["arms"]
    for j in range(n):
        a = 2 * math.pi * j / n
        ribbon("far", a + .5, .62, -1.2, k["arm"][2:], 170); ribbon("mid", a, .34, -.5, k["arm"][1:], 120); ribbon("near", a + .06, .12, 0, k["arm"], 40)
    for r0, r1, c, al in ((4, 9, k["arm"][3], 176), (9, 15, k["arm"][4], 178), (15, 21, k["arm"][5], 165), (21, 27, k["arm"][5], 205)):   # a dim floor of light between the arms
        if r0 >= R: continue
        for s in range(20): a, b = (2 * math.pi * (s + d) / 20 for d in (0, 1)); r1_ = min(r1, R); m.face([pol(a, r1_, height(r1_) - 2.2), pol(b, r1_, height(r1_) - 2.2), pol(b, r0, height(r0) - 2.2), pol(a, r0, height(r0) - 2.2)], c, both=True, bone="far", face=1, flat=False, alpha=al)
    for r0, r1, c, al in ((0, 1.5, (48, 3, 2), 0), (1.5, 2.0, k["arm"][0], 0), (2.0, 3.0, k["arm"][1], 70), (3.0, 4.6, k["arm"][2], 140)):      # what it all falls into
        for s in range(24):
            a, b = (2 * math.pi * (s + d) / 24 for d in (0, 1)); z = height(2) + .3; m.face(([pol(a, r1, z), pol(b, r1, z), pol(b, r0, z), pol(a, r0, z)] if r0 else [pol(a, r1, z), pol(b, r1, z), (0, 0, z)]), c, both=True, bone="near", face=2, flat=False, alpha=al)
    def gem(p, s, c, bone): m.hull([p + Vector(d) * s for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1.6), (0, 0, -1.6))], c, bone=bone, face=2, flat=False)
    for s in range(150 if name != "heart" else 60):                # sparks carried round in it
        r = R * u(.12, 1) ** .8; gem(Vector(pol(u(0, 6.283), r, height(r) + u(.2, 1.8))), u(.05, .15) * (1 + r / 40), k["star"][s % len(k["star"])], ("near", "mid", "far")[s % 3])
    # clouds and stars round the horizon
    # The dark itself, in bands from the horizon up, so that nothing is plain black.
    tone = k["cloud"][0]; N = 32
    for z0_, z1_, l in ((-40, -26, 4), (-26, -16, 6), (-16, -8, 8), (-8, 0, 8), (0, 8, 6), (8, 17, 5), (17, 30, 3)):
        for s in range(N): a, b = (2 * math.pi * (s + d) / N for d in (0, 1)); ra, rb = edge(name, a), edge(name, b); m.face([pol(a, ra, z0_), pol(b, rb, z0_), pol(b, rb, z1_), pol(a, ra, z1_)][::INWARD], (tone[0], 5, l + s % 2), bone="sky", flat=False)
    if name == "heart": return m
    for s in range(60):
        a = 2 * math.pi * (s + u(-.4, .4)) / 60; r = edge(name, a) - u(1, 4); w, h = u(5, 10), u(2, 6); c = Vector(pol(a, r, u(-10, 17))); x = Vector(pol(a + math.pi / 2, 1)); l = u(-.5, .5)
        q = [c + (x * (w * math.cos(v) * u(.7, 1.1)) + Vector((0, 0, h * math.sin(v) * u(.7, 1.1) + l * w * math.cos(v)))) for v in (2 * math.pi * e / 9 for e in range(9))]
        m.face(q, k["cloud"][s % len(k["cloud"])], both=True, bone="sky", flat=False, alpha=int(u(120, 205)))
    for s in range(150): a = u(0, 6.283); r = edge(name, a) - u(3.5, 7); gem(Vector(pol(a, r, u(-12, 24))), u(.05, .2) * r / 30, k["star"][s % len(k["star"])], "sky")
    if name == "reliquary":                                        # a broken world, still lit from inside
        c = Vector((-25, 18, 10)); up = Vector((.35, -.2, 1)).normalized(); fib = [Vector((math.sqrt(1 - z * z) * math.cos(e * 2.39996), math.sqrt(1 - z * z) * math.sin(e * 2.39996), z)) for e, z in ((e, 1 - 2 * (e + .5) / 120) for e in range(120))]
        m.ball(c, 3.4, (6, 7, 74), 2, bone="sky", face=2, flat=False)
        for lo, hi, gap, off in ((.12, 1.1, 1.3, (0, 0, 0)), (-1.1, -.3, -1.0, (1.1, 0, .2)), (-.22, .04, 0, (-1.6, 0, .3))):
            pts = [p * 6.6 for p in fib if lo < p.dot(up) < hi]; pts += [p * .55 for p in pts]; m.hull([c + p + up * gap + Vector(off) for p in pts], shade(41, 2, 34, 16, 8, 3), bone="sky")
        for s in range(26): a = u(0, 6.28); d = u(6.2, 9); e = up.orthogonal().normalized(); f = up.cross(e); m.rock(c + e * d * math.cos(a) + f * d * math.sin(a) + up * u(-.6, .6), (u(.3, 1.3),) * 3, shade(41, 2, 34, 14, 6, 3), n=9, bone="sky")
    return m
def build(out):
    print("sky"); locs = []
    for i, (name, k) in enumerate(LOOKS.items()):
        m = sky(name, i); m.save(os.path.join(out, "model", f"{name}_sky.bin"), (*SHIFT[name], 0)); locs.append(dict(name=f"{name}_sky", model=f"{name}_sky", place=name, tile=SHIFT[name], anim=f"sundered_{name}_sky"))
        spin = lambda t: {b: {"turn": (0, 256 * t, 0)} for b in ("far", "mid", "near")}
        animation(os.path.join(out, "anim"), m.rig, f"sundered_{name}_sky", 1800 if name != "heart" else 900, 6, spin,
                  light=lambda t: {1: 5 * math.sin(6.283 * t * 4), 2: 10 * math.sin(6.283 * t * 6)})
    return dict(skies=locs)
