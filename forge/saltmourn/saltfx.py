"""What the fights in Saltmourn show: rings of water, drowned hands, light on dry ground, the Siren's song."""
from harbour import *
from kit import Rig, keyed
FX = Rig(30711, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
SEA_, FOAM, DEEP_, GOLD_, RED, GLOW = (33, 4, 42), (32, 2, 92), (35, 4, 26), (7, 6, 70), (1, 7, 40), (32, 6, 84)
def effect(name, anim, ambient=60):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone, alpha=0): c.hull([(x, y, z + d) for x, y in pts for d in (0, .012)], col, bone=bone, alpha=alpha)
def corners(c, col, long=.34, wide=.07):
    for a in range(0, 360, 90): R = rotation((0, 0, a)); q = lambda x, y: tuple((R @ A(x, y, 0))[:2]); flat(c, [q(-.47, -.47), q(-.47 + long, -.47), q(-.44 + long, -.47 + wide), q(-.47 + wide, -.47 + wide)], .03, col, "ring"); flat(c, [q(-.47, -.47), q(-.47, -.47 + long), q(-.47 + wide, -.44 + long), q(-.47 + wide, -.47 + wide)], .03, col, "ring")
def spikes(c, n, r, h, cols, bone="core", w=.06, alpha=0, seed=1):
    g = random.Random(seed)
    for k in range(n): a = 137.5 * k; d = r * math.sqrt((k + .3) / n); x, y = S_(a) * d, C_(a) * d; z = h * (1.15 - d / r * .6) * g.uniform(.8, 1.15); c.tube([((x, y, 0), w), ((x * 1.3, y * 1.3, z * .55), w * 1.25), ((x * 1.8, y * 1.8, z), 0)], 4, tone(cols[k % len(cols)], g.uniform(-5, 5)), bone=bone, alpha=alpha)
@effect("mark", "mark")
def mark():                                                   # red corners round a cracked bell
    c = Model(FX, 1); corners(c, RED); flat(c, [(-.17, -.16), (.17, -.16), (.11, .02), (.08, .15), (-.08, .15), (-.11, .02)], .035, (1, 6, 34), "core"); flat(c, [(-.05, -.24), (.05, -.24), (.05, -.17), (-.05, -.17)], .035, RED, "core"); return c
@effect("safe", "mark")
def safe():                                                   # lantern light: stand here
    c = Model(FX, 2); corners(c, GOLD_); [flat(c, [(S_(a) * .09, C_(a) * .09), (S_(a + 18) * .20, C_(a + 18) * .20), (S_(a) * .34, C_(a) * .34), (S_(a - 18) * .20, C_(a - 18) * .20)], .035, (8, 6, 84), "core") for a in range(0, 360, 60)]; return c
@effect("wave", "wave")
def wave():
    c = Model(FX, 3); [c.hull([(S_(a) * .50, C_(a) * .50, 0), (S_(a + 45) * .50, C_(a + 45) * .50, 0), (S_(a + 22) * .22, C_(a + 22) * .22, .62), (0, 0, .30)], tone(SEA_, 8 * ((a // 45) % 2)), bone="core", alpha=70) for a in range(0, 360, 45)]; [c.rock((S_(a) * .20, C_(a) * .20, .60), (.20, .20, .15), FOAM, n=7, bone="core") for a in range(0, 360, 72)]; return c
@effect("splash", "burst")
def splash(): c = Model(FX, 4); spikes(c, 13, .34, 1.35, [SEA_, FOAM, DEEP_], seed=4); c.hull([(S_(a) * .48, C_(a) * .48, z) for a in range(0, 360, 40) for z in (0, .03)], FOAM, bone="ring", alpha=90); return c
@effect("hands", "burst")
def hands():
    c = Model(FX, 5); c.hull([(S_(a) * .46, C_(a) * .46, z) for a in range(0, 360, 36) for z in (.0, .02)], (35, 3, 12), bone="ring")
    for x, y, a, h in ((-.16, .05, 10, .75), (.18, -.08, -14, .95), (.02, .22, 4, .6)):
        m = rotation((a, a * .6, a * 3)); q = lambda u, v, w: tuple(m @ A(u, v, w) + A(x, y, 0)); skin = (32, 2, 48); c.tube([(q(0, 0, 0), .06), (q(0, 0, h * .6), .045), (q(0, 0, h * .7), .035)], 5, skin, bone="core"); c.hull([q(u, v, w * 1.0 + h * .7) for u in (-.05, .05) for v in (-.02, .02) for w in (0, .11)], skin, bone="core"); [c.tube([(q(u, 0, h * .7 + .10), .017), (q(u * 1.5, -.04, h * .7 + .20), .014), (q(u * 1.5, -.10, h * .7 + .24), .004)], 4, tone(skin, -6), bone="core") for u in (-.045, -.015, .015, .045)]
    return c
@effect("surge", "burst_slow")
def surge(): c = Model(FX, 6); spikes(c, 22, .9, 2.3, [SEA_, FOAM, DEEP_, SEA_], w=.12, seed=6); [c.rock((S_(a) * .9, C_(a) * .9, .1), (.5, .4, .35), FOAM, n=8, bone="ring", alpha=60) for a in range(0, 360, 45)]; return c
@effect("mend", "rise")
def mend(): c = Model(FX, 7); [lock(c, "core", (S_(a) * R, C_(a) * R, .1 + .30 * k), (S_(a), C_(a), .3), .6, .13, [GLOW, SEA_, FOAM][j % 3], fall=(C_(a), -S_(a), .6), lift=.1, back=True) for k in range(6) for j in range(6) for a, R in [(60 * j + 35 * k, 1.7 - .12 * k)]]; return c
@effect("peal", "peal")
def peal():                                                   # the sound of the bell, seen
    c = Model(FX, 8); [c.hull([(S_(a) * R, C_(a) * R, z), (S_(a + 15) * R, C_(a + 15) * R, z), (S_(a) * (R - w), C_(a) * (R - w), z), (S_(a + 15) * (R - w), C_(a + 15) * (R - w), z), (S_(a + 7) * (R - w / 2), C_(a + 7) * (R - w / 2), z + .10)], col, bone=b, alpha=50) for R, w, z, col, b in ((1.5, .22, .5, GOLD_, "core"), (1.05, .15, 1.1, GLOW, "ring"), (.65, .10, 1.7, GOLD_, "core")) for a in range(0, 360, 15)]; return c
@effect("song", "rise")
def song():                                                   # notes that circle whoever is listening
    c = Model(FX, 9)
    for k in range(7):
        a = 360 / 7 * k; p = A(S_(a) * .5, C_(a) * .5, .3 + .22 * k); col = [GLOW, (60, 4, 70), FOAM][k % 3]; c.rock(tuple(p), (.12, .10, .09), col, n=8, bone="core"); c.hull([tuple(p + A(x, 0, z)) for x in (.035, .055) for z in (0, .26)] + [tuple(p + A(.045, .02, .13))], col, bone="core"); c.hull([tuple(p + A(x, 0, z)) for x, z in ((.045, .26), (.045, .19), (.15, .15), (.13, .20))] + [tuple(p + A(.09, .02, .2))], col, bone="core")
    return c
@effect("spark", "burst")
def spark():
    c = Model(FX, 10); g = random.Random(3)
    for k in range(7):
        a = 51 * k; p = [A(0, 0, .5)]; [p.append(p[-1] + A(S_(a + g.uniform(-50, 50)) * .16, C_(a + g.uniform(-50, 50)) * .16, g.uniform(-.12, .20))) for _ in range(4)]; [c.tube([(tuple(u), .022), (tuple(v), .012)], 3, (9, 5, 100) if k % 2 else (32, 5, 104), bone="core") for u, v in zip(p, p[1:])]
    return c
@effect("wisp", "drift")
def wisp():                                                   # what the bride throws: a scrap of veil with a cold light in it
    c = Model(FX, 11); c.ball((0, 0, .1), .10, (32, 3, 112), 1, bone="core"); [lock(c, "ring", (S_(a) * .06, .05, .1 + C_(a) * .06), (S_(a), 0, C_(a)), .55, .12, tone((33, 1, 86), -8 * (k % 3)), fall=(S_(a) * .3, 1, C_(a) * .3), lift=.1, back=True) for k, a in enumerate(range(0, 360, 60))]; return c
@effect("chill", "burst")
def chill(): c = Model(FX, 12); spikes(c, 11, .36, .95, [(33, 1, 92), (32, 4, 74), (34, 2, 56)], w=.045, seed=9); c.hull([(S_(a) * .45, C_(a) * .45, z) for a in range(0, 360, 60) for z in (0, .03)], (33, 2, 80), bone="ring", alpha=60); return c
@effect("dust", "burst_slow")
def dust():                                                   # stone flying where the bell comes down
    c = Model(FX, 13); g = random.Random(5); [c.rock((S_(a) * 1.3, C_(a) * 1.3, .1), (.55, .5, .45), tone(SLAB, g.uniform(-8, 6)), (g.uniform(-20, 20), 0, a), n=9, bone="ring") for a in range(0, 360, 40)]; spikes(c, 16, .9, 1.6, [SLAB, FOAM, SEA_], w=.10, seed=8); return c
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS = dict(
    mark=(90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.15, {"all": {"scale": sc(1.08, 1)}}), (.5, {"all": {"scale": sc(.94, 1)}, "core": {"turn": (0, 14, 0)}}), (.85, {"all": {"scale": sc(1.04, 1)}, "core": {"turn": (0, -14, 0)}}), (1, {"all": {"scale": sc(.05, 1)}})])),
    wave=(27, 3, keyed([(0, {"core": {"scale": sc(.8, .05)}}), (.35, {"core": {"scale": sc(1.05, 1.15)}}), (.7, {"core": {"scale": sc(1.05, .8)}}), (1, {"core": {"scale": sc(1.1, .02)}})])),
    burst=(45, 3, keyed([(0, {"core": {"scale": sc(.6, .02)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1, 1.15)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.05, .9)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.7, .01), "move": (0, 10, 0)}, "ring": {"scale": sc(.1)}})])),
    burst_slow=(75, 5, keyed([(0, {"core": {"scale": sc(.4, .02)}, "ring": {"scale": sc(.2)}}), (.3, {"core": {"scale": sc(1, 1.1), "turn": (0, 20, 0)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.1, .8), "turn": (0, 34, 0)}, "ring": {"scale": sc(1.1)}}), (1, {"core": {"scale": sc(1.3, .01), "turn": (0, 50, 0)}, "ring": {"scale": sc(.9, .02)}})])),
    rise=(60, 4, keyed([(0, {"core": {"scale": sc(1.3, .1)}}), (.6, {"core": {"scale": sc(1, 1.2), "turn": (0, 90, 0)}}), (1, {"core": {"scale": sc(.1, 1.6), "turn": (0, 150, 0), "move": (0, -80, 0)}})])),
    peal=(48, 3, keyed([(0, {"core": {"scale": sc(.2)}, "ring": {"scale": sc(.2)}}), (.6, {"core": {"scale": sc(3.0, 1.2)}, "ring": {"scale": sc(3.8, 1.1)}}), (1, {"core": {"scale": sc(5.0, .1)}, "ring": {"scale": sc(6.0, .1)}})])),
    drift=(24, 3, lambda t: {"ring": {"turn": (0, 0, 256 * t)}, "core": {"scale": sc(1 + .15 * math.sin(2 * math.pi * t))}}))
def build(out, look=None):
    import json, os; from kit import animation, preview
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "saltmourn_fx_" + n, cycles, hold, pose, loop=n == "drift")
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=300, ortho={"peal": 4, "mend": 5, "surge": 5, "dust": 5}.get(n, 2.0), look=(0, 0, .5), pitch=60, background=(.12, .16, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
