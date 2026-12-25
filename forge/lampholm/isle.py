"""The island itself: what it is made of under the grass, the first lamp, and what stands about (runs inside Blender)."""
from lbase import *
R = 14.6
SHIFT = {"isle": (0, -3), "sky": (0, 3)}                       # they are stood on a tile beside the first lamp, and drawn round the middle
def ground(n, p): return tone(ROCK if grain(p, .8) > .35 else ROCK2, round(12 * n.z) + round(grain(p, .45) * 7)) if n.z < .55 or p.z < -.5 else tone((23, 3, 24), round(8 * n.z) + round(grain(p, .5) * 7))
@piece("isle", clip=0, light=(26, 24))
def isle():
    c = new(31); r = c.rng; at = lambda a, d, z: (S_(a) * d, C_(a) * d, z)
    for k in range(66): a = 360 * k / 66 + r.uniform(-1.5, 1.5); d = R + .45 + r.uniform(-.25, .35); s = r.uniform(1.5, 2.3); c.rock(at(a, d, -s * .40 + r.uniform(.0, .22)), (s, s, s * .95), ground, (r.uniform(-14, 14), r.uniform(-14, 14), r.uniform(0, 360)), n=14)
    for z, d, m, big in ((-1.6, 14.2, 44, 3.0), (-3.2, 12.4, 36, 3.5), (-5.0, 9.9, 26, 4.0), (-7.0, 7.0, 17, 4.2), (-9.2, 4.0, 9, 4.2)):
        for k in range(m): a = 360 * k / m + r.uniform(-5, 5); s = big * r.uniform(.75, 1.15); c.rock(at(a, d + r.uniform(-.6, .6), z + r.uniform(-.6, .4)), (s, s, s * r.uniform(.9, 1.5)), ground, (r.uniform(-20, 20), r.uniform(-20, 20), r.uniform(0, 360)), n=12)
    for k in range(7): a = 51 * k; c.tube([(at(a, 1.6, -9), 1.7), (at(a, 1.2, -11.5), .9), (at(a, .7, -13.5 - r.uniform(0, 1.6)), 0)], 6, ground, flat=True)
    for k in range(26):                                        # roots, and light that has soaked through
        a = r.uniform(0, 360); d = r.uniform(11.5, 15.0); z = -1.2 - (15 - d) * .7; c.tube([(at(a, d, z + 1), .10), (at(a + 2, d + .25, z - .6), .07), (at(a - 1, d + .15, z - r.uniform(1.8, 3.4)), 0)], 4, (6, 2, 26))
        if k % 2: q = A(*at(a + 6, d + .5, z - .3)); [c.tube([(tuple(q), .13), (tuple(q + A(S_(a + e) * .8, C_(a + e) * .8, -.2 + .012 * e)), 0)], 5, [(8, 6, 78), (7, 7, 62)][k % 4 // 2]) for e in (-30, 0, 34)]
    return shifted_(c, "isle")
def shifted_(c, name):
    for _, bm, *_r in c.parts:
        for v in bm.verts: v.co -= Vector((*SHIFT[name], 0))
    return c
def make_sky():
    import sky as heavens
    i = 30719 - 30050; heavens.SHIFT["lampholm"] = SHIFT["sky"]; heavens.WALLS["lampholm"] = ()
    heavens.LOOKS["lampholm"] = dict(arms=3, r=34, z=(-17, -40), arm=[(9, 3, 116), (8, 5, 86), (40, 4, 60), (41, 5, 46), (42, 5, 32), (43, 5, 20)], cloud=[(42, 5, 20), (40, 5, 27), (46, 4, 24), (43, 5, 15), (37, 4, 24)], star=[(9, 2, 120), (39, 2, 114), (8, 5, 96)])
    m = heavens.sky("lampholm", i)
    for _, bm, *_r in m.parts:
        for v in bm.verts: v.co -= Vector((*SHIFT["sky"], 0))
    return m
piece("sky", clip=0, light=(64, 0), anim="lampholm_sky")(make_sky)
@piece("firstlamp", size=(3, 3), clip=1, label="The first lamp", examine="It was here before the island was. The island came to see what the light was.", actions=["Look-at"], light=(34, 18), anim="lampholm_gate")
def firstlamp():
    c = rigged(32); r = c.rng; ST, BR, BR2 = (9, 1, 78), (7, 5, 34), (7, 5, 48)
    for R_, z0, z1, col in ((1.62, -.3, .16, ST), (1.28, .1, .34, tone(ST, 8)), (.92, .3, .54, ST)): c.slab([(S_(a) * R_, C_(a) * R_) for a in range(0, 360, 30)][::-1], z0, z1, W(col, 5), bevel=.05)
    for k in range(9): a = 40 * k; c.hull([(S_(a + d) * R_, C_(a + d) * R_, z) for d, R_ in ((-3, 1.34), (3, 1.34), (0, 1.52)) for z in (.15, .185)], BR2 if k else (40, 1, 30))          # nine marks, one for each lamp, and one of them is dull
    lathe(c, None, (0, 0, .5), [(.46, 0), (.40, .16), (.20, .30), (.14, .6), (.12, 1.6), (.16, 1.72), (.11, 1.84), (.10, 2.8), (.22, 2.95), (.42, 3.08), (.44, 3.14), (0, 3.16)], 10, W(BR, 7))
    for k in range(3): a = 120 * k + 60; c.tube([((S_(a) * .10, C_(a) * .10, 2.1), .05), ((S_(a) * .55, C_(a) * .55, 2.5), .045), ((S_(a) * .82, C_(a) * .82, 2.28), .035), ((S_(a) * .74, C_(a) * .74, 2.12), .02)], 5, W(BR2)); lamp(c, S_(a) * .82, C_(a) * .82, 2.10, WARM, .8, .16)
    z = 3.66
    for a in range(0, 360, 60): c.tube([((S_(a) * .40, C_(a) * .40, z), .035), ((S_(a) * .50, C_(a) * .50, z + .5), .03), ((S_(a) * .40, C_(a) * .40, z + 1.0), .035)], 4, W(BR2))
    c.tube([((0, 0, z + .02), .14), ((0, 0, z + .30), .30), ((0, 0, z + .95), 0)], 8, HOT, bone="lamp", face=2, flat=False); c.tube([((0, 0, z), .36), ((0, 0, z + .5), .46), ((0, 0, z + 1.0), .36)], 12, WARM, bone="lamp", face=2, flat=False, alpha=120)
    lathe(c, None, (0, 0, z + 1.0), [(.50, 0), (.54, .05), (.40, .20), (.22, .36), (.08, .46), (.05, .7), (0, .8)], 10, W(BR, 7)); c.ball((0, 0, z + 1.58), .09, BR2, 1); return c
@piece("kitchest", size=(2, 1), clip=1, label="Lost and found", examine="'Left behind by people who went home. Take what you need. - L.'", actions=["Open"], light=(28, 20))
def kitchest():
    c = new(33); r = c.rng; WOOD_, BAND = (5, 3, 32), (7, 4, 36)
    for k in range(5): box(c, (-.78, -.36 + 0 * k, .02 + .1 * k), (.78, .30, .02 + .1 * (k + 1) - .008), tone(WOOD_, r.uniform(-6, 5)))
    box(c, (-.72, -.30, .44), (.72, .24, .53), (0, 0, 8)); [box(c, (x - .06, -.385, .0), (x + .06, .32, .53), W(BAND)) for x in (-.55, 0, .55)]; pts = [(.30, .52), (.42, .74), (.44, .98), (.36, 1.18), (.28, 1.20), (.34, .98), (.32, .76)]
    for (a, b), (d, e) in zip(pts, pts[1:4]): c.hull([(x, y + t, z) for x in (-.78, .78) for y, z in ((a, b), (d, e)) for t in (0, .05)], tone(WOOD_, r.uniform(-4, 6)))
    c.tube([((-.42, -.05, .3), .03), ((-.58, .05, 1.45), .025)], 5, (42, 1, 60)); c.hull([(-.70, .02, 1.05), (-.36, .0, 1.02), (-.70, .06, 1.10), (-.36, .05, 1.08)], (7, 6, 48)); c.ball((-.59, .05, 1.48), .05, (0, 6, 34), 1)          # a sword, upside down
    c.tube([((.10, -.02, .3), .03), ((.02, .08, 1.7), .03)], 5, W((6, 2, 34))); c.ball((.02, .08, 1.80), .10, (38, 5, 62), 1); [c.tube([((.02 + S_(a) * .04, .08 + C_(a) * .04, 1.62), .02), ((.02 + S_(a) * .13, .08 + C_(a) * .13, 1.80), .02), ((.02 + S_(a) * .05, .08 + C_(a) * .05, 1.96), 0)], 4, (7, 5, 44)) for a in (0, 120, 240)]
    bow = [(.62 + .20 * math.cos(math.radians(t)), .05, .92 + .72 * math.sin(math.radians(t))) for t in range(-80, 81, 20)]; c.tube([(p, .028) for p in bow], 5, W((5, 4, 30))); c.tube([(bow[0], .008), (bow[-1], .008)], 3, (9, 0, 100)); c.hull([(.30 + S_(a) * .20, -.42, .34 + C_(a) * .24 - (.08 if a == 180 else 0)) for a in range(0, 360, 45)] + [(.30, -.50, .36)], (39, 4, 38)); [c.ball((x, -.2, .56), .07, col, 1) for x, col in ((-.25, (0, 6, 36)), (-.1, (22, 5, 34)), (.32, (39, 5, 44)))]; return c
@piece("bankchest", clip=1, label="Bank chest", examine="It is the same bank everywhere. Nobody has ever explained this.", actions=["Use"], light=(28, 20))
def bankchest():
    c = new(34); [box(c, (-.42, -.30, .02 + .11 * k), (.42, .30, .02 + .11 * (k + 1) - .008), tone((42, 2, 30), c.rng.uniform(-4, 5))) for k in range(4)]; c.tube([((-.42, 0, .46), .30), ((.42, 0, .46), .30)], 12, W((42, 2, 34)), squash=.9); [c.tube([((x - .05, 0, .46), .325), ((x + .05, 0, .46), .325)], 12, W((7, 6, 46)), squash=.9) for x in (-.32, .32)]; [box(c, (x - .05, -.33, 0), (x + .05, .33, .46), W((7, 6, 46))) for x in (-.32, .32)]; box(c, (-.09, -.37, .34), (.09, -.28, .56), (7, 6, 56)); return c
@piece("lampbook", clip=1, label="Book of lamps", examine="Every page has a picture on it, and the pictures move.", actions=["Watch"], light=(30, 20))
def lampbook():
    c = new(35); W_ = W((6, 3, 28)); c.tube([((0, 0, 0), .26), ((0, 0, .10), .24), ((0, 0, .18), .08), ((0, 0, .85), .06), ((0, 0, .95), .14)], 8, W_); c.hull([(x, y, z) for x in (-.40, .40) for y, z in ((-.28, .92), (.24, 1.20), (-.28, .97), (.24, 1.25))], W_)
    for s in (-1, 1): c.hull([(s * x, y, z + h) for x, y, z in ((.02, -.24, 1.0), (.36, -.24, .99), (.02, .20, 1.24), (.36, .20, 1.23)) for h in (0, .05 if x < .1 else .025)], (9, 1, 104)); [c.hull([(s * x, y, .985 + (y + .24) * .545 + d) for x in (.08, .31) for y in (v, v + .02) for d in (.045, .055)], (6, 2, 40)) for v in (-.18, -.10, -.02)]; c.hull([(s * x, y, .99 + (y + .24) * .545 + d) for x, y in ((.08, .05), (.31, .05), (.31, .16), (.08, .16)) for d in (.045, .06)], [(38, 5, 46), (6, 6, 52)][s > 0])
    return c
@piece("bench", size=(2, 1), clip=1, light=(26, 22))
def bench(): c = new(36); [box(c, (s * .66 - .09, -.20, 0), (s * .66 + .09, .22, .40), W((40, 1, 52)), rough=.012) for s in (-1, 1)]; box(c, (-.92, -.26, .40), (.92, .26, .50), W((40, 1, 62)), rough=.012); return c
@piece("lowlamp", clip=1, light=(34, 18), anim="lampholm_gate")
def lowlamp(): c = rigged(37); c.tube([((0, 0, 0), .16), ((0, 0, .12), .13), ((0, 0, .2), .05), ((0, 0, 1.35), .04)], 7, W(IRONL)); c.tube([((0, 0, 1.30), .035), ((.05, 0, 1.62), .03), ((.24, 0, 1.70), .025)], 5, IRONL); lamp(c, .24, 0, 1.52, s=.85, hang=.18); return c
@piece("boulder", clip=1, light=(26, 24))
def boulder(): c = new(38); [c.rock((x, y, z), (s, s * .9, s * .8), lambda n, p: tone(ROCK3 if n.z > .5 else ROCK, round(8 * n.z)), (0, 0, a), n=14) for x, y, z, s, a in ((-.05, .05, .18, .75, 20), (.28, -.2, .08, .4, 70), (-.32, -.22, .05, .3, 10))]; return c
@piece("tuft", clip=0, light=(30, 22))
def tuft(): c = new(39); [c.hull([(S_(a) * .03 * k ** .5 + S_(a + 90) * .02, C_(a) * .03 * k ** .5 + C_(a + 90) * .02, 0), (S_(a) * .03 - S_(a + 90) * .02, C_(a) * .03 - C_(a + 90) * .02, 0), (S_(a) * (.10 + .018 * k), C_(a) * (.10 + .018 * k), c.rng.uniform(.2, .42)), (S_(a) * .08, C_(a) * .08, .12)], tone((23, 4, 32), c.rng.uniform(-8, 12))) for k, a in enumerate(137.5 * j for j in range(12))]; return c
@piece("starflower", clip=0, light=(40, 16))
def starflower():
    c = new(40); r = c.rng
    for k in range(6):
        a = 137.5 * k; d = .13 * math.sqrt(k); x, y, h = S_(a) * d, C_(a) * d, r.uniform(.22, .40); c.tube([((x, y, 0), .014), ((x + .02, y, h), .010)], 3, (23, 4, 30)); [c.hull([(x + .02, y, h - .01), (x + .02 + S_(t) * .11, y + C_(t) * .11, h + .05), (x + .02 + S_(t + 36) * .045, y + C_(t + 36) * .045, h + .02), (x + .02 + S_(t - 36) * .045, y + C_(t - 36) * .045, h + .02)], [(9, 2, 112), (8, 5, 84), (39, 2, 104)][k % 3]) for t in range(0, 360, 72)]
    return c
def drift(seed, big):
    """A piece that came off, and never got any further. Somebody has put a lamp on it."""
    c = rigged(seed); c.bone = "all"; r = c.rng; c.rock((0, 0, -big * .35), (big, big * .9, big * .7), ground, n=18); [c.rock((r.uniform(-.3, .3) * big, r.uniform(-.3, .3) * big, -big * .75), (big * .5, big * .5, big * .8), ground, n=12) for _ in range(3)]; c.tube([((0, 0, -.1), .05), ((0, 0, 1.0), .04)], 5, IRONL); lamp(c, 0, 0, 1.55, s=1.1, hang=.1); return c
for k_, b_ in ((1, 2.6), (2, 1.8), (3, 3.6)): piece(f"drift{k_}", clip=0, light=(28, 22), anim="lampholm_drift")(lambda k=k_, b=b_: drift(40 + k, b))
