"""The grim folk-tale look: a person, a robed figure and an animal."""
from catalogue import creature
from folk import *
from beasts import beast, beast_face
GAUNT = rig("gaunt", Biped, hip=.76, knee=.41, waist=.86, neck=1.22, shoulder=(.215, 1.13), elbow=(.300, .89), hand=(.345, .665), hips=.085, lean=.075)
OX = rig("barrow_ox", Quad, front=(.22, -.48, .84), back=(.19, .54, .80), knees=(.42, .43), hock=.05, spine=1.06, neck=(-.60, 1.08), head=(-.90, .98), jaw=(-1.02, .88), tail=((.80, 1.00), (.87, .68)), heavy=.8, stride=15)

@creature("gallows_deserter", "Gallows deserter", "Undead", "People", 34, GAUNT, "They hanged him once. It did not take.", attack="swing", style="slash", light=(8, 26))
def gallows_deserter():
    look = dict(skin=(6, 2, 40), top=(6, 2, 30), arm=(6, 2, 32), sleeve=(6, 2, 27), legs=(5, 2, 20), wrap=(7, 1, 40), boots=(4, 2, 13)); c = gaunt(GAUNT, look); H = c.H; T = ("torso", "root")
    c.paint(bands(2, .058, .012, wave=.004), -9, ("top", "arm", "sleeve")); c.paint(bands(2, .048, .013, wave=.022), -13, "wrap"); c.paint(patches(.16, .28, 4), -6, ("top", "arm", "legs", "wrap")); c.paint(patches(.11, .2, 8), 5, ("arm", "legs")); c.paint(below(.17, .01), -8, "wrap"); grim_face(c, look, stubble=(6, 1, 24)); c.paint(ell(H(0, -.03, -.01), (.09, .12, .018)), (1, 2, 26), "skin")
    steel = mail(); c_y = -.03
    drape(c, "torso", finer([(1.135, .150, .115, 0, c_y + .01), (1.06, .212, .156, 0, c_y), (.98, .200, .148, 0, c_y + .01), (.90, .172, .132, 0, -.005), (.85, .168, .130, 0, 0)]), steel, n=30, folds=3, deep=.01, hem=0, seed=2)
    drape(c, "root", finer([(.875, .170, .132, 0, 0), (.78, .196, .154, 0, .005), (.69, .212, .172, 0, .005), (.62, .222, .180, 0, .005)]), steel, n=30, folds=5, deep=.03, hem=.03, seed=5, tear=.25)
    red = (1, 3, 25); drape(c, "torso", [(1.13, .150, .122, 0, c_y + .005), (1.04, .214, .172, 0, c_y), (.94, .200, .160, 0, c_y + .01), (.855, .186, .146, 0, 0)], worn(red, 4), arc=(-40, 40), n=6, folds=5, deep=.02, hem=0, seed=3)
    drape(c, "root", [(.860, .186, .148, 0, 0), (.74, .212, .178, 0, 0), (.60, .226, .196, 0, 0), (.47, .232, .206, 0, 0)], worn(red, 4, (.75, .42)), arc=(-44, 44), n=8, folds=8, deep=.04, hem=.06, seed=11, lining=(1, 2, 14)); drape(c, "root", [(.860, .186, .150, 0, 0), (.72, .214, .182, 0, 0), (.55, .232, .204, 0, 0)], worn(red, 4, (.75, .48)), arc=(142, 222), n=7, folds=8, deep=.04, hem=.07, seed=21, lining=(1, 2, 14))
    for x, z, a, b in ((0, 1.00, .013, .070), (0, 1.018, .044, .013)): c.hull([(x + i * a, -.196 - j * .008, z + k * b) for i in (-1, 1) for j in (0, 1) for k in (-1, 1)], (8, 1, 50), bone="torso", flat=False)             # the old badge
    hood = (9, 1, 21)
    drape(c, "torso", [(1.275, .088, .088, 0, -.055), (1.215, .140, .122, 0, -.045), (1.145, .228, .165, 0, -.03), (1.075, .272, .190, 0, -.02)], worn(hood, 4, (1.2, 1.02)), n=20, folds=7, deep=.045, hem=.045, seed=6, lining=(9, 1, 9))
    drape(c, "head", [(1.548, .022, .060, 0, .020), (1.528, .084, .135, 0, -.030), (1.465, .118, .172, 0, -.062), (1.385, .124, .168, 0, -.066), (1.305, .112, .146, 0, -.062), (1.235, .100, .112, 0, -.055)], worn(hood, 3), arc=(30, 330), n=15, folds=5, deep=.03, hem=.01, seed=9, lining=(9, 1, 9))
    c.tube([((0, .055, 1.535), .060), ((.01, .150, 1.515), .038), ((.015, .215, 1.440), 0)], 6, worn(hood, 4), bone="head", flat=False)
    rope = lambda n, p: (7, 2, 52) if int((p.x + p.z + p.y) * 42) % 2 else (7, 2, 38)
    c.tube([((S_(a) * .150, -.055 - C_(a) * .135, 1.225 - .055 * C_(a)), .0165) for a in range(0, 361, 30)], 5, rope, bone="torso", flat=False); c.tube([((.028, -.196, 1.180), .022), ((.034, -.214, 1.130), .031), ((.038, -.216, 1.085), .031), ((.040, -.212, 1.045), .020)], 6, rope, bone="torso", flat=False); c.tube([((.040, -.212, 1.05), .0155), ((.050, -.222, .95), .0155), ((.044, -.215, .86), .014), ((.052, -.215, .82), .024)], 5, rope, bone="torso", flat=False)
    lea = (4, 3, 15); r = lambda a0, a1, n: [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    ribbon(c, "root", [((S_(a) * .196, -C_(a) * .158, .865 + .010 * S_(a * 2)), (S_(a), -C_(a), 0)) for a in r(0, 360, 14)], .042, .010, worn(lea, 3)); c.hull([(x, y, .865 + z) for x in (-.030, .030) for y in (-.176, -.186) for z in (-.032, .032)], (7, 3, 34), bone="root", flat=False)
    ribbon(c, "torso", [((S_(a) * (.226 - .02 * i / 6), c_y - C_(a) * .178, 1.13 - .24 * i / 6), (S_(a), -C_(a), 0)) for i, a in enumerate(r(-62, 74, 6))], .036, .008, worn(lea, 3)); ribbon(c, "torso", [((S_(a) * (.226 - .02 * i / 6), c_y - C_(a) * .178, .89 + .24 * i / 6), (S_(a), -C_(a), 0)) for i, a in enumerate(r(74, 298, 6))], .036, .008, worn(lea, 3))
    c.hull([(.185 + x, -.09 + y, .79 + z) for x in (-.02, .050) for y in (-.045, .045) for z in (-.055, .035)] + [(.245, -.09, .77)], worn((5, 3, 22), 3), bone="root", flat=False); c.hull([(.190 + x, -.09 + y, .815 + z) for x in (-.02, .054) for y in (-.050, .050) for z in (-.012, .018)], (4, 3, 15), bone="root", flat=False)
    c.tube([((-.205, -.02, .83), .024), ((-.225, .02, .66), .020), ((-.235, .05, .56), 0)], 5, (4, 3, 14), bone="root", flat=False); c.tube([((-.200, -.035, .90), .013), ((-.205, -.022, .835), .013)], 5, (7, 1, 44), bone="root", flat=False)
    c.hull([(.215 + .080 * math.cos(t) * k, -.03 + .085 * math.sin(t) * k, 1.165 + z) for t in np.arange(0, 6.2, .9) for k, z in ((1, -.050), (.72, .012), (.3, .040))], worn((10, 0, 34), 8), bone="armUL", flat=False); c.hull([(.262 + .062 * math.cos(t) * k, -.03 + .076 * math.sin(t) * k, 1.085 + z) for t in np.arange(0, 6.2, .9) for k, z in ((1, -.030), (.9, .034))], worn((6, 1, 28), 8), bone="armUL", flat=False)
    for i in range(6):                                        # half a shield, with what was meant for him
        x = -.200 + .070 * i; top = .235 * math.sqrt(max(.05, 1 - (x / .245) ** 2)); low = -top if i < 4 else (.04 if i == 4 else .09); y = .185 + .02 * abs(x) * 4
        c.hull([(x + a, y + b, .965 + z) for a in (0, .066) for b in (0, .026) for z in (low + (.03 * (i % 2) if i > 2 else 0), top)], worn(tone((5, 3, 26), -5 * (i % 2)), 4), bone="torso", flat=False)
    c.hull([(.052 * math.cos(t) * k, .205 + d, .965 + .052 * math.sin(t) * k) for t in np.arange(0, 6.2, .8) for k, d in ((1, .012), (.6, .048))], worn((4, 2, 36), 8), bone="torso", flat=False); ribbon(c, "torso", [((.232 * S_(a), .216 + .015 * abs(S_(a)), .965 + .232 * C_(a)), (0, 1, 0)) for a in r(-178, 48, 9)], .034, .010, worn((4, 2, 30), 7))
    for x, z, dx, dz in ((-.10, 1.05, -.05, .07), (-.03, .87, .05, .03)): e = A(x + dx, .455, z + dz); c.tube([(A(x, .20, z), .0085), (e, .0085)], 4, (6, 2, 36), bone="torso", flat=False); [c.hull([e + A(0, -.075, 0), e + A(0, .01, 0), e + A(a, .015, b), e + A(a, -.045, b), e + A(b * .1, 0, .004)], (10, 0, 44), bone="torso", flat=False) for a, b in ((.032, .01), (-.02, .028), (-.014, -.03))]
    fingers(c, GAUNT, "L", (6, 2, 38), grip=False); fingers(c, GAUNT, "R", (6, 2, 38)); g = held(c, GAUNT)
    c.tube([(g + A(0, .11, 0), .022), (g + A(0, .095, 0), .015), (g + A(0, -.06, 0), .015)], 5, (4, 3, 14), flat=False); c.hull([g + A(x, y, z) for x in (-.013, .013) for y, z in ((-.06, .080), (-.06, -.072), (-.082, .064), (-.082, -.058))], (4, 2, 26), flat=False)
    edge = [(-.08, .026), (-.20, .030), (-.32, .040), (-.44, .062), (-.53, .058), (-.60, .008)]; back = [(-.08, -.024), (-.20, -.022), (-.32, -.014), (-.44, .000), (-.54, .012), (-.60, .008)]
    for a, b, d, e in zip(edge, edge[1:], back, back[1:]):
        nick = .012 if a[0] in (-.20, -.32) else 0
        c.hull([g + A(x, y, z) for x in (-.0065, .0065) for y, z in (d, e)] + [g + A(0, a[0], a[1] - nick), g + A(0, b[0], b[1]), g + A(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .002)], worn((10, 0, 50) if a[0] != -.32 else (5, 2, 30), 8), flat=False)
    return c.finish(look, 980, .026)

@creature("bone_priest", "Bone priest", "Undead", "People", 58, GAUNT, "He buried a god here. He still says the prayers.", attack="invoke", style="magic", light=(8, 26))
def bone_priest():
    look = dict(skin=(8, 1, 40), top=(4, 1, 16), sleeve=(8, 1, 34), legs=(4, 1, 13), boots=(4, 1, 10), skull=(8, 1, 78)); c = gaunt(GAUNT, look, legs=False, feet=False); H = c.H
    c.prims = [p for p in c.prims if p[0] not in ("head", "jaw")]; c.carves = []; h = H(0, 0, .19); c.detail = [ell(H(0, -.10, .13), (.14, .24, .20))]
    c.vol("head", "skull", ell(H(0, .0, .205), (.092, .110, .088))); c.vol("head", "skull", cone(H(0, -.06, .180), H(0, -.235, .035), .066, .036, (1, 1, .9))); c.pair("head", "skull", lambda s: cone(H(s * .052, -.075, .200), H(s * .070, -.025, .165), .026, .020)); c.vol("head", "skull", cone(H(0, -.19, .095), H(0, -.25, .045), .026, .022))
    c.paint(patches(.09, .3, 3), (7, 2, 62), "skull"); c.paint(above(H(0, 0, .262)[2], .006, 7), (6, 2, 46), "skull")
    e = (H(0, -.082, 0)[1], H(0, 0, .168)[2]); c.mark(e, (.038, .032), (4, 1, 6), "skull", 24, True, .05); c.mark(e, (.0135, .0125), (4, 7, 62), "skull", 0, True, .05); c.mark((H(0, -.175, 0)[1], H(0, 0, .105)[2]), (.040, .009), (6, 2, 34), "skull", 40, True); c.mark((.013, H(0, 0, .040)[2]), (.010, .022), (4, 1, 9), "skull", 10); c.mark((.004, H(0, 0, .225)[2]), (.006, .050), (6, 2, 38), "skull", 14, one=True)
    for k in range(5): c.mark((H(0, -.125 - .024 * k, 0)[1], H(0, 0, .070 - .017 * k)[2]), (.0055, .017), (8, 1, 96), "skull", side=True, square=True)
    bark = (6, 2, 30); twine = (7, 2, 40)
    for s in (1, -1):                                         # antlers with what people have tied to them
        b = A(*H(s * .058, .015, .275)); beam = [b, b + A(s * .085, .045, .085), b + A(s * .185, .050, .205), b + A(s * .215, -.005, .365), b + A(s * .165, -.075, .500)]
        c.tube([(p, q) for p, q in zip(beam, (.026, .022, .019, .015, 0))], 5, worn(bark, 6), bone="head", flat=False)
        for i, w, l in ((0, (s * .15, -.9, .5), .15), (1, (s * .1, -.8, .75), .19), (2, (s * .9, -.1, .6), .17), (3, (s * .75, .35, .7), .15), (3, (-s * .5, -.2, .85), .14)): w = A(*w) / np.linalg.norm(w); p = beam[i]; c.tube([(p, .016), (p + w * l * .55, .012), (p + w * l + A(0, 0, .02), 0)], 4, lambda n, p, z=p[2] + l * .5: (8, 1, 62) if p.z > z + .06 else bark, bone="head", flat=False)
        for (i, l, kind) in ((2, .13, 0), (1, .10, 1)) if s > 0 else ((2, .16, 1), (3, .20, 2), (1, .09, 0)):
            p = beam[i]; q = p + A(0, 0, -l); c.tube([(p, .005), (q, .005)], 3, twine, bone="head", flat=False)
            if kind == 0: skull(c, "head", q + A(0, 0, -.025), .026, (8, 1, 62))
            elif kind == 1: lock(c, "head", q, (0, -1, 0), .12, .036, (5, 1, 12), back=True); lock(c, "head", q + A(.01, .004, 0), (0, -1, 0), .09, .03, (1, 4, 26), back=True)
            else: c.hull([q + A(x, y, z) for x, y, z in ((-.028, 0, -.03), (.028, 0, -.03), (0, .006, 0), (0, -.006, -.065), (0, .006, -.06))], (7, 4, 34), bone="head", flat=False)
    black = (4, 1, 15); brown = (5, 2, 22)
    drape(c, "head", [(1.525, .050, .050, 0, .010), (1.490, .108, .120, 0, .000), (1.420, .124, .142, 0, -.012), (1.340, .120, .134, 0, -.020), (1.250, .112, .120, 0, -.03), (1.165, .150, .135, 0, -.03)], worn(black, 3), arc=(52, 308), n=13, folds=5, deep=.03, hem=.01, seed=3, lining=(4, 1, 7))
    for k, x in enumerate((-.055, -.02, .018, .052)): lock(c, "head", H(x * 1.2, -.085, .075), (x * 3, -1, 0), .27 - .08 * (k % 2), .052, tone((8, 1, 44), -6 * (k % 2)), back=True, lift=.10)
    drape(c, "root", [(.905, .150, .118, 0, 0), (.74, .190, .165, 0, .005), (.50, .225, .205, 0, .012), (.26, .265, .245, 0, .02), (.035, .305, .285, 0, .025)], worn(black, 3, (.45, .0)), n=24, folds=9, deep=.075, hem=.03, seed=4)
    for i, (a0, a1, z, col) in enumerate(((20, 78, .30, brown), (84, 140, .42, (5, 2, 18)), (146, 214, .24, brown), (222, 280, .36, (5, 2, 18)), (284, 340, .28, brown))):
        f = lambda z, o: (z, .150 + .165 * (.905 - z) / .87 + o, .118 + .17 * (.905 - z) / .87 + o, 0, .025 * (.905 - z) / .87); drape(c, "root", [f(.90, .012), f(.72, .022), f(.52, .028), f(z, .034)], worn(col, 4, (.5, .15)), arc=(a0, a1), n=6, folds=11, deep=.05, hem=.07, seed=20 + i, lining=(4, 1, 8), tear=.35)
    f = lambda z, o: (z, .150 + .165 * (.905 - z) / .87 + o, .118 + .17 * (.905 - z) / .87 + o, 0, .025 * (.905 - z) / .87); ink = lambda n, p: (2, 4, 24) if int((p.z + abs(p.x) * .8) / .055) % 2 else (7, 2, 46)
    drape(c, "root", [f(.90, .030), f(.78, .036), f(.66, .040), f(.54, .044), f(.42, .046), f(.30, .048), f(.17, .050)], ink, arc=(-15, 15), n=4, folds=3, deep=.01, hem=.05, seed=9, lining=(4, 1, 8))
    ribbon(c, "root", [((S_(a) * .166, -C_(a) * .134, .895 + .012 * S_(a)), (S_(a), -C_(a), 0)) for a in range(0, 361, 24)], .034, .012, lambda n, p: (7, 2, 48) if int(math.atan2(p.x, -p.y) * 11) % 2 else (7, 2, 34)); skull(c, "root", (.075, -.150, .835), .042, (8, 1, 66)); skull(c, "root", (-.105, -.135, .800), .034, (8, 1, 58))
    for x, l in ((-.02, .16), (.02, .11)): lock(c, "root", (x - .02, -.162, .88), (0, -1, 0), l, .022, (7, 2, 42), back=True, lift=.06)
    c.hull([(-.196 + x, -.01 + y, .79 + z) for x in (-.03, .022) for y in (-.055, .055) for z in (-.070, .070)], worn((2, 3, 20), 3), bone="root", flat=False); c.hull([(-.200 + x, -.012 + y, .79 + z) for x in (-.018, .012) for y in (-.052, .050) for z in (-.075, .075)], (8, 1, 58), bone="root", flat=False)
    for row, (z, rx, ry, l, col) in enumerate(((1.085, .262, .172, .17, (5, 1, 13)), (1.135, .232, .150, .15, (5, 1, 19)), (1.180, .176, .126, .13, (6, 1, 26)))):       # a mantle of crow feathers
        for k in range(16 - 2 * row):
            a = 360 * (k + .5 * (row % 2)) / (16 - 2 * row); o = (S_(a), -C_(a), .15); lock(c, "torso", (S_(a) * rx, -.035 - C_(a) * ry, z), o, l * (.85 + .3 * ((k * 5) % 3) / 2), .082, worn(col if k % 5 else (8, 1, 50), 4), lift=.30, bow=.8, back=row == 0, fall=(S_(a) * .25, -C_(a) * .25, -1))
    for k in range(9): a = -72 + 18 * k; p = (S_(a) * .150, -.055 - C_(a) * .160, 1.185 - .062 * C_(a)); c.hull([(p[0] + x, p[1] + y, p[2] + z) for x, y, z in ((-.010, 0, 0), (.010, 0, 0), (0, -.012, 0), (0, 0, -.052), (0, .006, 0))], (8, 1, 80), bone="torso", flat=False)
    for s, n in ((1, "L"), (-1, "R")):
        drape(c, "armL" + n, [(.925, .062, .066, s * .292, -.02), (.84, .078, .084, s * .312, -.03), (.75, .098, .112, s * .330, -.03), (.66, .116, .138, s * .345, -.02)], worn(brown, 4, (.8, .6)), n=11, folds=5, deep=.06, hem=.06, seed=30 + s, lining=(4, 1, 7), tear=.3); fingers(c, GAUNT, n, (8, 1, 38), (6, 1, 14), 1.25, n == "R")
    g = held(c, GAUNT); st = [(-.62, .010, .016), (-.30, -.006, .018), (0, 0, .017), (.35, .012, .018), (.62, -.004, .020), (.80, .010, .024)]
    c.tube([(g + A(x, 0, z), q) for z, x, q in st], 5, worn((5, 2, 20), 5), flat=False); t = g + A(.01, 0, .80)
    for s in (1, -1): c.tube([(t + A(0, 0, -.03), .020), (t + A(s * .070, 0, .035), .016), (t + A(s * .085, 0, .125), .012), (t + A(s * .045, 0, .200), 0)], 4, worn((5, 2, 20), 5), flat=False); candle(c, None, t + A(s * .074, -.012, .045), .050, .014)
    skull(c, None, t + A(0, -.015, .075), .052, (8, 1, 72)); [ribbon(c, None, [(g + A(S_(a) * .024, -C_(a) * .024, z), (S_(a), -C_(a), 0)) for a in range(0, 361, 72)], .030, .005, (2, 3, 22)) for z in (.52, .565)]; lock(c, None, g + A(.024, -.01, .54), (1, -.3, 0), .20, .034, (2, 3, 22), back=True, lift=.1); lock(c, None, g + A(-.022, -.012, .56), (-1, -.4, 0), .15, .040, (5, 1, 12), back=True, lift=.2)
    c.bone = "handL"; q = A(*GAUNT.at("handL")) + A(-.012, -.045, -.10); chain(c, "handL", q, q + A(0, 0, -.20), (7, 2, 26), .009); m = q + A(0, 0, -.265)
    c.tube([(m + A(0, 0, .070), .008), (m + A(0, 0, .045), .042), (m + A(0, 0, .018), .056)], 6, worn((7, 3, 26), 6), flat=False); c.tube([(m + A(0, 0, .016), .044), (m + A(0, 0, -.010), .046)], 6, (4, 7, 52)); c.tube([(m + A(0, 0, -.012), .058), (m + A(0, 0, -.045), .044), (m + A(0, 0, -.068), .014)], 6, worn((7, 3, 22), 6), flat=False)
    return c.finish(look, 620, .026)

@creature("barrow_ox", "Barrow ox", "Farm", "Four legs", 62, OX, "It pulled the dead king to his grave. Nobody told it to stop.", size=2, attack="ram", style="crush", light=(8, 26))
def barrow_ox():
    look = dict(coat=(5, 2, 19), muzzle=(4, 1, 30), hoof=(5, 1, 11), brush=(4, 1, 9), legs=(5, 2, 13))
    c = beast(OX, look, chest=(.29, .36, .38), belly=(.26, .46, .30), rump=(.23, .28, .29), neck=(.22, .17), skull=(.125, .165, .135), snout=(.088, .066, .25), snout_drop=.07, leg=(.135, .080, .062), hoof=.085, ears=(.040, .026, .12), ear_turn=(0, 104, 0), tail=(.028, .018), brush=.055, step=.04, melt=.04)
    h, t = c.h, c.tip; c.vol("chest", "coat", ell((0, -.36, 1.30), (.17, .32, .19))); c.vol("head", "coat", cone(h + A(-.075, -.11, .075), h + A(.075, -.11, .075), .040, .040)); c.vol("chest", "coat", ell((0, -.60, .74), (.13, .16, .22)))
    c.paint(patches(.30, .3, 4), -4, "coat"); c.paint(patches(.18, .22, 8), 5, "coat"); c.paint(both(ell(t + A(.02, .02, .02), (.10, .10, .06))), 6, "muzzle"); c.paint(patches(.10, .3, 5), -5, ("legs", "hoof")); c.paint(below(.40, .03, 9), (5, 1, 20), "legs")
    ey = (h[1] - .085, h[2] + .030); c.mark(ey, (.046, .034), (4, 1, 6), "coat", 14, True, .08); c.mark(ey, (.023, .017), (18, 4, 74), "coat", 14, True, .08); w = c.snout[0]; c.mark((w * .50, t[2] + .020), (.026, .020), (4, 1, 6), "muzzle", 30); c.paint(within(box(t + A(0, 0, -.045), (.5, .46, .018), soft=.002), before(t[1] + .15)), (4, 1, 8), ("muzzle", "coat"))
    hair = [(5, 2, 18), (5, 2, 25), (4, 2, 13), (6, 2, 32)]; bone = lambda y: "chest" if y < -.12 else "root" if y < .26 else "rump"; rng = random.Random(3); torso = ("chest", "root", "rump", "neck")
    def coat(y, z, l, wd, col, lift=.12):
        q = A(1.2, y, z) + np.linspace(0, 1, 400)[:, None] * A(-1.2, 0, 0); hit = np.flatnonzero(np.min([f(q) for b, _, f in c.prims if b in torso], axis=0) < .012)
        if len(hit) and q[hit[0]][0] > .05:
            for s in (1, -1): x = q[hit[0]][0]; lock(c, bone(y), (s * x, y + .01 * s, z), (s, 0, .2), l, wd, worn(col, 3), fall=(s * .10, .22, -1), lift=lift, bow=.9, back=z < .86)
    for i, (z, l) in enumerate(((1.30, .24), (1.17, .26), (1.03, .28), (.89, .32), (.78, .34))):
        for k in range(10):
            y = -.66 + .145 * k + .07 * (i % 2)
            if z > 1.2 and not -.62 < y < -.02: continue
            if y > .74: continue
            coat(y, z + rng.uniform(-.02, .02), l * rng.uniform(.8, 1.2), .165, hair[(k * 3 + i) % 4])
    for x in (-.10, -.05, 0, .05, .10): p = c.front(h[0] + x, h[2] + .125); lock(c, "head", p + A(0, -.004, .02), (x * 2, -1, .3), .20 + .05 * (abs(x) < .06), .075, worn(hair[int(abs(x) * 40) % 4], 3), lift=.10, bow=1.2, fall=(x * .8, -.55, -1))
    for k in range(7): a = -60 + 20 * k; lock(c, "neck", (S_(a) * .17, -.80 + .03 * abs(k - 3), .86), (S_(a), -1, 0), .30, .10, worn(hair[k % 4], 3), lift=.05, back=True)
    for k in range(4): lock(c, "head", c.j + A(-.045 + .03 * k, -.08, -.085), (0, -1, 0), .15 - .02 * (k % 2), .040, hair[k], back=True, lift=.05)
    for up, y, zs, x, w in (("foreL", -.48, (.47, .36, .27), .22, .085), ("hindL", .59, (.47, .36, .27), .19, .085)):          # shaggy shins
        for s, n in ((1, "L"), (-1, "R")):
            for i, z in enumerate(zs):
                for k in range(5): a = 72 * k + 36 * (i % 2); lock(c, up + n, (s * x + S_(a) * w * (1 - .12 * i), y - .01 - C_(a) * w * (1.05 - .1 * i), z), (S_(a), -C_(a), .1), .19, .095, worn(hair[(k + i) % 4], 3), lift=.16, bow=.9)
    tl = A(*OX.at("tail2"))
    for k in range(6): a = 60 * k; lock(c, "tail2", tl + A(S_(a) * .022, -C_(a) * .022, -.10 - .03 * (k % 2)), (S_(a), -C_(a), 0), .34, .06, worn(hair[k % 4], 3), lift=.12, bow=1.2)
    horn = lambda n, p: (7, 1, 60) if abs(p.x) < .26 else (6, 1, 42) if abs(p.x) < .40 else (5, 1, 18)
    c.tube([(h + A(.09, .03, .10), .056), (h + A(.24, .01, .11), .050), (h + A(.38, -.05, .17), .038), (h + A(.45, -.14, .30), .024), (h + A(.43, -.20, .43), 0)], 6, horn, bone="head", flat=False); c.tube([(h + A(-.09, .03, .10), .056), (h + A(-.22, .01, .11), .050), (h + A(-.30, -.02, .13), .043)], 6, horn, bone="head", flat=False); c.hull([h + A(-.30 + x, -.02 + y, .13 + z) for x, y, z in ((0, .035, .02), (0, -.035, .02), (0, 0, -.035), (0, 0, .04), (-.055, .015, .035), (-.030, -.02, -.01))], (8, 1, 78), bone="head", flat=False)
    for x in (.16, .20): ribbon(c, "head", [(h + A(x, .01 + S_(a) * .056, .108 + C_(a) * .056), (0, S_(a), C_(a))) for a in range(0, 361, 60)], .022, .006, (4, 3, 28))
    c.tube([(t + A(-.03, -.085, .000), .008), (t + A(-.045, -.115, -.035), .008), (t + A(0, -.125, -.070), .008), (t + A(.045, -.115, -.035), .008), (t + A(.03, -.085, .000), .008)], 4, (4, 2, 32), bone="head", flat=False)
    wood = (5, 2, 24); y0 = -.56                              # the yoke, and the runes that keep it walking
    c.tube([((x, y0, 1.445 - .10 * (abs(x) / .5) ** 2 + (.05 if abs(x) > .45 else 0)), q) for x, q in ((-.56, .040), (-.46, .060), (-.24, .066), (0, .072), (.24, .066), (.46, .060), (.56, .040))], 6, worn(wood, 6), bone="chest", flat=False)
    for x in (-.38, -.29, -.12, .0, .12, .29, .38): z = 1.445 - .10 * (abs(x) / .5) ** 2; [c.hull([(x + a * u + e, y0 - .068, z + b * u + d) for u in (0, 1) for e, d in ((-.007, -.007), (.007, .007))] + [(x + a * .5, y0 - .072, z + b * .5)], (18, 5, 72), bone="chest", flat=False) for a, b in (((0, .042), (.026, .018)) if int(x * 100) % 2 else ((0, -.040), (.024, .030), (-.022, .026)))]
    for s in (1, -1): c.tube([((s * .30, y0, 1.42), .018), ((s * .345, y0 - .02, 1.12), .018), ((s * .28, y0 - .05, .80), .018), ((0, y0 - .24, .66), .018)], 5, worn((4, 2, 24), 5), bone="chest", flat=False); chain(c, "chest", (s * .50, y0, 1.38), (s * .50, y0 + .02, 1.05), (4, 1, 30), .018, links=6); skull(c, "chest", (s * .50, y0 - .005, 1.00), .055, (8, 1, 62), (s * .3, -1, 0))
    for z in (0, .03): ribbon(c, "chest", [((-.18 + z, y0 + S_(a) * .074, 1.432 + C_(a) * .074), (0, S_(a), C_(a))) for a in range(0, 361, 60)], .026, .006, (7, 2, 40))
    def pall(y, u):                                           # the king's burial cloth, over the back and down the sides (u -1..1)
        a = abs(u); q = A(0, y, 2) + np.linspace(0, 1, 500)[:, None] * A(0, 0, -2); top = q[np.flatnonzero(np.min([f(q) for b, _, f in c.prims if b in torso], axis=0) < 0)[0]][2] + .035; ang = a * 1.72; rx = .345 if y < .3 else .31
        return (math.copysign(rx * math.sin(min(ang, 1.571)), u) * (1 + .12 * max(0, a - .85)), y, top - .30 * (1 - math.cos(min(ang, 1.571))) - max(0, a - .60) * .72)
    rows = [[pall(y + .012 * math.sin(u * 14), u) for u in np.linspace(-1, 1, 13)] for y in np.linspace(-.02, .56, 8)]
    for r_ in rows:
        for e in (0, -1): r_[e] = (r_[e][0], r_[e][1], r_[e][2] - rng.uniform(-.05, .09))
    edge = lambda n, p: tone((7, 3, 38), round(grain(p) * 6)) if p.y > .485 or p.y < .055 else (7, 3, 34) if abs(math.hypot((p.y - .27) * 1.0, (p.z - 1.00) * 1.0) - .10) < .034 and abs(p.x) > .25 else tone((1, 3, 21), round(grain(p) * 5) - (9 if p.z < .86 else 0))
    lofted(c, rows, edge, "root", lambda p: (p.x * 1.5, 0, .4)); lofted(c, [[(x * .965, y, z - .012) for x, y, z in r_] for r_ in rows], (1, 2, 11), "root", lambda p: (-p.x * 1.5, 0, -.4))
    for k, (y, u) in enumerate(((-.03, .5), (-.03, -.5), (.57, .55), (.57, -.55))): p = pall(y, u); chain(c, "root", p, (p[0] * 1.02, p[1] + (.02 if y > 0 else -.02), p[2] - .16), (4, 1, 28), .012, links=4)
    for x, y, q in ((-.06, .10, .022), (.03, .16, .026), (.09, .08, .018), (-.02, .24, .02)): p = pall(y, x * 2); candle(c, "root", (p[0], p[1], p[2] - .005), .05 + q * 1.6, q, q > .019)
    return c.finish(look, 1000, .042)
