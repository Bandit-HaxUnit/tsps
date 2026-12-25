"""Asterfell's houses and yards: grey mountain stone, black timber, slate, and the violet cloth they hide under (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their tile
and look the same from both sides. The building blocks (box, beam, stones, roofs) are Harrowfield's.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, "../harrowfield"), os.path.join(HERE, ".."), os.path.join(HERE, "../library")]
import pieces as base
from pieces import *
PIECES = base.PIECES; PIECES.clear()                                                   # Harrowfield's own stay in Harrowfield
STONE, STONE2, PALE, DARK = (8, 0, 46), (9, 0, 33), (9, 1, 62), (43, 1, 15)           # the mountain, and what it is cut into
TIMBER, TIMBER2, PLANK = (5, 2, 14), (5, 2, 20), (6, 2, 30); SLATE, SLATE2 = (43, 2, 20), (45, 2, 26); MOSSY = (14, 1, 27)
VIOLET, DVIOLET, LILAC = (48, 4, 26), (48, 4, 14), (48, 3, 52); STAR, GOLD, DGOLD = (49, 2, 104), (9, 4, 88), (7, 4, 46)
IRONW, BRASS, WAX, BONE, ROPE, STRAW = (43, 1, 18), (7, 5, 40), (9, 1, 88), (8, 1, 74), (7, 2, 40), (8, 4, 50)
WALL = 2.15
W = lambda col, k=6: worn(col, k)
def side(face, at):
    """A place on a wall: q(u, out, z) for a wall that looks along `face` (0 south, 1 east, 2 north, 3 west), `at` tiles from the middle."""
    return {0: lambda u, o, z: (u, -at - o, z), 1: lambda u, o, z: (at + o, u, z), 2: lambda u, o, z: (-u, at + o, z), 3: lambda u, o, z: (-at - o, -u, z)}[face]
def plate(c, q, pts, a, b, col): return c.hull([q(u, o, z) for u, z in pts for o in (a, b)], col, flat=True)
def shard(c, at, h, r, col, lean=(0, 0), n=5, turn=0):
    """A crystal: a prism with a cut point."""
    x, y, z = at; lx, ly = lean; low = [(x + S_(turn + 360 * k / n) * r, y + C_(turn + 360 * k / n) * r, z) for k in range(n)]; up = [(p[0] * .15 + (x + (p[0] - x)) * .85 + lx * .72, p[1] + ly * .72, z + h * .72) for p in low]
    return c.hull(low + up + [(x + lx, y + ly, z + h)], col, flat=True)
def star8(c, q, u, z, r, col, a=0, b=.05, n=8, thin=.18):
    """The village's sign, cut into anything flat: eight points, one of them longer."""
    for k in range(n): t = 360 * k / n; l = r * (1.35 if k == n // 2 else 1 if k % 2 == 0 else .55); plate(c, q, [(u, z), (u + S_(t + 24) * r * thin, z + C_(t + 24) * r * thin), (u + S_(t) * l, z + C_(t) * l), (u + S_(t - 24) * r * thin, z + C_(t - 24) * r * thin)], a, b, col)

# ---------------------------------------------------------------- shade
def cloth(c, w, d, z0, sag, col, trim, seed=1, n=7):
    """A cloth hung from four corners: it sags in the middle, and its hem hangs down all round."""
    g = random.Random(seed); H = lambda u, v: z0 - sag * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2) - .10 * (1 - abs(2 * u - 1) ** 3) * (abs(2 * v - 1) ** 3) + .025 * math.sin(9 * u + 5 * v)
    P = [[(w * (i / n - .5), d * (j / n - .5), H(i / n, j / n)) for i in range(n + 1)] for j in range(n + 1)]
    for j in range(n):
        for i in range(n): q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]]; c.hull([(x, y, z + e) for x, y, z in q for e in (0, .025)], W(tone(col, 5 if (i + j) % 2 else 0), 4))
    for face, wide, deep in ((0, w, d), (1, d, w), (2, w, d), (3, d, w)):
        q = side(face, deep / 2)
        for k in range(n): a, b = (k / n - .5) * wide, ((k + 1) / n - .5) * wide; h = z0 - .10 * (1 - abs((2 * k + 1) / n - 1) ** 3); drop = .24 + g.uniform(-.03, .08); plate(c, q, [(a, h + .03), (b, h + .03), (b, h - drop * .8), ((a + b) / 2, h - drop)], -.012, .012, W(trim if k % 2 else col, 4))
def veil_(w, d, seed):
    c = new(seed); hw, hd = w / 2 - .14, d / 2 - .14
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * hw, sy * hd; c.rock((x, y, .05), (.34, .34, .18), W(STONE2), n=9); c.tube([((x, y, 0), .065), ((x * .985, y * .985, 1.1), .055), ((x, y, 2.28), .045)], 6, W(TIMBER2)); c.ball((x, y, 2.33), .075, W(DGOLD), 1)
            c.tube([((x, y, 2.05), .012), ((x + sx * .10, y + sy * .10, 1.2), .012), ((x + sx * .11, y + sy * .11, .06), .012)], 4, ROPE)
    cloth(c, w - .16, d - .16, 2.26, .26, VIOLET, DVIOLET, seed)
    for k in range(5): a = 72 * k + 9 * seed; r = .30 * min(w, d); c.tube([((S_(a) * r, C_(a) * r, 1.98), .006), ((S_(a) * r, C_(a) * r, 1.72), .006)], 3, ROPE); c.ball((S_(a) * r, C_(a) * r, 1.68), .035, W(DARK), 1)
    return c
VEIL = dict(shape=10, clip=0, label="Veil", examine="Violet cloth on four poles. The ground under it stays dark, whatever the sky does.", light=(20, 30), floats=True)
@piece("veil", (3, 3), shade=True, **VEIL)
def veil(): return veil_(3, 3, 3)
@piece("veil_long", (5, 2), shade=True, **VEIL)
def veil_long(): return veil_(5, 2, 5)
@piece("veil_wide", (4, 4), shade=True, **VEIL)
def veil_wide(): return veil_(4, 4, 8)

# ---------------------------------------------------------------- what fell with it
@piece("starshards", (1, 1), clip=1, label="Star shards", examine="They came down with it. They are warm, and they hum when you look away.", actions=["Look-at"], light=(60, 10))
def starshards():
    c = new(11); c.rock((0, 0, .04), (.86, .8, .2), W(DARK), n=11)
    for k, (x, y, h, r, lx, ly) in enumerate(((0, .02, 1.05, .15, .06, .03), (.20, -.12, .62, .10, .16, -.08), (-.21, -.06, .74, .11, -.18, -.02), (.05, .25, .5, .09, .02, .15), (-.10, -.25, .38, .08, -.06, -.14))): shard(c, (x, y, .05), h, r, tone(LILAC if k % 2 else STAR, -4 * k), (lx, ly), turn=20 * k)
    return c

# Harrowfield's makers, in this place's colours
base.STONE, base.PALE, base.SLATE, base.MOSS, base.OAK, base.OLD, base.PLANK = STONE, PALE, SLATE, MOSSY, TIMBER, TIMBER2, PLANK; base.PLASTER, base.IRON, base.GOLD, base.GLOW = (9, 1, 78), IRONW, BRASS, (9, 5, 84)
def lathe(c, bone, at, rows, n, col, lining=None):
    """Rings of (radius, height) one over the other."""
    x, y, z = at
    for (r0, h0), (r1, h1) in zip(rows, rows[1:]): c.tube([((x, y, z + h0), max(r0, .001)), ((x, y, z + h1), max(r1, .001))], n, col, bone=bone, flat=False)
def flame(c, x, y, z, s=1.0): c.ball((x, y, z + .05 * s), .045 * s, STAR, 1); c.tube([((x, y, z), .035 * s), ((x, y, z + .10 * s), .045 * s), ((x, y, z + .24 * s), 0)], 5, (9, 4, 108), flat=False)
def finial(c, x, y, z, s=1.0):
    """An iron star on a pole: every roof in Asterfell has one, pointing at where theirs came from."""
    c.tube([((x, y, z - .3), .05 * s), ((x, y, z + .75 * s), .025 * s)], 5, IRONW); q = side(0, -y); star8(c, q, x, z + 1.0 * s, .34 * s, W(BRASS), -.02, .02, 8, .2)

# ---------------------------------------------------------------- walls
def rock(kind, seed=1):
    c = base.stonewall(kind, seed, 2.3, STONE); beam(c, (-.5, -.5, 2.16), (-.5, .5, 2.16), .16, W(TIMBER)); kind == "plain" and seed % 2 and [star8(c, side(f, .5 * (1 if f == 3 else -1)), 0, 1.35, .17, W(PALE), .08, .13) for f in (1, 3)]; return c
for k in ("plain", "window", "door"): piece(f"rock_{k}", shape=0, clip=0 if k == "door" else 2, wall=True)(lambda k=k: rock(k, 2 + len(k)))
piece("rock_star", shape=0, clip=2, wall=True)(lambda: rock("plain", 9))
for k in ("plain", "brace", "cross", "window", "door"): piece(f"frame_{k}", shape=0, clip=0 if k == "door" else 2, wall=True)(lambda k=k: base.cottage(k, 1 + len(k)))
piece("drystone", shape=0, clip=1, wall=True)(base.drystone)
piece("wattle", shape=0, clip=1, wall=True)(base.wattle)
@piece("terrace", shape=0, clip=1, wall=True)
def terrace():
    """The wall that holds a field up."""
    c = new(21); stones(c, -.5, .5, -.9, .42, -.5, .16, STONE2, .30, 5); [box(c, (-.70, y, .42), (-.30, y + .32, .50), tone(STONE, 5 * (k % 2)), rough=.015) for k, y in enumerate((-.5, -.17, .17))]; return c

# ---------------------------------------------------------------- roofs: steep, so that the snow comes off
def slates(w, d, rise, smoke, seed):
    """Bigger slates on a bigger roof, so that none of them weighs more than a house should."""
    c = new(seed); big = 1 if w * d < 45 else 1.45 if w * d < 100 else 2.0; z, L, h = base.courses(c, w, d, rise, .56 * big, .50 * big, SLATE, .07, seed, sag=.10, ragged=.03); base.ridge(c, w, z, L, SLATE2, seed, .08)
    [base.gable(c, s * w / 2, d, rise, W(STONE, 7), True) for s in (-1, 1)]; smoke and base.chimney(c, smoke[0], smoke[1], H + rise * (1 - abs(smoke[1]) / (d / 2 + .42)) + 1.0, base=H + rise * .3, seed=seed); return c
def steep(name, w, d, turn=False, rise=None, smoke=None, seed=1, bell=False, cloths=True):
    def make():
        rise_ = rise or d * .72; c = slates(w, d, rise_, smoke, seed); z = H + rise_; finial(c, -w / 2 - .1, 0, z + .1); finial(c, w / 2 + .1, 0, z + .1)
        for s in (-1, 1):
            q = side(1 if s > 0 else 3, w / 2 + .05); star8(c, q, 0, H + rise_ * .42, .34, W(DGOLD), 0, .08); [beam(c, (s * (w / 2 + .1), e * (d / 2 + .30), H - .25), (s * (w / 2 + .1), 0, z + .02), .16, W(TIMBER)) for e in (-1, 1)]
        if cloths:                                              # a violet strip hangs down the slope, for luck
            g = random.Random(seed + 40); n = 7; x0 = w * .22 * (1 if seed % 2 else -1); half = d / 2 + .42; sl = rise_ / half
            for k in range(n): a, b = k / n, (k + 1) / n; c.hull([(x0 + e * (.30 + .02 * math.sin(k)), -half * (1 - t) - .03, H - .42 * sl + (rise_ + .42 * sl) * t + .17 + up) for e in (-1, 1) for t in (a * .92 - .02, b * .92) for up in (0, .03)], W(DVIOLET if k % 3 == 0 else VIOLET))
        if bell: tower_(c, 0, 0, z - .5)
        if turn:
            for part in c.parts:
                for v in part[1].verts: v.co = Vector((-v.co.y, v.co.x, v.co.z))
        return c
    piece(name, size=(d, w) if turn else (w, d), clip=0, up=UP, plane=1, low=False)(make)
def tower_(c, x, y, z):
    """A little open belfry on a ridge."""
    box(c, (x - .75, y - .75, z - .8), (x + .75, y + .75, z + .5), W(TIMBER2)); [beam(c, (x + a * .62, y + b * .62, z + .5), (x + a * .62, y + b * .62, z + 1.75), .15, W(TIMBER)) for a in (-1, 1) for b in (-1, 1)]; c.tube([((x, y, z + 1.7), 1.25), ((x, y, z + 2.2), .72), ((x, y, z + 3.9), 0)], 4, W(SLATE, 8), phase=math.pi / 4, flat=True)
    lathe(c, None, (x, y, z + .75), [(.40, 0), (.34, .10), (.26, .45), (.10, .66), (.03, .80)], 9, W(BRASS)); finial(c, x, y, z + 3.7, 1.3)

# ---------------------------------------------------------------- what stands about
@piece("lamp", clip=1, light=(46, 14), low=False)
def lamp():
    c = new(31); c.rock((0, 0, .06), (.46, .46, .26), W(STONE2), n=10); c.tube([((0, 0, 0), .085), ((.02, 0, 1.4), .06), ((0, 0, 2.45), .05)], 6, W(TIMBER), flat=True); beam(c, (0, 0, 2.3), (0, -.42, 2.42), .07, W(TIMBER)); c.tube([((0, -.40, 2.38), .01), ((0, -.40, 2.22), .01)], 3, IRONW)
    o = (0, -.40, 2.02); [shard(c, (o[0], o[1], o[2]), h, .085, col, (0, 0), 6, t) for h, col, t in ((.17, STAR, 0), (-.17, LILAC, 30))]; [c.tube([(tuple(A(*o) + A(S_(a) * .02, C_(a) * .02, .20)), .010), (tuple(A(*o) + A(S_(a) * .13, C_(a) * .13, 0)), .014), (tuple(A(*o) + A(S_(a) * .02, C_(a) * .02, -.20)), .010)], 3, IRONW) for a in range(0, 360, 72)]; return c
@piece("prayerpole", clip=1, low=False, label="Prayer pole", examine="A strip of violet cloth for everybody who has asked for something. It is very full.", actions=["Read"])
def prayerpole():
    c = new(32); g = c.rng; c.rock((0, 0, .06), (.55, .5, .3), W(STONE2), n=10); c.tube([((0, 0, 0), .10), ((.04, .02, 1.8), .07), ((0, 0, 3.5), .04)], 6, W(TIMBER2), flat=True); star8(c, side(0, 0), 0, 3.75, .30, W(BRASS), -.02, .02)
    for k in range(17): a = 137.5 * k; z = .75 + 2.45 * k / 17; l = g.uniform(.45, .8); w = .055; p = A(S_(a) * .06, C_(a) * .06, z); o = A(S_(a), C_(a), 0); s = A(C_(a), -S_(a), 0); c.hull([tuple(p + s * e * w) for e in (-1, 1)] + [tuple(p + o * .16 + s * e * w + A(0, 0, -l * .45)) for e in (-1, 1)] + [tuple(p + o * .16 + A(0, 0, .02 - l * .45))], W([VIOLET, LILAC, DVIOLET, (9, 2, 70)][k % 4])); c.hull([tuple(p + o * .16 + s * e * w + A(0, 0, -l * .45)) for e in (-1, 1)] + [tuple(p + o * .13 + s * e * w * .9 + A(0, 0, -l)) for e in (-1, 1)] + [tuple(p + o * .15 + A(0, 0, -l * .5))], W([VIOLET, LILAC, DVIOLET, (9, 2, 70)][k % 4]))
    return c
@piece("banner", clip=1, low=False)
def banner_(): c = new(33); c.tube([((0, .1, 0), .07), ((0, .1, 3.1), .05)], 6, W(TIMBER), flat=True); c.ball((0, .1, 3.15), .08, W(BRASS), 1); base.banner(c, 0, .06, 2.95, 1.9, .72, (VIOLET, DGOLD)); return c
@piece("bench", size=(2, 1), clip=1)
def bench(): c = new(34); box(c, (-.9, -.18, .38), (.9, .20, .47), W(PLANK), rough=.015); [c.rock((x, 0, .18), (.30, .36, .42), W(STONE2), n=10, square=.5) for x in (-.66, .66)]; return c
@piece("kneeler", clip=1, label="Kneeling stone", examine="Two hollows have been worn into it, a knee's width apart.")
def kneeler(): c = new(35); c.rock((0, 0, .10), (.86, .62, .30), W(STONE), n=16, square=.5); [c.ball((x, -.02, .225), .115, W(DARK), 1) for x in (-.18, .18)]; return c
@piece("crates", clip=1)
def crates(): c = new(36); [(box(c, (x - s, y - s, z), (x + s, y + s, z + 2 * s), W(PLANK, 8), turn=t), box(c, (x - s - .02, y - s - .02, z + s * .8), (x + s + .02, y + s + .02, z + s * 1.15), W(TIMBER), turn=t)) for x, y, z, s, t in ((-.12, .08, 0, .28, 8), (.24, -.22, 0, .19, -14), (-.10, .06, .56, .19, 24))]; return c
@piece("barrel", clip=1)
def barrel(): c = new(37); lathe(c, None, (0, 0, 0), [(.26, 0), (.33, .22), (.34, .42), (.32, .62), (.26, .82), (.22, .82), (0, .80)], 11, W(PLANK, 8)); [hoop(c, None, z, r, r, .05, IRONW) for z, r in ((.16, .325), (.66, .325))]; return c
@piece("sacks", clip=1)
def sacks(): c = new(38); [(c.rock((x, y, z), (.42, .36, .46), W((8, 2, 52)), (0, 0, t), n=14), c.tube([((x, y, z + .18), .06), ((x + .03, y, z + .34), .09)], 6, W((8, 2, 46)))) for x, y, z, t in ((-.20, .10, .22, 10), (.22, .05, .22, 60), (0, -.22, .20, 100))]; return c
@piece("woodpile", size=(2, 1), clip=1)
def woodpile(): c = new(39); [c.tube([((x, -.36, z), .115), ((x, .36, z), .11)], 7, lambda n, p: tone((7, 3, 50), 0) if abs(n.y) > .8 else W(TIMBER2)(n, p), flat=True) for row in range(4) for x, z in [(-.78 + .245 * k + .12 * (row % 2), .12 + .205 * row) for k in range(7 - row % 2)]]; [beam(c, (s * .92, 0, 0), (s * .94, 0, 1.0), .09, W(TIMBER)) for s in (-1, 1)]; return c
@piece("well", size=(2, 2), clip=1, low=False, label="Well", examine="You can see the star in it. You can see the star in it by day.", actions=["Look-into"])
def well():
    c = new(40); [c.rock((S_(a) * .74, C_(a) * .74, z), (.40, .30, .28), tone(STONE, c.rng.uniform(-8, 8)), (0, 0, -a), n=12, square=.4) for k, z in enumerate((.12, .36, .60)) for a in range(12 * (k % 2), 360, 30)]; c.tube([((0, 0, .30), .60), ((0, 0, .32), .60)], 12, (48, 4, 20)); star8(c, lambda u, o, z: (u, z, .33 + o), 0, 0, .30, STAR, 0, .01)
    [beam(c, (s * .86, 0, 0), (s * .86, 0, 2.0), .13, W(TIMBER)) for s in (-1, 1)]; beam(c, (-.9, 0, 1.72), (.9, 0, 1.72), .10, W(TIMBER2)); c.tube([((.1, 0, 1.7), .012), ((.1, 0, 1.05), .012)], 3, ROPE); lathe(c, None, (.1, 0, .82), [(.12, 0), (.15, .24)], 8, W(PLANK)); [c.hull([(x, 0, 2.55 + u) for x in (-1.1, 1.1) for u in (0, .08)] + [(x, s * .72, 1.95 + u) for x in (-1.1, 1.1) for u in (0, .08)], W(SLATE)) for s in (-1, 1)]; finial(c, 0, 0, 2.65, .7); return c
@piece("signpost", clip=1, low=False, label="Signpost", examine="All of its arms point at the crater, whatever is written on them.", actions=["Read"])
def signpost(): c = new(41); c.rock((0, 0, .05), (.5, .46, .26), W(STONE2), n=10); c.tube([((0, 0, 0), .08), ((0, 0, 2.3), .06)], 6, W(TIMBER), flat=True); [box(c, (-.05 if s > 0 else -.72, -.10, z), (.72 if s > 0 else .05, -.04, z + .22), W(PLANK), turn=t, about=(0, -.07, z)) for z, s, t in ((1.85, 1, 8), (1.55, -1, -12), (1.25, 1, -20))]; star8(c, side(0, 0), 0, 2.5, .2, W(BRASS), -.02, .02); return c
@piece("notice", size=(2, 1), clip=1, low=False, label="Notice board", examine="Weather, lambs, and who was chosen this month.", actions=["Read"])
def notice(): c = new(42); [beam(c, (s * .82, 0, 0), (s * .82, 0, 1.9), .12, W(TIMBER)) for s in (-1, 1)]; box(c, (-.8, -.04, .72), (.8, .04, 1.62), W(PLANK)); [c.hull([(x, y, 2.06 - abs(y) * .8 + u) for x in (-1.0, 1.0) for y in (-.3, 0, .3) for u in (0, .05)], W(SLATE))]; [box(c, (x, -.07, z), (x + w, -.045, z + h), tone((9, 1, 82), 4 * k), turn=0) for k, (x, z, w, h) in enumerate(((-.68, 1.05, .32, .44), (-.25, .86, .28, .36), (-.2, 1.28, .36, .24), (.24, .95, .40, .54)))]; return c
@piece("cart", size=(2, 2), clip=1)
def cart(): c = new(43); box(c, (-.55, -.85, .55), (.55, .80, .64), W(PLANK)); [box(c, (s * .55 - .04, -.85, .6), (s * .55 + .04, .80, .98), W(PLANK, 8)) for s in (-1, 1)]; box(c, (-.55, .74, .6), (.55, .82, .98), W(PLANK)); [c.tube([((s * .68, .1, .46), .46), ((s * .76, .1, .46), .46)], 12, lambda n, p: W(TIMBER)(n, p) if math.hypot(p.y - .1, p.z - .46) > .34 else W(TIMBER2)(n, p), flat=True) for s in (-1, 1)]; [beam(c, (s * .4, -.8, .58), (s * .34, -1.0, .30), .07, W(TIMBER)) for s in (-1, 1)]; [c.rock((x, y, .74), (.38, .36, .28), W((8, 4, 48)), n=11) for x, y in ((-.25, -.4), (.22, -.1), (-.15, .3))]; return c
@piece("beehive", clip=1, label="Beehive", examine="The bees here fly at night. The honey is very pale.")
def beehive(): c = new(44); box(c, (-.36, -.36, .30), (.36, .36, .38), W(PLANK)); [beam(c, (x, y, 0), (x, y, .3), .07, W(TIMBER)) for x in (-.28, .28) for y in (-.28, .28)]; lathe(c, None, (0, 0, .38), [(.32, 0), (.34, .16), (.30, .34), (.20, .50), (.02, .60)], 11, W(STRAW, 8)); c.ball((0, -.32, .50), .06, (0, 0, 6), 1); return c
@piece("hay", clip=1, size=(2, 2))
def hay(): c = base.haystack(); [part.__class__ for part in ()]; return c
@piece("scarecrow", clip=1, low=False, label="Kneeling scarecrow", examine="They made it kneel, so that the star wouldn't think it was a person who wouldn't.")
def scarecrow():
    c = new(45); c.tube([((0, .1, .0), .14), ((0, .06, .5), .16), ((0, -.02, .95), .13)], 7, W((8, 2, 40)), flat=True); [c.tube([((s * .1, .05, .22), .10), ((s * .14, -.32, .10), .08), ((s * .14, .25, .06), .06)], 6, W((8, 2, 34)), flat=True) for s in (-1, 1)]; [c.tube([((s * .13, -.02, .85), .07), ((s * .22, -.26, .72), .06), ((s * .03, -.42, .98), .04)], 6, W(DVIOLET), flat=True) for s in (-1, 1)]; c.rock((0, -.08, 1.14), (.27, .27, .30), W(STRAW), n=14)
    c.hull([(S_(a) * r, -.04 + C_(a) * r, z) for r, z in ((.30, 1.04), (.26, 1.24), (.10, 1.36)) for a in range(-110, 111, 44)], W(VIOLET)); [lock(c, None, (S_(a) * .10, .06 + C_(a) * .1, .12), (S_(a), C_(a), .2), .24, .06, tone(STRAW, 5 * (a % 3)), fall=(S_(a), C_(a), -.6), back=True) for a in range(0, 360, 40)]; return c

# ---------------------------------------------------------------- stalls: a violet awning again, so each is a bit of shade too
def stall_(col, goods, seed):
    c = new(seed); [beam(c, (x, y, 0), (x, y, 2.25 if y > 0 else 1.85), .10, W(TIMBER)) for x in (-1.38, 1.38) for y in (-.40, .42)]; box(c, (-1.4, -.44, .62), (1.4, .28, .72), W(PLANK)); box(c, (-1.36, -.42, 0), (1.36, -.36, .62), W(TIMBER2)); n = 8
    [c.hull([(-1.5 + 3.0 * (k + e) / n, y, z + u) for e in (0, 1) for y, z in ((-.62, 1.80), (.48, 2.32)) for u in (0, .03)], W(VIOLET if k % 2 else col)) for k in range(n)]; [c.hull([(-1.5 + 3.0 * (k + e) / n, -.63, z) for e in (0, 1) for z in (1.81, 1.66)] + [(-1.5 + 3.0 * (k + .5) / n, -.62, 1.56)], W(col if k % 2 else VIOLET)) for k in range(n)]; goods(c); return c
def stall(name, label, examine, col, goods, seed): piece(name, size=(3, 1), clip=1, low=False, label=label, examine=examine, actions=["Trade"])(lambda: stall_(col, goods, seed))
stall("stall_food", "Baker's stall", "Flat bread, with a star pressed into every one.", (9, 2, 74), lambda c: [c.rock((-1.1 + .36 * k, -.12 + .16 * (k % 2), .78), (.32, .30, .14), W((6, 4, 44)), n=12) for k in range(7)], 51)
stall("stall_wool", "Weaver's stall", "Violet, mostly. There is a great deal of call for violet.", LILAC, lambda c: [c.tube([((-1.05 + .42 * k, -.36, .82), .11), ((-1.05 + .42 * k, .2, .82), .11)], 8, W([VIOLET, LILAC, (9, 2, 78), DVIOLET, GOLD, VIOLET][k])) for k in range(6)], 52)
stall("stall_herbs", "Herbalist's stall", "Bandages first. Then more bandages.", (20, 2, 40), lambda c: [(lathe(c, None, (-1.1 + .44 * k, -.08, .72), [(.10, 0), (.13, .12), (.05, .24), (.06, .30)], 8, [(20, 4, 36), LILAC, (0, 5, 30), (9, 3, 60), (30, 3, 40), VIOLET][k])) for k in range(6)], 53)
stall("stall_tools", "Smith's stall", "Honest iron. None of it has fallen from anywhere.", (43, 1, 34), lambda c: [(c.tube([((-1.1 + .5 * k, -.3, .76), .03), ((-1.0 + .5 * k, .2, .78), .03)], 5, W(TIMBER)), c.hull([(-1.2 + .5 * k + a, -.34 + b, .76 + d) for a in (0, .22) for b in (0, .10) for d in (0, .06)], W((43, 1, 46)))) for k in range(5)], 54)
stall("stall_star", "Pilgrims' stall", "Little tin stars, and splinters which are certainly real.", GOLD, lambda c: [shard(c, (-1.1 + .37 * k, -.1 + .1 * (k % 2), .72), .26 + .05 * (k % 3), .06, [STAR, LILAC, GOLD][k % 3], (.02, 0)) for k in range(7)], 55)

# ---------------------------------------------------------------- what grows
LARCH = [(30, 2, 20), (28, 2, 25), (44, 1, 22)]
def larch(seed, h, snow=True):
    """The mountain's own tree: narrow, dark, and always leaning towards the crater a little."""
    c = new(seed); trunk(c, h * .5, .15, TIMBER2, roots=4, seed=seed); rows = 5
    for i in range(rows):
        t = i / rows; R, z = 1.0 * (1 - t) ** .8, .8 + (h - 1.0) * t; c.tube([((0, 0, z), R * .7), ((0, 0, z + h / rows * 1.4), 0)], 8, tone(LARCH[i % 3], -4), flat=True); n = 7 - i // 2
        [lock(c, None, (S_(a) * R * .35, C_(a) * R * .35, z + .40 * (1 - t) + .12), (S_(a), C_(a), .5), R * 1.05 * c.rng.uniform(.88, 1.12), .55 * (1 - t * .5), (lambda n_, p, q=tone(LARCH[k % 3], c.rng.uniform(-4, 5)): (46, 1, 90) if snow and n_.z > .5 else q), fall=(S_(a), C_(a), -.8), lift=.05) for k in range(n) for a in [360 * (k + .5 * (i % 2)) / n]]
    return c
tree("larch", "Evergreen tree", "It smells of snow and smoke.", lambda: larch(9, 4.6), .15, TIMBER2); tree("larch_tall", "Evergreen tree", "It leans towards the crater. They all do.", lambda: larch(14, 5.8), .16, TIMBER2)
def ashen(seed):
    """A birch that has stood too long in the light: white bark, lilac leaves, and no wind in it."""
    c = new(seed); t = trunk(c, 2.3, .17, (46, 1, 78), (.2, .1), 5, seed, lambda n, p: DARK if int(p.z * 9 + 3 * grain(p, 2)) % 5 == 0 else tone((46, 1, 80), round(grain(p) * 5))); crown(c, t + A(0, 0, .5), (2.0, 2.0, 1.7), [LILAC, (47, 3, 44), (49, 2, 66), (9, 3, 80)], 8, 22, seed, .2); return c
tree("ashen", "Tree", "Its leaves have gone the colour of the sky. It doesn't seem to mind.", lambda: ashen(17), .17, (46, 1, 70))
@piece("heather", clip=0)
def heather(): c = new(61); g = c.rng; [lock(c, None, (g.uniform(-.4, .4), g.uniform(-.4, .4), -.03), (S_(k * 50), C_(k * 50), .2), g.uniform(.22, .42), .07, [(48, 3, 40), (50, 3, 48), (22, 2, 30), (47, 2, 32)][k % 4], fall=(S_(k * 50) * .5, C_(k * 50) * .5, 1), lift=.03) for k in range(13)]; return c
@piece("tuft", clip=0)
def tuft(): c = new(62); g = c.rng; [lock(c, None, (g.uniform(-.35, .35), g.uniform(-.35, .35), -.02), (S_(k * 50), C_(k * 50), .2), g.uniform(.20, .40), .075, tone((16, 2, 38), g.uniform(-7, 8)), fall=(S_(k * 50) * .5, C_(k * 50) * .5, 1), lift=.03) for k in range(10)]; return c
@piece("starbloom", clip=0, label="Starbloom", examine="It opens when the star cries. It is wide open.", light=(50, 14))
def starbloom():
    c = new(63); g = c.rng
    for k in range(6): x, y, h = g.uniform(-.36, .36), g.uniform(-.36, .36), g.uniform(.26, .5); c.tube([((x, y, -.02), .014), ((x, y, h), .010)], 3, (22, 2, 30)); [c.hull([(x, y, h), (x + S_(a + 20) * .035, y + C_(a + 20) * .035, h + .03), (x + S_(a - 20) * .035, y + C_(a - 20) * .035, h + .03), (x + S_(a) * .11, y + C_(a) * .11, h + .05)], [STAR, (9, 3, 100)][k % 2]) for a in range(0, 360, 60)]
    return c
def barley_(h, col): c = new(64); [lock(c, None, (((k % 4) + .5) / 4 - .5 + c.rng.uniform(-.1, .1), (k // 4 + .5) / 4 - .5 + c.rng.uniform(-.1, .1), -.03), (S_(k * 77), C_(k * 77), .1), h * c.rng.uniform(.8, 1.1), .09, lambda n, p, q=k: tone(col if p.z > h * .55 else (10, 3, 44), (q * 5) % 13 - 6), fall=(S_(k * 77) * .3, C_(k * 77) * .3, 1), lift=.03) for k in range(16)]; return c
piece("barley", clip=0, label="Pale barley", examine="It has grown towards the crater. From here it looks like bowing.", actions=["Pick"])(lambda: barley_(.95, (9, 3, 78)))
piece("barley_cut", clip=0, label="Cut barley", examine="It will be back.")(base.wheat_cut)
piece("cabbage", clip=0, label="Mountain cabbage", examine="It is so cold here that it's sweet.", actions=["Pick"])(base.cabbage)
piece("sheaf", clip=1)(base.sheaf); piece("reeds", clip=0)(base.reeds); piece("mushrooms", clip=0)(base.mushrooms); piece("rubble", clip=0)(base.rubble)
piece("deadtree", clip=1, low=False)(base.dead)

# ---------------------------------------------------------------- the mountain
def cliff(n, p): return tone((46, 1, 88) if n.z > .60 and p.z > 1.2 else STONE2, 7 * n.z + 4 * n.x + round(grain(p, .2) * 4))
def crag_(seed, parts): c = new(seed); [c.rock(at, s, cliff, t, n=22, square=.5, rough=.2) for at, s, t in parts]; return c
piece("boulder", clip=2, size=(2, 2))(lambda: crag_(71, (((0, 0, .45), (1.7, 1.5, 1.4), (8, 5, 20)), ((.5, -.4, .2), (.9, .8, .7), (0, 0, 60)))))
piece("stone_small", clip=1)(lambda: crag_(72, (((0, 0, .16), (.82, .74, .58), (4, 5, 20)),)))
piece("crag", clip=2, size=(4, 4), low=False)(lambda: crag_(73, (((0, 0, 1.6), (2.8, 2.5, 5.6), (5, 6, 10)), ((1.1, .7, .8), (1.8, 1.8, 3.2), (0, -8, 40)), ((-1.1, -.8, .6), (1.9, 1.7, 2.4), (6, 8, 70)), ((.8, -1.2, .35), (1.4, 1.2, 1.4), (0, 0, 20)), ((-1.0, 1.1, 1.0), (1.6, 1.6, 3.8), (-6, 4, 0)))))
piece("spire", clip=2, size=(3, 3), low=False)(lambda: crag_(74, (((0, 0, 2.2), (1.9, 1.7, 7.4), (4, -5, 25)), ((.7, .4, .8), (1.3, 1.3, 3.4), (0, -9, 40)), ((-.7, -.5, .5), (1.4, 1.2, 2.2), (6, 8, 70)))))
@piece("bigshard", size=(2, 2), clip=2, low=False, light=(56, 10), label="Star shard", examine="As tall as a door, and as warm as somebody's hand.", actions=["Look-at"])
def bigshard(): c = new(75); c.rock((0, 0, .1), (1.7, 1.6, .5), W(DARK), n=14); [shard(c, (x, y, .05), h, r, col, l, 6, 25 * k) for k, (x, y, h, r, col, l) in enumerate(((0, .1, 3.0, .34, STAR, (.35, .1)), (.5, -.25, 1.7, .22, LILAC, (.4, -.2)), (-.52, -.1, 2.0, .24, (48, 4, 40), (-.45, 0)), (.1, .6, 1.2, .18, LILAC, (.1, .4)), (-.2, -.6, 1.0, .16, STAR, (-.1, -.3))))]; return c
