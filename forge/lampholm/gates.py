"""The nine gates of Lampholm: one for each world that is still there, a dark one, and one that is not finished (runs inside Blender)."""
from lbase import *
GATES = {}
def gate(key, name, examine, option="Enter"):
    def add(f): GATES[key] = dict(key=key, name=name, examine=examine, option=option, make=f); return f
    return add
def sheaf(c, x, y, z, s=1.0, lean=(0, 0)):
    g = c.rng
    for k in range(20): a = 137.5 * k; r = .11 * math.sqrt((k + .5) / 20); px, py = S_(a) * r, C_(a) * r; top = (x + px * 2.6 * s + lean[0], y + py * 2.6 * s + lean[1], z + s * g.uniform(.80, .98)); c.tube([((x + px * 1.8 * s, y + py * 1.8 * s, z), .014 * s), ((x + px * s, y + py * s, z + .42 * s), .014 * s), (top, .012 * s)], 3, tone((8, 5, 52), g.uniform(-8, 8))); c.tube([(top, .022 * s), ((top[0] + px * .6 * s, top[1] + py * .6 * s, top[2] + .16 * s), 0)], 4, tone((7, 5, 62), g.uniform(-6, 8)))
    c.tube([((x, y, z + .37 * s), .145 * s), ((x, y, z + .46 * s), .145 * s)], 8, (5, 4, 28))
def pumpkin(c, x, y, r, face=False, z=.0, col=(4, 7, 46)):
    for k in range(9): a = 40 * k; c.ball((x + S_(a) * r * .46, y + C_(a) * r * .46, z + r * .72), r * .58, tone(col, (-5, 3)[k % 2]), 1, (1, 1, 1.22), flat=False)
    c.tube([((x, y, z + r * 1.3), r * .14), ((x + .03, y, z + r * 1.62), r * .09)], 5, (15, 4, 24))
    if face: f = lambda u, w: (x + u * r, y - r * 1.04 + abs(u) * r * .28, z + w * r); [c.hull([f(u + e, w) if d == 0 else tuple(A(*f(u + e, w)) + A(0, -.02, 0)) for e, w in ((-.15, .82), (.15, .82), (0, 1.12)) for d in (0, 1)], HOT) for u in (-.36, .36)]; c.hull([tuple(A(*f(u, w)) + A(0, d, 0)) for u, w in ((-.52, .56), (.52, .56), (-.2, .32), (.2, .32), (0, .48)) for d in (0, -.03)], WARM)
@gate("harrowfield", "Harvest gate", "Wheat, pumpkins and good honest timber. Something has been scratched off the crossbeam.")
def harrowfield():
    c = rigged(1); step(c, (7, 2, 46)); veil(c, arch(1.0, 1.9, 2.75), [(6, 6, 40), (7, 6, 58), (8, 6, 82)])
    for s in (-1, 1): beam(c, (s * 1.22, 0, -.3), (s * 1.12, 0, 3.15), .26, W((5, 3, 26))); beam(c, (s * 1.18, 0, 2.05), (s * .50, 0, 2.98), .15, W((5, 3, 32))); sheaf(c, s * 1.30, -.30, .05, 1.35, (s * .10, -.04)); sheaf(c, s * 1.52, .12, .0, 1.1, (s * .2, 0)); [c.tube([((s * 1.17, -.17, z), .17), ((s * 1.17, -.17, z + .08), .17)], 7, (7, 3, 44)) for z in (2.0, 2.12)]
    beam(c, (-1.65, 0, 3.12), (1.65, 0, 3.12), .28, W((5, 3, 24))); beam(c, (-1.35, 0, 3.42), (1.35, 0, 3.42), .16, W((5, 3, 32)))
    for k in range(34): u = c.rng.uniform(-1.6, 1.6); s = (-1, 1)[k % 2]; c.hull([(u - .09, 0, 3.86), (u + .09, 0, 3.86), (u - .11 + .02 * (k % 5), s * .62, 3.40), (u + .11, s * .62, 3.36), (u, s * .33, 3.70)], tone((7, 4, 46), c.rng.uniform(-9, 9)))
    c.tube([((-1.66, 0, 3.86), .07), ((1.66, 0, 3.86), .07)], 6, (7, 4, 36)); pumpkin(c, -1.05, -.72, .30, True); pumpkin(c, 1.16, -.70, .23); pumpkin(c, .74, -.86, .15, col=(6, 6, 50)); pumpkin(c, 0, -.10, .22, True, 3.24)
    for k in range(9): u = -1.0 + .25 * k; z = 2.95 - .28 * (1 - (u / 1.0) ** 2); c.hull([(u - .10, -.19, z), (u + .10, -.19, z), (u, -.20, z - .24), (u, -.17, z - .05)], [(1, 6, 38), (8, 6, 56), (5, 6, 44)][k % 3])
    lamp(c, -1.52, -.05, 2.72, s=.95, hang=.4); return c
@gate("saltmourn", "Drowned gate", "The ribs of something large, or of a ship. They are wet, and it has not rained here.")
def saltmourn():
    c = rigged(2); r = c.rng; step(c, (36, 1, 40), (37, 2, 32)); veil(c, arch(.98, 1.6, 2.85), [(35, 5, 26), (33, 5, 44), (31, 4, 76)]); RIB, RIB2, WEED, BRONZE = (8, 1, 72), (9, 1, 58), (22, 4, 20), (28, 3, 34)
    for s in (-1, 1):
        for j, (yy, f) in enumerate(((0, 1), (.42, .84), (-.42, .80))): pts = [(1.30, -.3), (1.52, .8), (1.42, 1.8), (.98, 2.72), (.30, 3.22 if j == 0 else 3.05)]; c.tube([((s * x, yy, z * f + (0 if j == 0 else .05)), w) for (x, z), w in zip(pts, (.19, .20, .17, .13, .06))], 6, W([RIB, RIB2, RIB2][j], 8))
        for k in range(12): z = r.uniform(.1, 1.7); x = 1.44 + .1 * math.sin(z * 2); a = r.uniform(180, 360) if s < 0 else r.uniform(0, 180); c.tube([((s * x + S_(a) * .13, C_(a) * -.16, z), .07), ((s * x + S_(a) * .24, C_(a) * -.27, z + .03), .035)], 6, tone((40, 1, 70), r.uniform(-14, 8)))
        for k in range(7): u = s * (.45 + .14 * k); z = 3.12 - .11 * k * k * .33; c.tube([((u, -.08, z), .03), ((u + .03, -.14, z - r.uniform(.25, .5)), .035), ((u - .02, -.12, z - r.uniform(.6, 1.1)), 0)], 4, tone(WEED, r.uniform(-5, 9)))
        for z in (.55, .67, .79): c.tube([((s * 1.50, 0, z), .235), ((s * 1.50, 0, z + .09), .235)], 8, tone((7, 3, 46), r.uniform(-6, 4)))
    lathe(c, None, (0, 0, 2.52), [(.02, .62), (.10, .58), (.17, .46), (.20, .22), (.30, .02), (.31, -.04), (.0, .06)], 10, W(BRONZE, 8)); c.tube([((0, 0, 2.62), .03), ((.05, 0, 2.40), .06)], 5, IRONL); c.tube([((0, 0, 3.12), .04), ((0, 0, 3.32), .04)], 5, (7, 3, 40))
    o = A(1.05, -.95, .03); c.tube([(tuple(o + A(0, 0, .02)), .05), (tuple(o + A(.30, .32, 1.05)), .045)], 5, W((3, 3, 24))); c.tube([(tuple(o + A(-.36, .05, .34)), .02), (tuple(o + A(-.22, 0, .06)), .05), (tuple(o + A(0, 0, .0)), .065), (tuple(o + A(.26, .02, .05)), .05), (tuple(o + A(.40, .05, .32)), .02)], 5, W((3, 3, 24))); c.tube([(tuple(o + A(.12, .42, .92)), .03), (tuple(o + A(.44, .16, .98)), .03)], 5, W((3, 3, 24)))
    for k in range(6): a = r.uniform(0, 360); c.rock((S_(a) * 1.4, C_(a) * .75, .08), (.34, .3, .28), tone((37, 1, 30), r.uniform(-6, 8)), n=9)
    lamp(c, -1.02, -.42, 2.35, (33, 5, 74), .95, .5); return c
@gate("yulemourne", "Winter gate", "Garlands, bells, and a wreath. The snow on it does not melt. There are eleven names on the ribbon, and room for more.")
def yulemourne():
    c = rigged(3); r = c.rng; SNOW, RED, GREEN = (39, 0, 118), (0, 6, 36), (21, 4, 20); step(c, (39, 0, 92), (39, 0, 108)); veil(c, arch(1.0, 1.9, 2.85), [(38, 4, 40), (37, 3, 72), (39, 1, 112)])
    for s in (-1, 1):
        for k in range(13): a = 60 * k; z = .02 + .185 * k; c.hull([(s * 1.24 + S_(t) * .20, C_(t) * .20, z + h + (t % 360) / 360 * 0) for t in range(0, 360, 45) for h in (0, .185)], RED if k % 2 else (9, 0, 110))
        c.ball((s * 1.24, 0, 2.55), .24, (7, 6, 56), 1); c.ball((s * 1.24, 0, 2.72), .27, SNOW, 1, (1, 1, .55)); [c.rock((s * (1.24 + r.uniform(-.3, .3)), r.uniform(-.4, .4), .08), (.5, .45, .3), SNOW, n=10) for _ in range(4)]
    pts = [(1.24 * math.cos(math.pi * k / 18), 2.35 + 1.0 * math.sin(math.pi * k / 18)) for k in range(19)]
    for k, (x, z) in enumerate(pts): 
        for j in range(5): a = 72 * j + 31 * k; c.hull([(x + S_(a) * .08, C_(a) * .08, z), (x + S_(a) * .30, C_(a) * .27, z + .10 * C_(a * 2)), (x + S_(a + 34) * .15, C_(a + 34) * .15, z + .10), (x + S_(a - 34) * .15, C_(a - 34) * .15, z - .10)], tone(GREEN, r.uniform(-6, 9)))
        if k % 2: c.ball((x, -.26, z), .085, [(0, 7, 38), (7, 6, 62), (39, 1, 104)][k // 2 % 3], 1)
        if 3 < k < 15: c.rock((x, .02, z + .20), (.34, .40, .16), SNOW, n=9)
    for k in range(16): x = -1.1 + .147 * k; z = 2.35 + 1.0 * math.sqrt(max(0, 1 - (x / 1.24) ** 2)) - .16; c.tube([((x, .1, z), .035), ((x, .1, z - r.uniform(.2, .5)), 0)], 4, (37, 2, 104), alpha=50)
    for k in range(14): a = 360 * k / 14; c.ball((S_(a) * .30, -.34, 3.42 + C_(a) * .30), .115, tone(GREEN, r.uniform(-4, 9)), 1)
    for s in (-1, 1): c.hull([(0, -.46, 3.14), (s * .28, -.47, 3.28), (s * .28, -.47, 3.02), (0, -.40, 3.14)], RED); c.hull([(s * .02, -.45, 3.12), (s * .10, -.45, 2.72), (s * .24, -.45, 2.76), (s * .06, -.42, 3.12)], tone(RED, -8))
    c.ball((0, -.49, 3.14), .06, (7, 6, 62), 1)
    for x, y, s, a, b in ((-.98, -.82, .40, (0, 6, 34), (7, 6, 60)), (1.02, -.84, .34, (22, 5, 26), (0, 6, 40)), (.70, -.98, .22, (39, 4, 40), (9, 0, 110))): box(c, (x - s / 2, y - s / 2, .02), (x + s / 2, y + s / 2, .02 + s * .8), a, turn=x * 24); box(c, (x - s * .08, y - s * .52, .02), (x + s * .08, y + s * .52, .03 + s * .82), b, turn=x * 24); box(c, (x - s * .52, y - s * .08, .02), (x + s * .52, y + s * .08, .03 + s * .82), b, turn=x * 24)
    c.tube([((-1.24, 0, 2.62), .035), ((-1.62, -.1, 2.74), .03)], 5, IRONL); lamp(c, -1.62, -.1, 2.55, s=.95, hang=.2); return c
@gate("mascarelle", "Masked gate", "Marble and gilding. The mask above it has no holes for the eyes, and it is looking at you.")
def mascarelle():
    c = rigged(4); r = c.rng; MARB, GILD, GILD2, PLUM, PLUMD = (9, 1, 98), (7, 6, 56), (7, 5, 40), (50, 5, 32), (51, 5, 18); step(c, MARB, (2, 2, 66)); veil(c, arch(.92, 1.9, 2.75), [(51, 5, 26), (53, 5, 44), (56, 4, 80)])
    for s in (-1, 1):
        lathe(c, None, (s * 1.18, 0, .05), [(.30, 0), (.30, .14), (.23, .20), (.19, .30), (.17, 1.2), (.155, 2.0), (.21, 2.08), (.28, 2.24), (.28, 2.32)], 10, W(MARB, 5)); [c.tube([((s * 1.18, 0, z), w), ((s * 1.18, 0, z + .07), w)], 10, GILD) for z, w in ((.24, .235), (2.10, .235))]
        px = s * 1.62
        for k in range(16): c.hull([(px + S_(t) * .085, -.42 + C_(t) * .085, .02 + .2 * k + h + .0) for t in range(0, 360, 60) for h in (0, .2)], PLUM if k % 2 else (9, 1, 104))
        c.ball((px, -.42, 3.28), .13, GILD, 1); c.tube([((px, -.42, 3.36), .05), ((px, -.42, 3.58), 0)], 6, GILD)
        for k in range(5): u = s * (.98 - .11 * k); c.hull([(u - .07, -.20, 2.52), (u + .07, -.20, 2.52), (u + s * .10 - .05, -.24 - .05 * (k % 2), 1.55 + .20 * k), (u + s * .10 + .05, -.18, 1.55 + .20 * k), (u, -.30, 2.1)], tone(PLUM, (-6, 5)[k % 2]))
    n = 12; ring = [(math.pi * k / n) for k in range(n + 1)]
    for a, b in zip(ring, ring[1:]):
        for w0, w1, y, col in ((.95, 1.36, .20, MARB), (1.36, 1.46, .24, GILD), (.90, .97, .23, GILD2)): c.hull([(math.cos(t) * w, s * y, 2.36 + math.sin(t) * w * .86) for t in (a, b) for w in (w0, w1) for s in (-1, 1)], tone(col, r.uniform(-4, 3)))
    # the mask: half white, half gold, and a fan of feathers
    M = lambda u, w, d: (u, -.26 - d, 3.62 + w)
    for k in range(13): a = -78 + 13 * k; c.hull([M(S_(a) * .30, C_(a) * .30, -.06), M(S_(a - 6) * .86, C_(a - 6) * .90, -.04), M(S_(a) * 1.0, C_(a) * 1.04, -.05), M(S_(a + 6) * .86, C_(a + 6) * .90, -.04), M(S_(a) * .7, C_(a) * .7, .02)], [PLUM, GILD, (56, 5, 40)][k % 3])
    for s, col in ((-1, (9, 0, 112)), (1, GILD)):
        c.hull([M(0, .42, .10), M(s * .30, .40, .02), M(s * .42, .12, .0), M(s * .30, -.24, .02), M(s * .10, -.52, .08), M(0, -.54, .10), M(0, 0, .26), M(s * .2, .1, .16)], col, flat=False); c.hull([M(s * u, w, d) for u, w in ((.09, .06), (.18, .14), (.31, .09), (.19, .03)) for d in (.10, .23 - u * .35)], (0, 0, 5))
        c.hull([M(s * u, w, .20 - u * .4) for u, w in ((0, -.30), (.13, -.25), (.0, -.36))] + [M(0, -.32, .17)], (0, 6, 30)); c.hull([M(s * u, w, .30 - u * .45) for u, w in ((.14, .22), (.30, .25), (.22, .30))] + [M(s * .22, .25, .1)], GILD if s < 0 else (0, 0, 8))
    c.hull([M(-.05, .02, .22), M(.05, .02, .22), M(-.07, -.16, .22), M(.07, -.16, .22), M(0, -.12, .36)], (9, 0, 100)); lamp(c, -1.18, -.34, 1.98, (55, 4, 76), .9, .3); return c
@gate("asterfell", "Fallen gate", "Two stones and a piece of the sky. If you put your ear to it, somebody is humming.")
def asterfell():
    c = rigged(5); r = c.rng; STONE_, STARC, STARL = (43, 1, 34), (38, 4, 74), (9, 3, 116); step(c, (43, 1, 44), (15, 2, 34)); veil(c, [(-1.0, .08), (.98, .08), (.86, 1.6), (.66, 2.55), (0, 2.78), (-.70, 2.5), (-.90, 1.5)], [(41, 5, 30), (38, 5, 52), (9, 3, 104)])
    for s, h in ((-1, 2.9), (1, 2.7)):
        c.hull([(s * (x + r.uniform(-.05, .05)), y + r.uniform(-.05, .05), z) for x, y, z in ((1.02, -.32, -.3), (1.62, -.30, -.3), (1.04, .32, -.3), (1.60, .34, -.3), (.92, -.27, 1.5), (1.50, -.26, 1.4), (.94, .26, 1.5), (1.46, .28, 1.4), (.70, -.20, h), (1.18, -.18, h + .1), (.74, .2, h), (1.14, .2, h))], lambda n, p: tone(STONE_, round(12 * n.z) + round(grain(p, .4) * 8) + (16 if p.z > 2.6 and n.z > .3 else 0)))
        for k in range(5): z = .4 + .45 * k; x = 1.30 - .13 * z; c.hull([(s * (x - .12), -.33, z), (s * (x + .02), -.35, z + .22), (s * (x + .05), -.33, z + .19), (s * (x - .02), -.35, z - .06), (s * x, -.22, z + .06)], STARC, face=2)
        for k in range(6): x = s * r.uniform(1.1, 1.75); c.rock((x, r.uniform(-.7, .6), .06), (r.uniform(.2, .45),) * 3, tone(STONE_, r.uniform(-6, 10)), n=10)
        for k in range(9): x = s * r.uniform(1.15, 1.85); y = r.uniform(-.9, .2); c.tube([((x, y, 0), .02), ((x + r.uniform(-.06, .06), y, r.uniform(.2, .34)), .03), ((x, y, .42), 0)], 4, [(50, 4, 40), (48, 3, 56), (17, 3, 28)][k % 3])
    c.hull([(x, y, z) for x, y, z in ((-1.25, -.30, 2.86), (1.32, -.28, 2.74), (-1.20, .32, 2.86), (1.28, .30, 2.76), (-.95, -.22, 3.28), (1.0, -.2, 3.20), (-.9, .24, 3.26), (.95, .22, 3.18), (0, 0, 3.36))], lambda n, p: tone(STONE_, round(14 * n.z) + round(grain(p, .4) * 8)))
    def crystal(x, y, z, s, a, bone="veil"): d = lambda u, w, h: (x + (C_(a) * u - S_(a) * w) * s, y + (S_(a) * u + C_(a) * w) * s, z + h * s); c.hull([d(0, 0, 1), d(.30, 0, .15), d(0, .26, .1), d(-.28, 0, .12), d(0, -.28, .16), d(.05, 0, -.7)], lambda n, p: tone(STARC, round(26 * n.z) + (18 if n.x < 0 else 0)), bone=bone, face=2)
    crystal(0, 0, 4.02, .62, 15); [crystal(S_(a) * R, C_(a) * R * .6, 3.9 + .5 * C_(a * 2), .20, a) for a, R in ((40, .85), (110, 1.0), (200, .9), (290, 1.05), (340, .8))]; [c.hull([(0, 0, 4.02), (S_(a) * 1.0, .02, 4.05 + C_(a) * 1.0), (S_(a + 5) * .5, 0, 4.05 + C_(a + 5) * .5)], STARL, bone="veil", face=1, alpha=150) for a in range(0, 360, 45)]
    c.tube([((-1.2, -.2, 2.95), .03), ((-1.58, -.36, 3.0), .025)], 5, IRONL); lamp(c, -1.58, -.36, 2.7, (38, 4, 88), .95, .3); return c
@gate("sanctevere", "Blessed gate", "White stone and a gold ring. Everything about it says that you are safe. It says so quite often.")
def sanctevere():
    c = rigged(6); r = c.rng; WH, GL, BL = (9, 1, 104), (7, 6, 56), (39, 5, 32); step(c, WH, (9, 1, 92)); top = lambda t, w, base=1.75, rise=1.35: (w * math.cos(t) * (1 - .0 * t), base + rise * (w / 1.0) * math.sin(t))
    pts = [(-.94, .08), (.94, .08), (.94, 1.8), (.80, 2.35), (.46, 2.86), (0, 3.22), (-.46, 2.86), (-.80, 2.35), (-.94, 1.8)]; veil(c, pts, [(8, 5, 52), (8, 6, 78), (9, 3, 118)])
    out = lambda k: [(.94 + k, 0), (.94 + k, 1.8), (.80 + k * .95, 2.35 + k * .3), (.46 + k * .75, 2.86 + k * .7), (0, 3.22 + k * 1.25)]
    for s in (-1, 1):
        for lo, hi, y, col in ((.0, .16, .22, WH), (.16, .22, .27, GL), (.22, .42, .18, (9, 1, 92))):
            for (a, b), (d, e) in zip(zip(out(lo), out(lo)[1:]), zip(out(hi), out(hi)[1:])): c.hull([(s * x, t * y, z) for x, z in (a, b, d, e) for t in (-1, 1)], tone(col, r.uniform(-3, 3)))
        lathe(c, None, (s * 1.42, 0, 0), [(.26, 0), (.26, .2), (.17, .3), (.15, 2.3), (.22, 2.42), (.24, 2.6), (0, 3.6)], 8, W(WH, 5)); c.ball((s * 1.42, 0, 3.62), .08, GL, 1); [c.tube([((s * 1.42, 0, z), .20), ((s * 1.42, 0, z + .06), .20)], 8, GL) for z in (.32, 2.34)]
        c.hull([(s * 1.42 + u, -.21 - d, z) for u, z in ((-.17, 2.22), (.17, 2.22), (.17, .98), (0, .76), (-.17, .98)) for d in (0, .03)], BL); q = lambda u, o, z, s=s: (s * 1.42 + u, -.25 - o, z); ringsign(c, q, 0, 1.72, .13, GL, 0, .03)
        for k in range(4): x, y, h = s * (1.0 + .17 * k), -.92 + .08 * (k % 2), .18 + .09 * ((k * 2) % 3); c.tube([((x, y, 0), .05), ((x, y, h), .045)], 6, (9, 2, 100)); c.tube([((x, y, h), .012), ((x, y, h + .05), .03), ((x, y, h + .15), 0)], 5, HOT, bone="lamp", face=2, flat=False)
    q = lambda u, o, z: (u, -o, z); ringsign(c, q, 0, 4.16, .46, GL, -.05, .05); [c.hull([(S_(a) * .58, e, 4.16 + C_(a) * .58) for e in (-.03, .03)] + [(S_(a + 5) * .56, 0, 4.16 + C_(a + 5) * .56), (S_(a) * (.92 if a % 60 else .78), 0, 4.16 + C_(a) * (.92 if a % 60 else .78))], (8, 6, 70)) for a in range(0, 360, 30)]
    lamp(c, 0, -.42, 3.10, s=.9, hang=.3); c.tube([((0, -.42, 3.4), .03), ((0, -.1, 3.55), .03)], 4, GL); return c
@gate("faelwyn", "Two-tree gate", "A silver tree and a violet one. They have grown apart as far as they can, and at the top they are holding on to each other.")
def faelwyn():
    c = rigged(7); r = c.rng; step(c, (9, 0, 88), (22, 2, 46)); veil(c, [(-.96, .08), (.96, .08), (1.02, 1.2), (.86, 2.1), (.42, 2.72), (0, 2.9), (-.42, 2.72), (-.86, 2.1), (-1.02, 1.2)], [(23, 4, 30), (36, 2, 66), (48, 3, 100)])
    for s, who, col in ((-1, "silver", (43, 0, 90)), (1, "dusk", (45, 1, 40))):
        skin = lambda n, p, col=col: tone(col, round(grain(p, .5) * 6) - (22 if grain(p, .21) > .74 else 0)); path = [(1.42, -.2), (1.30, .5), (1.42, 1.3), (1.26, 2.1), (.86, 2.8), (.20, 3.18), (-.42, 3.26), (-.80, 3.08)]
        c.tube([((s * x, .07 * math.sin(3 * z) * s, z), w) for (x, z), w in zip(path, (.34, .24, .21, .19, .16, .12, .08, .03))], 7, skin); [c.tube([((s * 1.36, 0, .28), .13), ((s * 1.36 + S_(a) * .42, C_(a) * .42, .04), .07), ((s * 1.36 + S_(a) * .72, C_(a) * .70, -.06), .02)], 5, skin) for a in range(20, 380, 72)]
        boughs = [((1.40, 1.4), (2.0, .2, 2.3)), ((1.3, 2.0), (1.9, -.3, 3.0)), ((1.1, 2.5), (1.5, .3, 3.6)), ((.7, 2.95), (.8, -.2, 3.9)), ((.3, 3.2), (.2, .25, 3.95))]
        for (x, z), (a, b, h) in boughs:
            c.tube([((s * x, 0, z), .09), ((s * (x + a) / 2 + .04, b * .4, (z + h) / 2 + .1), .06), ((s * a, b, h), .02)], 5, skin)
            for k in range(17): t = 137.5 * k; R = .46 * math.sqrt((k + .5) / 17); p = A(s * a + S_(t) * R, b + C_(t) * R * .9, h + r.uniform(-.24, .26)); e = r.uniform(.15, .24); u = rotation((r.uniform(-50, 50), 0, r.uniform(0, 360))); c.hull([tuple(p + u @ A(*v) * e) for v in ((0, -1, 0), (.55, 0, .1), (0, 1.1, 0), (-.55, 0, .1), (0, 0, -.12))], LEAVES[who][k % 4])
        for k in range(6): x = s * r.uniform(1.0, 1.8); y = r.uniform(-1.0, -.2); c.tube([((x, y, 0), .015), ((x, y, .22), .012)], 3, (22, 4, 26)); [c.hull([(x, y, .22), (x + S_(a) * .09, y + C_(a) * .09, .27), (x + S_(a + 40) * .05, y + C_(a + 40) * .05, .24)], (10, 1, 116) if s < 0 else (49, 4, 64)) for a in range(0, 360, 72)]
    lantern_(c, .52, -.12, 2.86, "dusk", .7, .3); lantern_(c, .1, -.14, 2.95, "pale", .6, .25); lamp(c, -.50, -.14, 2.72, (21, 3, 92), .9, .35); return c
@gate("sundered", "Dark gate", "It was a ring, once. The pieces have not fallen down. They are waiting for something to be put back.")
def sundered():
    c = rigged(8); r = c.rng; BLK, CRACK, VIO = (47, 2, 12), (0, 7, 50), (54, 6, 44); step(c, (47, 1, 22), (47, 1, 16)); mid = 1.9; R0, R1 = 1.12, 1.60
    veil(c, [(S_(a) * 1.08, mid + C_(a) * 1.08 * 1.32) for a in range(0, 360, 24)], [(48, 6, 14), (54, 7, 30), (0, 7, 44)], dots=26)
    for k in range(13):
        a0, a1 = -166 + 25.6 * k + 1.5, -166 + 25.6 * (k + 1) - 1.5; push = [.0, .02, .10, .04, .22, .10, .34, .12, .26, .06, .12, .03, 0][k]; ty = r.uniform(-.14, .14); m = (a0 + a1) / 2; P = lambda a, R, y: (S_(a) * (R + push), y + ty, mid + C_(a) * (R + push) * 1.22)
        c.hull([P(a + r.uniform(-1.5, 1.5), R + r.uniform(-.07, .07), y) for a in (a0, m, a1) for R in (R0, R1) for y in (-.26, .26)], lambda n, p: tone(BLK, round(9 * n.z) + round(grain(p, .4) * 6)), bone="veil" if push > .2 else "all"); c.hull([P(m - 6, R0 + .02, -.28), P(m + 1, 1.38, -.31), P(m + 7, R1 - .04, -.28), P(m + 4, 1.36, -.28), P(m - 2, 1.30, -.2)], CRACK if k % 3 else VIO, bone="veil" if push > .2 else "all", face=2)
    for k in range(16): a = r.uniform(0, 360); R = r.uniform(1.95, 2.5); s = r.uniform(.07, .24); c.rock((S_(a) * R * .8, r.uniform(-.4, .4), mid + .5 + C_(a) * R * .95), (s, s, s * 1.3), tone(BLK, r.uniform(-3, 8)), n=8, bone="veil")
    for s in (-1, 1):
        c.hull([(s * x, y, z) for x, y, z in ((1.0, -.42, -.2), (1.74, -.38, -.2), (1.0, .42, -.2), (1.74, .38, -.2), (1.10, -.30, .62), (1.62, -.26, .50), (1.12, .3, .6), (1.6, .26, .52))], lambda n, p: tone(BLK, round(10 * n.z) + 3)); [c.tube([((s * (1.58 + .02 * k), -.40 + .05 * j, .52 - .06 * j), .02), ((s * (1.62 + .02 * k), -.48, .1), .02)], 4, IRONM) for k in range(2) for j in range(2)]
        for k in range(5): x = s * r.uniform(1.0, 1.8); y = r.uniform(-1.0, .5); c.tube([((x, y, 0), .07), ((x + r.uniform(-.1, .1), y, r.uniform(.25, .6)), 0)], 4, VIO if k % 2 else CRACK, face=2)
    c.tube([((-1.6, -.1, .4), .04), ((-1.9, -.2, 1.5), .035), ((-1.8, -.3, 2.2), .03), ((-1.55, -.36, 2.3), .025)], 5, IRONL); lamp(c, -1.55, -.36, 2.0, (0, 7, 50), .95, .3); return c
@gate("gildedclaw", "Gilded gate", "Red velvet, gold leaf and forty bulbs. There's a very long claw across the top, and it is beckoning.")
def gildedclaw():
    c = rigged(9); r = c.rng; GOLD, GOLD2, RED, REDD, COAL, BULB, CREAM = (7, 6, 58), (7, 6, 42), (0, 7, 34), (0, 7, 20), (0, 1, 12), (9, 5, 118), (9, 1, 104); step(c, COAL, RED); veil(c, arch(.98, 1.9, 2.75), [(2, 6, 30), (5, 6, 56), (9, 5, 100)])
    for s in (-1, 1):
        box(c, (s * 1.24 - .30, -.30, 0), (s * 1.24 + .30, .30, .34), COAL); box(c, (s * 1.24 - .22, -.22, .34), (s * 1.24 + .22, .22, 2.72), W(RED)); [box(c, (s * 1.24 + e * .20 - .035, -.25, .34), (s * 1.24 + e * .20 + .035, -.17, 2.72), GOLD) for e in (-1, 1)]; box(c, (s * 1.24 - .29, -.29, 2.66), (s * 1.24 + .29, .29, 2.86), W(GOLD)); [c.ball((s * 1.24, -.25, .55 + .235 * k), .062, BULB, 1) for k in range(9)]
        for k in range(4): u = s * (1.0 - .13 * k); c.hull([(u - .09, -.17, 2.74), (u + .09, -.17, 2.74), (s * 1.0 - .06, -.24 - .05 * (k % 2), 1.30 + .10 * k), (s * 1.0 + .06, -.18, 1.30 + .10 * k), (u + s * .05, -.30, 2.05)], (RED, REDD)[k % 2])
        c.tube([((s * 1.0, -.22, 1.30), .10), ((s * 1.0, -.22, 1.40), .10)], 7, GOLD); c.hull([(s * 1.0 - .10, -.24, .62), (s * 1.0 + .10, -.24, .62), (s * 1.0, -.18, 1.32), (s * 1.0, -.32, .70)], REDD)
        c.tube([((s * 1.52, -.72, .04), .17), ((s * 1.52, -.72, .10), .17), ((s * 1.52, -.72, .12), .035), ((s * 1.52, -.72, .86), .035)], 8, GOLD); c.ball((s * 1.52, -.72, .92), .085, GOLD, 1); c.tube([((s * 1.52, -.72, .84), .04), ((s * 1.40, -.55, .64), .045), ((s * 1.28, -.32, .84), .04)], 6, RED, flat=False)
    board = [(-1.62, 2.86), (1.62, 2.86), (1.62, 3.22), (.95, 3.50), (.55, 3.98), (-.55, 3.98), (-.95, 3.50), (-1.62, 3.22)]; c.hull([(x, y, z) for x, z in board for y in (-.16, .16)], W(COAL)); c.hull([(x * .93, y, 3.38 + (z - 3.38) * .84) for x, z in board for y in (-.21, .10)], W(RED))
    for (x0, z0), (x1, z1) in zip(board, board[1:] + board[:1]): n = max(1, round(math.hypot(x1 - x0, z1 - z0) / .24)); [c.ball((x0 + (x1 - x0) * k / n, -.20, z0 + (z1 - z0) * k / n), .062, BULB if k % 2 else GOLD, 1) for k in range(n)]
    [c.tube([((-.44 + .34 * k, -.25, 3.80 - .06 * k), .075), ((-.40 + .36 * k, -.31, 3.46 - .05 * k), .085), ((-.24 + .36 * k, -.29, 3.16 - .04 * k), .045), ((-.10 + .37 * k, -.27, 2.98 - .02 * k), 0)], 6, W(GOLD)) for k in range(3)]
    [c.tube([((-.94 + .11 * (k % 3) + .04 * (k // 3), -.62, .06 + .045 * (k // 3)), .085), ((-.94 + .11 * (k % 3) + .04 * (k // 3), -.62, .10 + .045 * (k // 3)), .085)], 8, [RED, GOLD, CREAM][k % 3]) for k in range(9)]; c.tube([((1.24, -.1, 2.5), .035), ((1.66, -.1, 2.62), .03)], 5, IRONL); lamp(c, 1.66, -.1, 2.44, s=.95, hang=.2); return c
RING = {"harrowfield": 216, "saltmourn": 252, "yulemourne": 288, "mascarelle": 324, "sundered": 0, "asterfell": 36, "sanctevere": 72, "faelwyn": 108, "gildedclaw": 144}
WORLD = dict(harrowfield="Harrowfield", saltmourn="Saltmourn", yulemourne="Yulemourne", mascarelle="Mascarelle", asterfell="Asterfell", sanctevere="Sanctevere", faelwyn="Faelwyn", gildedclaw="The Gilded Claw")
for k_, g_ in GATES.items():
    piece(f"gate_{k_}", size=(3, 3), clip=1, label=g_["name"], examine=g_["examine"], actions=[g_["option"]], light=(30, 20), anim="lampholm_gate")(lambda g=g_, a=RING[k_]: turned_(g["make"](), a))
    if k_ in WORLD: piece(f"back_{k_}", size=(3, 1), clip=1, label="Lampholm gate", examine="It is the same gate, from the other side. There is a light in it.", actions=["Enter"], light=(30, 20), anim="lampholm_gate")(g_["make"])
