"""Three places on one patch of map: the Reliquary (the normal world), the Unmade (the same arena in the void) and
the inside of the god. Everything is measured from the middle of an arena's middle tile, floor at z = 0.
The outer ring is eight sectors, k = 0 north and clockwise; each is a loc of its own that can fall and fly back.
Two shapes (north, north-east) serve all eight by turning the loc."""
import json, math, os, random
from mathutils import Vector
from kit import *
FLOOR = 22                                             # terrain height steps of 8 units
CENTRES = {"reliquary": (1052, 5148), "unmade": (1108, 5148), "heart": (1052, 5204)}
R_IN, R_MID, R_OUT = 2.62, 6.35, 12.6
MARBLE, MARBLE_LO, GOLD = shade(7, 1, 70, 8, 2, 4), shade(6, 1, 46, 8, 3, 4), shade(6, 6, 42, 9, 4, 5)
OBSID, OBSID_LO, MAG, MAG_HOT, DEEP = shade(49, 3, 15, 5, 2, 3), shade(49, 4, 9, 3, 1, 2), (54, 7, 44), (55, 6, 74), (48, 3, 4)
VIOLET, VIOLET_HI = (47, 7, 58), (48, 5, 84)
FLESH, FLESH_LO, BONE = shade(60, 4, 22, 7, 3, 3), shade(60, 5, 13, 4, 2, 3), shade(6, 2, 62, 12, 5, 5)
def pol(a, r, z=0.0): return (r * math.sin(a), r * math.cos(a), z)     # a: compass angle, clockwise from north
def wedge(a0, a1, r0, r1, gap=.045):
    return [pol(a, r)[:2] for r, s in ((r0 + gap, 1), (r1 - gap, -1)) for a in ((a0 + gap / r, (a0 + a1) / 2, a1 - gap / r) if s > 0 else (a1 - gap / r, (a0 + a1) / 2, a0 + gap / r))]

# ---------------------------------------------------------------- the falling sectors
RINGS = [(R_MID, 8.45, 2), (8.45, 10.55, 3), (10.55, R_OUT, 3)]; H = math.pi / 8
def cells(mid):
    return [(mid - H + 2 * H * i / n, mid - H + 2 * H * (i + 1) / n, r0, r1) for r0, r1, n in RINGS for i in range(n)]
SHAPE = {"n": (0.0, (0, 9)), "ne": (math.pi / 4, (6, 6))}
def sector_rig(shape, fm):
    mid, at = SHAPE[shape]; b = {"all": (None, (0, 0, 0))}
    for i, (a0, a1, r0, r1) in enumerate(cells(mid)): p = pol((a0 + a1) / 2, (r0 + r1) / 2, -.3); b[f"c{i}"] = ("all", (p[0] - at[0], p[1] - at[1], p[2]))
    return Rig(fm, b)
RIGS = {"n": sector_rig("n", FRAME_MAP_START + 10), "ne": sector_rig("ne", FRAME_MAP_START + 11)}
def sector(shape, void):
    mid, at = SHAPE[shape]; m = Model(RIGS[shape], 60 + void); u = m.rng.uniform
    for i, (a0, a1, r0, r1) in enumerate(cells(mid)):
        b = f"c{i}"; c = pol((a0 + a1) / 2, (r0 + r1) / 2)
        if not void:
            m.slab(wedge(a0, a1, r0, r1), -.42, 0, MARBLE if (i + (r0 > 8 and r0 < 9)) % 2 else MARBLE_LO, bone=b)
            g = wedge(a0, a1, r0, r1, .3); k = [(x, y, .012) for x, y in g]                                      # a thin gold inlay
            for p, q in zip(k, k[1:] + k[:1]):
                p, q = Vector(p), Vector(q); n = (q - p).cross(Vector((0, 0, 1))).normalized() * .035; m.face([p - n, q - n, q + n, p + n], (6, 5, 44), bone=b)
        else:
            w = [(x + u(-.09, .09), y + u(-.09, .09)) for x, y in wedge(a0, a1, r0, r1, .1)]
            m.slab(w, -.5, 0, OBSID if i % 2 else OBSID_LO, bone=b, bevel=.07); m.slab(wedge(a0, a1, r0, r1, .02), -.44, -.1, MAG, bone=b, bevel=.02, flat=False)
        m.rock((c[0], c[1], -.95), (1.9, 1.7, 1.5), (OBSID_LO if void else MARBLE_LO), n=12, bone=b)
        m.tube([((c[0], c[1], -1.3), .45), ((c[0] + u(-.3, .3), c[1] + u(-.3, .3), -2.6 - u(0, 1.4)), 0)], 5, OBSID if void else MARBLE_LO, bone=b)
        if r1 == R_OUT:
            if void:
                for t in (.25, .7): p = pol(a0 + (a1 - a0) * t, 12.45); m.tube([((*p[:2], -.3), .16), ((p[0] * 1.02, p[1] * 1.02, .3 + u(0, .5)), .1), ((p[0] * 1.05, p[1] * 1.05, .8 + u(0, .8)), 0)], 5, (MAG_HOT if t < .5 else OBSID), bone=b)
            else:
                m.slab(wedge(a0, a1, 12.3, 12.75), -.1, .22, GOLD, bone=b); p = pol((a0 + a1) / 2, 12.52); m.tube([((*p[:2], .2), .13), ((*p[:2], .5), .09), ((*p[:2], .85), 0)], 4, VIOLET_HI, bone=b)
    return m
def sector_anims(out):
    for s, rig in RIGS.items():
        lag = lambda i: .05 * ((i * 5) % 8)
        def fall(t):
            o = {}
            for i in range(8):
                f = max(0, (t - .3 - lag(i)) / .4); j = 3 * math.sin(40 * t + i * 2) if t < .3 + lag(i) else 0
                o[f"c{i}"] = {"move": (0, j + 1900 * f * f, 0), "turn": (30 * f * (1 if i % 2 else -1), 12 * f, 22 * f * (1 if i % 3 else -1))}
            return o
        def rise(t):
            o = {}
            for i in range(8): f = 1 - ease(min(1, max(0, (t - lag(i)) / .55))); o[f"c{i}"] = {"move": (0, 1300 * f, 0), "turn": (40 * f * (1 if i % 2 else -1), 30 * f, 26 * f)}
            return o
        animation(out, rig, f"sundered_sector_{s}_fall", 120, 3, fall, loop=False); animation(out, rig, f"sundered_sector_{s}_rise", 90, 3, rise, loop=False)

# ---------------------------------------------------------------- what stands still
def inner(void):
    m = Model(None, 70 + void); u = m.rng.uniform; col = (OBSID, OBSID_LO) if void else (MARBLE_LO, MARBLE)
    for r0, r1, n in ((R_IN, 4.35, 12), (4.35, R_MID, 16)):
        for i in range(n):
            a0, a1 = (2 * math.pi * (i + d + .5 * (r0 > 3)) / n for d in (0, 1)); w = wedge(a0, a1, r0, r1, .1 if void else .045)
            if void: w = [(x + u(-.06, .06), y + u(-.06, .06)) for x, y in w]
            m.slab(w, -.6, 0, col[(i + (r0 > 3)) % 2], bevel=.07 if void else .05)
            if void: m.slab(wedge(a0, a1, r0, r1, .02), -.5, -.1, MAG, bevel=.02, flat=False)
    for i in range(24):                                 # the pit's lip and its throat
        a0, a1 = (2 * math.pi * (i + d) / 24 for d in (0, 1)); m.slab(wedge(a0, a1, 2.42, 2.72, .01), -.6, .1, MAG if void and i % 3 == 0 else OBSID if void else GOLD, bevel=.04)
        q = [pol(a0, 2.6, -.4), pol(a1, 2.6, -.4), pol(a1, 1.7, -5), pol(a0, 1.7, -5)]; m.face(q, (54, 7, 26) if void and i % 2 else (48, 4, 14), both=True); q = [pol(a0, 1.7, -5), pol(a1, 1.7, -5), pol(a1, .9, -9), pol(a0, .9, -9)]; m.face(q, (48, 3, 6), both=True)
    for i in range(16):
        a = 2 * math.pi * i / 16; p = pol(a, 4.6 + u(-.8, .8), -1.1); m.rock(p, (2.2, 2.0, 1.6), OBSID_LO if void else MARBLE_LO, n=12); p = pol(a, 4.4, -1.6); m.tube([(p, .6), (pol(a, 3.8, -4.4 - u(0, 2)), 0)], 5, OBSID if void else MARBLE_LO)
    if not void:                                        # sixteen gold rays point at the god
        for i in range(16): a = 2 * math.pi * i / 16; m.face([pol(a - .02, 2.8, .013), pol(a, 6.2 if i % 2 == 0 else 4.6, .013), pol(a + .02, 2.8, .013)], (6, 5, 44), both=True)
    return m
def pillar(m, a, r, z0, z1, col, trim, light, rad=.62, broken=False, flip=False):
    x, y, _ = pol(a, r); h = z1 - z0; e = [(0, 1.35), (.05, 1.35), (.07, 1), (.5, .92), (.9, .88)] + ([] if broken else [(.92, 1.3), (1, 1.4)])
    P = lambda t: (x, y, z1 - h * t if flip else z0 + h * t)
    m.tube([(P(t), rad * k) for t, k in e], 8, col)
    if broken: m.tube([(P(.9), rad * .84), (P(.99), rad * .3)], 5, col, phase=.4)
    for t in (.12, .86): m.tube([(P(t), rad * 1.12), (P(t + .035), rad * 1.12)], 8, trim)
    b = P(0); s = 1 if flip else -1; m.rock((x, y, b[2] + s * .5), (2.1, 2.1, 1.4), col, n=14); m.tube([((x, y, b[2] + s * .9), .6), ((x, y, b[2] + s * 3.0), 0)], 5, col)
    m.ball((x, y, P(1)[2] + (-s) * (.7 if not broken else .3) * (1 if not flip else 1)), .26, light, 1)
def stars(m, n, r0, r1, z0, z1, cols, size=(.05, .16)):
    u = m.rng.uniform
    for i in range(n):
        p = Vector(pol(u(0, 6.283), u(r0, r1), u(z0, z1))); s = u(*size); m.hull([p + Vector(d) * s for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1.7), (0, 0, -1.7))], cols[i % len(cols)], flat=False)
def reliquary_far():
    m = Model(None, 81)
    for k in range(12):
        a = 2 * math.pi * (k + .5) / 12; b = k in (1, 4, 6, 9); pillar(m, a, 16.4 + .6 * (k % 2), -1.2 - .5 * (k % 3), (2.2 if b else 4.7) + .4 * (k % 2), MARBLE, GOLD, VIOLET_HI, broken=b)
    for k in (2, 3, 7, 8, 10, 11):                       # arches between some of them
        a0, a1 = (2 * math.pi * (k + d) / 12 for d in (.5, 1.5)); path = [(pol(a0 + (a1 - a0) * t, 16.6, 4.6 + 1.7 * math.sin(math.pi * t)), .3) for t in (0, .2, .4, .6, .8, 1)]
        if k in (3, 8): path = path[:3]
        m.tube(path, 5, GOLD if k % 2 else MARBLE)
    u = m.rng.uniform
    for k in range(26): p = pol(u(0, 6.28), u(13.8, 21), u(-6, -1.5)); s = u(.5, 1.7); m.rock(p, (s, s * u(.6, 1), s * u(.6, 1.2)), MARBLE_LO if k % 3 else GOLD, turn=(u(0, 90), u(0, 90), 0), n=10)
    stars(m, 110, 17, 27, -9, 13, [(7, 2, 110), (47, 5, 96), (33, 4, 104), (7, 4, 100)]); return m
ASTRO = Rig(FRAME_MAP_START + 12, {"a": (None, (0, 0, 3.0)), "b": (None, (0, 0, 3.0)), "c": (None, (0, 0, 3.0))})
def astrolabe():
    m = Model(ASTRO, 82)
    for bone, r, n, th, tilt in (("a", 22.4, 40, .24, .24), ("b", 24.2, 40, .2, -.36), ("c", 26.0, 44, .28, .52)):
        P = lambda a, q=0: Vector(((r + q) * math.cos(a), (r + q) * math.sin(a) * math.cos(tilt), 3.0 + (r + q) * math.sin(a) * math.sin(tilt)))
        for i in range(n):
            if i % 10 == 9: continue
            a0, a1 = (2 * math.pi * (i + d) / n for d in (.04, .96)); m.hull([P(a, q) + Vector((0, 0, z)) for a in (a0, a1) for q in (-th, th) for z in (-th, th)], GOLD if bone != "b" else MARBLE, bone=bone)
        for i in range(5): a = 2 * math.pi * i / 5; m.ball(P(a), (.75 if i else 1.4), (VIOLET, VIOLET_HI, (33, 5, 70), (5, 6, 60), VIOLET)[i], 2 if not i else 1, bone=bone, flat=False)
    return m
def unmade_far():
    m = Model(None, 91); u = m.rng.uniform
    for k in range(12):                                  # the same pillars, hanging from nothing
        a = 2 * math.pi * (k + .5) / 12
        if k in (0, 11): continue
        pillar(m, a, 16.4 + .6 * (k % 2), .6 + .7 * (k % 3), 5.2 + .5 * (k % 2), OBSID, MAG, MAG_HOT, broken=k % 3 == 0, flip=True)
    for k in range(34): p = pol(u(0, 6.28), u(13.8, 22), u(-6, 7)); s = u(.4, 1.8); m.rock(p, (s, s * u(.6, 1), s * u(.6, 1.4)), OBSID if k % 3 else OBSID_LO, turn=(u(0, 90), u(0, 90), 0), n=10)
    for k in range(18):
        a = u(0, 6.28); p = Vector(pol(a, u(14, 17.5), u(-4, -1))); d = Vector((u(-.6, .6), u(-.6, .6), 1)).normalized(); l = u(1.6, 4)
        m.tube([(p, .1), (p + d * l * .3, .32), (p + d * l, 0)], 5, MAG if k % 2 else MAG_HOT)
    stars(m, 80, 17, 27, -9, 13, [(55, 6, 80), (49, 6, 60), (56, 3, 110)]); return m
SUN = Rig(FRAME_MAP_START + 13, {"s": (None, (0, 24, 7.5)), "d": (None, (0, 24, 7.5)), "e": (None, (0, 24, 7.5))})
def black_sun():
    m = Model(SUN, 92); c = Vector((0, 24, 7.5)); m.ball(c, 4.6, (48, 2, 2), 3, bone="s", flat=False)
    for i in range(32):
        a0, a1 = (2 * math.pi * (i + d) / 32 for d in (0, 1)); m.face([c + Vector((r * math.cos(a), .4, r * math.sin(a))) for r, a in ((4.5, a0), (4.95, a0), (4.95, a1), (4.5, a1))], (56, 3, 118), both=True, bone="s")
    for bone, r0, r1, n, t in (("d", 5.6, 7.6, 30, .28), ("e", 8.1, 9.2, 26, .28)):
        for i in range(n):
            a = 2 * math.pi * i / n; w = 2 * math.pi / n * .85; P = lambda a, r: c + Vector((r * math.cos(a), -r * math.sin(a) * math.cos(t), r * math.sin(a) * math.sin(t)))
            r2 = r1 - (i % 3) * .45; m.hull([P(a, r0) + Vector((0, 0, .06)), P(a + w, r0), P(a + w * .8, r2), P(a + w * .1, r2 - .3), P(a + w * .5, (r0 + r2) / 2) + Vector((0, 0, .22))], (MAG_HOT, MAG, (55, 5, 90))[i % 3], bone=bone, flat=False)
    return m

# ---------------------------------------------------------------- inside the god
HRINGS = [(5.0, 6.7, 14), (6.7, 8.6, 16)]
HRIG = [Rig(FRAME_MAP_START + 14 + k, {f"p{i}": (None, pol(2 * math.pi * (i + .5) / n, (r0 + r1) / 2, -.3)) for i in range(n)}) for k, (r0, r1, n) in enumerate(HRINGS)]
def heart_ring(k):
    m = Model(HRIG[k], 100 + k); r0, r1, n = HRINGS[k]; u = m.rng.uniform
    for i in range(n):
        a0, a1 = (2 * math.pi * (i + d) / n for d in (0, 1)); w = [(x + u(-.07, .07), y + u(-.07, .07)) for x, y in wedge(a0, a1, r0, r1, .08)]
        m.slab(w, -.6, 0, FLESH if i % 2 else FLESH_LO, bevel=.09, bone=f"p{i}"); m.slab(wedge(a0, a1, r0, r1, .02), -.5, -.1, (62, 7, 40), bevel=.02, flat=False, bone=f"p{i}"); c = pol((a0 + a1) / 2, (r0 + r1) / 2, -1.1); m.rock(c, (1.6, 1.6, 1.5), FLESH_LO, n=11, bone=f"p{i}")
    return m
def heart_far():
    m = Model(None, 105); u = m.rng.uniform
    for r0, r1, n in ((1.5, 3.2, 10), (3.2, 5.0, 12)):
        for i in range(n):
            a0, a1 = (2 * math.pi * (i + d) / n for d in (0, 1)); w = [(x + u(-.05, .05), y + u(-.05, .05)) for x, y in wedge(a0, a1, r0, r1, .08)]; m.slab(w, -.7, 0, FLESH_LO if i % 2 else FLESH, bevel=.09); m.slab(wedge(a0, a1, r0, r1, .02), -.6, -.1, (62, 7, 40), bevel=.02, flat=False)
    for i in range(12): a = 2 * math.pi * i / 12; m.rock(pol(a, 3.4, -1.3), (2, 2, 1.8), FLESH_LO, n=12)
    for i in range(16):                                  # its ribs, and the glow behind them
        a = 2 * math.pi * (i + .5) / 16; s = 1.0 if math.cos(a) > -.5 else .55
        m.tube([(pol(a, 10.0, -5), .5), (pol(a, 11.2, -1.4), .52), (pol(a, 12.8, 1.2), .44), (pol(a, 14.0, 3.2 * s), .32), (pol(a, 14.2, 5.0 * s), 0)], 6, BONE)
        for t in (0, 1): b = a + math.pi / 16; p = pol(b + u(-.1, .1), 13.6 + 1.6 * t, -3.4 + 2.6 * t); m.rock(p, (4.6, 2.6, 3.8), FLESH_LO if (i + t) % 2 else FLESH, n=14, turn=(0, 0, -math.degrees(b)))
        b = a + math.pi / 16; m.tube([(pol(b, 10.9, -5), .22), (pol(b + .05, 11.7, -1.4), .3), (pol(b - .05, 12.9, .8), .22), (pol(b + .04, 13.8, 2.8), 0)], 5, (62, 7, 46))
    stars(m, 40, 4, 10, -8, -2, [(62, 7, 60), (0, 7, 50)], (.08, .22)); return m
HEART = Rig(FRAME_MAP_START + 16, {"h": (None, (0, 0, 2.2)), "v": ("h", (0, 0, 2.2)), "s1": (None, (0, 0, 2.2)), "s2": (None, (0, 0, 2.2))}, faces=2)
def heart_npc():
    m = Model(HEART, 110); m.rock((0, 0, 2.2), (2.5, 2.3, 2.9), shade(62, 7, 40, 12, 6, 4), n=34, square=.95, rough=.14, bone="h"); u = m.rng.uniform
    for i in range(9): a = i * 2.4; z = 1.45 + .19 * i; p = Vector((1.16 * math.cos(a), 1.08 * math.sin(a), z)); m.rock(p, (.6, .6, .42), (1, 7, 84), n=9, bone="v", face=2)
    for i in range(5): a = 2 * math.pi * i / 5; m.tube([((.6 * math.cos(a), .55 * math.sin(a), 3.3), .3), ((.9 * math.cos(a), .85 * math.sin(a), 4.3), .2), ((1.8 * math.cos(a + .4), 1.7 * math.sin(a + .4), 5.8), 0)], 6, (61, 6, 30) if i % 2 else (0, 7, 58), bone="h")
    for i in range(6): a = 2 * math.pi * i / 6; m.tube([((.4 * math.cos(a), .4 * math.sin(a), 1.3), .2), ((.9 * math.cos(a), .9 * math.sin(a), .6), .15), ((1.3 * math.cos(a + .3), 1.3 * math.sin(a + .3), -.1), .06)], 5, FLESH, bone="h")
    for bone, r, n, z in (("s1", 1.95, 6, 2.5), ("s2", 2.35, 5, 1.8)):  # the shell it wore, still turning round it
        for i in range(n): a = 2 * math.pi * i / n; p = Vector((r * math.cos(a), r * math.sin(a), z)); m.rock(p, (.34, .5, .8), shade(7, 1, 80, 12, 5, 6), n=10, bone=bone, turn=(0, 0, math.degrees(a))); m.ball(p * 1.0 + Vector((0, 0, .55)), .08, (62, 7, 70), 1, bone=bone, face=2)
    return m
def beat(t): k = math.exp(-((t - .12) / .05) ** 2) + .7 * math.exp(-((t - .3) / .06) ** 2); return k
def heart_anims(out):
    turn = lambda t: {"s1": {"turn": (0, 256 * t / 6 * 1, 0), "move": (0, 8 * math.sin(6.283 * t), 0)}, "s2": {"turn": (0, -256 * t / 5, 0), "move": (0, -8 * math.sin(6.283 * t), 0)}}
    A = lambda n, c, h, p, **k: animation(out, HEART, n, c, h, p, **k)
    A("sundered_heart_beat", 60, 3, lambda t: {**turn(t), "h": {"scale": (128 + 20 * beat(t),) * 3}}, light=lambda t: {2: 34 * beat(t)})
    A("sundered_heart_attack", 60, 3, lambda t: {**turn(t), "h": {"scale": tuple(128 + v * math.sin(math.pi * t) ** 2 for v in (60, -20, 60))}, "s1": {"scale": (128 + 90 * math.sin(math.pi * t),) * 3, "turn": (0, 256 * t / 6, 0)}}, light=lambda t: {2: 60 * math.sin(math.pi * t)})
    A("sundered_heart_death", 150, 5, lambda t: {"h": {"scale": (max(1, 128 + 70 * beat((t * 4) % 1) * (t < .75) - (128 * ((t - .75) / .25) if t > .75 else 0)),) * 3}, "s1": {"scale": (128 + 700 * t * t, 128, 128 + 700 * t * t), "turn": (0, 300 * t, 0)}, "s2": {"scale": (128 + 700 * t * t, 128, 128 + 700 * t * t), "turn": (0, -300 * t, 0)}}, light=lambda t: {2: 70 * t}, loop=False)
    for k, rig in enumerate(HRIG):
        n = HRINGS[k][2]; sink = lambda t, n=n: {f"p{i}": {"move": (0, (3 * math.sin(50 * t + i) if t < .4 else 0) + 1700 * max(0, (t - .35 - .025 * ((i * 5) % n)) / .45) ** 2, 0), "turn": (24 * max(0, t - .4) * (1 if i % 2 else -1), 0, 20 * max(0, t - .4))} for i in range(n)}
        animation(out, rig, f"sundered_heart_ring{k}_fall", 120, 3, sink, loop=False)

# ---------------------------------------------------------------- the tears between the worlds
RIFT = Rig(FRAME_MAP_START + 17, {"o": (None, (0, 0, 1.6)), "i": (None, (0, 0, 1.6)), "p": (None, (0, 0, 1.6))})
def rift():
    m = Model(RIFT, 120); e = lambda k: [(k * .62 * math.sin(a), 0, 1.6 + k * 1.5 * math.cos(a)) for a in (2 * math.pi * i / 10 for i in range(10))]
    for y in (-.03, .03): o, i = e(1), e(.74); [m.face([(p[0], y, p[2]) for p in (o[j], o[(j + 1) % 10], i[(j + 1) % 10], i[j])], VIOLET_HI if j % 2 else MAG_HOT, both=True, bone="o", flat=False) for j in range(10)]
    m.face(e(.76), (48, 4, 6), both=True, bone="i"); m.face([(p[0] * .5, .02, 1.6 + (p[2] - 1.6) * .6) for p in e(.7)], (47, 7, 30), both=True, bone="i"); m.face([(p[0] * .5, -.02, 1.6 + (p[2] - 1.6) * .6) for p in e(.7)], (47, 7, 30), both=True, bone="i")
    for i in range(9): a = 2 * math.pi * i / 9; p = Vector((.95 * math.cos(a), .95 * math.sin(a), .5 + .28 * i)); m.hull([p + Vector(d) * .1 for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 2), (0, 0, -2))], VIOLET_HI if i % 2 else MAG_HOT, bone="p", flat=False)
    return m

def terrain(open_tile, cx, cz, reach):
    b = bytearray(); w = lambda n: b.extend((n >> 8, n & 255))
    for level in range(4):
        for x in range(64):
            for z in range(64):
                if level: w(0); continue
                d = math.hypot(x - cx, z - cz)
                if not open_tile(x - cx, z - cz): w(49 + 1)
                if d <= reach: w(2); w(1 + 58)          # transparent in the world, dark on the minimap, and clickable
                w(1); b.append(FLOOR)
    return bytes(b)
def in_pit(x, z): return max(abs(x), abs(z)) <= 2
def build(out, want_preview):
    M = os.path.join(out, "model"); AN = os.path.join(out, "anim"); locs = []; made = {}
    def loc(name, model, place, tile, at=(0, 0), **f): made[name] = model; model.save(os.path.join(M, name + ".bin"), (*at, 0)); locs.append(dict(name=name, model=name, place=place, tile=tile, **f))
    print("arena")
    # Things that stay put sit on different tiles of the pit, their models shifted back to the middle.
    loc("reliquary_inner", inner(0), "reliquary", (0, 0), (0, 0)); loc("reliquary_far", reliquary_far(), "reliquary", (1, 0), (1, 0)); loc("reliquary_astrolabe", astrolabe(), "reliquary", (-1, 0), (-1, 0), anim="sundered_astrolabe")
    loc("unmade_inner", inner(1), "unmade", (0, 0), (0, 0)); loc("unmade_far", unmade_far(), "unmade", (1, 0), (1, 0)); loc("unmade_sun", black_sun(), "unmade", (-1, 0), (-1, 0), anim="sundered_black_sun")
    loc("heart_far", heart_far(), "heart", (0, 0), (0, 0))
    for k in (0, 1): loc(f"heart_ring{k}", heart_ring(k), None, (0, 1 + k) if k == 0 else (0, -1), (0, 1) if k == 0 else (0, -1)); locs.append(dict(name=f"heart_ring{k}_fall", model=f"heart_ring{k}", place=None, anim=f"sundered_heart_ring{k}_fall"))
    for w, void in (("reliquary", 0), ("unmade", 1)):
        for s in ("n", "ne"):
            n = f"{w}_sector_{s}"; loc(n, _sector_local(s, void), None, None); locs += [dict(name=f"{n}_{v}", model=n, place=None, anim=f"sundered_sector_{s}_{v}") for v in ("fall", "rise")]
    loc("rift", rift(), None, None, anim="sundered_rift", actions=["Cross"], label="Tear in reality", desc="The other side of here."); locs.append(dict(name="rift_leave", model="rift", place=None, anim="sundered_rift", actions=["Leave"], label="Fading rift", desc="It leads somewhere that is only one place at a time."))
    heart_npc().save(os.path.join(M, "heart.bin")); sector_anims(AN); heart_anims(AN)
    # Pivots are relative to a model's own origin: the shifted models turn about the arena's middle.
    global ASTRO, SUN
    animation(AN, ASTRO, "sundered_astrolabe", 1500, 15, lambda t: {"a": {"turn": (0, 256 * t, 0)}, "b": {"turn": (0, -256 * t, 0)}, "c": {"turn": (0, 256 * t, 0)}})
    animation(AN, SUN, "sundered_black_sun", 900, 12, lambda t: {"d": {"turn": (0, 256 * t, 0)}, "e": {"turn": (0, -256 * t, 0)}, "s": {"scale": (128 + 3 * math.sin(12.566 * t),) * 3}})
    animation(AN, RIFT, "sundered_rift", 120, 4, lambda t: {"p": {"turn": (0, 256 * t, 0)}, "o": {"scale": (128 + 14 * math.sin(6.283 * t), 128 + 7 * math.sin(6.283 * t + 2), 128)}, "i": {"scale": (128 + 14 * math.sin(6.283 * t), 128 + 7 * math.sin(6.283 * t + 2), 128)}})
    ring = lambda r: (lambda x, z: not in_pit(x, z) and math.hypot(x, z) <= r); regions = []
    for name, r, reach in (("reliquary", 12.3, 13.6), ("unmade", 12.3, 13.6), ("heart", 8.2, 9.4)):
        cx, cy = CENTRES[name]; f = ring(r) if name != "heart" else (lambda x, z: max(abs(x), abs(z)) > 1 and math.hypot(x, z) <= 8.2)
        write(os.path.join(out, f"terrain_{name}.bin"), terrain(f, cx & 63, cy & 63, reach)); regions.append(dict(place=name, region=((cx >> 6) << 8) | (cy >> 6), centre=[cx, cy]))
    if want_preview:
        turned = lambda s, void: [made[f"{'unmade' if void else 'reliquary'}_sector_{s}"]]
        preview(os.path.join(out, "preview-arena-%02d.png"), [([made["reliquary_inner"], made["reliquary_far"], made["reliquary_astrolabe"]] + turned("n", 0), None, 0), ([made["unmade_inner"], made["unmade_far"], made["unmade_sun"]] + turned("n", 1), None, 0),
            ([made["heart_far"], made["heart_ring0"], made["heart_ring1"]], None, 0), (turned("ne", 0), None, 20), (turned("ne", 1), None, 20), ([made["rift"]], None, 20)], size=640, ortho=46, look=(0, 0, 1), pitch=58, samples=4)
    return dict(locs=locs, regions=regions)
def _sector_local(s, void):
    m = sector(s, void); at = Vector((*SHAPE[s][1], 0))
    for p in m.parts: [setattr(v, "co", v.co - at) for v in p[1].verts]
    return m
# The shifted models' rigs: their pivots move with them.
def _shift(rig, at): rig.bones = {n: (p, (x - at[0], y - at[1], z)) for n, (p, (x, y, z)) in rig.bones.items()}
_shift(ASTRO, (-1, 0)); _shift(SUN, (-1, 0)); _shift(HRIG[0], (0, 1)); _shift(HRIG[1], (0, -1))
