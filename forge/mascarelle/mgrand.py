"""The great buildings of Mascarelle: the palace, the opera house, the bell tower and the gate to the Low Quarter (runs inside Blender)."""
from mtown import *
def dome(c, x, y, z, r, h, col, ribs=12, seed=1, top=True):
    g = random.Random(seed); prof = [(1.0, 0), (1.04, .18), (.96, .42), (.72, .70), (.38, .90), (.10, 1.0)]
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        for k in range(ribs): a0, a1 = 360 * k / ribs, 360 * (k + 1) / ribs; c.hull([(x + S_(a) * r * q * f, y + C_(a) * r * q * f, z + h * zz) for a in (a0, a1) for q, zz in ((r0, z0), (r1, z1)) for f in (1, .94)], tone(col, g.uniform(-4, 4) + 5 * (k % 2)), flat=True)
    for k in range(ribs): a = 360 * k / ribs; c.tube([((x + S_(a) * r * q * 1.02, y + C_(a) * r * q * 1.02, z + h * zz), .035 * r ** .5) for q, zz in prof], 4, W(GILT, 7), flat=False)
    if top: c.tube([((x, y, z + h * .97), .30 * r ** .4), ((x, y, z + h * 1.02 + .5), .22 * r ** .4)], 8, W(MARBLE)); c.tube([((x, y, z + h * 1.02 + .5), .34 * r ** .4), ((x, y, z + h * 1.02 + 1.0), .02)], 8, W(GILT, 7)); c.ball((x, y, z + h * 1.02 + 1.12), .14 * r ** .4, GILT, 1)
def column(c, x, y, z0, z1, r=.22, n=9, col=MARBLE):
    c.tube([((x, y, z0), r * 1.35), ((x, y, z0 + .16), r * 1.3)], n, W(GILT, 7)); c.tube([((x, y, z0 + .16), r), ((x, y, (z0 + z1) / 2), r * 1.03), ((x, y, z1 - .32), r * .84)], n, W(col), flat=False); c.tube([((x, y, z1 - .32), r * .86), ((x, y, z1 - .08), r * 1.45)], n, W(GILT, 8)); box(c, (x - r * 1.5, y - r * 1.5, z1 - .08), (x + r * 1.5, y + r * 1.5, z1), W(MARBLE2))
def bigside(c, f, half, at, z0, z1, col, rows, gap=1.5, seed=1, trim=GILT, skip=lambda k, j: False, masked=lambda k, j: False):
    """One long wall with rows of windows: rows of (height, how tall)."""
    q = side(f, at); r = random.Random(seed); m = max(2, round(half)); [plate(c, q, [(-half + 2 * half * (k + e) / m, y) for e in (0, 1) for y in (a, b)], -.12, .02, lambda n, p: tone(col, round(grain(p, .33) * 5) - round(6 * max(0, grain(p, .17))))) for k in range(m) for a, b in ((z0, (z0 + z1) / 2), ((z0 + z1) / 2, z1))]
    n = int((2 * half - .6) / gap); us = [(-(n - 1) / 2 + k) * gap for k in range(n)]
    for j, (z, tall) in enumerate(rows):
        for k, u in enumerate(us):
            if skip(k, j): continue
            if masked(k, j): mask(c, q, u, z + tall * .5, 1.2, mood=[1, -1][(k + j) % 2], out=.02)
            else: window(c, q, u, z, .32, tall, trim, LIT if r.random() > .10 else (4, 2, 10))
        plate(c, q, [(s * (half + .08), y) for s in (-1, 1) for y in (z + tall + .22, z + tall + .34)], 0, .12, W(trim, 7))
    plate(c, q, [(s * (half + .1), y) for s in (-1, 1) for y in (z0, z0 + .45)], 0, .14, W(MARBLE2)); plate(c, q, [(s * (half + .25), y) for s in (-1, 1) for y in (z1 - .16, z1 + .04)], 0, .28, W(MARBLE)); plate(c, q, [(s * (half + .2), y) for s in (-1, 1) for y in (z1 - .28, z1 - .16)], 0, .18, W(trim, 7))
    [plate(c, q, [(u + gap / 2 + e, y) for e in (-.10, .10) for y in (z0 + .45, z1 - .28)], 0, .10, W(MARBLE)) for u in us[:-1:2]]
def parapet(c, w, d, z):
    for f in range(4): half, at = (w / 2, d / 2) if f % 2 == 0 else (d / 2, w / 2); q = side(f, at); n = max(2, round(half)); plate(c, q, [(s * half, y) for s in (-1, 1) for y in (z + .5, z + .62)], -.12, .10, W(MARBLE)); [c.tube([(q(-half + 2 * half * k / (n * 3), 0, z), .06), (q(-half + 2 * half * k / (n * 3), 0, z + .5), .05)], 5, W(MARBLE), flat=False) for k in range(n * 3 + 1)]; [c.tube([(q(-half + 2 * half * k / n, 0, z), .12), (q(-half + 2 * half * k / n, 0, z + .7), .10), (q(-half + 2 * half * k / n, 0, z + 1.15), 0)], 6, W(GILT, 8)) for k in range(n + 1)]
@gilt("palace_wing", size=(10, 8), clip=2, low=False, light=(26, 18))
def palace_wing(still):
    c = new(201); [bigside(c, f, 5 if f % 2 == 0 else 4, 4 if f % 2 == 0 else 5, 0, 6.6, RED_, ((.75, 1.7), (3.4, 2.1)), 1.55, 201 + f, masked=lambda k, j: j == 1 and k in (0, 5)) for f in (0, 1, 2, 3)]; hip(c, 10, 8, 6.7, 1.5, TERRA, .30, 201); parapet(c, 10.3, 8.3, 6.65); balcony(c, side(0, 4), 0, 3.3, 2.2, .7); return c
@gilt("palace_mid", size=(12, 9), clip=2, low=False, light=(28, 18), label="Palazzo Valcorin", examine="A hundred windows, and somebody dancing behind every one of them.")
def palace_mid(still):
    """The front of the Count's palace: a sun with a face over the door."""
    c = new(210); r = c.rng; [bigside(c, f, 6 if f % 2 == 0 else 4.5, 4.5 if f % 2 == 0 else 6, 0, 8.2, DRED if f == 0 else RED_, ((.75, 1.7), (3.4, 2.1), (6.35, 1.1)), 1.55, 210 + f, skip=lambda k, j, f=f: f == 0 and (2 <= k <= 4)) for f in range(4)]
    box(c, (-6.2, -4.7, 8.1), (6.2, 4.7, 8.25), W(MARBLE2)); parapet(c, 12.4, 9.4, 8.25); [c.tube([((0, .6, 8.2), 3.2), ((0, .6, 9.6), 3.2)], 16, W(RED_), flat=True)]; [window(c, lambda u, o, z, a=a: (S_(a) * (3.16 + o) + C_(a) * u, .6 + C_(a) * (3.16 + o) - S_(a) * u, z), 0, 8.45, .26, .95) for a in range(0, 360, 30)]; c.tube([((0, .6, 9.55), 3.42), ((0, .6, 9.75), 3.42)], 16, W(GILT, 7), flat=True); dome(c, 0, .6, 9.7, 3.3, 3.4, TEAL, 16, 3)
    q = side(0, 4.5); [column(c, x, -5.05, .0, 4.6, .26) for x in (-2.35, -1.45, 1.45, 2.35)]; plate(c, q, [(-2.75, 4.6), (2.75, 4.6), (-2.75, 4.95), (2.75, 4.95)], 0, .95, W(MARBLE)); plate(c, q, [(-2.85, 4.95), (2.85, 4.95), (-2.85, 5.08), (2.85, 5.08)], 0, 1.02, W(GILT, 7)); plate(c, q, ogee(1.18, 3.7, 0), .0, .06, W(GILT, 8)); plate(c, q, ogee(1.0, 3.4, 0), .05, .09, (0, 4, 7))
    for s in (-1, 1): plate(c, q, [(s * .04, .04), (s * .92, .04), (s * .04, 3.0), (s * .92, 2.5)], .08, .14, W((0, 5, 17))); [plate(c, q, [(s * (.14 + .0), z), (s * .82, z), (s * .14, z + .55), (s * .82, z + .55)], .13, .17, W(GILT, 8)) for z in (.25, .95, 1.65)]; swag(c, q(s * .2, .35, 4.5), q(s * 1.35, .35, 4.1), RED_, .7, .5, 8)
    mask(c, side(0, 5.55), 0, 6.75, 3.0, face=GILT, trim=(7, 5, 40), mood=1, rays=24, lips=DRED); return c
@gilt("palace_tower", size=(5, 5), clip=2, low=False)
def palace_tower(still):
    c = new(220); [bigside(c, f, 2.5, 2.5, 0, 9.0, ROSE, ((.75, 1.7), (3.4, 2.1), (6.4, 1.6)), 1.5, 220 + f, masked=lambda k, j: False) for f in range(4)]; c.tube([((0, 0, 9.0), 2.3), ((0, 0, 9.9), 2.3)], 12, W(MARBLE2), flat=True); parapet(c, 5.3, 5.3, 9.0); dome(c, 0, 0, 9.85, 2.3, 2.7, TEAL, 12, 5); return c
piece("palace_door", size=(3, 1), clip=0, low=False, label="Palace doors", examine="They only open inwards.", actions=("Enter", "Listen"))(lambda: (lambda c: (box(c, (-1.45, -.45, -.02), (1.45, .5, .10), W(MARBLE)), box(c, (-1.0, -.40, .10), (1.0, .5, .125), W(RED_)), c)[-1])(new(221)))
@gilt("campanile", size=(5, 5), clip=2, low=False, label="Bell tower", examine="The clock has a face, and the face has no hands. It is always a little before midnight.")
def campanile(still):
    c = new(230); r = c.rng; col = lambda n, p: tone(BRICK, round(grain(p, .4) * 6) + (4 if int(p.z * 2.5) % 2 else -2)); box(c, (-2.3, -2.3, 0), (2.3, 2.3, .7), W(MARBLE2)); [box(c, (-1.9, -1.9, z), (1.9, 1.9, z + 1.3), col) for z in np.arange(.7, 11.0, 1.3)]; [box(c, (sx * 1.9 - .18, sy * 1.9 - .18, .7), (sx * 1.9 + .18, sy * 1.9 + .18, 11.1), W(MARBLE2)) for sx in (-1, 1) for sy in (-1, 1)]
    for f in range(4):
        q = side(f, 1.9); [window(c, q, 0, z, .17, .95, MARBLE, (4, 2, 10), False) for z in (2.0, 4.4)]; mask(c, q, 0, 8.7, 2.6, face=(8, 1, 80), mood=0, rays=12); [plate(c, q, [(S_(a) * 1.55 - .07, 8.7 + C_(a) * 1.55 - .07), (S_(a) * 1.55 + .07, 8.7 + C_(a) * 1.55 - .07), (S_(a) * 1.55, 8.7 + C_(a) * 1.55 + .12)], 0, .08, GILT) for a in range(0, 360, 30)]
        [column(c, *[(x, y) for x, y, _ in (q(u, -.15, 0),)][0], 11.3, 13.6, .17) for u in (-1.6, -.55, .55, 1.6)]
    box(c, (-2.2, -2.2, 11.05), (2.2, 2.2, 11.3), W(MARBLE)); box(c, (-2.2, -2.2, 13.6), (2.2, 2.2, 13.9), W(MARBLE)); lathe(c, None, (0, 0, 11.7), [(0, 1.3), (.25, 1.3), (.42, .9), (.55, .35), (.85, .0), (.75, -.02)], 12, W(BRONZE, 7), lining=SOOT); [c.hull([(sx * 2.0, sy * 2.0, 13.9) for sx in (-1, 1) for sy in (-1, 1)] + [(0, 0, 17.4)], lambda n, p: tone(TEAL, -4 + round(n.x * 5)), flat=True)]; c.ball((0, 0, 17.5), .22, GILT, 1); c.tube([((0, 0, 17.5), .04), ((0, 0, 18.5), .02)], 4, GILT); return c
@gilt("top_opera", size=(16, 12), clip=0, up=UP, plane=1, low=False)
def top_opera(still):
    """The opera house from above: a pediment with the two old masks, and behind it a dome."""
    c = upper(16, 12, ROSE, tall=3.4, seed=240, rise=1.6, balconies=(), pots=(), roofed=True, gap=1.6); z = WALL + 3.4; q = side(0, 6); [column(c, x, -6.35, 0 + .02, z - .1, .24) for x in (-6.4, -3.9, -1.6, 1.6, 3.9, 6.4)]
    plate(c, q, [(-7.3, z - .1), (7.3, z - .1), (-7.3, z + .3), (7.3, z + .3)], -.1, .85, W(MARBLE)); plate(c, q, [(-7.3, z + .3), (7.3, z + .3), (0, z + 3.3)], .1, .75, W(DRED)); [c.hull([q(s * x, o, zz) for x, zz in ((7.5, z + .25), (7.5, z + .55), (0, z + 3.3), (0, z + 3.65)) for o in (.0, .95)], W(GILT, 7), flat=True) for s in (-1, 1)]; mask(c, side(0, 6.78), -1.25, z + 1.35, 1.9, mood=1); mask(c, side(0, 6.78), 1.25, z + 1.25, 1.9, face=(9, 0, 60), mood=-1)
    dome(c, 0, 1.4, z + 1.5, 2.9, 2.6, TEAL, 14, 6); return c
@gilt("top_chapel", size=(7, 9), clip=0, up=UP, plane=1, low=False)
def top_chapel(still):
    c = upper(7, 9, (8, 1, 52), tall=1.9, seed=245, rise=1.4, balconies=(), pots=(), trim=MARBLE, gap=1.7); z = WALL + 1.9; box(c, (-.9, -3.9, z), (.9, -2.4, z + 2.2), W(MARBLE2)); [plate(c, side(0, 3.9), ogee(.45, 1.3, z + .55), 0, .03, SOOT)]; lathe(c, None, (0, -3.95, z + .75), [(0, .6), (.18, .5), (.30, .05), (.26, 0)], 9, W(BRONZE)); c.hull([(x, y, z + 2.2) for x in (-1.05, 1.05) for y in (-4.05, -2.25)] + [(0, -3.15, z + 3.7)], W(TERRA), flat=True); beam(c, (0, -3.15, z + 3.6), (0, -3.15, z + 4.5), .07, IRONW); beam(c, (-.25, -3.15, z + 4.2), (.25, -3.15, z + 4.2), .07, IRONW); return c

# ---------------------------------------------------------------- the Low Quarter's gate
PLAGUE = (3, 2, 18)
@piece("plaguewall", shape=0, clip=2, low=False)
def plaguewall(): c = new(250); x = -.5; r = c.rng; stones(c, -.5, .5, 0, 3.3, x, .17, PLAGUE, .24, 250, 6); [c.tube([((x, y, 3.25), .03), ((x + .02, y, 3.85), 0)], 4, IRONW) for y in (-.34, 0, .34)]; box(c, (x - .24, -.51, 3.2), (x + .24, .51, 3.34), W(SOOT)); return c
@piece("plaguewall2", shape=0, clip=2, low=False)
def plaguewall2(): c = plaguewall(); [c.hull([(-.5 + s * .19, a, z) for a, z in p] + [(-.5 + s * .14, 0, 1.6)], (0, 6, 24), flat=True) for s in (-1, 1) for p in (((-.36, .9), (-.24, .85), (.36, 2.2), (.24, 2.3)), ((.36, .95), (.24, .85), (-.36, 2.25), (-.24, 2.3)))]; return c
@piece("plaguegate", size=(5, 1), clip=2, low=False, label="Plague gate", examine="Chained, barred, nailed and bricked. From this side.", actions=("Open", "Listen", "Read"))
def plaguegate():
    c = new(251); r = c.rng; [box(c, (s * 2.05 - .42, -.48, .36 * k), (s * 2.05 + .42, .48, .35 + .36 * k), tone(PLAGUE, r.uniform(-5, 6)), rough=.015) for s in (-1, 1) for k in range(11)]
    pts = [(1.75 * math.cos(t), 2.9 + 1.25 * math.sin(t)) for t in np.linspace(0, math.pi, 10)]; [c.hull([(x * f, y, 2.9 + (z - 2.9) * f) for x, z in (a, b) for f in (.93, 1.28) for y in (-.5, .5)], tone(PLAGUE, r.uniform(-4, 9)), flat=True) for a, b in zip(pts, pts[1:])]
    [box(c, (-1.7 + .34 * k, -.12, 0), (-1.38 + .34 * k, .12, 2.9 + 1.1 * math.sqrt(max(0, 1 - ((-1.54 + .34 * k) / 1.75) ** 2))), tone(DARKWOOD, r.uniform(-3, 6)), flat=True) for k in range(10)]; [box(c, (-1.7, -.20, z), (1.7, .20, z + .16), W(IRONW)) for z in (.5, 1.7, 2.9)]
    [c.hull([(a, -.24, z) for a, z in p] + [(0, -.18, 1.8)], (0, 6, 26), flat=True) for p in (((-1.2, .7), (-.95, .55), (1.2, 2.95), (.95, 3.1)), ((1.2, .7), (.95, .55), (-1.2, 2.95), (-.95, 3.1)))]; [chain(c, None, (s * -1.6, -.28, 1.0), (s * 1.6, -.28, 2.4), IRONW, .045) for s in (-1, 1)]; lathe(c, None, (0, -.36, 1.52), [(.0, .42), (.2, .4), (.24, .05), (0, 0)], 8, W(BRONZE))
    m = side(0, .55); c.hull([m(S_(a) * .42, 0, 4.55 + C_(a) * .42) for a in range(0, 360, 30)] + [m(0, .22, 4.6)], W((8, 1, 58)), flat=False); c.tube([(m(0, .1, 4.5), .17), (m(0, .5, 4.35), .10), (m(0, .95, 4.05), 0)], 7, W((8, 1, 50)), flat=False); [c.ball(m(s * .18, .17, 4.65), .085, (0, 5, 22), 1) for s in (-1, 1)]; return c
@piece("notice", size=(1, 1), clip=1, label="Plague notice", examine="Signed, sealed, and only nailed up on the outside.", actions=("Read",))
def notice(): c = new(252); beam(c, (0, 0, 0), (0, 0, 1.7), .10, W(DARKWOOD)); box(c, (-.42, -.10, .85), (.42, -.04, 1.65), W(WALNUT)); box(c, (-.34, -.125, .92), (.34, -.10, 1.60), (8, 2, 66)); [box(c, (-.27, -.135, 1.48 - .10 * k), (-.27 + [.5, .42, .54, .3, .46][k], -.12, 1.505 - .10 * k), (4, 2, 14)) for k in range(5)]; c.tube([((.18, -.14, .99), .06), ((.18, -.12, .99), .06)], 8, (0, 6, 26)); return c
@piece("shrine", clip=1, label="Candles at the wall", examine="Somebody rich comes here, when nobody is looking.")
def shrine(): c = new(253); r = c.rng; box(c, (-.42, -.2, 0), (.42, .4, .16), W(MARBLE2)); [flame(c, r.uniform(-.34, .34), r.uniform(-.14, .3), .16, r.uniform(.7, 1.4), False, .035) for _ in range(8)]; mask(c, side(0, -.32), 0, .55, .7, mood=-1); return c
piece("islet", size=(3, 3), clip=2, low=False)(lambda: (lambda c: ([c.rock((x, y, .1), (1.6, 1.5, 1.0), tone(MARBLE2, -20 + 6 * k), n=12) for k, (x, y) in enumerate(((-.5, .3), (.6, -.4), (.2, .7)))], [c.tube([((x, y, .4), .4), ((x, y, 2.8 + z), 0)], 6, LEAF3, flat=True) for x, y, z in ((-.5, .2, .4), (.5, -.2, 0), (.1, .8, .9))], c)[-1])(new(254)))
@gilt("far_house", size=(5, 4), clip=2, low=False)
def far_house(still): c = new(255); h = 4.4; [bigside(c, f, 2.5 if f % 2 == 0 else 2, 2 if f % 2 == 0 else 2.5, -.8, h, [OCHRE, ROSE][0], ((.6, 1.1), (2.4, 1.2)), 1.3, 255 + f) for f in range(4)]; hip(c, 5, 4, h, 1.1, TERRA, .2, 255, .7); return c
@piece("dead_house", size=(5, 4), clip=2, low=False)
def dead_house():
    """What stands behind the plague wall: no light, boards, and a cross on the door."""
    c = new(256); h = 4.4; r = c.rng
    for f in range(4):
        half, at = (2.5, 2) if f % 2 == 0 else (2, 2.5); bigside(c, f, half, at, -.8, h, (6, 1, 26), (), 1.3, 256 + f, MARBLE2); q = side(f, at)
        for z in (.6, 2.4):
            for u in (-1.3, 0, 1.3): window(c, q, u, z, .32, 1.1, (6, 1, 20), (4, 1, 6), False); r.random() < .6 and [c.hull([q(u + s * .5, o, z + .2 + .35 * k + e + s * r.uniform(-.1, .1)) for s in (-1, 1) for o in (.05, .09) for e in (0, .14)], tone(WALNUT, r.uniform(-4, 5))) for k in range(2)]
    q = side(0, 2); [c.hull([q(a, o, z) for a, z in p for o in (.05, .08)], (0, 6, 24)) for p in (((-.6, 1.8), (-.4, 1.7), (.6, 3.4), (.4, 3.5)), ((.6, 1.8), (.4, 1.7), (-.6, 3.4), (-.4, 3.5)))]; hip(c, 5, 4, h, 1.1, (4, 2, 18), .2, 255, .7); return c
