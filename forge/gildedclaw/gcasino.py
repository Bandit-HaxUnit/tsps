"""Everything that stands inside the casino: tables, machines, the stage, the gold, the kitchens and the vault."""
from gbase import *
F = lambda name, label=None, examine=None, actions=(), size=(1, 1), clip=1, light=(30, 16), low=False, **k: piece(name, size=size, clip=clip, low=low, label=label, examine=examine, actions=actions, light=light, **k)
# ---------------------------------------------------------------- the games
def table(c, pts, rail, h=.80, felt=FELT): disc(c, pts, h - .10, h, W(WALNUT)); disc(c, [(x * .985, y * .985) for x, y in pts], h, h + .06, W(rail)); disc(c, [(x * .90, y * .88) for x, y in pts], h + .055, h + .075, W(felt, 3))
@F("wheeltable", "Vermeil's Wheel", "Red, black, and one green claw. The claw is the house's. Everything else is yours, he says.", ("Play", "Odds"), (3, 2))
def wheeltable():
    c = new(100); pts = [(-1.4, -.62), (-1.2, -.82), (1.2, -.82), (1.4, -.62), (1.4, .62), (1.2, .82), (-1.2, .82), (-1.4, .62)]; table(c, pts, RED); legs(c, 1.05, .55, .72)
    c.tube([((-.80, 0, .86), .56), ((-.80, 0, 1.00), .60), ((-.80, 0, 1.0), .50), ((-.80, 0, .90), .46)], 18, W(WALNUT)); m = 18
    for k in range(m): a, b = 6.283 * k / m, 6.283 * (k + 1) / m; c.hull([(-.80 + math.sin(t) * r, math.cos(t) * r, z) for t in (a, b) for r in (.24, .48) for z in (.88, .935 if r > .3 else .93)], (21, 6, 34) if k == 0 else RED if k % 2 else BLACK, flat=True)
    c.tube([(( -.80, 0, .90), .22), ((-.80, 0, 1.0), .10), ((-.80, 0, 1.14), .03)], 8, W(GOLD)); c.ball((-.80, 0, 1.17), .05, GOLD, 1); c.ball((-.52, .22, .97), .032, IVORY, 1)
    for i in range(5):
        for j in range(3): c.hull([(-.02 + .25 * i + a * .11, -.36 + .36 * j + b * .16, z) for a in (-1, 1) for b in (-1, 1) for z in (.87, .884)], RED if (i + j) % 2 else BLACK, flat=True)
    chips(c, .24, .02, .88, 5, GOLD); chips(c, .72, -.34, .88, 3, RED); chips(c, .98, .38, .88, 7, TEAL); return c
@F("cardtable", "Twenty-One", "The dealer stands on seventeen. The dealer has never once blinked.", ("Play", "Odds"), (3, 2))
def cardtable():
    c = new(101); pts = [(1.4 * math.cos(t), .62 - 1.35 * math.sin(t)) for t in np.linspace(0, math.pi, 12)]; table(c, pts, WALNUT, felt=FELT); legs(c, .85, .38, .72)
    for k, t in enumerate(np.linspace(.35, math.pi - .35, 5)): x, y = .98 * math.cos(t), .58 - .92 * math.sin(t); [box(c, (x - .09 + .07 * j, y - .12, .876 + .008 * j), (x + .07 + .07 * j, y + .12, .884 + .008 * j), CREAM if j else IVORY, turn=12 * (k - 2)) for j in range(2)]; c.hull([(x + .02 + a * .03, y + b * .05, z) for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0)) for z in (.89, .90)], RED if k % 2 else BLACK); chips(c, x * .74, .58 - .60 * math.sin(t), .876, 2 + k, [RED, GOLD, TEAL, PINK, RED][k])
    box(c, (.55, .28, .88), (.90, .54, 1.06), W(BLACK)); box(c, (.58, .24, .90), (.76, .30, 1.0), IVORY); box(c, (-.9, .30, .88), (-.3, .50, .93), W(BRASS)); [chips(c, -.82 + .11 * k, .40, .92, 3, [RED, GOLD, TEAL, PINK, BLACK][k], .05) for k in range(5)]; return c
@F("dicetable", "High or Low", "Two dice and a very deep box. Something in it has been chewing the corners.", ("Play", "Odds"), (3, 2))
def dicetable():
    c = new(102); pts = [(-1.4, -.75), (1.4, -.75), (1.4, .75), (-1.4, .75)]; table(c, pts, WALNUT2, .76, (39, 5, 22)); legs(c, 1.15, .55, .66)
    for a, b in (((-1.42, -.80), (1.42, -.70)), ((-1.42, .70), (1.42, .80)), ((-1.42, -.80), (-1.30, .80)), ((1.30, -.80), (1.42, .80))): box(c, (*a, .76), (*b, 1.08), W(RED2)); box(c, (a[0] - .02, a[1] - .02, 1.06), (b[0] + .02, b[1] + .02, 1.12), W(GOLD2))
    for x, y, t in ((.30, .10, 20), (.62, -.18, 52)): box(c, (x - .10, y - .10, .84), (x + .10, y + .10, 1.04), IVORY, turn=t); [c.ball((x + a, y + b, 1.042), .022, RED, 1) for a, b in ((-.05, -.05), (.05, .05), (0, 0))]
    sign(c, lambda u, o, z: (u - .55, -.32 + (z - 1) * 1.0, .845 + o), "HI", 1.0, .055, GOLD); sign(c, lambda u, o, z: (u - .55, .10 + (z - 1) * 1.0, .845 + o), "LO", 1.0, .055, GOLD); return c
@F("slots", "Dragon's Teeth", "Three reels. Three teeth in a row pay two hundred. He has forty-four of them, and he'd like them back.", ("Play", "Odds"), clip=1)
def slots():
    c = new(103); box(c, (-.40, -.18, 0), (.40, .40, .70), W(RED2)); box(c, (-.42, -.22, .68), (.42, .40, .76), W(GOLD2)); c.hull([(a * .40, y, z) for a in (-1, 1) for y, z in ((-.16, .76), (.40, .76), (.40, 1.62), (.02, 1.62))], W(RED)); q = lambda u, o, z: (u, -.16 + (z - .76) * .20 - o, z)
    plate(c, q, [(a * .33, z) for a in (-1, 1) for z in (.96, 1.34)], 0, .03, W(GOLD)); [plate(c, q, [(-.20 + .20 * k + a * .085, z) for a in (-1, 1) for z in (1.0, 1.30)], .02, .045, IVORY) for k in range(3)]
    for k, col in enumerate((GOLD, RED, GOLD)): plate(c, q, [(-.20 + .20 * k + a, 1.15 + b) for a, b in ((-.05, .09), (.05, .09), (.02, -.10))], .04, .06, col)
    c.tube([((0, .22, 1.60), .40), ((0, .22, 1.70), .38), ((0, .22, 1.92), .16), ((0, .22, 1.98), .02)], 12, W(GOLD), flat=False); bulbs(c, (-.36, .0, 1.66), (.36, .0, 1.66), 7, .04); [bulbs(c, (s * .38, -.12, .86), (s * .38, .02, 1.56), 5, .032) for s in (-1, 1)]
    c.tube([((.44, .1, .95), .03), ((.52, .06, 1.05), .025), ((.52, -.02, 1.40), .022)], 5, STEEL); c.ball((.52, -.02, 1.44), .055, (0, 7, 44), 1); box(c, (-.26, -.30, .30), (.26, -.16, .44), W(BRASS)); coins(c, 7, 0, -.24, .18, .44, 3, .05); return c
@F("stool")
def stool(): c = new(104); c.tube([((0, 0, 0), .20), ((0, 0, .05), .18), ((0, 0, .08), .04), ((0, 0, .48), .04)], 8, W(GOLD2)); c.tube([((0, 0, .48), .20), ((0, 0, .56), .23), ((0, 0, .62), .18)], 9, W(RED), flat=False); return c
# ---------------------------------------------------------------- the floor
@F("chandelier", size=(5, 5), clip=0, light=(60, 6), plane=0)
def chandelier():
    """It hangs over the aisle; Vermeil is very fond of it."""
    c = new(110); c.tube([((0, 0, 3.3), .05), ((0, 0, 6.6), .05)], 5, W(GOLD2)); lathe(c, None, (0, 0, 2.9), [(.02, -.35), (.20, -.15), (.12, .1), (.26, .35), (.05, .8)], 9, W(GOLD))
    for R, z, n in ((2.1, 3.15, 14), (1.35, 3.65, 9), (.70, 4.15, 6)):
        ring = [(math.sin(t) * R, math.cos(t) * R, z) for t in np.linspace(0, 6.283, n * 2 + 1)]; [c.tube([(a, .05), (b, .05)], 5, W(GOLD), cap=False) for a, b in zip(ring, ring[1:])]
        for k in range(n):
            t = 6.283 * k / n; x, y = math.sin(t) * R, math.cos(t) * R; c.tube([((x, y, z), .10), ((x, y, z + .06), .11)], 6, GOLD); c.tube([((x, y, z + .06), .035), ((x, y, z + .22), .03)], 5, IVORY); c.tube([((x, y, z + .22), .03), ((x, y, z + .30), .055), ((x, y, z + .46), 0)], 5, BULB, flat=False); c.tube([((x, y, z - .05), .01), ((x, y, z - .20), .05), ((x, y, z - .34), 0)], 5, SKYB, flat=False)
            if k % 2 == 0: c.tube([((x, y, z), .025), ((x * .5, y * .5, z + .35), .03), ((0, 0, z + .5), .03)], 4, GOLD2)
    return c
@F("chandelier_down", "What was a chandelier", "He had it sent from Keldagrim. He'd like a moment.", size=(5, 5), clip=0, light=(50, 8))
def chandelier_down():
    c = new(111); r = c.rng
    for R, n, z in ((2.1, 14, .1), (1.2, 9, .35)): [c.tube([((math.sin(t) * R * r.uniform(.8, 1.05), math.cos(t) * R * r.uniform(.8, 1.05), z + r.uniform(-.05, .15)), .05), ((math.sin(t + .5) * R * r.uniform(.8, 1.05), math.cos(t + .5) * R, z + r.uniform(-.05, .15)), .05)], 5, W(GOLD)) for t in np.linspace(0, 6.283, n)[:-1]]
    [c.tube([((x, y, 0), .05), ((x + r.uniform(-.1, .1), y, r.uniform(.05, .28)), 0)], 5, SKYB if k % 3 else BULB) for k in range(46) for x, y in [(r.uniform(-2.3, 2.3), r.uniform(-2.3, 2.3))]]; lathe(c, None, (.2, .1, .2), [(.02, -.15), (.30, 0), (.12, .2), (.26, .4), (.05, .8)], 9, W(GOLD)); return c
@F("pillar", clip=2)
def pillar(): c = new(112); box(c, (-.44, -.44, 0), (.44, .44, .30), W(COAL)); box(c, (-.38, -.38, .30), (.38, .38, .40), W(GOLD)); c.tube([((0, 0, .40), .29), ((0, 0, 1.9), .25)], 10, W(RED2), flat=False); [c.tube([((math.sin(t) * .28, math.cos(t) * .28, .4), .028), ((math.sin(t) * .245, math.cos(t) * .245, 1.9), .024)], 4, GOLD) for t in np.linspace(0, 6.283, 9)[:-1]]; c.tube([((0, 0, 1.88), .26), ((0, 0, 2.15), .46)], 10, W(GOLD), flat=False); return c
@F("ropes", size=(1, 1))
def ropes(): c = new(113); [(c.tube([((x, 0, 0), .13), ((x, 0, .04), .12), ((x, 0, .06), .03), ((x, 0, .80), .03)], 8, W(GOLD)), c.ball((x, 0, .84), .06, GOLD, 1)) for x in (-.42, .42)]; swag(c, (-.40, 0, .74), (.40, 0, .74), RED, .10, .05, 6, False); return c
@F("palm")
def palm():
    c = new(114); lathe(c, None, (0, 0, 0), [(.20, 0), (.34, .40), (.30, .46), (.26, .40)], 9, W(GOLD2)); c.tube([((0, 0, .4), .06), ((.04, .02, .9), .05), ((.02, 0, 1.35), .04)], 6, W(OAK_)); r = c.rng
    for k in range(9): a = 40 * k; h = r.uniform(.3, .5); c.hull([(.02 + S_(a + e) * d, C_(a + e) * d, 1.35 + z) for d, z, e in ((.05, 0, 0), (.36, h, 14), (.36, h, -14), (.72, h * .45, 9), (.72, h * .45, -9), (.92, -.12, 0))], tone([LEAF_, LEAFL_, LEAFD_][k % 3], r.uniform(-3, 3)))
    return c
@F("cagebars", "Cashier", "'Chips out this way. Chips in, also this way. Coins: no.'", ("Bank", "Chips"), shape=10)
def cagebars():
    c = new(115); box(c, (-.5, -.32, 0), (.5, .30, .95), W(WALNUT)); box(c, (-.54, -.42, .95), (.54, .38, 1.03), W(BLACK)); [c.tube([((x, 0, 1.03), .022), ((x, 0, 2.0), .022)], 5, W(GOLD)) for x in np.linspace(-.44, .44, 7) if abs(x) > .1 or True]; box(c, (-.5, -.05, 1.96), (.5, .05, 2.06), W(GOLD)); box(c, (-.5, -.05, 1.32), (.5, .05, 1.36), W(GOLD)); claw(c, side(0, .05), 0, 1.62, .22); chips(c, .3, -.24, 1.03, 6, RED); chips(c, .16, -.28, 1.03, 3, GOLD); return c
@F("bar", clip=1)
def bar(): c = new(116); box(c, (-.5, -.28, 0), (.5, .30, .95), W(WALNUT)); plate(c, side(0, .28), [(a * .38, z) for a in (-1, 1) for z in (.2, .8)], 0, .03, W(RED2)); box(c, (-.51, -.40, .95), (.51, .36, 1.04), W(BLACK)); c.tube([((-.5, -.40, .28), .03), ((.5, -.40, .28), .03)], 6, GOLD); c.tube([((.2, -.1, 1.04), .035), ((.2, -.1, 1.06), .01), ((.2, -.1, 1.18), .01), ((.2, -.1, 1.20), .05), ((.2, -.1, 1.30), .07)], 6, PINK); return c
@F("barback", clip=2)
def barback():
    c = new(117); r = c.rng; box(c, (-.5, .12, 0), (.5, .48, 2.05), W(WALNUT2)); [box(c, (-.5, -.05, z), (.5, .2, z + .05), W(GOLD2)) for z in (.55, 1.0, 1.45)]
    for z in (.60, 1.05, 1.50): [(c.tube([((x, .04, z), .05), ((x, .04, z + .20), .05), ((x, .04, z + .27), .02), ((x, .04, z + .36), .02)], 6, r.choice([TEAL, PINK, (7, 6, 70), (20, 5, 40), (0, 6, 40), IVORY]))) for x in np.linspace(-.40, .40, 6)]
    return c
@F("sofa", size=(2, 1))
def sofa(): c = new(118); box(c, (-.92, -.36, .14), (.92, .40, .44), W(RED2)); [c.rock((x, -.02, .48), (.86, .62, .22), W(RED), n=16, square=.4) for x in (-.44, .44)]; c.hull([(x, y, z) for x in (-.9, .9) for y, z in ((.16, .4), (.42, .4), (.42, 1.02), (.30, 1.06))] + [(0, .34, 1.20)], W(RED2)); [c.tube([((s * .92, -.36, .56), .13), ((s * .92, .36, .62), .13)], 8, W(RED)) for s in (-1, 1)]; [c.ball((x, .22, .80), .03, GOLD, 1) for x in (-.6, -.3, 0, .3, .6)]; legs(c, .82, .30, .14, GOLD2, .04); return c
@F("roundtable")
def roundtable(): c = new(119); c.tube([((0, 0, 0), .22), ((0, 0, .06), .05), ((0, 0, .62), .05)], 8, W(GOLD2)); disc(c, oval(.42, .42), .62, .68, W(BLACK)); c.tube([((0, 0, .68), .05), ((0, 0, .72), .05)], 6, GOLD); c.tube([((0, 0, .72), .06), ((0, 0, .86), .07)], 7, LAMP); [c.tube([((x, y, .68), .03), ((x, y, .70), .01), ((x, y, .78), .01), ((x, y, .86), .05)], 6, col) for x, y, col in ((.24, .1, PINK), (-.2, -.2, (7, 6, 70)))]; return c
@F("stage", size=(10, 4), clip=0)
def stage():
    """Its boards lie a hand above the floor; the curtain is behind them."""
    c = new(120); [box(c, (-5 + .5 * k + .01, -2, -.05), (-4.5 + .5 * k - .01, 2, .05), tone(OAK_, 5 * (k % 2))) for k in range(20)]; bulbs(c, (-4.8, -1.94, .10), (4.8, -1.94, .10), 21, .06); return c
@F("curtain", size=(2, 1), clip=2)
def curtain(): c = new(121); [c.tube([((-.9 + .2 * k, .1 + .06 * (k % 2), 0), .13), ((-.9 + .2 * k, .1 + .06 * (k % 2), 2.6), .10)], 6, tone(RED, 8 * (k % 2) - 4), flat=False) for k in range(10)]; box(c, (-1, -.12, 2.5), (1, .3, 2.75), W(GOLD)); [c.tube([((-.8 + .4 * k, -.12, 2.52), .20), ((-.8 + .4 * k, -.12, 2.28), .02)], 7, W(RED2)) for k in range(5)]; box(c, (-1, -.02, .10), (1, .02, .16), GOLD); return c
@F("piano", "Grand piano", "It's playing by itself. It has been told to look as if it isn't.", ("Listen-to",), (2, 2))
def piano():
    c = new(122); pts = [(-.9, -.75), (.9, -.75), (.9, .1), (.55, .5), (.1, .8), (-.5, .85), (-.9, .55)]; disc(c, pts, .62, .88, W(BLACK)); legs(c, .7, .45, .62, BLACK); box(c, (-.8, -.95, .66), (.8, -.70, .74), IVORY); [box(c, (-.74 + .115 * k, -.86, .74), (-.69 + .115 * k, -.70, .76), BLACK) for k in range(13)]; c.hull([(x, y, z) for (x, y) in pts[2:] for z in (0,)] and [(-.88, .5, .9), (-.88, .55, .92), (-.85, -.55, .9), (-.35, .7, 1.7), (-.35, -.45, 1.7), (-.32, .7, 1.66), (-.32, -.45, 1.66)], W(BLACK)); c.ball((.6, -.5, .95), .05, GOLD, 1); return c
@F("spotlight", clip=0, light=(70, 4))
def spotlight(): c = new(123); c.hull([(math.sin(t) * r, math.cos(t) * r, z) for t in np.linspace(0, 6.283, 13)[:-1] for r, z in ((.95, .02), (.95, .035))], (9, 3, 112), alpha=150); return c
# ---------------------------------------------------------------- the balcony, and gold
def heap(x, y, R, H, p=1.25): return H * max(0, 1 - (math.hypot(x, y) / R) ** p)
def goldpile(c, R, H, n, seed, things=True):
    m = 18; g = random.Random(seed); rings = [(R * f, H * (1 - f ** 1.25)) for f in (1, .85, .66, .45, .24, .08)]
    for (r0, z0), (r1, z1) in zip(rings, rings[1:]):
        for k in range(m): a, b = 6.283 * k / m, 6.283 * (k + 1) / m; w0, w1 = (1 + .07 * math.sin(3 * a + seed), 1 + .07 * math.sin(3 * b + seed)); c.hull([(math.cos(t) * r * w, math.sin(t) * r * w, z - d) for t, w in ((a, w0), (b, w1)) for r, z in ((r0, z0), (r1, z1)) for d in (0, .12)], tone(GOLD2, g.uniform(-6, 12)))
    coins(c, n, 0, 0, R * .98, lambda x, y: heap(x, y, R, H) + .01, seed, .085)
    if things:
        for k in range(max(4, int(R * 2.4))):
            a, d = g.uniform(0, 6.283), R * g.uniform(.25, .85); x, y = d * math.cos(a), d * math.sin(a); z = heap(x, y, R, H); kind = k % 4
            if kind == 0: c.tube([((x, y, z), .10), ((x, y, z + .05), .03), ((x, y, z + .16), .03), ((x + .02, y, z + .20), .10), ((x + .03, y, z + .36), .13)], 7, W(GOLD), flat=False)
            elif kind == 1: c.hull([(x + math.cos(t) * .11, y + math.sin(t) * .11, z + .08) for t in np.linspace(0, 6.283, 7)[:-1]] + [(x, y, z - .02), (x, y, z + .14)], [(0, 7, 40), (31, 6, 44), (21, 6, 38), (37, 6, 50)][k // 4 % 4])
            elif kind == 2: box(c, (x - .20, y - .09, z), (x + .20, y + .09, z + .12), tone(GOLD, 8), turn=g.uniform(0, 180))
            else: ring = [(x + math.cos(t) * .16, y + math.sin(t) * .16, z + .10) for t in np.linspace(0, 6.283, 9)]; [c.tube([(a_, .03), (b_, .03)], 4, GOLD, cap=False) for a_, b_ in zip(ring, ring[1:])]; [c.tube([((p[0], p[1], p[2]), .03), ((p[0], p[1], p[2] + .12), 0)], 4, GOLD) for p in ring[::2]]
    return c
F("hoard_big", "The hoard", "Other people's evenings, all in one place.", ("Take-from",), (7, 7), clip=2, light=(48, 10))(lambda: goldpile(new(130), 3.4, 1.9, 170, 130))
F("hoard_mid", "Gold", "It's warm. Somebody has been lying on it.", ("Take-from",), (4, 4), clip=1, light=(48, 10))(lambda: goldpile(new(131), 1.95, 1.0, 80, 131)); F("hoard_small", "Gold", "A small heap, for a small mood.", ("Take-from",), (2, 2), clip=1, light=(48, 10))(lambda: goldpile(new(132), .95, .5, 36, 132))
F("hoard_show", size=(3, 3), clip=1, light=(48, 10))(lambda: goldpile(new(137), 1.45, .9, 60, 137))
F("hoard_flat", size=(6, 6), clip=0, light=(48, 10))(lambda: goldpile(new(133), 2.95, .32, 130, 133, False))
@F("balustrade", shape=0, clip=1)
def balustrade(): c = new(134); x = -.42; box(c, (x - .13, -.5, 0), (x + .13, .5, .12), W(GOLD3)); box(c, (x - .11, -.5, .70), (x + .11, .5, .80), W(GOLD)); [c.tube([((x, -.38 + .25 * k, .12), .035), ((x, -.38 + .25 * k, .36), .075), ((x, -.38 + .25 * k, .70), .035)], 6, W(GOLD), flat=False) for k in range(4)]; return c
@F("balcony_front", size=(12, 1), clip=2)
def balcony_front():
    c = new(135); q = side(0, .35); box(c, (-6, -.35, -.1), (6, .5, 1.75), W(DRED)); [plate(c, q, [(-5.5 + k + a * .40, z) for a in (-1, 1) for z in (.35, 1.40)], 0, .05, W(RED2)) for k in range(12)]; plate(c, q, [(a * 6.05, z) for a in (-1, 1) for z in (1.58, 1.78)], 0, .18, W(GOLD)); plate(c, q, [(a * 6.05, z) for a in (-1, 1) for z in (0, .18)], 0, .12, W(GOLD)); [claw(c, q, u, .82, .40, out=.05) for u in (-4.5, 0, 4.5)]; [swag(c, (u - 1.4, -.45, 1.62), (u + 1.4, -.45, 1.62), GOLD, .35, .10, 8, True) for u in (-2.25, 2.25)]; bulbs(c, (-5.9, -.56, 1.68), (5.9, -.56, 1.68), 25, .05); return c
@F("throne", "Vermeil's cushion", "Embroidered: 'WORLD'S BEST LANDLORD'. He ordered it himself.", (), (3, 3), clip=1)
def throne(): c = new(136); c.rock((0, 0, .22), (2.7, 2.7, .55), W(RED), n=30, square=.5, rough=.03); [c.ball((a * 1.15, b * 1.15, .22), .14, GOLD, 1) for a in (-1, 1) for b in (-1, 1)]; c.ball((0, 0, .5), .10, GOLD, 1); return c
# ---------------------------------------------------------------- behind the staff doors
@F("safe", "The cashier's safe", "Seven levers, two keys, and a sticker: 'Honk if you love levers'.", ("Crack", "Listen-to"), clip=2, light=(34, 22))
def safe(): c = new(140); box(c, (-.46, -.36, .06), (.46, .46, 1.42), W(IRON_)); box(c, (-.38, -.42, .14), (.38, -.34, 1.34), W(STEEL2)); c.tube([((-.10, -.42, .80), .15), ((-.10, -.50, .80), .13)], 12, W(GOLD)); c.tube([((-.10, -.50, .80), .03), ((-.10, -.54, .80), .03)], 6, BLACK); c.tube([((.18, -.46, .60), .03), ((.18, -.46, .95), .03)], 6, GOLD); [box(c, (-.42, -.44, z), (-.36, -.30, z + .16), GOLD3) for z in (.28, 1.06)]; claw(c, side(0, .42), .14, 1.12, .12); return c
@F("safe_open", "The cashier's safe", "Open. It looks embarrassed.", ("Take-from",), clip=2, light=(44, 14))
def safe_open(): c = new(141); box(c, (-.46, .40, .06), (.46, .46, 1.42), W(IRON_)); [box(c, a, b, W(IRON_)) for a, b in (((-.46, -.36, .06), (-.38, .46, 1.42)), ((.38, -.36, .06), (.46, .46, 1.42)), ((-.46, -.36, .06), (.46, .46, .14)), ((-.46, -.36, 1.34), (.46, .46, 1.42)))]; box(c, (-.38, -.3, .72), (.38, .4, .76), STEEL2); box(c, (-.50, -1.14, .14), (-.42, -.38, 1.34), W(STEEL2)); [c.rock((x, y, z), (.30, .30, .34), W((7, 3, 46)), n=12) for x, y, z in ((-.2, .1, .30), (.16, .05, .30), (0, .15, .92))]; coins(c, 16, 0, -.02, .34, .15, 2, .06); return c
@F("strongbox", "High rollers' strongbox", "For guests who'd rather that their wives didn't know, and their husbands.", ("Crack",), (2, 1), clip=2)
def strongbox(): c = new(142); box(c, (-.9, -.36, 0), (.9, .40, .95), W(WINE)); [box(c, (x - .06, -.40, 0), (x + .06, .44, .98), W(GOLD)) for x in (-.84, 0, .84)]; box(c, (-.92, -.40, .90), (.92, .44, 1.02), W(GOLD)); c.tube([((-.42, -.36, .55), .12), ((-.42, -.44, .55), .10)], 10, W(GOLD)); c.tube([((.42, -.36, .55), .12), ((.42, -.44, .55), .10)], 10, W(GOLD)); return c
@F("strongbox_open", "High rollers' strongbox", "Watches, rings, one glass eye, and somebody's deeds.", ("Take-from",), (2, 1), clip=2)
def strongbox_open(): c = new(143); box(c, (-.9, -.36, 0), (.9, .40, .80), W(WINE)); [box(c, (x - .06, -.40, 0), (x + .06, .44, .84), W(GOLD)) for x in (-.84, 0, .84)]; c.hull([(x, y, z) for x in (-.92, .92) for y, z in ((.40, .84), (.48, .84), (.62, 1.6), (.54, 1.62))], W(WINE)); coins(c, 40, 0, 0, .34, .82, 5, .07); [c.ball((x, y, .90), .08, col, 1) for x, y, col in ((-.6, .1, (0, 7, 40)), (.5, -.1, (31, 6, 44)), (.7, .15, (37, 6, 50)), (-.35, -.1, (21, 6, 38)))]; [c.rock((x, .05, .88), (.28, .2, .18), IVORY, n=8) for x in (-.7, .3)]; return c
@F("artcase", "Glass case", "'The Tear of Something.' The label's been written by somebody who wasn't told.", ("Study",), clip=1, light=(40, 12))
def artcase(): c = new(144); box(c, (-.34, -.34, 0), (.34, .34, .85), W(BLACK)); box(c, (-.38, -.38, .82), (.38, .38, .90), W(GOLD)); c.hull([(0, 0, 1.0), (0, 0, 1.42)] + [(math.cos(t) * .13, math.sin(t) * .13, 1.24) for t in np.linspace(0, 6.283, 7)[:-1]], SKYB); c.add(*[(lambda m: (m.parts.pop()[1],))(c)][0], (37, 2, 90), alpha=0) if False else None; [c.tube([((a * .30, b * .30, .9), .014), ((a * .30, b * .30, 1.6), .014)], 4, GOLD) for a in (-1, 1) for b in (-1, 1)]; box(c, (-.32, -.32, 1.58), (.32, .32, 1.62), W(GOLD)); return c
@F("lockers", size=(2, 1), clip=2, label="Lockers", examine="One of them has a drawing of Mr. Vermeil on it. It isn't kind.", actions=("Search",))
def lockers(): c = new(145); box(c, (-.95, -.1, 0), (.95, .45, 1.8), W(IRON_)); [(box(c, (-.92 + .47 * k, -.14, .06), (-.49 + .47 * k, -.08, 1.74), W(tone(STEEL2, 5 * (k % 2)))), [box(c, (-.84 + .47 * k, -.16, z), (-.57 + .47 * k, -.13, z + .03), BLACK) for z in (1.45, 1.53)], c.ball((-.56 + .47 * k, -.16, .9), .03, GOLD, 1)) for k in range(4)]; return c
@F("bunk", size=(1, 2), clip=1)
def bunk(): c = new(146); [box(c, (-.42, -.92, z), (.42, .92, z + .10), W(IRON_)) for z in (.35, 1.25)]; [box(c, (-.40, -.90, z), (.40, .90, z + .14), W(CREAM)) for z in (.44, 1.34)]; [box(c, (-.42, -.92, z), (.42, .30, z + .17), W(RED2)) for z in (.44, 1.34)]; [c.tube([((a * .42, b * .92, 0), .035), ((a * .42, b * .92, 1.75), .035)], 5, IRON_) for a in (-1, 1) for b in (-1, 1)]; return c
@F("roster", size=(2, 1), clip=1, label="Duty roster", examine="Who walks where tonight. There's a biscuit crumb on Thursday.", actions=("Read",))
def roster(): c = new(147); [box(c, (s * .85 - .05, .1, 0), (s * .85 + .05, .2, 1.9), W(WALNUT)) for s in (-1, 1)]; box(c, (-.9, .06, .75), (.9, .16, 1.85), W(OAK_)); [box(c, (x, .03, z), (x + .32, .06, z + .40), tone(PAPER, 5 * k)) for k, (x, z) in enumerate(((-.8, 1.3), (-.4, 1.35), (.02, 1.28), (.44, 1.34), (-.7, .84), (-.2, .82), (.34, .85)))]; return c
@F("alarmbell", "Alarm bell", "Ring in case of thieves. There's a queue ticket on it.", ("Muffle",), clip=1)
def alarmbell(): c = new(148); box(c, (-.08, .05, 0), (.08, .2, 2.0), W(WALNUT)); box(c, (-.35, .02, 1.6), (.35, .2, 1.7), W(WALNUT)); lathe(c, None, (0, -.12, 1.05), [(.03, .55), (.14, .48), (.18, .2), (.28, 0), (.24, .02)], 10, W(GOLD)); c.tube([((0, -.12, .98), .05), ((0, -.12, 1.2), .02)], 6, IRON_); c.tube([((0, -.12, .98), .01), ((.03, -.16, .5), .012)], 4, RED); return c
@F("desk", size=(2, 1), clip=1, label="Desk", examine="A ledger, a lamp, and a bowl of mints shaped like coins.", actions=("Search",))
def desk(): c = new(149); [box(c, (s * .65 - .25, -.32, 0), (s * .65 + .25, .36, .72), W(WALNUT)) for s in (-1, 1)]; box(c, (-.95, -.40, .72), (.95, .42, .80), W(WALNUT2)); box(c, (-.4, -.22, .80), (.2, .2, .82), RED2); box(c, (-.35, -.18, .82), (.15, .16, .87), W(PAPER)); c.tube([((.62, .1, .8), .10), ((.62, .1, .84), .03), ((.62, .1, 1.1), .02)], 7, GOLD); c.tube([((.62, .1, 1.06), .17), ((.62, .1, 1.22), .10)], 9, (21, 6, 50)); coins(c, 6, -.7, 0, .12, .80, 1, .06); return c
@F("shelf_rec", size=(1, 1), clip=2, label="Archive shelves", examine="Every bet anybody ever made here. He reads them at bedtime.", actions=("Search",))
def shelf_rec(): c = new(150); r = c.rng; box(c, (-.5, .1, 0), (.5, .48, 2.0), W(WALNUT2)); [(box(c, (-.48, -.12, z), (.48, .3, z + .05), W(WALNUT)), [box(c, (x, -.08, z + .05), (x + .10, .2, z + .05 + r.uniform(.24, .34)), tone(r.choice([RED2, (20, 3, 22), (39, 4, 22), PAPER, WALNUT]), r.uniform(-4, 5))) for x in np.arange(-.45, .40, .125)]) for z in (.10, .55, 1.0, 1.45)]; return c
@F("crates", clip=1)
def crates(): c = new(151); [box(c, (x - s, y - s, z), (x + s, y + s, z + 2 * s), lambda n, p: tone(OAK_, 8 * (int(p.z * 9) % 2) - 4), turn=t) for x, y, z, s, t in ((-.08, .02, 0, .30, 6), (.26, -.28, 0, .17, -14), (-.05, .03, .60, .22, 24))]; return c
@F("barrel", clip=1)
def barrel(): c = new(152); c.tube([((0, 0, 0), .27), ((0, 0, .38), .33), ((0, 0, .78), .27)], 10, lambda n, p: tone(OAK_, 7 * (int((math.atan2(p.x, p.y) + 4) * 5) % 2) - 3), flat=True); [c.tube([((0, 0, z), .325), ((0, 0, z + .05), .325)], 10, IRON_, flat=True) for z in (.16, .56)]; return c
@F("stove", "Range", "Eight rings, and all of them are shouting.", ("Cook-at",), clip=1)
def stove(): c = new(153); box(c, (-.48, -.34, 0), (.48, .44, .85), W(IRON_)); box(c, (-.36, -.38, .18), (.36, -.32, .62), W(COAL)); box(c, (-.30, -.40, .26), (.30, -.37, .44), LAMP); box(c, (-.5, -.38, .85), (.5, .46, .91), W(COAL)); c.tube([((-.2, .1, .91), .18), ((-.2, .1, 1.12), .20)], 9, W(STEEL)); c.tube([((-.2, .1, 1.10), .17), ((-.2, .1, 1.13), .17)], 9, (8, 6, 60)); c.tube([((.24, -.02, .91), .15), ((.24, -.02, .97), .17)], 9, W(COAL)); c.tube([((.24, -.18, .95), .02), ((.24, -.5, .99), .02)], 5, WALNUT); return c
@F("sink", clip=1, label="Sink", examine="Forty plates. The dishwasher bet the dishwasher.", actions=("Use",))
def sink(): c = new(154); box(c, (-.48, -.30, 0), (.48, .44, .70), W(CREAM)); box(c, (-.5, -.36, .70), (.5, .46, .78), W(STEEL)); c.tube([((0, .3, .78), .03), ((0, .3, 1.15), .03), ((0, .08, 1.18), .025)], 6, STEEL); [c.tube([((-.24, 0, .78 + .035 * k), .17), ((-.24, 0, .80 + .035 * k), .19)], 10, IVORY if k % 2 else CREAM) for k in range(8)]; return c
@F("counter", clip=1)
def counter(): c = new(155); box(c, (-.5, -.30, 0), (.5, .40, .80), W(OAK_)); box(c, (-.52, -.36, .80), (.52, .44, .88), W(CREAM)); c.rock((-.2, 0, .94), (.3, .22, .16), (5, 5, 40), n=10); box(c, (.10, -.1, .88), (.36, .16, .90), WALNUT); c.hull([(.14, -.05, .91), (.32, .1, .91), (.34, .06, .93), (.16, -.08, .93)], STEEL); return c
@F("chute", "Laundry chute", "It goes down to the alley. It's warm, and it smells of soap.", ("Climb-into",), (2, 1), clip=2)
def chute(): c = new(156); box(c, (-.9, 0, 0), (.9, .48, 1.9), W(CREAM)); box(c, (-.62, -.06, .45), (.62, .06, 1.35), W(STEEL)); box(c, (-.52, -.09, .55), (.52, 0, 1.25), BLACK); c.hull([(x, y, z) for x in (-.6, .6) for y, z in ((-.05, 1.35), (-.40, 1.62), (-.38, 1.66), (-.02, 1.40))], W(STEEL)); [c.rock((x, -.26, .12), (.5, .36, .3), tone(col, 0), n=10) for x, col in ((-.55, IVORY), (.0, RED2), (.5, CREAM))]; return c
@F("tub", size=(2, 1), clip=1)
def tub(): c = new(157); c.tube([((-.42, 0, 0), .36), ((-.42, 0, .55), .44)], 11, W(OAK_)); c.tube([((-.42, 0, .50), .40), ((-.42, 0, .56), .38)], 11, IVORY); [c.ball((-.42 + x, y, .58), .10, IVORY, 1) for x, y in ((-.15, .1), (.12, -.1), (.05, .18))]; [beam(c, (.5, y, 0), (.5, y, 1.3), .05, W(OAK_)) for y in (-.4, .4)]; c.tube([((.5, -.4, 1.25), .015), ((.5, .4, 1.25), .015)], 4, CREAM); [c.hull([(.48, y - .14, 1.25), (.52, y + .14, 1.25), (.52, y - .16, .55), (.48, y + .16, .55)], col) for y, col in ((-.2, IVORY), (.18, RED))]; return c
@F("drain", "Drain", "A grating, and a very long way off, the sea.", ("Climb-down",), (2, 2), clip=1)
def drain(): c = new(158); pts = oval(.9, .9, 18); disc(c, pts, 0, .10, W(IRON_)); disc(c, [(x * .82, y * .82) for x, y in pts], .10, .11, BLACK); [box(c, (-.75 * math.cos(math.asin(min(1, abs(x) / .8))), x - .03, .11), (.75 * math.cos(math.asin(min(1, abs(x) / .8))), x + .03, .15), W(STEEL2)) for x in (-.6, -.36, -.12, .12, .36, .6)]; return c
@F("boiler", "Boiler", "It heats the towels, the soup and the wards. In that order.", ("Meddle-with",), (2, 2), clip=2)
def boiler(): c = new(159); c.tube([((0, .05, 0), .80), ((0, .05, .2), .86), ((0, .05, 1.7), .86), ((0, .05, 2.05), .4)], 14, lambda n, p: tone((4, 5, 32), 6 * (int(p.z * 3) % 2))); [c.tube([((0, .05, z), .89), ((0, .05, z + .07), .89)], 14, GOLD3) for z in (.35, 1.0, 1.6)]; box(c, (-.3, -.92, .35), (.3, -.7, .85), W(COAL)); box(c, (-.22, -.95, .43), (.22, -.9, .75), LAMP); c.tube([((.35, -.80, 1.3), .13), ((.35, -.90, 1.3), .12)], 10, IVORY); box(c, (.345, -.92, 1.3), (.36, -.90, 1.40), RED); c.tube([((-.4, 0, 1.9), .10), ((-.4, 0, 2.6), .10)], 7, W(GOLD3)); return c
@F("fusebox", "Ward box", "Switches for every light and ward in the house. None of them is labelled. One says 'not this one'.", ("Switch",), clip=1)
def fusebox(): c = new(160); box(c, (-.42, .1, .5), (.42, .4, 1.7), W(IRON_)); [box(c, (-.34 + .24 * i, .04, .66 + .32 * j), (-.18 + .24 * i, .11, .84 + .32 * j), W(BRASS)) for i in range(3) for j in range(3)]; [c.tube([((-.26 + .24 * i, .04, .75 + .32 * j), .02), ((-.26 + .24 * i, -.06, .82 + .32 * j - .12 * ((i + j) % 2)), .025)], 5, RED if i == j == 1 else IVORY) for i in range(3) for j in range(3)]; c.tube([((0, .25, 0), .05), ((0, .25, .5), .05)], 6, GOLD3); return c
@F("mirror", clip=1)
def mirror(): c = new(161); box(c, (-.45, -.18, 0), (.45, .30, .72), W(IVORY)); disc(c, [], 0, 0, IVORY) if False else None; c.hull([(x, y, z) for x, z in [(math.sin(t) * .36, 1.25 + math.cos(t) * .46) for t in np.linspace(0, 6.283, 15)[:-1]] for y in (.18, .28)], W(GOLD)); c.hull([(x, y, z) for x, z in [(math.sin(t) * .29, 1.25 + math.cos(t) * .39) for t in np.linspace(0, 6.283, 15)[:-1]] for y in (.15, .2)], (37, 2, 84)); [c.ball((math.sin(t) * .38, .14, 1.25 + math.cos(t) * .48), .04, BULB, 1) for t in np.linspace(-2, 2, 9)]; [c.tube([((x, -.02, .72), .04), ((x, -.02, .86), .03)], 6, col) for x, col in ((-.25, PINK), (.1, RED), (.28, GOLD))]; return c
@F("costumes", size=(2, 1), clip=1, label="Costume rail", examine="Sequins, feathers, half a horse.", actions=("Search",))
def costumes(): c = new(162); [c.tube([((s * .85, 0, 0), .04), ((s * .85, 0, 1.6), .03)], 6, GOLD2) for s in (-1, 1)]; c.tube([((-.85, 0, 1.6), .03), ((.85, 0, 1.6), .03)], 6, GOLD2); [c.hull([(-.70 + .28 * k + a, b, z) for a, b, z in ((-.03, -.2, 1.48), (.05, .2, 1.48), (-.06, -.28, .5), (.08, .28, .46), (0, 0, 1.58))], W(col)) for k, col in enumerate((PINK, GOLD, TEAL, RED, IVORY, (49, 5, 40)))]; c.ball((.72, 0, 1.74), .13, W((6, 3, 40)), 1); return c

@F("tube", label="Speaking tube", examine="A golden horn on a pipe that goes up to the balcony. It's been polished by a great deal of breath.", actions=("Speak-into",), clip=1, light=(50, 8))
def tube_(): c = new(149); lathe(c, None, (0, 0, 0), [(.30, 0), (.26, .08), (.10, .14)], 10, W(WALNUT)); c.tube([((0, 0, .1), .05), ((0, 0, 1.1), .045), ((0, -.12, 1.30), .06), ((0, -.34, 1.42), .13), ((0, -.44, 1.46), .22)], 10, W(GOLD)); c.tube([((0, -.442, 1.462), .19), ((0, -.448, 1.465), .19)], 10, BLACK); c.tube([((0, .02, .7), .04), ((0, .25, .9), .04), ((0, .3, 2.4), .035)], 7, W(GOLD3)); return c
