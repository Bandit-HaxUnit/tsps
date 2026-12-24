"""The first pilots again, with a past."""
from catalogue import creature
from folk import *
from beasts import *
ROBBER = rig("robber", Biped, hip=.46, knee=.25, waist=.53, neck=.84, shoulder=(.20, .80), elbow=(.31, .58), hand=(.36, .35), hips=.095, lean=.17, chin=.90)
STONE = rig("menhir", Biped, hip=.98, knee=.50, waist=1.12, neck=1.66, shoulder=(.46, 1.60), elbow=(.68, 1.14), hand=(.74, .70), hips=.20, lean=.30, heavy=.6, chin=1.70)
COCK = rig("cockerel", Bird, hip=(.075, .02, .30), knee=.17, body=.39, neck=(-.12, .48), head=(-.17, .70), beak=(-.24, .70), wing=(.12, -.04, .47), tail=(.18, .47))
IDOL = rig("idol_toad", Quad, front=(.24, -.24, .30), back=(.28, .22, .30), knees=(.16, .15), hock=-.02, spine=.34, neck=(-.18, .42), head=(-.30, .46), jaw=(-.34, .36), tail=((.40, .30), (.46, .26)), hop=True)

@creature("grave_robber", "Grave-robber goblin", "Swamp", "People", 16, ROBBER, "The sack rattles when he laughs.", attack="swing", style="crush", light=(10, 24))
def grave_robber():
    look = dict(skin=(14, 2, 40), top=(6, 2, 26), arm=(14, 2, 40), legs=(5, 2, 20), wrap=(7, 1, 40), boots=(14, 2, 34)); r = ROBBER; c = gaunt(r, look, head=1.22, wide=1.05, thin=.88, chest=1.05); H = c.H
    c.pair("head", "skin", lambda s: cone(H(s * .085, .02, .165), H(s * .30, .10, .205), .040, .008, (1, .5, 1))); c.vol("head", "skin", cone(H(0, -.12, .165), H(0, -.235, .085), .026, .014)); c.vol("jaw", "skin", cone(H(0, -.09, .055), H(0, -.150, .040), .034, .020))
    c.paint(patches(.10, .28, 5), -7, ("skin", "arm", "boots")); c.paint(patches(.07, .15, 9), (12, 2, 48), ("skin", "arm")); c.paint(both(ell(H(.20, .02, .18), (.07, .05, .018))), (2, 2, 32), "skin"); c.paint(bands(2, .04, .012, wave=.02), -12, "wrap")
    c.paint(both(ell(H(.038, -.10, .172), (.034, .08, .026))), -16, "skin"); x, _, z = H(.037, 0, .172); c.mark((x, z), (.022, .013), (9, 4, 72), "skin", 14); c.mark((x - .003, z), (.0070, .0125), (0, 0, 4), "skin"); c.mark((x + .004, z + .030), (.036, .010), -22, "skin", 20, square=True)
    c.mark((0, H(0, 0, .078)[2]), (.070, .014), (1, 3, 10), "skin", one=True, deep=.09); [c.mark((q, H(0, 0, .080)[2] + .004), (.0062, .011), (8, 2, 78), "skin", one=True, deep=.09) for q in (-.045, -.018, .012, .040)]
    hood = (4, 3, 27); drape(c, "torso", [(.915, .115, .115, 0, -.13), (.855, .175, .150, 0, -.11), (.77, .270, .200, 0, -.08), (.70, .295, .215, 0, -.06)], worn(hood, 4, (.8, .66)), n=16, folds=7, deep=.05, hem=.05, seed=4, lining=(4, 2, 10))
    drape(c, "head", [(1.205, .030, .06, 0, -.08), (1.180, .100, .130, 0, -.115), (1.110, .142, .160, 0, -.120), (1.045, .146, .150, 0, -.110)], worn(hood, 4), arc=(62, 298), n=11, folds=4, deep=.03, hem=.015, seed=2, lining=(4, 2, 10)); c.tube([((0, -.03, 1.19), .055), ((0, .09, 1.17), .034), ((.02, .17, 1.08), 0)], 5, worn(hood, 4), bone="head", flat=False)
    skirts(c, "root", (.60, .150, .125, 0), (.30, .225, .195, .01), worn((6, 2, 28), 4, (.45, .28)), n=16, rows=2, hem=.06, seed=6, lining=(5, 2, 10), tear=.35); hoop(c, "root", .585, .172, .145, .040, worn((4, 3, 15), 3), cy=-.01); c.hull([(a, -.150 - d, .585 + b) for a in (-.026, .026) for b in (-.028, .028) for d in (0, .014)], (7, 3, 36), bone="root", flat=False)
    c.hull([(.06 + a, -.176 - d, .42 + b) for a in (-.04, .035) for b in (-.045, .04) for d in (0, .008)], (8, 2, 40), bone="root", flat=False); chain(c, "root", (-.10, -.15, .57), (-.12, -.17, .44), (7, 3, 34), .010, links=4); c.tube([((-.12, -.172, .44), .020), ((-.12, -.172, .425), .020)], 6, (7, 4, 44), bone="root", flat=False)
    b = A(0, .235, .80)                                       # the sack
    c.hull([b + A(math.sin(t) * k * .185, math.cos(t) * k * .150, z) for t in np.arange(0, 6.2, .8) for k, z in ((.62, -.215), (1, -.10), (.96, .06), (.45, .185))], worn((7, 2, 36), 6), bone="torso", flat=False); c.tube([(b + A(0, 0, .16), .050), (b + A(0, .01, .20), .040), (b + A(.01, .02, .27), .085)], 7, worn((7, 2, 32), 5), bone="torso", flat=False); hoop(c, "torso", .995, .052, .052, .026, (4, 3, 18), cy=.24, n=8, wave=0)
    for x, y, z, a, l in ((.05, .23, 1.06, .35, .17), (-.05, .26, 1.06, -.3, .21), (.0, .20, 1.06, .05, .13)): e = A(x, y, z); d = A(math.sin(a), .1, math.cos(a)); c.tube([(e, .013), (e + d * l * .8, .011), (e + d * l, .024)], 5, (8, 1, 66), bone="torso", flat=False)
    skull(c, "torso", b + A(.13, .07, .10), .058, (8, 1, 66), (.7, .6, .1)); c.hull([b + A(-.10 + x, .150 + y, -.03 + z) for x in (-.05, .05) for y in (0, .012) for z in (-.05, .045)], (5, 2, 26), bone="torso", flat=False)
    strap(c, "torso", ("torso",), [(-58, .84), (-25, .76), (10, .68), (45, .61)], .036, worn((4, 3, 16), 3), off=.02, middle=(0, -.06))
    fingers(c, r, "L", (14, 2, 38), (6, 1, 14), 1.1, False); fingers(c, r, "R", (14, 2, 38), (6, 1, 14), 1.1); g = held(c, r); w = worn((5, 2, 27), 5)
    c.tube([(g + A(0, .20, -.10), .017), (g + A(0, 0, 0), .018), (g + A(.01, -.20, .11), .017), (g + A(0, -.40, .24), .016)], 5, w, flat=False); e = g + A(0, -.40, .24); c.hull([e + A(x, y, z) for x, y, z in ((-.055, 0, -.01), (.055, 0, -.01), (-.060, -.09, .05), (.060, -.09, .05), (0, -.19, .11), (0, -.02, .035), (0, -.09, .035))], worn((10, 0, 36), 7), flat=False)
    c.bone = "handL"; q = A(*r.at("handL")) + A(-.01, -.05, -.095); chain(c, None, q, q + A(0, 0, -.045), (10, 0, 26), .010, links=2); m = q + A(0, 0, -.115); c.ball(m, .040, (22, 5, 78), 1); [c.tube([(m + A(x, y, -.055), .0075), (m + A(x, y, .05), .0075)], 3, (10, 0, 20)) for x, y in ((.04, .04), (-.04, .04), (.04, -.04), (-.04, -.04))]; c.tube([(m + A(0, 0, .045), .064), (m + A(0, 0, .078), .012)], 6, worn((10, 0, 28), 5), flat=False); c.tube([(m + A(0, 0, -.072), .056), (m + A(0, 0, -.050), .062)], 6, (10, 0, 22), flat=False)
    return c.finish(look, 900, .024)

def giant(r, look, seed=1, melt=.03):
    """A heavy, stooped body. Materials: skin, hide (hips and thighs)."""
    c = Creature(r.rig, seed, melt); le = r.k["lean"]; f = lambda z: -le * max(0, (z - 1.1) / .56)
    c.vol("root", "hide", ell((0, .02, 1.02), (.31, .27, .20))); c.vol("torso", "skin", ell((0, -.09, 1.20), (.33, .30, .24))); c.vol("torso", "skin", cone((-.22, f(1.46) + .06, 1.48), (.22, f(1.46) + .06, 1.48), .225, .225)); c.vol("torso", "skin", ell((0, .02, 1.56), (.34, .22, .20))); c.pair("torso", "skin", lambda s: ell((s * .15, f(1.42) - .10, 1.42), (.15, .10, .10)))
    c.vol("torso", "skin", cone((0, f(1.6) + .08, 1.60), (0, -le - .04, 1.72), .16, .12)); hy, hz = -le - .06, 1.80
    c.vol("head", "skin", ell((0, hy, hz + .02), (.130, .155, .135))); c.vol("head", "skin", cone((-.075, hy - .135, hz + .055), (.075, hy - .135, hz + .055), .032, .032)); c.vol("head", "skin", cone((0, hy - .14, hz + .035), (0, hy - .20, hz - .035), .026, .040)); c.vol("jaw", "skin", ell((0, hy - .085, hz - .095), (.110, .095, .070))); c.pair("head", "skin", lambda s: ell((s * .088, hy - .11, hz - .015), (.035, .035, .026))); c.pair("head", "skin", lambda s: ell((s * .135, hy + .03, hz), (.018, .040, .052)))
    y = -le * .6; c.pair("armU*", "skin", lambda s: cone((s * .47, y + .03, 1.55), (s * .68, y + .02, 1.14), .150, .100)); c.pair("armU*", "skin", lambda s: ell((s * .50, y + .03, 1.54), (.165, .155, .165))); c.pair("armL*", "skin", lambda s: cone((s * .68, y + .02, 1.14), (s * .715, y - .02, .95), .112, .118)); c.pair("armL*", "skin", lambda s: cone((s * .715, y - .02, .95), (s * .74, y - .07, .72), .112, .072))
    c.pair("legU*", "hide", lambda s: cone((s * .20, 0, .96), (s * .23, -.03, .52), .165, .115)); c.pair("legL*", "skin", lambda s: cone((s * .23, -.03, .50), (s * .235, .02, .14), .105, .075)); c.pair("legL*", "skin", lambda s: ell((s * .235, .04, .38), (.100, .108, .13))); c.pair("legL*", "skin", lambda s: cone((s * .24, .04, .070), (s * .29, -.19, .055), .085, .070, (1, 1, .8)))
    c.carve(both(ell((.055, hy - .165, hz + .015), (.034, .035, .022)))); c.fine(ell((0, hy - .08, hz), (.19, .19, .20))); c.head_at = (hy, hz); return c
def fists(c, r, colour, nail=(6, 1, 20), k=2.3):
    for s, n in ((1, "L"), (-1, "R")):
        x, y, z = r.at("hand" + n); q = lambda a, b, d: (x + s * a, y + b, z + d); c.hull([q(a, b, .06) for a in (-.055, .055) for b in (-.07, .055)] + [q(a, b, -.11) for a in (-.045, .070) for b in (-.115, .060)], colour, bone="hand" + n, flat=False)
        for i in range(4): yy = -.095 + .052 * i; c.tube([(q(.045, yy, -.095), .031), (q(.055, yy - .006, -.175), .028), (q(.010, yy - .010, -.225), .022)], 5, tone(colour, -4 * (i % 2)), bone="hand" + n, flat=False); c.hull([q(.012 + a, yy - .010 + b, -.232 + d) for a, b, d in ((.012, .014, .012), (.012, -.014, .012), (-.03, 0, -.016), (0, 0, -.018))], nail, bone="hand" + n, flat=False)
        c.tube([(q(-.04, -.09, -.03), .034), (q(-.07, -.145, -.10), .030), (q(-.05, -.160, -.17), .020)], 5, colour, bone="hand" + n, flat=False)
@creature("menhir_ogre", "Standing-stone ogre", "Mountains", "Big ones", 91, STONE, "They raised the stones to keep him down. He took them with him.", size=2, attack="slam", style="crush", light=(10, 24))
def menhir_ogre():
    skin = (7, 1, 44); look = dict(skin=skin, hide=(5, 2, 22)); c = giant(STONE, look); hy, hz = c.head_at
    c.paint(patches(.34, .3, 5), -6, "skin"); c.paint(patches(.20, .2, 8), 6, "skin"); blue = (38, 3, 34); c.paint(both(ell((.055, hy - .16, hz + .015), (.055, .07, .040))), -18, "skin"); c.mark((.056, hz + .012), (.024, .013), (31, 5, 84), "skin", 8); c.mark((.054, hz + .012), (.0085, .0135), (0, 0, 4), "skin"); c.mark((0, hz - .100), (.075, .013), (1, 2, 12), "skin", one=True, deep=.08)
    for z in (1.36, 1.29, 1.22): c.paint(within(lambda p, z=z: np.abs(p[:, 2] - z - .10 * np.abs(p[:, 0]) - .0) - .014, before(-.12)), blue, "skin")     # woad
    c.paint(within(lambda p: np.abs(np.hypot(p[:, 0], (p[:, 2] - 1.45)) - .115) - .016, before(-.18)), blue, "skin"); c.paint(both(within(bands(2, .10, .028), lambda p: np.abs(p[:, 0] - .66) - .17)), blue, "skin"); c.paint(both(within(lambda p: np.abs(p[:, 0] - .075) - .013, within(before(hy - .06), above(hz - .05)))), blue, "skin"); c.paint(patches(.12, .2, 6), -5, "hide"); c.paint(both(bands(2, .075, .016)), -7, "hide")
    c.mark((.025, hz - .028), (.012, .010), (4, 1, 14), "skin")
    fur = [(6, 2, 30), (5, 2, 22), (7, 1, 40)]; rng = random.Random(4)
    for row, (z, rx, ry, l) in enumerate(((1.10, .355, .315, .30), (1.02, .350, .310, .36))):
        for k in range(18): a = 20 * k + 10 * row; lock(c, "root", (S_(a) * rx, .01 - C_(a) * ry, z), (S_(a), -C_(a), .1), l * rng.uniform(.8, 1.2), .15, worn(fur[(k + row) % 3], 4), lift=.18, bow=.9, back=row == 1)
    hoop(c, "root", 1.115, .362, .325, .075, worn((4, 3, 16), 3), thick=.02, n=16); lathe(c, "root", (0, -.345, 1.115), [(0, .0), (.001, .0)], 3, (0, 0, 9)); c.hull([(S_(a) * .085 * k, -.340 - d, 1.115 + C_(a) * .085 * k) for a in range(0, 360, 45) for k, d in ((1, 0), (.55, .035))], worn((7, 4, 36), 6), bone="root", flat=False)
    for x in (-.20, .19): skull(c, "root", (x, -.31, 1.00), .058, (8, 1, 64)); chain(c, "root", (x, -.32, 1.09), (x, -.325, 1.04), links=2)
    for s in (1, -1):                                         # chains that once held him
        for z in (.80, .87): hoop(c, "armL" + "LR"[s < 0], z, .118, .118, .040, worn((5, 1, 28), 6), cx=s * .728, cy=-.225, thick=.016, n=9, wave=0)
        chain(c, "armL" + "LR"[s < 0], (s * .84, -.23, .83), (s * .86, -.23, .52), (5, 1, 26), .028, links=6)
    grey = (8, 1, 46); moss = (15, 3, 36)
    def stone(x, y, z0, z1, w, d, tilt, k):
        m = rotation((tilt[0], tilt[1], 0)); o = A(x, y, z0); q = lambda a, b, e: o + m @ A(a * w, b * d, e * (z1 - z0)); pts = [q(a, b, 0) for a in (-1, 1) for b in (-1, 1)] + [q(a * 1.05, b, .55) for a in (-1, 1) for b in (-1, 1)] + [q(-.72, b, .96) for b in (-.8, .8)] + [q(.55, b, 1.04) for b in (-.7, .7)]
        c.hull(pts, lambda n, p: tone(moss, round(grain(p) * 6)) if n.z > .55 or grain(p, .5) > .55 else tone(grey, round(grain(p, 1.4) * 7) - (6 if p.z < z0 + .2 else 0)), bone="torso", flat=True)
        for i, e in enumerate((.36, .58, .78)): rune(c, "torso", q(0, 1.03, e), m @ A(0, 1, 0), m @ A(0, 0, 1), .13, (30, 5, 72), (i + k) % 3)
        for a in (-1, 1): [lock(c, "torso", q(a * .6, -.9 + 1.8 * j, .9), (a * .4, -1 + 2 * j, 0), .20, .09, worn(moss, 5), lift=.06, back=True) for j in (0, 1)]
    stone(0, .20, 1.36, 2.34, .150, .070, (-6, 0), 0); stone(.29, .14, 1.40, 2.06, .115, .062, (-4, 15), 1); stone(-.30, .15, 1.38, 1.92, .120, .065, (-6, -18), 2)
    for z, y in ((1.42, .30), (1.62, .31)): ribbon(c, "torso", [((x, y - .20 * (abs(x) / .46) ** 2, z + .03 * math.cos(x * 6)), (x, 1, 0)) for x in np.linspace(-.46, .46, 9)], .050, .016, worn((7, 2, 38), 6))
    for s in (1, -1): ribbon(c, "torso", [((s * .44, .10, 1.62), (s, .3, .3)), ((s * .40, -.06, 1.76), (s * .4, 0, 1)), ((s * .34, -.26, 1.66), (s * .3, -1, .5)), ((s * .28, -.375, 1.45), (s * .3, -1, 0)), ((s * .26, -.385, 1.25), (s * .4, -1, -.1)), ((s * .30, -.30, 1.13), (s * .6, -1, -.2))], .055, .014, worn((7, 2, 38), 6))
    beard = [(8, 1, 54), (8, 1, 44), (7, 1, 36)]
    for row, (z, l, w) in enumerate(((hz - .115, .20, .105), (hz - .150, .34, .10))):
        for k in range(7 - row): x = (k - 3 + .5 * row) * .042; lock(c, "jaw", (x * 1.05, hy - .165 + abs(x) * .55, z), (x * 2, -1, 0), l - abs(x) * .7, .070, worn(beard[(k + row) % 3], 4), lift=.12, back=row == 1, fall=(x * .6, -.05, -1))
    for s in (1, -1): c.tube([((s * .062, hy - .175, hz - .105), .017), ((s * .072, hy - .200, hz - .060), .012), ((s * .066, hy - .205, hz - .02), 0)], 5, (8, 2, 76), bone="jaw", flat=False)
    for k in range(9): a = 90 + 22.5 * k; lock(c, "head", (S_(a) * .115, hy + .02 - C_(a) * .13, hz + .07), (S_(a), -C_(a), .2), .24, .085, worn(beard[(k + 1) % 3], 4), lift=.12)
    fists(c, STONE, (7, 1, 42)); return c.finish(look, 1250, .040)

@creature("plague_cockerel", "Plague cockerel", "Farm", "Birds", 11, COCK, "It crows at midnight. By morning, someone is ill.", attack="peck", style="stab", light=(10, 24))
def plague_cockerel():
    look = dict(coat=(6, 2, 20), breast=(5, 3, 22), beak=(7, 2, 30), leg=(8, 2, 40), bare=(0, 3, 38)); r = COCK; c = fowl(r, look, body=(.115, .185, .13), breast=(.105, .105, .13), neck=(.050, .036), skull=(.046, .058, .050), beak=(.022, .105), leg=(.055, .015), foot=.062, tail=(.05, .05, .06)); c.layers = []; h = c.h
    c.vol("neck", "bare", cone(A(*r.at("neck")) + A(0, .0, .06), h + A(0, .012, -.02), .044, .038)); c.vol("head", "bare", ell(h + A(0, .004, .0), (.050, .060, .054))); c.paint(patches(.05, .3, 4), -9, "bare"); c.paint(bands(2, .026, .008, wave=.006), -7, "bare"); c.paint(bands(2, .030, .010), -12, "leg"); c.paint(patches(.05, .2, 3), 8, "leg")
    e = (h[1] - .020, h[2] + .010); c.mark(e, (.020, .017), (1, 3, 22), "bare", side=True); c.mark(e, (.013, .012), (9, 6, 66), "bare", side=True); c.mark(e, (.0060, .0070), (0, 0, 4), "bare", side=True)
    for k, (y, l) in enumerate(((-.050, .055), (-.026, .085), (0, .100), (.026, .085), (.048, .058))): c.hull([h + A(x, y + a, z) for x in (-.008, .008) for a, z in ((-.016, .035), (.016, .035))] + [h + A(0, y + .010, .040 + l)], (0, 5, 32 if k % 2 else 27), bone="head", flat=False)
    for s in (1, -1): c.hull([h + A(s * .022 + x, -.052 + y, z) for x, y, z in ((-.010, 0, -.035), (.010, 0, -.035), (0, .012, -.05), (0, -.014, -.070), (0, .006, -.115), (.008 * s, 0, -.095))], (0, 5, 28), bone="jaw", flat=False)
    hack = [(6, 5, 38), (5, 5, 30), (7, 5, 48), (4, 4, 24)]; n0 = A(*r.at("neck"))                            # copper hackles over a teal and black body
    for row, (y, z, rr, l) in enumerate(((-.045, .505, .095, .16), (-.055, .555, .075, .16), (-.060, .600, .056, .14))):
        for k in range(12 - 2 * row): a = 360 * (k + .5 * (row % 2)) / (12 - 2 * row); lock(c, "neck", (S_(a) * rr, y - .015 - C_(a) * rr, z), (S_(a), -C_(a), .25), l, .062, worn(hack[(k + row) % 4], 4), lift=.24, bow=.8, fall=(S_(a) * .1, .15, -1), back=row == 0)
    teal = [(26, 3, 24), (28, 3, 18), (24, 3, 30), (6, 2, 14)]
    for row, (z, y0, l) in enumerate(((.335, -.02, .15), (.395, -.06, .16), (.455, -.05, .15))):
        for k in range(4):
            for s in (1, -1): y = y0 + .070 * k; lock(c, "wing" + "LR"[s < 0] if k < 3 else "tip" + "LR"[s < 0], (s * (.118 - .012 * row - .004 * k), y, z), (s, 0, .35 + .1 * row), l, .075, worn(teal[(k + row) % 4], 4), fall=(s * .02, 1, -.42), lift=.10, bow=1, back=True)
    for k in range(5):
        for s in (1, -1): lock(c, "tip" + "LR"[s < 0], (s * .120, .10 + .012 * k, .44 - .030 * k), (s, 0, .2), .24 - .02 * k, .050, worn((6, 3, 40) if k == 2 else teal[k % 4], 4), fall=(s * .06, 1, -.35), lift=.05, back=True)
    t = A(*r.at("tail")) + A(0, -.02, .02)
    for k in range(11):
        a = (k - 5) * 9; u = 1 - abs(k - 5) / 7; col = worn([(26, 4, 26), (6, 2, 11), (28, 4, 20)][k % 3], 4); p = t + A(S_(a) * .05, .02, 0); q1 = p + A(S_(a) * .10, .13, .20 * u + .06); q2 = p + A(S_(a) * .20, .31, .25 * u + .02); q3 = p + A(S_(a) * .26, .43, .08 * u - .09); o = A(C_(a), 0, 0)
        rag(c, "tail", [(x, o + A(0, .1, .3)) for x in (p, (p + q1) / 2 + A(0, -.012, .02), q1, (q1 + q2) / 2 + A(0, 0, .035), q2)], .040, col, .005); lock(c, "tail", q2 + A(0, -.02, .0), o, float(np.linalg.norm(q3 - q2)) + .03, .046, col, fall=tuple(q3 - q2), lift=.02, back=True)
    for s in (1, -1): x, y, z = r.at("legL" + "LR"[s < 0]); c.tube([((x, y, z - .07), .010), ((x + s * .004, y + .055, z - .055), .008), ((x + s * .006, y + .100, z - .025), 0)], 4, (8, 1, 60), bone="legL" + "LR"[s < 0], flat=False); hoop(c, "legL" + "LR"[s < 0], z - .035, .024, .024, .022, (7, 4, 40), cx=x, cy=y - .005, n=7, wave=0)
    stilts(c, r, (8, 2, 40)); lock_ring(c, "neck", (0, -.150, .665), .044, .050, 9, .13, .050, hack, lift=.3)
    for k in range(8): a = 45 * k; [lock(c, "legU" + n, (s * .075 + S_(a) * .042, .02 - C_(a) * .045, .285), (S_(a), -C_(a), 0), .12, .045, worn(teal[k % 4], 3), lift=.1) for s, n in ((1, "L"), (-1, "R"))]
    return c.finish(look, 720, .022)

@creature("idol_toad", "Idol toad", "Swamp", "Critters", 28, IDOL, "They left offerings until it woke up. They still leave offerings.", attack="bite", style="crush", light=(12, 24))
def idol_toad():
    r = IDOL; c = Creature(r.rig, 1, .035); look = dict(coat=(13, 3, 30), belly=(8, 2, 52), foot=(12, 3, 36), stone=(8, 1, 48))
    c.vol("root", "coat", ell((0, .08, .33), (.28, .34, .20), (12, 0, 0))); c.vol("head", "coat", ell((0, -.27, .46), (.235, .19, .115), (4, 0, 0))); c.vol("jaw", "belly", ell((0, -.26, .345), (.235, .19, .100))); c.vol("root", "belly", ell((0, -.05, .23), (.215, .26, .16))); c.vol("jaw", "belly", ell((0, -.32, .27), (.17, .13, .10)))
    c.pair("head", "coat", lambda s: ell((s * .135, -.30, .560), (.062, .066, .058))); c.pair("head", "coat", lambda s: cone((s * .15, -.20, .575), (s * .20, -.02, .50), .040, .055))
    c.pair("foreU*", "coat", lambda s: cone((s * .23, -.22, .30), (s * .33, -.24, .17), .072, .048)); c.pair("foreL*", "foot", lambda s: cone((s * .33, -.24, .17), (s * .29, -.33, .04), .046, .030)); c.pair("hindU*", "coat", lambda s: ell((s * .30, .20, .23), (.105, .20, .14), (20, 0, s * 14))); c.pair("hindL*", "foot", lambda s: cone((s * .34, .28, .08), (s * .37, .02, .04), .055, .036))
    for a in (-.6, -.05, .5): c.pair("foreL*", "foot", lambda s, a=a: cone((s * .29, -.33, .026), (s * .29 + s * math.sin(a) * .13, -.33 - math.cos(a) * .13, .016), .019, .021)); c.pair("hindL*", "foot", lambda s, a=a: cone((s * .37, .02, .030), (s * .38 + s * math.sin(a) * .16, .02 - math.cos(a) * .16, .016), .022, .023))
    c.paint(patches(.15, .3, 6), -9, "coat"); c.paint(patches(.10, .16, 9), (11, 3, 42), "coat"); c.paint(patches(.07, .24, 3), -8, "belly"); c.paint(bands(2, .045, .010, wave=.01), -9, "belly"); c.paint(bands(1, .055, .016), -7, "foot"); c.paint(both(ell((.30, .22, .30), (.10, .05, .12))), -11, "coat")
    at = (-.322, .572); c.mark(at, (.046, .036), -14, "coat", side=True); c.mark(at, (.034, .025), (7, 5, 50), "coat", side=True); c.mark(at, (.024, .0085), (0, 0, 4), "coat", side=True); c.paint(within(box((0, -.35, .400), (.7, .34, .017), soft=.003), before(-.13)), (1, 2, 11)); c.mark((.040, .495), (.012, .010), (13, 3, 11), "coat")
    rng = random.Random(5)
    for k in range(26): a = rng.uniform(20, 160) * rng.choice((1, -1)); y = rng.uniform(-.02, .34); q = c.flank(y, rng.uniform(.30, .47)); s = 1 if a > 0 else -1; w = rng.uniform(.013, .027); dome(c, "root", (s * q[0], q[1], q[2]), (w, w, w * 1.1), tone((11, 3, 40), rng.randint(-8, 6)), (0, s * 60, 0), n=5)
    grey = (8, 1, 50); lich = (12, 2, 48)
    slab = lambda n, p: tone(lich, round(grain(p) * 5)) if grain(p, .6) > .5 else tone(grey, round(grain(p, 1.5) * 8) + (6 if n.z > .7 else -4))
    for x, y, z, w, d, h, t in ((0, .10, .535, .33, .34, .085, (12, 0, 4)), (.02, .09, .605, .24, .25, .070, (12, 0, 12)), (0, .10, .665, .15, .15, .05, (10, 0, -8))): m = rotation(t); c.hull([A(x, y, z) + m @ A(a * w * e / 2, b * d * e / 2, f * h) for a in (-1, 1) for b in (-1, 1) for e, f in ((1, -.5), (1.04, .25), (.93, .5))], slab, bone="root", flat=True)
    lathe(c, "root", (0, .11, .755), [(0, .10), (.030, .095), (.040, .055), (.026, .022), (.050, .0), (.066, -.040), (.062, -.075)], 8, worn((7, 4, 42), 7), flat=False); [c.hull([(s * .013 + a, .073 - b, .815 + e) for a in (-.005, .005) for b in (0, .005) for e in (-.006, .006)], (0, 0, 6), bone="root", flat=False) for s in (1, -1)]   # the little idol
    for x, y, z, h, q in ((.13, .00, .575, .055, .020), (-.12, .02, .572, .085, .022), (-.145, .10, .555, .045, .018), (.125, .19, .545, .075, .021), (-.07, .235, .535, .05, .018)): candle(c, "root", (x, y, z), h, q, x != -.145)
    for x, y, z in ((.06, -.045, .585), (.035, -.055, .583), (-.05, -.045, .585), (.10, .13, .635), (.02, .0, .650)): c.tube([((x, y, z), .017), ((x, y, z + .010), .017)], 6, (7, 5, 48), bone="root", flat=False)
    rope = lambda n, p: (7, 2, 54) if int((p.x * 1.3 + p.z + p.y) * 26) % 2 else (7, 2, 40)
    pts = [(A(*(on_body(c, ("root", "head", "jaw", "coat"), a, .40 + .10 * C_(a) * (-1 if abs(a) < 90 else -.2), (0, -.02), .045)[0]))) for a in range(-155, 156, 18)]
    c.tube([(tuple(p), .030) for p in pts], 5, rope, bone="root", flat=False)
    for i in (4, 7, 10, 13): p = pts[i]; o = A(p[0], p[1] + .02, 0); o = o / np.linalg.norm(o); [c.hull([p + o * (.034 + .012 * k) + A(o[1] * a, -o[0] * a, -.03 - .055 * k + b) for a in (-.022, .022) for b in (0, -.055)] + [p + o * .042 + A(0, 0, -.05 - .055 * k)], (8, 1, 84 - 10 * (k % 2)), bone="root", flat=False) for k in (0, 1)]
    for k in range(9): a = -80 + 20 * k; lock(c, "root", (S_(a) * .26, .28 - C_(a) * .10 + .12, .42), (S_(a), 1, .3), .16, .08, worn((15, 4, 34), 6), lift=.1)
    c.fine(ell((0, -.34, .50), (.28, .16, .19))); return c.finish(look, 1150, .026)
