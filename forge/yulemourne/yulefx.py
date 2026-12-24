"""What the winter does in Yulemourne: frost, snow, parcels with things in them, cracks in the ice and what swims beneath."""
from yhouse import *
from kit import Rig, keyed
from skin import Creature
import random, math
FX = Rig(30712, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
RIME, PALEB, DEEPB, GOLDY, REDD, FIRE1, FIRE2, NIGHTY, PAPER, TEETH = (34, 1, 100), (34, 3, 78), (36, 4, 34), (7, 6, 70), (1, 7, 38), (6, 7, 62), (8, 7, 82), (0, 0, 5), (8, 2, 74), (8, 1, 96)
def effect(name, anim, ambient=60):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone, alpha=0): c.hull([(x, y, z + d) for x, y in pts for d in (0, .012)], col, bone=bone, alpha=alpha)
def corners(c, col, long=.34, wide=.07):
    for a in range(0, 360, 90): R = rotation((0, 0, a)); q = lambda x, y: tuple((R @ A(x, y, 0))[:2]); flat(c, [q(-.47, -.47), q(-.47 + long, -.47), q(-.44 + long, -.47 + wide), q(-.47 + wide, -.47 + wide)], .03, col, "ring"); flat(c, [q(-.47, -.47), q(-.47, -.47 + long), q(-.47 + wide, -.44 + long), q(-.47 + wide, -.47 + wide)], .03, col, "ring")
def spikes(c, n, r, h, cols, bone="core", w=.06, alpha=0, seed=1):
    g = random.Random(seed)
    for k in range(n): a = 137.5 * k; d = r * math.sqrt((k + .3) / n); x, y = S_(a) * d, C_(a) * d; z = h * (1.15 - d / r * .6) * g.uniform(.8, 1.15); c.tube([((x, y, 0), w), ((x * 1.3, y * 1.3, z * .55), w * 1.25), ((x * 1.8, y * 1.8, z), 0)], 4, tone(cols[k % len(cols)], g.uniform(-5, 5)), bone=bone, alpha=alpha)
def star(c, z, r, col, bone="core", n=6, thin=.34): [flat(c, [(S_(a) * r * .22, C_(a) * r * .22), (S_(a + 18) * r * thin, C_(a + 18) * r * thin), (S_(a) * r, C_(a) * r), (S_(a - 18) * r * thin, C_(a - 18) * r * thin)], z, col, bone) for a in range(0, 360, 360 // n)]
@effect("mark", "mark")
def mark():                                                   # red corners, a pair of antlers
    c = Model(FX, 1); corners(c, REDD); flat(c, [(-.05, -.24), (.05, -.24), (.08, -.06), (-.08, -.06)], .035, REDD, "core"); [flat(c, [(s * x + a, y + b) for a, b in ((-.022, 0), (.022, 0), (0, .022), (0, -.022))] + [(s * u + a, v + b) for a, b in ((-.018, 0), (.018, 0), (0, .018), (0, -.018))], .035, REDD, "core") for s in (1, -1) for (x, y), (u, v) in (((.05, -.06), (.20, .06)), ((.20, .06), (.22, .26)), ((.13, .0), (.08, .16)), ((.20, .08), (.32, .14)))]; return c
@effect("safe", "mark")
def safe(): c = Model(FX, 2); corners(c, GOLDY); star(c, .035, .34, (8, 6, 84)); return c
@effect("chill", "burst")
def chill(): c = Model(FX, 3); spikes(c, 12, .36, 1.0, [RIME, PALEB, DEEPB], w=.05, seed=9); c.hull([(S_(a) * .46, C_(a) * .46, z) for a in range(0, 360, 60) for z in (0, .03)], PALEB, bone="ring", alpha=60); return c
@effect("snowburst", "burst")
def snowburst(): c = Model(FX, 4); g = random.Random(2); [c.rock((S_(a) * r, C_(a) * r, z), (.24, .24, .20), tone(RIME, g.uniform(-10, 6)), n=7, bone="core", alpha=20) for a, r, z in [(g.uniform(0, 360), g.uniform(.05, .42), g.uniform(.1, 1.0)) for _ in range(17)]]; [c.rock((S_(a) * .40, C_(a) * .40, .06), (.34, .30, .16), RIME, n=8, bone="ring") for a in range(0, 360, 60)]; return c
@effect("icicle", "fall")
def icicle(): c = Model(FX, 5); [c.tube([((x, y, 0), 0), ((x * .8, y * .8, l * .6), w), ((x * .7, y * .7, l), w * .8)], 5, lambda n, p: RIME if n.x > 0 else PALEB, bone="core") for x, y, l, w in ((0, 0, 1.6, .15), (.22, .08, 1.0, .09), (-.18, -.12, 1.15, .10), (.02, .25, .85, .08))]; return c
@effect("shard", "drift")
def shard(): c = Model(FX, 6); [c.tube([((x, -.42 + y, .1 + z), 0), ((x, -.1 + y, .1 + z), w), ((x, .40 + y, .1 + z), 0)], 4, lambda n, p: RIME if n.z > 0 else PALEB, bone="core") for x, y, z, w in ((0, 0, 0, .08), (.13, .18, .08, .05), (-.12, .22, -.04, .05))]; [c.ball((g[0], g[1], g[2]), .03, RIME, 1, bone="ring") for g in ((.12, .4, .1), (-.1, .5, .2), (.0, .6, .05))]; return c
@effect("note", "drift")
def note(): c = Model(FX, 7); c.ball((0, 0, .1), .12, (0, 5, 30), 1, bone="core"); c.ball((0, 0, .1), .19, (33, 5, 70), 1, bone="core", alpha=130); [c.tube([((S_(a) * .10, .05, .1 + C_(a) * .10), .035), ((S_(a + 40) * .16, .3, .1 + C_(a + 40) * .16), .02), ((S_(a + 80) * .08, .55, .1 + C_(a + 80) * .08), 0)], 4, (33, 4, 60), bone="ring") for a in range(0, 360, 90)]; return c
def parcel(c, wrap, ribbon, bone="core", s=.36):
    c.hull([(x, y, z) for x in (-s, s) for y in (-s * .9, s * .9) for z in (0, s * 1.35)], worn(wrap, 6), bone=bone); c.hull([(x * 1.06, y * 1.06, z) for x in (-s, s) for y in (-s * .9, s * .9) for z in (s * 1.35, s * 1.62)], tone(wrap, 6), bone="ring"); [c.hull([(x, y, z) for x in xs for y in ys for z in (-.0, s * 1.65)], ribbon, bone="ring" if False else bone) for xs, ys in (((-.05, .05), (-s * .97, s * .97)), ((-s * 1.075, s * 1.075), (-.05, .05)))]
    [c.hull([(0, 0, s * 1.6), *[(q * .24, y, s * 1.6 + z) for y in (-.07, .07) for z in (.05, .20)]], ribbon, bone="ring") for q in (1, -1)]
@effect("parcel_gold", "parcel")
def parcel_gold(): c = Model(FX, 8); parcel(c, (20, 4, 24), GOLDY); star(c, .02, .5, GOLDY, "all"); return c
@effect("parcel_red", "parcel")
def parcel_red():
    c = Model(FX, 9); parcel(c, (1, 5, 24), (0, 0, 14)); s = .36; [c.tube([((x, -s * .97, s * 1.37), .035), ((x, -s * 1.04, s * 1.37 - .13), 0)], 4, TEETH, bone="ring") for x in np.linspace(-.28, .28, 6)]; [c.tube([((x, -s * .97, s * 1.30), .035), ((x, -s * 1.04, s * 1.30 + .13), 0)], 4, TEETH, bone="core") for x in np.linspace(-.23, .23, 5)]; return c
@effect("teeth", "snap")
def teeth():                                                  # a trap of teeth that closes over three tiles
    c = Model(FX, 10); [c.tube([((S_(a) * 1.25, C_(a) * 1.25, 0), .17), ((S_(a) * 1.05, C_(a) * 1.05, .75), .12), ((S_(a) * .45, C_(a) * .45, 1.35), 0)], 5, tone(TEETH, -10 * ((a // 30) % 2)), bone="core") for a in range(0, 360, 30)]; c.hull([(S_(a) * 1.35, C_(a) * 1.35, z) for a in range(0, 360, 30) for z in (0, .04)], (0, 4, 10), bone="ring"); return c
@effect("feast", "rise")
def feast(): c = Model(FX, 11); cols = [FIRE1, GOLDY, (1, 6, 36), (20, 5, 34)]; [c.rock((S_(a) * r, C_(a) * r, z), (.15, .15, .15), cols[k % 4], n=7, bone="core") for k, (a, r, z) in enumerate((57 * k, .25 + .09 * (k % 6), .15 + .10 * k) for k in range(13))]; star(c, .03, .9, GOLDY, "ring", 8); return c
@effect("gulp", "gulp")
def gulp(): c = Model(FX, 12); [c.tube([((S_(a) * 1.3, C_(a) * 1.3, 0), .20), ((S_(a + 25) * 1.25, C_(a + 25) * 1.25, 1.0), .18), ((S_(a + 60) * .7, C_(a + 60) * .7, 1.9), .12), ((S_(a + 90) * .15, C_(a + 90) * .15, 2.4), .02)], 5, worn((6, 2, 26), 7), bone="core") for a in range(0, 360, 24)]; c.hull([(S_(a) * 1.25, C_(a) * 1.25, z) for a in range(0, 360, 30) for z in (0, .05)], NIGHTY, bone="ring"); return c
@effect("wave", "wave")
def wave(): c = Model(FX, 13); g = random.Random(6); [c.rock((S_(a) * .30, C_(a) * .30, .20), (.50, .45, .55), tone(RIME, g.uniform(-14, 4)), n=8, bone="core", alpha=20) for a in range(0, 360, 72)]; [c.tube([((x, y, .2), .06), ((x * 1.2, y * 1.2, .95), 0)], 4, PALEB, bone="core") for x, y in ((.2, .1), (-.2, .15), (0, -.22))]; return c
@effect("kindle", "burst_slow", 100)
def kindle(): c = Model(FX, 14); spikes(c, 18, .55, 1.9, [FIRE1, FIRE2, (4, 7, 48)], w=.10, seed=5); [c.ball((S_(a) * .7, C_(a) * .7, .6 + .3 * (a % 3)), .05, FIRE2, 1, bone="ring") for a in range(0, 360, 40)]; return c
@effect("snuff", "burst_slow")
def snuff(): c = Model(FX, 15); g = random.Random(7); [c.rock((S_(a) * r, C_(a) * r, z), (.4 + .1 * z, .4 + .1 * z, .35), tone((9, 0, 26), g.uniform(-8, 10)), n=8, bone="core", alpha=90) for a, r, z in [(80 * k, .12 + .06 * k, .3 + .25 * k) for k in range(8)]]; return c
@effect("crack", "burst")
def crack():
    c = Model(FX, 16); g = random.Random(8); [flat(c, [(S_(a) * .05, C_(a) * .05), (S_(a + 5) * .5, C_(a + 5) * .5), (S_(a - 5) * .5, C_(a - 5) * .5)], .03, DEEPB, "ring") for a in range(0, 360, 52)]; [c.rock((S_(a) * .26, C_(a) * .26, .15 + .1 * (a % 4)), (.18, .15, .10), PALEB, (g.uniform(-40, 40), 0, a), n=6, bone="core") for a in range(0, 360, 45)]; return c
@effect("splash", "burst_slow")
def splash(): c = Model(FX, 17); spikes(c, 20, .55, 2.1, [(35, 4, 40), RIME, DEEPB], w=.10, seed=4); [c.rock((S_(a) * .6, C_(a) * .6, .08), (.36, .30, .2), RIME, n=7, bone="ring", alpha=50) for a in range(0, 360, 60)]; return c
@effect("shadow", "swim")
def shadow():                                                 # something long under the ice, going past
    c = Model(FX, 18); ink = (36, 4, 12); body = [(-1.7, .02), (-1.2, .14), (-.6, .30), (0, .36), (.6, .32), (1.05, .24), (1.45, .06)]
    [flat(c, [(s1 * w0, y0) for s1 in (1, -1)] + [(s1 * w1, y1) for s1 in (1, -1)], .02, ink, "core", 70) for (y0, w0), (y1, w1) in zip(body, body[1:])]; [flat(c, [(s * .25, .55), (s * .30, .30), (s * .95, .10), (s * .85, .0)], .02, ink, "core", 70) for s in (1, -1)]; [flat(c, [(s * .10, 1.12), (s * .17, 1.12), (s * .17, 1.20), (s * .10, 1.20)], .036, (33, 5, 96), "core") for s in (1, -1)]; flat(c, [(0, -1.5), (.35, -2.1), (0, -1.85), (-.35, -2.1)], .02, ink, "ring", 70); return c
@effect("gust", "gust")
def gust(): c = Model(FX, 19); g = random.Random(12); [c.tube([((x, y, z), .015), ((x + .35, y + .1, z - .06), .035), ((x + .75, y + .15, z - .2), 0)], 3, RIME, bone="core", alpha=60) for x, y, z in [(g.uniform(-1.8, .8), g.uniform(-1.4, 1.4), g.uniform(.2, 2.6)) for _ in range(26)]]; return c
@effect("name", "rise")
def name():                                                   # a strip of the list, burning away over a head
    c = Model(FX, 20); [c.hull([(x, y, z) for x in (-.30, .30) for y in (-.02 + .05 * (k % 2), .0 + .05 * (k % 2)) for z in (1.9 + .16 * k, 2.06 + .16 * k)], tone(PAPER, -6 * (k % 2)), bone="core") for k in range(5)]; [c.hull([(x, -.03, z) for x in (-.22, w) for z in (2.0 + .15 * k, 2.03 + .15 * k)] + [(-.22, .06, 2.015 + .15 * k)], (0, 5, 16), bone="core") for k, w in enumerate((.16, .22, .05, .20))]; return c
@effect("flurry", "flurry")
def flurry():                                                 # blown snow over four tiles; sent over and over it is a blizzard
    c = Model(FX, 21); g = random.Random(31)
    for k in range(80):
        x, y, z, l = g.uniform(-2.6, 2.6), g.uniform(-2.4, 2.4), g.uniform(.1, 4.2), g.choice((.05, .06, .30, .5)); w = .035 if l < .1 else .018
        c.tube([((x, y, z), 0), ((x + l * .5, y, z - l * .2), w), ((x + l, y, z - l * .4), 0)], 3, (34, 0, 118), bone="core" if k % 3 else "ring", alpha=20)
    return c
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS = dict(
    mark=(90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.15, {"all": {"scale": sc(1.08, 1)}}), (.5, {"all": {"scale": sc(.94, 1)}, "core": {"turn": (0, 14, 0)}}), (.85, {"all": {"scale": sc(1.04, 1)}, "core": {"turn": (0, -14, 0)}}), (1, {"all": {"scale": sc(.05, 1)}})])),
    wave=(27, 3, keyed([(0, {"core": {"scale": sc(.8, .05)}}), (.35, {"core": {"scale": sc(1.05, 1.15)}}), (.7, {"core": {"scale": sc(1.05, .8)}}), (1, {"core": {"scale": sc(1.1, .02)}})])),
    burst=(45, 3, keyed([(0, {"core": {"scale": sc(.6, .02)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1, 1.15)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.05, .9)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.7, .01), "move": (0, 10, 0)}, "ring": {"scale": sc(.1)}})])),
    burst_slow=(75, 5, keyed([(0, {"core": {"scale": sc(.4, .02)}, "ring": {"scale": sc(.2)}}), (.3, {"core": {"scale": sc(1, 1.1), "turn": (0, 20, 0)}, "ring": {"scale": sc(1.1)}}), (.6, {"core": {"scale": sc(1.1, .8), "turn": (0, 34, 0)}, "ring": {"scale": sc(1.1)}}), (1, {"core": {"scale": sc(1.3, .01), "turn": (0, 50, 0)}, "ring": {"scale": sc(.9, .02)}})])),
    rise=(60, 4, keyed([(0, {"core": {"scale": sc(1.3, .1)}, "ring": {"scale": sc(.3)}}), (.6, {"core": {"scale": sc(1, 1.0), "turn": (0, 90, 0)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.1, 1.2), "turn": (0, 150, 0), "move": (0, -80, 0)}, "ring": {"scale": sc(.05)}})])),
    fall=(36, 3, keyed([(0, {"core": {"move": (0, -620, 0)}}), (.45, {"core": {"move": (0, 0, 0)}}), (.75, {"core": {"move": (0, 10, 0)}}), (1, {"core": {"scale": sc(1.1, .03)}})])),
    parcel=(210, 5, keyed([(0, {"all": {"move": (0, -700, 0)}}), (.14, {"all": {"move": (0, 0, 0), "scale": sc(1.1, .8)}}), (.19, {"all": {"scale": sc(1)}}), (.45, {"all": {"turn": (0, 0, 0)}}), (.52, {"all": {"turn": (0, 0, 8)}}), (.58, {"all": {"turn": (0, 0, -8)}}), (.66, {"all": {"turn": (0, 0, 9)}}), (.72, {"all": {"turn": (0, 0, -9)}}), (.80, {"all": {"turn": (0, 0, 0), "scale": sc(1.12)}}), (.88, {"ring": {"move": (0, -90, 0), "turn": (30, 0, 10)}}), (1, {"all": {"scale": sc(.05)}, "ring": {"move": (0, -160, 0)}})])),
    snap=(45, 3, keyed([(0, {"core": {"scale": sc(1.25, .05)}, "ring": {"scale": sc(.3)}}), (.25, {"core": {"scale": sc(1.25, 1.1)}, "ring": {"scale": sc(1.1)}}), (.45, {"core": {"scale": sc(.55, 1.2)}, "ring": {"scale": sc(1)}}), (.7, {"core": {"scale": sc(.6, 1.1)}, "ring": {"scale": sc(1)}}), (1, {"core": {"scale": sc(.5, .02)}, "ring": {"scale": sc(.1)}})])),
    gulp=(60, 4, keyed([(0, {"core": {"scale": sc(1.3, .03)}, "ring": {"scale": sc(.2)}}), (.4, {"core": {"scale": sc(1.1, 1.1), "turn": (0, 40, 0)}, "ring": {"scale": sc(1.1)}}), (.75, {"core": {"scale": sc(.4, .8), "turn": (0, 110, 0)}, "ring": {"scale": sc(.9)}}), (1, {"core": {"scale": sc(.05, .02), "turn": (0, 150, 0)}, "ring": {"scale": sc(.05)}})])),
    swim=(150, 5, keyed([(0, {"all": {"move": (0, 0, -260), "scale": sc(.7, 1)}}), (.25, {"all": {"move": (20, 0, -130)}, "ring": {"turn": (0, 14, 0)}}), (.5, {"all": {"move": (-16, 0, 0)}, "ring": {"turn": (0, -14, 0)}}), (.75, {"all": {"move": (18, 0, 130)}, "ring": {"turn": (0, 14, 0)}}), (1, {"all": {"move": (0, 0, 260), "scale": sc(.7, 1)}})])),
    flurry=(66, 3, keyed([(0, {"core": {"move": (-330, -150, 0)}, "ring": {"move": (-190, -210, 60)}}), (1, {"core": {"move": (330, 130, 0)}, "ring": {"move": (210, 160, -60)}})])),
    gust=(60, 3, keyed([(0, {"core": {"move": (-360, -60, 0), "scale": sc(.6)}}), (.5, {"core": {"move": (0, 0, 0)}}), (1, {"core": {"move": (380, 60, 0), "scale": sc(.6)}})])),
    drift=(24, 3, lambda t: {"ring": {"turn": (0, 0, 256 * t)}, "core": {"scale": sc(1 + .15 * math.sin(2 * math.pi * t))}}))
def build(out, look=None):
    import json, os; from kit import animation, preview
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "yulemourne_fx_" + n, cycles, hold, pose, loop=n == "drift")
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + n + "-%d.png", [([m], None, -30)], size=260, ortho=dict(teeth=3.6, gulp=4, shadow=5, gust=5, kindle=3, splash=3, name=5, icicle=3, feast=3).get(n, 2.0), look=(0, 0, .5), pitch=60, background=(.12, .16, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
