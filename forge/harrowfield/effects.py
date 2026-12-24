"""What the Harvest King's fight shows: warnings on the ground, wheat that comes up like knives, crows and straw."""
from pieces import *
from kit import keyed
G, H_, D = (8, 6, 58), (8, 7, 80), (7, 5, 40); RED = (2, 7, 46)
FX = Rig(30701, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); CROW = Rig(30702, {"body": (None, (0, 0, .3)), "wingL": ("body", (.06, 0, .33)), "wingR": ("body", (-.06, 0, .33))})
EFFECTS = {}
def effect(name, anim, ambient=70):
    def add(f): EFFECTS[name] = dict(name=name, anim=anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone): c.hull([(x, y, z + d) for x, y in pts for d in (0, .012)], col, bone=bone)
@effect("mark", "mark")
def mark():                                                   # a sickle-moon at every corner, and an eye of corn
    c = Model(FX, 1)
    for a in range(0, 360, 90): R = rotation((0, 0, a)); q = lambda x, y: tuple((R @ A(x, y, 0))[:2]); flat(c, [q(-.46, -.46), q(-.12, -.46), q(-.18, -.39), q(-.39, -.39)], .02, RED, "ring"); flat(c, [q(-.46, -.46), q(-.46, -.12), q(-.39, -.18), q(-.39, -.39)], .02, RED, "ring"); flat(c, [q(0, -.30), q(-.07, -.17), q(0, -.07), q(.07, -.17)], .03, G, "core")
    return c
@effect("reap", "burst")
def reap():
    c = Model(FX, 2); r = random.Random(4); c.rock((0, 0, .02), (.75, .75, .16), (5, 3, 22), n=14, bone="ring")
    for k in range(11): a = 137.5 * k; d = .34 * math.sqrt(k / 11); x, y = S_(a) * d, C_(a) * d; h = 1.35 - 1.3 * d + r.uniform(-.1, .15); c.tube([((x, y, 0), .035), ((x * 1.3, y * 1.3, h * .55), .05), ((x * 1.7, y * 1.7, h), 0)], 4, tone([G, H_, D][k % 3], r.uniform(-5, 5)), bone="core")
    return c
@effect("chaff", "puff")
def chaff():
    c = Model(FX, 3); r = random.Random(5)
    for k in range(14): a = 137.5 * k; d = .12 + .034 * k; p = A(S_(a) * d, C_(a) * d, .12 + r.uniform(0, .5)); w = A(C_(a), -S_(a), .3) * .13; c.hull([tuple(p - w), tuple(p + w), tuple(p + A(0, 0, .035)), tuple(p + A(S_(a), C_(a), 0) * .04)], [G, H_, (8, 2, 84)][k % 3], bone="core")
    return c
@effect("crow", "crow_fly", 30)
def crow():
    c = Model(CROW, 6); B = (42, 1, 14); c.tube([((0, .34, .30), .02), ((0, .16, .30), .09), ((0, -.08, .32), .10), ((0, -.22, .35), .065), ((0, -.29, .35), .03), ((0, -.40, .33), 0)], 6, lambda n, p: (7, 4, 40) if p.y < -.29 else B, bone="body"); [c.ball((s * .05, -.24, .375), .016, (2, 7, 56), 1, bone="body") for s in (-1, 1)]; [lock(c, "body", (x, .30, .30), (0, 0, 1), .22, .07, (42, 1, 10 + 3 * k), fall=(x * 3, 1, 0), lift=.05, back=True) for k, x in enumerate((-.05, 0, .05))]
    for s, b in ((1, "wingL"), (-1, "wingR")): [lock(c, b, (s * (.06 + .10 * k), -.06 + .02 * k, .33), (0, 0, 1), .34 - .02 * k, .14, (42, 1, 10 + 3 * (k % 3)), fall=(s * (.35 + .22 * k), 1 - .16 * k, 0), lift=.04, back=True) for k in range(5)]; c.hull([(s * .05, -.08, .34), (s * .05, .10, .32), (s * .55, -.10, .33), (s * .50, .02, .31), (s * .3, -.13, .36)], B, bone=b)
    return c
@effect("feathers", "puff", 30)
def feathers():
    c = Model(FX, 7)
    for k in range(10): a = 137.5 * k; d = .10 + .035 * k; lock(c, "core", (S_(a) * d, C_(a) * d, .5 + .05 * (k % 5)), (S_(a), C_(a), .4), .24, .07, (42, 1, 10 + 4 * (k % 3)), fall=(C_(a), -S_(a), .2), back=True)
    return c
@effect("mend", "rise")
def mend():
    c = Model(FX, 8); [lock(c, "core", (S_(a) * R, C_(a) * R, .1 + .26 * k), (S_(a), C_(a), .3), .55, .12, [G, H_, D][j % 3], fall=(C_(a), -S_(a), .6), lift=.1, back=True) for k in range(5) for j in range(6) for a, R in [(60 * j + 35 * k, 1.5 - .12 * k)]]; return c
@effect("awaken", "burst_slow")
def awaken():
    c = Model(FX, 9); r = random.Random(9); [c.rock((S_(a) * 1.6, C_(a) * 1.6, .1), (.7, .6, .55), tone((5, 3, 24), r.uniform(-6, 6)), (r.uniform(-20, 20), 0, a), n=10, bone="ring") for a in range(0, 360, 36)]; [c.tube([((S_(a) * R, C_(a) * R, 0), .07), ((S_(a) * R * 1.25, C_(a) * R * 1.25, h * .6), .09), ((S_(a) * R * 1.7, C_(a) * R * 1.7, h), 0)], 4, [G, H_, D][k % 3], bone="core") for k in range(30) for a, R, h in [(137.5 * k, .4 + .045 * k, 3.0 - .05 * k)]]; return c
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS_ = dict(
    mark=(FX, 90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.18, {"all": {"scale": sc(1.08, 1)}, "core": {"turn": (0, 32, 0)}}), (.55, {"all": {"scale": sc(.94, 1)}, "core": {"turn": (0, 64, 0)}}), (.85, {"all": {"scale": sc(1.06, 1)}, "core": {"turn": (0, 128, 0)}}), (1, {"all": {"scale": sc(.05, 1)}, "core": {"turn": (0, 160, 0)}})]), False),
    burst=(FX, 45, 3, keyed([(0, {"core": {"scale": sc(.6, .02)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1, 1.15)}, "ring": {"scale": sc(1.1)}}), (.65, {"core": {"scale": sc(1.05, 1)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.5, .01), "move": (0, 20, 0)}, "ring": {"scale": sc(.1)}})]), False),
    burst_slow=(FX, 120, 5, keyed([(0, {"core": {"scale": sc(.4, .02)}, "ring": {"scale": sc(.2)}}), (.45, {"core": {"scale": sc(1, 1.1), "turn": (0, 30, 0)}, "ring": {"scale": sc(1.1)}}), (.75, {"core": {"scale": sc(1.1, 1), "turn": (0, 50, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(1.3, .01), "turn": (0, 70, 0)}, "ring": {"scale": sc(.9, .02)}})]), False),
    puff=(FX, 30, 3, keyed([(0, {"core": {"scale": sc(.3)}}), (.5, {"core": {"scale": sc(1.3), "turn": (0, 40, 0), "move": (0, -14, 0)}}), (1, {"core": {"scale": sc(.05), "turn": (0, 70, 0), "move": (0, -40, 0)}})]), False),
    rise=(FX, 60, 4, keyed([(0, {"core": {"scale": sc(1.4, .1)}}), (.6, {"core": {"scale": sc(1, 1.3), "turn": (0, 90, 0)}}), (1, {"core": {"scale": sc(.05, 1.8), "turn": (0, 150, 0), "move": (0, -80, 0)}})]), False),
    crow_fly=(CROW, 18, 3, lambda t: {"wingL": {"turn": (0, 0, 30 * math.sin(2 * math.pi * t))}, "wingR": {"turn": (0, 0, -30 * math.sin(2 * math.pi * t))}, "body": {"move": (0, 5 * math.cos(2 * math.pi * t), 0)}}, True))
