"""What is seen in Sanctevere when something happens: holy light, doves, lantern light on the floor, steam, and what is under all of it."""
from ahouse import S_, C_, A, rotation, Model
from kit import Rig, keyed
import random, math
FX = Rig(30716, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
WHITE, GOLDY, PALE_G, BLUE_, RED, DRED, NIGHT_, BLACK_, STEAM = (9, 2, 118), (8, 6, 80), (9, 4, 100), (39, 5, 52), (0, 7, 36), (62, 6, 18), (46, 2, 8), (0, 2, 5), (9, 0, 100)
def effect(name, anim, ambient=70):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone, alpha=0): c.hull([(x, y, z + d) for x, y in pts for d in (0, .012)], col, bone=bone, alpha=alpha)
def ring_(c, r, w, z, col, bone, n=20, alpha=0): [flat(c, [(S_(a) * r, C_(a) * r), (S_(b) * r, C_(b) * r), (S_(b) * (r - w), C_(b) * (r - w)), (S_(a) * (r - w), C_(a) * (r - w))], z, col, bone, alpha) for a, b in [(360 * k / n, 360 * (k + 1) / n) for k in range(n)]]
def corners(c, col, long=.34, wide=.07):
    for a in range(0, 360, 90): R = rotation((0, 0, a)); q = lambda x, y: tuple((R @ A(x, y, 0))[:2]); flat(c, [q(-.47, -.47), q(-.47 + long, -.47), q(-.44 + long, -.47 + wide), q(-.47 + wide, -.47 + wide)], .03, col, "ring"); flat(c, [q(-.47, -.47), q(-.47, -.47 + long), q(-.47 + wide, -.44 + long), q(-.47 + wide, -.47 + wide)], .03, col, "ring")
def star(c, z, r, col, bone="core", n=8, thin=.2, turn=0): [flat(c, [(0, 0), (S_(a + 14) * l * thin * 1.6, C_(a + 14) * l * thin * 1.6), (S_(a) * l, C_(a) * l), (S_(a - 14) * l * thin * 1.6, C_(a - 14) * l * thin * 1.6)], z, col, bone) for k in range(n) for a, l in [(turn + 360 * k / n, r * (1 if k % 2 == 0 else .55))]]
def spikes(c, n, r0, r1, h, wide, cols, bone="core", seed=1, lean=1.5): g = random.Random(seed); [c.tube([((S_(a) * r, C_(a) * r, 0), wide), ((S_(a) * r * lean, C_(a) * r * lean, h * g.uniform(.7, 1.1)), 0)], 4, cols[k % len(cols)], bone=bone) for k in range(n) for a, r in [(137.5 * k, r0 + (r1 - r0) * math.sqrt((k + .5) / n))]]

def tongue(c, x, y, z, s, col, bone="core"): c.tube([((x, y, z), .04 * s), ((x, y, z + .10 * s), .10 * s), ((x, y, z + .42 * s), 0)], 5, col, bone=bone)
def dove(c, x, y, z, s, a, bone="core"):
    d = lambda f, r, h: (x + (S_(a) * f + C_(a) * r) * s, y + (C_(a) * f - S_(a) * r) * s, z + h * s); c.hull([d(.22, 0, .03), d(.05, .06, 0), d(.05, -.06, 0), d(-.2, .05, .02), d(-.2, -.05, .02), d(0, 0, .09)], WHITE, bone=bone); [c.hull([d(.09, e * .04, .05), d(-.08, e * .04, .05), d(.02, e * .42, .20), d(-.10, e * .30, .17)], (9, 1, 108), bone=bone) for e in (-1, 1)]
def rays(c, n, r0, r1, z, wide, cols, bone="core"): [flat(c, [(S_(a - wide) * r0, C_(a - wide) * r0), (S_(a + wide) * r0, C_(a + wide) * r0), (S_(a) * r1, C_(a) * r1)], z, cols[k % len(cols)], bone) for k in range(n) for a in [360 * k / n]]
@effect("mark", "mark")                                       # hit here in a moment
def mark(): c = Model(FX, 1); corners(c, RED); ring_(c, .30, .07, .035, RED, "core", 14); return c
@effect("safe", "mark")                                       # stand here
def safe(): c = Model(FX, 2); corners(c, GOLDY); ring_(c, .34, .08, .035, WHITE, "core", 14); tongue(c, 0, 0, .04, .7, GOLDY); return c
@effect("seen", "linger", 100)                                # a lantern shines here
def seen(): c = Model(FX, 3); flat(c, [(-.49, -.49), (.49, -.49), (.49, .49), (-.49, .49)], .012, (8, 6, 66), "all", 110); flat(c, [(S_(a) * .30, C_(a) * .30) for a in range(0, 360, 30)], .026, (9, 5, 92), "all", 90); return c
@effect("light", "burst", 115)                                # a pillar of it comes down
def light(): c = Model(FX, 4); [c.tube([((0, 0, z0), r), ((0, 0, z1), r)], 10, col, bone="core", alpha=al) for z0, z1, r, col, al in ((0, 3.2, .20, WHITE, 0), (0, 3.0, .36, GOLDY, 110))]; rays(c, 12, .2, .75, .04, 8, [GOLDY, WHITE], "ring"); return c
@effect("lance", "burst", 115)                                # light along the ground
def lance(): c = Model(FX, 5); [flat(c, [(x0, -.5), (x1, -.5), (x1, .5), (x0, .5)], z, col, "all") for x0, x1, z, col in ((-.5, .5, .02, GOLDY), (-.30, .30, .04, PALE_G), (-.12, .12, .06, WHITE))]; spikes(c, 5, .05, .3, .9, .05, [WHITE, GOLDY], seed=13); return c
@effect("mend", "rise", 110)
def mend(): c = Model(FX, 6); [tongue(c, S_(a) * .34, C_(a) * .34, .15 + .12 * k, .45, [GOLDY, WHITE][k % 2]) for k, a in enumerate(137.5 * k for k in range(11))]; ring_(c, .5, .08, .03, WHITE, "ring"); return c
@effect("doves", "homeward", 120)                             # they all go up at once
def doves(): c = Model(FX, 7); [dove(c, S_(137.5 * k) * r, C_(137.5 * k) * r, .5 + .28 * k, 1.1, 50 * k) for k in range(9) for r in [.35 + .1 * k]]; return c
@effect("bell", "shock", 105)                                 # a ring of it goes out
def bell(): c = Model(FX, 8); ring_(c, 1.5, .12, .35, WHITE, "core", 28); ring_(c, 1.28, .16, .30, GOLDY, "core", 28, 60); return c
@effect("verdict", "mark", 110)                               # the ring closes round somebody
def verdict(): c = Model(FX, 9); ring_(c, 1.45, .12, .04, GOLDY, "all", 28); ring_(c, 1.2, .05, .04, WHITE, "all", 28); [tongue(c, S_(a) * 1.36, C_(a) * 1.36, .04, .9, WHITE, "all") for a in range(0, 360, 45)]; return c
@effect("bolt", "spin", 115)
def bolt(): c = Model(FX, 10); c.ball((0, 0, 1.0), .17, WHITE, 2, bone="core"); c.tube([((S_(a) * .34, 0, 1.0 + C_(a) * .34), .035) for a in range(0, 361, 30)], 4, GOLDY, bone="core"); [c.tube([((S_(a) * .34, 0, 1 + C_(a) * .34), .04), ((S_(a) * .52, 0, 1 + C_(a) * .52), 0)], 4, GOLDY, bone="core") for a in range(0, 360, 60)]; return c
@effect("steam", "rise", 100)
def steam(): c = Model(FX, 11); [c.ball((S_(a) * .28, C_(a) * .28, .2 + .17 * k), .16 + .02 * (k % 3), (9, 0, 92 + 4 * (k % 4)), 1, bone="core", alpha=90) for k, a in enumerate(137.5 * k for k in range(9))]; return c
@effect("flare", "rise", 115)                                 # a tomb's lamps take
def flare(): c = Model(FX, 12); [tongue(c, S_(a) * r, C_(a) * r, .1, h, col) for a, r, h, col in ((0, 0, 1.9, GOLDY), (0, .01, 1.2, WHITE), (120, .16, 1.1, GOLDY), (240, .16, 1.2, GOLDY))]; return c
@effect("drain", "rise", 90)                                  # something goes out of somebody
def drain(): c = Model(FX, 13); [c.ball((S_(a) * .30, C_(a) * .30, .2 + .14 * k), .06 - .002 * k, [(10, 2, 112), RED][k % 3 == 2], 1, bone="core") for k, a in enumerate(137.5 * k for k in range(12))]; ring_(c, .46, .08, .03, DRED, "ring"); return c
@effect("shadow", "spin", 90)                                 # what Azrekhan throws
def shadow(): c = Model(FX, 14); c.ball((0, 0, 1.0), .20, BLACK_, 2, bone="core"); [c.tube([((0, 0, 1.0), .11), ((S_(a) * .52, C_(a) * .52, 1.0 + .3 * math.sin(a)), 0)], 4, [RED, NIGHT_][k % 2], bone="core") for k, a in enumerate(range(0, 360, 45))]; return c
@effect("claw", "burst", 90)                                  # it comes up through the floor
def claw(): c = Model(FX, 15); [c.tube([((S_(a) * .30, C_(a) * .30, 0), .10), ((S_(a) * .42, C_(a) * .42, .7), .07), ((S_(a) * .12, C_(a) * .12, 1.35), 0)], 5, [NIGHT_, (0, 5, 16)][k % 2], bone="core") for k, a in enumerate(range(10, 370, 72))]; rays(c, 9, .1, .6, .03, 10, [RED, BLACK_], "ring"); return c
@effect("rite", "linger", 90)                                 # his circle, for as long as it lasts
def rite(): c = Model(FX, 16); ring_(c, 1.5, .10, .02, RED, "all", 28); ring_(c, 1.15, .05, .02, DRED, "all", 24); [flat(c, [(S_(a - 5) * 1.42, C_(a - 5) * 1.42), (S_(a + 5) * 1.42, C_(a + 5) * 1.42), (S_(a + 16) * .55, C_(a + 16) * .55)], .025, RED, "all") for a in range(0, 360, 40)]; ring_(c, .42, .06, .02, RED, "all", 14); return c
@effect("dusk", "shock", 90)                                  # a wave of dark
def dusk(): c = Model(FX, 17); [ring_(c, r, w, z, col, "core", 30) for r, w, z, col in ((2.2, .14, .30, RED), (1.95, .16, .40, NIGHT_), (1.6, .08, .55, RED))]; return c
@effect("unmask", "burst", 110)                               # the face comes off
def unmask():
    c = Model(FX, 18); g = random.Random(5); spikes(c, 14, .2, .7, 2.2, .07, [WHITE, RED, GOLDY], seed=9, lean=2.0)
    for k in range(14): a, r, z = 137.5 * k, .5 + .08 * k, g.uniform(.6, 2.2); c.hull([(S_(a) * r + dx, C_(a) * r + dy, z + dz) for dx, dy, dz in ((0, 0, 0), (.16, .03, .05), (.05, .02, .20), (.12, -.04, .16))], (6, 2, 76), bone="core")
    rays(c, 18, .3, 1.5, .04, 6, [WHITE, RED], "ring"); return c
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS = dict(
    homeward=(420, 7, keyed([(0, {"core": {"scale": sc(.7)}, "ring": {"scale": sc(.2)}}), (.10, {"core": {"scale": sc(1), "move": (0, -20, 0)}, "ring": {"scale": sc(1.2)}}), (.25, {"core": {"scale": sc(1), "turn": (0, 50, 0), "move": (0, -120, 0)}, "ring": {"scale": sc(1.8)}}), (.5, {"core": {"scale": sc(1), "turn": (0, 120, 0), "move": (0, -460, 0)}, "ring": {"scale": sc(.05)}}), (.75, {"core": {"scale": sc(.95), "turn": (0, 190, 0), "move": (0, -960, 0)}, "ring": {"scale": sc(.05)}}), (1, {"core": {"scale": sc(.8), "turn": (0, 255, 0), "move": (0, -1700, 0)}, "ring": {"scale": sc(.05)}})])),
    mark=(90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.15, {"all": {"scale": sc(1.08, 1)}}), (.5, {"all": {"scale": sc(.94, 1)}, "core": {"turn": (0, 24, 0)}}), (.85, {"all": {"scale": sc(1.04, 1)}, "core": {"turn": (0, 52, 0)}}), (1, {"all": {"scale": sc(.05, 1)}, "core": {"turn": (0, 64, 0)}})])),
    burst=(45, 3, keyed([(0, {"core": {"scale": sc(.4, .05)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1, 1.1)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.1, .8), "turn": (0, 14, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(1.15, .02), "turn": (0, 22, 0)}, "ring": {"scale": sc(.1)}})])),
    linger=(210, 7, keyed([(0, {"all": {"scale": sc(.3, 1)}}), (.08, {"all": {"scale": sc(1, 1)}}), (.90, {"all": {"scale": sc(1, 1)}}), (1, {"all": {"scale": sc(.05, 1)}})])),
    spin=(40, 4, keyed([(0, {"core": {"turn": (0, 0, 0)}}), (.5, {"core": {"turn": (0, 128, 0)}}), (1, {"core": {"turn": (0, 255, 0)}})])),
    shock=(60, 4, keyed([(0, {"core": {"scale": sc(.1, .4)}}), (.3, {"core": {"scale": sc(.7, 1), "turn": (0, 20, 0)}}), (.75, {"core": {"scale": sc(1.8, .8), "turn": (0, 40, 0)}}), (1, {"core": {"scale": sc(2.6, .05), "turn": (0, 48, 0)}})])),
    rise=(60, 4, keyed([(0, {"core": {"scale": sc(.8, .05)}, "ring": {"scale": sc(.3)}}), (.45, {"core": {"scale": sc(1, 1.1), "turn": (0, 40, 0)}, "ring": {"scale": sc(1)}}), (.8, {"core": {"scale": sc(.9, 1), "turn": (0, 70, 0), "move": (0, -30, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.5, .1), "turn": (0, 90, 0), "move": (0, -90, 0)}, "ring": {"scale": sc(.05)}})])))
def build(out, look=None):
    import json, os; from kit import animation, preview; [os.makedirs(os.path.join(out, d), exist_ok=True) for d in ("anim", "effect")]
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "sanctevere_fx_" + n, cycles, hold, pose, loop=n in ("drift", "spin"))
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=dict(bell=4, unmask=4, rite=3.4, verdict=3.4, dusk=5, doves=5).get(n, 2.0), look=(0, 0, .5), pitch=60, background=(.10, .08, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
