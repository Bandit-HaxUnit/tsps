"""What Lampholm's pieces share: the lamp, the veil in a gate, and the one skeleton that makes both of them breathe (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Every gate stands on 3 by 3 tiles, turned to
the middle of the island; the one that is put near where an area's visitors arrive is the same gate, looking south.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path += [os.path.join(HERE, p) for p in ("../faelwyn", "../sanctevere", "../harrowfield", "..", "../library", "../mascarelle", "../asterfell", "../sundered")]
from fbase import *
from fbase import leafsign, moonsign, _ring as ringsign
from kit import Rig, Model
import bmesh
HERE = os.path.dirname(os.path.abspath(__file__))              # the borrowed modules have one of their own
PIECES.clear()
RIG = Rig(30720, {"all": (None, (0, 0, 0)), "veil": ("all", (0, 0, 1.6)), "lamp": ("all", (0, 0, 0))}, faces=2)
IRONL, IRONM, WARM, WARM2, HOT = (42, 1, 16), (42, 1, 30), (7, 7, 84), (6, 7, 66), (9, 5, 116)
ROCK, ROCK2, ROCK3 = (41, 1, 34), (42, 1, 26), (40, 1, 46)
def rigged(seed): c = Model(RIG, seed); c.bone = "all"; return c
def turned_(c, bearing):
    """Turns a finished piece that looks south so that it looks at the middle from this bearing (0 north, 90 east)."""
    m = rotation((0, 0, -bearing))
    for _, bm, *_r in c.parts:
        for v in bm.verts: v.co = Vector(m @ A(*v.co))
        bm.normal_update()
    return c
def lamp(c, x, y, z, flame=WARM, s=1.0, hang=.35, lit=True):
    """The same lamp for every world: an iron cage on a hook. z is the top of it."""
    c.tube([((x, y, z + hang), .018 * s), ((x, y, z), .018 * s)], 4, IRONM); c.tube([((x, y, z + .06 * s), .02 * s), ((x, y, z), .10 * s), ((x, y, z - .06 * s), .17 * s)], 6, W(IRONL)); c.tube([((x, y, z - .46 * s), .17 * s), ((x, y, z - .53 * s), .13 * s), ((x, y, z - .58 * s), .03 * s)], 6, W(IRONL))
    [c.tube([((x + S_(a) * .15 * s, y + C_(a) * .15 * s, z - .05 * s), .014 * s), ((x + S_(a) * .15 * s, y + C_(a) * .15 * s, z - .48 * s), .014 * s)], 3, IRONM) for a in range(0, 360, 60)]
    if lit: c.tube([((x, y, z - .46 * s), .05 * s), ((x, y, z - .36 * s), .10 * s), ((x, y, z - .10 * s), 0)], 6, HOT, bone="lamp", face=2, flat=False); c.tube([((x, y, z - .46 * s), .13 * s), ((x, y, z - .27 * s), .145 * s), ((x, y, z - .07 * s), .13 * s)], 6, flame, bone="lamp", face=2, flat=False, alpha=110)
    else: c.tube([((x, y, z - .46 * s), .03 * s), ((x, y, z - .34 * s), .012 * s)], 4, (0, 0, 8))
def veil(c, pts, cols, y=0, dots=14, seed=3):
    """What you step through: sheets of coloured light, one in front of the other, with sparks in them. pts: the opening, (x, z)."""
    g = random.Random(seed); mz = sum(z for _, z in pts) / len(pts); n = len(cols)
    for k, col in enumerate(cols):
        f = 1 - .24 * k; q = [(x * f, mz + (z - mz) * f) for x, z in pts]; q = q if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) > 0 else q[::-1]
        for s in (-1, 1): c.face([(x, y + s * (.02 + .03 * k), z) for x, z in (q if s < 0 else q[::-1])], col, bone="veil" if k else "all", face=1, flat=False, alpha=[70, 96, 120, 60][min(k, 3)])
    for k in range(dots):
        a = 137.5 * k; r = math.sqrt((k + .5) / dots) * .82; x, z = S_(a) * r * max(p[0] for p in pts), mz + C_(a) * r * (max(p[1] for p in pts) - mz); s = g.uniform(.025, .06); yy = y + g.choice((-1, 1)) * g.uniform(.10, .2)
        c.hull([(x + dx * s, yy + dy * s, z + dz * s * 1.6) for dx, dy, dz in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))], tone(cols[-1], 14), bone="veil", face=2, flat=False)
arch = lambda w, spring, top, n=9: [(-w, .08), (w, .08)] + [(w * math.cos(math.pi * k / n), spring + (top - spring) * math.sin(math.pi * k / n)) for k in range(n + 1)]
def step(c, col, col2=None, w=1.45, d=.85):
    """The stone every gate stands on."""
    r = c.rng; c.slab([(-w, -d), (w, -d), (w + .08, 0), (w, d), (-w, d), (-w - .08, 0)], -.4, .08, W(col, 5), bevel=.04); [c.slab([(-w + .1 + k * (2 * w - .2) / 4 + .01, -d - .30), (-w + .1 + (k + 1) * (2 * w - .2) / 4 - .01, -d - .30), (-w + .1 + (k + 1) * (2 * w - .2) / 4 - .01, -d + .04), (-w + .1 + k * (2 * w - .2) / 4 + .01, -d + .04)], -.3, .035 + r.uniform(0, .015), tone(col2 or col, r.uniform(-7, 5)), bevel=.02) for k in range(4)]
