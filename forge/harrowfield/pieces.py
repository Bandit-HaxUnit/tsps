"""Harrowfield's scenery: every wall, roof, tree, crop and landmark, modelled by script (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint. Walls stand on the west edge of their tile (x = -.5)
and look the same from both sides, so a north or south wall can stand on the tile outside.
"""
import os, sys, math, random
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."), os.path.join(os.path.dirname(os.path.abspath(__file__)), "../library")]
from folk import *
from kit import Model, Rig, animation
from mathutils import Vector
PIECES = {}
def piece(name, size=(1, 1), shape=10, clip=2, label=None, examine=None, actions=(), light=(22, 22), low=True, **more):
    """clip: 0 walk through, 1 stops walkers only, 2 also stops shots."""
    def add(f): PIECES[name] = dict(name=name, make=f, size=list(size), shape=shape, clip=clip, label=label, examine=examine, actions=list(actions), light=list(light), **more); return f
    return add
def new(seed=1): return Model(None, seed)
STONE, PALE, DARK = (7, 1, 50), (7, 1, 66), (8, 0, 32); OAK, OLD, PLANK = (5, 2, 24), (6, 1, 34), (5, 2, 34); PLASTER = (7, 2, 82); THATCH = (7, 3, 48); SLATE = (38, 1, 36); IRON = (10, 0, 24); GOLD = (7, 5, 48); GLOW = (7, 6, 82); MOSS = (13, 3, 30); LEATHER = (5, 3, 26)
FLAG, FLAG2 = (1, 5, 34), (8, 5, 56)
def box(c, lo, hi, colour, turn=0, about=None, rough=0, **k):
    m = rotation((0, 0, turn)); o = A(*(about or [(a + b) / 2 for a, b in zip(lo, hi)])); r = c.rng
    return c.hull([tuple(o + m @ (A(x, y, z) - o) + A(*[r.uniform(-rough, rough) for _ in range(3)])) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])], colour, flat=k.pop("flat", True), **k)
def beam(c, a, b, w, colour, d=None, **k): return c.tube([(a, w * .707), (b, w * .707)], 4, colour, phase=math.pi / 4, squash=(d or w) / w, flat=True, **k)
def stones(c, y0, y1, z0, z1, x, t, colour, course=.34, seed=1, spread=7, hole=None):
    """Rough coursed stone on the plane x: hole(y, z) leaves an opening."""
    rng = random.Random(seed); z = z0; row = 0; box(c, (x - t * .8, y0, z0), (x + t * .8, y1, z1 - .06), tone(colour, -14)) if not hole else None
    while z < z1 - .02:
        h = min(course * rng.uniform(.85, 1.15), z1 - z); h = z1 - z if z1 - z - h < .1 else h; y = y0 - (.22 if row % 2 else 0)
        while y < y1 - .01:
            l = rng.uniform(.40, .66); a, b = max(y, y0), min(y + l, y1); b = y1 if y1 - b < .09 else b; y = max(y + l, b) if b == y1 else y + l
            if b - a < .05 or (hole and hole((a + b) / 2, z + h / 2)): continue
            q = t + rng.uniform(-.012, .022); col = tone(colour if rng.random() > .10 else MOSS, rng.uniform(-spread, spread)); g = .012
            c.hull([(x + s * (q - e), yy + (e * .7 if yy < (a + b) / 2 else -e * .7), zz) for s in (-1, 1) for e, za, zb in ((0, z + g, z + h - g),) for yy in (a + g, b - g) for zz in (za, zb)], col, flat=True)
        z += h; row += 1

# ---------------------------------------------------------------- walls (one tile, on the west edge)
H = 2.15
def cottage(kind, seed=1):
    c = new(seed); x = -.5; r = c.rng; wood = worn(OAK, 5); door = kind == "door"
    if door: [stones(c, a, b, 0, .34, x, .085, STONE, .34, seed) for a, b in ((-.5, -.40), (.40, .5))]
    else: stones(c, -.5, .5, 0, .34, x, .085, STONE, .34, seed)
    plaster = lambda n, p: tone(PLASTER, round(grain(p, .5) * 5) - (12 if p.z < .5 else 0) - (6 if p.z > 1.9 else 0))
    def panel(y0, y1, z0, z1): c.hull([(x + s * (.045 + r.uniform(0, .012)), y, z) for s in (-1, 1) for y in (y0, y1) for z in (z0, z1)], plaster, flat=False)
    if door:
        panel(-.42, .42, 1.78, H); beam(c, (x, -.5, 1.78), (x, .5, 1.76), .15, wood); [beam(c, (x, s * .43, 0), (x, s * .43, 1.8), .13, wood) for s in (-1, 1)]
        for k in range(4): box(c, (x + .06 + .185 * k, .37, .04), (x + .235 + .185 * k, .42, 1.70), tone(PLANK, r.uniform(-5, 5)))      # its leaf stands open
        [box(c, (x + .05, .355, z), (x + .72, .435, z + .06), IRON) for z in (.35, 1.3)]; c.ball((x + .68, .34, .85), .035, GOLD, 1)
        box(c, (x - .28, -.42, -.05), (x + .22, .42, .05), worn(STONE, 6), rough=.012)
    elif kind == "window":
        panel(-.5, .5, .34, .85); panel(-.5, .5, 1.55, H); [panel(a, b, .85, 1.55) for a, b in ((-.5, -.28), (.28, .5))]
        [beam(c, (x, -.32, z), (x, .32, z), .10, wood) for z in (.85, 1.55)]; [beam(c, (x, s * .28, .85), (x, s * .28, 1.55), .09, wood) for s in (-1, 1)]
        box(c, (x - .02, -.25, .88), (x + .02, .25, 1.52), lambda n, p: tone((7, 5, 66), 8 if p.z < 1.2 else 0)); [beam(c, (x, a, .86), (x, a + .001, 1.54), .035, OAK, .09) for a in (-.09, .09)]; beam(c, (x, -.26, 1.2), (x, .26, 1.2), .035, OAK, .09)
        for s in (-1, 1):
            for t in (-1, 1): box(c, (x + t * .07 - .02, s * .30 if s > 0 else -.52, .84), (x + t * .07 + .02, .52 if s > 0 else -.30, 1.56), tone((37, 3, 30) if seed % 2 else (1, 4, 28), r.uniform(-3, 3)))
        box(c, (x - .24, -.32, .70), (x - .06, .32, .82), worn(PLANK, 5)); [c.rock((x - .15, -.26 + .105 * k, .87), (.13, .13, .15), tone([(1, 5, 42), (13, 4, 34), (8, 5, 60), (52, 3, 48)][(k + seed) % 4], r.uniform(-4, 4)), n=7) for k in range(6)]
    else: panel(-.5, .5, .34, H)
    if not door:
        beam(c, (x, -.5, .37), (x, .5, .37), .13, wood)
        if kind == "plain": beam(c, (x, -.5, 1.20), (x, .5, 1.22), .10, wood)
        if kind == "brace": beam(c, (x, -.46, .40), (x, .46, 1.98), .11, wood); beam(c, (x, .02, 1.22), (x, -.46, 2.0), .09, wood)
        if kind == "cross": [beam(c, (x, s * .46, .42), (x, -s * .46, 1.98), .10, wood) for s in (-1, 1)]
    beam(c, (x, -.52, H - .06), (x, .52, H - .06), .16, wood); [beam(c, (x, s * .5, 0), (x, s * .5, H), .15, worn(OAK, 4)) for s in (-1, 1)]; return c
for k in ("plain", "brace", "cross", "window", "door"): piece(f"cottage_{k}", shape=0, clip=0 if k == "door" else 2, wall=True)(lambda k=k: cottage(k, 1 + len(k)))
piece("cottage_window2", shape=0, wall=True)(lambda: cottage("window", 4))
def stonewall(kind, seed=1, h=2.3, colour=STONE):
    c = new(seed); x = -.5; r = c.rng
    if kind == "door":
        arch = lambda y, z: abs(y) < .40 and z < 1.35 + math.sqrt(max(0, .16 - y * y)) * 1.1; stones(c, -.5, .5, 0, h, x, .12, colour, .36, seed, hole=arch); pts = [(x, .43 * math.cos(math.pi * k / 7), 1.35 + .52 * math.sin(math.pi * k / 7)) for k in range(8)]
        [c.hull([(x + s * .15, y * f, 1.35 + (z - 1.35) * f) for s in (-1, 1) for (_, y, z) in (a, b) for f in (.9, 1.3)], tone(PALE, r.uniform(-6, 5)), flat=True) for a, b in zip(pts, pts[1:])]; [box(c, (x - .15, s * .47 - .09, 0), (x + .15, s * .47 + .06, 1.36), tone(PALE, r.uniform(-6, 5)), rough=.01) for s in (-1, 1)]; box(c, (x - .3, -.42, -.05), (x + .25, .42, .05), worn(PALE, 6), rough=.012)
    elif kind == "window":
        slit = lambda y, z: abs(y) < .17 and .75 < z < 1.75; stones(c, -.5, .5, 0, h, x, .12, colour, .36, seed, hole=slit); box(c, (x - .03, -.24, .7), (x + .03, .24, 1.85), lambda n, p: ((1, 5, 44), (37, 5, 48), (8, 6, 66), (13, 4, 40))[int((p.y + 1) * 9 + (p.z * 5)) % 4]); [box(c, (x - .15, s * .20 - .05, .66), (x + .15, s * .20 + .05, 1.78), tone(PALE, r.uniform(-4, 5))) for s in (-1, 1)]
        c.hull([(x + s * .15, y, z) for s in (-1, 1) for y, z in ((-.25, 1.76), (.25, 1.76), (0, 2.02), (-.16, 1.76), (.16, 1.76))], PALE, flat=True); box(c, (x - .17, -.28, .60), (x + .17, .28, .70), PALE)
    else: stones(c, -.5, .5, 0, h, x, .12, colour, .36, seed)
    box(c, (x - .15, -.51, h - .10), (x + .15, .51, h), worn(PALE, 6)); return c
for k in ("plain", "window", "door"): piece(f"stone_{k}", shape=0, clip=0 if k == "door" else 2, wall=True)(lambda k=k: stonewall(k, 3 + len(k)))
piece("stone_plain2", shape=0, wall=True)(lambda: stonewall("plain", 21))
def barnwall(kind, seed=1):
    c = new(seed); x = -.5; r = c.rng; y = -.5
    while y < .49:
        w = r.uniform(.12, .2); w = .5 - y if .5 - y - w < .08 else w; top = H - r.uniform(0, .05); low = r.uniform(0, .10)
        if kind == "door" and abs(y + w / 2) < .42: low = 1.85
        box(c, (x - .035 - r.uniform(0, .02), y + .006, low), (x + .035 + r.uniform(0, .02), y + w - .006, top), tone(PLANK if r.random() > .15 else OLD, r.uniform(-7, 7))); y += w
    for z in ((.35, 1.55) if kind != "door" else (1.95,)): beam(c, (x, -.5, z), (x, .5, z), .10, worn(OAK, 5), .16)
    if kind == "hatch": box(c, (x - .08, -.24, .8), (x + .08, .24, 1.4), tone(OAK, -8)); [box(c, (x - .10, -.24, z), (x + .10, .24, z + .05), IRON) for z in (.9, 1.25)]
    [beam(c, (x, s * .5, 0), (x, s * .5, H), .17, worn(OAK, 5)) for s in (-1, 1)]; return c
for k in ("plain", "hatch", "door"): piece(f"barn_{k}", shape=0, clip=0 if k == "door" else 2, wall=True)(lambda k=k: barnwall(k, 5 + len(k)))
@piece("wattle", shape=0, clip=1, wall=True)
def wattle():
    c = new(4); x = -.5
    for k in range(4): y = -.5 + k / 3; c.tube([((x, y, -.15), .042), ((x + .01, y, .72 + .07 * (k % 2)), .034)], 4, worn(OLD, 6))
    for j in range(4): z = .12 + .16 * j; [box(c, (x + s_ * .035 - .028, -.5 + k / 3 - .01, z - .06), (x + s_ * .035 + .028, -.5 + (k + 1) / 3 + .01, z + .06), tone((6, 2, 34), c.rng.uniform(-8, 8)), rough=.012) for k in range(3) for s_ in [1 if (k + j) % 2 else -1]]
    return c
@piece("drystone", shape=0, clip=1, wall=True)
def drystone():
    c = new(5); x = -.5
    for j, (z, t, n) in enumerate(((.10, .20, 3), (.30, .17, 4), (.48, .14, 3))): [c.rock((x + c.rng.uniform(-.02, .02), -.5 + (k + .5 * (j % 2)) / n + (.5 / n if not j % 2 else 0), z), (t * 2, 1.08 / n, .24), tone(STONE if c.rng.random() > .2 else MOSS, c.rng.uniform(-9, 8)), n=8, square=.6) for k in range(n)]
    [c.rock((x, -.40 + .2 * k, .65), (.26, .12, .20), tone(STONE, c.rng.uniform(-6, 10)), (c.rng.uniform(-12, 12), 0, 0), n=7, square=.6) for k in range(5)]; return c
@piece("palisade", shape=0, clip=2, wall=True)
def palisade():
    c = new(6); [c.tube([((-.5, y, -.1), .125), ((-.5 + c.rng.uniform(-.02, .02), y, 1.7 + h), .115), ((-.5, y, 2.0 + h), 0)], 6, worn(OLD, 6), flat=True) for y in (-.375, -.125, .125, .375) for h in [c.rng.uniform(-.1, .12)]]; [c.tube([((-.5, -.5, z), .15), ((-.5, .5, z), .15)], 6, lambda n, p: (7, 3, 40)) for z in (.5, 1.35)]; return c

# ---------------------------------------------------------------- roofs: one plane up, so they vanish when you are inside
UP = 1.875
def courses(c, w, d, rise, cover, step, col, thick, seed, over=.42, sag=.10, base=H, ragged=.06):
    """Two slopes with the ridge along x, over a w by d building, laid in overlapping rows from the eaves up."""
    r = random.Random(seed); half = d / 2 + over; n = max(3, round(math.hypot(half, rise) / step)); L = w / 2 + over; slope = rise / half; m = max(3, round(2 * L / cover))
    z = lambda x, t: base - over * slope + rise * (1 + over * 2 / d) * t - sag * (1 - (x / L) ** 2) * (.3 + .7 * t) + (.05 if t > .97 else 0)
    for s in (-1, 1):
        for i in range(n):
            t0, t1 = i / n, min(1, (i + 1.35) / n); cuts = [-L + 2 * L * k / m for k in range(m + 1)]
            for k, (a, b) in enumerate(zip(cuts, cuts[1:])):
                q = r.uniform(-ragged, ragged) / half; tt = max(-.05, t0 + q - (.03 if i == 0 else 0)); lift = thick * (1 + r.uniform(-.25, .25)); shade_ = tone(col if r.random() > .05 else MOSS, r.uniform(-6, 6) - 5 * (i == 0))
                c.hull([(x + e, s * half * (1 - t), z(x, t) + up) for x, e in ((a, -.012), (b, .012)) for t, up in ((tt, 0), (tt, lift), (t1, -.02), (t1, .03))], shade_, flat=True)
    return z, L, half
def ridge(c, w, z, L, col, seed, thick=.10):
    r = random.Random(seed); m = max(4, round(2 * L / .42))
    for k in range(m): a, b = -L - .03 + (2 * L + .06) * k / m, -L - .03 + (2 * L + .06) * (k + 1) / m; q = r.uniform(.8, 1.2); c.hull([(x, y, z(x, 1) + u) for x in (a, b) for y, u in ((-.30 * q, -.24), (0, thick), (.30 * q, -.24), (0, -.05))], tone(col, r.uniform(-7, 4)), flat=True)
def gable(c, x, d, rise, colour, timber=True, base=H, sag=0):
    for s in (x,): c.hull([(s + e, y, z) for e in (-.045, .045) for y, z in ((-d / 2, base - .03), (d / 2, base - .03), (0, base + rise - .06))], colour, flat=True)
    if timber:
        w = worn(OAK, 5); beam(c, (x, 0, base), (x, 0, base + rise - .1), .13, w); beam(c, (x, -d / 4 - .05, base + rise * .45), (x, d / 4 + .05, base + rise * .45), .11, w); [beam(c, (x, s * d / 2, base), (x, 0, base + rise), .13, w) for s in (-1, 1)]; [beam(c, (x, s * d * .22, base), (x, 0, base + rise * .45), .09, w) for s in (-1, 1)]
def chimney(c, x, y, top, base=H - .1, seed=2):
    r = random.Random(seed); z = base
    while z < top: [box(c, (x + sx * .15 - .15, y + sy * .15 - .15, z), (x + sx * .15 + .15, y + sy * .15 + .15, z + .2), tone(STONE, r.uniform(-9, 7)), rough=.018) for sx in (-1, 1) for sy in (-1, 1)]; z += .2
    box(c, (x - .37, y - .37, top), (x + .37, y + .37, top + .1), worn(PALE, 6)); [c.tube([((x + a, y, top + .1), .10), ((x + a, y, top + .34), .08)], 6, (3, 4, 36)) for a in (-.14, .14)]
def roof(w, d, kind="thatch", turn=False, rise=None, smoke=None, seed=1, sign=None):
    """w along the ridge, d across. `turn` lays the ridge north to south."""
    c = new(seed); rise = rise or d * .42; g = c.rng
    if kind == "thatch": z, L, h = courses(c, w, d, rise, .72, .52, THATCH, .15, seed); ridge(c, w, z, L, (6, 3, 38), seed); fill = lambda n, p: tone(PLASTER, round(grain(p, .5) * 5) - 4)
    elif kind == "slate": z, L, h = courses(c, w, d, rise, .46, .40, SLATE, .06, seed, sag=.05, ragged=.02); ridge(c, w, z, L, (38, 1, 28), seed, .07); fill = worn(STONE, 7)
    elif kind == "tile": z, L, h = courses(c, w, d, rise, .46, .40, (3, 4, 32), .07, seed, sag=.08, ragged=.03); ridge(c, w, z, L, (2, 4, 26), seed, .08); fill = lambda n, p: tone(PLASTER, round(grain(p, .5) * 5) - 4)
    else: z, L, h = courses(c, w, d, rise, .34, .62, OLD, .05, seed, sag=.12, ragged=.05); ridge(c, w, z, L, OAK, seed, .06); fill = worn(PLANK, 7)
    [gable(c, s * (w / 2), d, rise, fill, kind != "slate") for s in (-1, 1)]
    if kind == "thatch":                                    # a straw cockerel on the ridge, as thatchers sign their work
        p = A(L - .35, 0, z(L - .35, 1) + .12); c.tube([(p + A(-.28, 0, .20), .01), (p + A(-.12, 0, .10), .09), (p + A(.08, 0, .13), .10), (p + A(.16, 0, .30), .055), (p + A(.27, 0, .27), 0)], 5, (8, 4, 54)); [lock(c, None, p + A(-.12, 0, .12), (-1, 0, .6), .32, .08, (8, 4, 44), fall=(-.6, 0, .5 - .25 * k), back=True) for k in range(3)]
    if smoke: chimney(c, smoke[0], smoke[1], H + rise + .45, seed=seed)
    if turn:
        for part in c.parts:
            for v in part[1].verts: v.co = Vector((-v.co.y, v.co.x, v.co.z))
    return c
def roofpiece(name, w, d, turn=False, **k):
    size = (d, w) if turn else (w, d); piece(name, size=size, clip=0, up=UP, plane=1, low=False)(lambda: roof(w, d, turn=turn, **k))
def battlements(w, d, h=2.3, seed=3):
    c = new(seed); r = c.rng; box(c, (-w / 2, -d / 2, h - .08), (w / 2, d / 2, h + .02), worn((7, 1, 40), 6))
    for ax, l, o in ((0, w, d / 2), (0, w, -d / 2), (1, d, w / 2), (1, d, -w / 2)):
        q = lambda t, s, z: (t, o + s, z) if ax == 0 else (o + s, t, z); lo = lambda t0, t1, z0, z1, e: box(c, q(t0, -e, z0) if True else 0, q(t1, e, z1), tone(STONE, r.uniform(-8, 8)), rough=.012)
        n = round(l / .5); [lo(-l / 2 + l * k / n + .01, -l / 2 + l * (k + 1) / n - .01, h, h + .32, .17) for k in range(n)]; [lo(-l / 2 + l * k / n + .02, -l / 2 + l * (k + 1) / n - .02, h + .32, h + .72, .15) for k in range(0, n, 2)]; [lo(-l / 2 + l * k / n + .0, -l / 2 + l * (k + 1) / n, h + .72, h + .80, .20) for k in range(0, n, 2)]
    return c
def banner(c, x, y, z, drop=1.1, wide=.5, cols=(FLAG, FLAG2), out=(0, -1)):
    o = A(out[0], out[1], 0); s = A(-out[1], out[0], 0); p = A(x, y, z); beam(c, tuple(p - s * (wide * .62) + o * .05), tuple(p + s * (wide * .62) + o * .05), .06, OAK); rows = [[tuple(p + s * wide * u + o * (.08 + .025 * math.sin(v * 6 + u * 5)) - A(0, 0, v * drop + (.18 * (1 - abs(u) * 2) if v == 1 else 0))) for u in (-.5, -.25, 0, .25, .5)] for v in (0, .25, .5, .75, 1)]
    for w in (1, -1): lofted(c, rows, lambda n, q: tone(cols[0] if abs((q - Vector(p)).dot(Vector(s))) > wide * .13 or abs(q.z - z + drop * .45) > .28 * drop else cols[1], round(grain(q) * 4)), None, lambda q, w=w: tuple(o * w))
def tower(r=1.45, h=5.2, spire=2.6, seed=2, flag=True):
    c = new(seed); g = c.rng; n = 12; z = 0; row = 0
    while z < h:
        k = 1.10 - .10 * min(1, z / 1.2) + (.10 if z > h - .5 else 0); q = .42
        for i in range(n):
            a0, a1 = (360 / n) * (i + .5 * (row % 2)), (360 / n) * (i + 1 + .5 * (row % 2)); b = r * k + g.uniform(-.02, .03); c.hull([(S_(a) * f, C_(a) * f, zz) for a in (a0 + .5, a1 - .5) for f in (b, b - .28) for zz in (z + .01, z + q - .01)], tone(STONE if g.random() > .08 else MOSS, g.uniform(-8, 8)), flat=True)
        z += q; row += 1
    for a in (0, 90, 180, 270): [c.hull([(S_(a) * f + C_(a) * u, C_(a) * f - S_(a) * u, zz) for f in (r - .1, r + .035) for u, zz in ((-.11, zt), (.11, zt), (-.11, zt + .55), (.11, zt + .55), (0, zt + .72))], (7, 5, 60) if zt > 3 else (5, 1, 12), flat=True) for zt in (1.7, 3.6)]
    for i in range(7):                                       # the spire, in courses of slate
        t0, t1 = i / 7, min(1, (i + 1.3) / 7); m = 14
        for k in range(m): a0, a1 = 360 * (k + .5 * (i % 2)) / m, 360 * (k + 1 + .5 * (i % 2)) / m; R0, R1 = (r + .42) * (1 - t0) ** 1.12, (r + .42) * (1 - t1) ** 1.12; c.hull([(S_(a) * R, C_(a) * R, h + spire * t + e) for a in (a0, a1) for R, t, e in ((R0, t0, 0), (R0 * .97, t0, .06), (R1, t1, 0))], tone(SLATE, g.uniform(-6, 6)), flat=True)
    c.tube([((0, 0, h + spire - .15), .05), ((0, 0, h + spire + .75), .025)], 5, IRON); c.ball((0, 0, h + spire + .06), .10, GOLD, 1)
    if flag: rows = [[(.04 + u * .9, .07 * math.sin(u * 6), h + spire + .72 - v * .42 * (1 - u * .75) - .12 * u) for u in np.linspace(0, 1, 6)] for v in (0, .5, 1)]; [lofted(c, rows, lambda n, p: tone(FLAG if p.x < .45 else FLAG2, round(grain(p) * 4)), None, lambda p, s=s: (0, s, 0)) for s in (1, -1)]
    return c
piece("tower", size=(3, 3), low=False)(tower)

# ---------------------------------------------------------------- trees
def crown(c, at, size, cols, n=9, leaves=26, seed=1, droop=0.0, leaf=.30):
    r = random.Random(seed); o = A(*at); sz = A(*size)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - z * z); a = i * 2.39996 + seed; d = A(q * math.cos(a), q * math.sin(a), z); p = o + d * sz * .52; s = sz * r.uniform(.76, .98); col = cols[r.randrange(len(cols))]
        c.rock(tuple(p), tuple(s), lambda n_, pt, col=col: tone(col, 9 * n_.z + 3 * n_.x + round(grain(pt, .3) * 3)), (0, 0, r.uniform(0, 90)), n=10, square=.9, rough=.22)
    for i in range(leaves):
        z = 1 - 2 * (i + .5) / leaves; q = math.sqrt(1 - z * z); a = i * 2.39996; d = A(q * math.cos(a), q * math.sin(a), z); (lambda q, u, l: c.hull([tuple(q), tuple(q + d * l * .5 + u * l * .3), tuple(q + d * l * .5 - u * l * .3), tuple(q + d * l + A(0, 0, -l * (.3 + droop)))], tone(cols[i % len(cols)], r.uniform(-6, 8))))(o + d * sz * .72, A(-math.sin(a), math.cos(a), 0), leaf * r.uniform(1.2, 1.8))
def trunk(c, h, r, col, lean=(0, 0), roots=5, seed=1, bark=None):
    g = random.Random(seed); f = bark or worn(col, 6); path = [((lean[0] * t * t + g.uniform(-.03, .03), lean[1] * t * t + g.uniform(-.03, .03), h * t), r * (1.25 - .62 * t)) for t in (0, .18, .45, .75, 1)]; path[0] = ((0, 0, -.2), r * 1.6); c.tube(path, 7, f, flat=True)
    for k in range(roots): a = 360 * k / roots + g.uniform(-18, 18); l = r * g.uniform(2.6, 3.6); c.tube([((S_(a) * r * .6, C_(a) * r * .6, .34), r * .55), ((S_(a) * l * .6, C_(a) * l * .6, .10), r * .42), ((S_(a) * l, C_(a) * l, -.12), r * .15)], 5, f, flat=True)
    return A(*path[-1][0])
def limb(c, a, b, r, col): m = (A(*a) + A(*b)) / 2 + A(0, 0, -.10); c.tube([(tuple(a), r), (tuple(m), r * .75), (tuple(b), r * .4)], 5, worn(col, 6), flat=True)
AUT = [(5, 5, 44), (6, 6, 50), (7, 6, 54), (4, 5, 38)]; GREEN = [(13, 4, 34), (12, 4, 40), (14, 3, 28), (11, 4, 44)]; GOLDS = [(8, 6, 52), (7, 6, 46), (8, 6, 60)]; RED = [(1, 5, 34), (2, 6, 40), (3, 6, 44)]
def broad(cols, h=2.3, r=.20, col=OAK, size=(2.3, 2.3, 1.8), seed=1, n=9, extra=(), leaves=26, droop=0):
    c = new(seed); g = random.Random(seed); t = trunk(c, h, r, col, (g.uniform(-.2, .2), g.uniform(-.2, .2)), seed=seed); crown(c, t + A(0, 0, size[2] * .30), size, cols, n, leaves, seed, droop)
    for k in range(3): a = 120 * k + 40 * seed; e = t + A(S_(a) * size[0] * .42, C_(a) * size[1] * .42, .1 + .2 * (k % 2)); limb(c, t * A(.7, .7, .7), e, r * .5, col); crown(c, e + A(0, 0, .15), (size[0] * .48, size[1] * .48, size[2] * .5), cols, 4, 5, seed + k + 1, droop)
    for f in extra: f(c, t)
    return c
def stump(r, col, cut=(7, 3, 56), h=.36, seed=1):
    c = new(seed); trunk(c, h, r * 1.05, col, seed=seed); c.tube([((0, 0, h - .06), r * .78), ((0, 0, h + .012), r * .74)], 9, lambda n, p: tone(cut, -9 if int(math.hypot(p.x, p.y) * 34) % 2 else 0) if n.z > .5 else tone(col, 0), flat=True); [c.hull([(r * .5 * S_(a), r * .5 * C_(a), h), (r * .7 * S_(a + 30), r * .7 * C_(a + 30), h), (r * .65 * S_(a + 14), r * .65 * C_(a + 14), h + .16), (r * .5 * S_(a + 18), r * .5 * C_(a + 18), h)], tone(cut, -8)) for a in (20, 80)]; return c
def tree(name, label, examine, make, r, col, size=(1, 1), **k):
    piece(name, size=size, label=label, examine=examine, actions=["Chop down"], **k)(make); piece(name + "_stump", size=size, label="Tree stump", examine="Somebody was cold.", **k)(lambda: stump(r, col))
def apples(c, t):
    for k in range(12): a, z = k * 137.5, 1 - 2 * (k + .5) / 12; q = math.sqrt(1 - z * z); c.ball(tuple(t + A(S_(a) * q * 1.12, C_(a) * q * 1.12, .50 + z * .85)), .085, (1, 6, 40), 1)
tree("tree", "Tree", "Its leaves have started to turn.", lambda: broad(AUT, 2.0, .17, seed=1, size=(2.0, 2.0, 1.7), n=7, leaves=16), .17, OAK)
tree("tree_gold", "Tree", "It keeps the last of the summer.", lambda: broad(GOLDS, 2.2, .16, seed=2, size=(1.9, 1.9, 1.9), n=7, leaves=16), .16, OLD)
tree("tree_green", "Tree", "It hasn't noticed the season yet.", lambda: broad(GREEN, 2.1, .17, seed=3, size=(2.1, 2.1, 1.7), n=7, leaves=16), .17, OAK)
tree("apple", "Tree", "The best ones are always just out of reach.", lambda: broad([(12, 4, 36), (11, 4, 42), (13, 3, 30)], 1.35, .16, seed=5, size=(1.9, 1.9, 1.4), n=7, leaves=10, extra=[apples]), .16, OLD)
tree("oak", "Oak tree", "Older than the village, and it knows it.", lambda: broad([(6, 4, 34), (7, 5, 40), (10, 4, 34), (5, 5, 34)], 2.5, .36, seed=4, size=(3.3, 3.3, 2.2), n=11, leaves=34), .36, OAK, size=(2, 2))
tree("maple", "Maple tree", "It burns without a fire.", lambda: broad(RED, 2.4, .24, seed=6, size=(2.7, 2.7, 2.2), n=10, leaves=30), .24, OAK, size=(2, 2))
def willow():
    c = new(7); t = trunk(c, 2.0, .30, OLD, (.2, .1), seed=7); W = [(11, 4, 40), (10, 4, 46), (12, 3, 34)]; crown(c, t + A(0, 0, .3), (2.3, 2.3, 1.3), W, 8, 0, 7)
    for row, (R, z, l) in enumerate(((1.15, 2.35, 1.7), (.95, 2.7, 1.3), (.6, 2.95, 1.0))): n = 16 - 3 * row; [lock(c, None, (t[0] + S_(a) * R, t[1] + C_(a) * R, z), (S_(a), C_(a), .1), l * c.rng.uniform(.75, 1.15), .24, tone(W[k % 3], c.rng.uniform(-6, 6)), fall=(S_(a) * .12, C_(a) * .12, -1), lift=.10, back=True) for k in range(n) for a in [360 * (k + .5 * (row % 2)) / n]]
    return c
tree("willow", "Willow tree", "It has a lot to be sad about, apparently.", willow, .30, OLD, size=(2, 2))
def yew():
    c = new(8); D = [(17, 3, 18), (16, 3, 24), (18, 2, 14)]; col = (4, 3, 24); t = trunk(c, 1.7, .42, col, (.1, 0), 7, 8); [c.tube([((S_(a) * .25, C_(a) * .25, .1), .16), ((S_(a + 50) * .30, C_(a + 50) * .30, .9), .13), ((S_(a + 90) * .2, C_(a + 90) * .2, 1.7), .10)], 5, worn((3, 3, 28), 6), flat=True) for a in (0, 120, 240)]; crown(c, t + A(0, 0, .75), (3.2, 3.2, 2.5), D, 12, 34, 8, .3, .36); [c.ball(tuple(t + A(S_(k * 97) * 1.3, C_(k * 97) * 1.3, .2 + .13 * k)), .05, (0, 7, 44), 1) for k in range(10)]; return c
tree("yew", "Yew tree", "They plant these where they bury people. Or the other way round.", yew, .42, (4, 3, 24), size=(3, 3))
def pine(seed=9, snow=False, h=4.2, rows=4):
    c = new(seed); trunk(c, h * .5, .15, OAK, roots=4, seed=seed); P = [(18, 3, 20), (19, 3, 25), (17, 3, 16)]
    for i in range(rows):
        t = i / rows; R, z = 1.25 * (1 - t) ** .85, .75 + (h - .9) * t; c.tube([((0, 0, z), R * .75), ((0, 0, z + h / rows * 1.35), 0)], 8, tone(P[i % 3], -4), flat=True)
        n = 8 - i; [lock(c, None, (S_(a) * R * .35, C_(a) * R * .35, z + .42 * (1 - t) + .12), (S_(a), C_(a), .5), R * 1.05 * c.rng.uniform(.88, 1.12), .62 * (1 - t * .5), (lambda n_, p, q=tone(P[k % 3], c.rng.uniform(-4, 5)): (34, 1, 92) if snow and n_.z > .45 else q), fall=(S_(a), C_(a), -.55), lift=.05) for k in range(n) for a in [360 * (k + .5 * (i % 2)) / n]]
    return c
tree("pine", "Evergreen tree", "It smells of midwinter.", lambda: pine(), .15, OAK); tree("pine_snow", "Evergreen tree", "Snow slides off it when you aren't looking.", lambda: pine(10, True, 4.6), .15, OAK)
def dead(seed=11):
    c = new(seed); col = (6, 1, 26); t = trunk(c, 1.9, .22, col, (.35, .1), 6, seed); g = c.rng
    for k in range(7):
        a = 51 * k * 2; z = 1.0 + .16 * k; b = A(.35 * (z / 1.9) ** 2, .1 * (z / 1.9) ** 2, z); e = b + A(S_(a) * (1.0 - .06 * k), C_(a) * (1.0 - .06 * k), .5 + .1 * (k % 3)); m = (b + e) / 2 + A(0, 0, -.12); c.tube([(tuple(b), .09), (tuple(m), .06), (tuple(e), 0)], 5, worn(col, 6), flat=True); [c.tube([(tuple(m + (e - m) * u), .035), (tuple(m + (e - m) * u + A(S_(a + s * 70) * .35, C_(a + s * 70) * .35, .28)), 0)], 4, col) for u, s in ((.2, 1), (.55, -1))]
    return c
tree("dead", "Dead tree", "The crows still like it.", dead, .22, (6, 1, 26))
@piece("great_tree", size=(5, 5), low=False, label="The Hollow Oak", examine="Every wish in the village ends up here, tied to a branch.")
def great_tree():
    c = new(12); col = (6, 2, 26); g = c.rng; bark = worn(col, 8)
    for k in range(9): a = 40 * k + 10; c.tube([((S_(a) * 2.6, C_(a) * 2.6, -.2), .16), ((S_(a) * 1.7, C_(a) * 1.7, .35), .36), ((S_(a + 8) * 1.05, C_(a + 8) * 1.05, 1.3), .48), ((S_(a + 22) * .72, C_(a + 22) * .72, 3.4), .42), ((S_(a + 30) * .95, C_(a + 30) * .95, 5.0), .30)], 6, bark, flat=True)
    c.hull([(S_(180 + a) * 1.42, C_(180 + a) * 1.42, z) for a, z in ((-20, .1), (20, .1), (-23, .9), (23, .9), (-10, 1.7), (12, 1.6))] + [(0, -.9, .8)], (7, 6, 40), flat=True); c.hull([(S_(180 + a) * 1.50, C_(180 + a) * 1.50, z) for a, z in ((-12, .15), (12, .15), (-14, .8), (14, .8), (0, 1.3))], (8, 6, 78), flat=True)
    cols = [(6, 5, 42), (7, 6, 48), (10, 4, 38), (5, 5, 38)]
    for k in range(7): a = 51.4 * k; e = A(S_(a) * 2.9, C_(a) * 2.9, 5.9 + .5 * (k % 3)); limb(c, (S_(a) * .7, C_(a) * .7, 4.4), tuple(e), .26, col); crown(c, tuple(e), (2.7, 2.7, 1.7), cols, 7, 14, k + 3, .2, .42)
    crown(c, (0, 0, 7.3), (3.8, 3.8, 2.4), cols, 11, 26, 5, .2, .42)
    for k in range(18): a = 360 * k / 18 + g.uniform(-8, 8); R = g.uniform(2.0, 3.6); z = g.uniform(4.6, 5.3); l = g.uniform(.6, 1.5); c.tube([((S_(a) * R, C_(a) * R, z), .012), ((S_(a) * R, C_(a) * R, z - l), .012)], 3, OAK); rag_ = [FLAG, FLAG2, (37, 4, 40), (8, 1, 90)][k % 4]; (c.hull([(S_(a) * R + x, C_(a) * R, z - l - y) for x, y in ((-.07, 0), (.07, 0), (.05, .34), (-.03, .28))] + [(S_(a) * R, C_(a) * R + .02, z - l)], rag_) if k % 3 else [c.tube([((S_(a) * R, C_(a) * R, z - l), .03), ((S_(a) * R, C_(a) * R, z - l - .07), .11), ((S_(a) * R, C_(a) * R, z - l - .27), .09)], 6, (8, 6, 86)), c.tube([((S_(a) * R, C_(a) * R, z - l + .03), 0), ((S_(a) * R, C_(a) * R, z - l - .08), .14)], 6, IRON)])
    return c
@piece("bush", clip=0)
def bush(): c = new(13); crown(c, (0, 0, .35), (1.0, 1.0, .7), GREEN, 5, 6, 3, 0, .22); [c.ball((S_(k * 77) * .48, C_(k * 77) * .48, .3 + .05 * k), .04, (0, 6, 40), 1) for k in range(8)]; return c
@piece("bramble", clip=1)
def bramble():
    c = new(14); [c.tube([((S_(a) * .1, C_(a) * .1, 0), .03), ((S_(a) * .35, C_(a) * .35, .55 + .1 * (k % 3)), .028), ((S_(a + 20) * .72, C_(a + 20) * .72, .08), 0)], 4, (3, 2, 20)) for k in range(6) for a in [60 * k]]; [lock(c, None, (S_(a) * R, C_(a) * R, z), (S_(a), C_(a), 1), .2, .14, tone((15, 3, 26), (k * 7) % 11 - 5), fall=(S_(a), C_(a), .1)) for k in range(0, 26, 2) for a, R, z in [(k * 137.5, .15 + .018 * k, .55 - .014 * k)]]; return c

piece("far_pine", clip=2, low=False)(lambda: far_pine())
def far_pine(snow=False):
    c = new(71); c.tube([((0, 0, -.2), .16), ((0, 0, 1.0), .14)], 5, OAK, cap=False)
    for i in range(4): R, z = 1.3 * (1 - i / 4.4), .7 + .95 * i; c.tube([((0, 0, z), R), ((.03, .02, z + 1.45), 0)], 7, (34, 1, 88 - 9 * (i % 2)) if snow else tone([(18, 3, 20), (19, 3, 26)][i % 2], 0), phase=i * .4, flat=True, cap=False)
    return c
piece("far_snow", clip=2, low=False)(lambda: far_pine(True))
@piece("far_tree", clip=2, low=False)
def far_tree(): c = new(72); c.tube([((0, 0, -.2), .22), ((0, 0, 1.7), .14)], 5, OAK, cap=False); [c.rock(at, s, tone(col, 0), (0, 0, k * 40), n=12, square=.9, rough=.2) for k, (at, s, col) in enumerate((((0, 0, 2.6), (2.3, 2.2, 1.9), AUT[0]), ((.6, .4, 2.0), (1.4, 1.4, 1.2), AUT[2]), ((-.7, -.2, 2.1), (1.4, 1.5, 1.3), AUT[3])))]; return c
@piece("dark_tree", clip=2, low=False)
def dark_tree(): c = new(73); c.tube([((0, 0, -.2), .30), ((.1, 0, 1.0), .2), ((-.1, .1, 2.2), .14)], 6, (5, 1, 18), cap=False); [c.rock(at, s, tone(col, 0), (0, 0, k * 40), n=13, square=.9, rough=.25) for k, (at, s, col) in enumerate((((-.1, 0, 3.0), (2.6, 2.4, 1.9), (16, 3, 18)), ((.8, .3, 2.4), (1.6, 1.5, 1.2), (15, 3, 24)), ((-.9, -.4, 2.3), (1.5, 1.6, 1.2), (18, 3, 16))))]; [lock(c, None, (S_(a) * 1.0, C_(a) * 1.0, 2.2), (S_(a), C_(a), 0), 1.0, .14, (13, 2, 24), fall=(0, 0, -1), lift=.05, back=True) for a in range(0, 360, 60)]; return c
# ---------------------------------------------------------------- ground cover
@piece("grass", clip=0)
def grass(): c = new(15); [lock(c, None, (c.rng.uniform(-.35, .35), c.rng.uniform(-.35, .35), -.02), (S_(k * 50), C_(k * 50), .2), c.rng.uniform(.20, .40), .085, tone((11, 4, 38), c.rng.uniform(-8, 8)), fall=(S_(k * 50) * .4, C_(k * 50) * .4, 1), lift=.04) for k in range(11)]; return c
def bloom(c, p, r, col, *_): c.tube([(tuple(A(*p) + A(0, 0, -.03)), r * .3), (tuple(A(*p) + A(0, 0, .015)), r)], 5, col, cap=False); c.tube([(tuple(A(*p) + A(0, 0, .012)), r * .95), (tuple(A(*p) + A(0, 0, .03)), 0)], 5, lambda n, q: tone(col, 8) if (q - Vector(p)).length > r * .5 else (8, 6, 66), cap=False)
@piece("flowers", clip=0)
def flowers():
    c = new(16); grass_ = [lock(c, None, (c.rng.uniform(-.35, .35), c.rng.uniform(-.35, .35), -.02), (S_(k * 50), C_(k * 50), .2), .2, .05, (12, 4, 36), fall=(S_(k * 50) * .4, C_(k * 50) * .4, 1), lift=.04) for k in range(6)]
    for k in range(5): x, y, z = c.rng.uniform(-.38, .38), c.rng.uniform(-.38, .38), c.rng.uniform(.16, .30); c.tube([((x, y, 0), .008), ((x, y, z), .008)], 3, (13, 4, 34)); bloom(c, (x, y, z), .075, [(0, 6, 44), (8, 6, 64), (52, 3, 52), (8, 0, 98)][k % 4], (0, -.2, 1))
    return c
@piece("mushrooms", clip=0)
def mushrooms(): c = new(17); [(c.tube([((x, y, -.02), .035), ((x + .01, y, h), .028)], 5, (8, 1, 84)), c.tube([((x, y, h - .02), r), ((x, y, h + r * .45), r * .7), ((x, y, h + r * .8), 0)], 7, col)) for x, y, h, r, col in ((0, 0, .28, .17, (1, 5, 36)), (.2, .12, .17, .11, (1, 5, 42)), (-.18, -.16, .20, .12, (0, 5, 34)))]; return c
@piece("reeds", clip=0)
def reeds(): c = new(18); [lock(c, None, (c.rng.uniform(-.4, .4), c.rng.uniform(-.4, .4), -.25), (S_(k * 50), C_(k * 50), .1), c.rng.uniform(.8, 1.3), .06, tone((11, 3, 34), c.rng.uniform(-8, 8)), fall=(S_(k * 50) * .12, C_(k * 50) * .12, 1), lift=.03) for k in range(10)]; [(c.tube([((x, y, -.2), .012), ((x, y, 1.05), .012)], 3, (11, 3, 30)), c.tube([((x, y, .80), .045), ((x, y, 1.02), .04)], 5, (4, 3, 22))) for x, y in ((.1, .1), (-.2, -.05), (.25, -.22), (-.05, .3))]; return c
@piece("lily", clip=0)
def lily(): c = new(19); [c.hull([(x + S_(a) * r, y + C_(a) * r, z) for a in range(20, 341, 40) for z in (0, .02)], tone((14, 4, 32), 4 * (k % 2))) for k, (x, y, r) in enumerate(((0, 0, .26), (.33, .24, .17), (-.3, .28, .19), (.22, -.32, .15)))]; flower(c, None, (0, 0, .05), .13, (8, 0, 100), (0, 0, 1)); flower(c, None, (-.3, .28, .05), .10, (58, 3, 78), (0, 0, 1)); return c
@piece("rubble", clip=0)
def rubble(): c = new(20); [c.rock((c.rng.uniform(-.4, .4), c.rng.uniform(-.4, .4), .02), (s, s * .8, s * .7), tone(STONE, c.rng.uniform(-10, 6)), (0, 0, k * 40), n=9, square=.6) for k, s in enumerate((.3, .22, .18, .14, .2, .12))]; return c
@piece("boulder", clip=2, size=(2, 2))
def boulder(): c = new(21); col = lambda n, p: tone(MOSS if n.z > .72 else STONE, 8 * n.z + round(grain(p, .3) * 4) - 6); c.rock((0, 0, .45), (1.7, 1.5, 1.4), col, (8, 5, 20), n=24, square=.6); c.rock((.65, -.55, .15), (.7, .6, .6), col, n=14, square=.6); c.rock((-.75, .5, .1), (.5, .6, .45), col, n=12, square=.6); return c
@piece("crag", clip=2, size=(4, 4), low=False)
def crag(): c = new(22); col = lambda n, p: tone((34, 1, 88) if n.z > .62 and p.z > 1.4 else (8, 0, 44), 7 * n.z + 4 * n.x + round(grain(p, .2) * 4)); [c.rock(at, s, col, t, n=22, square=.55, rough=.2) for at, s, t in (((0, 0, 1.3), (2.9, 2.6, 4.6), (4, 6, 10)), ((1.1, .7, .7), (1.8, 1.8, 2.8), (0, -8, 40)), ((-1.1, -.8, .6), (1.9, 1.7, 2.2), (6, 8, 70)), ((.8, -1.2, .35), (1.4, 1.2, 1.4), (0, 0, 20)), ((-1.0, 1.1, .8), (1.6, 1.6, 3.0), (-6, 4, 0)))]; return c

# ---------------------------------------------------------------- fields
def stalks(c, n, h, col, ear, seed, spread=.46):
    g = random.Random(seed)
    for k in range(n): x, y = ((k % 5) + .5) / 5 - .5 + g.uniform(-.06, .06), ((k // 5) + .5) / (n / 5) - .5 + g.uniform(-.06, .06); l = h * g.uniform(.85, 1.12); dx, dy = g.uniform(-.08, .12), g.uniform(-.08, .08); c.tube([((x, y, -.05), .014), ((x + dx * .4, y + dy * .4, l * .7), .012)], 3, tone(col, g.uniform(-7, 5)), cap=False); c.tube([((x + dx * .4, y + dy * .4, l * .66), .012), ((x + dx * .8, y + dy * .8, l * .84), .048), ((x + dx * 1.2, y + dy * 1.2, l * 1.06), 0)], 4, tone(ear, g.uniform(-6, 8)), flat=True)
@piece("wheat", clip=0, label="Ripe wheat", examine="It leans towards you as you pass.", actions=["Pick"])
def wheat(): c = new(23); [lock(c, None, (((k % 4) + .5) / 4 - .5 + c.rng.uniform(-.1, .1), (k // 4 + .5) / 4 - .5 + c.rng.uniform(-.1, .1), -.03), (S_(k * 77), C_(k * 77), .1), c.rng.uniform(.75, 1.08), .10, lambda n, p, q=k: tone((8, 5, 56) if p.z > .5 else (8, 4, 42), (q * 5) % 13 - 6), fall=(S_(k * 77) * .22, C_(k * 77) * .22, 1), lift=.03) for k in range(16)]; stalks(c, 5, 1.0, (8, 4, 46), (8, 5, 60), 1); return c
@piece("wheat_cut", clip=0, label="Cut wheat", examine="It will be back.")
def wheat_cut(): c = new(24); g = c.rng; [c.tube([((x, y, -.05), .016), ((x, y, g.uniform(.10, .18)), .014)], 3, (8, 4, 48)) for x, y in [(((k % 5) + .5) / 5 - .5, ((k // 5) + .5) / 4 - .5) for k in range(20)]]; return c
@piece("sheaf", clip=1)
def sheaf(): c = new(25); [lock(c, None, (S_(a) * .10, C_(a) * .10, .50), (S_(a), C_(a), .2), .62, .16, tone((8, 5, 48), (k * 5) % 11 - 5), fall=(S_(a) * .55, C_(a) * .55, -1), lift=.05, back=True) for k in range(12) for a in [30 * k]]; [lock(c, None, (S_(a) * .08, C_(a) * .08, .48), (S_(a), C_(a), .2), .55, .13, tone((8, 5, 58), (k * 5) % 11 - 5), fall=(S_(a) * .5, C_(a) * .5, 1), lift=.05, back=True) for k in range(12) for a in [30 * k + 15]]; hoop(c, None, .50, .13, .13, .06, FLAG); return c
@piece("haybale", clip=1)
def haybale(): c = new(26); c.tube([((-.42, 0, .42), .43), ((.42, 0, .42), .43)], 10, lambda n, p: tone((8, 4, 50), -8 if abs(n.x) > .8 and int(math.hypot(p.y, p.z - .42) * 14) % 2 else round(grain(p) * 7)), flat=True); [c.tube([((x, S_(a) * .445, .42 + C_(a) * .445), .018) for a in range(0, 361, 45)], 3, LEATHER) for x in (-.22, .22)]; return c
@piece("haystack", clip=2, size=(2, 2))
def haystack(): c = new(27); lathe(c, None, (0, 0, 0), [(.85, 0), (.98, .45), (.86, 1.0), (.55, 1.5), (.18, 1.9), (0, 2.05)], 12, worn((8, 4, 46), 7), wobble=.05); [lock(c, None, (S_(a) * R, C_(a) * R, z), (S_(a), C_(a), .5), .55, .30, tone((8, 5, 52), (k * 7) % 13 - 6), fall=(S_(a) * .5, C_(a) * .5, -1), lift=.06, back=True) for k in range(34) for a, R, z in [(k * 137.5, .22 + .74 * (k / 34) ** .8, 1.85 - 1.35 * k / 34)]]; c.tube([((0, 0, 1.9), .04), ((0, 0, 2.5), .03)], 5, OAK); return c
def crop(name, label, examine, f, **k): piece(name, clip=0, label=label, examine=examine, actions=["Pick"], **k)(f)
def cabbage(): c = new(28); [lock(c, None, (S_(a) * .05, C_(a) * .05, .04), (S_(a), C_(a), .4), .34, .26, tone((14, 3, 40), (k * 5) % 9 - 4), fall=(S_(a), C_(a), .7 - .5 * (k < 7)), lift=.12, back=True) for k in range(12) for a in [52 * k]]; c.ball((0, 0, .15), .14, (12, 3, 56), 1); return c
crop("cabbage", "Prize cabbage", "Entered in the harvest fair. Second place, three years running.", cabbage)
@piece("pumpkin", clip=1, label="Pumpkin", examine="It has been carved to look like the reeve. It's a good likeness.")
def pumpkin():
    c = new(29); lathe(c, None, (0, 0, .30), [(.05, .26), (.30, .24), (.42, .05), (.38, -.16), (.20, -.30), (0, -.30)], 14, lambda n, p: tone((4, 6, 42), -8 if int(math.atan2(p.x, p.y) * 3.4 + 20) % 2 else 3)); c.tube([((0, 0, .52), .05), ((.05, .02, .72), .03)], 5, (12, 3, 28)); lock(c, None, (.1, .1, .52), (1, 1, .4), .34, .26, (13, 4, 34), fall=(1, .6, -.2), back=True)
    [c.hull([(s * .14 + x, -.415 + d, .34 + z) for x, z in ((-.07, 0), (.07, 0), (0, .10)) for d in (-.01, .1)], (8, 7, 80)) for s in (-1, 1)]; c.hull([(x, -.42 + d + abs(x) * .3, .22 + z) for x, z in ((-.2, .06), (.2, .06), (-.08, -.03), (.08, -.03)) for d in (-.01, .1)], (7, 7, 72)); return c
@piece("scarecrow", clip=1, label="Scarecrow", examine="It wasn't facing this way before.")
def scarecrow():
    c = new(30); c.tube([((0, 0, -.1), .05), ((0, 0, 1.75), .045)], 5, worn(OLD, 6)); beam(c, (-.75, 0, 1.28), (.75, 0, 1.30), .07, OLD); drape(c, None, [(1.42, .12, .10, 0, 0), (1.30, .28, .16, 0, 0), (.95, .26, .19, 0, 0), (.55, .34, .26, 0, 0)], worn((38, 2, 26), 5), n=14, hem=.10, tear=.4, lining=(38, 1, 10)); [drape(c, None, [(1.40, .06, .06, s * .30, 0), (1.22, .10, .10, s * .46, 0), (1.05, .13, .09, s * .56, 0)], worn((38, 2, 24), 5), n=8, hem=.08, lining=(38, 1, 10)) for s in (-1, 1)]
    c.rock((0, 0, 1.62), (.36, .36, .42), worn((7, 2, 50), 5), n=20, square=1); [c.hull([(s * .075 + x, -.185, 1.66 + z) for x, z in ((-.04, 0), (.04, .02), (0, -.05), (0, .045))] + [(s * .075, -.12, 1.66)], (5, 1, 6)) for s in (-1, 1)]; c.hull([(x, -.178, 1.53 + z) for x, z in ((-.10, .02), (.10, .03), (0, -.02))] + [(0, -.12, 1.53)], (5, 1, 6)); lathe(c, None, (0, .01, 1.72), [(.05, .36), (.15, .30), (.18, .06), (.36, -.02), (.34, -.03)], 10, worn((5, 3, 22), 5), wobble=.08); [lock(c, None, (s * .72, 0, 1.29), (s, 0, 0), .32, .06, (8, 5, 52), fall=(s, .3 * k, -.4 * abs(k)), back=True) for s in (-1, 1) for k in (-1, 0, 1)]; return c
