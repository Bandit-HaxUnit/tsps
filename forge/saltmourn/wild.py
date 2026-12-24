"""Cliffs, shore, moor, graves and the wreckers' camp (runs inside Blender)."""
from harbour import *
def crag(seed, w=2.6, h=2.4, n=9, col=FLINT, wet_=0):
    """A pile that narrows upwards round one big core."""
    c = new(seed); r = c.rng; skin = lambda q: lambda n_, p: tone(SCUM if p.z < wet_ else col, q + (8 if n_.z > .6 else 0) + round(grain(p, .5) * 5)); c.rock((0, 0, h * .40), (w * .80, w * .72, h * 1.05), skin(0), turn=(0, 0, r.uniform(0, 90)), n=16, square=.8)
    for k in range(n): t = k / n; a = k * 137.5; q = w * .34 * (1 - t * .85); z = h * (.12 + .72 * t); c.rock((S_(a) * q, C_(a) * q, z), (w * .58 * (1 - t * .5), w * .50 * (1 - t * .45), h * .46 * (1 - t * .25)), skin(r.uniform(-7, 6)), turn=(r.uniform(-14, 14), r.uniform(-14, 14), r.uniform(0, 180)), n=12)
    return c
piece("crag", size=(3, 3))(lambda: crag(201)); piece("crag2", size=(3, 3))(lambda: crag(202, 2.8, 3.6, 10)); piece("boulder", size=(2, 2), clip=1)(lambda: crag(203, 1.6, 1.1, 5))
@piece("seastack", size=(3, 3), low=False)
def seastack(): c = crag(204, 2.8, 7.0, 15, FLINT, 1.5); [weed(c, (S_(a) * 1.25, C_(a) * 1.25, 1.5), 6, .8, seed=a, spread=.3, out=(S_(a), C_(a))) for a in (30, 170, 260)]; return c
@piece("tiderock", size=(2, 2), clip=1)
def tiderock(): c = crag(205, 1.8, .85, 6, FLINT, .55); [weed(c, (S_(a) * .80, C_(a) * .72, .55), 6, .5, seed=a, out=(S_(a), C_(a))) for a in (20, 110, 200, 290)]; return c
@piece("cliff", size=(4, 2), low=False)
def cliff():
    """A buttress to stand against the cliff's face, so that it is rock and not a smooth bank."""
    c = new(206); r = c.rng
    for k in range(17): x, z = r.uniform(-1.9, 1.9), r.uniform(0, 3.4); c.rock((x, r.uniform(-.2, .5) + z * .16, z), (r.uniform(1.0, 1.7), 1.3, r.uniform(.9, 1.6)), lambda n_, p, q=r.uniform(-8, 6): tone(SCUM if p.z < 1.45 + .2 * math.sin(p.x * 3) else FLINT if grain(p, .2) > -.5 else SLAB, q + (9 if n_.z > .6 else 0)), turn=(r.uniform(-10, 10), r.uniform(-18, 18), r.uniform(-30, 30)), n=12)
    [weed(c, (x, -.75, 1.4), 6, .8, seed=k, spread=.3) for k, x in enumerate((-1.2, .2, 1.4))]; return c
@piece("arch", size=(5, 2), low=False)
def arch():
    c = new(207); r = c.rng
    for k, a in enumerate(np.linspace(-1.75, 1.75, 15)): c.rock((2.1 * math.sin(a) + r.uniform(-.1, .1), r.uniform(-.2, .2), max(.3, 1.4 + 3.0 * math.cos(a))), (1.15 + .35 * abs(math.sin(a)), 1.4, 1.2), lambda n_, p, q=r.uniform(-8, 6): tone(SCUM if p.z < 1.4 else FLINT, q + (8 if n_.z > .6 else 0)), turn=(r.uniform(-20, 20), r.uniform(0, 60), r.uniform(0, 90)), n=12)
    return c
@piece("thorn", size=(2, 2), clip=1, label="Wind-bent thorn", examine="Everything here leans away from the sea.")
def thorn():
    c = new(210); r = c.rng; c.tube([((-.4, 0, 0), .20), ((-.35, 0, .6), .15), ((-.05, .05, 1.2), .12), ((.45, .1, 1.7), .08), ((1.1, .1, 2.0), .03)], 6, W(DECK, 8), flat=True)
    for k in range(13): t = k / 13; a = A(-.2 + 1.0 * t, .06, .9 + 1.0 * t); b = a + A(r.uniform(.5, 1.0), r.uniform(-.6, .6), r.uniform(.05, .45)); c.tube([(tuple(a), .045), (tuple((a + b) / 2 + A(0, 0, .08)), .03), (tuple(b), .008)], 4, W(DECK, 7), flat=True); c.rock(tuple(b - A(.1, 0, 0)), (.55, .42, .16), tone((18, 2, 24), r.uniform(-6, 8)), n=8)
    return c
@piece("deadtree", size=(2, 2), clip=1)
def deadtree(): c = new(211); r = c.rng; c.tube([((0, 0, 0), .24), ((.1, 0, .9), .17), ((-.05, .05, 1.8), .13), ((.3, .1, 2.7), .07), ((.7, .1, 3.2), .015)], 6, W(SILVER, 8), flat=True); [limb(c, (.0, .03, z), (S_(a) * l + .3, C_(a) * l, z + l * .7), .08, SILVER) for a, z, l in ((40, 1.0, .9), (130, 1.3, 1.1), (250, 1.6, .9), (320, 1.9, .8), (80, 2.2, .7))]; return c
@piece("gorse", clip=0)
def gorse(): c = new(212); r = c.rng; [c.rock((r.uniform(-.28, .28), r.uniform(-.28, .28), .18 + .1 * (k % 3)), (.5, .45, .42), tone((17, 3, 20), r.uniform(-5, 6)), n=9) for k in range(6)]; [lock(c, None, (r.uniform(-.3, .3), r.uniform(-.3, .3), .35), (r.uniform(-1, 1), r.uniform(-1, 1), .2), .3, .06, tone((17, 3, 26), r.uniform(-5, 5)), fall=(r.uniform(-.5, .5), r.uniform(-.5, .5), 1), back=True) for k in range(12)]; [c.ball((r.uniform(-.38, .38), r.uniform(-.38, .38), r.uniform(.3, .55)), .035, (10, 6, 58), 1) for k in range(9)]; return c
def tuft(seed, col, n=16, long=.55, wide=.05, wind=.5):
    c = new(seed); r = c.rng; [lock(c, None, (r.uniform(-.22, .22), r.uniform(-.22, .22), 0), (r.uniform(-1, 1), r.uniform(-1, 1), .1), long * r.uniform(.6, 1.2), wide, tone(col, r.uniform(-9, 9)), fall=(wind * r.uniform(.3, 1.2), r.uniform(-.3, .3), 1), lift=.3, back=True) for _ in range(n)]; return c
piece("marram", clip=0)(lambda: tuft(213, (12, 3, 48))); piece("heath", clip=0)(lambda: tuft(214, (16, 2, 30), 18, .35, .05, .3)); piece("kelp", clip=0)(lambda: tuft(215, (17, 4, 20), 11, .8, .11, .2))
@piece("pool", size=(2, 2), clip=0)
def pool():
    c = new(216); r = c.rng; c.hull([(S_(a) * (.8 + .1 * math.sin(a)), C_(a) * .75, z) for a in range(0, 360, 30) for z in (.02, .045)], (32, 3, 40), alpha=60); [c.rock((S_(a) * .92, C_(a) * .86, .06), (.45, .36, .26), tone(FLINT if a % 60 else SCUM, r.uniform(-8, 6)), turn=(0, 0, a), n=8) for a in range(0, 360, 30)]
    [starfish(c, x, y, .06, .15, q) for x, y, q in ((-.3, .2, (3, 5, 42)), (.35, -.25, (62, 3, 40)))]; [c.rock((x, y, .08), (.12, .12, .14), (56, 3, 36), n=7) for x, y in ((.2, .35), (-.4, -.3))]; return c
def starfish(c, x, y, z, s, col): [c.hull([(x + S_(a) * s, y + C_(a) * s, z), (x + S_(a + 36) * s * .35, y + C_(a + 36) * s * .35, z), (x + S_(a - 36) * s * .35, y + C_(a - 36) * s * .35, z), (x, y, z + s * .35)], col) for a in range(0, 360, 72)]
@piece("shells", clip=0)
def shells(): c = new(217); r = c.rng; [c.rock((r.uniform(-.4, .4), r.uniform(-.4, .4), .03), (.13, .11, .07), tone([SHELL, (6, 2, 60), (34, 1, 52)][k % 3], r.uniform(-8, 4)), n=7) for k in range(8)]; starfish(c, .2, .15, .02, .16, (4, 5, 40)); return c
@piece("driftwood", size=(2, 1), clip=1)
def driftwood(): c = new(218); c.tube([((-.9, -.1, .12), .13), ((-.2, .1, .16), .15), ((.5, 0, .22), .11), ((.95, .2, .45), .03)], 6, W(SILVER, 8), flat=True); limb(c, (-.3, .1, .18), (-.6, .3, .75), .06, SILVER); limb(c, (.3, 0, .2), (.5, -.35, .5), .05, SILVER); return c
@piece("whale", size=(4, 8), clip=0, low=False)
def whale():
    """The bones of a whale, half in the sand: you walk in under the ribs."""
    c = new(219); [c.rock((0, 2.6 - .62 * k, .22), (.52, .46, .40), tone(BONE, -5 * (k % 2)), n=9) for k in range(11)]
    for k in range(7):
        y = 1.9 - .72 * k; h = 2.6 - .20 * abs(k - 2)
        for s in (-1, 1): c.tube([((0, y, .3), .11), ((s * .95, y, .9), .12), ((s * 1.35, y - .05, h * .72), .10), ((s * .85, y - .12, h * (1 if (k, s) != (4, 1) else .75)), .03)], 5, W(BONE, 7), flat=True)
    c.hull([(x, y, z) for x, y, z in ((-.75, 2.9, .1), (.75, 2.9, .1), (-.6, 3.1, .9), (.6, 3.1, .9), (-.28, 4.6, .1), (.28, 4.6, .1), (0, 4.3, .5), (0, 3.0, 1.1))], W(BONE, 7)); [c.tube([((s * .7, 2.95, .15), .13), ((s * .75, 3.9, .22), .10), ((s * .2, 4.75, .15), .06)], 5, W(BONE, 6), flat=True) for s in (-1, 1)]; [c.ball((s * .60, 3.15, .55), .14, (5, 1, 8), 1) for s in (-1, 1)]; return c
# ---------------------------------------------------------------- the dead
def grave(k):
    c = new(230 + k); g = lambda t=0: lambda n, p: tone(SCUM if p.z < .25 or grain(p, .8) > .8 else SLAB, t + round(grain(p) * 6)); tilt = rotation((0, (-7, 6, 0, 9)[k], 0)); q = lambda pts: [tuple(tilt @ A(*p)) for p in pts]
    if k == 0: c.hull(q([(x, y, z) for y in (-.08, .08) for x, z in ((-.32, -.1), (.32, -.1), (-.32, .75), (.32, .75), (-.2, .95), (.2, .95), (0, 1.02))]), g())
    if k == 1: c.hull(q([(x, y, z) for y in (-.09, .09) for x, z in ((-.12, -.1), (.12, -.1), (-.10, 1.15), (.10, 1.15))]), g()); c.hull(q([(x, y, z) for y in (-.09, .09) for x in (-.36, .36) for z in (.68, .88)]), g(4)); c.tube([(tuple(tilt @ A(S_(a) * .27, 0, .78 + C_(a) * .27)), .05) for a in range(0, 361, 40)], 4, g())
    if k == 2: [c.hull([(x * e, y, z) for y in (-.02 - .08 * (1 - e), .02) for x, z in ((-.30, -.1), (.30, -.1), (-.34, .8), (.34, .8), (0, 1.15))], W(DECK, 7)) for e in (1,)]; c.hull([(x, -.05, z) for x, z in ((-.06, .30), (.06, .30), (-.06, .9), (.06, .9))] + [(0, -.03, .6)], RUST); c.hull([(x, -.05, z) for x in (-.18, .18) for z in (.66, .76)] + [(0, -.03, .7)], RUST)
    if k == 3: c.hull(q([(x, y, z) for x in (-.36, .36) for y in (-.75, .75) for z in (.0, .32)]), g(2)); c.hull(q([(x * .9, y * .94, .40) for x in (-.36, .36) for y in (-.75, .75)] + [(x, y, .31) for x in (-.42, .42) for y in (-.8, .8)]), g(8))
    k != 3 and c.rock((0, -.55, .02), (.7, .9, .16), (16, 2, 24), n=12); k in (0, 1) and candle(c, None, (.22, -.25, .06), .10, .03); return c
for k_ in range(4): readable(f"grave{k_}", lambda k=k_: grave(k), label="Gravestone", examine=("The salt has had most of the name.", "No body under this one. There never is.", "Ship's timber. The iron is still sound.", "A family grave. All one date.")[k_])
@piece("emptygrave", size=(1, 2), clip=0, label="Open grave", examine="Dug and waiting. The spade is wet.")
def emptygrave(): c = new(235); c.hull([(x, y, z) for x in (-.36, .36) for y in (-.8, .8) for z in (.01, .02)], (5, 2, 5)); r = c.rng; [c.rock((.62 + r.uniform(-.1, .1), -.7 + .2 * k, .12), (.42, .36, .32), tone((6, 2, 20), r.uniform(-5, 6)), n=8) for k in range(8)]; c.tube([((-.5, .5, 0), .03), ((-.62, .62, 1.15), .03)], 5, SILVER); c.hull([(-.5 + a, .5 + b, z) for a, b in ((-.12, 0), (.12, .03)) for z in (-.05, .3)] + [(-.5, .46, .1)], RUST); return c
# ---------------------------------------------------------------- the wreckers
@piece("falselight", size=(2, 2), low=False, label="False light", examine="From the water it would look exactly like a harbour.", actions=("Inspect",))
def falselight():
    c = new(240); [beam(c, (S_(a) * .85, C_(a) * .85, 0), (S_(a) * .10, C_(a) * .10, 4.2), .12, W(DECK)) for a in (0, 120, 240)]; [beam(c, (S_(a) * .6, C_(a) * .6, 1.25), (S_(a + 120) * .6, C_(a + 120) * .6, 1.25), .07, W(SILVER)) for a in (0, 120, 240)]; c.tube([((0, 0, 4.1), .22), ((0, 0, 4.6), .46)], 8, W(RUST), flat=True); [c.tube([((x, y, 4.4), .18), ((x * 1.3, y, 4.95 + h), .11), ((x, y + .05, 5.4 + h), 0)], 5, q) for x, y, h, q in ((0, 0, .2, FLAME), (.16, .05, 0, (5, 7, 62)), (-.15, .08, -.05, (5, 7, 62)), (0, -.16, -.1, (4, 6, 48)))]; [skull(c, None, (S_(a) * .42, C_(a) * .42, 2.6), .16, BONE, (S_(a), C_(a), 0)) for a in (0, 120, 240)]; return c
def gullskull(c, at, s, face=(0, -1, 0), bone=None):
    p, f = Vector(at), Vector(face).normalized(); u = Vector((0, 0, 1)); side = f.cross(u).normalized(); q = lambda x, y, z: tuple(p + side * x * s + f * y * s + u * z * s); k = dict(flat=False, **({"bone": bone} if bone else {})); m = W(BONE, 4)
    c.hull([q(-.42, -.3, .1), q(.42, -.3, .1), q(-.38, .3, .2), q(.38, .3, .2), q(0, -.5, .5), q(0, .1, .62), q(-.25, -.45, -.2), q(.25, -.45, -.2), q(-.18, .5, .1), q(.18, .5, .1)], m, **k); c.hull([q(-.16, .4, .22), q(.16, .4, .22), q(-.15, .4, -.02), q(.15, .4, -.02), q(-.06, 1.5, .10), q(.06, 1.5, .10), q(0, 1.72, -.14), q(0, 1.0, .26)], tone(BONE, -6), **k); [c.hull([q(x + a, .18 + abs(a) * .2, .22 + b) for a, b in ((-.13, 0), (.13, 0), (0, .13), (0, -.13))] + [q(x * 1.35, .22, .22)], (5, 1, 6), **k) for x in (-.33, .33)]
@piece("totem", label="Gull skull", examine="Somebody has tied a name to it.")
def totem(): c = new(241); c.tube([((0, 0, 0), .08), ((.08, 0, 1.0), .07), ((-.02, 0, 2.0), .05)], 6, W(DECK, 7), flat=True); gullskull(c, (-.02, -.05, 2.05), .42); [lock(c, None, (x, 0, 1.75), (x * 3, -1, 0), .5, .10, tone(CHALK, -10 * k), fall=(x, 0, -1), back=True) for k, x in enumerate((-.12, .1, 0, .15, -.16))]; c.tube([((-.35, 0, 1.55), .03), ((.38, 0, 1.62), .03)], 4, SILVER); [chain(c, None, (x, 0, 1.55), (x, 0, 1.2)) or c.tube([((x, 0, 1.2), .05), ((x, 0, 1.08), .02)], 5, BRONZE) for x in (-.3, .3)]; return c
@piece("tent", size=(3, 3), clip=1)
def tent():
    c = new(242); beam(c, (0, -1.5, 1.75), (0, 1.5, 1.55), .08, W(DECK)); [beam(c, (s * .5, y, 0), (-s * .08, y, h), .07, W(DECK)) for s in (-1, 1) for y, h in ((-1.4, 2.0), (1.4, 1.8))]
    for s in (-1, 1): rows = [[(s * (1.35 * v + .02), -1.45 + 2.9 * u, 1.74 - .2 * u - 1.72 * v + .12 * math.sin(v * 3.14) * -1 + .05 * math.sin(u * 11)) for u in np.linspace(0, 1, 9)] for v in (0, .35, .7, 1)]; [lofted(c, rows, lambda n, p: tone((3, 3, 30) if .5 < p.y < 1.0 and .4 < p.z < .95 else SAIL, round(grain(p, .6) * 6) - 20), None, lambda p, s=s, q=q: (s * q, 0, .6 * q)) for q in (1, -1)]
    box(c, (-.7, -.9, 0), (.5, 1.0, .10), tone((3, 3, 24), 0), rough=.03); return c
@piece("hooks", size=(2, 1), label="Wrecking poles", examine="For pulling things in. Cargo, mainly.")
def hooks(): c = new(243); beam(c, (-.8, 0, 1.0), (.8, 0, 1.0), .07, W(DECK)); [beam(c, (x, 0, 0), (x, 0, 1.05), .08, W(DECK)) for x in (-.8, .8)]; [c.tube([((x, -.30, 0), .03), ((x + .05, .10, 2.2), .028)], 5, W(SILVER), flat=True) and c.tube([((x + .05, .10, 2.15), .03), ((x + .06, .12, 2.45), .035), ((x + .22, .10, 2.52), .03), ((x + .26, .06, 2.32), 0)], 5, RUST) for x in (-.45, -.05, .4)]; return c
@piece("loot", size=(2, 1), clip=1, label="Salvage", examine="Children's shoes. Dozens of them. You put it down.", actions=("Search",))
def loot(): c = new(244); box(c, (-.75, -.35, 0), (.15, .35, .5), W(DECK), 6); [box(c, (-.77, -.36, q), (.17, .36, q + .06), RUST, 6) for q in (.08, .38)]; r = c.rng; [c.rock((r.uniform(-.6, .1), r.uniform(-.25, .25), .52), (.2, .14, .12), tone([(5, 3, 24), GOLD, CHALK, (3, 4, 28)][k % 4], 0), n=8) for k in range(9)]; [c.rock((.45 + .1 * (k % 4), -.3 + .16 * (k // 2), .06), (.22, .10, .12), tone((5, 3, 22), r.uniform(-6, 8)), turn=(0, 0, r.uniform(0, 90)), n=8) for k in range(8)]; return c
