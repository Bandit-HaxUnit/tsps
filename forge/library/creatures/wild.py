"""Swamp and forest, undead and dark, mountains: the first of each."""
from catalogue import creature
from people import *
from beasts import *
from folk import *
GOBLIN = rig("goblin", Biped, hip=.50, knee=.26, waist=.56, neck=.86, shoulder=(.24, .80), elbow=(.35, .60), hand=(.40, .39), hips=.10, lean=.07, chin=.90)
BOAR = rig("boar", Quad, front=(.13, -.28, .44), back=(.13, .32, .44), knees=(.22, .23), hock=.04, spine=.56, neck=(-.36, .58), head=(-.56, .52), jaw=(-.64, .47), tail=((.48, .60), (.54, .48)), stride=22)
WOLF = rig("wolf", Quad, front=(.12, -.34, .60), back=(.12, .38, .60), knees=(.32, .34), hock=.07, spine=.70, neck=(-.42, .80), head=(-.62, .96), jaw=(-.70, .92), tail=((.50, .74), (.70, .58)), stride=24)
TOAD = rig("toad", Quad, front=(.24, -.24, .30), back=(.28, .22, .30), knees=(.16, .15), hock=-.02, spine=.34, neck=(-.18, .42), head=(-.30, .46), jaw=(-.34, .36), tail=((.40, .30), (.46, .26)), hop=True)
MAN = rig("man", Biped)
OGRE = rig("ogre", Biped, hip=.98, knee=.50, waist=1.12, neck=1.72, shoulder=(.46, 1.60), elbow=(.70, 1.18), hand=(.76, .76), hips=.20, lean=.14, heavy=.6, chin=1.78)

@creature("mossback_boar", "Mossback boar", "Swamp", "Four legs", 18, BOAR, "Things have been growing on it. It has stopped minding.", attack="ram", style="stab")
def mossback_boar():
    look = dict(coat=(5, 3, 26), muzzle=(3, 2, 38), moss=(14, 5, 36), hoof=(5, 2, 12))
    c = beast(BOAR, look, chest=(.19, .24, .21), belly=(.18, .30, .18), rump=(.15, .19, .17), neck=(.135, .10), skull=(.115, .14, .115), snout=(.060, .05, .26), snout_drop=.07, leg=(.085, .048, .036), hoof=.045, ears=(.05, .024, .11), ear_turn=(14, 26, 0), tail=(.018, .012), step=.028, melt=.024)
    for k, (y, z) in enumerate(((-.60, .66), (-.52, .70), (-.44, .74), (-.36, .78))): c.tube([(A(0, y, z - .06), .035), (A(0, y + .03, z + .05), .024), (A(0, y + .075, z + .12), 0)], 4, (4, 3, 13), bone="head" if k < 2 else "neck", flat=False)
    c.vol("chest", "moss", ell((0, -.18, .71), (.13, .22, .075))); c.vol("root", "moss", ell((0, .08, .66), (.12, .20, .06))); tufts(c, "chest", [(s * .13, y, .70) for s in (1, -1) for y in (-.30, -.18, -.06)] + [(s * .125, y, .66) for s in (1, -1) for y in (.06, .18)], .13, .04, [(14, 5, 32), (13, 5, 40), (15, 5, 26)])
    for s in (1, -1): t = c.tip + A(s * .055, .05, -.02); c.tube([(t, .026), (t + A(s * .06, -.03, .015), .024), (t + A(s * .075, -.06, .08), .015), (t + A(s * .06, -.07, .15), 0)], 5, (8, 2, 90), bone="jaw", flat=False)
    for x, y, z, r in ((.05, -.24, .775, .032), (-.06, -.10, .775, .026), (.03, .08, .715, .024)): c.tube([(A(x, y, z - .03), .010), (A(x, y, z + .03), .009)], 5, (8, 2, 80), bone="chest", flat=False); c.tube([(A(x, y, z + .025), r), (A(x, y, z + .045), r * .8), (A(x, y, z + .058), 0)], 7, (2, 6, 40), bone="chest", flat=False)
    hair = [(5, 3, 20), (5, 2, 29), (4, 2, 14), (6, 2, 35)]; coat(c, ("chest", "root", "rump"), lambda y: "chest" if y < -.08 else "root" if y < .16 else "rump", ((.60, .16), (.52, .17), (.43, .16)), (-.40, .44, .095), .11, hair, 2, back=.45)
    for k in range(9): a = -80 + 20 * k; lock(c, "neck", (S_(a) * .125, -.42, .55 - C_(a) * .09), (S_(a), -.5, -.4), .17, .085, worn(hair[k % 4], 3), fall=(0, .35, -1), lift=.14, back=True)
    shins(c, BOAR, hair, (.24, .17), .046, .12, .055)
    sh = A(.06, .10, .66); c.tube([(sh, .015), (sh + A(.08, .05, .25), .014), (sh + A(.10, .06, .33), .010)], 5, worn((6, 2, 34), 5), bone="root", flat=False); c.hull([sh + A(.10 + a, .06 + b, .33 + d) for a, b, d in ((.012, 0, 0), (-.012, 0, 0), (0, .012, 0), (.014, .004, .05), (-.006, 0, .03))], (8, 2, 54), bone="root", flat=False); rag(c, "root", [(sh + A(.045 + .012 * S_(a), .028 - .018 * C_(a), .16 + .02 * a / 360), (S_(a), -C_(a), 0)) for a in range(0, 361, 72)], .04, (1, 3, 30)); lock(c, "root", sh + A(.06, .05, .17), (.3, 1, 0), .15, .035, (1, 3, 28), fall=(.1, .5, -1), back=True)
    c.mark((-.20, .60), (.10, .011), (1, 2, 34), "coat", -30, True, one=True); c.mark((-.16, .56), (.09, .010), (1, 2, 34), "coat", -30, True, one=True)
    c.paint(patches(.10, .3, 2), 7, "moss"); c.paint(patches(.09, .2, 7), -8, "moss"); c.paint(patches(.24, .3, 4), -6, "coat"); c.paint(below(.40, .02, 9), -7, "coat"); beast_face(c, eye=(-.60, .30), size=.019, iris=(6, 7, 56), rim=-14, inner=((2, 2, 40), .07, (.018, .05))); return c.finish(look, 1050)

@creature("frost_wolf", "Frost wolf", "Mountains", "Four legs", 32, WOLF, "The cold doesn't bother it. You might.", attack="bite", style="stab")
def frost_wolf():
    look = dict(coat=(37, 1, 50), muzzle=(36, 1, 88), hoof=(37, 1, 74), mane=(37, 1, 90), brush=(37, 1, 80), legs=(37, 1, 82))
    c = beast(WOLF, look, chest=(.15, .22, .20), belly=(.12, .28, .14), rump=(.13, .18, .16), neck=(.12, .095), skull=(.088, .11, .085), snout=(.044, .036, .24), snout_drop=.03, leg=(.078, .042, .032), hoof=.05, paws=True, ears=(.034, .016, .075), ear_turn=(-8, 14, 0), tail=(.05, .04), brush=.065, step=.03)
    c.vol("neck", "mane", ell((0, -.44, .76), (.15, .13, .18), (-30, 0, 0))); c.vol("chest", "mane", ell((0, -.42, .58), (.10, .10, .14)))
    tufts(c, "neck", [(s * x, y, z) for s in (1, -1) for x, y, z in ((.13, -.40, .78), (.12, -.48, .72), (.09, -.36, .92), (.06, -.55, .66))], .16, .045, [(37, 1, 90), (37, 1, 78)], (0, .07, 0))
    for k, (y, z, l) in enumerate(((-.34, .93, .15), (-.20, .885, .17), (-.05, .85, .15), (.10, .845, .12), (.24, .84, .10))): c.tube([(A(0, y, z - .05), .038), (A(0, y + .04, z + l * .45), .026), (A(0, y + .085, z + l), 0)], 4, lambda n, p: (34, 3, 96) if n.x > 0 else (35, 4, 80), bone="chest" if k < 3 else "rump")
    hair = [(37, 1, 44), (37, 1, 56), (36, 1, 34), (37, 1, 70)]; coat(c, ("chest", "root", "rump"), lambda y: "chest" if y < -.12 else "root" if y < .16 else "rump", ((.80, .19), (.70, .20), (.61, .17)), (-.42, .50, .10), .11, hair, 5, fall=(.08, .55, -1), lift=.16, back=.63)
    for row, (y, z, rr, l) in enumerate(((-.40, .74, .150, .24), (-.47, .82, .125, .22), (-.54, .90, .105, .19))):
        for k in range(11): a = 360 * (k + .5 * (row % 2)) / 11; lock(c, "neck", (S_(a) * rr, y - .0 - C_(a) * rr * .55, z + C_(a) * -.06), (S_(a), -C_(a) * .6, .1), l, .092, worn([(37, 1, 84), (37, 1, 66), (36, 1, 92), (37, 1, 48)][(k + row) % 4], 4), fall=(S_(a) * .15, .55, -1), lift=.22, bow=.9, back=row == 0)
    shins(c, WOLF, [(37, 1, 80), (37, 1, 66), (36, 1, 90)], (.33, .24), .050, .13, .055, n=5); t0 = A(*WOLF.at("tail2"))
    for k in range(12): a = 60 * k + 30 * (k // 6); lock(c, "tail2" if k > 5 else "tail", t0 + (A(0, -.09, .07) if k < 6 else A(0, .02, -.02)) + A(S_(a) * .05, 0, -C_(a) * .05), (S_(a), .3, -C_(a)), .20, .075, worn(hair[k % 4], 4), fall=(S_(a) * .2, .75, -.75 - .2 * C_(a)), lift=.14, back=True)
    for k in range(7): x = .012 * (k % 3 - 1); c.tube([(A(x + (.075 if k % 2 else -.075), -.44 - .03 * (k % 3), .60 + .02 * k), .016), (A((.085 if k % 2 else -.085), -.46 - .03 * (k % 3), .47 + .025 * k), 0)], 4, (34, 3, 96), bone="chest", flat=False)
    c.mark((-.665, .985), (.045, .006), (1, 2, 40), "coat", 60, True, one=True)
    c.paint(within(above(.76), lambda p: np.abs(p[:, 0]) - .085), -16, "coat"); c.paint(patches(.2, .25, 4), -6, "coat"); c.paint(below(.60, .02, 7), 10, "coat"); c.paint(above(.985, .01, 5), -10, "muzzle"); beast_face(c, eye=(-.72, .30), size=.019, iris=(32, 7, 92), rim=-26, nostrils=None, inner=((36, 1, 26), .07, (.016, .045)), turn=24); c.mark((0, c.tip[2] + .02), (.030, .024), BLACK, "muzzle", one=True); return c.finish(look, 1200, .028)

STAG = rig("stag", Quad, front=(.30, -.84, 1.42), back=(.29, .86, 1.44), knees=(.74, .80), hock=.16, spine=1.66, neck=(-.98, 1.86), head=(-1.38, 2.46), jaw=(-1.52, 2.36), tail=((1.12, 1.72), (1.28, 1.50)), heavy=1.0, stride=14)
@creature("hollow_stag", "The Hollow Stag", "Swamp", "Bosses", 268, STAG, "The forest would not let him go.", size=4, attack="ram", style="crush", boss=True, light=(16, 24))
def hollow_stag():
    glow = (28, 7, 74); look = dict(coat=(6, 2, 22), muzzle=(8, 1, 84), skull=(8, 1, 90), hoof=(28, 4, 30), moss=(15, 4, 28), legs=(5, 2, 14), brush=(15, 4, 32), rib=(8, 1, 78))
    c = beast(STAG, look, chest=(.42, .56, .52), belly=(.32, .70, .36), rump=(.36, .44, .42), neck=(.30, .20), skull=(.17, .24, .18), snout=(.10, .07, .52), snout_drop=.16, leg=(.20, .105, .070), hoof=.13, ears=(.07, .035, .19), ear_turn=(0, 96, 0), tail=(.05, .03), brush=.10, step=.06, melt=.05)
    h, t = c.h, c.tip
    c.vol("head", "skull", ell(h + A(0, -.06, .05), (.185, .26, .165))); c.vol("head", "skull", cone(h + A(0, -.16, .03), t + A(0, .10, .06), .145, .095)); c.vol("chest", "moss", ell((0, -.62, 2.04), (.34, .50, .20))); c.vol("neck", "moss", cone((0, -.92, 2.10), (0, -1.20, 2.44), .22, .13)); c.vol("root", "moss", ell((0, .20, 1.94), (.26, .60, .12))); c.vol("neck", "moss", ell((0, -1.14, 1.88), (.20, .20, .34), (-24, 0, 0)))
    green = [(15, 4, 24), (14, 5, 34), (16, 4, 18), (13, 5, 40)]
    tufts(c, "chest", [(s * x, y, z) for s in (1, -1) for x, y, z in ((.33, -.92, 2.00), (.40, -.66, 1.98), (.40, -.40, 1.96), (.36, -.16, 1.94))], .52, .12, green); tufts(c, "neck", [(x, -1.20 - .06 * (x == 0), 1.86) for x in (-.18, -.06, .06, .18)] + [(s * .20, -1.06, 2.10) for s in (1, -1)], .50, .11, green); tufts(c, "root", [(s * .27, y, 1.90) for s in (1, -1) for y in (.10, .36, .60)], .34, .09, green)
    bark = lambda k: (6, 2, 34 - 5 * (k % 3))
    for s in (1, -1):                                         # antlers: a beam with tines, the tips alight
        b = h + A(s * .12, .06, .16); beam = [b, b + A(s * .22, .14, .26), b + A(s * .50, .16, .56), b + A(s * .66, .02, .98), b + A(s * .60, -.22, 1.36)]
        c.tube([(p, r) for p, r in zip(beam, (.075, .066, .056, .044, 0))], 6, bark(0), bone="head", flat=False)
        for k, (i, way, l) in enumerate(((0, (s * .10, -.95, .45), .42), (1, (s * .15, -.80, .75), .52), (2, (s * .75, -.25, .60), .48), (2, (-s * .25, .35, .95), .50), (3, (s * .80, .20, .55), .40), (3, (-s * .45, .10, .90), .40))):
            w = A(*way) / np.linalg.norm(way); p = beam[i]; c.tube([(p, .046), (p + w * l * .55 + A(0, 0, -.03), .034), (p + w * l * .8, .022)], 5, bark(k + 1), bone="head", flat=False); c.tube([(p + w * l * .76, .026), (p + w * l * .9, .024), (p + w * l * 1.12 + A(0, 0, .05), 0)], 4, glow, bone="head")
        for p, l in ((beam[2], .34), (beam[3], .26), (beam[1], .22)): c.tube([(p, .045), (p + A(s * .02, 0, -l * .5), .030), (p + A(0, .02, -l), 0)], 4, (14, 5, 34), bone="head", flat=False)
    for y in (-.02, .15, .32, .49): c.paint(both(within(within(lambda p, y=y: np.abs(p[:, 1] - y - .10 * np.sin((p[:, 2] - 1.6) * 3)) - .055, above(1.42)), below(1.80))), glow, "coat")
    for y in (.065, .235, .405): c.paint(both(within(within(lambda p, y=y: np.abs(p[:, 1] - y - .10 * np.sin((p[:, 2] - 1.6) * 3)) - .034, above(1.40)), below(1.82))), (8, 1, 80), "coat")
    c.paint(both(ell((.32, -.60, 1.30), (.14, .16, .30))), 6, "coat"); c.paint(patches(.5, .3, 4), -6, "coat"); c.paint(patches(.35, .3, 6), 8, "moss"); c.paint(patches(.30, .2, 9), -8, "moss"); c.paint(patches(.3, .25, 3), -10, "skull"); c.paint(patches(.20, .22, 11), (28, 6, 44), "legs"); c.paint(within(ell((h + t) / 2 + A(0, 0, .03), (.20, .40, .22)), before(h[1] - .10)), (8, 1, 82), "coat")
    ey = (h[1] - .15, h[2] + .06); c.mark(ey, (.085, .070), (6, 1, 8), "skull", 16, True, .09); c.mark(ey, (.036, .032), glow, "skull", 16, True, .09); c.mark((.045, t[2] + .05), (.026, .050), (6, 1, 10), ("muzzle", "skull"), 14, deep=.08); c.mark((0, h[2] + .13), (.020, .09), (28, 6, 50), "skull", one=True, deep=.08); c.paint(within(box(t + A(0, .10, -.055), (.6, .5, .026), soft=.003), before(t[1] + .24)), (6, 1, 10), ("muzzle", "skull"))
    for k in range(4): c.mark((t[1] + .02 + .055 * k, t[2] - .055), (.007, .035), (8, 1, 96), ("muzzle", "skull"), side=True, square=True)
    return c.finish(look, 2300, .055)
