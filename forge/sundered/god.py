"""The Sundered God: its body in detachable pieces (base, right hand, left hand, crown), its animations, and the
living shards those pieces become. Run by build.py inside Blender."""
import math
from mathutils import Matrix, Vector, Euler
from kit import *
PORC, PORC_LO, GOLD = shade(7, 1, 84, 14, 5, 6), shade(6, 1, 60, 12, 4, 6), shade(6, 6, 46, 10, 4, 5)
GLOW, HOT, DARK, SEAM = (47, 7, 62), (48, 5, 88), (48, 3, 5), (47, 6, 40)
def void_colour(c):
    """The same body in the other world: porcelain is obsidian, gold is magenta, its light burns white."""
    h, s, l = c
    if s == 1: return (49, 3, max(5, round(l * .24)))
    if h == 6: return (54, 7, min(80, l + 8))
    if c == GLOW: return (55, 5, 92)
    if c == HOT: return (56, 3, 116)
    if c == SEAM: return (54, 7, 52)
    return (52, 5, 12)
FINGERS = [(-.46, .60), (-.16, .70), (.16, .68), (.45, .56)]
def finger_bones(p, side, place):
    b = {}; at = lambda v: tuple(place @ Vector(v))
    for i, (x, l) in enumerate(FINGERS): b[f"{p}f{i}a"] = (p, at((x, 0, -.5))); b[f"{p}f{i}b"] = (f"{p}f{i}a", at((x * 1.15, -.12, -.5 - l)))
    b[f"{p}ta"] = (p, at((-side * .55, -.05, -.05))); b[f"{p}tb"] = (f"{p}ta", at((-side * 1.0, -.18, -.45))); return b
def hand(m, p, side, place):
    """A giant hand. Local frame: fingers hang down (-z), the palm faces -y. side: -1 its right hand, 1 its left."""
    start = len(m.parts)
    m.rock((0, .02, 0), (1.25, .46, 1.12), PORC, n=22, square=.5, rough=.08, bone=p)
    m.rock((0, .2, .1), (.9, .3, .8), GOLD, n=14, square=.5, bone=p)
    m.rock((0, -.2, -.05), (.62, .14, .55), GLOW, n=12, bone=p, face=2)
    m.tube([((0, 0, .5), .34), ((0, 0, .72), .42), ((0, .02, .95), .3)], 7, GOLD, bone=p)
    for i, (x, l) in enumerate(FINGERS):
        a, b = Vector((x, 0, -.5)), Vector((x * 1.15, -.12, -.5 - l)); c = b + Vector((x * .06, -.3, -l * .85))
        m.ball(a, .15, GLOW, 1, bone=f"{p}f{i}a", face=2); m.ball(b, .125, GLOW, 1, bone=f"{p}f{i}b", face=2)
        m.tube([(a.lerp(b, .1), .13), (a.lerp(b, .35), .19), (a.lerp(b, .9), .14)], 6, PORC, bone=f"{p}f{i}a")
        m.tube([(b.lerp(c, .06), .12), (b.lerp(c, .3), .165), (c, 0)], 6, PORC_LO, bone=f"{p}f{i}b")
        m.rock(a.lerp(b, .5) + Vector((0, .15, 0)), (.2, .14, .3), GOLD, n=10, bone=f"{p}f{i}a")
    a, b = Vector((-side * .55, -.05, -.05)), Vector((-side * 1.0, -.18, -.45)); c = b + Vector((-side * .02, -.3, -.5))
    m.ball(a, .15, GLOW, 1, bone=f"{p}ta", face=2)
    m.tube([(a.lerp(b, .1), .15), (a.lerp(b, .4), .2), (b, .15)], 6, PORC, bone=f"{p}ta"); m.tube([(b.lerp(c, .05), .13), (b.lerp(c, .3), .17), (c, 0)], 6, PORC_LO, bone=f"{p}tb")
    for part in m.parts[start:]: part[1].transform(place)
def shell(m, bone, az, el, r0, r1, colour, centre, size=(1, 1, 1), n=3, **k):
    pts = []
    for r in (r0, r1):
        for i in range(n):
            for j in range(n):
                a, e = (math.radians(v[0] + (v[1] - v[0]) * t / (n - 1)) for v, t in ((az, i), (el, j)))
                pts.append((centre[0] + size[0] * r * math.cos(e) * math.sin(a), centre[1] - size[1] * r * math.cos(e) * math.cos(a), centre[2] + size[2] * r * math.sin(e)))
    m.hull(pts, colour, bone=bone, **k)

PLACE = {s: Matrix.Translation((s * 3.7, -1.5, 2.9)) @ Euler((math.radians(-24), 0, math.radians(s * -14))).to_matrix().to_4x4() for s in (-1, 1)}
BONES = {"root": (None, (0, 0, 3.1)), "core": ("root", (0, 0, 3.1)), "disk": ("root", (0, 0, 3.0)), "torso": ("root", (0, 0, 2.6)),
    "pFR": ("torso", (-.7, -.7, 3.1)), "pFL": ("torso", (.7, -.7, 3.1)), "pBR": ("torso", (-.7, .7, 3.1)), "pBL": ("torso", (.7, .7, 3.1)),
    "head": ("torso", (0, 0, 4.5)), "mR": ("head", (-.2, -.5, 5.3)), "mL": ("head", (.2, -.5, 5.3)), "crown": ("head", (0, .45, 5.6)),
    "t1": ("root", (0, 0, 2.0)), "t2": ("t1", (0, .1, 1.35)), "t3": ("t2", (0, .22, .7)), "t4": ("t3", (0, .26, .05)), "t5": ("t4", (0, .18, -.6)),
    "yoke": ("root", (0, 0, 3.6)), "sR": ("yoke", (-1.9, 0, 4.2)), "sL": ("yoke", (1.9, 0, 4.2)), "aR": ("yoke", (-3.0, -.6, 3.7)), "aL": ("yoke", (3.0, -.6, 3.7)),
    "hR": ("yoke", tuple(PLACE[-1] @ Vector((0, 0, .6)))), "hL": ("yoke", tuple(PLACE[1] @ Vector((0, 0, .6))))}
BONES.update(finger_bones("hR", -1, PLACE[-1])); BONES.update(finger_bones("hL", 1, PLACE[1]))
RIG = Rig(FRAME_MAP_START + 1, BONES, faces=2)

def base():
    m = Model(RIG, 11); c = (0, 0, 3.1)
    m.ball(c, .72, DARK, 2, flat=False, bone="core"); m.ball((0, 0, 3.1), .8, GLOW, 1, squash=(1, 1, .16), bone="core", face=2)
    for k in range(3):
        a = k * 2.1; m.tube([((0, 0, 3.1), .1), ((.95 * math.cos(a), .95 * math.sin(a), 3.1 + .5 * math.sin(k * 2)), 0)], 4, HOT, bone="core", face=2)
    for k in range(16):                                       # the accretion disk
        a = 2 * math.pi * k / 16; r = 1.95 + .22 * (k % 2); p = Vector((r * math.cos(a), r * math.sin(a), 3.0)); q = Vector((-math.sin(a), math.cos(a), 0))
        m.tube([(p - q * .34, 0), (p, .12 + .05 * (k % 3 == 0)), (p + q * .34, 0)], 4, (GLOW, SEAM, GOLD, SEAM)[k % 4], squash=.6, bone="disk", face=2 if k % 4 != 2 else 1)
    for n, az in (("pFR", (-82, -9)), ("pFL", (9, 82)), ("pBR", (-172, -98)), ("pBL", (98, 172))):
        shell(m, n, az, (4, 62), 1.0, 1.22, PORC, c, (1.15, .92, 1.15)); shell(m, n, az, (-52, -2), .95, 1.14, PORC_LO, c, (1.05, .9, 1.15))
        mid = sum(az) / 2; shell(m, n, (mid - 22, mid + 22), (-6, 8), 1.1, 1.32, GOLD, c, (1.15, .92, 1.15), 2)
    shell(m, "torso", (-60, 60), (66, 88), 1.1, 1.3, GOLD, c, (1.1, .9, 1.1)); m.tube([((0, .1, 4.3), .3), ((0, -.02, 4.75), .2)], 7, SEAM, bone="torso", face=2)
    # the head: darkness behind a mask in two halves
    m.ball((0, -.18, 5.3), .5, DARK, 2, squash=(1, .9, 1.35), flat=False, bone="head"); m.ball((0, -.42, 5.25), .3, GLOW, 1, squash=(.8, .7, 1.7), bone="head", face=2)
    for s, n in ((-1, "mR"), (1, "mL")):
        f = [(.05, -.80, 6.32), (.42, -.62, 6.22), (.72, -.38, 5.72), (.66, -.42, 5.2), (.42, -.66, 4.62), (.09, -.86, 4.18), (.05, -1.0, 5.1), (.05, -.92, 5.7), (.4, -.80, 5.5), (.36, -.82, 5.1)]
        m.hull([(s * x, y, z) for x, y, z in f] + [(s * x * .96, y + .22, z) for x, y, z in f[:6]], PORC, bone=n)
        m.hull([(s * x, y, z) for x, y, z in ((.14, -1.0, 5.36), (.52, -.80, 5.62), (.56, -.70, 5.48), (.2, -.98, 5.28), (.14, -.8, 5.36), (.54, -.6, 5.54))], HOT, bone=n, face=2)   # eye
        m.hull([(s * x, y, z) for x, y, z in ((.1, -.99, 5.5), (.62, -.76, 5.86), (.64, -.62, 5.74), (.12, -.94, 5.42), (.3, -.6, 5.7))], GOLD, bone=n)                                # brow
        m.tube([((s * .33, -.86, 5.2), .035), ((s * .36, -.82, 4.95), .05), ((s * .3, -.80, 4.66), 0)], 4, GLOW, bone=n, face=2)                                                        # a tear
        m.tube([((s * .4, -.5, 6.1), .14), ((s * .62, -.42, 6.6), .1), ((s * .58, -.3, 7.15), 0)], 5, GOLD, bone=n); m.tube([((s * .64, -.3, 5.7), .11), ((s * 1.0, -.15, 6.05), .07), ((s * 1.12, -.05, 6.5), 0)], 5, GOLD, bone=n)
    # a spine that hangs into the pit
    for i, (n, r) in enumerate((("t1", .56), ("t2", .47), ("t3", .4), ("t4", .32), ("t5", .24))):
        p = Vector(BONES[n][1]); m.rock(p, (r * 1.7, r * 1.5, .46), PORC_LO if i % 2 else PORC, n=14, bone=n); m.ball(p - Vector((0, 0, .33)), r * .42, GLOW, 1, bone=n, face=2)
        for s in (-1, 1): m.tube([(p + Vector((s * r * .6, 0, 0)), .12), (p + Vector((s * r * 1.5, .1, .06)), .08), (p + Vector((s * r * 2.0, -.12, -.3)), 0)], 5, GOLD, bone=n)
    m.tube([((0, .12, -.9), .16), ((0, 0, -1.9), 0)], 5, PORC, bone="t5")
    for s, n in ((-1, "sR"), (1, "sL")):
        at = (s * 1.9, 0, 4.15); shell(m, n, (s * 10, s * 170), (0, 78), .5, .78, PORC, at, (1.1, 1.1, 1)); m.ball((s * 1.8, 0, 4.0), .34, GLOW, 1, bone=n, face=2)
        for k, (x, y, z) in enumerate(((2.35, -.3, 5.55), (2.75, .1, 5.2), (2.3, .5, 5.35))): m.tube([((s * 2.1, y * .6, 4.55), .17), ((s * (x + 2.1) / 2, y * .9, (z + 4.6) / 2), .12), ((s * x, y, z), 0)], 5, GOLD if k == 1 else PORC, bone=n)
    return m
def arm(s, n, h):
    m = Model(RIG, 20 + s); a = Vector((s * 2.3, -.1, 4.0)); b = Vector(BONES[h][1])
    for t, r in ((.22, .3), (.5, .36), (.8, .27)):
        p = a.lerp(b, t); d = (b - a).normalized(); m.tube([(p - d * .42, 0), (p - d * .1, r), (p + d * .16, r * .85), (p + d * .5, 0)], 6, PORC if t != .5 else GOLD, bone=n)
    for t in (.06, .36, .65, .95): m.ball(a.lerp(b, t), .1, GLOW, 1, bone=n, face=2)
    hand(m, h, s, PLACE[s]); return m
def crown_parts(m, bone, c, r=1.3):
    """A halo of ten blades, five long and five short: it looks the same after a fifth of a turn."""
    for k in range(20):
        a, b = (2 * math.pi * (k + d) / 20 for d in (.06, .94)); p = [Vector(c) + Vector((q * math.cos(t), y, q * math.sin(t))) for t in (a, b) for q in (r * .9, r * 1.04) for y in (-.07, .07)]
        m.hull(p, GOLD, bone=bone)
    for k in range(10):
        a = math.pi / 2 + 2 * math.pi * k / 10; d = Vector((math.cos(a), 0, math.sin(a))); l = 1.15 if k % 2 == 0 else .55; o = Vector(c)
        m.tube([(o + d * r * .95, .09), (o + d * (r + .28), .17), (o + d * (r + l), 0)], 4, PORC if k % 2 == 0 else GOLD, squash=.5, bone=bone)
        m.ball(o + d * r * .74, .085, HOT, 1, bone=bone, face=2)
def crown(): m = Model(RIG, 31); crown_parts(m, "crown", BONES["crown"][1]); return m

# ---------------------------------------------------------------- animations
S = lambda t, lag=0, k=1: math.sin(2 * math.pi * (k * t - lag))
def curl(p, a, b=None, thumb=None):
    b = a if b is None else b; o = {f"{p}f{i}{j}": {"turn": (-v, 0, 0)} for i in range(4) for j, v in (("a", a), ("b", b))}
    o[f"{p}ta"] = {"turn": (-(thumb if thumb is not None else a), 0, 0)}; return o
def splay(p, a): return {f"{p}f{i}a": {"turn": (0, 0, v * a)} for i, v in enumerate((-1.5, -.5, .5, 1.5))}
def drift(t, amp=1.0):
    """What never stops: it floats, its spine coils, its crown and disk turn."""
    o = {"root": {"move": (0, -15 * amp * S(t), 0)}, "torso": {"turn": (1.5 * S(t, .1), 2 * S(t, .3), 0)}, "head": {"turn": (-3 * S(t, .2), 8 * S(t, .35), 3 * S(t, .1))},
         "crown": {"turn": (0, 0, 51.2 * t)}, "disk": {"turn": (5, 64 * t, 3)}, "core": {"scale": (128 + 7 * S(t, 0, 2),) * 3}}
    for i in range(1, 6): o[f"t{i}"] = {"turn": (3.2 * S(t, .1 * i), 0, 4 * S(t, .5 + .11 * i))}
    for s, n in ((1, "R"), (-1, "L")):
        o["s" + n] = {"move": (0, -5 * S(t, .15), 0)}; o["a" + n] = {"move": (0, -13 * S(t, .25 + .1 * s), 0), "turn": (0, 0, 0)}
        o["h" + n] = {"move": (0, -22 * S(t, .3 + .1 * s), 0), "turn": (3 * S(t, .4), 0, s * 3 * S(t, .2))}
        for i in range(4):
            for j in "ab": o[f"h{n}f{i}{j}"] = {"turn": (-6 - 10 * S(t, .4 + .09 * i), 0, 0)}
    for n in ("mR", "mL"): o[n] = {"move": ((-1 if n == "mR" else 1) * (2 + 2 * S(t, .4)), 0, 0)}
    return o
rest = drift(0)
REST = {}
def over(keys, amp=1.0, drift_scale=1.0):
    k = keyed(keys); return lambda t: layered(drift(t * drift_scale if drift_scale != 1 else t, amp), k(t))
def pulse(base, peak, at, width=.12): return lambda t: {2: base + peak * math.exp(-((t - at) / width) ** 2)}
PIECES = {"pFR": (-1, -.8, .1), "pFL": (1, -.8, .1), "pBR": (-1, .9, .2), "pBL": (1, .9, .2), "mR": (-1.2, -1, 1.0), "mL": (1.2, -1, 1.0), "sR": (-1.6, .5, .5), "sL": (1.6, .5, .5),
          "aR": (-1.8, 0, .1), "aL": (1.8, 0, .1), "hR": (-1.6, -1.2, 0), "hL": (1.6, -1.2, 0), "crown": (0, .5, 1.9)}
def scattered(f, spin=0.0):
    o = {}
    for i, (n, d) in enumerate(PIECES.items()): o[n] = {"move": tuple(c * 300 * f for c in (d[0], -d[2], d[1])), "turn": (spin * (40 + 9 * i), spin * (70 - 11 * i), spin * (25 + 7 * i))}
    for i in range(1, 6): o[f"t{i}"] = {"move": (0, 26 * f * i, 0), "turn": (spin * 20, 0, spin * 14)}
    return o
def both(f): return layered(f("R", -1), f("L", 1))
def arms(turn=(0, 0, 0), move=(0, 0, 0), wrist=(0, 0, 0), fingers=0, spread=0, follow=.55):
    """The same gesture mirrored: move/turn as its right arm makes them."""
    def one(n, s):
        k = -s; mv = (k * move[0], move[1], move[2]); tn = (wrist[0], k * wrist[1], k * wrist[2])
        return layered({"h" + n: {"move": mv, "turn": tn}, "a" + n: {"move": tuple(v * follow for v in mv), "turn": (turn[0], k * turn[1], k * turn[2])}}, curl("h" + n, fingers), splay("h" + n, spread))
    return both(one)
def one_arm(n, s, move, wrist=(0, 0, 0), fingers=0, spread=0):
    return layered({"h" + n: {"move": move, "turn": wrist}, "a" + n: {"move": tuple(v * .55 for v in move)}}, curl("h" + n, fingers), splay("h" + n, spread))

def animate(out):
    A = lambda *a, **k: animation(out, RIG, *a, **k)
    A("sundered_idle", 180, 5, drift, light=lambda t: {2: 8 * S(t, 0, 2)})
    # magic: the right hand rises, opens and pushes. Ranged: the left draws back and flings.
    A("sundered_magic", 90, 3, over([(0, {}), (.4, layered(one_arm("R", -1, (60, -190, 60), (-58, 20, 0), -10, 7), {"torso": {"turn": (0, -9, 0)}, "head": {"turn": (-6, 0, 0)}})),
        (.52, layered(one_arm("R", -1, (150, -120, -210), (-74, 14, 0), -16, 12), {"torso": {"turn": (5, 12, 0)}, "head": {"turn": (7, 0, 0)}})), (.68, layered(one_arm("R", -1, (150, -110, -190), (-70, 14, 0), -12, 10), {"torso": {"turn": (4, 10, 0)}})), (1, {})]), light=pulse(0, 38, .5))
    A("sundered_ranged", 90, 3, over([(0, {}), (.4, layered(one_arm("L", 1, (110, -170, 170), (24, 40, 34), 34), {"torso": {"turn": (-4, 16, 0)}, "head": {"turn": (0, -8, 0)}})),
        (.52, layered(one_arm("L", 1, (-230, -60, -260), (-46, -30, -30), -14, 9), {"torso": {"turn": (6, -18, 0)}, "head": {"turn": (6, 6, 0)}})), (.7, layered(one_arm("L", 1, (-190, -50, -210), (-40, -24, -24), -8, 6), {"torso": {"turn": (4, -13, 0)}})), (1, {})]), light=pulse(0, 26, .5))
    # slam: up by its crown, then both hands into the floor four to five tiles in front of it, on the third tick.
    up = layered(arms(move=(60, -420, 40), wrist=(-20, 0, 10), fingers=22), {"torso": {"turn": (-8, 0, 0)}, "head": {"turn": (-14, 0, 0)}, "root": {"move": (0, -60, 20)}})
    down = layered(arms(move=(150, 235, -430), wrist=(-26, 0, 0), fingers=-14, spread=9), {"torso": {"turn": (15, 0, 0)}, "head": {"turn": (10, 0, 0)}, "root": {"move": (0, 34, -40)}})
    A("sundered_slam", 150, 3, over([(0, {}), (.38, up), (.54, up), (.6, down), (.78, down), (1, {})]), light=pulse(0, 44, .6, .08))
    # blade: arms straight out, fingers one point, and the whole yoke turns half a circle: three ticks to wind up, eight to sweep.
    wide = layered(arms(move=(-330, 40, 190), wrist=(24, 0, -62), fingers=-9), {"head": {"turn": (6, 0, 0)}})
    def blade(t):
        c = t * 390; w = ease(min(1, c / 80)) * (1 - ease(max(0, min(1, (c - 340) / 50)))); a = 128 * max(0, min(1, (c - 90) / 240))
        k = {n: {ch: tuple(128 + (x - 128) * w if ch == "scale" else x * w for x in v) for ch, v in d.items()} for n, d in wide.items()}
        return layered(drift(t), k, {"yoke": {"turn": (0, a if c < 340 else 128 + 128 * ease(min(1, (c - 340) / 50)), 0)}, "torso": {"turn": (0, a if c < 340 else 128 + 128 * ease(min(1, (c - 340) / 50)), 0)}})
    A("sundered_blade", 390, 5, blade, light=lambda t: {2: 26 * min(1, t * 6, (1 - t) * 6)})
    # stars: arms thrown wide, face to the sky, the crown swells and spins.
    sky = layered(arms(move=(-120, -230, 40), wrist=(-70, 0, 20), fingers=-10, spread=10), {"head": {"turn": (-26, 0, 0)}, "torso": {"turn": (-8, 0, 0)}, "crown": {"scale": (190, 190, 190), "turn": (0, 0, 205)}, "root": {"move": (0, -50, 0)}})
    A("sundered_stars", 210, 5, over([(0, {}), (.2, layered(sky, {"crown": {"turn": (0, 0, -164)}})), (.8, sky), (1, {"crown": {"turn": (0, 0, 204.8)}})]), light=lambda t: {2: 20 * math.sin(math.pi * t)})
    # flip: the hands come together before the face, and tear apart.
    clap = layered(arms(move=(395, -190, -120), wrist=(-34, 44, 0), fingers=4), {"head": {"turn": (10, 0, 0)}, "core": {"scale": (80, 80, 80)}})
    tear = layered(arms(move=(-300, -170, -60), wrist=(-40, 30, 24), fingers=16, spread=8), {"head": {"turn": (-16, 0, 0)}, "core": {"scale": (300, 300, 300)}, "mR": {"move": (-40, 0, 0), "turn": (0, 14, 0)}, "mL": {"move": (40, 0, 0), "turn": (0, -14, 0)}})
    A("sundered_flip", 180, 4, over([(0, {}), (.3, clap), (.62, clap), (.7, tear), (.86, tear), (1, {})]), light=pulse(0, 60, .7, .1))
    # annihilate: it lifts the world on its palms and closes its fists.
    lift = layered(arms(move=(-40, -330, -120), wrist=(-94, 0, 0), fingers=-14, spread=10), {"head": {"turn": (-20, 0, 0)}, "root": {"move": (0, -90, 0)}, "crown": {"scale": (160, 160, 160)}})
    crush = layered(arms(move=(120, -60, -190), wrist=(-60, 0, 0), fingers=40), {"head": {"turn": (14, 0, 0)}, "root": {"move": (0, 40, 0)}, "core": {"scale": (260, 260, 260)}})
    A("sundered_annihilate", 270, 5, over([(0, {}), (.35, lift), (.84, layered(lift, {"root": {"move": (0, -40, 0)}})), (.9, crush), (1, crush)]), light=lambda t: {2: 50 * t * t})
    # bursting apart, lying in pieces round its core, and coming back together.
    out1, out2 = scattered(1.05, 1), scattered(1.0, 1.35)
    shake = lambda t: {"root": {"move": (7 * S(t, 0, 19), 0, 6 * S(t, .3, 23))}}
    A("sundered_burst", 90, 3, lambda t: layered({n: {c: tuple(x * (1 - t) for x in v) if c != "scale" else (128,) * 3 for c, v in d.items()} for n, d in rest.items()},
        shake(t) if t < .45 else {}, keyed([(0, {}), (.42, scattered(-.03)), (.8, out1), (1, scattered(1.0, 1))])(t), {"core": {"scale": (128 + 150 * t,) * 3}}), light=pulse(0, 60, .5, .2), loop=False)
    def pieces(t):
        o = scattered(1.0, 1)
        for i, n in enumerate(o):
            m = o[n].get("move", (0, 0, 0)); a = 0 if n[0] == "t" else 2 * math.pi * t
            o[n]["move"] = (m[0] + 10 * S(t, i * .13), m[1] - 26 * S(t, i * .17), m[2] + 10 * S(t, i * .29)); x, y, z = o[n]["turn"]; o[n]["turn"] = (x, y + 256 * t * (1 if i % 2 else -1), z)
        o["core"] = {"scale": (278 + 26 * S(t, 0, 3),) * 3}; o["disk"] = {"turn": (0, 256 * t, 0), "scale": (200, 128, 200)}; return o
    A("sundered_pieces", 180, 5, pieces, light=lambda t: {2: 14 + 16 * S(t, 0, 3)})
    A("sundered_rebuild", 90, 3, lambda t: layered({n: {c: tuple(x * t for x in v) if c != "scale" else (128,) * 3 for c, v in d.items()} for n, d in rest.items()}, keyed([(0, scattered(1.0, 1)), (.2, scattered(1.12, 1.1)), (.62, scattered(-.05)), (.74, scattered(.03)), (1, {})])(t),
        {"core": {"scale": (278 - 150 * ease(t),) * 3}}), light=pulse(0, 60, .62, .1), loop=False)
    # swallow: the mask parts, the plates open, and what is inside comes out over everything.
    gape = layered({"mR": {"move": (-130, 0, 40), "turn": (0, 40, 14)}, "mL": {"move": (130, 0, 40), "turn": (0, -40, -14)}, "pFR": {"move": (-150, 0, -30), "turn": (0, 44, 0)}, "pFL": {"move": (150, 0, -30), "turn": (0, -44, 0)}, "root": {"move": (0, 60, 0)}}, arms(move=(-200, -120, -160), wrist=(-50, 30, 0), fingers=10, spread=12))
    A("sundered_swallow", 210, 5, over([(0, {}), (.35, layered(gape, {"core": {"scale": (240,) * 3}})), (.6, layered(gape, {"core": {"scale": (330,) * 3}})), (1, layered(gape, {"core": {"scale": (1500,) * 3}}))]), light=lambda t: {2: 40 * t}, loop=False)
    # death: it cracks with light, hangs a moment in pieces, and every piece drops into the pit.
    def death(t):
        o = layered({n: {c: tuple(x * max(0, 1 - 4 * t) for x in v) if c != "scale" else (128,) * 3 for c, v in d.items()} for n, d in rest.items()}, shake(t) if t < .35 else {})
        s = scattered(.22 * ease(min(1, max(0, (t - .33) / .12))), .25 * t)
        for i, n in enumerate(s):
            f = max(0, (t - .5 - .022 * i) / .3); m = s[n]["move"]; s[n]["move"] = (m[0] * (1 - .5 * min(1, f)), m[1] + 1500 * f * f, m[2] * (1 - .5 * min(1, f))); x, y, z = s[n]["turn"]; s[n]["turn"] = (x + 90 * f, y, z + 60 * f)
        k = 128 + 300 * ease(min(1, t / .5)) if t < .5 else 428 * max(0, 1 - ((t - .5) / .42) ** 2); s["core"] = {"scale": (max(1, k),) * 3}
        s["disk"] = {"turn": (0, 400 * t, 0), "scale": (max(1, 128 * (1 - max(0, t - .5) * 2.2)),) * 3}; return layered(o, s)
    A("sundered_death", 300, 5, death, light=lambda t: {2: 60 * min(1, 2.5 * t)}, loop=False)

# ---------------------------------------------------------------- the living shards
CRAWL_PLACE = Matrix.Translation((0, .1, .95)) @ Euler((math.radians(-78), 0, 0)).to_matrix().to_4x4()
CB = {"h": (None, (0, 0, .9))}; CB.update(finger_bones("h", -1, CRAWL_PLACE)); CRAWL = Rig(FRAME_MAP_START + 2, CB, faces=2)
WHEEL = Rig(FRAME_MAP_START + 3, {"w": (None, (0, 0, 1.75))}, faces=2)
def crawler(): m = Model(CRAWL, 41); hand(m, "h", -1, CRAWL_PLACE); return m
def wheel(): m = Model(WHEEL, 42); crown_parts(m, "w", (0, 0, 1.75), .72); m.ball((0, 0, 1.75), .3, GLOW, 1, bone="w", face=2); return m
def animate_shards(out):
    def crawl(t, k=1.0):
        o = {"h": {"move": (0, -7 * k * S(t, 0, 2), 0), "turn": (3 * S(t, .1, 2), 5 * k * S(t), 4 * k * S(t, .25))}}
        for i in range(4): p = S(t, (i % 2) * .5 + .06 * i); q = max(0, S(t, (i % 2) * .5 + .25 + .06 * i)); o[f"hf{i}a"] = {"turn": (18 - 20 * k * q, 0, 11 * k * p)}; o[f"hf{i}b"] = {"turn": (-38 - 12 * k * q, 0, 0)}
        o["hta"] = {"turn": (6, 0, -10 * k * S(t, .3))}; o["htb"] = {"turn": (-20, 0, 0)}; return o
    animation(out, CRAWL, "sundered_shard_crawl", 60, 3, crawl); animation(out, CRAWL, "sundered_shard_idle", 90, 5, lambda t: crawl(t, .25))
    animation(out, CRAWL, "sundered_shard_death", 60, 3, lambda t: layered(crawl(0), {"h": {"turn": (128 * ease(min(1, t * 1.6)), 20 * t, 0), "move": (0, -120 * math.sin(math.pi * min(1, t * 1.6)) + 40 * t, 0), "scale": (128 * (1 - max(0, t - .6) * 2.4),) * 3}}, curl("h", 60 * t)), light=lambda t: {2: 50 * t}, loop=False)
    animation(out, WHEEL, "sundered_wheel_roll", 60, 3, lambda t: {"w": {"turn": (0, 128 * t * 2, 0), "move": (0, -14 * S(t), 0)}}); animation(out, WHEEL, "sundered_wheel_death", 60, 3, lambda t: {"w": {"turn": (90 * t, 500 * t, 0), "scale": (max(1, 128 * (1 - t * t)),) * 3}}, light=lambda t: {2: 50 * t}, loop=False)
