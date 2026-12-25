"""Mascarelle's houses: worn stucco, pointed windows full of candlelight and too much gold (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their tile
and look the same from both sides. The building blocks (box, beam, stones) are Harrowfield's. A piece made with `gilt` comes
twice: as the ball shows it, and as `<name>_still`, the same thing in the grey minute when the music stops.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, "../harrowfield"), os.path.join(HERE, ".."), os.path.join(HERE, "../library")]
import pieces as base
from pieces import *
PIECES = base.PIECES; PIECES.clear(); base.MOSS = MOSS = (22, 2, 24)                         # Harrowfield's own stay in Harrowfield
GILT, OLDGOLD, BRONZE = (7, 6, 50), (6, 5, 34), (6, 4, 24); LIT, FLAME = (7, 6, 80), (7, 7, 92)
RED_, DRED, OCHRE, ROSE = (0, 5, 26), (0, 5, 15), (6, 4, 40), (2, 3, 46); MARBLE, MARBLE2, SOOT = (8, 1, 72), (8, 1, 58), (6, 1, 14)
BRICK, TERRA, TERRA2 = (3, 3, 26), (3, 4, 30), (2, 4, 22); TEAL, DTEAL, SLIME = (31, 4, 28), (31, 4, 14), (22, 3, 18)
WALNUT, DARKWOOD, PORC, ROUGE = (4, 3, 20), (4, 3, 12), (8, 0, 96), (0, 5, 44); BLACK, BONE, IRONW = (0, 0, 5), (8, 1, 70), (9, 0, 20); ROPE = (7, 2, 40)
WALL = 2.15
W = lambda col, k=6: worn(col, k)
def drain(col):
    """What is left of a colour when the music stops: gold and candlelight go grey, the rest only pale."""
    h, s, l = col
    return (9, 0, max(6, min(84, int(l * .66) + 4))) if s >= 3 and 4 <= h <= 12 else (h, max(0, s - 3), max(4, int(l * .86)))
def drained(c):
    c.parts = [(b, bm, (lambda f: (lambda n, p: drain(f(n, p))))(col) if callable(col) else drain(col), *rest) for b, bm, col, *rest in c.parts]; return c
def gilt(name, **k):
    """Two pieces from f(still)."""
    dim = k.pop("dim", {})
    def add(f): piece(name, twin=name + "_still", **k)(lambda: f(False)); piece(name + "_still", **{**k, **dim})(lambda: drained(f(True))); return f
    return add
def turned(c):
    for part in c.parts:
        for v in part[1].verts: v.co = Vector((-v.co.y, v.co.x, v.co.z))
    return c
def shifted(c, dx=0, dy=0, dz=0, quarter=0):
    """Moves everything made so far; quarter turns it first."""
    for part in c.parts:
        for v in part[1].verts:
            x, y = v.co.x, v.co.y
            for _ in range(quarter): x, y = -y, x
            v.co = Vector((x + dx, y + dy, v.co.z + dz))
    return c

# ---------------------------------------------------------------- windows and masks, for any side of anything
def side(face, at):
    """A place on a wall: q(u, out, z) for a wall that looks along `face` (0 south, 1 east, 2 north, 3 west), `at` tiles from the middle."""
    return {0: lambda u, o, z: (u, -at - o, z), 1: lambda u, o, z: (at + o, u, z), 2: lambda u, o, z: (-u, at + o, z), 3: lambda u, o, z: (-at - o, -u, z)}[face]
def plate(c, q, pts, a, b, col): return c.hull([q(u, o, z) for u, z in pts for o in (a, b)], col, flat=True)
def ogee(w, h, z, n=4):
    """The outline of a pointed window: half width w, height h, from z up."""
    s = z + h * .62; arc = [(w * math.cos(t) ** .8, s + h * .38 * math.sin(t) ** 1.25) for t in np.linspace(0, math.pi / 2, n + 1)]; arc[-1] = (0, z + h)
    return [(w, z), *arc, *[(-x, y) for x, y in reversed(arc[:-1])], (-w, z)]
def window(c, q, u, z, w=.26, h=1.2, trim=GILT, glass=LIT, bars=True, sill=True):
    inner, outer = ogee(w, h, z), ogee(w + .075, h + .15, z - .02); move = lambda pts: [(u + x, y) for x, y in pts]
    plate(c, q, move(outer), -.02, .035, W(trim, 7)); plate(c, q, move(inner), 0, .045, lambda n, p: tone(glass, -14 if (p.z * 6 + (p.x + p.y) * 5) % 2 < .7 else 0))
    if bars: plate(c, q, [(u - .014, z), (u + .014, z), (u - .014, z + h * .95), (u + .014, z + h * .95)], .04, .06, DARKWOOD); [plate(c, q, [(u - w, z + h * t - .012), (u + w, z + h * t - .012), (u - w, z + h * t + .012), (u + w, z + h * t + .012)], .04, .06, DARKWOOD) for t in (.3, .6)]
    if sill: plate(c, q, [(u - w - .12, z - .10), (u + w + .12, z - .10), (u - w - .12, z), (u + w + .12, z)], 0, .15, W(MARBLE2))
def balcony(c, q, u, z, w=.75, deep=.42):
    plate(c, q, [(u - w, z - .12), (u + w, z - .12), (u - w, z), (u + w, z)], 0, deep, W(MARBLE2)); plate(c, q, [(u - w, z + .46), (u + w, z + .46), (u - w, z + .54), (u + w, z + .54)], deep - .10, deep + .02, W(MARBLE)); n = max(3, round(w * 5))
    [c.tube([(q(u - w + .06 + (2 * w - .12) * k / n, deep - .04, z), .030), (q(u - w + .06 + (2 * w - .12) * k / n, deep - .04, z + .22), .055), (q(u - w + .06 + (2 * w - .12) * k / n, deep - .04, z + .46), .028)], 5, W(MARBLE), flat=False) for k in range(n + 1)]; [plate(c, q, [(u + s * w - .04, z), (u + s * w + .04, z), (u + s * w - .04, z + .54), (u + s * w + .04, z + .54)], 0, deep, W(MARBLE)) for s in (-1, 1)]; [plate(c, q, [(u + s * w * .7 - .06, z - .12), (u + s * w * .7 + .06, z - .12), (u + s * w * .7, z - .45)], 0, deep * .6, W(MARBLE2)) for s in (-1, 1)]
def mask(c, q, u, z, s=1.0, face=PORC, trim=GILT, mood=0, out=0.0, eyes=BLACK, rays=0, lips=ROUGE):
    """A carnival face on a wall. mood: 1 laughs, -1 weeps, 0 does neither."""
    at = lambda a, o, b: q(u + a * s, out + o * s, z + b * s); r = c.rng
    for k in range(rays): a = 360 * k / rays; l = .86 if k % 2 else .62; c.hull([at(S_(a + e) * .36, o, C_(a + e) * .42) for e in (-11, 11) for o in (0, .05)] + [at(S_(a) * l, .02, C_(a) * l * 1.05)], W(trim, 8), flat=True)
    c.hull([at(S_(a) * .36, 0, C_(a) * .46) for a in range(0, 360, 24)] + [at(S_(a) * .30, .10, C_(a) * .38) for a in range(0, 360, 30)] + [at(0, .15, .02), at(0, .13, -.18)], lambda n, p: tone(face, round(grain(p, 1.1) * 4)), flat=False)
    c.hull([at(-.04, .12, .02), at(.04, .12, .02), at(0, .25, -.06), at(0, .11, .16)], tone(face, -5), flat=False)
    for e in (-1, 1):
        c.hull([at(e * .15 + a, o, .09 + b + e * a * .22) for a, b in ((-.095, 0), (0, .052), (.095, 0), (0, -.050)) for o in (.10, .155)], eyes, flat=False); c.hull([at(e * .15 + a, .150, .19 + b) for a, b in ((-.11, -.02 if e < 0 else .02), (.11, .02 if e < 0 else -.02), (0, .045), (0, .015))] + [at(e * .15, .10, .18)], W(trim), flat=True)
        c.hull([at(e * .19 + S_(a) * .055, .122, -.06 + C_(a) * .05) for a in range(0, 360, 60)] + [at(e * .19, .09, -.06)], tone(ROUGE, 12), flat=True)
    pts = [(-.13, mood * .045), (0, -mood * .035), (.13, mood * .045)]; [c.hull([at(x0, o, -.21 + y0 + d) for d in (-.022, .022) for o in (.10, .155)] + [at(x1, o, -.21 + y1 + d) for d in (-.022, .022) for o in (.10, .155)], lips if mood <= 0 else BLACK, flat=True) for (x0, y0), (x1, y1) in zip(pts, pts[1:])]
    if mood < 0: c.hull([at(.15 + a, .16, .02 + b) for a, b in ((-.022, 0), (.022, 0), (0, -.17), (0, .06))] + [at(.15, .10, -.02)], (31, 5, 44), flat=True)
def flame(c, x, y, z, s=1.0, still=False, r=.035, h=.16):
    c.tube([((x, y, z), r * s), ((x, y, z + h * s), r * .85 * s)], 5, (8, 1, 80), flat=False); c.tube([((x, y, z + h * s), .008), ((x, y, z + (h + .05) * s), .030 * s), ((x, y, z + (h + .15) * s), 0)], 5, FLAME, flat=False)
def swag(c, a, b, col, drop=.35, wide=.16, n=8, tail=True):
    """Cloth hung between two points."""
    a, b = A(*a), A(*b); d = (b - a) / np.linalg.norm(b - a); o = A(d[1], -d[0], 0); pt = lambda t: a + (b - a) * t - A(0, 0, drop * (1 - (2 * t - 1) ** 2))
    for w in (1, -1): lofted(c, [[tuple(pt(t) + o * w * .03 * (1 + math.sin(k * 2.3)) - A(0, 0, wide * v * (1 + .9 * (1 - (2 * t - 1) ** 2)))) for k, t in enumerate(np.linspace(0, 1, n + 1))] for v in (0, .5, 1)], W(col, 7), None, lambda p, w=w: tuple(o * w))
    if tail: [lock(c, None, tuple(e), tuple(o), drop + wide * 2, wide * 1.2, col, fall=(0, 0, -1), back=True) for e in (a, b)]

# ---------------------------------------------------------------- walls, one tile
def stucco(c, col, y0, y1, z0, z1, x=-.5, t=.09, brick=True):
    paint = lambda n, p: tone(col, round(grain(p, .5) * 5) - (9 if p.z < .55 else 0) - round(5 * max(0, grain(p, .23))))
    c.hull([(x + s * t, y, z) for s in (-1, 1) for y in (y0, y1) for z in (z0, z1)], paint, flat=True) if (y1 - y0) < .3 else [c.hull([(x + s * t, y, z) for s in (-1, 1) for y in (a, b) for z in (e, f)], paint, flat=True) for a, b in ((y0, (y0 + y1) / 2), ((y0 + y1) / 2, y1)) for e, f in ((z0, (z0 + z1) / 2), ((z0 + z1) / 2, z1))]
def fallen(c, seed, y, z, x=-.5, t=.09):
    """Where the stucco has come off, the bricks show."""
    r = random.Random(seed)
    for row in range(3):
        for k in range(3 - (row == 2)):
            a = y + (k - 1) * .15 + .07 * (row % 2); [box(c, (x + s * t - .012, a - .066, z + .085 * row), (x + s * t + .012, a + .066, z + .072 + .085 * row), tone(BRICK, r.uniform(-7, 7))) for s in (-1, 1)]
def palazzo(kind, col, seed=1, trim=GILT, stone=MARBLE2):
    c = new(seed); x = -.5; r = c.rng; door, win = kind == "door", kind == "window"
    for a, b in (((-.5, -.42), (.42, .5)) if door else ((-.5, 0), (0, .5))): box(c, (x - .15, a, 0), (x + .15, b, .34), tone(stone, r.uniform(-9, 0)), rough=.008)
    if door:
        [stucco(c, col, a, b, .34, WALL) for a, b in ((-.5, -.43), (.43, .5))]; stucco(c, col, -.43, .43, 1.98, WALL)
        for s in (-1, 1): box(c, (x - .17, s * .46 - .05, 0), (x + .17, s * .46 + .05, 1.45), W(stone)); plate(c, lambda u, o, z, s=s: (x + s * o, u, z), [(e * a, z) for e in (-1, 1) for a, z in ((.52, 1.45), (.40, 1.98))] + [(0, 2.12)], .10, .18, W(trim, 7)); plate(c, lambda u, o, z, s=s: (x + s * o, u, z), [(-.40, 1.50), (.40, 1.50), (-.36, 1.84), (.36, 1.84), (0, 2.02)], .17, .19, tone(LIT, -10))
        for k in range(4): box(c, (x + .06 + .185 * k, .37, .04), (x + .235 + .185 * k, .42, 1.48), tone((0, 4, 18), r.uniform(-3, 4)))      # its leaf stands open
        [box(c, (x + .06, .355, z), (x + .78, .435, z + .05), W(trim)) for z in (.32, 1.12)]; c.ball((x + .70, .34, .80), .04, trim, 1); box(c, (x - .32, -.42, -.05), (x + .28, .42, .05), W(stone), rough=.01)
    else:
        stucco(c, col, -.5, .5, .34, WALL)
        for s in (-1, 1):
            q = lambda u, o, z, s=s: (x + s * (.09 + o), u, z)
            if win: window(c, q, 0, .72, .24, 1.10, trim)
            elif kind == "mask": mask(c, q, 0, 1.28, .62, mood=(1, -1)[s > 0], trim=trim)
            elif kind == "plain": plate(c, q, [(-.32, .56), (.32, .56), (-.32, .60), (.32, .60)], 0, .02, W(stone)); fallen(c, seed + 3, -.12, .80)
        if kind == "pier": [c.tube([((x + s * .10, -.5, z0), a), ((x + s * .10, -.5, z1), b)], 7, m, flat=False) for s in (-1, 1) for z0, z1, a, b, m in ((.34, 1.80, .095, .080, W(MARBLE)), (1.80, 1.98, .085, .15, W(trim, 7)), (.34, .44, .13, .10, W(trim, 7)))]
    box(c, (x - .20, -.51, 2.03), (x + .20, .51, WALL), W(stone)); box(c, (x - .16, -.51, 1.97), (x + .16, .51, 2.03), W(trim, 7)); return c
def kit(name, col, seed, **k):
    for j, kind in enumerate(("window", "door", "mask", "pier", "plain")):
        gilt(f"{name}_{kind}", shape=0, clip=0 if kind == "door" else 2, low=False)(lambda still, kind=kind, j=j: palazzo(kind, col, seed + j, **k))
kit("red", RED_, 10); kit("gold", OCHRE, 20); kit("rose", ROSE, 30)

# ---------------------------------------------------------------- the floors above, and roofs
def hip(c, w, d, base_, rise, col=TERRA, over=.42, seed=1, step=.55, wide=1.25):
    """A low tiled roof with four slopes."""
    r = random.Random(seed); W2, D2 = w / 2 + over, d / 2 + over; run = min(W2, D2); n = max(3, round(math.hypot(run, rise) / step))
    for i in range(n):
        t0, t1 = i / n, min(1, (i + 1.25) / n); z0, z1 = base_ + rise * t0, base_ + rise * t1
        for f in range(4):
            along, out_ = (W2, D2) if f % 2 == 0 else (D2, W2); m = max(2, round(2 * (along - run * t0) / wide)); q = side(f, 0)
            for k in range(m):
                e = lambda t, j: (-1 + 2 * j / m) * (along - run * t); c.hull([q(e(t0, k) + .008, out_ - run * t0, z0 + h) for h in (0, .075)] + [q(e(t0, k + 1) - .008, out_ - run * t0, z0 + h) for h in (0, .075)] + [q(e(t1, k), out_ - run * t1, z1 + h) for h in (0, .02)] + [q(e(t1, k + 1), out_ - run * t1, z1 + h) for h in (0, .02)], tone(col if r.random() > .06 else TERRA2, r.uniform(-6, 6)), flat=True)
    box(c, (-W2 + .05, -D2 + .05, base_ - .10), (W2 - .05, D2 - .05, base_ + .01), W(MARBLE2)); a, b = W2 - run, D2 - run; box(c, (-a - .1, -b - .1, base_ + rise - .03), (a + .1, b + .1, base_ + rise + .07), W(TERRA2))
def pot(c, x, y, z, h=1.1):
    """The chimneys of this city are shaped like bells turned over, against sparks."""
    box(c, (x - .20, y - .20, z - 1.2), (x + .20, y + .20, z + h * .55), W(BRICK, 8)); c.tube([((x, y, z + h * .5), .22), ((x, y, z + h), .44), ((x, y, z + h * 1.04), .42)], 8, W(ROSE, 7), flat=True); c.tube([((x, y, z + h * 1.02), .34), ((x, y, z + h * 1.03), .34)], 8, SOOT, flat=True)
def upper(w, d, col, tall=2.5, seed=1, rise=1.5, trim=GILT, pots=((.28, .2),), balconies=(0,), masked=(), gap=1.45, roofed=True, terrace=False):
    """Everything over the ground floor of a rich house: tall rooms with the candles lit, a cornice and a tiled roof."""
    c = new(seed); r = c.rng; z = WALL - .02; q0 = lambda n, p: tone(col, round(grain(p, .4) * 5) - round(6 * max(0, grain(p, .19))) - (7 if p.z > z + tall - .5 else 0))
    for f in range(4):                                       # each side in panels, so that the light has something to do
        half, at = (w / 2, d / 2) if f % 2 == 0 else (d / 2, w / 2); q = side(f, at); m = max(2, round(half * 2 / 1.5))
        [plate(c, q, [(-half + 2 * half * (k + e) / m, y) for e in (0, 1) for y in (z, z + tall)], -.14, .02, q0) for k in range(m)]
        n = max(1, int((2 * half - .5) / gap)); us = [(-(n - 1) / 2 + k) * gap for k in range(n)]
        for k, u in enumerate(us):
            if (f, k) in masked: mask(c, q, u, z + tall * .52, 1.15, mood=[1, -1, 0][(k + seed) % 3], out=.02, trim=trim)
            else: window(c, q, u, z + .42, .30, tall * .64, trim, LIT if r.random() > .16 else (4, 2, 10))
        if f in balconies: balcony(c, q, us[len(us) // 2], z + .34, .78 if n < 4 else 1.15); [swag(c, q(us[len(us) // 2] + e * .1, .46, z + .84), q(us[len(us) // 2] + e * .75, .46, z + .84), DRED, .16, .16, 4, False) for e in (-1, 1)]
        [plate(c, q, [(s * half + e, y) for e in (-.09, .09) for y in (z, z + tall)], -.05, .06, W(MARBLE2)) for s in (-1, 1)]
        plate(c, q, [(s * (half + .10), y) for s in (-1, 1) for y in (z + .16, z + .28)], 0, .09, W(trim, 7)); plate(c, q, [(s * (half + .16), y) for s in (-1, 1) for y in (z + tall - .14, z + tall)], 0, .16, W(MARBLE2)); [plate(c, q, [(-half + .3 + .6 * k + e, y) for e in (-.06, .06) for y in (z + tall - .30, z + tall - .14)], 0, .13, W(trim, 7)) for k in range(int((2 * half - .3) / .6))]
    if roofed: hip(c, w, d, z + tall + .06, rise, seed=seed); [pot(c, x * w, y * d, z + tall + rise * .62) for x, y in pots]
    if terrace:                                              # a wooden terrace over the tiles, where they used to bleach their hair
        t = z + tall + rise + .35; [beam(c, (x, y, t - 1.3), (x, y, t + 1.5), .09, W(WALNUT)) for x in (-.9, .9) for y in (-.7, .7)]; [box(c, (-1.0 + .29 * k, -.8, t - .05), (-.74 + .29 * k, .8, t + .01), tone(WALNUT, r.uniform(-5, 6))) for k in range(7)]; [beam(c, (-.95, y, t + .55), (.95, y, t + .55), .06, W(WALNUT)) for y in (-.7, .7)]; [swag(c, (-.9, y, t + 1.45), (.9, y, t + 1.45), RED_, .18, .2, 5, False) for y in (-.7, .7)]
    return c
def roofing(name, w, d, col, turn=False, **k): gilt(name, size=(d, w) if turn else (w, d), clip=0, up=UP, plane=1, low=False)(lambda still: turned(upper(w, d, col, **k)) if turn else upper(w, d, col, **k))
roofing("top_a", 7, 6, RED_, seed=41, terrace=True); roofing("top_b", 7, 6, OCHRE, turn=True, seed=42, balconies=(0, 2), tall=3.0); roofing("top_c", 9, 7, ROSE, seed=43, masked=((0, 0), (0, 4)), pots=((.3, .2), (-.3, -.1))); roofing("top_d", 10, 8, RED_, seed=44, tall=3.4, balconies=(0, 1), masked=((0, 5), (2, 1)), pots=((.32, .15), (-.3, .2))); roofing("top_e", 6, 6, OCHRE, seed=45, tall=3.8, rise=1.7)
