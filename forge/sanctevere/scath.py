"""The Cathedral of the Unbroken Ring, in pieces that fit together, and everything that stands inside it and in the city's rooms (runs inside Blender).

It stands south to north: two towers and a front, a nave of 17 tiles between its outer walls, two arms with a dome over the
crossing, a choir. Walls are on the ground and stay when somebody is inside; all that is over them is a floor up, and doesn't.
"""
from sbase import *
from scity import spire, ashlar
HC, EAVE, RIDGE = 3.2, 11.4, 15.6                             # the ground's walls, where the high roof begins, and its ridge
wall_ = dict(shape=0, clip=2, low=False)
def cath(kind):
    c = new(200 + len(kind)); r = c.rng; x = -.5; door = kind == "door"
    if not door: ashlar(c, -.5, .5, -.3, HC, x, .30, WHITE, .72); box(c, (x - .40, -.503, -.1), (x + .40, .503, .28), W(WHITE2))
    box(c, (x - .40, -.503, HC - .22), (x + .40, .503, HC), W(WHITE)); box(c, (x - .36, -.503, HC - .34), (x + .36, .503, HC - .25), W(GILT))
    for s in (-1, 1):
        q = lambda u, o, z, s=s: (x + s * (.30 + o), u, z)
        if kind == "window": lancet(c, q, 0, .70, .27, 1.95)
        if kind == "pier": c.tube([((x + s * .34, 0, .2), .20), ((x + s * .34, 0, 2.6), .16)], 8, W(WHITE), flat=False); c.tube([((x + s * .34, 0, 2.55), .16), ((x + s * .34, 0, 2.85), .30)], 8, W(GILT), flat=False)
        if kind == "plain": plate(c, q, ogee(.30, 1.7, .62), .0, .03, W(WHITE2)); plate(c, q, ogee(.22, 1.5, .70), .02, .05, W(WHITE))
    return c
for k_ in ("plain", "window", "pier", "door"): piece("cath_" + k_, **{**wall_, "clip": 0 if k_ == "door" else 2})(lambda k=k_: cath(k))
up_ = dict(clip=0, up=UP, plane=1, low=False)
def tiles(c, a, b, u0, u1, along, rows, col=HONEY, thick=.10):
    """A slope of tiles from a=(across, z) up to b, running from u0 to u1 along "x" or "y"."""
    m = max(1, round((u1 - u0) / 1.15)); r = c.rng; P = lambda t, u, h: (u, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h) if along == "x" else (a[0] + (b[0] - a[0]) * t, u, a[1] + (b[1] - a[1]) * t + h)
    for i in range(rows):
        t0, t1 = i / rows, min(1, (i + 1.12) / rows)
        for k in range(m): v0, v1 = u0 + (u1 - u0) * k / m, u0 + (u1 - u0) * (k + 1) / m; c.hull([P(t0, v, h) for v in (v0, v1) for h in (0, thick)] + [P(t1, v, h) for v in (v0, v1) for h in (-.04, .02)], tone(col if r.random() > .08 else HONEY2, r.uniform(-5, 5)), flat=True)
def highwall(c, q, u0, u1, z0, z1, n, w, h, sill, seed=1):
    m = max(1, round((u1 - u0) / 1.6)); [plate(c, q, [(u0 + (u1 - u0) * (k + e) / m, y) for e in (0, 1) for y in (a, b)], -.30, 0, lambda n_, p: tone(WHITE, round(grain(p, .33) * 4))) for k in range(m) for a, b in ((z0, (z0 + z1) / 2), ((z0 + z1) / 2, z1))]
    [lancet(c, q, u0 + (u1 - u0) * (k + .5) / n, sill, w, h) for k in range(n)]; plate(c, q, [(u, y) for u in (u0, u1) for y in (z1 - .3, z1)], 0, .30, W(WHITE)); plate(c, q, [(u, y) for u in (u0, u1) for y in (z1 - .52, z1 - .36)], 0, .20, W(GILT)); plate(c, q, [(u, y) for u in (u0, u1) for y in (sill - .55, sill - .35)], 0, .14, W(WHITE2))
def pinnacle(c, x, y, z, s=1.0): box(c, (x - .26 * s, y - .26 * s, z), (x + .26 * s, y + .26 * s, z + 1.0 * s), W(WHITE)); c.tube([((x, y, z + 1.0 * s), .40 * s), ((x, y, z + 2.6 * s), .03)], 4, W(WHITE2), phase=math.pi / 4, flat=True); c.ball((x, y, z + 2.65 * s), .11 * s, GILT, 1)
def flyers(c, y):
    """The ribs that hold the high wall up, one on either side."""
    for s in (-1, 1):
        box(c, (s * 9.0 - .36, y - .34, HC - .1), (s * 9.0 + .36, y + .34, 6.6), W(WHITE2)); pinnacle(c, s * 9.0, y, 6.6, 1.0); pts = [(s * (8.7 - 3.9 * t), 6.2 + 3.2 * t - .9 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 6)]
        [c.hull([(x, y + e, z + h) for x, z in (a, b) for e in (-.18, .18) for h in (0, .46)], W(WHITE), flat=True) for a, b in zip(pts, pts[1:])]
def naveroof(c, y0, y1, n):
    for s in (-1, 1): tiles(c, (s * 8.95, HC - .02), (s * 4.5, 5.7), y0, y1, "y", 4); highwall(c, side(1 if s > 0 else 3, 4.6), -(y1 if s < 0 else -y0) if s < 0 else y0, -y0 if s < 0 else y1, 5.2, EAVE, n, .44, 3.7, 6.7); tiles(c, (s * 5.15, EAVE - .1), (0, RIDGE), y0, y1, "y", 6)
    c.tube([((0, y0, RIDGE + .02), .17), ((0, y1, RIDGE + .02), .17)], 5, W(GILT)); [c.tube([((0, y, RIDGE), .10), ((0, y, RIDGE + .55), 0)], 4, GILT) for y in np.arange(y0 + .5, y1, 1.0)]
@piece("cath_nave", size=(17, 8), **up_)
def cath_nave(): c = new(210); naveroof(c, -4, 4, 3); flyers(c, -3.5); flyers(c, .5); return c
def rosewindow(c, q, u, z, r):
    plate(c, q, [(u + S_(a) * r * 1.14, z + C_(a) * r * 1.14) for a in range(0, 360, 15)], 0, .14, W(GILT)); plate(c, q, [(u + S_(a) * r, z + C_(a) * r) for a in range(0, 360, 15)], .10, .16, (39, 6, 24))
    for k in range(12): a = 30 * k; plate(c, q, [(u + S_(a + e) * r * l, z + C_(a + e) * r * l) for e, l in ((-11, .52), (11, .52), (12, .84), (0, .94), (-12, .84))], .15, .19, [(38, 5, 60), (8, 6, 68), (1, 5, 46)][k % 3])
    ringmark(c, q, u, z, r * .44, (9, 5, 92), .15, .20)
def gable(c, f, half, at, z0, peak, seed):
    q = side(f, at); m = max(2, round(half)); hw = lambda z: half if z < EAVE else half * (peak - z) / (peak - EAVE); zs = [z0, 6.0, 8.8, EAVE]
    for a, b in zip(zs, zs[1:]): [plate(c, q, [(-half + 2 * half * (k + e) / m, y) for e in (0, 1) for y in (a, b)], -.35, 0, lambda n_, p: tone(WHITE, round(grain(p, .33) * 4))) for k in range(m)]
    plate(c, q, [(-half - .3, EAVE), (half + .3, EAVE), (0, peak + .7)], -.35, .02, W(WHITE)); [c.hull([q(s * x, o, z) for x, z in ((half + .5, EAVE - .1), (half + .5, EAVE + .35), (0, peak + .7), (0, peak + 1.2)) for o in (-.4, .35)], W(GILT)) for s in (-1, 1)]; x, y, z = q(0, -.05, peak + 1.1); finial(c, x, y, z, 1.5); return q
@piece("cath_arm", size=(9, 9), **up_)
def cath_arm():
    """An arm of the cathedral, its end to the west."""
    c = new(211)
    for f in (0, 2): highwall(c, side(f, 4.5), -4.5, 4.5, HC - .1, EAVE, 3, .50, 5.6, 4.6)
    for s in (-1, 1): tiles(c, (s * 5.05, EAVE - .1), (0, RIDGE), -4.6, 4.9, "x", 6)
    c.tube([((-4.7, 0, RIDGE + .02), .17), ((5, 0, RIDGE + .02), .17)], 5, W(GILT)); q = gable(c, 3, 4.5, 4.5, HC - .1, RIDGE, 5); rosewindow(c, q, 0, 9.4, 1.9); [lancet(c, q, u, 3.9, .42, 2.9) for u in (-2.6, 0, 2.6)]; [pinnacle(c, -4.6, s * 4.7, EAVE - 1.0, 1.5) for s in (-1, 1)]; return c
@piece("cath_cross", size=(17, 9), **up_)
def cath_cross():
    """Where the arms meet: a drum of windows and a golden dome over it."""
    c = new(212); [tiles(c, (s * 8.7, EAVE - .1), (s * 4.0, EAVE + .5), -4.6, 4.6, "y", 3) for s in (-1, 1)]
    for s in (-1, 1): [tiles(c, (e * 5.05, EAVE - .1), (0, RIDGE), *((4.4, 8.6) if s > 0 else (-8.6, -4.4)), "x", 5) for e in (-1, 1)]; [plate(c, side(f, 4.5), [(s * (1 if f == 0 else -1) * x, z) for x in (4.6, 8.5) for z in (HC - .1, EAVE)], -.3, 0, W(WHITE)) for f in (0, 2)]
    box(c, (-5.3, -4.9, 10.8), (5.3, 4.9, 14.6), W(WHITE)); box(c, (-5.6, -5.2, 14.6), (5.6, 5.2, 14.95), W(WHITE2)); [pinnacle(c, a * 5.1, b * 4.7, 14.9, 1.35) for a in (-1, 1) for b in (-1, 1)]; R = 4.7
    [c.tube([((0, 0, z), R), ((0, 0, z + 1.6), R)], 16, tone(WHITE, 3 * (k % 2)), flat=True) for k, z in enumerate((14.9, 16.5, 18.1))]; c.tube([((0, 0, 19.6), R + .45), ((0, 0, 20.0), R + .5)], 16, W(WHITE), flat=True); c.tube([((0, 0, 19.3), R + .22), ((0, 0, 19.6), R + .22)], 16, W(GILT), flat=True)
    for k in range(12): a = 30 * k; q = lambda u, o, z, a=a: (S_(a) * (R * .985 + o) + C_(a) * u, C_(a) * (R * .985 + o) - S_(a) * u, z); lancet(c, q, 0, 15.8, .48, 3.0); b = a + 15; c.tube([((S_(b) * (R + .18), C_(b) * (R + .18), 15.0), .20), ((S_(b) * (R + .18), C_(b) * (R + .18), 19.4), .17)], 6, W(WHITE), flat=False)
    bigdome(c, 0, 0, 20.0, R + .1, 5.6, (7, 5, 58), 16, 3, top=False); z = 25.3; c.tube([((0, 0, z), 1.45), ((0, 0, z + .35), 1.45)], 10, W(WHITE), flat=True); [column(c, S_(a) * 1.1, C_(a) * 1.1, z + .3, z + 2.6, .15, 7) for a in range(0, 360, 60)]; c.ball((0, 0, z + 1.4), .55, (9, 5, 108), 2); c.tube([((0, 0, z + 2.6), 1.45), ((0, 0, z + 2.9), 1.45)], 10, W(WHITE), flat=True); spire(c, 0, 0, z + 2.9, 1.35, 4.6, GILT, 8, fin=0); x = z + 7.4; ringmark(c, side(0, 0), 0, x + 1.25, 1.15, GILT, -.08, .08); ringmark(c, side(1, 0), 0, x + 1.25, 1.15, GILT, -.08, .08); return c
@piece("cath_choir", size=(17, 12), **up_)
def cath_choir():
    c = new(213); naveroof(c, -6, 5.7, 4); flyers(c, -4.5); flyers(c, -.5); flyers(c, 3.5); q = gable(c, 2, 4.7, 5.9, HC - .1, RIDGE, 9); [lancet(c, q, u, 4.4, .55, 6.0 if u else 7.4) for u in (-2.6, 0, 2.6)]
    for s in (-1, 1): plate(c, side(2, 5.9), [(s * 4.7, HC - .1), (s * 8.6, HC - .1), (s * 4.7, 5.9)], -.3, 0, W(WHITE)); pinnacle(c, s * 4.9, 5.7, EAVE - .8, 1.6)
    return c
@piece("cath_front", size=(17, 2), **up_)
def cath_front():
    """What the whole city looks up at."""
    c = new(214); q = gable(c, 0, 5.2, .6, HC - .1, RIDGE + 2.2, 11); rosewindow(c, q, 0, 9.6, 2.7); [lancet(c, q, u, 6.6, .40, 4.2) for u in (-4.1, 4.1)]
    for k, r in enumerate((2.9, 2.6)): pts = [(r * math.cos(t), 2.9 + r * 1.05 * math.sin(t)) for t in np.linspace(0, math.pi, 9)]; [c.hull([q(x * f, o, 2.9 + (z - 2.9) * f) for x, z in (a, b) for f in (1, 1.14) for o in (0, .62 - .25 * k)], W([WHITE, GILT][k])) for a, b in zip(pts, pts[1:])]
    plate(c, q, [(x * 2.55, z) for x, z in ((-1, 2.9), (1, 2.9), (.92, 4.1), (.6, 5.0), (0, 5.55), (-.6, 5.0), (-.92, 4.1))], .02, .08, (39, 5, 30)); ringmark(c, q, 0, 4.1, .82, GILT, .07, .16); [statue(c, (x, -1.0, 3.35), 1.0, arms="pray") or box(c, (x - .4, -1.4, 2.9), (x + .4, -.5, 3.35), W(WHITE2)) for x in (-4.0, 4.0)]; [plate(c, q, [(-5.2, z), (5.2, z), (-5.2, z + .22), (5.2, z + .22)], 0, .24, W(GILT)) for z in (6.05,)]; return c
@piece("cath_portal", size=(5, 1), clip=0, low=False, label="Cathedral doors", examine="Twice as tall as they need to be, and always open.")
def cath_portal():
    c = new(215); [column(c, s * (2.3 - .0 * k), -.1 - .3 * k, 0, 3.1, .20, 8) for s in (-1, 1) for k in (0, 1)]
    for s in (-1, 1):
        box(c, (s * 1.78 - .06, .0, .02), (s * 1.78 + .06, 1.55, 3.0), W(OAKH)); [box(c, (s * 1.78 - .10, .1 + .5 * k, z), (s * 1.78 + .10, .5 + .5 * k, z + .7), W(GILT)) for k in range(3) for z in (.25, 1.15, 2.05)]
    box(c, (-2.0, -.6, -.1), (2.0, .5, .05), W(WHITE2)); return c
@piece("cath_towerbase", size=(5, 5), clip=2, low=False)
def cath_towerbase(): c = new(216); [box(c, (-2.45 + .03 * k, -2.45 + .03 * k, z), (2.45 - .03 * k, 2.45 - .03 * k, z + .79), tone(WHITE2, 3 * (k % 2))) for k, z in enumerate((-.6, .2, 1.0, 1.8, 2.6))]; box(c, (-2.6, -2.6, -.3), (2.6, 2.6, .45), W(WHITE2)); [plate(c, side(f, 2.4), ogee(.62, 2.1, .6), 0, .05, W(WHITE)) for f in range(4)]; return c
def bell(c, x, y, z, s): lathe(c, None, (x, y, z), [(.02, 1.0 * s), (.17 * s, .92 * s), (.27 * s, .5 * s), (.33 * s, .16 * s), (.5 * s, 0), (.42 * s, 0)], 11, W(GILT))
@piece("cath_tower", size=(5, 5), **up_)
def cath_tower():
    c = new(217); h = 2.32
    for k, z in enumerate((3.2, 6.6, 10.0, 13.4)): box(c, (-h + .04 * k, -h + .04 * k, z), (h - .04 * k, h - .04 * k, z + 3.4), tone(WHITE, -3 * (k % 2))); box(c, (-h - .1, -h - .1, z + 3.2), (h + .1, h + .1, z + 3.42), W(WHITE2)); [lancet(c, side(f, h - .04 * k), u, z + .55, .30, 2.1) for f in range(4) for u in (-.8, .8)]
    [box(c, (a * 2.35 - .32, b * 2.35 - .32, 3.1), (a * 2.35 + .32, b * 2.35 + .32, 20.4), W(WHITE2)) for a in (-1, 1) for b in (-1, 1)]; z = 16.8; box(c, (-2.0, -2.0, z), (2.0, 2.0, z + .3), W(WHITE)); bell(c, 0, 0, z + .8, 2.2)
    for f in range(4): q = side(f, 2.2); [column(c, *q(u, 0, 0)[:2], z + .2, z + 3.3, .14, 7) for u in (-.75, .75)]; plate(c, q, [(-2.4, z + 3.2), (2.4, z + 3.2), (-2.4, z + 4.0), (2.4, z + 4.0)], -.3, .3, W(WHITE)); plate(c, q, [(-2.45, z + 3.2), (2.45, z + 3.2), (-2.45, z + 3.38), (2.45, z + 3.38)], 0, .36, W(GILT)); ringmark(c, q, 0, z - 1.6, .0 + .5, W(GILT), .02, .10)
    [pinnacle(c, a * 2.35, b * 2.35, 20.4, 1.2) for a in (-1, 1) for b in (-1, 1)]; spire(c, 0, 0, z + 4.0, 2.25, 11.5, HONEY, 8, fin=1.9); return c
@piece("buttress", clip=2, low=False)
def buttress(): c = new(218); [box(c, (-.42 + .03 * k, -.40 + .02 * k, z), (.42 - .03 * k, .40 - .02 * k, z + 1.0), tone(WHITE2, 4 * (k % 2))) for k, z in enumerate((-.4, .6, 1.6, 2.3))]; plate(c, side(0, .40), ogee(.18, 1.3, .8), 0, .03, W(GILT)); return c
top_sac = piece("top_sacristy", size=(8, 9), **up_)(lambda: (lambda c: ([tiles(c, (s * 4.4, HC), (0, 5.8), -4.5, 4.7, "y", 4) for s in (-1, 1)], plate(c, side(2, 4.5), [(-4.1, HC), (4.1, HC), (0, 5.7)], -.2, .05, W(WHITE)), finial(c, 0, 4.4, 5.8, .9), c)[-1])(new(219)))
# ---------------------------------------------------------------- inside
@piece("navepillar", clip=2, low=False)
def navepillar(): c = new(230); c.tube([((0, 0, 0), .50), ((0, 0, .30), .46)], 8, W(WHITE2), flat=True); [c.tube([((S_(a) * .20, C_(a) * .20, .3), .15), ((S_(a) * .20, C_(a) * .20, 3.0), .14)], 6, W(WHITE), flat=False) for a in range(45, 360, 90)]; c.tube([((0, 0, .3), .26), ((0, 0, 3.0), .25)], 8, W(WHITE)); c.tube([((0, 0, 2.95), .34), ((0, 0, 3.45), .56)], 8, W(GILT), flat=False); c.tube([((0, 0, 3.45), .6), ((0, 0, 3.62), .6)], 4, W(WHITE), flat=True); return c
@piece("highaltar", size=(5, 2), clip=1, low=False, light=(50, 8), label="High altar", examine="A gold ring as tall as a person, and a flame in it that has never once been seen to flicker.", actions=["Pray-at", "Look-behind"])
def highaltar():
    c = new(231); box(c, (-2.4, -.9, 0), (2.4, .9, .16), W(WHITE2)); box(c, (-1.7, -.5, .16), (1.7, .35, 1.0), W(WHITE)); box(c, (-1.85, -.6, 1.0), (1.85, .45, 1.14), W(WHITE)); plate(c, side(0, .5), [(-1.0, 1.1), (1.0, 1.1), (1.0, .35), (0, .2), (-1.0, .35)], .0, .05, W(BLUE)); ringmark(c, side(0, .5), 0, .72, .26, W(GILT), .04, .08); ringmark(c, side(0, -.1), 0, 2.45, 1.15, GILT, -.10, .10); [c.tube([((x, 0, 1.14), .05), ((x, 0, 1.14 + h), .045)], 7, WAX) and flame(c, x, 0, 1.14 + h, 1.2) for x, h in ((-1.6, .5), (-1.3, .7), (1.3, .7), (1.6, .5))]
    [column(c, s * 2.15, .3, .1, 3.3, .13, 7) or c.ball((s * 2.15, .3, 3.42), .17, GILT, 1) for s in (-1, 1)]; return c
@piece("hierseat", size=(3, 2), clip=1, low=False, label="Seat of the Hierarch", examine="Two thousand years, and there is one hollow worn into the arm. It fits one hand.", actions=["Study"])
def hierseat(): c = new(232); steps_(c, 2.9, -.95, -.35, 0, .3, 2); box(c, (-1.45, -.4, 0), (1.45, .95, .3), W(WHITE2)); box(c, (-.6, -.25, .3), (.6, .55, .85), W(WHITE)); box(c, (-.55, -.28, .85), (.55, .45, .95), W(BLUE)); [box(c, (s * .68 - .11, -.3, .3), (s * .68 + .11, .55, 1.25), W(WHITE)) or c.ball((s * .68, -.28, 1.3), .13, GILT, 1) for s in (-1, 1)]; plate(c, side(0, -.45), ogee(.72, 2.9, .3), -.02, .14, W(WHITE)); plate(c, side(0, -.45), ogee(.52, 2.3, .9), .12, .17, W(BLUE)); ringmark(c, side(0, -.45), 0, 2.2, .36, W(GILT), .16, .22); ringmark(c, side(0, -.5), 0, 3.6, .5, GILT, -.05, .05); return c
@piece("organ", size=(5, 2), clip=2, low=False, label="Organ", examine="Its lowest pipe is so deep that nobody has heard it. They feel it, and call it faith.")
def organ(): c = new(233); box(c, (-2.4, -.3, 0), (2.4, .9, 1.3), W(OAKH)); box(c, (-.8, -.75, .75), (.8, -.3, .92), W(WAX)); box(c, (-.7, -.95, .3), (.7, -.6, .45), W(PLANKH)); [c.tube([((x, .3, 1.3), .02), ((x, .3, 1.5), .13), ((x, .3, 1.5 + h), .13)], 7, W(GILT), flat=False) for k, x in enumerate(np.linspace(-2.15, 2.15, 15)) for h in [2.4 - 1.3 * math.cos(abs(x) * 1.45) ** 2]]; box(c, (-2.45, .0, 1.25), (2.45, .6, 1.42), W(GILT)); return c
@piece("listenbox", size=(2, 2), clip=1, low=False, label="Listening box", examine="You go in on the left and say what you have done. Somebody on the right listens. They always listen so well.", actions=["Confess", "Search"])
def listenbox():
    c = new(234); box(c, (-.95, -.55, 0), (.95, .85, .14), W(OAKH)); [box(c, (x - .06, -.55, .14), (x + .06, .85, 2.3), W(OAKH)) for x in (-.9, 0, .9)]; box(c, (-.95, .75, .14), (.95, .85, 2.3), W(OAKH)); box(c, (-1.02, -.65, 2.3), (1.02, .92, 2.46), W(OAKH)); [c.hull([(x, y, 2.46) for x in (-.95, .95) for y in (-.5, .8)] + [(0, y, 3.0) for y in (-.45, .75)], W(PLANKH)) for _ in (0,)]; ringmark(c, side(0, .5), 0, 3.2, .26, W(GILT), -.03, .03); drape_ = [(-.45, BLUE), (.45, BLUE)]
    for x, col in drape_: [c.hull([(x + (k - 2) * .16 + e, -.45 - .05 * (k % 2), z) for e in (-.09, .09) for z in (.2, 2.25)] + [(x + (k - 2) * .16, -.40, 1.2)], W(tone(col, 4 * (k % 2)))) for k in range(5)]
    [plate(c, side(0, .55), [(x - .3, 2.32), (x + .3, 2.32), (x - .3, 2.44), (x + .3, 2.44)], .08, .12, W(GILT)) for x in (-.45, .45)]; return c
@piece("candlerack", size=(2, 1), clip=1, low=False, light=(52, 8), label="Candle rack", examine="A candle for somebody you miss. You find you can't remember who lit the last one.", actions=["Light"])
def candlerack(): c = new(235); [box(c, (-.9, -.35 + .22 * k, .5 + .22 * k), (.9, -.17 + .22 * k, .58 + .22 * k), W(GILT)) for k in range(3)]; [c.tube([((s * .85, .2, 0), .04), ((s * .85, .2, 1.05), .035)], 5, W(GILT)) for s in (-1, 1)]; r = c.rng; [(c.tube([((x, -.26 + .22 * k, .58 + .22 * k), .045), ((x, -.26 + .22 * k, .58 + .22 * k + h), .042)], 6, WAX), flame(c, x, -.26 + .22 * k, .58 + .22 * k + h, .9)) for k in range(3) for x in np.linspace(-.78, .78, 7) for h in [r.uniform(.10, .28)]]; return c
@piece("rail", shape=0, clip=1, label="Choir rail", examine="'BEYOND THIS THE CLERGY.' The brass is polished on this side only.")
def rail(): c = new(236); x = -.45; box(c, (x - .10, -.5, 0), (x + .10, .5, .10), W(WHITE2)); box(c, (x - .09, -.503, .78), (x + .09, .503, .90), W(GILT)); [c.tube([((x, y, .1), .045), ((x, y, .4), .08), ((x, y, .78), .04)], 6, W(WHITE), flat=False) for y in (-.36, -.12, .12, .36)]; return c
@piece("offering", clip=1, label="Offering box", examine="It says 'FOR THE POOR', and that is exactly where it goes. You checked.", actions=["Give"])
def offering(): c = new(237); box(c, (-.3, -.26, 0), (.3, .26, .85), W(OAKH)); box(c, (-.34, -.30, .85), (.34, .30, .97), W(GILT)); box(c, (-.12, -.02, .97), (.12, .02, .98), SOOT); ringmark(c, side(0, .26), 0, .5, .18, W(GILT), 0, .03); return c
@piece("bellropes", size=(2, 1), clip=1, low=False, label="Bell ropes", examine="Two ropes. One is for the hours. The other has dust on it.", actions=["Pull"])
def bellropes(): c = new(238); [(c.tube([((x, 0, .7), .035), ((x, 0, 3.6), .03)], 5, ROPE), c.tube([((x, 0, .7), .07), ((x, 0, 1.25), .06)], 6, W(BLUE)), c.tube([((x, 0, .52), .09), ((x, 0, .7), .04)], 6, ROPE)) for x in (-.5, .5)]; box(c, (-.9, -.2, 0), (.9, .3, .12), W(WHITE2)); return c
@piece("cryptdoor", size=(3, 2), clip=1, low=False, label="Crypt stair", examine="Steps down, behind a grille. The air that comes up is warm. It ought to be cold.", actions=["Climb-down"])
def cryptdoor(): c = new(239); box(c, (-1.45, -.95, 0), (-1.05, .95, .6), W(WHITE2)); box(c, (1.05, -.95, 0), (1.45, .95, .6), W(WHITE2)); box(c, (-1.05, .6, 0), (1.05, .95, .6), W(WHITE2)); c.hull([(x, y, .03) for x in (-1.05, 1.05) for y in (-.95, .6)] + [(0, 0, .02)], SOOT); [box(c, (-1.05, -.95 + .3 * k, .03), (1.05, -.70 + .3 * k, .20 - .04 * k), tone(WHITE3, -9 * k)) for k in range(4)]; [c.tube([((x, .6, .6), .035), ((x, .6, 1.7), .03)], 5, W(GILT)) for x in np.linspace(-1.0, 1.0, 8)]; beam(c, (-1.1, .6, 1.7), (1.1, .6, 1.7), .08, W(GILT)); ringmark(c, side(0, -.6), 0, 2.05, .3, W(GILT), -.03, .03); return c
@piece("vestments", size=(2, 1), clip=1, low=False, label="Vestment chest", examine="White habits, folded. Nobody would miss one. Somebody would miss one.", actions=["Search"])
def vestments(): c = new(240); box(c, (-.92, -.4, 0), (.92, .4, .7), W(OAKH)); box(c, (-.96, -.44, .7), (.96, .44, .8), W(PLANKH)); [box(c, (x - .28, -.3, .8), (x + .28, .25, .9 + .05 * k), W([WHITE, BLUE, WHITE][k])) for k, x in enumerate((-.6, 0, .6))]; [ringmark(c, side(0, .4), x, .38, .15, W(GILT), 0, .03) for x in (-.5, .5)]; return c
@piece("pulpit", size=(2, 2), clip=1, low=False, label="Pulpit", examine="From up here a whisper reaches the doors.")
def pulpit(): c = new(241); box(c, (-.5, -.5, 0), (.5, .5, .12), W(WHITE2)); c.tube([((0, 0, .1), .22), ((0, 0, .95), .18)], 8, W(WHITE), flat=True); box(c, (-.7, -.7, .95), (.7, .7, 1.1), W(WHITE)); [box(c, (min(x0, x1), min(y0, y1), 1.1), (max(x0, x1), max(y0, y1), 1.95), W(WHITE)) for x0, y0, x1, y1 in ((-.7, -.7, .7, -.58), (-.7, -.57, -.58, .7), (.58, -.57, .7, .7))]; box(c, (-.76, -.76, 1.95), (.76, -.5, 2.05), W(GILT)); ringmark(c, side(0, .7), 0, 1.5, .28, W(GILT), 0, .04); [box(c, (-.35, .5 + .18 * k, 0), (.35, .7 + .18 * k, .95 - .22 * k), W(WHITE2)) for k in range(3)]; return c
def portrait_(seed, robe_, back_, frame_=GILT, beard_=False):
    """The same long face, the same pale eyes. Only the paint around it has aged."""
    c = new(seed); q = side(0, -.30); plate(c, q, [(-.46, .55), (.46, .55), (-.46, 2.05), (.46, 2.05)], 0, .08, W(frame_)); plate(c, q, [(-.38, .63), (.38, .63), (-.38, 1.97), (.38, 1.97)], .07, .10, back_); plate(c, q, [(-.32, .63), (.32, .63), (.24, 1.05), (-.24, 1.05), (0, 1.15)], .09, .12, W(robe_)); skin = (6, 2, 74)
    plate(c, q, [(S_(a) * .125, 1.40 + C_(a) * .20) for a in range(0, 360, 30)], .10, .14, skin); plate(c, q, [(-.06, 1.05), (.06, 1.05), (.05, 1.25), (-.05, 1.25)], .10, .13, tone(skin, -8)); plate(c, q, [(-.135, 1.50), (.135, 1.50), (.12, 1.60), (0, 1.63), (-.12, 1.60)], .12, .16, W(WHITE)); [plate(c, q, [(S_(t) * l, 1.46 + C_(t) * l) for t in (a, a + 24) for l in (.27, .31)], .085, .11, GILT) for a in range(-132, 132, 24)]
    for s in (-1, 1): plate(c, q, [(s * .055 + a, 1.435 + b) for a, b in ((-.032, 0), (0, .014), (.032, 0), (0, -.012))], .135, .15, (39, 3, 92)); plate(c, q, [(s * .055 + a, 1.435 + b) for a, b in ((-.009, -.009), (.009, -.009), (.009, .011), (-.009, .011))], .148, .156, (0, 0, 8)); plate(c, q, [(s * .09, 1.468), (s * .02, 1.462), (s * .02, 1.474), (s * .09, 1.482)], .135, .15, (6, 2, 40))
    plate(c, q, [(-.012, 1.33), (.012, 1.33), (.008, 1.42), (-.008, 1.42)], .135, .155, tone(skin, 8)); plate(c, q, [(-.04, 1.285), (.04, 1.285), (.03, 1.297), (-.03, 1.297)], .135, .148, (2, 3, 44)); beard_ and plate(c, q, [(-.10, 1.33), (-.05, 1.275), (.05, 1.275), (.10, 1.33), (.06, 1.18), (0, 1.12), (-.06, 1.18)], .12, .145, (8, 1, 70)); return c
for k_, (r_, b_, f_, d_) in enumerate(((WHITE, (39, 4, 20), GILT, False), (BLUE, (6, 3, 22), OLDG, True), ((1, 4, 30), (8, 3, 30), GILT, False), (WHITE2, (6, 2, 12), OAKH, True), ((8, 4, 50), (38, 2, 34), OLDG, False))): piece(f"portrait{k_}", clip=1, low=False, label="Portrait", examine="One of the Hierarchs. There are a great many, and the painter always seems to have liked the same light.", actions=["Study"])(lambda a=(250 + k_, r_, b_, f_, d_): portrait_(*a))
@piece("candlevat", size=(2, 1), clip=1, low=False, label="Tallow vat", examine="Good white wax, still warm. It smells of honey and of something under the honey.", actions=["Look-into"], light=(36, 16))
def candlevat(): c = new(256); c.tube([((-.35, 0, 0), .5), ((-.35, 0, .75), .52)], 10, W(IRONB), flat=True); c.tube([((-.35, 0, .70), .46), ((-.35, 0, .74), .46)], 10, WAX); beam(c, (-.95, 0, 1.5), (.95, 0, 1.5), .06, W(OAKH)); [beam(c, (s * .92, 0, 0), (s * .92, 0, 1.5), .08, W(OAKH)) for s in (-1, 1)]; [(c.tube([((x, 0, 1.48), .008), ((x, 0, 1.3), .008)], 3, ROPE), c.tube([((x, 0, 1.3), .03), ((x, 0, .95), .045)], 6, WAX)) for x in np.linspace(-.75, .8, 9)]; return c
@piece("toyknight", clip=1, label="Wooden knight", examine="Somebody made it for somebody. There is a T burnt into the bottom.", actions=["Look-at"])
def toyknight(): c = new(257); c.tube([((0, 0, .02), .12), ((0, 0, .26), .09)], 7, W(WHITE)); c.ball((0, 0, .34), .08, W(PLANKH), 1); c.tube([((.13, 0, .02), .012), ((.13, 0, .5), .010)], 4, W(GILT)); box(c, (-.4, -.35, 0), (-.18, -.13, .22), W(BLUE), turn=20); c.ball((.3, .3, .1), .1, (1, 5, 40), 1); return c
for n_, more in dict(table={}, chair={}, bed={}, shelves={}, counter={}, rug={}, chest=dict(examine="Blankets, and a white shirt for holy days."), candles={}, candelabrum={}, fireplace={}, pew={}, books=dict(examine="Lives of the Hierarchs, in two hundred volumes. They are all very much alike."), booth=dict(label="Bank booth", examine="The Almonry keeps everybody's gold, and has never once lost a coin of it."), range=dict(examine="Soup for anybody who comes to the door."), furnace=dict(examine="They melt down old rings here, and make new ones."), anvil=dict(examine="It rings the same note as the hour bell. The smith tuned it."), loom=dict(examine="White wool. Another habit, for another novice."), lectern=dict(examine="The Book of the Ring lies open at the first page. The first page is about obedience."), desk=dict(examine="Everything on it is in straight lines."), sickbed=dict(label="Rest bed", examine="Clean white linen. The pillow has a small gold ring sewn on it."), altar=dict(examine="A small altar, for people who don't like to be looked at.")).items(): lend(ASTER, n_, **more)
