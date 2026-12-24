"""The square of Yulemourne and everything that stands about in its streets (runs inside Blender)."""
from yhouse import *
def lantern(c, at, s=1.0, dark=False, hang=.12):
    """An iron storm lantern hanging from `at`; at midnight there is something else in it."""
    x, y, z = at; z -= hang + .36 * s; c.tube([((x, y, z + .36 * s), .012), ((x, y, z + .36 * s + hang), .012)], 4, IRON); c.tube([((x, y, z), .11 * s), ((x, y, z + .04 * s), .12 * s)], 6, IRON, flat=True)
    c.tube([((x, y, z + .05 * s), .080 * s), ((x, y, z + .14 * s), .100 * s), ((x, y, z + .24 * s), .075 * s)], 6, FLAME if not dark else (36, 3, 8), flat=True); [c.tube([((x + S_(a) * .11 * s, y + C_(a) * .11 * s, z + .03 * s), .011 * s), ((x + S_(a) * .09 * s, y + C_(a) * .09 * s, z + .26 * s), .011 * s)], 3, IRON) for a in (30, 150, 270)]
    c.tube([((x, y, z + .25 * s), .14 * s), ((x, y, z + .37 * s), .02 * s)], 6, IRON, flat=True); cap(c, x, y, z + .29 * s, .22 * s, .22 * s, .09 * s, 3)
@lit("lamp", clip=1, low=False, light=(30, 14))
def lamp(dark):
    c = new(101); c.tube([((0, 0, 0), .20), ((0, 0, .16), .17)], 7, W(ROCK), flat=True); beam(c, (0, 0, .1), (0, 0, 2.45), .13, W(LOG2)); beam(c, (0, .02, 2.36), (0, -.62, 2.44), .09, W(LOG2)); beam(c, (0, 0, 1.9), (0, -.40, 2.38), .06, W(LOG2)); lantern(c, (0, -.54, 2.40), 1.35, dark); cap(c, 0, 0, 2.43, .26, .26, .15, 4); drift(c, .05, .05, .8, .7, .14, 6)
    if not dark: [lock(c, None, (S_(a) * .07, C_(a) * .07, z), (S_(a), C_(a), .2), .2, .11, tone(P2, 5 * (k % 2)), fall=(C_(a), -S_(a), .5), back=True) for k in range(16) for a, z in [(50 * k, .5 + .09 * k)]]; [lock(c, None, (k * .03, -.08, 1.86), (0, -1, .1), .34, .10, RED, fall=(k * .4, -.1, -1), back=True) for k in (-1, 1)]
    else: [c.tube([((0, -.18 - .12 * k, 2.36), .006), ((0, -.18 - .12 * k, 2.05 - .08 * k), .006)], 3, ROPE) and doll(c, (0, -.18 - .12 * k, 2.02 - .08 * k), .30, k) for k in range(2)]
    return c
def doll(c, at, s, seed=1, col=None):
    """A little hanging figure of rags."""
    x, y, z = at; col = col or [(1, 4, 20), (36, 2, 26), (7, 2, 34)][seed % 3]; c.ball((x, y, z - .10 * s), .13 * s, (7, 2, 52), 1, flat=False); c.tube([((x, y, z - .2 * s), .08 * s), ((x, y, z - .62 * s), .17 * s)], 5, col, flat=True); [c.tube([((x + k * .06 * s, y, z - .28 * s), .04 * s), ((x + k * .24 * s, y, z - .52 * s), .035 * s)], 4, col) for k in (-1, 1)]; [c.tube([((x + k * .07 * s, y, z - .60 * s), .04 * s), ((x + k * .08 * s, y, z - .88 * s), .035 * s)], 4, (7, 2, 40)) for k in (-1, 1)]; [c.ball((x + k * .05 * s, y - .12 * s, z - .09 * s), .025 * s, BLACK, 1) for k in (-1, 1)]
def bauble(c, p, r, col): c.ball(tuple(p), r, col, 1, flat=False); c.tube([(tuple(A(*p) + A(0, 0, r * .9)), r * .3), (tuple(A(*p) + A(0, 0, r * 1.4)), r * .25)], 4, GOLD_)
@lit("great_tree", size=(7, 7), low=False, label="The Long Tree", examine="They light it every year. Nobody remembers cutting it down.", light=(30, 18), dim=dict(examine="Every toy on it has a name tied round its neck."))
def great_tree(dark):
    c = new(110); g = c.rng; h = 13.0; c.tube([((0, 0, -.3), .85), ((0, 0, 1.2), .60), ((.05, 0, h * .55), .36), ((0, .05, h * .97), .06)], 9, W(BARK, 7), flat=True); [c.tube([((S_(a) * .4, C_(a) * .4, .8), .34), ((S_(a) * 1.3, C_(a) * 1.3, .22), .26), ((S_(a) * 2.2, C_(a) * 2.2, -.1), .08)], 6, W(BARK, 7), flat=True) for a in range(10, 370, 51)]
    rows = 9
    for i in range(rows):
        t = i / rows; R, z = 3.7 * (1 - t) ** .86 + .25, 1.9 + (h - 2.6) * t; n = max(6, 17 - round(1.4 * i))
        if not dark:
            c.tube([((0, 0, z - .1), R * .70), ((0, 0, z + h / rows * 1.25), R * .15)], 10, tone(P3, -2), flat=True)
            for k in range(n):
                a = 360 * (k + .5 * (i % 2)) / n + g.uniform(-4, 4); d = (S_(a), C_(a), .5); q = [P1, P2, P3][(k + i) % 3]; l = R * .98 * g.uniform(.88, 1.12)
                lock(c, None, (S_(a) * R * .30, C_(a) * R * .30, z + .75 * (1 - t) + .25), d, l, 1.45 * (1 - t * .62), (lambda q: lambda n_, p: tone(SNOW if n_.z > .72 else q, round(grain(p, .3) * 4)) if math.hypot(p.x, p.y) > R * .62 else q)(tone(q, g.uniform(-3, 5))), fall=(S_(a), C_(a), -.50), lift=.05)
                e = A(S_(a) * R * 1.02, C_(a) * R * 1.02, z + .02 - .10 * (1 - t)); kind = (k + i * 2) % 4
                if kind == 0: c.tube([(tuple(e), .035), (tuple(e + A(0, 0, .22)), .03)], 4, (8, 1, 84)); c.tube([(tuple(e + A(0, 0, .22)), .03), (tuple(e + A(0, 0, .32)), .075), (tuple(e + A(0, 0, .52)), 0)], 5, FLAME)
                elif kind == 2: bauble(c, e + A(0, 0, -.16), .15 * (1.1 - t * .4), [RED, GOLD_, (1, 6, 36), (36, 3, 60)][(k // 4 + i) % 4])
        else:
            for k in range(max(4, n // 2)):
                a = 360 * (k + .5 * (i % 2)) / max(4, n // 2) + g.uniform(-9, 9); l = R * g.uniform(.75, 1.1); p = [A(0, 0, z + .3), A(S_(a) * l * .5, C_(a) * l * .5, z + .55), A(S_(a) * l, C_(a) * l, z + .1 - .2 * (1 - t)), A(S_(a + 6) * l * 1.12, C_(a + 6) * l * 1.12, z + .4)]; c.tube([(tuple(q), r) for q, r in zip(p, (.16 * (1.1 - t), .11 * (1.1 - t), .06, 0))], 5, snowy(BARK, .7), flat=True)
                for u, s in ((.45, 1), (.75, -1)): m = p[1] * (1 - u) + p[2] * u; c.tube([(tuple(m), .035), (tuple(m + A(S_(a + s * 62) * l * .3, C_(a + s * 62) * l * .3, .25)), 0)], 4, BARK)
                if (k + i) % 2 == 0: m = p[2] * .85; m[2] = p[2][2] + .05; q = g.uniform(.3, .8); c.tube([(tuple(m), .010), (tuple(m - A(0, 0, q)), .010)], 3, ROPE); doll(c, tuple(m - A(0, 0, q)), g.uniform(.6, .9), k + i)
    top = A(0, .05, h + .15)
    if not dark: [c.hull([tuple(top + A(S_(a) * .85, 0, C_(a) * .85)), tuple(top + A(S_(a + 36) * .30, 0, C_(a + 36) * .30)), tuple(top + A(S_(a - 36) * .30, 0, C_(a - 36) * .30)), tuple(top + A(0, -.16, 0)), tuple(top + A(0, .16, 0))], (8, 7, 92), flat=True) for a in range(0, 360, 72)]
    else: [c.tube([(tuple(top + A(S_(a) * .4, C_(a) * .4, -.4)), .03), (tuple(top + A(S_(a) * .5, C_(a) * .5, 0)), .03), (tuple(top + A(0, 0, .55)), .02)], 4, IRON) for a in range(0, 360, 60)]; skull(c, None, tuple(top), .26, BONE, (0, -1, 0))
    drift(c, 0, 0, 5.6, 5.6, .32, 9); [box(c, (x - .28, y - .24, .1), (x + .28, y + .24, .62), [RED, (18, 4, 24), (37, 4, 30), GOLD_][k % 4] if not dark else (6, 1, 18), turn=33 * k) and (dark or [box(c, (x - .30, y - .05, .1), (x + .30, y + .05, .64), GOLD_, turn=33 * k, about=(x, y, .3))]) for k, (x, y) in enumerate(((-1.7, -1.8), (-1.0, -2.3), (1.4, -2.1), (2.1, -1.2), (.4, -2.6)))]; return c
def garland_(dark, w=5):
    c = new(112); r = c.rng; e = w / 2 - .2; [beam(c, (s * e, 0, 0), (s * e, 0, 3.1), .15, W(LOG2)) and cap(c, s * e, 0, 3.08, .3, .3, .15, 5 + s) for s in (-1, 1)]; at = lambda t: (e * t, 0, 2.95 - .55 * (1 - t * t)); ts = np.linspace(-1, 1, 13)
    if not dark: [lock(c, None, tuple(A(*at(t)) + A(0, 0, 0)), (0, k, .2), .24, .17, tone(P2, r.uniform(-4, 6)), fall=(.3 * k, k * .5, -1), back=True) for t in np.linspace(-.98, .98, 26) for k in (-1, 1)]
    else: c.tube([(at(t), .035) for t in ts], 4, ROPE)
    for j, t in enumerate(np.linspace(-.82, .82, 6)):
        p = A(*at(t))
        if dark: c.tube([(tuple(p), .008), (tuple(p - A(0, 0, .25)), .008)], 3, ROPE); doll(c, tuple(p - A(0, 0, .22)), .55, j) if j % 2 else [c.hull([tuple(p + A(q * .07 + x, y, -.30 + z)) for x in (-.035, .035) for y, z in ((-.12, -.08), (.08, -.08), (.08, .10), (.02, .10), (-.12, -.02))], (5, 2, 22)) for q in (-1, 1)]
        else: lantern(c, tuple(p + A(0, 0, -.02)), .85, False, .10)
    return c
lit("garland", size=(5, 1), clip=0, low=False, light=(30, 14))(garland_)

# ---------------------------------------------------------------- the market
def stall(goods, cloth, seed, name, say, real):
    def make(dark):
        c = new(seed); r = c.rng; wood = W(LOG2); [beam(c, (x, y, 0), (x, y, 2.15 if y < 0 else 2.55), .12, wood) for x in (-1.35, 1.35) for y in (-.62, .72)]; box(c, (-1.42, -.66, .62), (1.42, .22, .74), wood); [box(c, (-1.36 + .39 * k, -.60, .02), (-1.0 + .39 * k, -.54, .62), tone(LOG2, r.uniform(-5, 6))) for k in range(7)]
        n = 8
        for k in range(n): x0, x1 = -1.6 + 3.2 * k / n, -1.6 + 3.2 * (k + 1) / n; col = (cloth if k % 2 else (8, 1, 78)) if not dark else tone(GREYW, -10 * (k % 2)); c.hull([(x, y, z + e) for x in (x0, x1) for y, z in ((-1.02, 2.02 - (.10 if dark and k in (2, 5) else 0)), (.9, 2.62)) for e in (0, .03)], col, flat=True); (not dark or k % 3) and c.hull([(x, -1.02 - e, z) for x in (x0, x1) for e in (0, .02) for z in (2.03, 1.86)] + [((x0 + x1) / 2, -1.02, 1.74)], col, flat=True)
        cap(c, -.75, .1, 2.33, 1.4, 1.5, .20, seed); cap(c, .8, .3, 2.40, 1.3, 1.1, .16, seed + 1); icicles(c, (-1.6, -1.04, 2.0), (1.6, -1.04, 2.0), 7, .3, seed); lantern(c, (-1.05, -.72, 2.12), 1.0, dark); lantern(c, (1.05, -.72, 2.12), 1.0, dark); goods(c, dark, r); return c
    lit(name, size=(3, 2), clip=1, low=False, label=say[0], examine=say[1], actions=("Trade",), light=(28, 16), dim=dict(examine=real))(make)
def toy_goods(c, dark, r):
    for k in range(6):
        x = -1.15 + .45 * k; y = -.35 + .2 * (k % 2)
        if dark: c.tube([((x, y, .74), .05), ((x + .02, y, .98), .045)], 5, (6, 2, 48), flat=False); [c.tube([((x + e, y, .96), .014), ((x + e * 1.6, y - .03, 1.08), .006)], 3, (6, 2, 44)) for e in (-.03, 0, .03)] if k % 2 else skull(c, None, (x, y, .86), .09, BONE)
        elif k % 3 == 0: [c.tube([((x, y, a), q), ((x, y, b), q * .95)], 7, col, flat=True) for a, b, q, col in ((.74, .98, .085, RED), (.98, 1.14, .07, (6, 3, 66)), (1.14, 1.30, .08, BLACK))]
        elif k % 3 == 1: box(c, (x - .12, y - .12, .74), (x + .12, y + .12, .96), [(37, 4, 36), GOLD_][k % 2], turn=20 * k); box(c, (x - .08, y - .08, .96), (x + .08, y + .08, 1.12), RED, turn=50)
        else: c.tube([((x - .16, y, 1.0), .07), ((x + .14, y, 1.0), .08)], 6, (4, 3, 34)); [c.tube([((x + a, y + b, .76), .02), ((x + a, y + b, 1.0), .025)], 3, (4, 3, 28)) for a in (-.11, .11) for b in (-.05, .05)]; c.tube([((x - .15, y, 1.03), .045), ((x - .25, y, 1.2), .035), ((x - .33, y, 1.14), .02)], 5, (4, 3, 34))
def bread_goods(c, dark, r):
    for k in range(9): x, y = -1.15 + .30 * k, -.40 + .28 * (k % 2); col = [(6, 4, 44), (5, 4, 36), (7, 4, 54)][k % 3] if not dark else [(38, 1, 22), (17, 2, 26), (6, 1, 18)][k % 3]; c.rock((x, y, .82), (.30, .22, .17), tone(col, r.uniform(-4, 4)), turn=(0, 0, 40 * k), n=10); not dark and [c.hull([(x + e, y + q, .905) for e in (-.02 + .06 * j, .01 + .06 * j) for q in (-.06, .06)] + [(x, y, .86)], (7, 3, 64)) for j in (-1, 0, 1)]
    if not dark: g = (5, 4, 32); [c.tube([((x, .05, .76 + .27 * j), .13 - .03 * j), ((x, .05, .80 + .27 * j), .13 - .03 * j)], 7, g) and None for x in (.9,) for j in (0,)]; [c.hull([(.95 + a, .02, 1.12 + b) for a, b in ((-.22, 0), (.22, 0), (0, .24))] + [(.95 + a, .32, 1.12 + b) for a, b in ((-.22, 0), (.22, 0), (0, .24))], (8, 0, 92)), box(c, (.77, .03, .78), (1.13, .30, 1.13), g)]
def fur_goods(c, dark, r):
    for k in range(5): x = -1.1 + .55 * k; col = [(5, 2, 30), (38, 1, 50), (4, 4, 26), (8, 1, 66), (5, 1, 16)][k] if not dark else (6, 2, 40 + 3 * k); c.tube([((x, .55, 2.35), .02), ((x, .52, 2.1), .11), ((x + .02, .52, 1.5), .17), ((x, .50, 1.15), .06)], 6, W(col, 7), flat=False); k % 2 == 0 and c.rock((x, -.3, .80), (.5, .42, .15), W(col, 6), n=9)
def candle_goods(c, dark, r): [candle(c, None, (-1.2 + .22 * k, -.45 + .24 * (k % 3), .74), .12 + .07 * ((k * 5) % 4), .035, not dark) for k in range(12)]; [c.tube([((x, .1, .74), .10), ((x, .1, .98), .12)], 7, W(LOG2)) for x in (-1.1, 1.1)]
stall(toy_goods, RED, 121, "stall_toys", ("Toy stall", "Everything on it is looking at you."), "They were always looking at you."); stall(bread_goods, (6, 4, 34), 122, "stall_bread", ("Baker's stall", "Warm bread, in this weather. You could cry."), "Forty years old, by the feel of it."); stall(fur_goods, (18, 4, 22), 123, "stall_furs", ("Fur stall", "Mittens, cloaks and hats for people who go outside."), "You decide not to work out what animal that was."); stall(candle_goods, (37, 4, 30), 124, "stall_candles", ("Candle stall", "One for the window, one for the grave."), "Nobody has lit these for a long time.")

# ---------------------------------------------------------------- landmarks and street furniture
@lit("giver", size=(3, 3), clip=2, low=False, label="The Giver", examine="A kind old man with a sack, carved from one trunk. He is thinner than you would expect.", actions=("Read",), dim=dict(examine="Somebody carved him from memory."))
def giver(dark):
    """The statue in the square: from the front a kind old man, from the side something with antlers."""
    c = new(130); stones(c, 0, 0, 0, 0, 0, .1, ROCK) if False else [box(c, (-1.2 + .15 * k, -1.2 + .15 * k, .30 * k), (1.2 - .15 * k, 1.2 - .15 * k, .30 * (k + 1)), W(tone(ROCK, 5 * k)), rough=.02) for k in range(3)]; wood = lambda n, p: tone(SNOW, -4) if n.z > .8 else tone(LOG2, 8 * (int((math.atan2(p.x, p.y) + 4) * 7) % 2) - 3 + round(grain(p, .6) * 4)); z = .9
    c.tube([((0, 0, z), .78), ((0, .02, z + 1.2), .56), ((0, .05, z + 2.3), .44), ((0, 0, z + 2.75), .26)], 11, wood, flat=False); c.rock((0, -.05, z + 3.05), (.52, .56, .62), wood, n=14); c.tube([((0, .05, z + 2.75), .46), ((0, .05, z + 3.2), .42), ((0, .16, z + 3.65), .22), ((.05, .35, z + 3.95), 0)], 9, wood, flat=False); [lock(c, None, (x, -.30, z + 2.95), (0, -1, 0), 1.2 - abs(x), .24, tone(GREYW, 9 * (k % 2)), fall=(x * .3, -.15, -1), lift=.1, back=True) for k, x in enumerate((-.18, -.09, 0, .09, .18))]
    c.tube([((.36, -.05, z + 2.2), .20), ((.72, -.35, z + 1.6), .16), ((.62, -.80, z + 1.75), .12)], 7, wood); c.tube([((-.36, 0, z + 2.2), .20), ((-.70, .05, z + 2.0), .16), ((-.55, .35, z + 2.5), .12)], 7, wood); c.rock((-.35, .72, z + 1.75), (1.15, .95, 1.5), wood, n=16); c.ball((.60, -.86, z + 1.95), .20, RED if not dark else BONE, 1)
    if not dark: [c.ball((s * .10, -.31, z + 3.12), .035, GOLD_, 1) for s in (-1, 1)]; wreath(c, (0, -1.22, .55), .3)
    else: [c.ball((s * .10, -.31, z + 3.12), .05, (0, 7, 50), 1) for s in (-1, 1)]; [antler(c, (s * .20, .10, z + 3.45), s, 1.3, LOG2) for s in (-1, 1)]; [c.tube([((-.35 + S_(a) * .5, .72 + C_(a) * .4, z + 1.7 + .3 * k), .05), ((-.35 + S_(a) * .72, .72 + C_(a) * .6, z + 1.75 + .3 * k), .04)], 4, (7, 2, 44)) for k, a in enumerate((190, 260, 40))]
    return c
def antler(c, at, s, big=1.0, col=(6, 2, 46), bone=None, spread=1.0):
    """A stag's antler; s is the side it grows to."""
    p = A(*at); q = lambda x, y, z: tuple(p + A(s * x * spread, y, z) * big); path = [(q(0, 0, 0), .070 * big), (q(.20, .05, .30), .060 * big), (q(.46, .08, .58), .050 * big), (q(.60, .02, .95), .040 * big), (q(.50, -.06, 1.35), 0)]; k = dict(bone=bone) if bone else {}
    c.tube(path, 5, W(col, 6), flat=False, **k); [c.tube([(q(*a), r * big), (q(*b), r * .7 * big), (q(*e), 0)], 4, W(col, 6), flat=False, **k) for a, b, e, r in (((.10, .02, .16), (.10, -.22, .26), (.16, -.40, .46), .045), ((.34, .06, .44), (.34, -.16, .66), (.42, -.26, .92), .04), ((.50, .06, .66), (.76, .04, .80), (.88, .0, 1.10), .04), ((.59, .02, .92), (.80, .02, 1.12), (.82, -.04, 1.38), .032))]
@piece("arch", size=(5, 1), clip=0, low=False, label="Village gate", examine="'YULEMOURNE. ALL GOOD PEOPLE WELCOME.' The word 'good' is newer than the others.")
def arch():
    c = new(131); [beam(c, (s * 2.1, 0, 0), (s * 2.0, 0, 3.9), .42, W(LOG)) for s in (-1, 1)]; beam(c, (-2.7, 0, 3.55), (2.7, 0, 3.55), .34, W(LOG2)); box(c, (-1.55, -.22, 2.75), (1.55, -.12, 3.32), W(LOG2)); [c.hull([(-1.35 + .28 * k + a, -.24, 3.04 + b) for a, b in ((-.02, -.16), (.02, -.16), (-.02, .16), (.02, .16))] + [(-1.35 + .28 * k + .07 * (1 if k % 2 else -1), -.24, 3.04 + .1 * (1 if k % 3 else -1)), (-1.35 + .28 * k, -.2, 3.04)], GOLD_) for k in range(11)]
    [antler(c, (s * .25, 0, 3.7), s, 1.35) for s in (-1, 1)]; skull(c, None, (0, -.12, 3.85), .28, BONE); [cap(c, x, 0, 3.70, 1.5, .5, .20, 7 + k) for k, x in enumerate((-1.8, 1.8))]; icicles(c, (-2.5, -.15, 3.40), (2.5, -.15, 3.40), 12, .5, 4); [drift(c, s * 2.1, 0, 1.2, 1.0, .35, 8 + s) for s in (-1, 1)]; [lantern(c, (s * 1.85, -.25, 3.38), 1.5, False, .2) for s in (-1, 1)]; return c
@piece("well", size=(2, 2), clip=1, label="Frozen well", examine="There is a bucket frozen in it, and a mitten in the bucket.")
def well():
    c = new(132); [box(c, (S_(a) * .66 - .24, C_(a) * .66 - .15, .22 * k), (S_(a) * .66 + .24, C_(a) * .66 + .15, .21 + .22 * k), tone(ROCK2, c.rng.uniform(-9, 5)), turn=-a, about=(S_(a) * .66, C_(a) * .66, .1), rough=.012) for k in range(3) for a in range(15 * (k % 2), 360, 45)]; c.tube([((0, 0, .38), .56), ((0, 0, .42), .56)], 10, ICE, flat=True); [beam(c, (s * .72, 0, .3), (s * .72, 0, 1.8), .11, W(LOG2)) for s in (-1, 1)]; [c.hull([(x, s * y, z) for x in (-1.0, 1.0) for y, z in ((.72, 1.62), (.70, 1.80), (0, 2.12), (0, 2.34))], white, flat=False) for s in (-1, 1)]; c.tube([((-.7, 0, 1.45), .08), ((.7, 0, 1.45), .08)], 6, W(LOG)); [icicles(c, (-.95, s * .72, 1.64), (.95, s * .72, 1.64), 6, .3, 5 + s) for s in (-1, 1)]; [cap(c, S_(a) * .68, C_(a) * .68, .64, .55, .32, .12, a, -a) for a in range(0, 360, 60)]; return c
@lit("snowman", clip=1, label="Snowman", examine="It has a hat, a scarf and somebody's buttons.", dim=dict(examine="It was over there a moment ago."))
def snowman(dark):
    c = new(133); [c.ball((0, 0, z), r, white, 2, flat=False) for z, r in ((.38, .46), (.98, .34), (1.42, .25))]; c.tube([((0, -.22, 1.42), .045), ((0, -.55, 1.38), 0)], 5, (5, 6, 48)); [c.ball((s * .09, -.22, 1.50), .032 if not dark else .05, BLACK, 1) for s in (-1, 1)]; [c.ball((0, -.33 - .02 * k, 1.08 - .16 * k), .03, BLACK, 1) for k in range(3)]; lathe(c, None, (0, .02, 1.60), [(.0, .32), (.17, .32), (.18, .03), (.31, .0), (.31, -.03)], 11, W(BLACK, 3)); hoop(c, None, 1.66, .185, .185, .06, RED, thick=.01); hoop(c, None, 1.22, .24, .24, .11, RED, thick=.03); [c.tube([((s * .3, 0, 1.05), .025), ((s * .62, -.08, 1.28), .02), ((s * .80, -.12, 1.42), 0)], 4, BARK) for s in (-1, 1)]
    if dark: c.hull([(a, -.245, 1.33 + b) for a, b in ((-.13, .03), (.13, .03), (-.09, -.06), (.09, -.06))] + [(0, -.20, 1.32)], BLOOD); [c.tube([((x, -.25, 1.36), .015), ((x, -.262, 1.29), 0)], 3, ICE) for x in (-.08, -.03, .03, .08)]
    return c
@piece("sled", size=(1, 2), clip=1, label="Sled", examine="Child-sized. The rope has been cut, not untied.")
def sled(): c = new(134); [c.tube([((s * .24, -.75, .28), .03), ((s * .24, -.85, .12), .035), ((s * .24, -.6, .04), .035), ((s * .24, .75, .04), .035)], 4, W(RED)) for s in (-1, 1)]; [box(c, (-.32, -.6 + .27 * k, .20), (.32, -.38 + .27 * k, .25), W(LOG2)) for k in range(5)]; [beam(c, (s * .24, y, .04), (s * .24, y, .2), .05, LOG) for s in (-1, 1) for y in (-.5, .5)]; cap(c, .05, .2, .24, .5, .8, .12, 5); return c
@piece("barrel", clip=1)
def barrel(): c = new(135); c.tube([((0, 0, 0), .27), ((0, 0, .38), .33), ((0, 0, .78), .27)], 10, lambda n, p: tone(LOG2, 7 * (int((math.atan2(p.x, p.y) + 4) * 5) % 2) - 3), flat=True); [c.tube([((0, 0, z), .325), ((0, 0, z + .05), .325)], 10, IRON, flat=True) for z in (.16, .56)]; cap(c, 0, 0, .77, .56, .56, .16, 6); return c
@piece("crates", clip=1)
def crates(): c = new(136); [box(c, (x - s, y - s, z), (x + s, y + s, z + 2 * s), lambda n, p: tone(LOG2, 8 * (int(p.z * 9) % 2) - 4), turn=t) for x, y, z, s, t in ((-.08, .02, 0, .30, 6), (.26, -.28, 0, .17, -14), (-.05, .03, .60, .22, 24))]; cap(c, -.05, .03, 1.03, .46, .46, .13, 6, 24); cap(c, .26, -.28, .33, .36, .36, .10, 7); return c
@piece("woodpile", size=(2, 1), clip=1, label="Woodpile", examine="Enough for forty winters. They have used one night's worth.")
def woodpile(): c = new(137); r = c.rng; [c.tube([((x, -.36, z), .125), ((x, .36, z), .125)], 7, lambda n, p, q=r.uniform(-6, 6): tone((6, 3, 48), q) if abs(n.y) > .8 else tone(BARK, q + 3), flat=True) for k in range(4) for j in range(7 - k) for x, z in [(-.78 + .26 * j + .13 * k, .13 + .22 * k)]]; cap(c, 0, 0, .90, 1.3, .8, .18, 8); [beam(c, (s * .95, 0, 0), (s * .95, 0, 1.0), .08, W(LOG)) for s in (-1, 1)]; return c
@piece("signpost", clip=1, label="Signpost", examine="One of the arms has been sawn off.", actions=("Read",))
def signpost(): c = new(138); beam(c, (0, 0, 0), (0, 0, 2.1), .13, W(LOG2)); [c.hull([(d * a, -.05 + e, z + b) for e in (-.03, .03) for a, b in ((.05, -.10), (.05, .10), (.72, -.10), (.72, .10), (.88, 0))], W(GREYW)) and cap(c, d * .45, -.05, z + .10, .7, .12, .08, 5) for d, z in ((1, 1.75), (-1, 1.45))]; beam(c, (.05, -.04, 1.12), (.24, -.04, 1.12), .11, W(LOG)); cap(c, 0, 0, 2.08, .26, .26, .16, 6); drift(c, 0, 0, .7, .7, .12, 5); return c
@lit("listboard", size=(2, 1), clip=1, label="Village board", examine="Neat handwriting. Everybody's neat handwriting.", actions=("Read",))
def listboard(dark):
    c = new(139); [beam(c, (s * .82, 0, 0), (s * .82, 0, 2.0), .13, W(LOG2)) for s in (-1, 1)]; box(c, (-.86, -.05, .75), (.86, .05, 1.80), W(LOG2)); [c.hull([(s * a, y, z) for y in (-.35, .30) for a, z in ((1.05, 1.92), (1.05, 2.05), (0, 2.28), (0, 2.42))], white, flat=False) for s in (-1, 1)]
    if not dark: [c.hull([(x + a, -.065, z + b) for a, b in ((-w, -h), (w, -h), (-w, h), (w, h))] + [(x, -.05, z)], tone((8, 1, 86), -6 * k)) for k, (x, z, w, h) in enumerate(((-.52, 1.32, .22, .30), (.02, 1.40, .20, .22), (.52, 1.25, .24, .32)))]; wreath(c, (0, -.10, 1.86), .15)
    else: c.hull([(a, -.07, z) for a, z in ((-.62, 1.74), (.62, 1.74), (-.60, .30), (.58, .22))] + [(0, -.05, 1.2)], (7, 2, 56)); [box(c, (-.50, -.085, 1.62 - .10 * k), (-.50 + [.8, .6, .95, .7][k % 4], -.068, 1.65 - .10 * k), (0, 6, 16) if k % 3 else (5, 1, 14)) for k in range(13)]
    return c
@lit("brazier", clip=1, light=(34, 12), label="Brazier", examine="The village keeps it burning. The village keeps everything burning.")
def brazier(dark):
    c = new(140); [c.tube([((S_(a) * .28, C_(a) * .28, 0), .03), ((S_(a) * .16, C_(a) * .16, .62), .03)], 4, IRON) for a in (0, 120, 240)]; lathe(c, None, (0, 0, .60), [(.34, .26), (.36, .20), (.24, .02), (0, 0)], 9, W(IRON, 4), lining=(3, 4, 20)); [c.rock((S_(a) * .15, C_(a) * .15, .80), (.18, .18, .14), EMBER if not dark else BLACK, n=7) for a in (0, 90, 200, 290)]
    if not dark: [c.tube([((x, y, .80), .10), ((x * 1.4, y * 1.4, 1.02), .11), ((x * .6 + .04, y, 1.34 + h), 0)], 5, col) for x, y, h, col in ((-.08, .02, 0, FLAME), (.09, -.04, .10, (5, 7, 78)), (0, .09, -.06, (7, 7, 96)))]
    else: [c.tube([((S_(a) * .1, C_(a) * .1, .84), .035), ((S_(a) * .2, C_(a) * .2, 1.0), .03)], 5, BONE) for a in (20, 140)]
    return c
@piece("bench", size=(2, 1), clip=1)
def bench(): c = new(141); box(c, (-.85, -.18, .36), (.85, .18, .45), W(LOG2)); box(c, (-.85, .14, .45), (.85, .20, .95), W(LOG2)); [box(c, (x - .06, -.17, 0), (x + .06, .18, .38), W(LOG)) for x in (-.65, .65)]; cap(c, .2, -.02, .44, 1.1, .30, .13, 6); cap(c, -.1, .17, .94, 1.5, .12, .08, 7); return c
@lit("carol_stand", size=(2, 1), clip=1, label="Carollers' stand", examine="The page is open at the last verse. It is always open at the last verse.", actions=("Read",))
def carol_stand(dark): c = new(142); box(c, (-.9, -.3, 0), (.9, .4, .16), W(LOG2)); beam(c, (0, 0, .1), (0, 0, 1.0), .07, W(LOG)); c.hull([(x, y, z + e) for x in (-.3, .3) for y, z in ((-.18, .95), (.16, 1.18)) for e in (0, .04)], W(LOG2)); c.hull([(x, y, z + e) for x in (-.25, .25) for y, z in ((-.15, .99), (.13, 1.19)) for e in (0, .02)], (8, 1, 84) if not dark else (6, 1, 26)); [candle(c, None, (s * .75, .1, .16), .3, .05, not dark) for s in (-1, 1)]; return c
@lit("nutcracker_statue", size=(2, 2), clip=2, low=False, label="Wooden soldier", examine="Twice your height. The paint on its teeth is fresh.", dim=dict(examine="Its mouth is open. It was not open."))
def nutcracker_statue(dark):
    c = new(143); r = c.rng; paint = lambda col: (lambda n, p: tone(col, round(grain(p, .7) * 6)) if grain(p, .45) < .62 else LOG2); red, blue, skin = paint(RED), paint((37, 5, 20)), paint((5, 3, 58)); box(c, (-.75, -.7, 0), (.75, .7, .22), snowy(LOG2)); [c.tube([((s * .26, 0, .2), .21), ((s * .26, 0, 1.5), .19)], 8, paint(BLACK), flat=True) and c.tube([((s * .26, 0, 1.4), .215), ((s * .26, 0, 1.75), .22)], 8, paint((8, 1, 76)), flat=True) for s in (-1, 1)]; c.tube([((0, 0, 1.7), .50), ((0, 0, 2.1), .42), ((0, 0, 2.95), .54), ((0, 0, 3.05), .35)], 10, red, flat=True)
    [c.tube([((s * .60, 0, 2.9), .17), ((s * .66, 0, 2.2), .15), ((s * .64, -.12, 1.65), .13)], 7, red, flat=True) and c.ball((s * .60, 0, 2.95), .20, GOLD_, 1) for s in (-1, 1)]; [c.ball((s * .13, -.47, 2.25 + .22 * k), .05, GOLD_, 1) for s in (-1, 1) for k in range(3)]; c.tube([((0, 0, 3.0), .33), ((0, 0, 3.85), .35)], 9, skin, flat=True); c.tube([((0, 0, 3.80), .40), ((0, 0, 4.75), .47), ((0, 0, 4.78), .47)], 10, blue, flat=True); cap(c, 0, 0, 4.76, .95, .95, .25, 5); hoop(c, None, 3.92, .42, .42, .12, GOLD_, thick=.02); c.hull([(a, -.45, 4.2 + b) for a, b in ((-.16, .0), (.16, 0), (0, .30), (0, -.16))] + [(0, -.38, 4.2)], GOLD_)
    [c.ball((s * .14, -.31, 3.66), .07, (8, 0, 100) if not dark else (0, 7, 44), 1) and c.ball((s * .14, -.37, 3.66), .032, BLACK, 1) for s in (-1, 1)]; c.tube([((0, -.32, 3.62), .05), ((0, -.42, 3.50), .06)], 5, skin); [c.tube([((0, -.35, 3.45), .05), ((s * .2, -.36, 3.50), .035), ((s * .34, -.28, 3.62), 0)], 4, (8, 0, 92)) for s in (-1, 1)]; j = -.30 if dark else 0; box(c, (-.19, -.40, 3.05 + j), (.19, -.05, 3.20 + j), skin); [box(c, (-.16 + .064 * k, -.40, 3.20 + e), (-.105 + .064 * k, -.33, 3.30 + e), (8, 0, 100)) for k in range(5) for e in ((0, .10) if not dark else (.12, j - .02))]; dark and box(c, (-.17, -.36, 2.92), (.17, -.30, 3.34), BLACK); [lock(c, None, (x, -.36, 3.05 + j), (0, -1, 0), .55, .17, (8, 0, 88), fall=(x, -.05, -1), back=True) for x in (-.12, 0, .12)]
    beam(c, (-.66, -.25, .3), (-.66, -.12, 3.6), .08, W(LOG2)); c.hull([(-.66 + a, -.12, 3.6 + b) for a, b in ((-.08, 0), (.08, 0), (0, .55))] + [(-.66, -.07, 3.7), (-.66, -.17, 3.7)], (10, 0, 60)); return c
