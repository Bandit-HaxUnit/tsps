"""What is seen when something happens at the Gilded Claw: the guards' light, a splash, smoke, a bang, chips in the air, and Vermeil's breath."""
from gbase import S_, C_, A, Model
from kit import Rig, keyed
import random, math
FX = Rig(30724, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
WARM, PALE_, GOLDY, RED, DRED, WATER_, FOAM, SMOKE_, FIRE1, FIRE2, FIRE3, TEAL_ = (8, 5, 84), (9, 4, 106), (7, 7, 62), (0, 7, 40), (0, 6, 20), (36, 5, 62), (36, 1, 116), (9, 0, 70), (3, 7, 48), (6, 7, 62), (9, 5, 104), (31, 6, 56)
def effect(name, anim, ambient=90):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def flat(c, pts, z, col, bone, alpha=0): c.hull([(x, y, z + d) for x, y in pts for d in (0, .014)], col, bone=bone, alpha=alpha)
def ring_(c, r, w, z, col, bone, n=20, alpha=0): [flat(c, [(S_(a) * r, C_(a) * r), (S_(b) * r, C_(b) * r), (S_(b) * (r - w), C_(b) * (r - w)), (S_(a) * (r - w), C_(a) * (r - w))], z, col, bone, alpha) for a, b in [(360 * k / n, 360 * (k + 1) / n) for k in range(n)]]
def tongue(c, x, y, z, s, col, bone="core"): c.tube([((x, y, z), .05 * s), ((x, y, z + .12 * s), .12 * s), ((x, y, z + .48 * s), 0)], 5, col, bone=bone)
def disc_(c, x, y, z, r, col, tilt=0, bone="core"): c.hull([(x + S_(a) * r, y + C_(a) * r, z + d + S_(a) * tilt) for a in range(0, 360, 45) for d in (0, .035)], col, bone=bone)
LAMP = Rig(30725, {"all": (None, (0, 0, 0))}, faces=1)         # light only: it comes and goes, and is never quite there
"""One tile of a guard's light. The server puts one on every tile a guard can see, every tick; each comes up over one tick and goes over
the next, so that they run into each other. No light, no eyes: what is lit is exactly what is seen (Heist.GildedClaw.js, shine)."""
GLOW, ANGRY = (7, 7, 50), (0, 7, 34)
LIT = {"lit_near": (GLOW, 14), "lit_mid": (GLOW, 11), "lit_far": (GLOW, 8), "red_near": (ANGRY, 16), "red_mid": (ANGRY, 13), "red_far": (ANGRY, 10)}
def lit(name):
    col, _ = LIT[name]; c = Model(LAMP, 1); c.face([(-.5, -.5, .03), (.5, -.5, .03), (.5, .5, .03), (-.5, .5, .03)], col, bone="all", face=1, alpha=246); return c      # 254 would never come back: the client leaves such faces out
for n_ in LIT: EFFECTS[n_] = dict(name=n_, anim=n_, ambient=70, make=lambda n_=n_: lit(n_))
@effect("splash", "rise", 105)
def splash(): c = Model(FX, 3); [c.tube([((S_(a) * r, C_(a) * r, 0), .08), ((S_(a) * r * 1.7, C_(a) * r * 1.7, .55 + .3 * (k % 3)), .05), ((S_(a) * r * 2.3, C_(a) * r * 2.3, .5 + .25 * (k % 3)), 0)], 5, [WATER_, FOAM][k % 2], bone="core") for k, a in enumerate(range(0, 360, 24)) for r in [.32]]; ring_(c, .95, .16, .05, FOAM, "ring", 22); ring_(c, .60, .10, .05, FOAM, "ring", 18); return c
@effect("smoke", "linger", 90)
def smoke(): c = Model(FX, 4); g = random.Random(4); [c.ball((g.uniform(-1.6, 1.6), g.uniform(-1.6, 1.6), g.uniform(.2, 1.5)), g.uniform(.35, .62), (9, 0, 62 + 6 * (k % 5)), 1, bone="all", alpha=70) for k in range(20)]; return c
@effect("bang", "burst", 120)
def bang(): c = Model(FX, 5); g = random.Random(5); [c.tube([((0, 0, .5), .10), ((S_(a) * r, C_(a) * r, .5 + h), 0)], 4, [FIRE1, FIRE2, FIRE3][k % 3], bone="core") for k in range(20) for a, r, h in [(137.5 * k, g.uniform(.6, 1.3), g.uniform(-.3, 1.1))]]; c.ball((0, 0, .5), .36, FIRE3, 2, bone="core"); [c.ball((S_(a) * .8, C_(a) * .8, .25), .30, SMOKE_, 1, bone="ring", alpha=60) for a in range(0, 360, 45)]; return c
@effect("spark", "burst", 115)                                # a lock gives
def spark(): c = Model(FX, 6); [c.tube([((0, 0, .9), .03), ((S_(a) * .36, C_(a) * .36, .9 + .2 * S_(a * 3)), 0)], 4, [GOLDY, PALE_][k % 2], bone="core") for k, a in enumerate(range(0, 360, 40))]; return c
@effect("chips", "fly", 105)                                  # in the air, on their way to somebody
def chips(): c = Model(FX, 7); [disc_(c, S_(a) * .24, C_(a) * .24, .1 + .07 * k, .12, [RED, GOLDY, TEAL_, FOAM][k % 4], .06) for k, a in enumerate(range(0, 360, 60))]; return c
@effect("rain", "fall", 105)                                  # and coming down
def rain(): c = Model(FX, 8); g = random.Random(8); [disc_(c, g.uniform(-.42, .42), g.uniform(-.42, .42), g.uniform(.05, 1.0), .11, [RED, GOLDY, TEAL_, FOAM][k % 4], .07) for k in range(12)]; return c
@effect("mark", "mark", 80)                                   # something lands here in a moment
def mark():
    c = Model(FX, 9); ring_(c, .47, .09, .03, RED, "all", 16); flat(c, [(S_(a) * .30, C_(a) * .30) for a in range(0, 360, 30)], .03, (0, 7, 48), "core", 60); return c
@effect("aisle", "mark", 80)                                  # fire will come down here
def aisle(): c = Model(FX, 10); flat(c, [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)], .02, FIRE1, "all", 110); flat(c, [(-.28, -.28), (.28, -.28), (.28, .28), (-.28, .28)], .035, FIRE2, "core", 60); return c
@effect("fire", "rise", 125)
def fire(): c = Model(FX, 11); [tongue(c, S_(a) * r, C_(a) * r, 0, h, [FIRE1, FIRE2, FIRE1, FIRE3][k % 4]) for k in range(11) for a, r, h in [(137.5 * k, .11 * k ** .62, 1.9 - .10 * k)]]; flat(c, [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)], .02, FIRE1, "ring", 60); return c
@effect("notes", "rise", 110)                                 # Celestine has begun
def notes(): c = Model(FX, 12); [(c.ball((x, y, z), .075, col, 1, bone="core"), c.tube([((x + .06, y, z), .018), ((x + .06, y, z + .32), .018), ((x + .20, y, z + .24), .014)], 4, col, bone="core")) for k in range(8) for x, y, z, col in [(S_(137.5 * k) * .45, C_(137.5 * k) * .45, .5 + .19 * k, [(60, 6, 66), GOLDY, TEAL_][k % 3])]]; return c
@effect("loot", "rise", 115)
def loot(): c = Model(FX, 13); [disc_(c, S_(a) * .32, C_(a) * .32, .2 + .11 * k, .085, GOLDY if k % 3 else PALE_, .07) for k, a in enumerate(137.5 * k for k in range(13))]; return c
@effect("spin", "whirl", 105)                                 # a table goes round
def spin(): c = Model(FX, 14); [ring_(c, r, .10, .3 + .12 * k, [RED, GOLDY, FOAM][k], "core", 20) for k, r in enumerate((1.45, 1.2, .9))]; [c.tube([((S_(a) * 1.45, C_(a) * 1.45, .4), .08), ((S_(a + 40) * 1.7, C_(a + 40) * 1.7, .42), 0)], 4, FOAM, bone="core") for a in range(0, 360, 60)]; return c
@effect("tears", "rise", 110)
def tears(): c = Model(FX, 15); [c.tube([((x, y, z), .015), ((x, y, z - .10), .06), ((x, y, z - .16), 0)], 5, (36, 4, 88), bone="core") for k in range(9) for x, y, z in [(S_(137.5 * k) * .5, C_(137.5 * k) * .5, .5 + .16 * k)]]; return c
@effect("ding", "shock", 110)                                 # the alarm goes up a step
def ding(): c = Model(FX, 16); ring_(c, 1.2, .10, 1.9, RED, "core", 24); ring_(c, .95, .06, 1.9, GOLDY, "core", 20); return c
@effect("ember", "fly", 125)                                  # what he spits
def ember(): c = Model(FX, 17); c.ball((0, 0, .1), .20, FIRE3, 2, bone="core"); [c.tube([((0, 0, .1), .15), ((S_(a) * .46, C_(a) * .46, .1 + .14 * S_(2 * a)), 0)], 4, [FIRE1, FIRE2][k % 2], bone="core") for k, a in enumerate(range(0, 360, 45))]; return c
@effect("glass", "fall", 110)                                 # the chandelier, all of it
def glass(): c = Model(FX, 18); g = random.Random(18); [c.hull([(x + dx, y + dy, z + dz) for dx, dy, dz in ((0, 0, .16), (.05, 0, 0), (-.03, .04, 0), (-.03, -.04, 0), (0, 0, -.10))], [(36, 2, 104), GOLDY, PALE_][k % 3], bone="core") for k in range(34) for x, y, z in [(g.uniform(-1.9, 1.9), g.uniform(-1.9, 1.9), g.uniform(.1, 1.4))]]; return c
@effect("here", "steady", 110)                                # over whatever is to be done next
def here(): c = Model(FX, 19); c.hull([(0, 0, 2.05)] + [(S_(a) * .17, C_(a) * .17, 2.5) for a in (45, 135, 225, 315)] + [(0, 0, 2.62)], GOLDY, bone="all"); return c
sc = lambda f, z=None: tuple(round(128 * v) for v in (f, f if z is None else z, f))
ANIMS = dict(
    steady=(120, 12, lambda t: {"all": {"move": (0, 0, 0)}}),
    fly=(30, 3, keyed([(0, {"core": {"turn": (0, 0, 0)}}), (.5, {"core": {"turn": (0, 128, 0)}}), (1, {"core": {"turn": (0, 255, 0)}})])),
    whirl=(90, 3, keyed([(0, {"core": {"scale": sc(.6), "turn": (0, 0, 0)}}), (.2, {"core": {"scale": sc(1), "turn": (0, 120, 0)}}), (.4, {"core": {"scale": sc(1), "turn": (0, 240, 0)}}), (.6, {"core": {"scale": sc(1), "turn": (0, 360, 0)}}), (.8, {"core": {"scale": sc(1), "turn": (0, 480, 0)}}), (1, {"core": {"scale": sc(.1), "turn": (0, 560, 0)}})])),
    fall=(48, 3, keyed([(0, {"core": {"move": (0, -330, 0), "turn": (0, 0, 0)}}), (.6, {"core": {"move": (0, 0, 0), "turn": (0, 40, 0)}}), (.72, {"core": {"move": (0, -26, 0), "turn": (0, 50, 0)}}), (.84, {"core": {"move": (0, 0, 0), "turn": (0, 56, 0)}}), (1, {"core": {"scale": sc(1, .1), "turn": (0, 56, 0)}})])),
    mark=(90, 5, keyed([(0, {"all": {"scale": sc(.15, 1)}}), (.15, {"all": {"scale": sc(1.06, 1)}}), (.5, {"all": {"scale": sc(.94, 1)}}), (.85, {"all": {"scale": sc(1.04, 1)}}), (1, {"all": {"scale": sc(.05, 1)}})])),
    burst=(45, 3, keyed([(0, {"core": {"scale": sc(.3)}, "ring": {"scale": sc(.3)}}), (.20, {"core": {"scale": sc(1.1)}, "ring": {"scale": sc(.8)}}), (.6, {"core": {"scale": sc(1.0), "turn": (0, 14, 0)}, "ring": {"scale": sc(1.2)}}), (1, {"core": {"scale": sc(.05), "turn": (0, 22, 0)}, "ring": {"scale": sc(.1)}})])),
    linger=(300, 8, keyed([(0, {"all": {"scale": sc(.2)}}), (.10, {"all": {"scale": sc(1)}}), (.5, {"all": {"scale": sc(1.05), "turn": (0, 12, 0)}}), (.9, {"all": {"scale": sc(1), "turn": (0, 24, 0)}}), (1, {"all": {"scale": sc(.05), "turn": (0, 28, 0)}})])),
    shock=(45, 3, keyed([(0, {"core": {"scale": sc(.2, 1)}}), (.5, {"core": {"scale": sc(.9, 1)}}), (1, {"core": {"scale": sc(1.4, 1)}})])),
    rise=(60, 4, keyed([(0, {"core": {"scale": sc(.8, .05)}, "ring": {"scale": sc(.3)}}), (.35, {"core": {"scale": sc(1, 1.1), "turn": (0, 30, 0)}, "ring": {"scale": sc(1)}}), (.8, {"core": {"scale": sc(.95, 1), "turn": (0, 60, 0), "move": (0, -20, 0)}, "ring": {"scale": sc(1.1)}}), (1, {"core": {"scale": sc(.5, .1), "turn": (0, 80, 0), "move": (0, -60, 0)}, "ring": {"scale": sc(.05)}})])))
def build(out, look=None):
    import json, os; from kit import animation, preview; [os.makedirs(os.path.join(out, d), exist_ok=True) for d in ("anim", "effect")]
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "gildedclaw_fx_" + n, cycles, hold, pose, loop=n in ("fly", "steady"))
    for n, (_, much) in LIT.items(): animation(os.path.join(out, "anim"), LAMP, "gildedclaw_" + n, 60, 4, lambda t: {}, alpha=lambda t, much=much: {1: -much * (1 - abs(2 * t - 1))}, loop=False, ends=True)
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=dict(smoke=5, glass=5, spin=4, splash=3, bang=3).get(n, 2.4), look=(0, 0, .6), pitch=60, background=(.10, .08, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
