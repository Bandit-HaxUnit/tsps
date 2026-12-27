"""The Strip: wet street, lamps with their light lying under them, fountain, fronts and signs, and the noodle shop."""
from gcasino import *
@F("lamp", light=(50, 8))
def lamp(): c = new(200); lathe(c, None, (0, 0, 0), [(.26, 0), (.20, .18), (.10, .30)], 8, W(COAL)); c.tube([((0, 0, .3), .055), ((0, 0, 2.5), .045)], 7, W(COAL)); [c.tube([((0, 0, 2.35), .035), ((s * .30, 0, 2.55), .03), ((s * .46, 0, 2.42), .03)], 5, W(GOLD)) for s in (-1, 1)]; [(c.ball((s * .46, 0, 2.24), .17, BULB, 2), c.tube([((s * .46, 0, 2.38), .10), ((s * .46, 0, 2.46), .03)], 7, GOLD)) for s in (-1, 1)]; c.ball((0, 0, 2.66), .20, BULB, 2); c.tube([((0, 0, 2.82), .10), ((0, 0, 2.95), 0)], 7, GOLD); return c
def shine(c, x, y, l, w, col, seed, a=120):
    """What a light leaves on wet stone: one long soft streak drawn out towards whoever looks, brightest in the middle, that wavers where the stone does and is gone by the end."""
    g = random.Random(seed); n = 7; way = [g.uniform(-.05, .05) for _ in range(n + 1)]; wide = [max(.12, 1 - .8 * (k / n) ** 1.3) * g.uniform(.85, 1.12) for k in range(n + 1)]
    for j, (f, al, up) in enumerate(((1.0, 214, 0), (.62, 190, 7), (.26, 130, 16))):
        for k in range(n):
            y0, y1 = y + l / 2 - l * k / n, y + l / 2 - l * (k + 1) / n; z = .018 + .013 * j; fade = min(246, int(al + (250 - al) * (k / n) ** 1.6))
            c.hull([(x + way[i] + s * w * f * .6 * wide[i], yy, zz) for i, yy in ((k, y0), (k + 1, y1)) for s in (-1, 1) for zz in (z, z + .017)], tone(col, up), alpha=fade)
F("shine_warm", size=(3, 3), clip=0, light=(70, 0))(lambda: (lambda c: (shine(c, -.46, .1, 2.6, .28, (8, 7, 62), 1), shine(c, .46, .0, 2.7, .28, (8, 7, 62), 2), shine(c, 0, .2, 2.4, .20, (9, 6, 78), 3), c)[-1])(new(201)))
F("shine_red", size=(3, 4), clip=0, light=(70, 0))(lambda: (lambda c: ([shine(c, x, 0, 3.4, .30, col, k) for k, (x, col) in enumerate(((-1.0, (0, 7, 50)), (-.3, (8, 7, 62)), (.4, (0, 7, 50)), (1.0, (8, 7, 62))))], c)[-1])(new(202)))
F("shine_gold", size=(4, 5), clip=0, light=(70, 0))(lambda: (lambda c: ([shine(c, x, 0, 4.6, .34, col, k + 9) for k, (x, col) in enumerate(((-1.6, (8, 7, 62)), (-.8, (9, 6, 78)), (0, (8, 7, 62)), (.8, (9, 6, 78)), (1.6, (8, 7, 62))))], c)[-1])(new(203)))
def puddle_(seed, w, d, cols):
    c = new(seed); g = c.rng; pts = [(math.cos(t) * w * g.uniform(.75, 1), math.sin(t) * d * g.uniform(.75, 1)) for t in np.linspace(0, 6.283, 15)[:-1]]; disc(c, pts, .004, .018, (39, 3, 26), alpha=60); [shine(c, x * w, 0, d * 1.4, .12 * w, col, seed + k, 90) for k, (x, col) in enumerate(cols)]; return c
F("puddle1", size=(2, 2), clip=0, light=(50, 0))(lambda: puddle_(204, .95, .7, ((-.4, (8, 7, 62)), (.2, (0, 7, 46))))); F("puddle2", size=(3, 2), clip=0, light=(50, 0))(lambda: puddle_(205, 1.4, .8, ((-.5, (0, 7, 46)), (0, (8, 7, 62)), (.45, TEAL))))
@F("fountain", "The fountain", "A golden dragon, pouring. The water's warm. Guests who leave in a hurry generally leave through here.", ("Look-into", "Toss-chip"), (7, 7), clip=1, light=(50, 8))
def fountain():
    c = new(206); R = 3.3; m = 28; pts = oval(R, R, m); disc(c, pts, -.1, .12, W(COAL))
    for k in range(m): a, b = pts[k], pts[(k + 1) % m]; c.hull([(p[0] * f, p[1] * f, z) for p in (a, b) for f in (1, .90) for z in (.1, .52)], tone(RED2, 5 * (k % 2))); c.hull([(p[0] * f, p[1] * f, z) for p in (a, b) for f in (1.03, .87) for z in (.52, .62)], tone(GOLD, 5 * (k % 2)))
    disc(c, [(x * .89, y * .89) for x, y in pts], .36, .42, lambda n, p: tone(WATERC, 14 if (int(p.x * 3 + 20) + int(p.y * 3 + 20)) % 3 == 0 else 0)); [c.ball((math.cos(t) * 2.7, math.sin(t) * 2.7, .46), .10, LAMP, 1) for t in np.linspace(0, 6.283, 13)[:-1]]; coins(c, 30, 0, 0, 2.6, .42, 4, .07)
    lathe(c, None, (0, 0, .4), [(1.1, 0), (.9, .3), (.6, .5), (.55, .9)], 12, W(COAL)); disc(c, oval(1.0, 1.0), 1.25, 1.35, W(GOLD))
    body = [((.55, .1, 1.35), .34), ((.35, .35, 1.75), .42), ((-.15, .30, 2.15), .44), ((-.35, .0, 2.65), .34), ((-.10, -.25, 3.10), .25), ((.15, -.45, 3.40), .20)]; c.tube(body, 9, W(GOLD), flat=False); c.tube([((.55, .1, 1.45), .32), ((.9, -.3, 1.45), .22), ((.6, -.75, 1.45), .14), ((.05, -.9, 1.5), .06), ((-.2, -.85, 1.65), 0)], 7, W(GOLD), flat=False)
    c.hull([(.15 + a, -.50 + b, 3.45 + z) for a, b, z in ((-.17, .15, -.08), (.17, .15, -.08), (-.15, .15, .16), (.15, .15, .16), (-.09, -.42, -.06), (.09, -.42, -.06), (-.07, -.40, .06), (.07, -.40, .06))], W(GOLD)); [c.tube([((.15 + s * .10, -.35, 3.58), .05), ((.15 + s * .20, -.05, 3.85), .035), ((.15 + s * .16, .12, 4.05), 0)], 5, IVORY) for s in (-1, 1)]
    for s in (-1, 1): root = A(-.2, .35, 2.4); tip = [(s * 1.9, .7, 3.7), (s * 2.0, .9, 2.8), (s * 1.4, .9, 2.2), (s * .7, .7, 1.9)]; c.tube([(tuple(root), .09), ((s * .9, .5, 3.6), .07), (tip[0], .03)], 5, W(GOLD)); prev = (s * .9, .5, 3.6); [c.hull([tuple(root), tuple(A(*root) + A(0, .04, 0)), prev, p, tuple(A(*p) + A(0, .05, 0))], tone(GOLD2, 6 * k)) or None for k, p in enumerate(tip)]
    [c.tube([((.15 + d * .1, -.9, 3.42), .05), ((.15 + d * .3, -1.4, 3.2), .045), ((.15 + d * .5, -1.75, 2.2), .05), ((.15 + d * .6, -1.9, .45), .07)], 5, (36, 3, 92), alpha=70) for d in (-1, 0, 1)]; return c
@F("arrivalgate", size=(5, 1), clip=0, light=(40, 10))
def arrivalgate(): c = new(207); [(box(c, (s * 2.2 - .28, -.28, 0), (s * 2.2 + .28, .28, 3.4), W(RED2)), box(c, (s * 2.2 - .34, -.34, 0), (s * 2.2 + .34, .34, .4), W(COAL)), c.ball((s * 2.2, 0, 3.8), .30, BULB, 2), box(c, (s * 2.2 - .34, -.34, 3.35), (s * 2.2 + .34, .34, 3.5), W(GOLD))) for s in (-1, 1)]; sign(c, side(0, .1), "THE STRIP", 3.0, .075, back=DRED, out=.10); sign(c, side(2, .1), "GOOD LUCK", 3.0, .075, back=DRED, out=.10); return c
@F("bollard")
def bollard(): c = new(208); c.tube([((0, 0, 0), .14), ((0, 0, .6), .11)], 8, W(COAL)); c.ball((0, 0, .68), .12, GOLD, 1); return c
@F("bench", size=(2, 1))
def bench(): c = new(209); [box(c, (-.9, y, .40), (.9, y + .12, .46), W(OAK_)) for y in (-.25, -.10, .05)]; [box(c, (-.9, .20, z), (.9, .25, z + .12), W(OAK_)) for z in (.58, .76)]; [c.tube([((s * .75, -.2, 0), .04), ((s * .75, .22, .5), .035), ((s * .75, .28, .92), .03)], 5, W(GOLD3)) for s in (-1, 1)]; return c
@F("cart", "Noodle cart", "'FREE DELIVERY. FREE NOODLES. PLEASE.' There's room in it for a good deal more than noodles.", ("Look-in",), (2, 1), clip=1)
def cart(): c = new(210); box(c, (-.85, -.34, .42), (.60, .34, .95), W((21, 4, 26))); box(c, (-.9, -.38, .92), (.65, .38, .99), W(OAK_)); [c.tube([((x, s * .40, .34), .34), ((x, s * .46, .34), .34)], 12, W(WALNUT2)) for x in (-.4,) for s in (-1, 1)]; [c.tube([((.6, s * .25, .7), .03), ((1.0, s * .25, .85), .03)], 5, OAK_) for s in (-1, 1)]; [beam(c, (x, y, .95), (x, y, 1.9), .05, W(OAK_)) for x in (-.8, .5) for y in (-.3, .3)]; c.hull([(x, y, z) for x in (-1.0, .75) for y, z in ((-.5, 1.85), (.5, 1.85), (0, 2.15))], lambda n, p: RED if int((p.x + 4) * 4) % 2 else IVORY); c.tube([((-.4, 0, .99), .16), ((-.4, 0, 1.15), .20)], 9, W(STEEL)); sign(c, side(0, .34), "NOODLES", .58, .026, LAMP); return c
@F("signpost", "Signpost", "Every arm of it points at the casino. The one that says 'EXIT' does as well.", ("Read",))
def signpost(): c = new(211); c.tube([((0, 0, 0), .07), ((0, 0, 2.2), .05)], 6, W(COAL)); [c.hull([(s * a, -.03 + e, z + b) for e in (0, .06) for a, b in ((.05, -.10), (.05, .10), (.75, -.10), (.75, .10), (.93, 0))], W(col)) for s, z, col in ((1, 1.95, RED), (-1, 1.66, GOLD2), (1, 1.36, RED2))]; c.ball((0, 0, 2.28), .10, GOLD, 1); return c
@F("poster", size=(2, 1), label="Poster", examine="'CELESTINE. Tonight, tomorrow and every night until somebody stops her.'", actions=("Read",))
def poster(): c = new(212); [c.tube([((s * .7, 0, 0), .05), ((s * .7, 0, 1.9), .04)], 6, COAL) for s in (-1, 1)]; box(c, (-.75, -.05, .5), (.75, .05, 1.85), W(GOLD2)); box(c, (-.68, -.07, .57), (.68, .07, 1.78), W(DRED)); c.hull([(x, -.09, z) for x, z in ((-.28, .7), (.28, .7), (.1, 1.2), (-.1, 1.2))] + [(0, -.08, .7)], (49, 5, 44)); c.ball((0, -.09, 1.34), .12, (6, 3, 76), 1); [c.hull([(S_(a + e) * .18, -.085, 1.34 + C_(a + e) * .18) for e in (-6, 6)] + [(S_(a) * .42, -.085, 1.34 + C_(a) * .38)] + [(S_(a) * .2, -.075, 1.34 + C_(a) * .2)], GOLD) for a in range(-90, 91, 30)]; return c
@F("bin", clip=1)
def bin_(): c = new(213); c.tube([((0, 0, 0), .24), ((0, 0, .75), .30)], 9, W(STEEL2)); c.tube([((0, 0, .75), .32), ((0, 0, .82), .30), ((0, 0, .90), .06)], 9, W(STEEL)); c.rock((.34, -.2, .12), (.3, .3, .24), W(COAL), n=9); return c
@F("streetpalm", clip=1)
def streetpalm():
    c = new(214); lathe(c, None, (0, 0, 0), [(.42, 0), (.46, .28), (.36, .30)], 9, W(COAL)); path = [((0, 0, .2), .15), ((.05, 0, 1.4), .12), ((.02, .04, 2.6), .10), ((.10, .02, 3.6), .09)]; c.tube(path, 8, lambda n, p: tone(OAK_, 7 * (int(p.z * 6) % 2)), flat=True); r = c.rng; [bulb(c, .05 + math.sin(z * 4) * .15, math.cos(z * 4) * .15, z, .04) for z in np.arange(.4, 3.5, .16)]
    for k in range(11): a = 33 * k; h = r.uniform(.2, .5); c.hull([(.10 + S_(a + e) * d, C_(a + e) * d, 3.6 + z) for d, z, e in ((.05, 0, 0), (.55, h, 13), (.55, h, -13), (1.2, h * .2, 7), (1.2, h * .2, -7), (1.55, -.55, 0))], tone([LEAF_, LEAFL_, LEAFD_][k % 3], r.uniform(-3, 3)))
    return c
@F("hedge", clip=1)
def hedge(): c = new(215); box(c, (-.5, -.34, 0), (.5, .34, .62), W(LEAFD_)); r = c.rng; [c.rock((-.4 + .2 * (k % 5), -.24 + .24 * (k // 5), .60 + r.uniform(-.02, .04)), (.30, .32, .22), tone([LEAF_, LEAFD_, LEAFL_][k % 3], r.uniform(-4, 4)), n=8) for k in range(15)]; [bulb(c, -.4 + .2 * k, -.36, .42 + .1 * (k % 2), .035) for k in range(5)]; return c
@F("kerb", shape=0, clip=0)
def kerb(): c = new(216); box(c, (-.55, -.5, -.1), (-.32, .5, .10), W(SLATE2)); return c
# ---------------------------------------------------------------- upper floors and roofs (they stand on plane 1, over the rooms)
def block(c, w, d, z0, z1, col, trim=GOLD2, seed=1, gap=1.5, lit=.7, tall=1.1, faces=(0, 1, 2, 3)):
    """The storeys over a building: rows of lit windows."""
    r = random.Random(seed); box(c, (-w / 2, -d / 2, z0), (w / 2, d / 2, z1), W(col))
    for f in faces:
        half, at = (w / 2, d / 2) if f % 2 == 0 else (d / 2, w / 2); q = side(f, at); n = max(1, int((2 * half - .5) / gap)); rows = max(1, int((z1 - z0) / 1.9))
        for j in range(rows):
            z = z0 + .45 + 1.9 * j
            for k in range(n): u = (-(n - 1) / 2 + k) * gap; plate(c, q, [(u + a * .36, z + b) for a in (-1, 1) for b in (-.06, tall + .06)], 0, .05, W(trim)); plate(c, q, [(u + a * .28, z + b) for a in (-1, 1) for b in (0, tall)], .02, .07, r.choice([LAMP, GLOW_, (7, 6, 66)]) if r.random() < lit else (41, 3, 14))
            plate(c, q, [(a * (half + .06), z0 + 1.9 * (j + 1) - .12 + b) for a in (-1, 1) for b in (0, .12)], 0, .10, W(trim))
def cap(c, w, d, z, col=COAL, trim=GOLD): box(c, (-w / 2 - .15, -d / 2 - .15, z), (w / 2 + .15, d / 2 + .15, z + .16), W(trim)); box(c, (-w / 2 + .1, -d / 2 + .1, z + .14), (w / 2 - .1, d / 2 - .1, z + .20), W(col))
def top(name, w, d, make, **k): piece(name, size=(w, d), clip=0, up=WALL, plane=1, low=False, light=(40, 12), **k)(make)
def roofslab(seed, glass):
    c = new(seed); z = WALL; box(c, (-5, -5, z), (5, 5, z + .18), W(COAL)); r = c.rng
    if glass: box(c, (-2.6, -2.6, z + .18), (2.6, 2.6, z + .55), W(GOLD2)); [c.hull([(a * 2.4, b * 2.4, z + .55) for a in (-1, 1) for b in (-1, 1)] + [(0, 0, z + 1.5)], LAMP)]; [beam(c, (a * 2.45, b * 2.45, z + .55), (0, 0, z + 1.55), .08, W(GOLD)) for a in (-1, 1) for b in (-1, 1)]
    else: [box(c, (x, y, z + .18), (x + s, y + s, z + .18 + h), W(SLATE2)) for x, y, s, h in ((r.uniform(-4, 2), r.uniform(-4, 2), r.uniform(.8, 1.6), r.uniform(.4, 1.0)) for _ in range(3))]
    return c
top("roof_flat", 10, 10, lambda: roofslab(220, False)); top("roof_glass", 10, 10, lambda: roofslab(221, True))
def front_mid():
    """Over the door: a tower of gold, a claw six men high, and the name in lamps."""
    c = new(222); z = WALL; block(c, 20, 7, z, z + 4.2, RED2, seed=222, faces=(1, 2, 3)); cap(c, 20, 7, z + 4.2); q = side(0, 3.5); [column(c, x, -3.95, z, z + 4.1, .30, 10, GOLD2) for x in (-9.4, -7.2, 7.2, 9.4)]; plate(c, q, [(a * 6.7, z + b) for a in (-1, 1) for b in (.2, 3.9)], 0, .10, W(DRED)); sign(c, q, "GILDED CLAW", z + 1.15, .165, out=.18); sign(c, q, "THE", z + 2.95, .085, out=.18)
    for s in (-1, 1): [bulbs(c, (s * (6.7 + .22 * k), -3.68, z + .3), (s * (6.7 + .22 * k), -3.68, z + 3.8), 13, .07) for k in range(1)]
    box(c, (-5.5, -3.2, z + 4.2), (5.5, 3.2, z + 6.6), W(RED)); cap(c, 11, 6.4, z + 6.6); bulbs(c, (-5.4, -3.26, z + 6.4), (5.4, -3.26, z + 6.4), 25, .08); bulbs(c, (-9.9, -3.7, z + 4.28), (9.9, -3.7, z + 4.28), 45, .08); claw(c, side(0, 3.2), 0, z + 5.3, 1.5); claw(c, side(2, 3.2), 0, z + 5.3, 1.5)
    lathe(c, None, (0, 0, z + 6.7), [(2.6, 0), (2.75, .5), (2.4, 1.3), (1.5, 2.1), (.5, 2.6), (.2, 3.1)], 16, W(GOLD)); [c.tube([((math.sin(t) * 2.78 * f, math.cos(t) * 2.78 * f, z + 6.7 + h), .07) for f, h in ((.95, 0), (1.0, .5), (.88, 1.3), (.56, 2.1), (.2, 2.6))], 4, RED2) for t in np.linspace(0, 6.283, 9)[:-1]]; c.ball((0, 0, z + 10.1), .38, BULB, 2); return c
top("front_mid", 20, 7, front_mid)
def front_wing(seed): c = new(seed); z = WALL; block(c, 24, 7, z, z + 3.9, RED2, seed=seed, faces=(0, 1, 2, 3)); cap(c, 24, 7, z + 3.9); [column(c, x, -3.85, z, z + 3.8, .22, 9, GOLD2) for x in (-11.4, -5.7, 0, 5.7, 11.4)]; bulbs(c, (-11.9, -3.7, z + 3.98), (11.9, -3.7, z + 3.98), 49, .075); lathe(c, None, (0, 0, z + 4.1), [(1.6, 0), (1.7, .4), (1.2, 1.1), (.3, 1.6), (.1, 2.2)], 12, W(GOLD)); return c
top("front_wing", 24, 7, lambda: front_wing(223))
def canopy(): c = new(224); z = WALL - .1; c.hull([(x, y, h) for x in (-4, 4) for y, h in ((-1.4, z), (1.5, z + .15), (1.5, z + .45), (-1.4, z + .25))], W(RED)); [box(c, (x - .1, -1.35, -.02), (x + .1, -1.15, z + .1), W(GOLD)) for x in (-3.8, 3.8)]; bulbs(c, (-3.95, -1.45, z + .12), (3.95, -1.45, z + .12), 25, .06); [bulbs(c, (-3.6, -1.1 + .5 * k, z - .02), (3.6, -1.1 + .5 * k, z - .02), 9, .06) for k in range(5)]; return c
F("canopy", size=(8, 3), clip=0, light=(50, 8))(canopy)
def shopfront(w, d, h, col, words, seed, col2=BULB, trim=GOLD2, s=.10):
    c = new(seed); z = WALL; block(c, w, d, z, z + h, col, trim, seed); cap(c, w, d, z + h, trim=trim); q = side(2 if words[1] else 0, d / 2); sign(c, q, words[0], z + .25, s, col2, DRED, .22); return c
top("top_noodle", 14, 13, lambda: shopfront(14, 13, 2.0, (22, 2, 26), ("NOODLES", True), 230, (31, 5, 80), (5, 4, 26), .12)); top("top_hotel", 24, 15, lambda: shopfront(24, 15, 7.6, (6, 4, 34), ("HOTEL", True), 231, (0, 7, 60), GOLD, .20)); top("top_shop", 12, 11, lambda: shopfront(12, 11, 2.0, (49, 3, 26), ("SHOP", True), 232, (60, 6, 70), GOLD2, .13)); top("top_dress", 12, 11, lambda: shopfront(12, 11, 3.9, (31, 3, 24), ("HATS", True), 233, (9, 6, 90), GOLD2, .13))
def tower_(seed, w, h, col, sg=None, scol=BULB):
    c = new(seed); block(c, w, w, 0, h, col, seed=seed, gap=1.6, lit=.55); cap(c, w, w, h); sg and [sign(c, side(f, w / 2), sg, h - 1.7, .15, scol, DRED, .2) for f in (0, 2, 1, 3)]; c.tube([((0, 0, h), .12), ((0, 0, h + 1.8), .03)], 5, STEEL2); c.ball((0, 0, h + 1.9), .14, (0, 7, 56), 1); return c
F("far_tower1", size=(6, 6), clip=2)(lambda: tower_(240, 5.8, 9.6, (41, 2, 20))); F("far_tower2", size=(5, 5), clip=2)(lambda: tower_(241, 4.8, 13.4, (0, 4, 18))); F("far_theatre", size=(8, 8), clip=2)(lambda: tower_(242, 7.6, 5.8, (49, 3, 22), "SHOW", (60, 7, 76))); F("far_bar", size=(6, 6), clip=2)(lambda: tower_(243, 5.8, 4.0, (31, 3, 20), "BAR", (31, 6, 76)))
F("far_house", size=(6, 6), clip=2)(lambda: tower_(244, 5.8, 5.8, (5, 3, 24)))
# ---------------------------------------------------------------- rooms on the Strip: the hideout, the hotel, the shops
@F("plantable", "Planning table", "A map of the casino, four mugs, and a ferret-shaped hole in the biscuits.", ("Plan", "Records"), (3, 2), clip=1, light=(44, 12))
def plantable():
    c = new(250); box(c, (-1.35, -.8, .70), (1.35, .8, .78), W(OAK_)); legs(c, 1.15, .62, .70, WALNUT); box(c, (-1.05, -.62, .78), (1.0, .55, .79), (38, 5, 34)); [box(c, (a, b, .79), (a + w, b + d, .797), IVORY) for a, b, w, d in ((-.9, -.5, 1.7, .03), (-.9, .42, 1.7, .03), (-.9, -.5, .03, .94), (.77, -.5, .03, .94), (-.35, -.5, .03, .94), (.35, -.5, .03, .5), (-.9, -.05, .55, .03), (.35, 0, .45, .03))]
    c.ball((-.62, .18, .84), .05, RED, 1); c.ball((.55, .22, .84), .05, GOLD, 1); c.ball((0, .2, .84), .05, TEAL, 1); [c.tube([((x, y, .78), .07), ((x, y, .93), .07)], 8, W(col)) for x, y, col in ((1.18, .5, RED), (-1.2, .55, IVORY), (1.15, -.5, TEAL), (-1.18, -.6, GOLD2))]; c.tube([((.9, .62, .78), .05), ((.9, .62, .98), .045)], 6, IVORY); c.tube([((.9, .62, .98), .03), ((.9, .62, 1.12), 0)], 5, BULB); return c
@F("records", "Records board", "Best times, best hauls, and who was never seen. Somebody has corrected the spelling of 'Dunstan'.", ("Read",), (2, 1))
def records(): c = new(251); [box(c, (s * .85 - .05, .1, 0), (s * .85 + .05, .2, 1.95), W(WALNUT)) for s in (-1, 1)]; box(c, (-.92, .02, .70), (.92, .14, 1.90), W(WALNUT)); box(c, (-.84, 0, .78), (.84, .03, 1.82), W((41, 1, 14))); [box(c, (-.75, -.01, z), (-.75 + w, .01, z + .03), IVORY if k else GOLD) for k, (z, w) in enumerate(((1.70, 1.2), (1.52, 1.0), (1.38, 1.3), (1.24, .8), (1.10, 1.1), (.96, .9)))]; return c
@F("noodlepot", "Noodle pot", "It's been on since Tuesday. It's never been the same colour twice.", ("Taste",))
def noodlepot(): c = new(252); box(c, (-.46, -.36, 0), (.46, .44, .62), W((3, 3, 24))); box(c, (-.24, -.40, .12), (.24, -.34, .40), LAMP); c.tube([((0, 0, .62), .34), ((0, 0, 1.06), .40)], 11, W(STEEL2)); c.tube([((0, 0, 1.0), .36), ((0, 0, 1.03), .36)], 11, (8, 5, 62)); [c.tube([((.2 * math.cos(a), .2 * math.sin(a), 1.04), .025), ((.05 * math.cos(a), .1, 1.08), .025), ((-.15 * math.cos(a), -.12 * math.sin(a), 1.04), .025)], 4, (8, 3, 88)) for a in range(6)]; c.tube([((.2, .1, 1.0), .02), ((.42, .24, 1.55), .02)], 5, OAK_); return c
@F("dinertable", size=(2, 1))
def dinertable(): c = new(253); box(c, (-.8, -.36, .62), (.8, .36, .68), W((0, 5, 30))); c.tube([((0, 0, 0), .2), ((0, 0, .05), .05), ((0, 0, .62), .05)], 7, STEEL2); [(c.tube([((x, 0, .68), .08), ((x, 0, .80), .13)], 8, W(IVORY)), c.tube([((x, 0, .79), .11), ((x, 0, .81), .11)], 8, (8, 4, 70)), c.tube([((x + .02, .02, .8), .012), ((x + .22, .12, 1.0), .012)], 4, WALNUT)) for x in (-.4, .4)]; return c
@F("blueprints", size=(2, 1), clip=1, label="Blueprints", examine="'THE GILDED CLAW, as built. NOT FOR PERSONS PLANNING TO ROB IT.'", actions=("Study",))
def blueprints(): c = new(254); box(c, (-.9, .1, .5), (.9, .18, 1.9), W(OAK_)); [box(c, (x, .06, z), (x + w, .10, z + h), (38, 5, 34 + 5 * k)) for k, (x, z, w, h) in enumerate(((-.82, 1.1, .8, .7), (.04, 1.0, .75, .82), (-.7, .56, .6, .48)))]; [c.tube([((a, .04, b), .012), ((a2, .04, b2), .012)], 3, RED) for a, b, a2, b2 in ((-.4, 1.4, .3, 1.5), (.3, 1.5, .5, 1.2), (-.4, 1.4, -.4, .8))]; [box(c, (s * .8 - .04, .1, 0), (s * .8 + .04, .16, .5), WALNUT) for s in (-1, 1)]; return c
@F("bankdesk", "Hotel safe-deposit", "'Your things are perfectly safe with us. We're the other side of the street.'", ("Bank",))
def bankdesk(): c = new(255); box(c, (-.5, -.30, 0), (.5, .36, .95), W(WALNUT)); plate(c, side(0, .30), [(a * .36, z) for a in (-1, 1) for z in (.2, .8)], 0, .03, W(GOLD2)); box(c, (-.52, -.38, .95), (.52, .42, 1.03), W(CREAM)); c.tube([((-.25, 0, 1.03), .08), ((-.25, 0, 1.10), .07), ((-.25, 0, 1.14), .02)], 8, GOLD); box(c, (.05, -.12, 1.03), (.40, .14, 1.06), W(PAPER)); return c
@F("hotelbed", "Hotel bed", "The mint on the pillow is shaped like a chip. It's not worth anything either.", ("Rest",), (2, 2))
def hotelbed(): c = new(256); box(c, (-.8, -.95, .1), (.8, .9, .40), W(WALNUT)); c.rock((0, -.05, .48), (1.66, 1.84, .34), W(IVORY), n=26, square=.35, rough=.03); c.rock((0, -.28, .54), (1.70, 1.34, .34), W(RED), n=26, square=.35, rough=.03); [c.rock((x, .62, .68), (.62, .38, .20), W(IVORY), n=14, square=.5) for x in (-.38, .38)]; c.hull([(x, y, z) for x in (-.9, .9) for y in (.86, .98) for z in (.1, 1.1)] + [(0, .92, 1.45)], W(GOLD2)); return c
@F("shopshelf", clip=2)
def shopshelf(): c = new(257); r = c.rng; box(c, (-.5, .16, 0), (.5, .48, 1.9), W(WALNUT)); [(box(c, (-.5, -.12, z), (.5, .3, z + .05), W(OAK_)), [c.rock((x, .02, z + .14), (.20, .20, .20), r.choice([RED, TEAL, GOLD, PINK, IVORY, (49, 5, 40)]), n=9) for x in (-.33, 0, .33)]) for z in (.35, .85, 1.35)]; return c
@F("hatstand", "Hat stand", "Every hat is a size too big. It's the fashion. It's also the only size.", ("Look-at",))
def hatstand(): c = new(258); c.tube([((0, 0, 0), .24), ((0, 0, .06), .05), ((0, 0, 1.7), .04)], 7, W(WALNUT)); [(c.tube([((S_(a) * .05, C_(a) * .05, z), .02), ((S_(a) * .28, C_(a) * .28, z + .08), .02)], 4, GOLD2), c.tube([((S_(a) * .30, C_(a) * .30, z + .06), .17), ((S_(a) * .30, C_(a) * .30, z + .09), .17)], 9, W(col)), c.tube([((S_(a) * .30, C_(a) * .30, z + .09), .10), ((S_(a) * .30, C_(a) * .30, z + .26), .10)], 9, W(col))) for a, z, col in ((0, 1.5, BLACK), (120, 1.45, RED), (240, 1.5, IVORY), (60, 1.05, TEAL), (180, 1.0, GOLD2), (300, 1.05, (49, 5, 34)))]; return c
@F("rug", size=(4, 3), clip=0)
def rug(): c = new(259); disc(c, [(a * 1.9, b * 1.4) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .004, .016, W(GOLD2)); disc(c, [(a * 1.8, b * 1.3) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], .012, .024, W(RED2)); disc(c, oval(1.0, .7), .02, .03, W(GOLD2)); disc(c, oval(.9, .62), .026, .036, W(DRED)); return c
@F("bookmark", clip=0, light=(60, 4))
def bookmark(): c = new(260); disc(c, oval(.42, .42, 12), .01, .02, (31, 6, 60), alpha=110); disc(c, oval(.26, .26, 12), .015, .03, (31, 6, 80), alpha=80); return c
