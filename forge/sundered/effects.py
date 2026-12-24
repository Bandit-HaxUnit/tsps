"""The fight's graphics. A warning fills up while its time runs, so what is about to happen can be read off the floor."""
import math, os
from mathutils import Vector
from kit import *
import arena
from arena import pol, wedge, SHAPE, R_MID, R_OUT, H
VIO, VIO_HI, MAG, WHITE, RED, RED_HI, GOLD, CYAN, CYAN_HI, PORC, DARK = (47, 7, 58), (48, 5, 90), (54, 7, 50), (55, 3, 118), (62, 7, 46), (0, 7, 66), (6, 6, 58), (32, 6, 56), (32, 5, 90), (7, 1, 96), (48, 3, 5)
def unit(m, bone, r0, r1, z, col, n=4, phase=math.pi / 4, **k):
    """A flat ring (r0 0: a disc) of n sides."""
    for i in range(n):
        a, b = (phase + 2 * math.pi * (i + d) / n for d in (0, 1)); q = [pol(a, r1, z), pol(b, r1, z)] + ([pol(b, r0, z), pol(a, r0, z)] if r0 else [(0, 0, z)]); m.face(q, col, both=True, bone=bone, flat=False, **k)
def shards(m, bone, n, r, z, size, cols, up=1.0):
    u = m.rng.uniform
    for i in range(n):
        a = 2 * math.pi * i / n + u(-.2, .2); p = Vector(pol(a, r * u(.7, 1.1), z * u(.6, 1.2))); d = Vector((p.x, p.y, up * u(.3, 1.2))).normalized(); s = size * u(.6, 1.3); m.tube([(p - d * s, 0), (p, s * .34), (p + d * s * 1.3, 0)], 4, cols[i % len(cols)], bone=bone, flat=False)
def bigger(m, k):
    for p in m.parts:
        for v in p[1].verts: v.co *= k
FX = []
def fx(out, name, model, cycles, hold, pose, light=None, alpha=None, loop=False, ambient=50):
    model.save(os.path.join(out, "model", f"fx_{name}.bin")); animation(os.path.join(out, "anim"), model.rig, f"sundered_{name}_anim", cycles, hold, pose, light, alpha, loop); FX.append(dict(name=name, model=f"fx_{name}", anim=f"sundered_{name}_anim", ambient=ambient)); return model
g = lambda k: (max(1, k),) * 3
def flat(k): return (max(1, k), 128, max(1, k))
def build(out, want_preview):
    print("effects"); made = []; F = FRAME_MAP_START + 30; o = (0, 0, 0)
    def rig(i, bones, faces=0): return Rig(F + i, {n: (None, p) for n, p in bones.items()}, faces)
    # A tile about to be hit: its edge at once, its inside filling for `ticks`, then a flash.
    for i, (name, ticks, edge, fill) in enumerate((("danger", 3, RED_HI, RED), ("danger_quick", 2, RED_HI, RED), ("danger_long", 5, RED_HI, RED))):
        r = rig(i, {"e": (0, 0, .05), "f": (0, 0, .04)}, 2); m = Model(r, 200 + i); unit(m, "e", .60, .69, .05, edge, face=2, alpha=20); unit(m, "f", 0, .60, .04, fill, face=1, alpha=110); c = ticks * 30
        made.append(fx(out, name, m, c + 12, 3, lambda t, c=c: {"f": {"scale": flat(128 * min(1, t * (c + 12) / c))}}, light=lambda t, c=c: {1: 40 if t * (c + 12) > c - 6 else 0, 2: 14 * math.sin(40 * t)}))
    # Void spikes out of the floor.
    r = rig(5, {"s": o, "b": (0, 0, .3)}, 1); m = Model(r, 210); u = m.rng.uniform
    for i in range(6): a = i * 1.05; p = Vector(pol(a, .3 if i else 0, -.1)); m.tube([(p, .15), (p + Vector((p.x * .5, p.y * .5, .6 + u(0, .3))), .1), (p + Vector((p.x * 1.2, p.y * 1.2, 1.4 + u(0, .8))), 0)], 5, (VIO, MAG, DARK)[i % 3], bone="s")
    shards(m, "b", 7, .4, .5, .16, (WHITE, VIO_HI, MAG))
    made.append(fx(out, "spikes", m, 45, 3, lambda t: {"s": {"scale": (128, max(1, 160 * math.sin(math.pi * min(1, t * 1.05)) ** .5), 128)}, "b": {"scale": g(60 + 260 * t), "move": (0, -90 * t + 120 * t * t, 0)}}, light=lambda t: {1: 40 * (1 - t)}))
    # A star: its mark on the floor, its fall for three ticks, its burst.
    r = rig(6, {"star": (0, 0, .5), "ring": o, "fill": o, "burst": (0, 0, .3)}, 1); m = Model(r, 211); m.ball((0, 0, .5), .34, WHITE, 1, bone="star", face=1); shards(m, "star", 9, .34, .5, .3, (VIO_HI, GOLD, MAG), 0); m.tube([((0, 0, .8), .26), ((0, 0, 2.2), .15), ((0, 0, 4.6), 0)], 6, VIO, bone="star", alpha=90, flat=False)
    unit(m, "ring", 1.32, 1.48, .06, GOLD, 16, alpha=20); unit(m, "fill", 0, 1.3, .05, (6, 6, 40), 16, alpha=130); shards(m, "burst", 16, .7, .5, .34, (WHITE, VIO_HI, GOLD, MAG)); c = 90 / 126
    made.append(fx(out, "star", m, 126, 3, lambda t, c=90 / 126: {"star": {"move": (0, -1500 * max(0, 1 - t / c), 0), "turn": (0, 500 * t, 0), "scale": g(150 if t < c else 1)}, "fill": {"scale": flat(128 * min(1, t / c) if t < c + .1 else 1)}, "ring": {"scale": flat(128 if t < c + .1 else 1)},
        "burst": {"scale": g(1 if t < c else 100 + 260 * (t - c) / (1 - c) if t < .97 else 1), "move": (0, -100 * max(0, t - c), 0)}}))
    # What it throws. A projectile faces -y as it flies.
    r = rig(7, {"o": (0, 0, 0), "s": (0, 0, 0)}, 1); m = Model(r, 212); m.ball(o, .3, DARK, 2, bone="o", flat=False); unit(m, "o", .33, .44, 0, WHITE, 10, face=1); shards(m, "s", 10, .5, .0, .22, (VIO_HI, VIO, MAG), 0); m.tube([((0, .2, 0), .22), ((0, .8, 0), .12), ((0, 1.7, 0), 0)], 5, VIO, bone="o", alpha=70, flat=False)
    for i in range(5): m.tube([((.12 * math.cos(i * 1.257), .2, .12 * math.sin(i * 1.257)), .15), ((.2 * math.cos(i * 1.257 + .8), 1.0, .2 * math.sin(i * 1.257 + .8)), .08), ((.05, 2.3 - .25 * i, 0), 0)], 4, (VIO_HI, MAG, VIO)[i % 3], bone="o", face=1, flat=False, alpha=90)
    bigger(m, 1.45)
    made.append(fx(out, "orb", m, 60, 3, lambda t: {"s": {"turn": (256 * t, 0, 256 * t)}, "o": {"scale": g(128 + 12 * math.sin(12.56 * t))}}, loop=True))
    r = rig(8, {"s": o}); m = Model(r, 213); m.tube([((0, -1.2, 0), 0), ((0, -.5, 0), .17), ((0, .1, 0), .1), ((0, .5, 0), 0)], 5, PORC, bone="s"); m.tube([((0, -.1, 0), .15), ((0, .1, 0), .19), ((0, .3, 0), .1)], 6, GOLD, bone="s"); m.tube([((0, .3, 0), .1), ((0, 1.6, 0), 0)], 4, GOLD, bone="s", alpha=90, flat=False)
    for i in range(3): a = i * 2.094; m.tube([((.12 * math.cos(a), .1, .12 * math.sin(a)), .07), ((.42 * math.cos(a), .65, .42 * math.sin(a)), 0)], 4, PORC, bone="s")
    m.tube([((0, .4, 0), .13), ((0, 1.5, 0), .06), ((0, 3.0, 0), 0)], 5, (7, 5, 100), bone="s", flat=False, alpha=100)
    bigger(m, 1.4)
    made.append(fx(out, "lance", m, 30, 3, lambda t: {"s": {"turn": (0, 0, 256 * t)}}, loop=True))
    for i, (name, cols) in enumerate((("orb_hit", (WHITE, VIO_HI, VIO)), ("lance_hit", (WHITE, GOLD, PORC)))):
        r = rig(9 + i, {"b": (0, 0, .2), "r": (0, 0, .2)}, 1); m = Model(r, 214 + i); shards(m, "b", 12, .3, .2, .22, cols); unit(m, "r", .34, .42, .2, cols[1], 12, alpha=60)
        made.append(fx(out, name, m, 30, 3, lambda t: {"b": {"scale": g(110 + 260 * t if t < .95 else 1), "turn": (0, 60 * t, 0)}, "r": {"scale": flat(100 + 400 * t if t < .8 else 1)}}))
    # A shockwave from the pit to the rim of the world, in two ticks.
    r = rig(11, {"w": o, "v": o}, 1); m = Model(r, 216)
    for i in range(32):
        a, b = (2 * math.pi * (i + d) / 32 for d in (0, .92)); c = (a + b) / 2; hi = .55 + .4 * (i % 3 == 0); m.hull([pol(a, 1.86, 0), pol(b, 1.86, 0), pol(a, 2.02, 0), pol(b, 2.02, 0), pol(c, 2.02, hi * .5)], (VIO_HI, WHITE, MAG)[i % 3], bone="w", flat=False); m.face([pol(a, 1.3, .04), pol(b, 1.3, .04), pol(b, 1.8, .04), pol(a, 1.8, .04)], VIO, both=True, bone="v", alpha=120, flat=False)
    made.append(fx(out, "wave", m, 60, 2, lambda t: {"w": {"scale": (128 * (1 + 5.6 * t), 128 * (2.6 - 1.6 * t) if t < .97 else 1, 128 * (1 + 5.6 * t)) if t < .97 else g(1)}, "v": {"scale": flat(128 * (1 + 5.6 * t) if t < .97 else 1)}}))
    # Reality breaking over whoever it happens to: panes of glass flung outward.
    r = rig(12, {"p": (0, 0, 1.2), "q": (0, 0, 1.2)}, 1); m = Model(r, 217); u = m.rng.uniform
    for i in range(26): p = Vector((u(-1, 1), u(-1, 1), u(-1, 1))).normalized() * u(.8, 1.4) + Vector((0, 0, 1.2)); q = [p + Vector((u(-.3, .3), u(-.3, .3), u(-.3, .3))) for _ in range(3)]; m.face(q, (WHITE, VIO_HI, CYAN_HI, MAG)[i % 4], both=True, bone="p" if i % 2 else "q", flat=False, alpha=40)
    made.append(fx(out, "shatter", m, 45, 3, lambda t: {"p": {"scale": g(60 + 420 * t if t < .95 else 1), "turn": (20 * t, 90 * t, 0)}, "q": {"scale": g(60 + 560 * t if t < .95 else 1), "turn": (0, -70 * t, 30 * t)}}))
    # A heartbeat across the floor: a tick of glow, then the blow.
    r = rig(13, {"g": o, "s": o}, 1); m = Model(r, 218); unit(m, "g", 0, .66, .05, RED, alpha=100, face=1)
    for i in range(5): a = i * 1.257; p = Vector(pol(a, .34, 0)); m.tube([(p, .14), (p * 1.1 + Vector((0, 0, .5)), .09), (p * .8 + Vector((0, 0, 1.15)), 0)], 5, RED_HI if i % 2 else (62, 7, 60), bone="s", flat=False)
    made.append(fx(out, "pulse", m, 54, 3, lambda t: {"g": {"scale": flat(60 + 68 * min(1, t * 1.8) if t < .93 else 1)}, "s": {"scale": (128, max(1, 150 * math.sin(math.pi * (t - .5) * 2)) if .5 < t < 1 else 1, 128)}}, light=lambda t: {1: 40 * (.45 < t < .7)}))
    # The blade its arms become: two edges of light with a fan behind them, turning exactly as the arms do (god.py).
    r = rig(30, {"b": (0, 0, 1.0)}, 2); m = Model(r, 240)
    for side in (0, math.pi):
        e = side + math.pi / 2
        for i, (back, col, al) in enumerate(((.16, WHITE, 20), (.34, VIO_HI, 90), (.56, MAG, 140), (.82, VIO, 185), (1.1, (47, 6, 36), 215))):
            prev = (0, .16, .34, .56, .82)[i]; m.face([pol(e - prev, 2.4, 1.0 + .1 * i), pol(e - prev - .02, 12.4 - .5 * i, 1.0 + .06 * i), pol(e - (prev + back) / 2, 12.1 - .7 * i, 1.0 + .08 * i), pol(e - back, 11.6 - .9 * i, 1.0 + .1 * i), pol(e - back, 2.4 + .5 * i, 1.0 + .12 * i)], col, both=True, bone="b", face=1 if i else 2, flat=False, alpha=al)
        m.hull([pol(e + .02, 2.2, .7), pol(e + .02, 2.2, 1.35), pol(e + .10, 6, 1.0), pol(e, 12.7, 1.0), pol(e - .05, 7, .75), pol(e - .05, 7, 1.3)], WHITE, bone="b", face=2, flat=False)
    def sweep(t):
        c = t * 390; g_ = ease(min(1, max(0, (c - 45) / 45))) * (1 - ease(min(1, max(0, (c - 335) / 40)))); k = max(1, 128 * g_)
        return {"b": {"scale": (k, max(1, 128 * min(1, g_ * 2)), k), "turn": (0, 128 * max(0, min(1, (c - 90) / 240)), 0)}}
    made.append(fx(out, "blade_arc", m, 390, 3, sweep, light=lambda t: {2: 10 * math.sin(60 * t)}))
    # Two hands hitting the floor: a ring of dust and light thrown out, plates kicked up, cracks that glow and die.
    r = rig(31, {"ring": o, "dust": (0, 0, .2), "crack": (0, 0, .05), "up": (0, 0, .2)}, 2); m = Model(r, 241); u = m.rng.uniform
    unit(m, "ring", 1.3, 1.62, .22, WHITE, 28, alpha=50, face=2); unit(m, "ring", .85, 1.3, .16, VIO_HI, 28, alpha=140, face=2)
    for i in range(22): a = i * .2856; p = pol(a, 1.5 * u(.85, 1.1), .25); m.rock(p, (.17, .17, .22), (7, 1, 92) if i % 3 else VIO_HI, n=9, bone="dust")
    for i in range(14): p = Vector(pol(u(0, 6.28), u(.3, 1.5), .2)); s_ = u(.12, .3); m.rock(p, (s_, s_ * .8, s_ * .6), PORC if i % 3 else GOLD, n=9, turn=(u(0, 90), u(0, 90), 0), bone="up")
    for i in range(11):
        a = i * .571 + u(-.2, .2); p = Vector(pol(a, .2, .05)); w = .17
        for j in range(4):
            a += u(-.45, .45); q = p + Vector(pol(a, u(.6, 1.15))); n = (q - p).cross(Vector((0, 0, 1))).normalized(); m.face([p - n * w, q - n * w * .65, q + n * w * .65, p + n * w], (WHITE, VIO_HI, MAG, VIO)[j], both=True, bone="crack", face=1, flat=False); p, w = q, w * .65
    made.append(fx(out, "impact", m, 120, 3, lambda t: {"ring": {"scale": flat(60 + 700 * min(1, t * 2.6) ** .6 if t < .38 else 1)}, "dust": {"scale": g(90 + 330 * min(1, t * 2.4) ** .6 if t < .42 else 1), "move": (0, -60 * math.sin(math.pi * min(1, t * 2.4)), 0)},
        "up": {"scale": (128 + 500 * t, 128, 128 + 500 * t) if t < .5 else g(1), "move": (0, -900 * t * 2 * (1 - 2 * t), 0), "turn": (0, 200 * t, 0)}, "crack": {"scale": flat(128 * min(1, t * 9))}}, light=lambda t: {1: 20 * (1 - t)}, alpha=lambda t: {1: 30 * max(0, (t - .45) / .55), 2: 26 * min(1, t * 2.6)}))
    # What a split in the floor leaves behind on a tile: light coming up through it, going out.
    r = rig(32, {"c": (0, 0, .05), "w": (0, 0, .05)}, 2); m = Model(r, 242); u = m.rng.uniform
    for i in range(5):
        a = i * 1.257 + u(-.3, .3); p, q = Vector(pol(a, .05, .055)), Vector(pol(a + u(-.3, .3), .66, .055)); n = (q - p).cross(Vector((0, 0, 1))).normalized() * .1; m.face([p - n, q, p + n], WHITE if i % 2 else VIO_HI, both=True, bone="c", face=1, flat=False)
        m.face([pol(a, .3, .06), pol(a + .7, .3, .06), pol(a + .5, .42, 1.5), pol(a + .2, .42, 1.5)], VIO_HI if i % 2 else MAG, both=True, bone="w", face=2, flat=False, alpha=120)
    made.append(fx(out, "scar", m, 120, 4, lambda t: {"c": {"scale": flat(128 * min(1, t * 8))}, "w": {"scale": (128, max(1, 190 * math.sin(math.pi * min(1, t * 1.6 + .08)) if t < .57 else 1), 128)}}, light=lambda t: {1: 20 * math.sin(30 * t)}, alpha=lambda t: {1: 30 * max(0, (t - .4) / .6), 2: 14 * min(1, t * 1.7)}))
    # A world being drawn into the core before it ends: eight ticks of everything falling inward, faster and faster.
    r = rig(33, {"hole": (0, 0, 3.7), "ring": (0, 0, 3.7), "a": (0, 0, 3.7), "b": (0, 0, 3.7), "c": (0, 0, 3.7)}, 3); m = Model(r, 243); u = m.rng.uniform; c = Vector((0, 0, 3.7))
    m.ball(c, 1.0, (48, 2, 2), 2, bone="hole", flat=False)
    for i in range(28):
        a, b = (2 * math.pi * (i + d) / 28 for d in (0, 1)); P = lambda v, r_: c + Vector((r_ * math.cos(v), r_ * .25 * math.sin(v), r_ * math.sin(v)))
        m.face([P(a, 1.02), P(b, 1.02), P(b, 1.2), P(a, 1.2)], WHITE, both=True, bone="ring", face=1, flat=False); m.face([P(a, 1.2), P(b, 1.2), P(b, 1.6), P(a, 1.6)], RED_HI if i % 2 else MAG, both=True, bone="ring", face=1, flat=False, alpha=110)
    for i in range(66):
        d = Vector((u(-1, 1), u(-1, 1), u(-.75, .5))).normalized(); p = c + d * u(6, 9.5); l = u(.7, 1.9); x = d.orthogonal().normalized() * .09
        m.face([p + x, p + d * l, p - x, p - d * .25], (WHITE, VIO_HI, MAG, RED_HI)[i % 4], both=True, bone="abc"[i % 3], face=2, flat=False, alpha=30)
    def drawn(t, k): f = (t * 6 * (1 + t) + k / 3) % 1; return {"scale": g(max(1, 150 * (1 - f) ** .8)), "turn": (0, 60 * f, 0)}
    made.append(fx(out, "gather", m, 240, 4, lambda t: {"hole": {"scale": g(40 + 200 * ease(t) + 6 * math.sin(60 * t) if t < .985 else 1)}, "ring": {"scale": g(40 + 200 * ease(t) + 14 * math.sin(50 * t) if t < .985 else 1)}, **{b: drawn(t, i) for i, b in enumerate("abc")}}, light=lambda t: {1: 20 * math.sin(40 * t)}))
    # A column of light out of the pit.
    r = rig(34, {"in": o, "out": o, "r1": (0, 0, 1), "r2": (0, 0, 1)}, 2); m = Model(r, 244)
    for bone, r0, col, al, n in (("in", .55, WHITE, 40, 8), ("out", 1.25, VIO_HI, 150, 10), ("out", 1.9, VIO, 205, 12)):
        for i in range(n): a, b = (2 * math.pi * (i + d) / n for d in (0, 1)); m.face([pol(a, r0, -6), pol(b, r0, -6), pol(b, r0 * .8, 26), pol(a, r0 * .8, 26)], col, both=True, bone=bone, face=1, flat=False, alpha=al)
    for bone, z in (("r1", 1.0), ("r2", 1.0)): unit(m, bone, 2.0, 2.3, z, WHITE, 24, alpha=60, face=2)
    made.append(fx(out, "column", m, 60, 2, lambda t: {"in": {"scale": flat(max(1, 200 * math.sin(math.pi * min(1, t * 1.03)) ** .5))}, "out": {"scale": flat(max(1, 170 * math.sin(math.pi * min(1, t * 1.03))))}, "r1": {"scale": flat(90 + 170 * t) if t < .9 else g(1), "move": (0, -1700 * t, 0)}, "r2": {"scale": flat(90 + 120 * t) if t < .9 else g(1), "move": (0, -900 * t, 0)}}, alpha=lambda t: {1: 16 * t, 2: 16 * t}))
    # Light breaking out of the core as it dies: rays that open one after another and turn.
    r = rig(35, {**{f"r{i}": (0, 0, 3.1) for i in range(4)}, "orb": (0, 0, 3.1)}, 2); m = Model(r, 245); u = m.rng.uniform; c = Vector((0, 0, 3.1))
    for i in range(24):
        d = Vector((u(-1, 1), u(-1, 1), u(-.25, 1))).normalized(); x = d.orthogonal().normalized(); y = d.cross(x); l = u(9, 17); w = u(.35, .9)
        for q in (x, y): m.face([c + d * .4, c + d * l + q * w, c + d * l - q * w], (WHITE, GOLD, VIO_HI)[i % 3], both=True, bone=f"r{i % 4}", face=1, flat=False, alpha=110)
    m.ball(c, 1.1, WHITE, 2, bone="orb", face=2, flat=False, alpha=60)
    made.append(fx(out, "rays", m, 300, 5, lambda t: {**{f"r{i}": {"scale": g(max(1, 140 * ease(min(1, max(0, (t - .08 * i) / .22))) * (1 - ease(min(1, max(0, (t - .72) / .2)))))), "turn": (0, (50 + 14 * i) * t * (1 if i % 2 else -1), 0)} for i in range(4)}, "orb": {"scale": g(max(1, 60 + 260 * ease(min(1, t / .7)) if t < .8 else 320 * (1 - (t - .8) / .2)))}}, light=lambda t: {1: 20 * math.sin(40 * t)}))
    # What a crawling piece sends ahead of itself to the core.
    r = rig(36, {"s": o}, 1); m = Model(r, 246); m.ball(o, .16, WHITE, 1, bone="s", face=1, flat=False); m.tube([((0, 0, 0), .15), ((0, .7, 0), .07), ((0, 1.6, 0), 0)], 5, VIO_HI, bone="s", face=1, flat=False, alpha=90)
    made.append(fx(out, "mote", m, 30, 3, lambda t: {"s": {"turn": (0, 0, 256 * t)}}, loop=True))
    # Whole sectors, marked: where there will be ground (cyan runes) and where there will not (red cracks).
    locs = []
    for kind, col, hi in (("safe", CYAN, CYAN_HI), ("doom", RED, RED_HI)):
        for j, s in enumerate(("n", "ne")):
            mid, at = SHAPE[s]; at = (0, 8) if s == "n" else (5, 5); rg = Rig(F + 14 + 2 * (kind == "doom") + j, {"all": (None, (0, 0, .06))}, 2); m = Model(rg, 230 + j); w = wedge(mid - H, mid + H, R_MID, R_OUT - .3, .16); rim = wedge(mid - H, mid + H, R_MID, R_OUT - .3, .34)
            for a, b, c, d in zip(w, w[1:] + w[:1], rim[1:] + rim[:1], rim): m.face([(*p, .06) for p in (a, b, c, d)], hi, both=True, bone="all", face=2, flat=False, alpha=10)
            for i in range(3): a0, a1 = (mid - H + .06 + (2 * H - .12) * (i + dd) / 3 for dd in (0, 1)); m.face([pol(a0, R_MID + .4, .045), pol(a1, R_MID + .4, .045), pol(a1, R_OUT - .75, .045), pol(a0, R_OUT - .75, .045)], col, both=True, bone="all", face=1, flat=False, alpha=150)
            c = Vector(pol(mid, 9.4, .08))
            if kind == "safe":
                for q0, q1, n, ph in ((1.0, 1.14, 12, 0), (.66, .75, 4, mid), (.66, .75, 4, mid + math.pi / 4)):
                    for i in range(n): a, b = (ph + 2 * math.pi * (i + dd) / n for dd in (0, 1)); m.face([c + Vector(pol(a, q0)), c + Vector(pol(b, q0)), c + Vector(pol(b, q1)), c + Vector(pol(a, q1))], WHITE, both=True, bone="all", face=2, flat=False)
            else:
                u = m.rng.uniform
                for i in range(6): a = mid + u(-.3, .3); p = Vector(pol(a, u(7, 11.6), .08)); d = Vector((u(-1, 1), u(-1, 1), 0)).normalized(); n = d.cross(Vector((0, 0, 1))) * .1; q = p + d * u(.6, 1.2) + n * 3; m.face([p - n, p + n, q], hi, both=True, bone="all", face=2, flat=False); m.face([q, q + n, q + d * u(.4, 1) - n * 3], hi, both=True, bone="all", face=2, flat=False)
            for p in m.parts: [setattr(v, "co", v.co - Vector((*at, 0))) for v in p[1].verts]
            n = f"mark_{kind}_{s}"; m.save(os.path.join(out, "model", n + ".bin")); made.append(m); animation(os.path.join(out, "anim"), rg, f"sundered_{n}", 60, 5, lambda t: {}, light=lambda t: {1: 18 + 18 * math.sin(6.283 * t), 2: 12 * math.sin(6.283 * t)}); locs.append(dict(name=n, model=n, place=None, anim=f"sundered_{n}"))
    if want_preview: preview(os.path.join(out, "preview-fx-%02d.png"), [([m], ANIMS.get(f"sundered_{f['name']}_anim", {}).get("pose", lambda t: {})(t), 20) for m, f, t in zip(made, FX, (.6, .6, .6, .5, .5, .1, .1, .5, .5, .4, .4, .75))] + [([m], None, 0) for m in made[-4:]], size=300, ortho=9, look=(0, 0, .8), pitch=55, samples=4)
    return dict(graphics=FX, marks=locs)
