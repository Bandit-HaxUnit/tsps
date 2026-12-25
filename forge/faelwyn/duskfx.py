"""What is seen in Faelwyn when something happens: silver leaves, moonlight, arrows out of the sky, thorns, and a glint in the trees."""
from ahouse import S_, C_, A, rotation, Model
from kit import Rig, keyed
import random, math
import lightfx as L
FX = Rig(30717, {"all": (None, (0, 0, 0)), "core": ("all", (0, 0, 0)), "ring": ("all", (0, 0, 0))}); EFFECTS = {}
SILVER, SILVER2, LEAF, LEAFL, VIOLET, VIOLETL, MOON, WHITE, RED, THORN, WOODC, PETAL = (39, 1, 100), (39, 1, 72), (22, 5, 36), (21, 4, 62), (50, 5, 34), (49, 4, 66), (48, 3, 104), (9, 0, 122), (0, 7, 36), (8, 2, 26), (8, 1, 60), (10, 1, 116)
flat, ring_, corners, star, spikes, tongue, rays = L.flat, L.ring_, L.corners, L.star, L.spikes, L.tongue, L.rays
def effect(name, anim, ambient=70):
    def add(f): EFFECTS[name] = dict(name=name, anim="fx_" + anim, ambient=ambient, make=f); return f
    return add
def leaf(c, x, y, z, s, a, col, bone="core", tip=.3): d = lambda f, r, h: (x + (S_(a) * f + C_(a) * r) * s, y + (C_(a) * f - S_(a) * r) * s, z + h * s); c.hull([d(.5, 0, tip), d(0, .20, .02), d(0, -.20, .02), d(-.4, 0, -tip), d(0, 0, .07)], col, bone=bone)
def arrow(c, x, y, z, long, col, fl, bone="core"): c.tube([((x, y, z), .016), ((x, y, z + long), .016)], 4, WOODC, bone=bone); c.tube([((x, y, z), .045), ((x, y, z - .14), 0)], 4, col, bone=bone); [c.hull([(x, y, z + long), (x, y, z + long - .22), (x + S_(a) * .08, y + C_(a) * .08, z + long + .02), (x + S_(a + 8) * .08, y + C_(a + 8) * .08, z + long - .10)], fl, bone=bone) for a in (0, 120, 240)]
@effect("mark", "mark")                                       # hit here in a moment
def mark(): c = Model(FX, 1); corners(c, RED); ring_(c, .30, .07, .035, RED, "core", 14); return c
@effect("safe", "mark", 100)                                  # stand here
def safe(): c = Model(FX, 2); corners(c, LEAFL); ring_(c, .34, .08, .035, WHITE, "core", 14); leaf(c, 0, 0, .22, .7, 20, LEAFL); return c
@effect("slash", "burst", 110)                                # a long blade goes through
def slash(): c = Model(FX, 3); [c.hull([(S_(a) * r, C_(a) * r, .45 + .010 * k) for a in (t, t + 26) for r in (.30 + .008 * k, .62 + .002 * k)] + [(S_(t + 13) * .5, C_(t + 13) * .5, .52 + .01 * k)], [SILVER, WHITE][k % 2], bone="core") for k, t in enumerate(range(-90, 92, 22))]; [leaf(c, S_(a) * .5, C_(a) * .5, .25, .45, a, LEAFL) for a in (30, 170, 280)]; return c
@effect("leaves", "burst", 105)
def leaves(): c = Model(FX, 4); [leaf(c, S_(137.5 * k) * (.12 + .035 * k), C_(137.5 * k) * (.12 + .035 * k), .15 + .12 * (k % 8), .55, 50 * k, [SILVER, LEAFL, LEAF][k % 3]) for k in range(16)]; return c
@effect("arrows", "fall", 80)                                 # out of the sky
def arrows(): c = Model(FX, 5); [arrow(c, x, y, .1 + .1 * k, .95, SILVER, [LEAFL, VIOLETL][k % 2]) for k, (x, y) in enumerate(((-.25, -.2), (.22, -.28), (0, .05), (-.28, .28), (.30, .22)))]; return c
@effect("moonbeam", "burst", 120)
def moonbeam(): c = Model(FX, 6); [c.tube([((0, 0, z0), r), ((0, 0, z1), r)], 10, col, bone="core", alpha=al) for z0, z1, r, col, al in ((0, 3.4, .18, MOON, 0), (0, 3.2, .36, VIOLETL, 110))]; rays(c, 10, .2, .72, .04, 9, [VIOLETL, MOON], "ring"); return c
@effect("thorns", "burst", 80)                                # roots, out of the floor
def thorns(): c = Model(FX, 7); [c.tube([((S_(a) * .30, C_(a) * .30, 0), .085), ((S_(a) * .40, C_(a) * .40, .6), .06), ((S_(a + 40) * .16, C_(a + 40) * .16, 1.2), 0)], 5, [THORN, WOODC][k % 2], bone="core") for k, a in enumerate(range(10, 370, 60))]; [leaf(c, S_(a) * .42, C_(a) * .42, .5, .35, a, VIOLETL) for a in (40, 160, 280)]; return c
@effect("web", "linger", 110)                                 # the weaver's circle lies there a while
def web(): c = Model(FX, 8); ring_(c, .48, .05, .02, VIOLETL, "all", 18); [flat(c, [(S_(a - 6) * .46, C_(a - 6) * .46), (S_(a + 6) * .46, C_(a + 6) * .46), (S_(a + 120) * .46, C_(a + 120) * .46)], .024, VIOLET, "all", 60) for a in (0, 120, 240)]; return c
@effect("glint", "rise", 127)                                 # look up: somebody has an arrow on you
def glint(): c = Model(FX, 9); [c.hull([(S_(a) * .75, 0, 1.2 + C_(a) * .75), (S_(a + 90) * .06, .03, 1.2 + C_(a + 90) * .06), (S_(a - 90) * .06, -.03, 1.2 + C_(a - 90) * .06)], WHITE, bone="core") for a in range(0, 360, 90)]; [c.hull([(S_(a) * .34, 0, 1.2 + C_(a) * .34), (S_(a + 90) * .05, .03, 1.2 + C_(a + 90) * .05), (S_(a - 90) * .05, -.03, 1.2 + C_(a - 90) * .05)], (8, 6, 90), bone="core") for a in range(45, 405, 90)]; c.ball((0, 0, 1.2), .12, WHITE, 1, bone="core"); return c
@effect("aim", "linger", 110)                                 # the line of the shot, on the ground
def aim(): c = Model(FX, 10); flat(c, [(-.10, -.5), (.10, -.5), (.10, .5), (-.10, .5)], .02, RED, "all"); ring_(c, .34, .06, .03, (8, 6, 80), "all", 14); return c
@effect("horn", "shock", 110)
def horn(): c = Model(FX, 11); ring_(c, 1.5, .10, .35, WHITE, "core", 28); ring_(c, 1.28, .14, .30, PETAL, "core", 28, 60); [leaf(c, S_(a) * 1.4, C_(a) * 1.4, .4, .5, a, [SILVER, VIOLETL][k % 2]) for k, a in enumerate(range(0, 360, 30))]; return c
@effect("petals", "rise", 118)                                # what is said over the dead
def petals(): c = Model(FX, 12); [leaf(c, S_(137.5 * k) * .38, C_(137.5 * k) * .38, .15 + .13 * k, .36, 70 * k, [PETAL, MOON, LEAFL][k % 3]) for k in range(13)]; ring_(c, .5, .05, .03, PETAL, "ring"); return c
@effect("mend", "rise", 115)
def mend(): c = Model(FX, 13); [leaf(c, S_(137.5 * k) * .34, C_(137.5 * k) * .34, .15 + .12 * k, .40, 70 * k, [LEAFL, WHITE][k % 2]) for k in range(11)]; ring_(c, .5, .08, .03, LEAFL, "ring"); return c
@effect("moonbolt", "spin", 120)
def moonbolt(): c = Model(FX, 14); c.tube([((S_(a) * .30, 0, .1 + C_(a) * .30), .02 + .07 * S_((a - 100) / 260 * 180)) for a in range(100, 361, 20)], 5, MOON, bone="core"); c.ball((0, 0, .1), .10, WHITE, 1, bone="core"); [c.tube([((0, 0, .1), .05), ((S_(a) * .55, C_(a) * .25, .1 + C_(a) * .3), 0)], 4, VIOLETL, bone="core") for a in (30, 150, 270)]; return c
@effect("leafbolt", "spin", 115)
def leafbolt(): c = Model(FX, 15); [leaf(c, S_(a) * .22, 0, .1 + C_(a) * .22, .7, a, [SILVER, WHITE, LEAFL][k]) for k, a in enumerate((0, 120, 240))]; return c
@effect("shaft", "drift", 90)                                 # one arrow, flying: whatever flies has its front at -y, as everything that walks, and lies on its line of flight
def shaft(): c = Model(FX, 16); c.tube([((0, .5, .1), .02), ((0, -.45, .1), .02)], 5, WOODC, bone="core"); c.tube([((0, -.45, .1), .05), ((0, -.66, .1), 0)], 4, SILVER, bone="core"); [c.hull([(0, .5, .1), (0, .28, .1), (S_(a) * .10, .54, .1 + C_(a) * .10), (S_(a) * .10, .40, .1 + C_(a) * .10)], WHITE, bone="core") for a in (0, 120, 240)]; return c
@effect("moon", "linger", 118)                                # a moon lies on the floor: it will go off
def moon(): c = Model(FX, 17); [flat(c, [(S_(a) * .46, C_(a) * .46), (S_(a + 20) * .46, C_(a + 20) * .46), (S_(a + 20) * .30 + .10, C_(a + 20) * .30), (S_(a) * .30 + .10, C_(a) * .30)], .03, MOON, "all") for a in range(100, 440, 20)]; c.ball((0, 0, .42), .13, VIOLETL, 1, bone="all"); return c
@effect("blood", "burst", 70)                                 # not gory: leaves, and a dark ring
def blood(): c = Model(FX, 18); [leaf(c, S_(a) * .3, C_(a) * .3, .2 + .05 * k, .4, a, (0, 5, 18)) for k, a in enumerate(range(0, 360, 60))]; return c
@effect("rain", "rise", 110)                                  # Seren's
def rain(): c = Model(FX, 19); [c.tube([((S_(137.5 * k) * .45, C_(137.5 * k) * .45, .2 + .16 * k), .02), ((S_(137.5 * k) * .45, C_(137.5 * k) * .45, .4 + .16 * k), 0)], 4, (37, 3, 96), bone="core") for k in range(14)]; ring_(c, .4, .05, .03, (37, 3, 90), "ring"); return c
sc = L.sc
ANIMS = {**{k: L.ANIMS[k] for k in ("mark", "burst", "linger", "spin", "shock", "rise")}, "drift": (40, 4, keyed([(0, {"core": {"move": (0, 0, 0)}}), (.5, {"core": {"move": (0, -4, 0)}}), (1, {"core": {"move": (0, 0, 0)}})])),
    "fall": (45, 3, keyed([(0, {"core": {"move": (0, -700, 0)}}), (.22, {"core": {"move": (0, 14, 0)}}), (.30, {"core": {"move": (0, 0, 0)}}), (.8, {"core": {"move": (0, 0, 0)}}), (1, {"core": {"move": (0, 60, 0), "scale": sc(.4)}})]))}
def build(out, look=None):
    import json, os; from kit import animation, preview; [os.makedirs(os.path.join(out, d), exist_ok=True) for d in ("anim", "effect")]
    for n, (cycles, hold, pose) in ANIMS.items(): animation(os.path.join(out, "anim"), FX, "faelwyn_fx_" + n, cycles, hold, pose, loop=n in ("drift", "spin"))
    for n, e in EFFECTS.items(): m = e["make"](); m.save(os.path.join(out, "effect", n + ".bin")); look and preview(look + "fx_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=dict(horn=4, moonbeam=4).get(n, 2.2), look=(0, 0, .6), pitch=60, background=(.10, .08, .16), samples=4)
    json.dump([{k: v for k, v in e.items() if k != "make"} for e in EFFECTS.values()], open(os.path.join(out, "effects.json"), "w"), indent=1)
