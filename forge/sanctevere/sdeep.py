"""What lies under the cathedral: the crypts, the house of bones, the cells, the works, the laboratory, and the First's hall (runs inside Blender).

The further down, the less gold there is, until the last room, where it is all of it again.
"""
from sbase import *
from scity import ashlar
wall_ = dict(shape=0, clip=2, low=False); H2 = 2.7
GREY, GREY2, BLACKS, BRASSD, COPPER = (42, 0, 40), (41, 1, 32), (45, 1, 12), (7, 4, 34), (5, 4, 40); PALEL, PALEL2 = (10, 2, 116), (12, 3, 92); WAXF = (8, 2, 88); LEATHER = (5, 3, 26); BONE2 = (8, 2, 66)
both = lambda c, off=.30: [(lambda u, o, z, s=s: (-.5 + s * (off + o), u, z)) for s in (-1, 1)]
def course(seed, col, h=H2, t=.30, rows=.6): c = new(seed); ashlar(c, -.5, .5, -.2, h, -.5, t, col, rows); box(c, (-.5 - t - .06, -.503, h - .14), (-.5 + t + .06, .503, h + .08), W(col)); return c
# ---- the crypts: white and gold and kept beautifully
def crypt(kind):
    c = course(300 + len(kind), WHITE2); box(c, (-.88, -.503, -.1), (-.12, .503, .24), W(WHITE)); box(c, (-.84, -.503, H2 - .26), (-.16, .503, H2 - .18), W(GILT))
    for q in both(c):
        if kind == "niche": plate(c, q, ogee(.30, 1.5, .55), 0, .03, W(GILT)); plate(c, q, ogee(.25, 1.38, .60), .02, .05, SHADE_); p = q(0, .12, .62); c.tube([(p, .05), (q(0, .12, .95), .045)], 6, WAX); flame(c, *q(0, .12, .95), 1.2)
        if kind == "pier": c.tube([(q(0, .02, .2), .17), (q(0, .02, 2.2), .14)], 8, W(WHITE), flat=False); c.tube([(q(0, .02, 2.2), .14), (q(0, .02, 2.5), .26)], 8, W(GILT), flat=False)
        if kind == "sign": ringmark(c, q, 0, 1.45, .30, W(GILT), 0, .05)
    return c
for k_ in ("plain", "niche", "pier", "sign"): piece("crypt_" + k_, **wall_, **(dict(light=(44, 12)) if k_ == "niche" else {}))(lambda k=k_: crypt(k))
def tomb(lit):
    c = new(310); box(c, (-.95, -1.45, 0), (.95, 1.45, .14), W(WHITE)); box(c, (-.78, -1.25, .14), (.78, 1.25, .78), W(WHITE2)); box(c, (-.88, -1.36, .78), (.88, 1.36, .94), W(WHITE)); [plate(c, side(f, a), [(u + o, z) for o in (-.3, .3) for z in (.24, .68)], 0, .03, W(GILT)) for f, a, us in ((0, 1.25, (0,)), (1, .78, (-.75, 0, .75)), (3, .78, (-.75, 0, .75))) for u in us]
    f = lambda n, p: tone(WHITE, round(grain(p, .5) * 4)); c.hull([(x * w, y, z) for x in (-1, 1) for y, w, z in ((-1.15, .34, .95), (-1.15, .26, 1.14), (.55, .36, .95), (.55, .28, 1.22))], f); c.rock((0, .80, 1.14), (.26, .32, .26), f, n=24, square=.9); c.tube([((S_(a) * .30, .98, 1.12 + C_(a) * .30), .028) for a in range(0, 361, 30)], 5, W(GILT)); c.rock((0, .1, 1.24), (.30, .30, .10), f, n=12)
    for s in (-1, 1): c.tube([((s * .56, -1.0, .94), .10), ((s * .56, -1.0, 1.05), .05), ((s * .56, -1.0, 1.35), .05), ((s * .56, -1.0, 1.45), .13)], 7, W(GILT), flat=False); lit and flame(c, s * .56, -1.0, 1.42, 2.0)
    return c
piece("tomb", size=(2, 3), clip=1, label="Hierarch's tomb", examine="Asleep in white stone, hands folded, a gold ring behind the head. You have seen that face today.", actions=["Read", "Light", "Search"])(lambda: tomb(False)); piece("tomb_lit", size=(2, 3), clip=1, label="Hierarch's tomb", examine="Its two lamps are burning.", actions=["Read", None, "Search"], light=(52, 8))(lambda: tomb(True))
@piece("upstairs", size=(3, 2), clip=2, low=False, label="Way up", examine="White steps, swept this morning. Somebody comes down here with a broom and never asks why.", actions=["Climb-up"])
def upstairs(): c = new(312); [box(c, (-1.35, -.95 + .24 * k, 0), (1.35, 1.0, .26 * (k + 1)), W(tone(WHITE, 4 * (k % 2) - 4))) for k in range(8)]; [box(c, (s * 1.48 - .14, -.9, 0), (s * 1.48 + .14, 1.0, 2.6), W(WHITE2)) for s in (-1, 1)]; [c.ball((s * 1.48, -.9, 2.7), .16, GILT, 1) for s in (-1, 1)]; return c
# ---- the house of bones
def oss(kind):
    c = course(320 + len(kind), BONE2, H2, .28)
    for q in both(c, .26):
        rows = (.35, .75, 1.15, 1.55, 1.95) if kind == "skulls" else (.55, 1.75)
        for j, z in enumerate(rows):
            for k in range(3): u = -.33 + .33 * k + (.08 if j % 2 else -.02); c.rock(q(u, .06, z), (.22, .24, .26), W(tone(BONE, (k * 5 + j * 3) % 7 - 3)), n=12); [c.ball(q(u + e * .045, .17, z + .0), .032, SOOT, 0) for e in (-1, 1)]
        if kind == "plain": [c.tube([(q(-.45, .05, z), .04), (q(.45, .05, z), .04)], 5, W(tone(BONE, 3 * (k % 2)))) for k, z in enumerate((.80, .90, 1.0, 1.1, 1.2, 1.3, 1.4))]
    return c
for k_ in ("plain", "skulls"): piece("oss_" + k_, **wall_)(lambda k=k_: oss(k))
@piece("bonepillar", clip=2, low=False)
def bonepillar(): c = new(325); c.tube([((0, 0, 0), .34), ((0, 0, 2.7), .30)], 8, W(BONE2)); [c.rock((S_(a) * .33, C_(a) * .33, z), (.22, .22, .26), W(tone(BONE, (a // 45 + k) % 5 - 2)), n=10) for k, z in enumerate((.4, 1.0, 1.6, 2.2)) for a in range(22 * (k % 2), 360, 72)]; return c
@piece("bones", clip=0, label="Bones", examine="They have been laid out very neatly. If you walked on them everybody would know.")
def bones(): c = new(326); g = c.rng; [(lambda x, y, a, l: c.tube([((x - C_(a) * l, y - S_(a) * l, .05), .05), ((x - C_(a) * l * .7, y - S_(a) * l * .7, .05), .03), ((x + C_(a) * l * .7, y + S_(a) * l * .7, .05), .03), ((x + C_(a) * l, y + S_(a) * l, .05), .05)], 5, W(tone(BONE, g.uniform(-6, 4)))))(g.uniform(-.3, .3), g.uniform(-.3, .3), g.uniform(0, 180), g.uniform(.14, .24)) for _ in range(7)]; return c
@piece("singlebowl", clip=1, label="Alms dish", examine="One bone, in a dish, on a stand of its own, tied with a gold ribbon. It is shaped like a key, because it is one.", actions=["Take"], light=(46, 10))
def singlebowl(): c = new(327); lathe(c, None, (0, 0, 0), [(.32, 0), (.28, .1), (.10, .2), (.09, .8), (.34, .95), (.38, 1.05), (.30, 1.05)], 10, W(WHITE)); c.tube([((-.2, 0, 1.12), .03), ((.14, 0, 1.12), .025)], 5, BONE); [box(c, (x, -.02, 1.02), (x + .05, .02, 1.12), BONE) for x in (-.2, -.1)]; c.ball((.18, 0, 1.12), .06, BONE, 1); box(c, (-.02, -.04, 1.09), (.03, .04, 1.16), W(GILT)); return c
# ---- the cells
def cell(kind):
    c = course(330 + len(kind), GREY, H2, .30, .52)
    for q in both(c):
        if kind == "ring": c.ball(q(0, .05, 1.5), .06, IRONB, 1); c.tube([(q(S_(a) * .12, .10, 1.38 + C_(a) * .12), .022) for a in range(0, 361, 45)], 5, W(IRONB)); c.tube([(q(0, .10, 1.26 - .1 * k), .028 if k % 2 else .014) for k in range(6)], 5, W(IRONB))
        if kind == "torch": c.tube([(q(0, .05, 1.35), .03), (q(0, .26, 1.6), .06)], 6, W(IRONB)); flame(c, *q(0, .26, 1.6), 2.2)
    return c
for k_ in ("plain", "ring", "torch"): piece("cell_" + k_, **wall_, **(dict(light=(40, 14)) if k_ == "torch" else {}))(lambda k=k_: cell(k))
piece("cell_stub", clip=2, low=False)(lambda: cell("plain"))
def bars(door):
    c = new(335); x = -.5; [c.tube([((x, y, 0), .035), ((x, y, 2.4), .035)], 5, W(IRONB)) for y in (-.42, -.21, 0, .21, .42)]; [box(c, (x - .05, -.503, z), (x + .05, .503, z + .08), W(IRONB)) for z in (.12, 1.2, 2.32)]
    if door: box(c, (x - .08, .1, 1.0), (x + .08, .42, 1.34), W(BRASSD)); [box(c, (x - .06, y - .03, 0), (x + .06, y + .03, 2.4), W(STEEL)) for y in (-.47, .47)]
    return c
piece("bars", shape=0, clip=1, low=False)(lambda: bars(False)); piece("barsdoor", shape=0, clip=1, low=False, label="Cell door", examine="The lock has been oiled. All the locks down here have been oiled.", actions=["Open", "Look-through"])(lambda: bars(True))
@piece("loosewall", clip=1, low=False, label="Loose stones", examine="Five courses of stone, and one of them isn't as good as the others.", actions=["Push"])
def loosewall(): c = new(336); [box(c, (-.45, .18 - (.10 if k == 2 else 0), .1 + .42 * k), (.45, .5, .48 + .42 * k), W(tone(GREY, 6 * (k % 2) - 3)), rough=.012) for k in range(5)]; return c
@piece("cellmarks", clip=1, low=False, label="Scratched wall", examine="Names, and days, and near the bottom a little advice.", actions=["Read"])
def cellmarks(): c = new(337); box(c, (-.46, .22, 0), (.46, .5, 2.3), W(GREY2), rough=.012); [plate(c, side(0, -.22), [(-.32 + .075 * k, z), (-.30 + .075 * k, z), (-.29 + .075 * k, z + .2), (-.31 + .075 * k, z + .2)], 0, .03, WHITE3) for z in (.6, .9, 1.2, 1.5) for k in range(8 if z != 1.5 else 4)]; return c
@piece("keyhook", clip=1, low=False, label="Key hook", examine="A ring of keys, on a hook, over the turnkey's supper.", actions=["Take-key"], light=(44, 12))
def keyhook(): c = new(338); box(c, (-.4, .3, .9), (.4, .5, 2.0), W(OAKH)); c.tube([((0, .28, 1.75), .03), ((0, .12, 1.75), .03)], 5, W(IRONB)); c.tube([((S_(a) * .13, .14, 1.60 + C_(a) * .13), .018) for a in range(0, 361, 40)], 5, W(GILT)); [(c.tube([((x, .13, 1.48), .02), ((x * 1.6, .13, 1.16), .018)], 5, W(GILT)), box(c, (x * 1.6 - .01, .11, 1.16), (x * 1.6 + .09, .15, 1.24), W(GILT))) for x in (-.09, 0, .09)]; return c
@piece("strawbed", size=(1, 2), clip=1, label="Straw bed", examine="It has been slept in by a great many people, one at a time.", actions=["Search"])
def strawbed(): c = new(339); box(c, (-.42, -.9, 0), (.42, .9, .22), W((8, 4, 44)), rough=.05); c.hull([(x, y, z) for x in (-.40, .40) for y in (-.85, .2) for z in (.22, .30)], W(GREY2)); return c
@piece("lanternpost", clip=1, low=False, light=(46, 10))
def lanternpost(): c = new(340); c.tube([((0, 0, 0), .16), ((0, 0, .1), .05), ((0, 0, 1.9), .04)], 6, W(IRONB)); c.tube([((0, 0, 1.9), .13), ((0, 0, 2.25), .16)], 6, FLAMEC); c.tube([((0, 0, 2.25), .20), ((0, 0, 2.45), .02)], 6, W(IRONB)); return c
# ---- the works
def works(kind):
    c = course(350 + len(kind), GREY2, H2, .30, .8)
    for q in both(c):
        if kind == "pipe": [(c.tube([(q(-.5, .14, z), r), (q(.5, .14, z), r)], 7, W(col), flat=False), c.tube([(q(-.05, .14, z), r + .03), (q(.05, .14, z), r + .03)], 7, W(BRASSD), flat=False)) for z, r, col in ((.7, .12, COPPER), (1.15, .07, BRASSD), (1.95, .10, COPPER))]
        if kind == "glass": plate(c, q, [(-.26, .7), (.26, .7), (.26, 2.0), (-.26, 2.0)], 0, .05, W(BRASSD)); plate(c, q, [(-.20, .76), (.20, .76), (.20, 1.94), (-.20, 1.94)], .04, .08, lambda n, p: PALEL if p.z < 1.45 else (12, 2, 40))
    return c
for k_ in ("plain", "pipe", "glass"): piece("works_" + k_, **wall_, **(dict(light=(46, 10)) if k_ == "glass" else {}))(lambda k=k_: works(k))
@piece("vat", size=(3, 3), clip=1, low=False, label="Vat", examine="Something pale goes round in it, very slowly. It isn't water. It is brighter when you stand near.", actions=["Look-into"], light=(56, 6))
def vat():
    c = new(355); lathe(c, None, (0, 0, 0), [(1.4, 0), (1.38, .3), (1.18, .4), (1.15, .5)], 14, W(BRASSD)); c.tube([((0, 0, .5), 1.05), ((0, 0, 1.9), 1.05)], 14, lambda n, p: tone(PALEL2, round(12 * math.sin(p.z * 6 + p.x * 4))), flat=False); [c.tube([((S_(a) * 1.10, C_(a) * 1.10, .4), .07), ((S_(a) * 1.10, C_(a) * 1.10, 2.0), .07)], 5, W(BRASSD)) for a in range(0, 360, 60)]
    lathe(c, None, (0, 0, 1.9), [(1.2, 0), (1.2, .14), (.9, .5), (.35, .75), (.3, 1.4)], 14, W(COPPER)); [c.ball((S_(a) * .55, C_(a) * .55 - .55, z), .12, PALEL, 1) for a, z in ((30, 1.0), (170, 1.4), (280, .8))]; return c
@piece("valve", clip=1, label="Valve", examine="A brass wheel. There is a number on it, and no name.", actions=["Turn", "Read"])
def valve(): c = new(356); c.tube([((0, 0, 0), .16), ((0, 0, .9), .12)], 8, W(COPPER)); c.tube([((0, 0, .8), .06), ((0, -.3, 1.0), .05)], 6, W(BRASSD)); c.tube([((S_(a) * .30, -.32, 1.0 + C_(a) * .30), .04) for a in range(0, 361, 30)], 6, W(GILT), flat=False); [c.tube([((0, -.32, 1.0), .03), ((S_(a) * .3, -.32, 1.0 + C_(a) * .3), .025)], 5, W(GILT)) for a in range(0, 360, 72)]; return c
@piece("gauge", size=(2, 1), clip=1, low=False, label="Great gauge", examine="A tall glass, and a red line on it, a good way up.", actions=["Read", "Empty"], light=(50, 8))
def gauge(): c = new(357); box(c, (-.6, .0, 0), (.6, .45, 2.5), W(OAKD)); c.tube([((0, -.12, .3), .15), ((0, -.12, 1.3), .15)], 8, PALEL); c.tube([((0, -.12, 1.3), .15), ((0, -.12, 2.2), .15)], 8, (38, 1, 50)); [c.tube([((0, -.12, z), .19), ((0, -.12, z + .1), .19)], 8, W(GILT)) for z in (.22, 2.2)]; [box(c, (.2, -.04, .4 + .15 * k), (.40, 0, .43 + .15 * k), WHITE) for k in range(12)]; box(c, (-.45, -.06, 1.42), (.45, -.02, 1.48), (0, 6, 40)); return c
@piece("frame", size=(2, 3), clip=1, label="Padded table", examine="It is padded. Somebody took care that it should be comfortable. The straps are padded too.", actions=["Search"])
def frame_(): c = new(358); [box(c, (sx * .7 - .07, sy * 1.2 - .07, 0), (sx * .7 + .07, sy * 1.2 + .07, .7), W(IRONB)) for sx in (-1, 1) for sy in (-1, 1)]; box(c, (-.8, -1.35, .7), (.8, 1.35, .80), W(OAKH)); c.hull([(x, y, z) for x in (-.7, .7) for y in (-1.25, 1.25) for z in (.80, .94)] + [(0, 0, .98)], W((8, 1, 80))); [box(c, (-.82, y - .06, .82), (.82, y + .06, 1.02), W(LEATHER)) for y in (-.7, .1, .7)]; c.hull([(x, y, z) for x in (-.35, .35) for y in (.85, 1.2) for z in (.94, 1.06)], W(WHITE)); return c
@piece("shoes", size=(2, 1), clip=1, label="Shoes", examine="Pairs of shoes, tied together by the laces, sorted by size. There are very small ones.", actions=["Search"])
def shoes():
    c = new(359); g = c.rng; box(c, (-.95, -.05, 0), (.95, .45, .12), W(OAKH)); box(c, (-.95, .15, .5), (.95, .45, .58), W(OAKH)); [box(c, (s * .9 - .05, -.05, 0), (s * .9 + .05, .45, 1.0), W(OAKH)) for s in (-1, 1)]
    for z, y, n in ((.12, .08, 6), (.58, .28, 6)): [c.hull([(x + e * w, y - .16, z), (x + e * w, y + .14, z), (x + e * w, y + .14, z + .15), (x + e * w, y - .1, z + .07)][m] for w in (.05,) for e in (-1, 1) for m in range(4)) if False else c.hull([(x + e * .05, y + a, z + b) for e in (-1, 1) for a, b in ((-.16, 0), (.14, 0), (.14, .17), (.02, .17), (-.14, .06))], W([LEATHER, OAKD, (39, 2, 24), (0, 4, 26), BLACKS][g.randrange(5)])) for x in np.linspace(-.78, .78, n * 2 - 1)]
    return c
@piece("clothes", size=(2, 1), clip=1, label="Folded clothes", examine="Washed, mended and folded. On each pile is a slip of paper with a trade on it. Not a name; a trade.", actions=["Search"])
def clothes(): c = new(361); g = c.rng; box(c, (-.9, -.35, 0), (.9, .35, .4), W(OAKH)); [box(c, (x - .24, -.26 + g.uniform(-.03, .03), .4 + .11 * k), (x + .24, .24, .50 + .11 * k), W([(39, 3, 34), (0, 4, 34), (17, 3, 34), (7, 3, 44), WHITE3, (5, 3, 30)][g.randrange(6)])) for x in (-.6, 0, .6) for k in range(g.randrange(2, 5))]; return c
@piece("bellows", size=(3, 2), clip=1, low=False, label="Bellows", examine="It breathes in when you do.")
def bellows(): c = new(362); [c.tube([((0, .1, .25 + .26 * k), .85 if k % 2 else .62), ((0, .1, .38 + .26 * k), .62 if k % 2 else .85)], 12, W(LEATHER), flat=True) for k in range(6)]; c.tube([((0, .1, 1.8), .8), ((0, .1, 1.95), .8)], 12, W(OAKH)); c.tube([((0, .1, 0), .9), ((0, .1, .25), .9)], 12, W(OAKH)); [box(c, (s * 1.2 - .08, 0, 0), (s * 1.2 + .08, .2, 2.4), W(OAKD)) for s in (-1, 1)]; box(c, (-1.3, 0, 2.3), (1.3, .2, 2.5), W(OAKD)); c.tube([((0, .1, 1.95), .05), ((0, .1, 2.4), .05)], 5, W(IRONB)); return c
# ---- the laboratory
def labw(kind):
    c = course(370 + len(kind), (9, 0, 70), H2, .28, .9); g = c.rng
    for q in both(c, .28):
        if kind == "jars":
            for z in (.7, 1.25, 1.8): plate(c, q, [(-.5, z), (.5, z), (.5, z + .06), (-.5, z + .06)], 0, .24, W(OAKD)); [(c.tube([(q(u, .12, z + .06), .075), (q(u, .12, z + .32), .075)], 7, [PALEL2, (38, 3, 50), (0, 4, 34), (8, 5, 52), (20, 3, 40)][g.randrange(5)]), c.tube([(q(u, .12, z + .32), .05), (q(u, .12, z + .38), .05)], 6, W(OAKH))) for u in (-.36, -.12, .12, .36)]
        if kind == "chart": plate(c, q, [(-.42, .8), (.42, .8), (.42, 2.1), (-.42, 2.1)], 0, .03, W((8, 3, 74))); c.tube([(q(S_(a) * .26, .05, 1.5 + C_(a) * .34), .012) for a in range(0, 361, 30)], 4, (5, 3, 20)); [plate(c, q, [(-.3, z), (.3 - .05 * k, z), (.3 - .05 * k, z + .02), (-.3, z + .02)], .03, .04, (5, 3, 20)) for k, z in enumerate((.88, .95, 1.02))]
    return c
for k_ in ("plain", "jars", "chart"): piece("lab_" + k_, **wall_)(lambda k=k_: labw(k))
@piece("alembic", size=(3, 1), clip=1, low=False, label="Alembic", examine="Glass bulbs, copper necks and a small blue flame. It is waiting for something.", actions=["Use", "Empty"], light=(50, 10))
def alembic():
    c = new(375); box(c, (-1.4, -.4, .75), (1.4, .4, .85), W(OAKH)); [box(c, (sx * 1.25 - .06, sy * .3 - .06, 0), (sx * 1.25 + .06, sy * .3 + .06, .75), W(OAKD)) for sx in (-1, 1) for sy in (-1, 1)]
    for x, r, col, z in ((-.85, .26, PALEL2, 1.25), (0, .32, (38, 4, 60), 1.35), (.9, .22, (8, 6, 60), 1.15)): c.ball((x, 0, z), r, col, 2); c.tube([((x, 0, z + r * .8), .07), ((x, 0, z + r + .3), .05)], 7, W(COPPER)); [c.tube([((x + S_(a) * r * .8, C_(a) * r * .8, .85), .02), ((x + S_(a) * r * .7, C_(a) * r * .7, z - r * .5), .02)], 4, W(IRONB)) for a in (0, 120, 240)]
    c.tube([((-.85, 0, 1.8), .05), ((-.5, 0, 2.0), .05), ((-.1, 0, 1.9), .05)], 6, W(COPPER), flat=False); c.tube([((0, 0, 1.95), .05), ((.5, 0, 2.05), .05), ((.9, 0, 1.6), .05)], 6, W(COPPER), flat=False); flame(c, 0, 0, .87, 1.0); return c
def jar(col, what):
    c = new(376); lathe(c, None, (0, 0, 0), [(.30, 0), (.28, .1), (.12, .18), (.12, .6), (.32, .7), (.32, .78)], 9, W(WHITE3)); c.tube([((0, 0, .78), .18), ((0, 0, 1.18), .20)], 8, col); c.tube([((0, 0, 1.18), .13), ((0, 0, 1.28), .15)], 8, W(OAKH)); plate(c, side(0, .19), [(-.1, .88), (.1, .88), (.1, 1.06), (-.1, 1.06)], 0, .03, WHITE); return c
for n_, l_, col_, e_ in (("jar_salt", "Jar of white salt", (9, 0, 112), "It says 'SALT, WEPT'."), ("jar_silver", "Jar of quicksilver", (42, 1, 84), "It says 'SILVER, LIVE'. It leans towards you."), ("jar_oil", "Jar of gold oil", (8, 6, 62), "It says 'OIL, FROM THE ALTAR'."), ("jar_ash", "Jar of grey ash", (0, 0, 34), "It says 'ASH', and then a date, and then nothing.")): piece(n_, clip=1, label=l_, examine=e_, actions=["Take"])(lambda col=col_, n=n_: jar(col, n))
@piece("maskstand", clip=1, low=False, label="Wax face", examine="A face in wax, on a stand. High brow, long nose, pale eyes. It is a little worn at the edges.", actions=["Study"])
def maskstand(): c = new(380); c.tube([((0, 0, 0), .22), ((0, 0, .08), .06), ((0, 0, 1.25), .05)], 7, W(OAKD)); f = lambda n, p: tone(WAXF, round(grain(p, .6) * 4)); c.rock((0, 0, 1.55), (.30, .26, .42), f, n=40, square=.9); c.hull([(-.03, -.12, 1.62), (.03, -.12, 1.62), (-.04, -.18, 1.48), (.04, -.18, 1.48), (0, -.10, 1.44)], WAXF); [c.ball((s * .065, -.125, 1.60), .026, (39, 2, 92), 1) for s in (-1, 1)]; [box(c, (s * .065 - .04, -.15, 1.65), (s * .065 + .04, -.12, 1.67), (8, 1, 60)) for s in (-1, 1)]; box(c, (-.05, -.14, 1.40), (.05, -.12, 1.415), (2, 3, 44)); return c
@piece("column", size=(2, 2), clip=1, low=False, label="Glass column", examine="Light, standing in a glass, about the size of a person. When you move, it turns.", actions=["Look-into"], light=(60, 6))
def column_(): c = new(381); lathe(c, None, (0, 0, 0), [(.85, 0), (.82, .25), (.62, .35)], 12, W(BRASSD)); c.tube([((0, 0, .35), .55), ((0, 0, 2.3), .55)], 12, lambda n, p: tone((38, 3, 70), round(8 * math.sin(p.z * 5)))); c.tube([((0, -.42, .6), .16), ((0, -.42, 1.3), .22), ((0, -.42, 1.7), .10), ((0, -.42, 1.95), .14)], 8, PALEL); lathe(c, None, (0, 0, 2.3), [(.66, 0), (.66, .15), (.2, .4), (.1, .7)], 12, W(BRASSD)); return c
@piece("ledger", size=(2, 1), clip=1, label="Great ledger", examine="It is as thick as a loaf. The first pages are parchment, and the last is still wet.", actions=["Read"], light=(44, 14))
def ledger(): c = new(382); box(c, (-.9, -.3, .7), (.9, .35, .82), W(OAKH)); [box(c, (s * .75 - .1, -.25, 0), (s * .75 + .1, .3, .7), W(OAKD)) for s in (-1, 1)]; [c.hull([(s * .03, y, .82) for y in (-.26, .3)] + [(s * .62, y, .82) for y in (-.26, .3)] + [(s * .06, y, 1.02) for y in (-.24, .28)] + [(s * .60, y, .93) for y in (-.24, .28)], W((8, 2, 84))) for s in (-1, 1)]; [box(c, (s * .32 - .2, -.18 + .1 * k, .99 - .0), (s * .32 + .2, -.16 + .1 * k, 1.0), (5, 3, 18)) for s in (-1, 1) for k in range(4)]; c.tube([((.75, .1, .82), .05), ((.75, .1, .95), .05)], 6, WAX); flame(c, .75, .1, .95, 1.3); return c
# ---- doors: one frame, five signs
def gatef(c, stone, leaf, w=1.45, h=2.3): [box(c, (s * w - .28, -.42, 0), (s * w + .28, .42, h + .1), W(stone)) for s in (-1, 1)]; box(c, (-1.75, -.45, h), (1.75, .45, h + .45), W(stone)); box(c, (-1.22, -.10, 0), (1.22, .10, h), W(leaf)); [box(c, (-1.2, -.13, z), (1.2, .13, z + .08), W(GILT)) for z in (.2, h - .3)]; return c
def gsign(c, kind, z=1.25, r=.42):
    for f in (0, 2):
        q = side(f, .11)
        if kind == "tombs": [flame_plate(c, q, -.9 + .3 * k, .95 + .28 * math.sin(math.pi * k / 6), .8) for k in range(7)]
        if kind == "bone": plate(c, q, [(-.55, 1.2), (.55, 1.2), (.55, 1.3), (-.55, 1.3)], 0, .06, W(BONE)); [plate(c, q, [(s * .58 + S_(a) * .11, 1.25 + e * .09 + C_(a) * .11) for a in range(0, 360, 45)], 0, .06, W(BONE)) for s in (-1, 1) for e in (-1, 1)]
        if kind == "iron": [plate(c, q, [(x - .04, .3), (x + .04, .3), (x + .04, 2.0), (x - .04, 2.0)], 0, .06, W(IRONB)) for x in (-.8, -.4, 0, .4, .8)]; plate(c, q, [(-.2, 1.0), (.2, 1.0), (.2, 1.4), (-.2, 1.4)], .05, .10, W(GILT))
        if kind == "brass": [plate(c, q, [(x + S_(a) * .30, z + C_(a) * .30) for a in range(0, 360, 30)], 0, .05, W(BRASSD)) or [plate(c, q, [(x + S_(a - 14) * .40, z + C_(a - 14) * .40), (x + S_(a + 14) * .40, z + C_(a + 14) * .40), (x + S_(a + 12) * .26, z + C_(a + 12) * .26), (x + S_(a - 12) * .26, z + C_(a - 12) * .26)], 0, .05, W(BRASSD)) for a in range(0, 360, 45)] for x in (-.5, .5)]
        if kind == "ring": ringmark(c, q, 0, z, .75, W(GILT), 0, .06)
def flame_plate(c, q, u, z, s): plate(c, q, [(u - .07 * s, z), (u + .07 * s, z), (u + .11 * s, z + .12 * s), (u, z + .42 * s), (u - .11 * s, z + .12 * s)], 0, .05, W(GILT))
for n_, l_, k_, st_, lf_, e_ in (("gate_tombs", "Door of seven flames", "tombs", WHITE2, BLUE, "Seven flames, one after another. The order seems to matter to somebody."), ("gate_bone", "Bone door", "bone", BONE2, OAKD, "A bone is carved on it, and under the bone there is a keyhole."), ("gate_iron", "Iron door", "iron", GREY, OAKD, "Whoever made this wasn't thinking about how it would look."),
    ("gate_brass", "Brass door", "brass", GREY2, COPPER, "Two wheels, one in another. There is pressure behind it: you can hear it."), ("gate_ring", "The last door", "ring", WHITE, BLUE, "The Unbroken Ring, taller than you are. Beyond it somebody is singing, very quietly.")): piece(n_, size=(3, 1), clip=2, low=False, label=l_, examine=e_, actions=["Open"], light=(24, 20))(lambda k=k_, a=st_, b=lf_: (lambda c: (gsign(c, k), c)[-1])(gatef(new(390), a, b)))
# ---- the First's hall: white, gold and dark
def hall(kind):
    c = course(400 + len(kind), (9, 0, 84), 3.4, .32, .9); box(c, (-.92, -.503, -.1), (-.08, .503, .26), W(BLACKS)); box(c, (-.88, -.503, 3.1), (-.12, .503, 3.2), W(GILT))
    for q in both(c, .32):
        if kind == "pier": c.tube([(q(0, .04, 0), .24), (q(0, .04, 3.4), .18)], 8, W(BLACKS), flat=False); [c.tube([(q(0, .04, z), .27), (q(0, .04, z + .12), .27)], 8, W(GILT), flat=False) for z in (.3, 1.8, 3.2)]
        if kind == "banner": plate(c, q, [(-.34, 3.0), (.34, 3.0), (.34, 1.0), (0, .6), (-.34, 1.0)], 0, .06, W(BLUE)); ringmark(c, q, 0, 2.0, .26, W(GILT), .05, .08)
        if kind == "mask": plate(c, q, ogee(.32, 1.8, .7), 0, .04, BLACKS); c.rock(q(0, .08, 1.55), (.30, .32, .46) if False else (.24, .34, .46), WAXF, n=30, square=.9); [c.ball(q(e * .07, .20, 1.62), .03, (39, 2, 92), 1) for e in (-1, 1)]
    return c
for k_ in ("plain", "pier", "banner", "mask"): piece("hall_" + k_, **wall_)(lambda k=k_: hall(k))
@piece("firstseat", size=(5, 3), clip=1, low=False, label="Empty chair", examine="It is the same chair as the one upstairs, only this one has been sat in.", light=(44, 10))
def firstseat(): c = new(410); steps_(c, 4.8, -1.45, -.3, 0, .45, 3, (9, 0, 84)); box(c, (-2.4, -.3, 0), (2.4, 1.4, .45), W(BLACKS)); box(c, (-.8, -.1, .45), (.8, .9, 1.05), W(BLACKS)); box(c, (-.7, -.14, 1.05), (.7, .7, 1.15), W(BLUE)); [box(c, (s * .9 - .14, -.15, .45), (s * .9 + .14, .9, 1.5), W(BLACKS)) for s in (-1, 1)]; c.hull([(x, y, z) for y in (.75, 1.0) for x, z in ((-.9, .5), (.9, .5), (.9, 2.6), (0, 3.4), (-.9, 2.6))], W(BLACKS)); ringmark(c, side(0, -.70), 0, 2.4, .55, W(GILT), 0, .08); return c
@piece("rubblewhite", clip=0)
def rubblewhite(): c = new(411); g = c.rng; [c.rock((g.uniform(-.35, .35), g.uniform(-.35, .35), .06), (g.uniform(.15, .35),) * 3, W(tone(WHITE2, g.uniform(-8, 4))), n=8) for _ in range(5)]; return c
