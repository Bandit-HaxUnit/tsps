"""What is seen in Mascarelle when something happens: light, smoke, glass, porcelain, black lilies, and ground that is marked."""
from mhouse import *
from kit import Rig, keyed
import random, math
FX = Rig(30714, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
GOLDY, PALE, RED_, WINE, TEAL_, GREEN_, DGREEN, SMOKE, DARK_, PORC_, GLASS, FIRE = (7, 7, 66), (8, 6, 98), (0, 7, 34), (0, 6, 18), (32, 5, 40), (17, 7, 52), (18, 6, 30), (12, 1, 34), (0, 0, 5), (8, 0, 100), (30, 3, 80), (5, 7, 58)
def effect(name, anim, ambient=60):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone, alpha=0): c.hull([(x, y, z + d) for x, y in pts for d in (0, .012)], col, bone=bone, alpha=alpha)
def ring_(c, r, w, z, col, bone, n=20, alpha=0): [flat(c, [(S_(a) * r, C_(a) * r), (S_(b) * r, C_(b) * r), (S_(b) * (r - w), C_(b) * (r - w)), (S_(a) * (r - w), C_(a) * (r - w))], z, col, bone, alpha) for a, b in [(360 * k / n, 360 * (k + 1) / n) for k in range(n)]]
def corners(c, col, long=.34, wide=.07):
    for a in range(0, 360, 90): R = rotation((0, 0, a)); q = lambda x, y: tuple((R @ A(x, y, 0))[:2]); flat(c, [q(-.47, -.47), q(-.47 + long, -.47), q(-.44 + long, -.47 + wide), q(-.47 + wide, -.47 + wide)], .03, col, "ring"); flat(c, [q(-.47, -.47), q(-.47, -.47 + long), q(-.47 + wide, -.44 + long), q(-.47 + wide, -.47 + wide)], .03, col, "ring")
def star(c, z, r, col, bone="core", n=8, thin=.2): [flat(c, [(0, 0), (S_(a + 14) * r * thin * 1.6, C_(a + 14) * r * thin * 1.6), (S_(a) * r, C_(a) * r), (S_(a - 14) * r * thin * 1.6, C_(a - 14) * r * thin * 1.6)], z, col, bone) for a in range(0, 360, 360 // n)]
def mask_(c, z, s, col, eye, bone="core"):
    flat(c, [(S_(a) * .24 * s, (C_(a) * .30 - (.0 if C_(a) > 0 else -.02)) * s) for a in range(0, 360, 30)], z, col, bone); [flat(c, [(e * .10 * s + a * s, .05 * s + b * s) for a, b in ((-.07, 0), (0, .035), (.07, 0), (0, -.035))], z + .014, eye, bone) for e in (1, -1)]; flat(c, [(-.08 * s, -.13 * s), (0, -.17 * s), (.08 * s, -.13 * s), (0, -.145 * s)], z + .014, eye, bone)
@effect("mark", "mark")
def mark(): c = Model(FX, 1); corners(c, RED_); mask_(c, .035, .82, RED_, DARK_); return c
@effect("safe", "mark")
def safe(): c = Model(FX, 2); corners(c, GOLDY); star(c, .035, .36, PALE); return c
@effect("step", "glow", 110)
def step(): c = Model(FX, 3); flat(c, [(-.42, -.42), (.42, -.42), (.42, .42), (-.42, .42)], .06, GOLDY, "ring", 70); star(c, .08, .34, PALE, n=4, thin=.3); [c.tube([((x, y, .05), .035), ((x, y, .9), 0)], 4, PALE, bone="core", alpha=90) for x in (-.36, .36) for y in (-.36, .36)]; return c
@effect("wrong", "burst")
def wrong(): c = Model(FX, 4); [c.tube([((S_(a) * .12, C_(a) * .12, 0), .05), ((S_(a) * .34, C_(a) * .34, .9), 0)], 4, [RED_, WINE][k % 2], bone="core") for k, a in enumerate(range(0, 360, 36))]; ring_(c, .5, .12, .03, RED_, "ring"); return c
def beam_(c, way): f = lambda a, b, z: (a, b, z) if way == "x" else (b, a, z); [c.tube([(f(-.52, 0, 1.12), r), (f(.52, 0, 1.12), r)], 6, col, bone=b, alpha=al) for r, col, b, al in ((.045, PALE, "core", 0), (.13, GOLDY, "core", 130))]; [c.ball(f(x, y, z), .018, PALE, 1, bone="ring") for x, y, z in ((-.3, .2, .8), (.1, -.22, 1.4), (.35, .1, .6))]
@effect("beam_ew", "beam", 120)
def beam_ew(): c = Model(FX, 5); beam_(c, "x"); return c
@effect("beam_ns", "beam", 120)
def beam_ns(): c = Model(FX, 6); beam_(c, "y"); return c
def cloud(c, cols, n, wide, high, big, seed, alpha=80): g = random.Random(seed); [c.rock((S_(a) * r, C_(a) * r, z), (s, s, s * .8), tone(cols[k % len(cols)], g.uniform(-6, 8)), n=8, bone=("core", "ring")[k % 3 == 0], alpha=alpha) for k, (a, r, z, s) in enumerate((137.5 * k, wide * math.sqrt((k + .5) / n), g.uniform(.1, high), big * g.uniform(.7, 1.15)) for k in range(n))]
@effect("smoke", "billow")
def smoke(): c = Model(FX, 7); cloud(c, [SMOKE, (12, 2, 46), (12, 1, 22)], 10, .42, 1.5, .42, 3); return c
@effect("gas", "linger")
def gas(): c = Model(FX, 8); flat(c, [(S_(a) * .5, C_(a) * .5) for a in range(0, 360, 30)], .03, DGREEN, "ring", 60); cloud(c, [GREEN_, DGREEN, (15, 5, 60)], 8, .36, .55, .26, 5, 90); return c
@effect("vial", "spin")
def vial(): c = Model(FX, 9); lathe(c, "core", (0, 0, 0), [(.0, -.14), (.11, -.10), (.13, .02), (.05, .12), (.045, .22)], 8, GREEN_); c.tube([((0, 0, .22), .05), ((0, 0, .28), .04)], 6, (4, 3, 24), bone="core"); return c
def lathe(c, bone, at, rows, n, col): x, y, z = at; [c.hull([(x + S_(a) * r, y + C_(a) * r, z + h) for r, h in (p, q) for a in range(0, 360, 360 // n)], col, bone=bone) for p, q in zip(rows, rows[1:])]
@effect("glass", "burst")
def glass(): c = Model(FX, 10); g = random.Random(4); [c.hull([(x + a, y + b, z + d) for a, b, d in ((0, 0, 0), (.09, .02, .03), (.03, .06, .16), (.01, .0, .02))], [GLASS, GREEN_][k % 2], bone="core") for k, (x, y, z) in enumerate((g.uniform(-.4, .4), g.uniform(-.4, .4), g.uniform(.05, .9)) for _ in range(16))]; ring_(c, .5, .16, .03, GREEN_, "ring", alpha=40); return c
@effect("porcelain", "burst")
def porcelain(): c = Model(FX, 11); g = random.Random(8); [c.hull([(x + a * s, y + b * s, z + d * s) for a, b, d in ((0, 0, 0), (.16, .02, .05), (.06, .05, .20), (.12, -.04, .13), (.05, .03, .02))], [PORC_, tone(PORC_, -14), PORC_, GOLDY][k % 4], bone="core") for k, (x, y, z, s) in enumerate((g.uniform(-.42, .38), g.uniform(-.42, .38), g.uniform(.05, 1.4), g.uniform(.7, 1.3)) for _ in range(22))]; return c
@effect("shock", "shock")
def shock(): c = Model(FX, 12); ring_(c, 1.5, .16, .05, GOLDY, "core", 28); ring_(c, 1.28, .10, .04, WINE, "core", 28); [c.rock((S_(a) * 1.4, C_(a) * 1.4, .1), (.22, .22, .28), SMOKE, n=6, bone="core", alpha=50) for a in range(0, 360, 40)]; return c
@effect("note", "drift", 100)
def note(): c = Model(FX, 13); c.ball((0, 0, 0), .11, RED_, 1, (1.2, .5, .9), bone="core"); c.hull([(.09 + a, b, z) for a in (0, .03) for b in (-.015, .015) for z in (0, .46)], RED_, bone="core"); c.hull([(.10, -.015, .46), (.10, .015, .46), (.28, 0, .28), (.26, 0, .24), (.10, 0, .34)], RED_, bone="core"); [c.ball((S_(a) * .2, .1, C_(a) * .2 + .1), .03, GOLDY, 1, bone="ring") for a in range(0, 360, 90)]; return c
@effect("ray", "drift", 120)
def ray(): c = Model(FX, 14); c.ball((0, 0, .05), .13, PALE, 1, bone="core"); [c.hull([(S_(a + e) * .11, y, .05 + C_(a + e) * .11) for e in (-14, 14) for y in (-.02, .02)] + [(S_(a) * .34, 0, .05 + C_(a) * .34)], GOLDY, bone="ring") for a in range(0, 360, 45)]; c.tube([((0, .1, .05), .09), ((0, .7, .05), 0)], 5, FIRE, bone="core", alpha=60); return c
@effect("sunburst", "burst", 110)
def sunburst(): c = Model(FX, 15); [c.tube([((S_(a) * .1, C_(a) * .1, .05), .06), ((S_(a) * .55, C_(a) * .55, .3 + .9 * (k % 2)), 0)], 4, [GOLDY, PALE, FIRE][k % 3], bone="core") for k, a in enumerate(range(0, 360, 24))]; star(c, .03, .55, GOLDY, "ring"); return c
@effect("lilies", "rise")
def lilies():
    c = Model(FX, 16); g = random.Random(5)
    for k in range(7): a = 137.5 * k; r = .14 + .05 * k; x, y, z = S_(a) * r, C_(a) * r, .35 + .12 * (k % 4); c.tube([((x, y, 0), .015), ((x * 1.1, y * 1.1, z), .012)], 3, (18, 3, 12), bone="core"); [c.hull([(x * 1.1, y * 1.1, z), (x * 1.1 + S_(b - 25) * .07, y * 1.1 + C_(b - 25) * .07, z + .08), (x * 1.1 + S_(b + 25) * .07, y * 1.1 + C_(b + 25) * .07, z + .08), (x * 1.1 + S_(b) * .16, y * 1.1 + C_(b) * .16, z + .14), (x * 1.1, y * 1.1, z + .05)], [DARK_, (0, 0, 12), (44, 2, 10)][k % 3], bone="core") for b in range(0, 360, 72)]
    ring_(c, .5, .3, .025, DARK_, "ring", alpha=70); return c
@effect("splash", "burst_slow")
def splash(): c = Model(FX, 17); g = random.Random(4); [c.tube([((S_(a) * r, C_(a) * r, 0), .08), ((S_(a) * r * 1.5, C_(a) * r * 1.5, h * .6), .09), ((S_(a) * r * 2.1, C_(a) * r * 2.1, h), 0)], 4, [TEAL_, (31, 3, 70), (30, 4, 26)][k % 3], bone="core") for k, (a, r, h) in enumerate((137.5 * k, .07 + .012 * k, g.uniform(.7, 1.5)) for k in range(16))]; ring_(c, .55, .2, .03, (31, 2, 80), "ring", alpha=40); return c
@effect("confetti", "flutter", 90)
def confetti(): c = Model(FX, 18); g = random.Random(9); [flat(c, [(x, y), (x + .07, y + .02), (x + .06, y + .09), (x - .01, y + .07)], z, [GOLDY, RED_, TEAL_, PORC_][k % 4], ("core", "ring")[k % 2]) for k, (x, y, z) in enumerate((g.uniform(-1.4, 1.4), g.uniform(-1.4, 1.4), g.uniform(.2, 3.2)) for _ in range(54))]; return c
@effect("snatch", "gulp")
def snatch(): c = Model(FX, 19); [c.tube([((S_(a) * .9, C_(a) * .9, 0), .05), ((S_(a + 40) * .8, C_(a + 40) * .8, .9), .09), ((S_(a + 90) * .4, C_(a + 90) * .4, 1.7), .06), ((S_(a + 130) * .1, C_(a + 130) * .1, 2.2), 0)], 4, [RED_, GOLDY, WINE][k % 3], bone="core") for k, a in enumerate(range(0, 360, 40))]; return c
@effect("mend", "rise", 90)
def mend(): c = Model(FX, 20); [c.ball((S_(a) * r, C_(a) * r, .2 + .12 * k), .05, [GOLDY, PALE][k % 2], 1, bone="core") for k, (a, r) in enumerate((137.5 * k, .34) for k in range(12))]; ring_(c, .5, .08, .03, GOLDY, "ring"); return c
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS = dict(
    mark=(90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.15, {"all": {"scale": sc(1.08, 1)}}), (.5, {"all": {"scale": sc(.94, 1)}, "core": {"turn": (0, 14, 0)}}), (.85, {"all": {"scale": sc(1.04, 1)}, "core": {"turn": (0, -14, 0)}}), (1, {"all": {"scale": sc(.05, 1)}})])),
    glow=(48, 4, keyed([(0, {"core": {"scale": sc(.5, .05)}, "ring": {"scale": sc(.3, 1)}}), (.25, {"core": {"scale": sc(1, 1.1)}, "ring": {"scale": sc(1.05, 1)}}), (.7, {"core": {"scale": sc(1, .8)}, "ring": {"scale": sc(1, 1)}}), (1, {"core": {"scale": sc(.9, .02)}, "ring": {"scale": sc(.1, 1)}})])),
    beam=(150, 6, keyed([(0, {"core": {"scale": sc(1)}}), (.5, {"core": {"scale": sc(1)}, "ring": {"move": (0, -20, 0)}}), (1, {"core": {"scale": sc(1)}, "ring": {"move": (0, 14, 0)}})])),
    burst=(45, 3, keyed([(0, {"core": {"scale": sc(.4, .05)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1, 1.1)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.15, .8), "turn": (0, 14, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(1.25, .02), "turn": (0, 22, 0)}, "ring": {"scale": sc(.1)}})])),
    burst_slow=(75, 5, keyed([(0, {"core": {"scale": sc(.4, .02)}, "ring": {"scale": sc(.2)}}), (.3, {"core": {"scale": sc(1, 1.1), "turn": (0, 20, 0)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.1, .8), "turn": (0, 34, 0)}, "ring": {"scale": sc(1.1)}}), (1, {"core": {"scale": sc(1.3, .01), "turn": (0, 50, 0)}, "ring": {"scale": sc(.9, .02)}})])),
    billow=(96, 6, keyed([(0, {"core": {"scale": sc(.3, .2)}, "ring": {"scale": sc(.2, .2)}}), (.3, {"core": {"scale": sc(1.05), "turn": (0, 24, 0)}, "ring": {"scale": sc(1), "turn": (0, -18, 0)}}), (.7, {"core": {"scale": sc(1.2, 1.1), "turn": (0, 54, 0), "move": (0, -24, 0)}, "ring": {"scale": sc(1.15), "turn": (0, -44, 0)}}), (1, {"core": {"scale": sc(.4), "turn": (0, 80, 0), "move": (0, -90, 0)}, "ring": {"scale": sc(.3), "turn": (0, -70, 0), "move": (0, -70, 0)}})])),
    linger=(150, 6, keyed([(0, {"core": {"scale": sc(.3)}, "ring": {"scale": sc(.2, 1)}}), (.12, {"core": {"scale": sc(1)}, "ring": {"scale": sc(1, 1)}}), (.5, {"core": {"scale": sc(1.1, .8), "turn": (0, 50, 0)}, "ring": {"scale": sc(1.04, 1)}}), (.88, {"core": {"scale": sc(1, 1), "turn": (0, 100, 0)}, "ring": {"scale": sc(1, 1)}}), (1, {"core": {"scale": sc(.2), "turn": (0, 120, 0)}, "ring": {"scale": sc(.1, 1)}})])),
    shock=(36, 3, keyed([(0, {"core": {"scale": sc(.15, .4)}}), (.7, {"core": {"scale": sc(1.0, 1)}}), (1, {"core": {"scale": sc(1.25, .05)}})])),
    rise=(60, 4, keyed([(0, {"core": {"scale": sc(.8, .05)}, "ring": {"scale": sc(.3)}}), (.45, {"core": {"scale": sc(1, 1.1), "turn": (0, 20, 0)}, "ring": {"scale": sc(1)}}), (.8, {"core": {"scale": sc(1, 1), "turn": (0, 30, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.7, .02), "turn": (0, 40, 0)}, "ring": {"scale": sc(.05)}})])),
    gulp=(60, 4, keyed([(0, {"core": {"scale": sc(1.3, .03)}}), (.4, {"core": {"scale": sc(1.1, 1.1), "turn": (0, 40, 0)}}), (.75, {"core": {"scale": sc(.4, .8), "turn": (0, 110, 0)}}), (1, {"core": {"scale": sc(.05, .02), "turn": (0, 150, 0)}})])),
    flutter=(120, 5, keyed([(0, {"core": {"move": (0, -260, 0), "scale": sc(.6)}, "ring": {"move": (0, -330, 0), "scale": sc(.7)}}), (.5, {"core": {"move": (14, -110, 10), "turn": (0, 40, 0)}, "ring": {"move": (-14, -150, 0), "turn": (0, -34, 0)}}), (.9, {"core": {"move": (0, 0, 0), "turn": (0, 80, 0), "scale": sc(1, .02)}, "ring": {"turn": (0, -70, 0), "scale": sc(1, .02)}}), (1, {"core": {"turn": (0, 80, 0), "scale": sc(.1, .02)}, "ring": {"turn": (0, -70, 0), "scale": sc(.1, .02)}})])),
    spin=(24, 3, lambda t: {"core": {"turn": (256 * t, 0, 0)}}),
    drift=(24, 3, lambda t: {"ring": {"turn": (0, 0, 256 * t)}, "core": {"scale": sc(1 + .15 * math.sin(2 * math.pi * t))}}))
def build(out, look=None):
    import json, os; from kit import animation, preview; [os.makedirs(os.path.join(out, d), exist_ok=True) for d in ("anim", "effect")]
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "mascarelle_fx_" + n, cycles, hold, pose, loop=n in ("drift", "spin"))
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=dict(shock=4, confetti=5, snatch=3.4, sunburst=2.4, splash=3).get(n, 2.0), look=(0, 0, .5), pitch=60, background=(.12, .16, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
