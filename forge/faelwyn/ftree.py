"""The treetops: the great trees, the platforms round them, rope bridges and ladders; and everything else that grows (runs inside Blender)."""
from fbase import *
LIFT = 4.5                                                    # how far a platform stands over the ground
def leafcloud(c, at, size, cols, seed, blades=10):
    """A cloud of leaves that is lit from inside: pale on top, deep underneath, with blades hanging off its edge."""
    r = random.Random(seed); o = A(*at); col = cols[seed % len(cols)]; sx, sy, sz = size; f = lambda n, p: tone(col, round(10 * n.z + 6 * grain(p, .3)))
    for dz, s in ((-.10, .74), (.26, .46)): c.rock(tuple(o + A(0, 0, dz * sz)), (sx * s, sy * s, sz * .55), f, (0, 0, r.uniform(0, 90)), n=11, square=.8, rough=.3)
    for k in range(blades):                                   # leaves in two rings: one that lifts, one that hangs
        a = 360 * k / blades + r.uniform(-14, 14); up = k % 2; q = .22 if up else .30; p = o + A(S_(a) * sx * q, C_(a) * sy * q, sz * (.12 if up else -.18)); l = r.uniform(.8, 1.25) * (.5 + .22 * sx); w = A(C_(a), -S_(a), 0) * .24 * l; d = A(S_(a), C_(a), .30 if up else -.75); d = d / np.linalg.norm(d)
        c.hull([tuple(p), tuple(p + w + d * l * .42), tuple(p - w + d * l * .42), tuple(p + d * l * .5 + A(0, 0, .05)), tuple(p + d * l)], tone(cols[(k + seed) % len(cols)], r.uniform(-4, 10)))
def greattree(who, seed, h=11.5, spread=4.6):
    """A tree with a room's worth of trunk. Its lowest leaves are well over the heads of whoever stands on its platform."""
    c = new(seed); r = random.Random(seed); cols = LEAVES[who]
    path = [((0, 0, -.6), 1.75), ((0, 0, .3), 1.42), ((.06, .03, 1.4), 1.16), ((.10, -.05, 3.2), 1.02), ((-.05, .05, 6.0), .92), ((.05, .10, 8.6), .86), ((0, 0, h - 1.2), .95)]; c.tube(path, 11, bark, flat=True)
    for k in range(8):                                        # roots that hold on to the ground, and ribs that run up from them
        a = 45 * k + r.uniform(-9, 9); l = r.uniform(1.7, 2.3); c.tube([((S_(a) * .75, C_(a) * .75, 2.6), .16), ((S_(a) * 1.10, C_(a) * 1.10, 1.0), .34), ((S_(a) * 1.38, C_(a) * 1.38, .28), .36), ((S_(a) * l, C_(a) * l, -.25), .14)], 5, bark, flat=True)
        b = a + 60; c.tube([((S_(a + 8) * .92, C_(a + 8) * .92, 2.8), .10), ((S_(a + 34) * .90, C_(a + 34) * .90, 6.0), .13), ((S_(b) * .84, C_(b) * .84, h - 1.4), .12)], 4, bark, flat=True)
    tips = []
    for k in range(9):
        a = 40 * k + r.uniform(-12, 12); q = spread * r.uniform(.62, 1.0) if k % 3 else spread * .45; z = h + r.uniform(1.6, 3.4) + (1.4 if k % 3 == 0 else 0); mid = (S_(a) * q * .5, C_(a) * q * .5, h + .2); tip = (S_(a) * q, C_(a) * q, z); c.tube([((S_(a) * .4, C_(a) * .4, h - 2.0), .42), (mid, .30), (tip, .12)], 6, bark, flat=True); tips.append(tip); s = (S_(a + 38) * q * 1.05, C_(a + 38) * q * 1.05, z - .9); c.tube([(mid, .18), (s, .07)], 5, bark, flat=True); tips.append(s)
    for k, (x, y, z) in enumerate(tips): leafcloud(c, (x, y, z + .35), (r.uniform(2.6, 3.3), r.uniform(2.6, 3.3), r.uniform(1.3, 1.8)), cols, seed + k, 12)
    for k in range(5): a = 72 * k + 20; leafcloud(c, (S_(a) * 1.5, C_(a) * 1.5, h + 4.3 + .5 * (k % 2)), (3.0, 3.0, 1.7), cols, seed + 40 + k, 10)
    for k in range(16):                                       # strands of light, hanging out of the leaves
        a = 22.5 * k + r.uniform(-8, 8); q = spread * r.uniform(.75, 1.15); z = h + r.uniform(1.6, 2.4); l = r.uniform(1.0, 2.6); x, y = S_(a) * q, C_(a) * q; c.tube([((x, y, z), .014), ((x + .04, y, z - l), .010)], 3, tone(cols[0], -10)); [c.hull([(x + .04 * t, y, z - l * t + .10), (x + .04 * t + .07, y, z - l * t), (x + .04 * t - .07, y, z - l * t), (x + .04 * t, y + .05, z - l * t), (x + .04 * t, y, z - l * t - .13)], GLOWS[who]) for t in (.4, .72, 1)]
    return c
for who_, s_, n_, e_ in (("silver", 11, "Great silverbough", "It was old when the first arrow went into it. The bark has closed over the arrow."), ("dusk", 23, "Great duskbloom", "The leaves are warm. In the dark you could read by it."), ("pale", 37, "Great pale tree", "Neither side has ever cut one. It may be the only thing they never had to agree about.")):
    piece("great_" + who_, size=(3, 3), clip=2, low=False, light=(30, 16), label=n_, examine=e_)(lambda who=who_, s=s_: greattree(who, s))
def platform(who, R, seed):
    """R: half its width in tiles, without the middle one. A floor of long boards round the trunk, on boughs that were asked to grow that way."""
    c = new(seed); r = c.rng; out = R + (1.02 if R == 4 else .98); rings = np.linspace(1.12, out, 5 if R == 4 else 6)
    for j, (a0, a1) in enumerate(zip(rings, rings[1:])):
        n = 14 + 6 * j
        for k in range(n): s, t = 360 * (k + .5 * (j % 2)) / n, 360 * (k + 1 + .5 * (j % 2)) / n; c.hull([(S_(v) * q, C_(v) * q, z) for v in (s + 3.6 / a1, t - 3.6 / a1) for q in (a0 + .02, a1 - .02) for z in (-.13, .0)], tone(WOODL if (k * 7 + j * 3) % 5 else WOOD, r.uniform(-6, 5) - (8 if j == 0 else 0)), flat=True)
    n = 28; [c.hull([(S_(v) * q, C_(v) * q, z) for v in (360 * k / n, 360 * (k + 1) / n) for q, z in ((out - .06, -.30), (out + .10, -.30), (out - .06, .07), (out + .12, .07))], W(BARK), flat=True) for k in range(n)]; [c.hull([(S_(v) * (out + .10 + d), C_(v) * (out + .10 + d), z) for v in (360 * k / n + 2, 360 * (k + 1) / n - 2) for d, z in ((0, -.24), (.03, -.24), (0, -.10), (.03, -.10))], W(MAIN[who] if k % 2 else TRIM[who])) for k in range(n)]
    for k in range(8): a = 45 * k + 22.5; curl(c, (S_(a) * .95, C_(a) * .95, -2.6), (S_(a) * (out - .3), C_(a) * (out - .3), -.2), .22, bark, bend=(S_(a) * .35, C_(a) * .35, -.62), n=4, sides=6); [curl(c, (S_(a) * out * .62, C_(a) * out * .62, -1.25), (S_(a + d) * (out - .4), C_(a + d) * (out - .4), -.2), .10, bark, bend=(0, 0, -.2), n=3) for d in (-16, 16)]
    [railarc(c, who, R, k, 90 * side) for side in range(4) for k in (1, 2)]; return c    # one piece with its rail: the client draws no more than five locs on a tile
def railarc(c, who, R, k, turn=0, up=0):
    """A third of a quarter of the rail, turned to one of the four sides. Arc 0 lies in the middle of a side, where a bridge may take its place."""
    out = R + (.92 if R == 4 else .88); half0 = math.degrees(math.asin(1.62 / out)); a0, a1 = ((-half0, half0), (half0, 45), (45, 90 - half0))[k]; u = lambda a, z, q=0: (S_(a + turn) * (out + q), up - C_(a + turn) * (out + q), z); n = 4 if k == 0 else 3; w = W(BARK)
    for j in range(n + 1): a = a0 + (a1 - a0) * j / n; end = k == 0 and j in (0, n); c.tube([(u(a, -.05), .055), (u(a, .5, .05), .045), (u(a, .95 if not end else 1.5, -.02), .035 if not end else .05)], 5, w); end and lantern_(c, *u(a, 1.62, .10), who, .8, .05)
    for z, q in ((.92, .015), (.50, .012)): pts = np.linspace(a0, a1, n * 2 + 1); c.tube([(u(a, z - (.09 if j % 2 else 0)), .024) for j, a in enumerate(pts)], 4, W(ROPE if z < .9 else TRIM[who]))
    r = random.Random(k + R); [c.hull([u(a, .92 - (.05)), u(a + 1.2, .74), u(a - 1.2, .74), u(a, .58, .03)], tone(LEAVES[who][j % 4], 0)) for j, a in enumerate(np.linspace(a0 + 2, a1 - 2, 6))]; return c
for who_ in ("silver", "dusk", "pale"):
    for R_ in (4, 5):
        piece(f"plat{R_}_{who_}", size=(2 * R_ + 1, 2 * R_ + 1), clip=0, plane=1, low=False)(lambda who=who_, R=R_: platform(who, R, 200 + R))
        piece(f"rail{R_}_{who_}", size=(3, 1), clip=0, plane=1, low=False)(lambda who=who_, R=R_: railarc(new(300), who, R, 0, up=R))
def bridge(seed):
    """One tile of a rope bridge three tiles wide; it runs along x."""
    c = new(seed); r = c.rng; [box(c, (-.5 + .25 * k + .02, -1.42, -.09), (-.5 + .25 * (k + 1) - .02, 1.42, .0), tone(WOODL if (k + seed) % 3 else WOOD, r.uniform(-8, 6)), turn=r.uniform(-1.2, 1.2)) for k in range(4)]
    for s in (-1, 1):
        [c.tube([((-.5, s * y, z), q), ((.5, s * y, z), q)], 4, W(ROPE)) for y, z, q in ((1.40, -.06, .045), (1.50, .92, .034), (1.47, .45, .022))]; c.tube([((0, s * 1.42, -.06), .020), ((.02, s * 1.50, .92), .020)], 4, W(ROPE)); c.tube([((-.5, s * 1.42, .0), .012), ((0, s * 1.49, .9), .012), ((.5, s * 1.42, .0), .012)], 3, W(ROPE)); c.ball((0, s * 1.50, .92), .05, W(ROPE), 1)
    return c
piece("bridge1", size=(1, 3), clip=0, plane=1, low=False)(lambda: bridge(401)); piece("bridge2", size=(1, 3), clip=0, plane=1, low=False)(lambda: bridge(404))
@piece("bridge3", size=(1, 3), clip=0, plane=1, low=False)
def bridge3(): c = bridge(407); [lantern_(c, 0, s * 1.56, .86, "pale", .8, .06) for s in (-1, 1)]; return c
@piece("ladder", clip=1, low=False, label="Rope ladder", examine="Silver rope. It doesn't creak, which is the point of it.", actions=["Climb-up"])
def ladder():
    c = new(410); f = lambda t: .30 - .02 * t; [c.tube([((s * .27, f(z), z), .032) for z in np.linspace(-.1, LIFT + .1, 7)], 4, W(SILVER)) for s in (-1, 1)]; [c.tube([((-.31, f(z) - .01, z), .034), ((.31, f(z) - .01, z), .034)], 5, W(WOODL)) for z in np.linspace(.25, LIFT - .1, 13)]; [c.hull([(s * .34, .22, 1.2 + k), (s * .46, .20, 1.05 + k), (s * .33, .16, .9 + k)] + [(s * .36, .26, 1.0 + k)], LEAVES["silver"][k % 4]) for s in (-1, 1) for k in range(3)]; return c
@piece("hatch", clip=1, plane=1, low=False, label="Rope ladder", examine="It goes down between the roots.", actions=["Climb-down"])
def hatch():
    c = new(411); box(c, (-.42, -.42, .0), (.42, .42, .035), (43, 1, 8)); [box(c, lo, hi, W(BARK)) for lo, hi in (((-.5, -.5, -.02), (-.40, .5, .09)), ((.40, -.5, -.02), (.5, .5, .09)), ((-.5, .40, -.02), (.5, .5, .09)), ((-.5, -.5, -.02), (.5, -.40, .09)))]; [c.tube([((s * .27, .30, -.6), .032), ((s * .27, .33, .75), .032), ((s * .20, .40, .92), .03)], 4, W(SILVER)) for s in (-1, 1)]; [c.tube([((-.30, .31, z), .032), ((.30, .31, z), .032)], 5, W(WOODL)) for z in (.12, .45)]; return c
# ---------------------------------------------------------------- what else grows
def slender(who, seed, h, n=6, bend=.5):
    """A forest tree: a white stem and leaves in tiers, thin enough to see somebody behind it."""
    c = new(seed); r = random.Random(seed); lx, ly = bend * S_(seed * 50), bend * C_(seed * 50); at = lambda t: (lx * t * t, ly * t * t, h * t); c.tube([((0, 0, -.3), .34), (at(.08), .22), (at(.4), .16), (at(.75), .11), (at(1), .05)], 7, bark, flat=True); [c.tube([((S_(a) * .1, C_(a) * .1, .4), .12), ((S_(a) * .5, C_(a) * .5, -.12), .05)], 4, bark, flat=True) for a in range(20, 380, 72)]
    for k in range(n): t = .50 + .5 * k / (n - 1); a = 137.5 * k + seed * 31; q = (1.35 - .95 * (k / (n - 1))) * h / 7; x, y, z = at(t); p = (x + S_(a) * q, y + C_(a) * q, z + .25); c.tube([(at(t - .06), .07), (p, .03)], 4, bark, flat=True); s = h / 7 * (1.9 - .7 * k / (n - 1)); leafcloud(c, p, (s, s, s * .52), LEAVES[who], seed + k, 9)
    leafcloud(c, (lx, ly, h + .1), (h / 6, h / 6, h / 7), LEAVES[who], seed + 9, 5); [lantern_(c, S_(a) * 1.0 * h / 7, C_(a) * 1.0 * h / 7, h * .55, who, .7, .5) for a in (seed * 40,)] if seed % 2 else None; return c
def grown(name, label, examine, size, make, r, action="Chop down", **k):
    piece(name, size=size, clip=2, low=False, label=label, examine=examine, actions=[action] if action else [], light=(28, 16), **k)(make)
for who_, a_ in (("silver", 0), ("dusk", 30), ("pale", 60)):
    n_ = {"silver": "Silverbough", "dusk": "Duskbloom tree", "pale": "Pale tree"}[who_]
    grown(f"tree_{who_}", n_, "Its leaves give a little light, and no shadow to speak of.", (1, 1), lambda who=who_, a=a_: slender(who, 501 + a, 6.4), .2, None); grown(f"tall_{who_}", n_, "It has been here longer than the war. Only just.", (2, 2), lambda who=who_, a=a_: slender(who, 504 + a, 9.6, 8, .9), .3, None); grown(f"sapling_{who_}", n_ + " sapling", "Two hundred years old. A baby.", (1, 1), lambda who=who_, a=a_: slender(who, 507 + a, 3.4, 4, .25), .1, None)
