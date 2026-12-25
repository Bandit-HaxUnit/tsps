"""What stands in the streets of Mascarelle and on its water: lamps, bridges, gondolas, the mask market, the gardens (runs inside Blender)."""
from mhouse import *
LEAF, LEAF2, LEAF3 = (20, 3, 16), (22, 3, 22), (18, 3, 12); STRIPE = ((0, 5, 24), (8, 1, 74)); STRIPE2 = ((31, 4, 24), (7, 5, 46))
def striped(c, x, y, z0, z1, r0, r1, pair, every=.34, n=8, low=None):
    """A pole with a ribbon of two colours wound round it."""
    m = max(2, round((z1 - z0) / (every / 2))); c.tube([((x, y, z0 + (z1 - z0) * k / m), r0 + (r1 - r0) * k / m) for k in range(m + 1)], n, lambda n_, p: low[1] if low and p.z < low[0] else pair[int(((p.z - z0) / every + (math.atan2(p.x - x, p.y - y) + math.pi) / (2 * math.pi)) * 2) % 2], flat=False)
# ---------------------------------------------------------------- light
@gilt("lamp", clip=1, low=False, light=(34, 14))
def lamp(still):
    """Three candles held up by a gloved hand."""
    c = new(101); lathe(c, None, (0, 0, .02), [(.12, .42), (.15, .36), (.22, .10), (.24, 0)], 8, W(MARBLE2)); c.tube([((0, 0, .4), .055), ((0, 0, 1.0), .042), ((0, 0, 1.75), .05)], 7, W(BRONZE, 7), flat=False); c.ball((0, 0, 1.05), .085, GILT, 1)
    for k, (x, y, z) in enumerate(((-.36, 0, 2.05), (.36, 0, 2.05), (0, 0, 2.32))):
        c.tube([((0, 0, 1.7), .04), ((x * .7, y, 1.72 + .1 * (k == 2)), .035), ((x, y, z - .12), .032)], 6, W(GILT, 8), flat=False); lathe(c, None, (x, y, z - .10), [(0, .02), (.10, .05), (.11, .03), (.03, -.05)], 7, GILT); flame(c, x, y, z - .07, 1.35, still, .042)
    mask(c, side(0, .05), 0, 1.50, .42, mood=1); mask(c, side(2, .05), 0, 1.50, .42, mood=-1); return c
@gilt("walllamp", clip=1, light=(34, 14))
def walllamp(still):
    c = new(102); [c.tube([((S_(a) * .26, C_(a) * .26, 0), .03), ((S_(a) * .1, C_(a) * .1, .5), .03)], 4, W(BRONZE)) for a in (0, 120, 240)]; c.tube([((0, 0, .45), .05), ((0, 0, 1.15), .04)], 6, W(GILT, 8)); lathe(c, None, (0, 0, 1.12), [(.0, .04), (.26, .10), (.28, .07), (.05, -.06)], 9, W(GILT, 8)); [flame(c, S_(a) * .17, C_(a) * .17, 1.20, 1.1 + .3 * (k % 2), still) for k, a in enumerate(range(0, 360, 60))]; flame(c, 0, 0, 1.22, 1.9, still); return c
@gilt("strings", size=(7, 1), clip=0, low=False, light=(36, 12))
def strings(still):
    """Lanterns and ribbons across a street."""
    c = new(103); [striped(c, s * 3.3, 0, 0, 3.5, .09, .06, STRIPE, .6) or c.ball((s * 3.3, 0, 3.58), .13, GILT, 1) for s in (-1, 1)]; at = lambda t: A(3.3 * t, 0, 3.4 - .65 * (1 - t * t)); ts = np.linspace(-1, 1, 15); c.tube([(tuple(at(t)), .02) for t in ts], 4, ROPE)
    for k, t in enumerate(np.linspace(-.86, .86, 9)):
        p = at(t)
        if k % 2: c.tube([(tuple(p), .012), (tuple(p - A(0, 0, .14)), .012)], 3, ROPE); c.tube([(tuple(p - A(0, 0, .12)), .05), (tuple(p - A(0, 0, .26)), .15), (tuple(p - A(0, 0, .42)), .05)], 7, FLAME, flat=True); c.tube([(tuple(p - A(0, 0, .42)), .05), (tuple(p - A(0, 0, .62)), 0)], 5, RED_)
        else: [lock(c, None, tuple(p + A(e * .06, 0, 0)), (0, s, 0), .5 + .1 * (k % 3), .14, [RED_, TEAL, GILT][k // 2 % 3], fall=(e * .2, 0, -1), back=True) for e, s in ((-1, 1), (1, -1))]
    return c

# ---------------------------------------------------------------- the water's edge
@piece("kerb", shape=0, clip=1)
def kerb(): c = new(110); x = -.5; r = c.rng; [box(c, (x - .02, -.5 + .5 * k + .008, -.35), (x + .30, .5 * k - .008, .13), tone(MARBLE2, r.uniform(-9, 3)), rough=.012) for k in range(2)]; return c
@piece("balustrade", shape=0, clip=1)
def balustrade(): c = new(111); x = -.42; box(c, (x - .12, -.5, -.3), (x + .12, .5, .12), W(MARBLE2)); box(c, (x - .10, -.5, .62), (x + .10, .5, .72), W(MARBLE)); [c.tube([((x, -.38 + .25 * k, .12), .04), ((x, -.38 + .25 * k, .32), .075), ((x, -.38 + .25 * k, .62), .035)], 6, W(MARBLE), flat=False) for k in range(4)]; return c
@piece("pole", clip=1)
def pole():
    """A striped mooring pole."""
    c = new(112); striped(c, 0, 0, -1.6, 1.7, .11, .09, STRIPE, .55, low=(-.25, SLIME)); c.ball((.02, .01, 1.8), .13, GILT, 1); c.tube([((.02, .01, 1.72), .11), ((.02, .01, 1.78), .11)], 8, GILT); return c
@piece("pole2", clip=1)
def pole2(): c = new(113); [c.tube([((x, y, -1.5), .09), ((x * .5, y * .5, 1.0 + z), .07)], 6, lambda n, p: SLIME if p.z < 0 else tone(WALNUT, round(grain(p) * 6)), flat=True) for x, y, z in ((-.12, .05, .3), (.13, .04, 0), (.0, -.13, .5))]; c.tube([((0, 0, .55), .20), ((0, 0, .68), .20)], 8, ROPE); return c
def bridge(l, w, rise, seed):
    """Over the water from south to north; its middle is at height 0."""
    c = new(seed); r = c.rng; top = lambda y: rise * (1 - (2 * y / l) ** 2) - rise; n = l * 2
    for k in range(n):
        a, b = -l / 2 + l * k / n, -l / 2 + l * (k + 1) / n; c.hull([(s * w / 2, y, top(y) + e) for s in (-1, 1) for y in (a, b) for e in (-.30, .02)], tone(MARBLE2, r.uniform(-7, 3)), flat=True); [c.hull([(s * (w / 2 + e), y, top(y) + z) for e in (-.04, .20) for y in (a + .01, b - .01) for z in (-.34, .10)], tone(MARBLE, r.uniform(-8, 3)), flat=True) for s in (-1, 1)]
    for s in (-1, 1):
        for k in range(n): a, b = -l / 2 + l * k / n, -l / 2 + l * (k + 1) / n; c.hull([(s * (w / 2 + e), y, top(y) + z) for e in (-.02, .18) for y in (a, b) for z in (.66, .76)], W(MARBLE), flat=True); y = (a + b) / 2; c.tube([((s * (w / 2 + .08), y, top(y) + .08), .045), ((s * (w / 2 + .08), y, top(y) + .30), .085), ((s * (w / 2 + .08), y, top(y) + .68), .04)], 6, W(MARBLE), flat=False)
        for y in (-l / 2 + .1, l / 2 - .1): box(c, (s * (w / 2 + .08) - .17, y - .17, top(y) - .6), (s * (w / 2 + .08) + .17, y + .17, top(y) + .95), W(MARBLE)); c.ball((s * (w / 2 + .08), y, top(y) + 1.08), .18, GILT, 1)
        q = side(1 if s > 0 else 3, w / 2 + .18); mask(c, q, 0, -.02, .72, face=MARBLE, mood=s)
        span = l / 2 - .9; [c.hull([(s * (w / 2 + e), math.cos(t) * span * f, -1.9 + math.sin(t) * (1.45 + rise * .2) * f) for e in (-.10, .16) for t in (u, u + math.pi / 9) for f in (1, 1.14)], tone(MARBLE2, 6 * (j % 2) - 4), flat=True) for j, u in enumerate(np.linspace(0, math.pi * 8 / 9, 9))]
    return c
for name_, l_, w_, r_ in (("bridge7", 7, 3, .75), ("bridge5", 5, 2, .55), ("bridge9", 9, 4, .95)):
    piece(name_, size=(w_, l_), clip=0, plane=1, up=0, low=False)(lambda l=l_, w=w_, r=r_: bridge(l, w, r, 114 + l)); piece(name_ + "x", size=(l_, w_), clip=0, plane=1, up=0, low=False)(lambda l=l_, w=w_, r=r_: turned(bridge(l, w, r, 114 + l)))
def hull_(c, l, w, h, col, trim):
    rows = []
    for y in np.linspace(-1, 1, 15): b = max(.02, (1 - abs(y) ** 2.6)); z = h * .15 + h * 1.5 * abs(y) ** 4; rows.append([(math.copysign(abs(t) ** .8, t) * w / 2 * b, y * l / 2, z * .5 + (h + 1.3 * h * abs(y) ** 5) * abs(t) ** 2.2 - .12) for t in np.linspace(-1, 1, 9)])
    lofted(c, rows, W(col, 5), None, lambda p: (p.x, p.y * .1, -.5)); lofted(c, [[(x * .9, y * .97, z + .05) for x, y, z in r] for r in rows], W(WALNUT, 6), None, lambda p: (-p.x, -p.y * .1, .8)); [beam(c, a[s], b[s], .06, W(trim, 6)) for s in (0, -1) for a, b in zip(rows, rows[1:])]; return rows
def gondola_(c, cabin=True, cloth=RED_):
    hull_(c, 5.6, 1.25, .42, (0, 0, 9), GILT); p = lambda y, z: (0, y, z)
    c.hull([(e, y, z) for e in (-.03, .03) for y, z in ((-2.62, .55), (-2.80, .50), (-2.95, 1.35), (-2.72, 1.55), (-2.60, 1.30))], (9, 0, 62), flat=True); [c.hull([(e, y, z) for e in (-.02, .02) for y, z in ((-2.92, .66 + .14 * k), (-2.92, .74 + .14 * k), (-3.16, .67 + .14 * k), (-3.16, .73 + .14 * k))], (9, 0, 62), flat=True) for k in range(5)]
    c.tube([(p(2.55, .55), .07), (p(2.85, 1.05), .05), (p(2.70, 1.32), .03)], 5, GILT); box(c, (-.42, .55, .16), (.42, 1.0, .34), W(cloth)); box(c, (-.42, .92, .34), (.42, 1.05, .74), W(cloth)); [c.ball((s * .44, .98, .78), .07, GILT, 1) for s in (-1, 1)]; [box(c, (-.45, y, .26), (.45, y + .16, .31), W(WALNUT)) for y in (-1.3, 1.8)]
    if cabin: [beam(c, (x, y, .3), (x, y, 1.35), .05, W(GILT)) for x in (-.42, .42) for y in (-.5, .5)]; [c.hull([(s * x, y, z + e) for y in (-.62, .62) for x, z in ((.52, 1.30), (0, 1.62)) for e in (0, .05)], W(cloth, 7), flat=True) for s in (-1, 1)]; [lock(c, None, (s * .47, -.5 + .25 * k, 1.32), (s, 0, 0), .5, .26, tone(cloth, 5 * (k % 2)), fall=(0, 0, -1), back=True) for s in (-1, 1) for k in range(5)]
    c.tube([((.62, 2.1, .3), .03), ((1.05, 2.6, 1.0), .025)], 4, W(WALNUT)); lathe(c, None, p(-1.75, .28), [(0, .26), (.07, .22), (.08, .03), (.1, 0)], 6, GILT); return c
piece("gondola", size=(2, 6), clip=1, low=False, label="Gondola", examine="Black, polished, and going nowhere.")(lambda: gondola_(new(120))); piece("gondola_open", size=(2, 6), clip=1, low=False)(lambda: gondola_(new(121), False, TEAL))
piece("gondola_sunk", size=(2, 6), clip=1, low=False, label="Sunken gondola", examine="It got twenty yards. Somebody tied a mask to the prow afterwards, as a warning.")(lambda: (lambda c: ([setattr(v, "co", Vector((v.co.x * .96 + v.co.z * .28, v.co.y, v.co.z - .28 + v.co.y * .20))) for part in c.parts for v in part[1].verts], mask(c, side(0, 2.9), .2, .12, .7, mood=-1), c)[-1])(gondola_(new(122), False, DRED)))
@piece("steps", size=(3, 1), clip=0)
def steps(): c = new(123); [box(c, (-1.5, .5 - .25 * (k + 1), -.7), (1.5, .5 - .25 * k, .02 - .15 * k), W(tone(MARBLE2, -4 * k), 7), rough=.01) for k in range(4)]; return c

# ---------------------------------------------------------------- the square
@gilt("fountain", size=(5, 5), clip=2, low=False, label="Fountain of the Host", examine="A golden dancer holds a partner in a long hood. The partner's face has been worn smooth by hands.", actions=("Read",))
def fountain(still):
    """The Count dancing with somebody in a cloak: everybody walks past it and nobody looks."""
    c = new(130); r = c.rng
    for k in range(16): a0, a1 = 22.5 * k + .6, 22.5 * (k + 1) - .6; [c.hull([(S_(a) * f, C_(a) * f, z) for a in (a0, a1) for f in (f0, f1) for z in (z0, z1)], tone(col, r.uniform(-7, 4)), flat=True) for f0, f1, z0, z1, col in ((2.0, 2.4, 0, .50, MARBLE2), (1.94, 2.46, .50, .62, MARBLE), (2.4, 2.5, 0, .14, MARBLE2))]
    c.hull([(S_(a) * 2.05, C_(a) * 2.05, z) for a in range(0, 360, 20) for z in (.05, .40)], lambda n, p: tone(TEAL, 10 if math.sin(math.hypot(p.x, p.y) * 9) > 0 else 2)); lathe(c, None, (0, 0, 0), [(.55, 1.45), (.70, 1.35), (.50, .9), (.62, .45), (.9, .3)], 12, W(MARBLE)); [mask(c, side(f, .62), 0, .95, .55, face=MARBLE, mood=[1, -1][f % 2]) for f in range(4)]
    z = 1.45; gold = lambda n, p: tone(GILT, round(grain(p, .5) * 7) + (6 if n.z > .4 else 0)); dark = lambda n, p: tone((31, 1, 22), round(grain(p, .5) * 6)); s = lambda x, y, h: (x, y, z + h)
    c.tube([(s(-.30, 0, 0), .44), (s(-.30, 0, .5), .27), (s(-.28, 0, .95), .17), (s(-.28, 0, 1.45), .24), (s(-.28, 0, 1.62), .09)], 9, gold, flat=False); c.ball(s(-.28, 0, 1.80), .15, gold, 2); [c.hull([(-.28 + S_(a + e) * .16, o, z + 1.80 + C_(a + e) * .16) for e in (-9, 9) for o in (-.03, .03)] + [(-.28 + S_(a) * (.42 if k % 2 else .32), 0, z + 1.80 + C_(a) * (.42 if k % 2 else .32))], gold, flat=True) for k, a in enumerate(range(0, 360, 30))]
    c.tube([(s(.34, 0, 0), .46), (s(.32, 0, .6), .30), (s(.30, 0, 1.2), .22), (s(.30, 0, 1.55), .20)], 9, dark, flat=False); c.tube([(s(.30, .02, 1.45), .20), (s(.30, .02, 1.72), .19), (s(.28, .05, 1.98), .06)], 8, dark, flat=False); c.ball(s(.24, -.09, 1.72), .12, (0, 0, 7), 1)
    c.tube([(s(-.12, -.18, 1.45), .07), (s(.05, -.46, 1.62), .055), (s(.16, -.58, 1.95), .04)], 6, gold); c.tube([(s(.22, -.16, 1.42), .07), (s(.24, -.42, 1.60), .055), (s(.17, -.56, 1.92), .035)], 6, dark); c.tube([(s(-.12, .18, 1.40), .07), (s(.10, .28, 1.20), .055), (s(.32, .22, 1.12), .04)], 6, gold)
    [c.tube([((S_(a) * .68, C_(a) * .68, .92), .035), ((S_(a) * 1.1, C_(a) * 1.1, .95), .030), ((S_(a) * 1.45, C_(a) * 1.45, .42), .05)], 5, (31, 2, 64), alpha=90) for a in (0, 90, 180, 270)]; return c
@gilt("bandstand", size=(5, 5), clip=2, low=False, label="Musicians' stand", examine="Four chairs, four instruments. The bows have worn right through the strings, and the tune goes on.", actions=("Listen",))
def bandstand(still):
    c = new(131); r = c.rng; [c.hull([(S_(a) * f, C_(a) * f, z) for a in range(22, 382, 45) for f, z in ((R, z0), (R, z1))], W(col)) for R, z0, z1, col in ((2.45, 0, .22, MARBLE2), (2.25, .22, .42, MARBLE), (2.1, .42, .47, WALNUT))]
    for a in range(22, 382, 45): x, y = S_(a) * 2.0, C_(a) * 2.0; striped(c, x, y, .42, 2.7, .07, .06, STRIPE, .6, 7); c.ball((x, y, 2.75), .11, GILT, 1); swag(c, (x, y, 2.72), (S_(a + 45) * 2.0, C_(a + 45) * 2.0, 2.72), RED_, .28, .22, 6, False)
    for k in range(16): a0, a1 = 22.5 * k + 11, 22.5 * (k + 1) + 11; [c.hull([(S_(a) * R, C_(a) * R, z + e) for a in (a0, a1) for R, z in ((R0, z0), (R1, z1)) for e in (0, .04)], STRIPE[k % 2] if not (k % 2 == 1 and False) else OCHRE, flat=True) for R0, z0, R1, z1 in ((2.35, 2.72, 1.2, 3.35), (1.2, 3.35, .12, 4.25))]
    c.ball((0, 0, 4.35), .20, GILT, 1); mask(c, side(0, 2.2), 0, 2.95, .85, mood=1, rays=12); mask(c, side(2, 2.2), 0, 2.95, .85, mood=-1, rays=12)
    for a in (45, 135, 225, 315): x, y = S_(a) * 1.05, C_(a) * 1.05; box(c, (x - .22, y - .22, .85), (x + .22, y + .22, .91), W(WALNUT)); [beam(c, (x + u, y + v, .45), (x + u, y + v, .88), .05, W(WALNUT)) for u in (-.18, .18) for v in (-.18, .18)]; box(c, (x * 1.2 - .24, y * 1.2 - .24, .88), (x * 1.2 + .24, y * 1.2 + .24, 1.5), W(RED_)); c.rock((x * .85, y * .85, 1.05), (.26, .16, .42), (5, 5, 30), n=12); c.tube([((x * .85, y * .85, 1.2), .025), ((x * .85, y * .85, 1.75), .02)], 4, DARKWOOD)
    return c
@piece("banner", size=(1, 1), clip=1, low=False)
def banner_():
    c = new(132); c.tube([((0, 0, 0), .16), ((0, 0, .14), .13)], 7, W(MARBLE2)); striped(c, 0, 0, .1, 4.4, .06, .045, STRIPE2, .7, 7); c.ball((0, 0, 4.5), .13, GILT, 1); beam(c, (-.02, 0, 4.2), (.95, 0, 4.2), .05, GILT); rows = [[(.08 + .85 * u, .05 * math.sin(v * 5 + u * 4), 4.18 - 2.3 * v + (.35 * abs(2 * u - 1) if v == 1 else 0)) for u in (0, .25, .5, .75, 1)] for v in np.linspace(0, 1, 7)]
    for w in (1, -1): lofted(c, rows, lambda n, p: tone(GILT if math.hypot(p.x - .5, (p.z - 3.3)) < .27 or p.x < .16 or p.x > .86 else RED_, round(grain(p) * 4)), None, lambda p, w=w: (0, w, 0))
    return c
def stall(name, cloth, goods, label, examine, seed):
    def make(still):
        c = new(seed); r = c.rng; [striped(c, x, y, 0, 2.2 + .4 * (y > 0), .055, .05, (cloth, (7, 5, 46)), .5, 6) for x in (-1.35, 1.35) for y in (-.7, .75)]; box(c, (-1.42, -.62, .66), (1.42, .25, .76), W(WALNUT)); swag(c, (-1.42, -.64, .72), (0, -.64, .72), cloth, .14, .42, 6, False); swag(c, (0, -.64, .72), (1.42, -.64, .72), cloth, .14, .42, 6, False); box(c, (-1.38, -.60, 0), (1.38, .2, .66), W(DARKWOOD))
        n = 10; [c.hull([(x, y, z + e) for x in (-1.55 + 3.1 * k / n, -1.55 + 3.1 * (k + 1) / n) for y, z in ((-1.0, 2.05), (.9, 2.68)) for e in (0, .03)], cloth if k % 2 else (8, 1, 74), flat=True) and c.hull([(-1.55 + 3.1 * (k + e) / n, -1.0 - o, z) for e, z in ((0, 2.07), (1, 2.07), (.08, 1.86), (.92, 1.86), (.5, 1.76)) for o in (0, .02)], cloth if k % 2 else (8, 1, 74), flat=True) for k in range(n)]
        [c.tube([((x, -.72, 2.0), .01), ((x, -.72, 1.86), .01)], 3, ROPE) and c.tube([((x, -.72, 1.88), .03), ((x, -.72, 1.76), .11), ((x, -.72, 1.62), .03)], 7, FLAME, flat=True) for x in (-.95, .95)]; goods(c, r, still); return c
    gilt(name, size=(3, 2), clip=1, low=False, label=label, examine=examine, actions=("Trade",), light=(30, 16))(make)
def masks_for_sale(c, r, still):
    cols = [PORC, GILT, (0, 5, 30), (31, 3, 40), BLACK, (8, 1, 76)]
    box(c, (-1.35, .55, .76), (1.35, .62, 2.35), W(DARKWOOD)); q = side(0, -.55); [mask(c, q, -1.08 + .54 * k + .1 * (j % 2), 1.08 + .48 * j, .46, face=cols[(k + 2 * j) % 6], mood=[1, 0, -1][(k + j) % 3], eyes=BLACK if cols[(k + 2 * j) % 6] != BLACK else BONE) for k in range(5) for j in range(3)]; [mask(c, lambda u, o, z, x=x: (x + u, -.35 - (z - .8) * .9 * 0 + (z - .85) * .8, .78 + o), 0, .85, .42, face=cols[k], mood=0) for k, x in enumerate((-1.0, -.45, .1, .65, 1.1))]
def cloths(c, r, still):
    for k in range(6): x = -1.1 + .44 * k; col = [(0, 5, 26), (31, 4, 26), (6, 5, 42), (50, 3, 24), (8, 1, 76), (18, 4, 22)][k]; c.tube([((x, -.45, .84), .10), ((x, .15, .84), .10)], 7, W(col, 7), flat=False); c.tube([((x, .5, 2.4), .03), ((x, .48, 1.9), .14), ((x + .03, .5, 1.2), .17)], 6, W(col, 7), flat=False)
def sweets(c, r, still):
    for k in range(8): x = -1.15 + .32 * k; c.rock((x, -.35 + .3 * (k % 2), .84), (.26, .22, .16), tone([(6, 5, 44), (0, 5, 40), (8, 2, 78), (4, 5, 26)][k % 4], r.uniform(-4, 4)), n=9); k % 2 and [c.ball((x, .1, .84 + .13 * j), .09 - .02 * j, [(1, 6, 36), (8, 2, 80), (6, 5, 40)][j], 1) for j in range(3)]
def potions(c, r, still):
    for k in range(9): x = -1.18 + .29 * k; y = -.4 + .28 * (k % 2); col = [(22, 5, 34), (50, 5, 34), (0, 6, 34), (31, 5, 40)][k % 4]; c.tube([((x, y, .76), .08), ((x, y, .90), .095), ((x, y, .98), .035), ((x, y, 1.08), .03)], 7, col, flat=True); c.ball((x, y, 1.10), .035, WALNUT, 1)
    [c.tube([((x, .4, 2.5), .012), ((x, .4, 2.1), .012)], 3, ROPE) and [lock(c, None, (x, .4, 2.12), (S_(a), C_(a), 0), .4, .09, tone(LEAF2, 4 * (a // 60 % 2)), fall=(S_(a) * .3, C_(a) * .3, -1), back=True) for a in range(0, 360, 60)] for x in (-.8, 0, .8)]
def fish(c, r, still):
    for k in range(7): x = -1.15 + .37 * k; c.tube([((x, -.50, .82), 0), ((x, -.36, .84), .09), ((x, -.12, .84), .10), ((x, .10, .83), .03), ((x, .18, .83), .08)], 6, [(36, 1, 58), (2, 4, 48), (31, 2, 40)][k % 3], flat=False)
stall("stall_masks", RED_, masks_for_sale, "Mask stall", "Every one of them is a likeness.", 140); stall("stall_cloth", TEAL, cloths, "Cloth stall", "Silk, velvet and brocade, and not a moth in a hundred years.", 141); stall("stall_sweets", OCHRE, sweets, "Sugar stall", "Marzipan faces. They are very good likenesses.", 142); stall("stall_potions", (50, 3, 22), potions, "Apothecary's stall", "Cures for everything except the one thing.", 143); stall("stall_fish", (31, 3, 34), fish, "Fish stall", "They were caught a hundred years ago. They are still quite cross about it.", 144)
@gilt("maskpillar", clip=1, low=False)
def maskpillar(still):
    c = new(145); c.tube([((0, 0, 0), .30), ((0, 0, .2), .24)], 8, W(MARBLE2)); striped(c, 0, 0, .2, 2.5, .17, .14, STRIPE2, .7); [mask(c, side(f, .15), 0, .75 + .55 * j + .2 * (f % 2), .5, face=[PORC, GILT, RED_, BLACK][(f + j) % 4], mood=[1, -1, 0][(f + j) % 3], eyes=BONE if (f + j) % 4 == 3 else BLACK) for f in range(4) for j in range(3)]; c.ball((0, 0, 2.62), .20, GILT, 1); return c
@piece("bench", size=(2, 1), clip=1)
def bench(): c = new(146); box(c, (-.9, -.2, .36), (.9, .2, .46), W(MARBLE)); [lathe(c, None, (x, 0, 0), [(.16, .36), (.10, .2), (.18, 0)], 7, W(MARBLE2)) for x in (-.62, .62)]; return c
@piece("cafe", size=(2, 2), clip=1)
def cafe():
    c = new(147); lathe(c, None, (0, 0, 0), [(0, .72), (.55, .72), (.55, .66), (.06, .62), (.06, .1), (.28, 0)], 11, W(MARBLE)); [c.tube([((x, y, .72), .05), ((x, y, .78), .015), ((x, y, .88), .015), ((x, y, .92), .06), ((x, y, 1.03), .07)], 7, (31, 1, 70), flat=True) for x, y in ((-.2, .1), (.2, -.12))]; [c.tube([((x, y, .93), .05), ((x, y, .99), .055)], 7, (0, 6, 24), flat=True) for x, y in ((-.2, .1), (.2, -.12))]
    for s in (-1, 1): box(c, (s * .78 - .19, -.2, .38), (s * .78 + .19, .2, .44), W(RED_)); [beam(c, (s * .78 + u, v, 0), (s * .78 + u, v, .4), .05, W(GILT)) for u in (-.16, .16) for v in (-.16, .16)]; box(c, (s * .94 - .03, -.2, .44), (s * .94 + .03, .2, .98), W(GILT))
    return c
@piece("crates", clip=1)
def crates(): c = new(148); [box(c, (x - s, y - s, z), (x + s, y + s, z + 2 * s), lambda n, p: tone(WALNUT, 8 * (int(p.z * 9) % 2) - 4), turn=t) for x, y, z, s, t in ((-.08, .02, 0, .30, 6), (.26, -.28, 0, .17, -14), (-.05, .03, .60, .22, 24))]; mask(c, side(0, .19), -.05, .82, .35, mood=0); return c
@piece("barrel", clip=1)
def barrel(): c = new(149); c.tube([((0, 0, 0), .27), ((0, 0, .38), .33), ((0, 0, .78), .27)], 10, lambda n, p: tone(WALNUT, 7 * (int((math.atan2(p.x, p.y) + 4) * 5) % 2) - 3), flat=True); [c.tube([((0, 0, z), .325), ((0, 0, z + .05), .325)], 10, BRONZE, flat=True) for z in (.16, .56)]; return c
@piece("signpost", clip=1, label="Signpost", examine="Painted hands, all pointing. One of them is pointing at you.", actions=("Read",))
def signpost(): c = new(150); striped(c, 0, 0, 0, 2.2, .07, .06, STRIPE, .5, 7); c.ball((0, 0, 2.28), .10, GILT, 1); [c.hull([(d * a, -.05 + e, z + b) for e in (-.03, .03) for a, b in ((.05, -.11), (.05, .11), (.78, -.11), (.78, .11), (.98, 0))], W(OCHRE)) for d, z in ((1, 1.85), (-1, 1.52), (1, 1.18))]; return c

# ---------------------------------------------------------------- the gardens
@piece("cypress", clip=2, low=False)
def cypress(): c = new(160); r = c.rng; c.tube([((0, 0, 0), .10), ((0, 0, .5), .08)], 6, W(DARKWOOD)); [c.tube([((S_(a) * .08, C_(a) * .08, .3 + .35 * k), .40 - .03 * abs(k - 3)), ((S_(a) * .05, C_(a) * .05, 1.1 + .45 * k), .30 - .035 * k), ((0, 0, 1.8 + .5 * k), 0)], 7, tone([LEAF, LEAF3, LEAF2][k % 3], r.uniform(-3, 3)), flat=True) for k, a in enumerate(range(0, 980, 140))]; return c
@piece("far_cypress", clip=2, low=False)
def far_cypress(): c = new(161); [c.tube([((0, 0, z), .55 - .1 * k), ((0, 0, z + 2.0), 0)], 6, [LEAF3, LEAF, LEAF][k], flat=True) for k, z in enumerate((.1, 1.0, 2.0))]; return c
@piece("hedge", clip=2)
def hedge(): c = new(162); r = c.rng; [c.rock((x, y, z), (.62, .62, .72), lambda n, p: tone(LEAF, 8 * n.z + 3 * n.x + round(grain(p, .4) * 4)), n=14, square=.45, rough=.08) for x in (-.24, .24) for y in (-.24, .24) for z in (.34, .92)]; return c
@piece("hedge_face", clip=2, label="Clipped hedge", examine="Somebody has cut it into the shape of a face. It must need doing every week.")
def hedge_face(): c = hedge(); [c.hull([(e * .2 + S_(a) * .11, -.60, .92 + C_(a) * .07) for a in range(0, 360, 60)] + [(e * .2, -.40, .92)], BLACK) for e in (-1, 1)]; c.hull([(x, -.60, z) for x, z in ((-.25, .55), (.25, .55), (-.15, .42), (.15, .42))] + [(0, -.40, .5)], BLACK); return c
def statue(kind, seed):
    c = new(seed); m = lambda n, p: tone(MARBLE, round(grain(p, .5) * 6) + (5 if n.z > .4 else -3)); box(c, (-.42, -.42, 0), (.42, .42, .16), W(MARBLE2)); box(c, (-.34, -.34, .16), (.34, .34, .85), W(MARBLE)); box(c, (-.40, -.40, .85), (.40, .40, .95), W(MARBLE2)); z = .95; s = lambda x, y, h: (x, y, z + h)
    c.tube([(s(0, 0, 0), .33), (s(.02, 0, .55), .20), (s(0, 0, .85), .14), (s(0, 0, 1.22), .20), (s(0, 0, 1.36), .08)], 9, m, flat=False); c.ball(s(0, -.02, 1.54), .135, m, 2); arms = {"dance": (((-.18, 0, 1.25), (-.42, -.1, 1.5), (-.30, -.15, 1.9)), ((.18, 0, 1.25), (.45, -.05, 1.1), (.68, -.12, 1.28))), "weep": (((-.18, 0, 1.25), (-.30, -.18, 1.08), (-.07, -.16, 1.50)), ((.18, 0, 1.25), (.30, -.18, 1.08), (.07, -.16, 1.50))), "hold": (((-.18, 0, 1.25), (-.32, -.15, 1.0), (-.08, -.32, 1.12)), ((.18, 0, 1.25), (.32, -.15, 1.0), (.08, -.32, 1.12)))}[kind]
    [c.tube([(s(*a), .065), (s(*b), .055), (s(*e), .04)], 6, m) for a, b, e in arms]
    if kind != "weep": mask(c, side(0, .11), 0, z + 1.55, .36, face=GILT, trim=OLDGOLD, mood=1 if kind == "dance" else 0)
    if kind == "hold": mask(c, side(0, .32), 0, z + 1.14, .38, face=PORC, mood=-1)
    return c
for k_, n_, e_ in (("dance", "Statue", "It was not in quite that pose a moment ago."), ("weep", "Statue", "The only face in the city with nothing over it but hands."), ("hold", "Statue", "It holds its own face out to you, politely.")): gilt("statue_" + k_, clip=2, low=False, label=n_, examine=e_)(lambda still, k=k_: statue(k, 163 + len(k)))
@piece("roses", clip=1)
def roses(): c = new(168); r = c.rng; [c.rock((r.uniform(-.28, .28), r.uniform(-.28, .28), .2 + .1 * (k % 3)), (.4, .4, .38), tone(LEAF3, r.uniform(-3, 5)), n=9) for k in range(5)]; [c.ball((r.uniform(-.38, .38), r.uniform(-.38, .38), r.uniform(.35, .62)), .075, tone([(0, 6, 28), (0, 6, 18), (8, 1, 84)][k % 3], r.uniform(-3, 3)), 1) for k in range(11)]; return c
@gilt("pergola", size=(3, 3), clip=0, low=False)
def pergola(still): c = new(169); r = c.rng; [c.tube([((x, y, 0), .11), ((x, y, 2.4), .09)], 8, W(MARBLE), flat=False) and c.tube([((x, y, 2.3), .10), ((x, y, 2.45), .17)], 8, GILT) for x in (-1.3, 1.3) for y in (-1.3, 1.3)]; [beam(c, (-1.6, -1.3 + .65 * k, 2.5), (1.6, -1.3 + .65 * k, 2.5), .09, W(WALNUT)) for k in range(5)]; [beam(c, (x, -1.6, 2.6), (x, 1.6, 2.6), .09, W(WALNUT)) for x in (-1.3, 1.3)]; [lock(c, None, (r.uniform(-1.5, 1.5), r.uniform(-1.5, 1.5), 2.62), (r.uniform(-1, 1), r.uniform(-1, 1), .4), r.uniform(.4, .9), .24, tone(LEAF2, r.uniform(-7, 4)), fall=(r.uniform(-.4, .4), r.uniform(-.4, .4), -1), back=True) for _ in range(34)]; [c.ball((r.uniform(-1.5, 1.5), r.uniform(-1.5, 1.5), 2.68), .085, (0, 6, 30), 1) for _ in range(14)]; return c
@piece("urn", clip=1)
def urn(): c = new(170); lathe(c, None, (0, 0, 0), [(0, .88), (.24, .90), (.30, .84), (.20, .72), (.32, .50), (.12, .22), (.24, .12), (.26, 0)], 9, W(MARBLE)); [lock(c, None, (S_(a) * .12, C_(a) * .12, .86), (S_(a), C_(a), .6), .5, .13, tone(LEAF2, 5 * (a // 45 % 2)), fall=(S_(a), C_(a), .5), back=True) for a in range(0, 360, 45)]; return c
piece("orange", clip=2, low=False, label="Orange tree", examine="In fruit. It has been in fruit since the first night.")(lambda: (lambda c: (c.tube([((0, 0, 0), .08), ((0, 0, 1.3), .06)], 6, W(DARKWOOD)), box(c, (-.3, -.3, 0), (.3, .3, .42), W(TERRA)), crown(c, (0, 0, 1.75), (1.05, 1.05, .95), [LEAF, LEAF2], 8, 14, 7, 0, .22), [c.ball((S_(a) * .5, C_(a) * .5, 1.5 + .13 * (k % 5)), .08, (5, 7, 52), 1) for k, a in enumerate(range(0, 360, 40))], c)[-1])(new(171)))
