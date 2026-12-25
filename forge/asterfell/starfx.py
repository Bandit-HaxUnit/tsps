"""What is seen in Asterfell when something happens: starlight, shards, blood that lifts off the skin, and ground that is marked."""
from ahouse import *
from kit import Rig, keyed
import random, math
FX = Rig(30715, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
WHITE, GOLDY, VIO, DVIO, ROSE_, BLOOD, DBLOOD, NIGHT_ = (49, 1, 118), (9, 6, 84), (48, 6, 48), (48, 5, 22), (60, 4, 62), (0, 7, 30), (62, 6, 16), (46, 4, 8)
def effect(name, anim, ambient=70):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone, alpha=0): c.hull([(x, y, z + d) for x, y in pts for d in (0, .012)], col, bone=bone, alpha=alpha)
def ring_(c, r, w, z, col, bone, n=20, alpha=0): [flat(c, [(S_(a) * r, C_(a) * r), (S_(b) * r, C_(b) * r), (S_(b) * (r - w), C_(b) * (r - w)), (S_(a) * (r - w), C_(a) * (r - w))], z, col, bone, alpha) for a, b in [(360 * k / n, 360 * (k + 1) / n) for k in range(n)]]
def corners(c, col, long=.34, wide=.07):
    for a in range(0, 360, 90): R = rotation((0, 0, a)); q = lambda x, y: tuple((R @ A(x, y, 0))[:2]); flat(c, [q(-.47, -.47), q(-.47 + long, -.47), q(-.44 + long, -.47 + wide), q(-.47 + wide, -.47 + wide)], .03, col, "ring"); flat(c, [q(-.47, -.47), q(-.47, -.47 + long), q(-.47 + wide, -.44 + long), q(-.47 + wide, -.47 + wide)], .03, col, "ring")
def star(c, z, r, col, bone="core", n=8, thin=.2, turn=0): [flat(c, [(0, 0), (S_(a + 14) * l * thin * 1.6, C_(a + 14) * l * thin * 1.6), (S_(a) * l, C_(a) * l), (S_(a - 14) * l * thin * 1.6, C_(a - 14) * l * thin * 1.6)], z, col, bone) for k in range(n) for a, l in [(turn + 360 * k / n, r * (1 if k % 2 == 0 else .55))]]
def spikes(c, n, r0, r1, h, wide, cols, bone="core", seed=1, lean=1.5): g = random.Random(seed); [c.tube([((S_(a) * r, C_(a) * r, 0), wide), ((S_(a) * r * lean, C_(a) * r * lean, h * g.uniform(.7, 1.1)), 0)], 4, cols[k % len(cols)], bone=bone) for k in range(n) for a, r in [(137.5 * k, r0 + (r1 - r0) * math.sqrt((k + .5) / n))]]
@effect("mark", "mark")                                       # hit here in a moment
def mark(): c = Model(FX, 1); corners(c, BLOOD); star(c, .035, .36, BLOOD, n=4, thin=.34); return c
@effect("safe", "mark")                                       # stand here
def safe(): c = Model(FX, 2); corners(c, GOLDY); star(c, .035, .38, WHITE); ring_(c, .20, .05, .05, GOLDY, "core", 12); return c
@effect("dark", "mark")                                       # shadow comes here
def dark(): c = Model(FX, 3); corners(c, VIO); ring_(c, .34, .10, .03, DVIO, "core", 14); return c
@effect("cry", "shock", 100)                                  # the star cries: a ring goes out over everybody
def cry(): c = Model(FX, 4); ring_(c, 1.5, .10, .5, WHITE, "core", 28); ring_(c, 1.25, .20, .45, VIO, "core", 28, 90); star(c, .55, 1.1, LILAC, "core", 8, .10); return c
@effect("blood", "rise")
def blood():
    c = Model(FX, 5); [c.ball((S_(a) * r, C_(a) * r, .2 + .13 * k), .055 - .002 * k, [BLOOD, DBLOOD][k % 2], 1, bone="core") for k, (a, r) in enumerate((137.5 * k, .30) for k in range(11))]; ring_(c, .46, .08, .03, BLOOD, "ring"); return c
@effect("echo", "burst")                                      # the pain that comes back
def echo(): c = Model(FX, 6); spikes(c, 9, .16, .36, .9, .06, [ROSE_, WHITE, (60, 5, 44)], seed=6); ring_(c, .52, .10, .03, ROSE_, "ring"); return c
@effect("burn", "burst", 110)                                 # light that burns
def burn(): c = Model(FX, 7); [c.tube([((x, y, 1.9), .012), ((x, y, .0), .045)], 4, [WHITE, GOLDY][k % 2], bone="core") for k, (x, y) in enumerate((S_(137.5 * k) * .30 * math.sqrt((k + .5) / 8), C_(137.5 * k) * .30 * math.sqrt((k + .5) / 8)) for k in range(8))]; star(c, .04, .55, GOLDY, "ring", 8, .16); return c
@effect("mend", "rise", 110)
def mend(): c = Model(FX, 8); [c.ball((S_(a) * r, C_(a) * r, .2 + .12 * k), .05, [GOLDY, WHITE][k % 2], 1, bone="core") for k, (a, r) in enumerate((137.5 * k, .34) for k in range(12))]; ring_(c, .5, .08, .03, WHITE, "ring"); return c
@effect("shardfall", "burst", 90)                             # a splinter of the star comes down here
def shardfall():
    c = Model(FX, 9); [shard(c, (S_(a) * .16, C_(a) * .16, 0), h, .09, col, (S_(a) * .22, C_(a) * .22), turn=a) for a, h, col in ((0, 1.2, WHITE), (75, .8, LILAC), (150, 1.0, VIO), (225, .7, WHITE), (295, .9, LILAC))]; star(c, .03, .6, VIO, "ring", 8, .2); return c
@effect("gloom", "linger", 40)                                # a shadow three tiles wide, for as long as it lasts
def gloom(): c = Model(FX, 10); [flat(c, [(S_(a) * r, C_(a) * r) for a in range(0, 360, 18)], z, col, "all") for r, z, col in ((1.52, .012, VIO), (1.44, .022, NIGHT_), (.9, .032, (47, 4, 5)))]; return c
@effect("carried", "rise", 110)                               # the light in somebody's hands
def carried(): c = Model(FX, 11); c.ball((0, 0, 1.2), .20, WHITE, 2, bone="core"); star(c, 1.2, .75, GOLDY, "core", 8, .12); ring_(c, .5, .06, .03, GOLDY, "ring"); return c
@effect("note", "rise", 110)                                  # a line of the lullaby
def note():
    c = Model(FX, 12)
    for x, y, z, k in ((-.2, 0, .3, 1), (.25, .1, .7, .8), (0, -.15, 1.1, .7)): c.ball((x, y, z), .11 * k, WHITE, 1, bone="core"); c.hull([(x + d, y + e, z + h) for d in (.06 * k, .10 * k) for e in (-.02, .02) for h in (0, .5 * k)], GOLDY, bone="core"); c.hull([(x + d, y + e, z + h) for d, h in ((.08 * k, .5 * k), (.08 * k, .38 * k), (.26 * k, .30 * k)) for e in (-.02, .02)], GOLDY, bone="core")
    return c
@effect("ray", "burst", 110)                                  # a beam of the star, along the ground
def ray(): c = Model(FX, 13); [flat(c, [(x0, -.5), (x1, -.5), (x1, .5), (x0, .5)], z, col, "all") for x0, x1, z, col in ((-.5, .5, .02, VIO), (-.32, .32, .04, GOLDY), (-.14, .14, .06, WHITE))]; spikes(c, 5, .05, .3, 1.0, .05, [WHITE, GOLDY], seed=13); return c
@effect("wail", "shock", 100)                                 # the star screams: a wave across the bowl
def wail(): c = Model(FX, 14); [ring_(c, r, w, z, col, "core", 30) for r, w, z, col in ((2.2, .12, .30, WHITE), (1.9, .10, .45, ROSE_), (1.6, .08, .60, VIO))]; return c
@effect("bolt", "spin", 110)                                  # what the elder and the star throw: light
def bolt(): c = Model(FX, 15); c.ball((0, 0, .1), .20, WHITE, 2, bone="core"); [c.tube([((0, 0, .1), .10), ((S_(a) * .5, C_(a) * .5, .1 + .3 * math.sin(a)), 0)], 4, [GOLDY, WHITE][k % 2], bone="core") for k, a in enumerate(range(0, 360, 45))]; return c
@effect("splinter", "drift", 100)                             # and what is not light: its points go first (-y is the front of whatever flies)
def splinter(): c = Model(FX, 16); [c.tube([((x, y + .35 * h, z), 0), ((x, y + .12 * h, z), .085), ((x, y - .65 * h, z), 0)], 5, col, bone="core", flat=True) for x, y, z, h, col in ((0, 0, .1, 1.0, WHITE), (.18, .16, .06, .62, VIO), (-.17, .12, .16, .72, LILAC))]; return c
@effect("hush", "shock", 110)                                 # it is calm
def hush(): c = Model(FX, 17); ring_(c, 1.5, .10, .2, GOLDY, "core", 28); star(c, .25, 1.2, WHITE, "core", 8, .10); return c
@effect("homeward", "homeward", 120)                          # it goes up, curled small, turning over and over
def homeward():
    c = Model(FX, 18); skin = lambda n, p: (49, 1, max(70, min(124, round(108 + 14 * n.z))))
    for at, size in (((-.75, 0, 1.3), (1.3, 1.25, 1.25)), ((.35, .1, 1.15), (1.6, 1.15, 1.2)), ((.8, -.45, 1.0), (.95, .75, .8))): c.rock(at, size, skin, n=26, bone="core")
    for k in range(12): a = 30 * k; long = 2.9 if k % 3 == 0 else 1.9; c.tube([((S_(a) * .9, .35, 1.25 + C_(a) * .9), .07), ((S_(a) * long, .35, 1.25 + C_(a) * long), 0)], 4, GOLDY if k % 2 else WHITE, flat=True, bone="core")
    ring_(c, 1.7, .10, .05, GOLDY, "ring", 24); return c
def shard(c, at, h, r, col, lean, turn=0):
    x, y, z = at; low = [(x + S_(turn + 72 * k) * r, y + C_(turn + 72 * k) * r, z) for k in range(5)]; c.hull(low + [(a + lean[0] * .7, b + lean[1] * .7, z + h * .7) for a, b, _ in low] + [(x + lean[0], y + lean[1], z + h)], col, bone="core", flat=True)
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS = dict(
    homeward=(420, 7, keyed([(0, {"core": {"scale": sc(.7)}, "ring": {"scale": sc(.2)}}), (.10, {"core": {"scale": sc(1), "move": (0, -20, 0)}, "ring": {"scale": sc(1.2)}}), (.25, {"core": {"scale": sc(1), "turn": (0, 50, 0), "move": (0, -120, 0)}, "ring": {"scale": sc(1.8)}}), (.5, {"core": {"scale": sc(1), "turn": (0, 120, 0), "move": (0, -460, 0)}, "ring": {"scale": sc(.05)}}), (.75, {"core": {"scale": sc(.95), "turn": (0, 190, 0), "move": (0, -960, 0)}, "ring": {"scale": sc(.05)}}), (1, {"core": {"scale": sc(.8), "turn": (0, 255, 0), "move": (0, -1700, 0)}, "ring": {"scale": sc(.05)}})])),
    mark=(90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.15, {"all": {"scale": sc(1.08, 1)}}), (.5, {"all": {"scale": sc(.94, 1)}, "core": {"turn": (0, 24, 0)}}), (.85, {"all": {"scale": sc(1.04, 1)}, "core": {"turn": (0, 52, 0)}}), (1, {"all": {"scale": sc(.05, 1)}, "core": {"turn": (0, 64, 0)}})])),
    burst=(45, 3, keyed([(0, {"core": {"scale": sc(.4, .05)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1, 1.1)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.1, .8), "turn": (0, 14, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(1.15, .02), "turn": (0, 22, 0)}, "ring": {"scale": sc(.1)}})])),
    linger=(210, 7, keyed([(0, {"all": {"scale": sc(.3, 1)}}), (.08, {"all": {"scale": sc(1, 1)}}), (.90, {"all": {"scale": sc(1, 1)}}), (1, {"all": {"scale": sc(.05, 1)}})])),
    spin=(40, 4, keyed([(0, {"core": {"turn": (0, 0, 0)}}), (.5, {"core": {"turn": (0, 128, 0)}}), (1, {"core": {"turn": (0, 255, 0)}})])),
    drift=(40, 4, keyed([(0, {"core": {"move": (0, 0, 0)}}), (.5, {"core": {"move": (0, -4, 0)}}), (1, {"core": {"move": (0, 0, 0)}})])),
    shock=(60, 4, keyed([(0, {"core": {"scale": sc(.1, .4)}}), (.3, {"core": {"scale": sc(.7, 1), "turn": (0, 20, 0)}}), (.75, {"core": {"scale": sc(1.8, .8), "turn": (0, 40, 0)}}), (1, {"core": {"scale": sc(2.6, .05), "turn": (0, 48, 0)}})])),
    rise=(60, 4, keyed([(0, {"core": {"scale": sc(.8, .05)}, "ring": {"scale": sc(.3)}}), (.45, {"core": {"scale": sc(1, 1.1), "turn": (0, 40, 0)}, "ring": {"scale": sc(1)}}), (.8, {"core": {"scale": sc(.9, 1), "turn": (0, 70, 0), "move": (0, -30, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.5, .1), "turn": (0, 90, 0), "move": (0, -90, 0)}, "ring": {"scale": sc(.05)}})])))
def build(out, look=None):
    import json, os; from kit import animation, preview; [os.makedirs(os.path.join(out, d), exist_ok=True) for d in ("anim", "effect")]
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "asterfell_fx_" + n, cycles, hold, pose, loop=n in ("drift", "spin"))
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=dict(cry=4).get(n, 2.0), look=(0, 0, .5), pitch=60, background=(.10, .08, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
