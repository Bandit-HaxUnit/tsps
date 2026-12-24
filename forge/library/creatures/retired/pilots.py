"""Swamp and forest, undead and dark, mountains: the first of each."""
from catalogue import creature
from people import *
from beasts import *
GOBLIN = rig("goblin", Biped, hip=.50, knee=.26, waist=.56, neck=.86, shoulder=(.24, .80), elbow=(.35, .60), hand=(.40, .39), hips=.10, lean=.07, chin=.90)
BOAR = rig("boar", Quad, front=(.13, -.28, .44), back=(.13, .32, .44), knees=(.22, .23), hock=.04, spine=.56, neck=(-.36, .58), head=(-.56, .52), jaw=(-.64, .47), tail=((.48, .60), (.54, .48)), stride=22)
WOLF = rig("wolf", Quad, front=(.12, -.34, .60), back=(.12, .38, .60), knees=(.32, .34), hock=.07, spine=.70, neck=(-.42, .80), head=(-.62, .96), jaw=(-.70, .92), tail=((.50, .74), (.70, .58)), stride=24)
TOAD = rig("toad", Quad, front=(.24, -.24, .30), back=(.28, .22, .30), knees=(.16, .15), hock=-.02, spine=.34, neck=(-.18, .42), head=(-.30, .46), jaw=(-.34, .36), tail=((.40, .30), (.46, .26)), hop=True)
MAN = rig("man", Biped)
OGRE = rig("ogre", Biped, hip=.98, knee=.50, waist=1.12, neck=1.72, shoulder=(.46, 1.60), elbow=(.70, 1.18), hand=(.76, .76), hips=.20, lean=.14, heavy=.6, chin=1.78)

@creature("lantern_goblin", "Lantern goblin", "Swamp", "People", 9, GOBLIN, "Follow the light. That is what he hopes, anyway.", attack="swing", style="crush")
def lantern_goblin():
    look = dict(skin=(17, 4, 46), top=(5, 4, 30), legs=(6, 3, 24), boots=(17, 4, 40), hood=(4, 5, 28), hair=None)
    c = human(GOBLIN, look, head=1.16, wide=.92, bulk=.84, skirt_to=.40, step=.028); H = c.H
    c.pair("head", "skin", lambda s: cone(H(s * .09, .02, .16), H(s * .27, .07, .235), .042, .010, (1, .55, 1))); c.vol("head", "skin", cone(H(0, -.11, .155), H(0, -.215, .10), .028, .020)); c.vol("jaw", "skin", ell(H(0, -.07, .06), (.075, .07, .045)))
    c.vol("head", "hood", ell(H(0, .035, .235), (.118, .12, .10))); c.vol("head", "hood", cone(H(0, .07, .30), H(0, .20, .27), .07, .018)); face(c, look, eyes=(10, 7, 74), brow=False, mouth=False)
    c.paint(ell(H(0, -.13, .072), (.062, .07, .009)), (17, 4, 16), "skin"); c.paint(both(ell(H(.03, -.13, .084), (.008, .07, .016))), (9, 2, 96), "skin"); c.paint(patches(.10, .2, 5), -8, "skin"); c.paint(both(ell(H(.20, .02, .205), (.05, .04, .02))), (2, 4, 44), "skin")
    belt(c, GOBLIN, (5, 5, 16), z=.585, wide=.05); c.paint(below(.45, .02, 9), -7, "top"); c.paint(box((.07, -.12, .72), (.09, .2, .09), (0, 14, 0), .004), (9, 3, 40), "top"); c.paint(patches(.16, .3, 3), -5, ("top", "legs"))
    g = held(c, GOBLIN); c.tube([(g + A(0, .12, -.02), .02), (g + A(0, -.18, .10), .022), (g + A(0, -.40, .30), .016)], 5, (5, 4, 26), flat=False); t = g + A(0, -.40, .30)
    c.tube([(t, .008), (t + A(0, -.01, -.07), .008)], 4, (0, 0, 22)); m = t + A(0, -.01, -.15); c.ball(m, .058, (8, 7, 84), 1, flat=False)
    for a in range(4): x, y = .058 * math.cos(a * 1.571 + .78), .058 * math.sin(a * 1.571 + .78); c.tube([(m + A(x, y, -.075), .010), (m + A(x, y, .07), .010)], 4, (0, 0, 20))
    c.tube([(m + A(0, 0, .06), .072), (m + A(0, 0, .085), .05), (m + A(0, 0, .10), .015)], 6, (0, 0, 26)); c.tube([(m + A(0, 0, -.085), .06), (m + A(0, 0, -.06), .068)], 6, (0, 0, 24)); return c.finish(look, 1300, .028)

@creature("bogwallow_toad", "Bogwallow toad", "Swamp", "Critters", 14, TOAD, "It has been sitting on that thought for a while.", attack="bite", style="crush")
def bogwallow_toad():
    c = Creature(TOAD.rig, 1, .05); look = dict(coat=(14, 4, 32), belly=(9, 3, 62), foot=(13, 4, 40)); r = TOAD
    c.vol("root", "coat", ell((0, .06, .34), (.30, .36, .23), (12, 0, 0))); c.vol("head", "coat", ell((0, -.26, .47), (.25, .20, .13), (4, 0, 0))); c.vol("jaw", "belly", ell((0, -.25, .35), (.235, .19, .10))); c.vol("root", "belly", ell((0, -.06, .24), (.22, .26, .17)))
    c.pair("head", "coat", lambda s: ell((s * .145, -.29, .585), (.07, .07, .068)))
    c.pair("foreU*", "coat", lambda s: cone((s * .23, -.22, .30), (s * .31, -.26, .16), .078, .055)); c.pair("foreL*", "foot", lambda s: cone((s * .31, -.26, .16), (s * .28, -.33, .04), .052, .036))
    c.pair("hindU*", "coat", lambda s: ell((s * .30, .20, .24), (.12, .20, .15), (20, 0, s * 14))); c.pair("hindL*", "foot", lambda s: cone((s * .34, .28, .08), (s * .37, .02, .04), .062, .042))
    for a in (-.5, 0, .5): c.pair("foreL*", "foot", lambda s, a=a: cone((s * .28, -.33, .03), (s * .28 + math.sin(a) * .13, -.33 - math.cos(a) * .12, .018), .024, .02)); c.pair("hindL*", "foot", lambda s, a=a: cone((s * .37, .02, .035), (s * .38 + math.sin(a) * .16, .02 - math.cos(a) * .15, .018), .028, .022))
    for x, y, z, q in ((.10, .02, .55, .045), (.17, .12, .50, .05), (.06, .20, .52, .04), (.20, -.03, .48, .035), (.12, .30, .42, .042), (.24, .22, .38, .034)):
        c.pair("root", "coat", lambda s: ell((s * x, y, z), (q, q, q * .8))); c.paint(both(ell((x, y, z + .012), (q * .9, q * .9, q))), (12, 4, 46), "coat")
    c.paint(patches(.17, .3, 6), -9, "coat"); c.paint(bands(1, .07, .02), -6, "foot"); at = A(.185, -.325, .60)
    c.paint(both(ell(at, (.05, .05, .042))), (8, 7, 58), "coat"); c.paint(both(ell(at + A(.01, -.01, 0), (.05, .034, .013))), BLACK, "coat"); c.paint(within(box((0, -.35, .408), (.7, .3, .016), soft=.003), before(-.16)), (0, 3, 14)); c.paint(both(ell((.045, -.455, .49), (.014, .03, .012))), (13, 4, 12), "coat"); c.paint(patches(.09, .22, 3), -9, "belly")
    c.fine(ell((0, -.34, .50), (.28, .16, .19))); return c.finish(look, 1200, .03)

@creature("crypt_cultist", "Crypt cultist", "Undead", "People", 38, MAN, "He came for the hymns and stayed for the hymns.", attack="cast", style="magic")
def crypt_cultist():
    look = dict(skin=(8, 1, 74), hair=None, top=(50, 2, 20), robe=(50, 2, 18), boots=(5, 3, 12), hood=(50, 2, 15), trim=(7, 5, 44), mask=(9, 2, 90))
    c = human(MAN, look, robe=True); H = c.H; c.prims = [p for p in c.prims if not (p[0] in ("head",) and p[1] == "skin")]; c.paints = []
    c.vol("head", "hood", ell(H(0, .035, .18), (.142, .135, .155))); c.vol("head", "hood", cone(H(0, .08, .28), H(0, .15, .25), .075, .02)); c.vol("torso", "hood", cone(H(0, .02, .02), H(0, .01, -.06), .12, .18, (1.15, .88, 1))); c.vol("head", "mask", ell(H(0, -.062, .155), (.088, .088, .118)))
    c.pair("armL*", "top", lambda s: cone((s * .35, .02, .88), (s * .40, -.02, .72), .062, .098)); q = both
    e = H(.038, 0, .178); c.mark((e[0], e[2]), (.027, .024), BLACK, "mask", turn=-14); c.mark((e[0], e[2]), (.009, .010), (0, 7, 62), "mask"); c.mark((e[0], e[2] - .068), (.009, .040), (0, 6, 34), "mask", square=True); m = H(0, 0, .098)[2]; c.mark((0, m), (.034, .008), (50, 2, 20), "mask", one=True, square=True); c.mark((0, H(0, 0, .25)[2]), (.016, .024), (50, 3, 30), "mask", one=True)
    c.paint(within(box((0, -.2, .5), (.10, .4, 1.1), soft=.003), below(.92)), (0, 5, 26), ("robe", "top")); c.paint(within(q(box((.058, -.2, .5), (.014, .4, 1.1), soft=.002)), below(.92)), (7, 5, 44), ("robe", "top")); c.paint(below(.10, .0), (7, 5, 38), "robe"); c.paint(within(ell((0, -.25, .34), (.03, .2, .05)), before(0)), (7, 5, 50), "robe")
    belt(c, MAN, (7, 4, 34), z=.87, wide=.035, buckle=None); c.paint(patches(.24, .3, 5), 5, ("robe", "hood")); c.paint(patches(.18, .25, 9), -4, ("robe", "top"))
    g = held(c, MAN, "handL"); c.ball(g + A(0, -.05, -.02), .05, (9, 2, 92), 1, flat=False)
    c.hull([g + A(x, y, z) for x in (-.03, .03) for y, z in ((-.03, -.045), (-.08, -.045), (-.07, -.085), (-.04, -.085))], (9, 2, 78), flat=False)
    for x in (-.02, .02): c.ball(g + A(x, -.095, -.018), .013, (0, 0, 8), 1)
    return c.finish(look, 1150)

@creature("crag_ogre", "Crag ogre", "Mountains", "Big ones", 74, OGRE, "He was here before the mountain. He says he is not impressed by it.", size=2, attack="slam", style="crush")
def crag_ogre():
    look = dict(skin=(36, 1, 50), hide=(5, 4, 30), legs=(5, 3, 24), boots=(36, 1, 44), stone=(6, 1, 40), hair=(37, 1, 88)); r = OGRE; k = r.k; c = Creature(r.rig, 1, .032); le = k["lean"]
    c.vol("root", "hide", ell((0, .02, 1.02), (.33, .28, .22))); c.vol("torso", "skin", ell((0, -.05, 1.20), (.36, .33, .28))); c.vol("torso", "skin", cone((-.24, -.05, 1.50), (.24, -.05, 1.50), .235, .235)); c.vol("torso", "skin", cone((0, -.08, 1.60), (0, -.17, 1.78), .17, .13))
    c.vol("head", "skin", ell((0, -.20, 1.90), (.17, .18, .18))); c.vol("jaw", "skin", ell((0, -.27, 1.80), (.145, .12, .09))); c.vol("head", "skin", cone((0, -.36, 1.93), (0, -.43, 1.865), .034, .050)); c.vol("head", "skin", cone((-.09, -.350, 1.965), (.09, -.350, 1.965), .036, .036)); c.pair("head", "skin", lambda s: ell((s * .175, -.17, 1.89), (.022, .045, .06)))
    c.pair("armU*", "skin", lambda s: cone((s * .46, -.06, 1.56), (s * .70, -.06, 1.18), .175, .125)); c.pair("armL*", "skin", lambda s: cone((s * .70, -.06, 1.18), (s * .76, -.13, .82), .140, .105)); c.pair("hand*", "skin", lambda s: ell((s * .77, -.15, .68), (.095, .115, .135)))
    for i in range(3): c.pair("hand*", "skin", lambda s, i=i: cone((s * .79, -.21 + .07 * i, .62), (s * .765, -.215 + .07 * i, .51), .040, .034))
    c.pair("hand*", "skin", lambda s: cone((s * .70, -.22, .70), (s * .665, -.27, .60), .042, .034)); c.pair("legU*", "hide", lambda s: cone((s * .20, .0, .96), (s * .22, -.01, .52), .185, .14)); c.pair("legL*", "skin", lambda s: cone((s * .22, -.01, .50), (s * .23, .02, .14), .125, .10)); c.pair("legL*", "boots", lambda s: cone((s * .23, .03, .075), (s * .26, -.17, .065), .095, .088, (1, 1, .8)))
    c.vol("root", "hide", skirt(.62, 1.10, (.40, .35), (.35, .30))); c.vol("jaw", "hair", ell((0, -.33, 1.715), (.125, .085, .065))); c.vol("jaw", "hair", cone((0, -.33, 1.69), (0, -.34, 1.42), .095, .02))
    for s in (1, -1):
        for x, y, z, q, t in ((.40, .02, 1.72, .20, 10), (.56, -.02, 1.62, .15, 40), (.30, .13, 1.66, .16, 70), (.52, .12, 1.52, .13, 20)): c.rock((s * x, y, z), (q, q * 1.1, q * .9), shade(6, 1, 42, 9, 0, 4), (t, s * t, 0), 12, .6, .14, bone="armUL" if s > 0 and x > .45 else "armUR" if x > .45 else "torso", flat=False)
        c.tube([((s * .07, -.375, 1.83), .022), ((s * .088, -.415, 1.835), .018), ((s * .088, -.43, 1.862), 0)], 5, (8, 2, 86), bone="jaw", flat=False)
    for y, z, q in ((.24, 1.60, .17), (.27, 1.42, .15), (.25, 1.26, .12)): c.rock((0, y, z), (q, q * .8, q), shade(6, 1, 38, 9, 0, 4), (20, 0, 30), 12, .6, .14, bone="torso", flat=False)
    c.eye((.075, 1.905), .024, (8, 7, 70), -24, "skin", turn=-8, look=-.2); c.mark((0, 1.805), (.085, .012), (0, 3, 12), "skin", one=True, deep=.08); c.mark((.024, 1.845), (.013, .012), (36, 1, 16), "skin"); c.mark((.075, 1.968), (.055, .016), (37, 1, 84), "skin", turn=12)
    c.paint(ell((0, -.36, 1.18), (.21, .14, .20)), 8, "skin"); c.paint(patches(.28, .3, 5), -6, "skin"); c.paint(patches(.18, .18, 8), 6, "skin"); c.paint(ell((0, -.40, 1.16), (.018, .1, .024)), -20, "skin"); 
    c.paint(within(lambda p: np.abs(p[:, 2] - 1.06) - .04, lambda p: np.abs(p[:, 0]) - .5), (5, 4, 14), ("hide", "skin")); c.paint(within(ell((0, -.34, 1.06), (.075, .12, .07)), before(0)), (8, 2, 80), ("hide", "skin")); c.paint(patches(.2, .35, 3), -7, "hide"); c.paint(below(.68, .03, 8), -8, "hide"); c.paint(bands(2, .10, .03), -9, "hair"); c.paint(below(.055), (8, 2, 60), "boots")
    c.fine(ell((0, -.30, 1.88), (.20, .20, .22))); return c.finish(look, 1450, .045)

