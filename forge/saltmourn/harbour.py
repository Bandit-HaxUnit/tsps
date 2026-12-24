"""The harbour and what the sea brought: boats, wrecks, the lighthouse, the church, stalls and gear (runs inside Blender)."""
from houses import *
def hullrows(l, w, h, n=13, m=9, sheer=.5, stern=.62, keel=0.0, full=2.4):
    """Rows across a boat from stern (-y) to prow (+y): each a list of points from one gunwale under the keel to the other."""
    rows = []
    for y in np.linspace(-1, 1, n):
        b = (1 - max(0, y) ** full) * (1 - (1 - stern) * max(0, -y) ** 3); b = max(b, .03); up = h + sheer * h * abs(y) ** 2.2
        rows.append([(math.copysign(abs(t) ** .75, t) * w / 2 * b, y * l / 2, keel + (up - keel) * abs(t) ** 2.4 + (.25 * h * max(0, y) ** 6)) for t in np.linspace(-1, 1, m)])
    return rows
def boat(c, l, w, h, out=TAR, trim=(37, 3, 28), inner=DECK, **k):
    rows = hullrows(l, w, h, **k); top = max(p[2] for p in rows[len(rows) // 2])
    lofted(c, rows, lambda n, p: tone(trim if p.z > top * .78 else out, round(grain(p, .8) * 6)), None, lambda p: (p.x, p.y * .15, -.5)); lofted(c, [[(x * .90, y * .97, z + .05) for x, y, z in r] for r in rows], W(inner, 6), None, lambda p: (-p.x, -p.y * .1, .8))
    for s in (0, -1): [beam(c, a[s], b[s], .08, W(SILVER, 6)) for a, b in zip(rows, rows[1:])]
    return rows
@piece("rowboat", size=(2, 4), clip=1, floats=True)
def rowboat():
    c = new(101); boat(c, 3.9, 1.5, .55); [box(c, (-.62, y - .13, .34), (.62, y + .13, .40), W(DECK)) for y in (-.7, .5)]; beam(c, (-.35, -1.2, .46), (.15, 1.2, .50), .05, SILVER); beam(c, (.35, -1.3, .46), (-.05, 1.1, .52), .05, SILVER); [c.hull([(x + a, y, z) for a in (-.09, .09) for y, z in ((1.05, .50), (1.45, .52), (1.45, .56), (1.05, .54))], SILVER) for x in (.13, -.04)]
    [c.tube([((S_(a) * r_, -1.35 + C_(a) * r_, .22 + .04 * k), .03) for a in range(0, 361, 45)], 4, ROPE) for k, r_ in enumerate((.26, .24, .2))]; return c
@piece("ferry", size=(3, 7), clip=1, floats=True, label="Pell's ferry", examine="She has carried most of Saltmourn, one way or the other.", actions=("Board",))
def ferry():
    c = new(102); boat(c, 7.2, 2.5, .95, (5, 2, 22), (22, 2, 30), n=17); [box(c, (-1.05, y - .16, .55), (1.05, y + .16, .62), W(DECK)) for y in (-2.2, -.9, .4)]; c.tube([((0, 1.5, .2), .13), ((.04, 1.52, 4.2), .08)], 7, W(OAK, 6), flat=True)
    c.tube([((-.15, .9, 3.6), .055), ((.05, -2.6, 2.2), .055)], 5, W(SILVER), flat=True); rows = [[(.10 * math.sin(u * 7) + .06, 1.2 - 3.6 * u, 3.55 - 1.3 * u - v * (.42 + .10 * math.sin(u * 19))) for u in np.linspace(0, 1, 10)] for v in (0, .5, 1)]; [lofted(c, rows, lambda n, p: tone(SAIL, round(grain(p, .6) * 7) - 10), None, lambda p, s=s: (s, 0, 0)) for s in (-1, 1)]
    beam(c, (0, 3.35, 1.4), (0, 3.6, 2.6), .09, W(OAK)); lantern(c, (0, 3.62, 2.25), 1.6, .05); beam(c, (0, -3.5, .6), (0, -3.9, 1.7), .10, W(OAK)); [c.tube([((0.04, 1.52, 4.0), .02), ((x, y, 1.15), .02)], 3, ROPE) for x, y in ((1.05, .2), (-1.05, .2), (0, 3.3))]; [barnacles(c, (s * 1.12, y, .35), 7, .25, .045, seed=k, axis="x", side=s) for k, (s, y) in enumerate(((1, -1), (-1, .5)))]; return c
@piece("buoy", size=(1, 1), clip=1, floats=True, label="Bell buoy", examine="It rings when the water moves. Usually.")
def buoy(): c = new(103); c.tube([((0, 0, -.1), .28), ((0, 0, .15), .46), ((0, 0, .5), .38), ((0, 0, .58), .15)], 9, lambda n, p: tone((3, 4, 30) if int(p.z * 5) % 2 else CHALK, round(grain(p) * 6) - 8), flat=True); [beam(c, (S_(a) * .30, C_(a) * .30, .5), (S_(a) * .07, C_(a) * .07, 1.55), .05, RUST) for a in (0, 90, 180, 270)]; lathe(c, None, (0, 0, 1.02), [(.04, .30), (.12, .24), (.15, .06), (.21, 0)], 8, BRONZE); lantern(c, (0, 0, 1.52), .9); weed(c, (0, -.4, .15), 5); return c
@piece("jetty", size=(2, 4), clip=0, plane=1, up=0, low=False)
def jetty(): c = new(104); r = c.rng; [box(c, (-1.0, -2 + .25 * k, -.06), (1.0, -1.765 + .25 * k, .03), tone(DECK if r.random() < .7 else SILVER, r.uniform(-9, 7)), rough=.014) for k in range(16)]; [c.tube([((x, y, -2.4), .13), ((x + .03, y, .62), .11)], 7, lambda n, p: tone(SCUM if p.z < -.45 else DECK, round(grain(p) * 6)), flat=True) for x in (-1.0, 1.0) for y in (-1.8, .2)]; [barnacles(c, (x, y - .12, -.75), 8, .12, .04, seed=k) for k, (x, y) in enumerate(((-1, -1.8), (1, .2)))]; beam(c, (-1, -1.8, -1.6), (1, -1.8, -.5), .10, W(WET)); [c.tube([((s * 1.0, -1.8 + 3.7 * t, .50 - .20 * math.sin((t * 2 % 1) * 3.14)), .03) for t in np.linspace(0, 1, 13)], 4, ROPE) for s in (-1, 1)]; return c
@piece("ropebridge", size=(8, 2), clip=0, plane=1, up=0, low=False)
def ropebridge():
    c = new(105); r = c.rng; dip = lambda x: -.55 * (1 - (x / 4.0) ** 2)
    for k in range(26):
        x = -3.95 + 7.9 * (k + .5) / 26
        if k in (9, 17): continue
        t = r.uniform(-.05, .05); c.hull([(x + e, y, dip(x) + q + t * y) for e in (-.125, .125) for y in (-.72, .72) for q in (-.05, .02)], tone(SILVER, r.uniform(-14, 5)), flat=True)
    for s in (-1, 1): [c.tube([((x, s * .76, dip(x) + q), .035) for x in np.linspace(-4.1, 4.1, 15)], 4, tone(ROPE, -6)) for q in (0, .82)]; [c.tube([((x, s * .76, dip(x)), .018), ((x + .1, s * .76, dip(x) + .82), .018)], 3, ROPE) for x in np.linspace(-3.6, 3.6, 13)]; [c.tube([((x, s * .80, -.6), .12), ((x, s * .82, 1.25), .10)], 6, W(DECK, 7), flat=True) for x in (-4.0, 4.0)]
    return c
def rubble(c, n, w, d, seed, col=SLAB, big=.5):
    r = random.Random(seed); [c.rock((r.uniform(-w, w), r.uniform(-d, d), .06), (big * r.uniform(.5, 1.2), big * r.uniform(.5, 1.1), big * r.uniform(.3, .8)), tone(col if k % 3 else SCUM, r.uniform(-10, 6)), turn=(0, 0, r.uniform(0, 90)), n=9) for k in range(n)]
# ---------------------------------------------------------------- the landmarks
@piece("lighthouse", size=(6, 6), low=False, label="Lighthouse", examine="The lamp is lit. It has been lit every night for eleven years.", actions=("Knock",))
def lighthouse():
    """Twelve tiles of banded stone, cracked down one side, with its lamp burning."""
    c = new(110); r = c.rng; H_ = 9.6; rad = lambda z: 2.35 - .115 * z + .5 * max(0, 1 - z / 1.1) ** 2; n = 14; z = row = 0
    while z < H_:
        h = .48; band = int(z / 1.92) % 2
        for i in range(n):
            a0, a1 = 360 / n * (i + .5 * (row % 2)), 360 / n * (i + 1 + .5 * (row % 2)); am = (a0 + a1) / 2 % 360
            if abs(am - 200 - 12 * math.sin(z * 1.1)) < 11 and 2.4 < z < 7: continue                                      # the crack
            if (abs(am - 180) < 15 and z < 1.9): continue
            e = r.uniform(-.03, .03); c.hull([(S_(a) * f, C_(a) * f, zz) for a in (a0 + .5, a1 - .5) for zz, q in ((z + .01, z), (z + h - .01, z + h)) for f in (rad(q) + e, rad(q) - .35)], tone((3, 4, 30) if band else CHALK, r.uniform(-9, 4) - (14 if z < 1 else 0) - (6 if not band else 0)), flat=True)
        z += h; row += 1
    c.tube([((0, 0, 0), rad(0) - .3), ((0, 0, H_), rad(H_) - .28)], 10, (32, 1, 14), flat=True); box(c, (-.42, -rad(0) + .25, 0), (.42, -rad(0) + .45, 1.75), W((22, 3, 24))); [box(c, (-.44, -rad(0) + .20, q), (.44, -rad(0) + .27, q + .07), RUST) for q in (.35, 1.25)]; c.hull([(x, y, z) for y in (-rad(0) - .05, -rad(0) + .5) for x, z in ((-.62, 1.75), (.62, 1.75), (-.45, 2.1), (.45, 2.1))], CHALK); box(c, (-.8, -rad(0) - .45, 0), (.8, -rad(0) + .3, .14), SLAB)
    for a, q in ((180, 3.3), (90, 4.6), (270, 5.6), (180, 7.6), (0, 3.4)): f = rad(q) + .02; c.hull([(S_(a) * f * e + C_(a) * u, C_(a) * f * e - S_(a) * u, zz) for e in (.9, 1.015) for u, zz in ((-.16, q), (.16, q), (-.16, q + .5), (.16, q + .5), (0, q + .72))], LIT)
    c.tube([((0, 0, H_ - .1), rad(H_) + .1), ((0, 0, H_ + .12), rad(H_) + .75), ((0, 0, H_ + .26), rad(H_) + .72)], 14, W(IRON, 5), flat=True); R = rad(H_) + .66; [c.tube([((S_(a) * R, C_(a) * R, H_ + .25), .03), ((S_(a) * R, C_(a) * R, H_ + 1.05), .03)], 4, RUST) for a in range(0, 360, 24)]; [c.tube([((S_(a) * R, C_(a) * R, H_ + q), .035) for a in range(0, 361, 24)], 4, RUST) for q in (.65, 1.05)]
    c.tube([((0, 0, H_ + .2), .86), ((0, 0, H_ + .55), .86)], 10, W(CHALK), flat=True); c.tube([((0, 0, H_ + .55), .30), ((0, 0, H_ + .85), .46), ((0, 0, H_ + 1.35), .46), ((0, 0, H_ + 1.65), .2)], 10, FLAME, flat=True); c.tube([((0, 0, H_ + .52), .80), ((0, 0, H_ + 1.8), .80)], 10, (7, 5, 90), flat=True, alpha=150, cap=False); [c.tube([((S_(a) * .82, C_(a) * .82, H_ + .5), .04), ((S_(a) * .82, C_(a) * .82, H_ + 1.85), .04)], 4, IRON) for a in range(0, 360, 36)]
    c.tube([((0, 0, H_ + 1.8), 1.12), ((0, 0, H_ + 1.95), 1.08), ((0, 0, H_ + 2.7), .12), ((0, 0, H_ + 2.85), .16), ((0, 0, H_ + 3.0), 0)], 10, W(LEAD, 5), flat=True); beam(c, (0, 0, H_ + 2.9), (0, 0, H_ + 3.7), .05, IRON); c.hull([(x, .0 + e, H_ + 3.35 + z) for e in (-.02, .02) for x, z in ((-.5, 0), (.15, .02), (-.5, .16), (.15, .12), (.4, .07))], BRONZE); rubble(c, 9, 2.6, 2.6, 3); return c
@piece("steeple", size=(4, 4), low=False)
def steeple():
    """The drowned church's tower: at high tide only this stands out of the sea. Its bell is gone."""
    c = new(111); r = c.rng; z = row = 0; w = 1.85; H_ = 6.6
    while z < H_:
        h = .42
        for side in range(4):
            y = -w - (.2 if row % 2 else 0)
            while y < w:
                l = r.uniform(.5, .85); a, b = max(y, -w), min(y + l, w); y += l; m = (a + b) / 2
                if b - a < .08 or (4.5 < z + h / 2 < 5.9 and abs(m) < .62) or (z > 5.9 and r.random() < .25 and side in (1, 2)): continue
                p = [(m_, -w * (1 - .012 * z) + e, zz) for m_ in (a + .012, b - .012) for e in (-.05 + r.uniform(-.02, .02), .34) for zz in (z + .012, z + h - .012)]; q = rotation((0, 0, 90 * side)); c.hull([tuple(q @ A(*v)) for v in p], (lambda t: lambda n, v: tone(SCUM if v.z < 1.55 + .2 * math.sin(v.x * 5 + v.y * 4) else SLAB, t + round(grain(v) * 5)))(r.uniform(-9, 6)), flat=True)
        z += h; row += 1
    box(c, (-w + .2, -w + .2, 0), (w - .2, w - .2, 4.4), (32, 1, 10)); box(c, (-w + .25, -w + .25, 4.35), (w - .25, w - .25, 4.45), WET); [c.hull([(s * w * .99 * (1 if ax else .0) + (t if not ax else 0), s * w * .99 * (0 if ax else 1) + (t if ax else 0), zz) for t, zz in ((-.62, 5.85), (.62, 5.85), (0, 6.35), (-.62, 6.4), (.62, 6.4))] + [(s * (w - .3) * (1 if ax else 0) + (t if not ax else 0), s * (w - .3) * (0 if ax else 1) + (t if ax else 0), zz) for t, zz in ((-.62, 5.85), (.62, 5.85), (0, 6.35), (-.62, 6.4), (.62, 6.4))], tone(CHALK, -18)) for s in (-1, 1) for ax in (0, 1)]
    beam(c, (-w, 0, 6.1), (w, 0, 6.1), .20, W(WET)); c.tube([((0, 0, 6.05), .04), ((.1, .05, 5.2), .03)], 4, RUST)                                                           # a cut chain where the bell hung
    for i in range(8):                                       # a spire with holes in it
        t0, t1 = i / 8, min(1, (i + 1.3) / 8); k = 12
        for j in range(k):
            if r.random() < .13 and i < 6: continue
            a0, a1 = 360 * (j + .5 * (i % 2)) / k, 360 * (j + 1 + .5 * (i % 2)) / k; R0, R1 = 2.35 * (1 - t0) ** 1.05, 2.35 * (1 - t1) ** 1.05; c.hull([(S_(a) * R, C_(a) * R, H_ + 4.6 * t + e) for a in (a0, a1) for R, t, e in ((R0, t0, 0), (R0 * .96, t0, .07), (R1, t1, 0))], tone(LEAD if r.random() < .8 else BRONZE, r.uniform(-7, 6)), flat=True)
    [beam(c, (S_(a) * 2.0, C_(a) * 2.0, H_), (0, 0, H_ + 4.3), .10, WET) for a in range(20, 360, 60)]; beam(c, (0, 0, H_ + 4.4), (.12, 0, H_ + 5.7), .09, IRON); beam(c, (-.32, 0, H_ + 5.2), (.45, 0, H_ + 5.28), .09, IRON)
    [weed(c, (x, -w - .06, q), 7, .7, seed=k, spread=.3) for k, (x, q) in enumerate(((-1.1, 1.5), (.4, 1.7), (1.3, 1.3)))]; [barnacles(c, (x, -w - .05, .8), 12, .35, .06, seed=k) for k, x in enumerate((-1, 1))]; lean(c, .045, 0); return c
@piece("church_door", size=(3, 1), clip=2, low=False, label="Drowned door", examine="Swollen shut by eleven years of sea. Something behind it is breathing, or it is the tide.", actions=("Enter",))
def church_door():
    c = new(112); arch = lambda t, q: (1.18 * q * math.sin(t), 1.45 + 1.05 * q * math.cos(t)); [c.hull([(arch(t, q)[0], y, arch(t, q)[1]) for t in (a, a + .30) for q in (1, 1.28) for y in (-.32, .30)], tone(CHALK, -20 + 6 * (k % 2))) for k, a in enumerate(np.linspace(-1.57, 1.27, 10))]; [box(c, (s * 1.34 - .17, -.32, .29 * k), (s * 1.34 + .17, .30, .28 + .29 * k), tone(CHALK, -26 + 5 * (k % 3)), rough=.015) for s in (-1, 1) for k in range(5)]
    for s in (-1, 1):
        for k in range(4): x = s * (.02 + .29 * k); hh = 1.45 + 1.05 * math.sqrt(max(0, 1 - ((abs(x) + .14) / 1.18) ** 2)); box(c, (min(x, x + s * .28), -.08, 0), (max(x, x + s * .28), .06, hh), tone((22, 2, 20), c.rng.uniform(-4, 5)))
        [box(c, (min(s * .05, s * 1.1), -.13, q), (max(s * .05, s * 1.1), -.07, q + .09), RUST) for q in (.45, 1.35)]; c.tube([((s * .16 + S_(a) * .10, -.15, .95 + C_(a) * .10), .02) for a in range(0, 361, 60)], 4, BRONZE)
    box(c, (-1.5, -.75, -.1), (1.5, .3, .10), W(SLAB)); weed(c, (-.9, -.33, 2.2), 6, .6); weed(c, (1.1, -.33, 1.9), 6, .5, 4); return c
@piece("cave_mouth", size=(5, 3), low=False, label="Tide cave", examine="It breathes in when the tide goes out.", actions=("Enter",))
def cave_mouth():
    c = new(113); r = c.rng
    for k, a in enumerate(np.linspace(-2.0, 2.0, 13)): q = 1.75 + .5 * abs(math.sin(k * 2.1)); c.rock((q * math.sin(a) * 1.15, r.uniform(-.3, .3), max(.2, 1.25 + 1.55 * math.cos(a))), (1.25, 1.9, 1.25), tone(FLINT if k % 3 else SCUM, r.uniform(-7, 7)), turn=(r.uniform(0, 40), 0, r.uniform(0, 90)), n=12)
    c.hull([(x, y, z) for y in (.5, .9) for x, z in ((-1.5, 0), (1.5, 0), (-1.2, 1.9), (1.2, 1.9), (0, 2.6))], (34, 2, 5)); [c.tube([((x, -.6, 2.4 + .2 * math.cos(x)), .09), ((x + .03, -.65, 2.4 - l), 0)], 5, tone(FLINT, -4), flat=True) for x, l in ((-.7, .7), (-.2, .45), (.35, .8), (.8, .4))]; lantern(c, (1.35, -1.0, 1.35), 1.1, .1); weed(c, (-1.2, -.9, 1.9), 8, .7, spread=.3); return c
# ---------------------------------------------------------------- wrecks
def ribs(c, l, w, h, n, lo=0, broken=(), col=WET, seed=1):
    r = random.Random(seed)
    for k in range(n):
        y = -l / 2 + l * k / (n - 1); b = w / 2 * (1 - max(0, 2 * y / l) ** 2.4 * .85) * (1 - max(0, -2 * y / l) ** 3 * .35)
        for s in (-1, 1): cut = r.uniform(.35, .7) if (k, s) in broken or r.random() < .2 else 1; p = [(s * b * math.sin(t) ** .7 * 1.0, y + .02 * k, lo + h * (1 - math.cos(t))) for t in np.linspace(.08, 1.45 * cut, 6)]; c.tube([(q, .15 - .012 * i) for i, q in enumerate(p)], 4, lambda n_, q, t=r.uniform(-5, 6): tone(SCUM if q.z < .9 else col, t + round(grain(q) * 5)), flat=True)
    beam(c, (0, -l / 2 - .2, lo), (0, l / 2 + .4, lo + .1), .28, W(col, 6))
@piece("wreck_ribs", size=(5, 8), clip=1, low=False)
def wreck_ribs():
    c = new(120); ribs(c, 7.2, 4.6, 2.3, 9, .05, ((3, 1), (6, -1))); r = c.rng; c.tube([((0, 3.8, .1), .22), ((0, 4.3, 1.4), .18), ((0, 4.5, 3.0), .10)], 5, W(WET), flat=True)
    for s, z, y0, y1 in ((1, .9, -3.2, 1.8), (1, 1.3, -3.2, -.3), (-1, .7, -2.6, 2.6), (-1, 1.1, 0, 2.4)): x = 2.0 if z > .8 else 1.8; beam(c, (s * x, y0, z), (s * x * .96, y1, z + .06), .09, W(DECK, 7), .30)
    rubble(c, 6, 1.6, 3, 4, WET, .5); weed(c, (2.1, -1, 1.2), 7, .8, out=(1, 0)); return c
@piece("wreck_bow", size=(5, 6), clip=2, low=False)
def wreck_bow():
    """The fore half of a ship, driven up on the rocks and pointing at the sky."""
    c = new(121); rows = hullrows(9.0, 4.4, 2.6, 15, 11, .45)[6:]; q = rotation((24, 0, 0)); f = lambda p: tuple(q @ A(p[0], p[1] - 1.6, p[2] - .3) + A(0, 0, .55)); R = [[f(p) for p in r_] for r_ in rows]
    lofted(c, R, lambda n, p: tone(SCUM if p.z < 1.0 and grain(p) > -.4 else (3, 4, 22) if grain(p, .3) > .35 else WET, round(grain(p, .8) * 8)), None, lambda p: (p.x, 0, -.6)); lofted(c, [[f((x * .93, y, z + .08)) for x, y, z in r_] for r_ in rows], W((5, 2, 14), 4), None, lambda p: (-p.x, 0, .8))
    for s in (0, -1): [beam(c, a[s], b[s], .15, W(DECK, 7)) for a, b in zip(R, R[1:])]
    for k in (1, 3, 5): a, b = R[k][0], R[k][-1]; beam(c, a, b, .17, W(WET))
    c.tube([(f((0, 4.2, 3.3)), .17), (f((0, 7.0, 4.3)), .07)], 6, W(OAK), flat=True); figurehead(c, f((0, 4.75, 2.55)), .9); [barnacles(c, (s * 1.7, -.6, 1.0), 14, .4, .06, seed=k, axis="x", side=s) for k, s in enumerate((-1, 1))]; c.tube([(f((0, 1.4, .6)), .19), (f((.3, 1.7, 3.8)), .16), (f((.5, 1.8, 4.6)), .10)], 7, W(OAK, 7), flat=True); rubble(c, 9, 2.2, 2.6, 9, FLINT, .8); return c
def figurehead(c, at, s=1.0, paint=(20, 1, 60)):
    """A carved woman leaning out over the water, one arm gone."""
    p = A(*at); q = lambda x, y, z: tuple(p + A(x, y, z) * s); c.tube([(q(0, -.35, -.7), .22 * s), (q(0, -.05, -.2), .25 * s), (q(0, .15, .25), .20 * s), (q(0, .28, .55), .10 * s)], 7, W(paint, 7), flat=False); c.ball(q(0, .36, .74), .15 * s, W((8, 1, 66), 5), 2); [lock(c, None, q(x, .28, .85), (x * 2, -1, .3), .6 * s, .18 * s, tone((3, 4, 26), -4 * k), fall=(x, -.8, -.6), back=True) for k, x in enumerate((-.1, .1, 0, -.05))]; c.tube([(q(.2, .15, .4), .07 * s), (q(.35, .3, .1), .06 * s), (q(.15, .45, 0), .05 * s)], 5, W(paint, 6))
@piece("wreck_stern", size=(6, 5), clip=2, low=False, label="Wreck of the Homeward", examine="Her name is still on the stern, in gold. HOMEWARD.")
def wreck_stern():
    """The after end of the ship that carried Saltmourn's own people: gallery windows, one still lit."""
    c = new(122); r = c.rng; wob = lambda x, z: .10 * math.sin(x * 3 + z)
    prof = [(1.3, 0), (2.1, .9), (2.5, 1.9), (2.45, 3.0), (2.2, 3.9)]
    for (w0, z0), (w1, z1) in zip(prof, prof[1:]):
        for k in range(3): a, b = k / 3, (k + 1) / 3; wa, wb = w0 + (w1 - w0) * a, w0 + (w1 - w0) * b; za, zb = z0 + (z1 - z0) * a, z0 + (z1 - z0) * b; c.hull([(s * w, y, z) for s in (-1, 1) for w, z in ((wa, za + .01), (wb, zb - .01)) for y in (-1.9 - .16 * z, -1.7 - .16 * z)], tone(SCUM if z0 < .8 else (5, 2, 24), r.uniform(-6, 6)), flat=True)
    for s in (-1, 1): lofted(c, [[(s * (w * (1 - .06 * j * j)), -1.75 - .16 * z * (1 - j / 4) + j * 1.05, z) for w, z in prof[:5 - (j > 2)]][:4] for j in range(4)], lambda n, p: tone(SCUM if p.z < .9 and grain(p) > -.3 else WET, round(grain(p, .7) * 8)), None, lambda p, s=s: (s, 0, -.2)); lofted(c, [[(s * (w * (1 - .06 * j * j)) - s * .10, -1.7 - .16 * z * (1 - j / 4) + j * 1.05, z) for w, z in prof[:4]] for j in range(4)], (5, 2, 12), None, lambda p, s=s: (-s, 0, 0))
    for k, x in enumerate((-1.5, -.5, .5, 1.5)): y = -1.94 - .16 * 2.5; box(c, (x - .30, y - .02, 2.15), (x + .30, y + .1, 2.95), FLAME if k == 2 else (34, 2, 12)); [beam(c, (x + q, y - .04, 2.1), (x + q + .001, y - .04, 3.0), .05, GOLD) for q in (-.32, 0, .32)]; beam(c, (x - .34, y - .04, 2.55), (x + .34, y - .04, 2.55), .05, GOLD)
    beam(c, (-2.2, -2.42, 3.25), (2.2, -2.42, 3.25), .12, W(GOLD, 8), .16); [box(c, (-1.35 + .36 * k, -2.33, 1.60), (-1.13 + .36 * k, -2.27, 1.85), GOLD) for k in range(8)]; [c.tube([((s * 2.2, -2.5, 3.2), .10), ((s * 2.35, -2.6, 3.7), .13), ((s * 2.1, -2.62, 4.0), .06)], 6, W(GOLD, 8)) for s in (-1, 1)]
    c.hull([(x, y, z) for x in (-2.2, 2.1) for y, z in ((-2.2, 3.05), (1.0, 2.5), (1.0, 2.6), (-2.2, 3.15))], W(DECK, 7)); beam(c, (0, -2.1, .2), (0, -2.5, 2.0), .22, W(WET), .5); lantern(c, (1.9, -2.7, 4.0), 1.9); rubble(c, 9, 2.6, 2, 5, FLINT, .8); weed(c, (-1.2, -2.2, 1.4), 9, .9, spread=.5); [barnacles(c, (x, -2.06, .8), 14, .4, .06, seed=k) for k, x in enumerate((-.9, 1.1))]; lean(c, -.10, 0); return c
@piece("wreck_mast", size=(3, 3), clip=1, low=False)
def wreck_mast():
    c = new(123); c.tube([((0, 0, -.3), .24), ((.9, .3, 3.4), .18), ((1.6, .5, 6.2), .10)], 7, W(WET, 7), flat=True); beam(c, (-.9, -1.3, 3.0), (2.4, 1.7, 4.6), .14, W(DECK)); rows = [[(-.7 + 2.9 * u + .2 * v * math.sin(u * 9), -1.15 + 2.7 * u, 3.0 + 1.5 * u - v * (1.7 + .7 * math.sin(u * 13))) for u in np.linspace(0, 1, 10)] for v in (0, .35, .7, 1)]; [lofted(c, rows, lambda n, p: tone(SAIL, round(grain(p, .6) * 8) - 18), None, lambda p, s=s: (s, -s, 0)) for s in (-1, 1)]; c.tube([((1.2, .4, 4.5), .30), ((1.27, .42, 4.9), .42)], 8, W(DECK), flat=True); [c.tube([((1.5, .5, 5.8), .025), ((x, y, .1), .025)], 3, ROPE) for x, y in ((-1.2, 1.2), (.4, -1.4))]; rubble(c, 5, 1, 1, 6, WET, .5); return c
# ---------------------------------------------------------------- gear
def gear(name, size=(1, 1), clip=1, **k): return piece(name, size=size, clip=clip, **k)
@gear("lamp", clip=1)
def lamp(): c = new(130); c.tube([((0, 0, 0), .11), ((.05, 0, 1.3), .085), ((-.03, 0, 2.6), .07)], 6, W(DECK, 7), flat=True); beam(c, (-.05, 0, 2.45), (.55, 0, 2.62), .07, W(DECK)); beam(c, (0, 0, 2.05), (.32, 0, 2.52), .045, W(DECK)); lantern(c, (.50, 0, 1.92), 1.55, .16); c.rock((0, 0, .05), (.5, .5, .25), W(SLAB)); return c
@gear("brazier", label="Brazier", examine="Driftwood burns blue at the edges.")
def brazier(): c = new(131); [beam(c, (S_(a) * .30, C_(a) * .30, 0), (S_(a) * .12, C_(a) * .12, .8), .05, RUST) for a in (0, 120, 240)]; c.tube([((0, 0, .62), .16), ((0, 0, .95), .32)], 8, W(RUST), flat=True); [c.tube([((x, y, .85), .13), ((x * 1.2, y, 1.15 + h), .08), ((x, y + .05, 1.4 + h), 0)], 5, q) for x, y, h, q in ((0, 0, .15, FLAME), (.13, .05, 0, (5, 7, 62)), (-.12, .08, -.05, (5, 7, 62)), (0, -.13, -.05, (34, 4, 60)))]; return c
@gear("crates")
def crates():
    c = new(132)
    for x, y, z, s, t in ((-.14, .1, 0, .62, 8), (.30, -.28, 0, .36, -20), (-.10, .08, .62, .42, 30)): box(c, (x - s / 2, y - s / 2, z), (x + s / 2, y + s / 2, z + s), W(DECK, 7), t); [box(c, (x - s / 2 - .015, y - s / 2 - .015, z + q), (x + s / 2 + .015, y + s / 2 + .015, z + q + .07), W(SILVER), t) for q in (.02, s - .09)]
    return c
def cask(c, x, y, z=0, s=1.0, col=WET, lying=False): prof = [((0, 0, q), .27 * s * (1 + .28 * math.sin(3.14 * (q / .72)))) for q in np.linspace(0, .72, 6)]; f = (lambda p: (x + p[2] * s - .36 * s, y, z + .32 * s)) if lying else (lambda p: (x, y, z + p[2] * s)); c.tube([(f(p), r_) for p, r_ in prof], 9, W(col, 7), flat=True); [c.tube([(f((0, 0, q)), .275 * s * (1 + .28 * math.sin(3.14 * q / .72)) + .012), (f((0, 0, q + .06)), .275 * s * (1 + .28 * math.sin(3.14 * (q + .06) / .72)) + .012)], 9, RUST, flat=True) for q in (.12, .54)]
@gear("barrels")
def barrels(): c = new(133); cask(c, -.18, .16); cask(c, .24, -.14, 0, .9, (5, 2, 22)); cask(c, -.1, .1, .74, .7, DECK, True); return c
@gear("barrel")
def barrel(): c = new(134); cask(c, 0, 0, 0, 1.1); [c.hull([(x * .1 + q, y, .8 + .05 * k) for q in (-.16, .16) for y in (-.05, .05) for x in (0,)] + [(.22, 0, .84 + .05 * k)], tone((34, 1, 56), -6 * k)) for k in range(3)]; return c
@gear("pots", label="Lobster pots", examine="One of them is looking back.")
def pots():
    c = new(135)
    for x, y, z, t in ((-.12, .15, 0, 0), (.1, -.2, 0, 20), (0, 0, .42, 70)):
        for a in (-.3, 0, .3): m = rotation((0, 0, t)); c.tube([(tuple(A(x, y, z) + m @ A(a, .24 * math.cos(q), .40 * math.sin(q))), .025) for q in np.linspace(0, 3.14, 6)], 4, W(DECK)); 
        [beam(c, tuple(A(x, y, z) + rotation((0, 0, t)) @ A(-.32, .24 * math.cos(q), .40 * math.sin(q))), tuple(A(x, y, z) + rotation((0, 0, t)) @ A(.32, .24 * math.cos(q), .40 * math.sin(q))), .025, tone(ROPE, -6)) for q in np.linspace(0, 3.14, 7)]
    c.rock((.02, -.1, .14), (.25, .2, .14), (1, 5, 34)); return c
@gear("nets", size=(3, 1), label="Nets", examine="There is a name knotted into every one.")
def nets(): c = new(136); [c.tube([((x, 0, 0), .06), ((x + .04, 0, 1.75), .05)], 5, W(DECK), flat=True) for x in (-1.35, 0, 1.35)]; beam(c, (-1.45, 0, 1.68), (1.45, 0, 1.70), .07, W(DECK)); [c.tube([((-1.3 + 2.6 * u, -.05 + .05 * math.sin(u * 9 + v), 1.66 - v * (.95 + .30 * math.sin(u * 6.3 + .5))), .013) for u in np.linspace(0, 1, 13)], 3, tone(ROPE, -10)) for v in (.12, .32, .52, .72, .92)]; [c.tube([((-1.3 + 2.6 * u, -.05, 1.66), .013), ((-1.3 + 2.6 * u + .1, -.08, 1.66 - .92 * (.95 + .30 * math.sin(u * 6.3 + .5))), .013)], 3, tone(ROPE, -4)) for u in np.linspace(0, 1, 15)]; [c.ball((-1.2 + .48 * k, -.08, .52 + .1 * (k % 2)), .07, (3, 5, 40) if k % 2 else SHELL, 1) for k in range(6)]; return c
@gear("rack", size=(2, 1), label="Drying rack", examine="Cod, split and salted. It creaks.")
def rack():
    c = new(137); [beam(c, (x, s * .30, 0), (x, 0, 1.5), .06, W(DECK)) for x in (-.9, .9) for s in (-1, 1)]; [beam(c, (-.98, y, z), (.98, y, z), .05, W(SILVER)) for y, z in ((0, 1.5), (.16, .95), (-.16, .95))]
    for k in range(7): x = -.75 + .25 * k; y, z = ((0, 1.47), (.16, .92), (-.16, .92))[k % 3]; c.hull([(x + a, y + b, z - q) for a, q in ((-.05, 0), (.05, 0), (-.11, .22), (.11, .22), (0, .52), (-.09, .60), (.09, .60)) for b in (-.012, .012)], tone((8, 1, 58), -8 * (k % 3)))
    return c
@gear("anchor", size=(2, 1), label="Anchor", examine="It held. The ship did not.")
def anchor(): c = new(138); anchor_shape(c, (0, 0, .15), 1.0, 68); rubble(c, 3, .6, .3, 2, SLAB, .3); return c
def anchor_shape(c, at, s, tilt=0, bone=None, col=RUST):
    q = rotation((0, tilt, 0)); f = lambda x, y, z: tuple(A(*at) + q @ (A(x, y, z) * s)); k = dict(flat=True, **({"bone": bone} if bone else {})); m = W(col, 7); c.tube([(f(0, 0, 0), .10 * s), (f(0, 0, 1.5), .075 * s)], 6, m, **k); c.tube([(f(0, -.55, 1.32), .06 * s), (f(0, .55, 1.32), .06 * s)], 6, m, **k); c.tube([(f(S_(a) * .13, 0, 1.63 + C_(a) * .13), .03 * s) for a in range(0, 361, 60)], 4, m, **k)
    pts = [(.62 * math.sin(a), 0, .52 - .60 * math.cos(a)) for a in np.linspace(-1.35, 1.35, 9)]; c.tube([(f(*p), (.085 if 1 < i < 7 else .06) * s) for i, p in enumerate(pts)], 6, m, **k)
    for e in (-1, 1): x, z = .60 * e, .40; c.hull([f(x + a * e, b, z + h) for a, b, h in ((.06, 0, .30), (-.22, -.16, .02), (-.22, .16, .02), (-.12, 0, -.06), (.02, 0, .05))], m, **k)
@gear("bollard")
def bollard(): c = new(139); c.tube([((0, 0, -.1), .20), ((0, 0, .42), .15), ((0, 0, .50), .22), ((0, 0, .60), .18)], 8, W(IRON, 6), flat=True); [c.tube([((S_(a) * .20, C_(a) * .20, .14 + .05 * k), .032) for a in range(0, 361, 45)], 4, ROPE) for k in range(3)]; return c
@gear("ropes")
def ropes(): c = new(140); [c.tube([((S_(a) * r_, C_(a) * r_, .05 + .07 * k), .045) for a in range(0, 361, 36)], 4, tone(ROPE, -5 * (k % 2))) for k, r_ in enumerate((.36, .34, .33, .30))]; c.tube([((.3, .1, .05), .04), ((.55, -.2, .04), .04), ((.42, -.5, .04), .04)], 4, ROPE); return c
@gear("crane", size=(2, 2), clip=2, low=False)
def crane(): c = new(141); box(c, (-.6, -.6, -.1), (.6, .6, .25), W(SLAB), rough=.02); c.tube([((0, 0, .2), .20), ((0, 0, 3.6), .15)], 8, W(DECK, 7), flat=True); beam(c, (0, .5, 3.35), (0, -3.0, 4.2), .20, W(DECK)); beam(c, (0, 0, 1.7), (0, -1.9, 3.85), .14, W(DECK)); beam(c, (0, 0, 3.5), (0, 1.1, 1.0), .10, W(DECK)); c.tube([((0, -2.9, 4.1), .03), ((0, -2.95, 2.0), .03)], 4, ROPE); box(c, (-.35, -3.3, 1.3), (.35, -2.6, 1.95), W(DECK, 7), 14); [c.tube([((0, -2.95, 2.4), .02), ((x, y, 1.95), .02)], 3, ROPE) for x in (-.3, .3) for y in (-3.2, -2.7)]; c.tube([((-.32, 0, 1.0), .22), ((.32, 0, 1.0), .22)], 8, W(RUST), flat=True); [beam(c, (.34, 0, 1.0), (.34, S_(a) * .4, 1 + C_(a) * .4), .05, RUST) for a in (0, 90, 180, 270)]; return c
def stall(name, cloth, goods, label, examine, action="Trade"):
    @gear(name, size=(3, 2), clip=1, label=label, examine=examine, actions=(action,) if action else ())
    def make():
        c = new(142); [c.tube([((x, y, 0), .06), ((x + .03, y, 2.15 if y > 0 else 1.75), .05)], 5, W(DECK), flat=True) for x in (-1.35, 1.35) for y in (-.7, .75)]; box(c, (-1.38, -.72, .70), (1.38, .10, .78), W(DECK, 7), rough=.01); box(c, (-1.3, -.66, .05), (1.3, -.60, .70), lambda n, p: tone(TAR, 8 * (int(p.x * 4 + 9) % 2)))
        rows = [[(-1.55 + 3.1 * u, -1.0 + 1.95 * v, 1.70 + .5 * v - .14 * math.sin(u * 3.14 * 2) ** 2 * (1 - v) - .10 * math.sin(v * 3.14) + (-.16 * abs(math.sin(u * 12)) if v == 0 else 0)) for u in np.linspace(0, 1, 13)] for v in (0, .33, .66, 1)]; [lofted(c, rows, lambda n, p: tone(cloth if int((p.x + 1.55) / .517) % 2 else SAIL, round(grain(p) * 6) - 10), None, lambda p, s=s: (0, 0, s)) for s in (1, -1)]
        lantern(c, (1.2, -.85, 1.25), 1.0, .2); goods(c); return c
def fish(c, x, y, z, l=.4, t=0, col=(34, 1, 56)): m = rotation((0, 0, t)); q = lambda a, b, h: tuple(A(x, y, z) + m @ A(a * l, b * l, h * l)); c.hull([q(-.5, 0, .1), q(-.2, .13, .1), q(-.2, -.13, .1), q(.25, .06, .1), q(.25, -.06, .1), q(-.1, 0, .24), q(-.1, 0, 0), q(.3, 0, .1)], W(col, 5)); c.hull([q(.24, 0, .1), q(.5, .17, .12), q(.5, -.17, .12), q(.40, 0, .1), q(.36, 0, .15)], tone(col, -10))
def fishes(c):
    r = random.Random(4)
    for k in range(13): fish(c, -1.15 + .19 * k, -.35 + .18 * (k % 3 - 1), .78, r.uniform(.38, .55), 80 + r.uniform(-25, 25), [(34, 1, 56), (4, 3, 42), (36, 2, 34)][k % 3])
    c.rock((1.1, -.1, .85), (.4, .3, .2), (1, 6, 36))
def curios(c):
    r = random.Random(5); [c.rock((-1.1 + .3 * k, -.30 + .15 * (k % 2), .84), (.18, .16, .12), [SHELL, BRONZE, (34, 2, 50), GOLD][k % 4], n=8) for k in range(8)]; skull(c, None, (.9, -.35, .92), .13); c.tube([((-.9, -.1, .8), .09), ((-.9, -.1, 1.0), .05), ((-.9, -.1, 1.12), .06)], 7, (20, 4, 34)); c.tube([((.35, -.15, .82), .03), ((.9, -.05, .84), .02)], 5, BRONZE); weed(c, (-.2, -.7, .8), 5, .4)
def cloths(c): [box(c, (-1.2 + .5 * k, -.6, .78), (-.8 + .5 * k, -.1, .92 + .05 * (k % 2)), tone([(37, 3, 28), (8, 1, 60), (3, 4, 28), (22, 2, 34), SILVER][k], 0), rough=.02) for k in range(5)]; [c.tube([((-1.2 + .35 * k, .5, 2.0), .03), ((-1.2 + .35 * k, .45, 1.4), .05)], 5, ROPE) for k in range(4)]
stall("stall_fish", (37, 3, 30), fishes, "Fish stall", "Fresh this morning. This evening, less so.", None); stall("stall_finds", (22, 3, 26), curios, "Isla's finds", "All of it was somebody's."); stall("stall_nets", (3, 4, 28), cloths, "Nan's stall", "Nets, lines, and a needle that never stops.")
def readable(name, make, size=(1, 1), clip=1, label=None, examine=None): piece(name, size=size, clip=clip, label=label, examine=examine, actions=("Read",))(make)
def notice_():
    c = new(145); [c.tube([((x, 0, 0), .07), ((x, 0, 1.75), .06)], 5, W(DECK), flat=True) for x in (-.42, .42)]; [box(c, (-.5, -.05, .75 + .18 * k), (.5, .02, .92 + .18 * k), tone(DECK, c.rng.uniform(-8, 6))) for k in range(5)]; [box(c, (x, -.075, z), (x + w, -.05, z + h), tone(CHALK, -4 * k), t) for k, (x, z, w, h, t) in enumerate(((-.40, 1.2, .3, .36, 3), (-.02, 1.05, .34, .45, -4), (-.38, .82, .28, .28, -2), (.05, .80, .3, .18, 5)))]; c.hull([(x, y, z) for x in (-.6, .6) for y, z in ((-.22, 1.68), (.18, 1.68), (0, 1.92), (-.2, 1.72))], W((34, 1, 27))); return c
readable("notice", notice_, label="Harbour board", examine="Tide tables, mostly. Mostly.")
def signpost_(): c = new(146); c.tube([((0, 0, 0), .08), ((.05, 0, 2.2), .06)], 6, W(DECK), flat=True); [c.hull([(x * math.cos(t), x * math.sin(t) + e, z + q) for e in (-.03, .03) for x, q in ((.0, -.1), (.0, .1), (.62, -.1), (.62, .1), (.78, 0))], tone(SILVER, -6 * k)) for k, (t, z) in enumerate(((.3, 1.95), (3.3, 1.7), (1.8, 1.45), (4.9, 1.95)))]; lantern(c, (.05, 0, 2.2), .9); return c
readable("signpost", signpost_, label="Signpost", examine="One arm has been sawn off.")
def monument_():
    """The square's statue: a woman with a lantern, looking out to sea. The names go all the way round."""
    c = new(147); r = c.rng; [box(c, (-1.35 + .28 * k, -1.35 + .28 * k, .24 * k), (1.35 - .28 * k, 1.35 - .28 * k, .24 * (k + 1)), W(tone(SLAB, 4 * k), 6)) for k in range(2)]; box(c, (-.62, -.62, .48), (.62, .62, 1.35), W(CHALK, 6)); [box(c, (-.5, -.635, .62 + .10 * k), (.5 - r.uniform(0, .25), -.615, .66 + .10 * k), tone(CHALK, -34)) for k in range(6)]; box(c, (-.72, -.72, 1.35), (.72, .72, 1.47), W(CHALK, 6)); g = W((24, 2, 40), 8)
    drape(c, None, [(2.55, .17, .14, 0, 0), (2.2, .24, .20, 0, 0), (1.8, .32, .28, 0, .02), (1.47, .46, .40, 0, .05)], g, folds=9, deep=.10, hem=.01, tear=0); c.tube([((0, 0, 2.45), .17), ((0, 0, 2.95), .19), ((0, 0, 3.05), .07), ((0, 0, 3.15), .07)], 8, g); c.ball((0, -.02, 3.28), .15, g, 2); drape(c, None, [(3.42, .06, .06, 0, .03), (3.28, .18, .18, 0, .04), (3.0, .24, .20, 0, .08), (2.5, .30, .20, .02, .16), (2.1, .34, .16, .05, .24)], W((24, 2, 34), 6), arc=(60, 300), folds=5, tear=0)
    c.tube([((-.17, 0, 2.95), .07), ((-.36, -.18, 3.15), .055), ((-.34, -.42, 3.45), .05)], 6, g); c.tube([((.17, 0, 2.95), .07), ((.30, -.1, 2.7), .055), ((.12, -.24, 2.62), .05)], 6, g); lantern(c, (-.34, -.46, 3.10), 1.5, .0); [candle(c, None, (x, y, .48), .10, .025) for x, y in ((-.8, -.85), (.7, -.9), (-.5, -.95), (.9, -.75))]; return c
readable("monument", monument_, (3, 3), 2, "The Watching Wife", "A hundred and twelve names. Somebody keeps the candles lit.")
