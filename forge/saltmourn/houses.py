"""Saltmourn's houses: tarred boards, flint, drowned ruins and old ships, all a little crooked (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their
tile and look the same from both sides. The building blocks (box, beam, courses) are Harrowfield's.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, "../harrowfield"), os.path.join(HERE, ".."), os.path.join(HERE, "../library")]
import pieces as base
from pieces import *
PIECES = base.PIECES; PIECES.clear(); base.MOSS = MOSS = (18, 2, 25)                         # Harrowfield's own stay in Harrowfield
TAR, SILVER, WET, DECK = (30, 1, 17), (7, 1, 44), (8, 2, 22), (7, 1, 34); FLINT, CHALK, SLAB = (32, 1, 34), (12, 1, 74), (34, 1, 44); LEAD, RUST, BRONZE = (38, 1, 28), (4, 4, 28), (24, 2, 36)
WEED, WEED2, SCUM = (17, 4, 18), (12, 4, 22), (19, 2, 32); SHELL, BONE = (8, 1, 78), (9, 1, 72); LIT, FLAME = (7, 6, 84), (6, 7, 90); ROPE, SAIL = (8, 2, 50), (10, 1, 62); BLOOD = (0, 5, 22)
WALL = 2.15
def lean(c, k, about=WALL, wave=.0):
    """Pushes everything above `about` over to the side, the way old roofs go."""
    for part in c.parts:
        for v in part[1].verts:
            up = max(0, v.co.z - about); v.co.x += up * k; v.co.z += wave * math.sin(v.co.x * 1.3 + 1) * min(1, up * 2)
    return c
def turned(c):
    for part in c.parts:
        for v in part[1].verts: v.co = Vector((-v.co.y, v.co.x, v.co.z))
    return c
def weed(c, at, n=5, long=.35, seed=1, spread=.12, out=(0, -1)):
    """Bladderwrack hanging from a point."""
    r = random.Random(seed)
    for k in range(n): lock(c, None, (at[0] + r.uniform(-spread, spread), at[1] + r.uniform(-spread, spread) * .3, at[2]), (out[0] + r.uniform(-.4, .4), out[1], .1), long * r.uniform(.6, 1.2), .09, tone(WEED if k % 3 else WEED2, r.uniform(-4, 6)), fall=(r.uniform(-.2, .2), out[1] * .15, -1), back=True)
def barnacles(c, at, n=7, spread=.16, size=.035, seed=1, axis="y", side=-1):
    r = random.Random(seed)
    for k in range(n):
        u, v = r.gauss(0, spread), r.gauss(0, spread); s = size * r.uniform(.7, 1.5); p = (at[0] + u, at[1], at[2] + v) if axis == "y" else (at[0], at[1] + u, at[2] + v) if axis == "x" else (at[0] + u, at[1] + v, at[2]); d = {"y": (0, side * s, 0), "x": (side * s, 0, 0), "z": (0, 0, s)}[axis]
        c.tube([(p, s), (tuple(a + b for a, b in zip(p, d)), s * .55)], 5, tone(SHELL, r.uniform(-14, 2)), flat=True)
def lantern(c, at, s=1.0, hang=.0):
    """A ship's lantern, lit; `hang` is the length of its hook."""
    x, y, z = at; hang and c.tube([((x, y, z + .34 * s), .012), ((x, y, z + .34 * s + hang), .012)], 4, IRON)
    c.tube([((x, y, z), .10 * s), ((x, y, z + .04 * s), .11 * s)], 6, IRON, flat=True); c.tube([((x, y, z + .05 * s), .075 * s), ((x, y, z + .13 * s), .095 * s), ((x, y, z + .22 * s), .07 * s)], 6, FLAME, flat=True)
    [c.tube([((x + S_(a) * .10 * s, y + C_(a) * .10 * s, z + .03 * s), .010 * s), ((x + S_(a) * .085 * s, y + C_(a) * .085 * s, z + .24 * s), .010 * s)], 3, IRON) for a in (30, 150, 270)]; c.tube([((x, y, z + .23 * s), .12 * s), ((x, y, z + .33 * s), .02 * s)], 6, tone(IRON, 6), flat=True)
def panes(c, x, y0, y1, z0, z1, n=3, m=2, lit=True, frame=SILVER):
    """A leaded window on the plane x, with light behind it."""
    box(c, (x - .02, y0, z0), (x + .02, y1, z1), (lambda n_, p: tone(LIT, -10 if (p.z * 7 + p.y * 5) % 2 < 1 else 0)) if lit else (34, 2, 16))
    [beam(c, (x, y0 + (y1 - y0) * k / n, z0), (x, y0 + (y1 - y0) * k / n + .001, z1), .03, frame, .09) for k in range(1, n)]; [beam(c, (x, y0, z0 + (z1 - z0) * k / m), (x, y1, z0 + (z1 - z0) * k / m), .03, frame, .09) for k in range(1, m)]
def plank_door(c, x, h=1.72, seed=1, col=TAR, strap=RUST):
    r = random.Random(seed)
    for k in range(4): box(c, (x + .06 + .185 * k, .37, .04), (x + .235 + .185 * k, .42, h - .08 - .03 * (k % 2)), tone(col, r.uniform(-3, 7)))      # it stands open
    [box(c, (x + .05, .355, z), (x + .74, .435, z + .06), strap) for z in (.35, 1.3)]; c.ball((x + .68, .34, .85), .04, BRONZE, 1); box(c, (x - .30, -.42, -.05), (x + .24, .42, .05), worn(SLAB, 6), rough=.012)

# ---------------------------------------------------------------- walls
def tarred(kind, seed=1):
    """Overlapping boards, black with tar, silver where it wore off."""
    c = new(seed); x = -.5; r = c.rng; door = kind == "door"; hole = {"door": (-.44, .44, 0, 1.80), "window": (-.27, .27, .86, 1.50)}.get(kind)
    c.hull([(x + s * .03, y, z) for s in (-1, 1) for y in (-.5, .5) for z in (0, .30)], tone(FLINT, -6), flat=True); stones(c, -.5, -.42 if door else .5, 0, .30, x, .10, FLINT, .30, seed); door and stones(c, .42, .5, 0, .30, x, .10, FLINT, .30, seed)
    z, row = .28, 0
    while z < WALL - .01:
        h = min(.235, WALL - z); a, b = r.uniform(-.012, .012), r.uniform(-.012, .012); parts = [(-.5, .5)] if not hole or z + h * .6 < hole[2] or z + h * .4 > hole[3] else [(-.5, hole[0]), (hole[1], .5)]
        for y0, y1 in parts: col = SILVER if r.random() < .16 else TAR; c.hull([(x + s * e, y, zz + (a if y < 0 else b)) for s in (-1, 1) for y in (y0, y1) for e, zz in ((.085, z - .02), (.045, z + h))], (lambda q, t: lambda n, p: tone(q, t + (9 if n.z > .3 else 0) + round(grain(p, 2) * 3)))(col, r.uniform(-4, 5)), flat=True)
        z += h; row += 1
    post = worn(SILVER, 6); [beam(c, (x, s * .485, .1), (x, s * .485, WALL), .11, post, .24) for s in ((-1, 1) if kind in ("post", "door") else (-1,))]
    if door: beam(c, (x, -.5, 1.80), (x, .5, 1.78), .13, post, .26); plank_door(c, x, seed=seed, col=(37, 3, 26))
    if kind == "window":
        panes(c, x, -.26, .26, .88, 1.48); [beam(c, (x, -.32, q), (x, .32, q), .08, post, .26) for q in (.85, 1.51)]; [beam(c, (x, s * .29, .82), (x, s * .29, 1.54), .07, post, .26) for s in (-1, 1)]
        [box(c, (x + t * .12 - .02, (.31 if s > 0 else -.53), .84), (x + t * .12 + .02, (.53 if s > 0 else -.31), 1.52), tone((37, 3, 28) if seed % 2 else (4, 3, 24), r.uniform(-4, 4))) for s in (-1, 1) for t in (-1, 1)]
    if kind == "net": [c.tube([((x + t * .13, -.42 + .84 * u, 1.72 - .35 * math.sin(u * 3.14) - q), .012) for u in np.linspace(0, 1, 7)], 3, tone(ROPE, -8)) for q in (0, .14, .28, .42) for t in (-1, 1)]; [c.ball((x + t * .15, y, 1.45 + .1 * abs(y)), .07, [(3, 5, 40), (8, 1, 66)][k % 2], 1) for k, y in enumerate((-.3, .05, .33)) for t in (-1, 1)]
    return c
for k_, s_ in (("plain", 5), ("post", 6), ("net", 7), ("door", 8), ("window", 9)): piece("tar_" + k_, shape=0, clip=0 if k_ == "door" else 2, low=False)(lambda k=k_, s=s_: tarred(k, s))
piece("tar_window2", shape=0, low=False)(lambda: tarred("window", 12))
def flint(kind, seed=1, h=2.3):
    """Knapped flint between chalk corners."""
    c = new(seed); x = -.5; r = c.rng; opening = {"door": lambda y, z: abs(y) < .43 and z < 1.62 + .22 * (1 - (y / .43) ** 2), "window": lambda y, z: abs(y) < .22 and .80 < z < 1.55 + .25 * (1 - abs(y) / .22)}.get(kind)
    stones(c, -.5, .5, 0, h, x, .13, FLINT, .27, seed, 9, opening)
    if kind == "window": panes(c, x, -.22, .22, .80, 1.62, 3, 3, frame=LEAD); box(c, (x - .19, -.30, .70), (x + .19, .30, .80), worn(CHALK, 7)); [box(c, (x - .17, s * .27 - .07, .80 + .27 * k), (x + .17, s * .27 + .07 + .03 * (k % 2), 1.05 + .27 * k), tone(CHALK, r.uniform(-12, 0)), rough=.01) for s in (-1, 1) for k in range(3)]; c.hull([(x + e, y, z) for e in (-.17, .17) for y, z in ((-.34, 1.60), (.34, 1.60), (0, 1.94), (-.2, 1.60), (.2, 1.60))], tone(CHALK, -4))
    if kind == "door": [box(c, (x - .17, s * .47 - .07, .30 * k), (x + .17, s * .47 + .07, .28 + .30 * k), tone(CHALK, r.uniform(-14, 0)), rough=.01) for s in (-1, 1) for k in range(6)]; [c.hull([(x + e, .47 * math.sin(a) * q, 1.62 + .33 * math.cos(a) * q) for e in (-.17, .17) for a in (t - .24, t + .24) for q in (.86, 1.2)], tone(CHALK, r.uniform(-12, 2))) for t in np.linspace(-1.35, 1.35, 6)]; plank_door(c, x, 1.70, seed, (5, 2, 22))
    return c
for k_, s_ in (("plain", 15), ("plain2", 16), ("door", 17), ("window", 18)): piece("flint_" + k_, shape=0, clip=0 if k_ == "door" else 2, low=False)(lambda k=k_, s=s_: flint(k, s))
def ruin(kind, seed=1):
    """What the sea left of a wall in the low town: broken, green to the high water mark, bearded with weed."""
    c = new(seed); x = -.5; r = c.rng; top = {"high": 2.2, "mid": 1.45, "low": .8, "door": 2.0, "window": 2.1}[kind]; wet = lambda col: lambda n, p: tone(SCUM if p.z < 1.35 + .15 * math.sin(p.y * 9) and grain(p, 1.7) > -.35 else col, round(grain(p) * 6) + (6 if n.z > .4 else 0) - (8 if p.z < .4 else 0))
    z, row = 0, 0; edge = lambda y: top * (.80 + .20 * math.sin(y * 5 + seed) * math.cos(y * 3 + seed * 2))
    while z < top:
        h = .29 * r.uniform(.9, 1.1); y = -.5 - (.2 if row % 2 else 0)
        while y < .49:
            l = r.uniform(.36, .58); a, b = max(y, -.5), min(y + l, .5); y += l; m = (a + b) / 2
            if b - a < .06 or z + h > edge(m) + .12 or (kind == "door" and abs(m) < .40 and z < 1.6) or (kind == "window" and abs(m) < .24 and .75 < z + h / 2 < 1.55): continue
            q = .14 + r.uniform(-.015, .02); c.hull([(x + s * q * f, yy, zz) for s in (-1, 1) for yy in (a + .012, b - .012) for zz, f in ((z + .01, 1), (z + h - .01, .95))], wet(tone(SLAB, r.uniform(-10, 6))), flat=True)
        z += h; row += 1
    [weed(c, (x + s * .16, r.uniform(-.3, .3), min(top * .7, 1.2) * r.uniform(.6, 1)), 4, .34, seed + k, .10, (s, 0)) for k, s in enumerate((-1, 1, -1))]; [barnacles(c, (x + s * .15, r.uniform(-.3, .3), .35), 6, .13, seed=seed + s, axis="x", side=s) for s in (-1, 1)]
    if kind == "door": [box(c, (x - .15, s * .46 - .07, .27 * k), (x + .15, s * .46 + .07, .26 + .27 * k), wet(tone(SLAB, r.uniform(-8, 6))), rough=.012) for s in (-1, 1) for k in range(6 if s > 0 else 7)]; beam(c, (x, -.46, 1.62), (x, .44, 1.55), .16, worn(WET, 6), .30)
    if kind == "window": beam(c, (x, -.34, 1.60), (x, .30, 1.56), .11, worn(WET, 6), .30)
    return c
for k_, s_ in (("high", 21), ("mid", 22), ("low", 23), ("door", 24), ("window", 25)): piece("ruin_" + k_, shape=0, clip=0 if k_ == "door" else 2 if k_ in ("high", "window") else 1, low=False)(lambda k=k_, s=s_: ruin(k, s))
def hullwall(kind, seed=1):
    """The side of a ship, stood on dry land: planks that belly out, a wale, a round port."""
    c = new(seed); x = -.5; r = c.rng; belly = lambda z: .10 + .13 * math.sin(min(1, z / 1.9) * 2.6); door = kind == "door"
    z = 0
    while z < WALL + .1:
        h = .24; col = tone((5, 2, 24) if r.random() > .2 else DECK, r.uniform(-4, 5)); parts = [(-.5, .5)] if not door or z > 1.72 else [(-.5, -.42), (.42, .5)]
        for y0, y1 in parts: c.hull([(x + s * (belly(zz) if s < 0 else belly(zz)), y, zz) for s in (-1, 1) for y in (y0, y1) for zz in (z + .008, z + h - .008)], (lambda q: lambda n, p: tone(q, round(grain(p, 1.4) * 4) + (6 if n.z > .3 else 0)))(col), flat=True)
        z += h
    beam(c, (x, -.5, 1.93), (x, .5, 1.93), .15, worn((3, 4, 28), 5), .56); [c.ball((x + s * (belly(q) + .01), y, q), .028, RUST, 1) for s in (-1, 1) for q in (.6, 1.3) for y in (-.42, .42)]
    if kind == "port":
        for s in (-1, 1): p = x + s * (belly(1.15) + .02); c.tube([((p - s * .04, 0, 1.15), .27), ((p + s * .03, 0, 1.15), .25)], 10, BRONZE, flat=True); c.tube([((p, 0, 1.15), .19), ((p + s * .045, 0, 1.15), .18)], 10, LIT, flat=True); beam(c, (p + s * .05, -.19, 1.15), (p + s * .05, .19, 1.15), .03, BRONZE); beam(c, (p + s * .05, 0, .96), (p + s * .05, .001, 1.34), .03, BRONZE)
    if door: beam(c, (x, -.5, 1.77), (x, .5, 1.77), .14, worn(DECK, 5), .5); plank_door(c, x, 1.68, seed, (3, 4, 24), BRONZE)
    return c
for k_, s_ in (("plain", 31), ("plain2", 32), ("port", 33), ("door", 34)): piece("ship_" + k_, shape=0, clip=0 if k_ == "door" else 2, low=False)(lambda k=k_, s=s_: hullwall(k, s))
def rail(seed=41):
    """Posts and slack rope along the edges."""
    c = new(seed); x = -.5; [c.tube([((x, y, -.4), .07), ((x + .02 * y, y, .92), .055)], 6, W(DECK, 7), flat=True) for y in (-.45,)]; c.ball((x, -.45, .93), .075, tone(SILVER, 4), 1); [c.tube([((x, -.45 + t, q - .13 * math.sin(t * 3.14)), .024) for t in np.linspace(0, 1, 6)], 4, tone(ROPE, -4 * k)) for k, q in enumerate((.82, .46))]; return c
W = lambda col, k=6: worn(col, k)
piece("rail", shape=0, clip=1)(rail)
@piece("seawall", shape=0, clip=1)
def seawall(): c = new(42); stones(c, -.5, .5, -.5, .62, -.5, .20, SLAB, .30, 42, 8); [box(c, (-.76, -.5 + .5 * k + .01, .60), (-.24, -.01 + .5 * k, .74), tone(CHALK, -22 + 6 * k), rough=.012) for k in range(2)]; barnacles(c, (-.72, .1, .2), 6, .14, axis="x"); return c

# ---------------------------------------------------------------- roofs
def crooked(w, d, kind="slate", turn=False, rise=None, smoke=None, seed=1, over=.10, sag=.30, patch=True):
    c = new(seed); rise = rise or d * .52; r = c.rng
    if kind == "slate": z, L, h = courses(c, w, d, rise, .48, .42, (34, 1, 27), .06, seed, sag=sag, ragged=.05); ridge(c, w, z, L, LEAD, seed, .07)
    else: z, L, h = courses(c, w, d, rise, .36, .66, SILVER, .05, seed, sag=sag, ragged=.07); ridge(c, w, z, L, WET, seed, .06)
    [gable(c, s * (w / 2), d, rise, lambda n, p: tone(TAR, 6 * (int(p.z * 4.5) % 2) + round(grain(p) * 3)), True) for s in (-1, 1)]
    if patch:                                                # boards nailed over a hole, and moss
        for k in range(2): x, t, s = r.uniform(-L * .6, L * .5), r.uniform(.25, .6), r.choice((-1, 1)); [c.hull([(x + .22 * i + a, s * h * (1 - tt), z(x, tt) + q) for a in (-.09, .10) for tt in (t - .13, t + .15) for q in (.08, .13)], tone(SILVER, r.uniform(-10, 8)), flat=True) for i in range(3)]
        for k in range(4): x, t, s = r.uniform(-L * .8, L * .8), r.uniform(.1, .9), r.choice((-1, 1)); c.rock((x, s * h * (1 - t), z(x, t) + .06), (.5, .4, .10), tone(MOSS, r.uniform(-8, 2)), n=8)
    if smoke: chimney(c, smoke[0], smoke[1], WALL + rise + .55, seed=seed); c.tube([((smoke[0], smoke[1], WALL + rise + .62), .13), ((smoke[0] + .05, smoke[1], WALL + rise + 1.0), .11), ((smoke[0] + .22, smoke[1], WALL + rise + 1.12), .13)], 6, tone(RUST, -4), flat=True)
    lean(c, over, WALL, .05); lantern(c, (-w / 2 - .34, -d / 2 + .45, 1.62), .9, .18); beam(c, (-w / 2, -d / 2 + .45, 2.12), (-w / 2 - .42, -d / 2 + .45, 2.16), .05, IRON)
    return turned(c) if turn else c
def roofing(name, w, d, turn=False, **k): piece(name, size=(d, w) if turn else (w, d), clip=0, up=UP, plane=1, low=False)(lambda: crooked(w, d, turn=turn, **k))
roofing("roof_a", 7, 6, smoke=(2.0, 1.2), seed=51); roofing("roof_b", 6, 5, kind="boards", smoke=(-1.6, .9), seed=52, over=-.12); roofing("roof_c", 7, 6, turn=True, seed=53, smoke=(1.8, -1.2), over=.13); roofing("roof_office", 9, 7, seed=54, smoke=(3.0, 1.4), over=.05, rise=4.1); roofing("roof_inn", 11, 7, seed=55, smoke=(-3.6, 1.6), over=-.07, rise=3.9, sag=.4); roofing("roof_shack", 5, 5, kind="boards", seed=56, over=.16)
@piece("roof_ship", size=(12, 6), clip=0, up=UP, plane=1, low=False)
def roof_ship():
    """The bank: a merchantman hauled out of the water, with her deck, a broken mast, the prow to the west and the castle to the east."""
    c = new(60); r = c.rng; z0 = 2.18; wide = lambda x: 3.25 if x > -4 else 3.25 * max(.02, 1 - ((-4 - x) / 5.0) ** 1.8); lift = lambda x: .12 * max(0, -x - 2) ** 1.5 * .55 + .10 * max(0, x - 3)
    rows = [[(x, s * wide(x), z0 - .30 + lift(x) * .8), (x, s * (wide(x) + .10), z0 + .1 + lift(x)), (x, s * (wide(x) + .02), z0 + .62 + lift(x))] for s in (1,) for x in np.linspace(-8.9, 6.3, 20)]
    for s in (-1, 1): R = [[(a, b * s, q) for a, b, q in row] for row in rows]; lofted(c, R, lambda n, p: tone((3, 4, 26) if p.z - lift(p.x) > z0 + .28 else (5, 2, 24), round(grain(p, .7) * 6)), None, lambda p, s=s: (0, s, 0)); lofted(c, [[(a, b - s * .09, q) for a, b, q in row] for row in R], W(DECK, 5), None, lambda p, s=s: (0, -s, 0)); [beam(c, tuple(A(*p[2]) + A(0, -s * .04, 0)), tuple(A(*q[2]) + A(0, -s * .04, 0)), .13, W(SILVER, 6)) for p, q in zip(R, R[1:])]
    for k in range(22): y = -3.1 + 6.2 * (k + .5) / 22; xs = [x for x in np.linspace(-8.4, 6.2, 40) if wide(x) > abs(y) + .02]; c.hull([(x, yy, z0 + lift(x) + e) for x in xs[::4] + [xs[-1]] for yy in (y - .135, y + .135) for e in (-.06, .02)], tone(DECK, r.uniform(-7, 8)), flat=True)
    c.hull([(-8.9 + a, y, z) for a, z, w in ((0, z0 + 1.0, .10), (.9, z0 - .3, .10), (2.2, .1, .10), (2.8, .05, .06), (.7, z0 + 1.0, .10)) for y in (-w, w)], W((5, 2, 20), 5)); lofted(c, [[(x, s * wide(x) * k_, z) for z, k_ in ((z0 - .2 + lift(x) * .7, 1), (1.3, .84), (.55, .45), (.12, .05))] for x in np.linspace(-8.7, -5.95, 6) for s in (1,)], W((5, 2, 24), 7), None, lambda p: (-.4, 1, -.3)); lofted(c, [[(x, -wide(x) * k_, z) for z, k_ in ((z0 - .2 + lift(x) * .7, 1), (1.3, .84), (.55, .45), (.12, .05))] for x in np.linspace(-8.7, -5.95, 6)], W((5, 2, 24), 7), None, lambda p: (-.4, -1, -.3))
    c.tube([((-8.2, 0, z0 + 1.3), .16), ((-10.6, 0, z0 + 2.5), .08)], 6, W(OAK, 6), flat=True); c.tube([((-1.2, 0, z0 - .2), .27), ((-1.05, .05, z0 + 3.6), .21), ((-.9, .05, z0 + 5.4), .17), ((-.75, .0, z0 + 5.7), 0)], 8, W(OAK, 7), flat=True); beam(c, (-1.0, -2.6, z0 + 3.9), (-1.05, 2.3, z0 + 4.4), .16, W(OAK, 6))
    rows = [[(-1.2 - .35 * math.sin(v * 3.1) - .06 * math.sin(u * 14), -2.4 + 4.4 * u, z0 + 3.95 + .5 * u - v * (2.3 + .5 * math.sin(u * 17))) for u in np.linspace(0, 1, 11)] for v in (0, .35, .7, 1)]; [lofted(c, rows, lambda n, p: tone(SAIL, round(grain(p, .6) * 9) - 6), None, lambda p, s=s: (s, 0, 0)) for s in (-1, 1)]
    [c.tube([((-1.0, 0, z0 + 4.9), .025), ((x, y, z0 + .6), .025)], 3, ROPE) for x, y in ((-5.6, 2.2), (-5.6, -2.2), (2.6, 3.1), (2.6, -3.1), (-8.0, 0))]
    box(c, (3.6, -2.9, z0), (6.3, 2.9, z0 + 1.7), lambda n, p: tone((3, 4, 26), 6 * (int(p.z * 5) % 2) + round(grain(p) * 3))); box(c, (3.35, -3.2, z0 + 1.68), (6.6, 3.2, z0 + 1.84), W(DECK, 6)); [beam(c, (3.45, y, z0 + 1.8), (3.45, y, z0 + 2.4), .10, W(SILVER, 6)) for y in np.linspace(-3.1, 3.1, 8)]; beam(c, (3.45, -3.2, z0 + 2.4), (3.45, 3.2, z0 + 2.4), .12, W(SILVER, 6)); [box(c, (3.56, y - .32, z0 + .55), (3.60, y + .32, z0 + 1.2), LIT) and [beam(c, (3.54, y + q, z0 + .5), (3.54, y + q + .001, z0 + 1.25), .04, BRONZE) for q in (-.32, 0, .32)] for y in (-1.9, 0, 1.9)]
    for y in (-2.7, 2.7): lantern(c, (6.35, y, z0 + 2.2), 1.7); beam(c, (6.35, y, z0 + 1.8), (6.35, y, z0 + 2.2), .08, BRONZE)
    return c
@piece("roof_boat", size=(9, 6), clip=0, up=UP, plane=1, low=False)
def roof_boat():
    """Father Corwin's church: a hull turned over on its walls, keel to the sky, with a cross made of oars."""
    c = new(61); r = c.rng; n = 9; half = lambda x: 3.35 * max(.03, 1 - (abs(x) / 5.7) ** 2.6); high = lambda x: WALL - .1 + 3.1 * (1 - .10 * (x / 5.2) ** 2) - (.0 if abs(x) < 4.6 else (abs(x) - 4.6) * .4)
    xs = np.linspace(-5.5, 5.5, 13)
    for i in range(n):                                       # strakes, from the gunwale to the keel
        a0, a1 = math.pi / 2 * i / n, math.pi / 2 * min(1, (i + 1.22) / n)
        for s in (-1, 1):
            for x0, x1 in zip(xs, xs[1:]):
                q = lambda x, a, e: (x, s * (half(x) + e) * math.cos(a) ** .8, WALL - .1 + (high(x) - WALL + .1 + e) * math.sin(a) ** .9); c.hull([q(x, a, e) for x in (x0 - .01, x1 + .01) for a, e in ((a0, 0), (a0, .07), (a1, -.02), (a1, .02))], tone((37, 2, 26) if i in (0, 5) else SILVER if r.random() < .3 else WET, r.uniform(-5, 6)), flat=True)
    [beam(c, (x0, 0, high(x0) + .03), (x1, 0, high(x1) + .03), .22, W(OAK, 6), .30) for x0, x1 in zip(xs, xs[1:])]; [barnacles(c, (r.uniform(-4, 4), 0, 0), 0) for _ in ()]
    for k in range(9): x = r.uniform(-4.5, 4.5); a = r.uniform(.8, 1.35); s = r.choice((-1, 1)); c.rock((x, s * half(x) * math.cos(a), WALL + (high(x) - WALL) * math.sin(a) ** .9), (.45, .35, .14), tone(SHELL if k % 2 else MOSS, r.uniform(-20, -6)), n=8)
    for a, b in (((-4.0, 0, high(-4) - .2), (-3.8, 0, high(-4) + 2.4)), ((-3.9, -.85, high(-4) + 1.55), (-3.9, .85, high(-4) + 1.75))): beam(c, a, b, .10, W(OLD, 6))
    c.hull([(-3.8 + x, y, high(-4) + 2.3 + z) for x in (-.03, .03) for y, z in ((-.14, 0), (.14, 0), (-.16, .45), (.16, .45), (0, .6))], W(OLD, 6)); lantern(c, (-3.88, 0, high(-4) + .9), 1.3)
    [c.hull([(s * 4.48 + e, y, z) for e in (-.05, .05) for y, z in ((-half(4.4), WALL - .1), (half(4.4), WALL - .1), (-half(4.4) * .8, WALL + 1.4), (half(4.4) * .8, WALL + 1.4), (0, high(4.4) - .08))], lambda n, p: tone(TAR, 6 * (int(p.z * 5) % 2))) for s in (-1, 1)]; return c
