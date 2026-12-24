"""Farm and countryside."""
from catalogue import creature
from people import *
from beasts import *
MAN = rig("man", Biped); CATTLE = rig("cattle", Quad, front=(.17, -.38, .66), back=(.16, .44, .68), knees=(.33, .36), spine=.84, neck=(-.50, .90), head=(-.74, .98), jaw=(-.83, .93), tail=((.64, .92), (.70, .62)), heavy=.6, stride=16)
HEN = rig("hen", Bird)

@creature("highland_cow", "Highland cow", "Farm", "Four legs", 6, CATTLE, "There is a cow in there somewhere.", size=2, attack="ram")
def highland_cow():
    coat = (5, 6, 38); look = dict(coat=coat, muzzle=(3, 3, 62), hoof=(5, 2, 16), brush=(5, 6, 30))
    c = beast(CATTLE, look, 1150, chest=(.25, .30, .30), belly=(.25, .40, .27), rump=(.23, .24, .28), neck=(.17, .15), skull=(.12, .14, .125), snout=(.088, .07, .20), leg=(.12, .085, .066), hoof=.07, ears=(.035, .03, .10), ear_turn=(0, 100, 0), brush=.055)
    h = c.h
    c.vol("chest", "coat", ell((0, -.40, .60), (.15, .15, .17))); c.vol("head", "fringe", ell(h + A(0, -.06, .10), (.12, .12, .07))); c.vol("head", "fringe", cone(h + A(0, -.12, .10), h + A(0, -.19, -.03), .075, .028, (1.2, .8, 1)))
    locks = [(5, 6, 34), (5, 6, 42), (5, 6, 30)]
    tufts(c, "root", [(s * x, y, .60) for s in (1, -1) for x, y in ((.20, -.16), (.22, -.04), (.22, .08), (.21, .20))], .24, .06, locks); tufts(c, "chest", [(s * x, y, .62) for s in (1, -1) for x, y in ((.09, -.52), (.19, -.44), (.22, -.30))] + [(0, -.54, .58)], .24, .06, locks); tufts(c, "rump", [(s * x, y, .62) for s in (1, -1) for x, y in ((.20, .34), (.17, .50))], .22, .06, locks)
    tufts(c, "head", [h + A(x, 0, .13) for x in (-.10, -.05, 0, .05, .10)], .20, .042, [(5, 6, 46), (5, 6, 38)], (0, -.035, 0), True)
    for s, n in ((1, "L"), (-1, "R")): c.tube([(h + A(s * .08, .02, .10), .036), (h + A(s * .22, -.01, .12), .034), (h + A(s * .33, -.07, .20), .024), (h + A(s * .36, -.12, .33), 0)], 6, lambda nn, p: (7, 2, 92) if abs(p.x) < .24 else (7, 2, 74) if abs(p.x) < .33 else (6, 2, 30), bone="head", flat=False)
    c.paint(patches(.34, .30, 3), 7, "coat"); c.paint(patches(.30, .24, 8), -7, "coat"); c.paint(below(.50, .035, 9), -6, "coat"); c.paint(bands(1, .075, .022, wave=.02), -5, "fringe"); beast_face(c, eye=(-.55, .0), size=.020, iris=(4, 3, 16), rim=-14)
    return c.finish({**look, "fringe": (5, 6, 45)}, 1050)

@creature("speckled_hen", "Speckled hen", "Farm", "Birds", 2, HEN, "She has counted her eggs. She knows.", attack="peck", style="stab")
def speckled_hen():
    look = dict(coat=(6, 2, 78), beak=(7, 6, 52), wing=(6, 2, 64), leg=(7, 6, 44), tail=(5, 3, 26), comb=(0, 7, 38), breast=(6, 2, 88)); c = fowl(HEN, look)
    h = c.h
    for y, z, r in ((-.035, .062, .018), (-.005, .076, .022), (.028, .066, .018)): c.vol("head", "comb", ell(h + A(0, y, z), (.011, r, r * 1.3)))
    c.vol("jaw", "comb", ell(h + A(0, -.062, -.062), (.014, .014, .028))); c.paint(patches(.065, .26, 5), (5, 3, 30), "coat"); c.wings.paint(patches(.075, .24, 5), (5, 3, 30)); c.wings.finish({"wing": look["wing"]}, 260, .024); c.paint(patches(.07, .16, 9), (5, 3, 40), "breast")
    fowl_face(c, (8, 6, 54), .013, ring=(0, 6, 44)); return c.finish(look, 760, .022)

@creature("masked_bandit", "Masked bandit", "Farm", "People", 21, MAN, "He would rather you didn't look too closely.", attack="swing", style="slash")
def masked_bandit():
    look = dict(skin=(5, 3, 72), hair=(5, 4, 18), top=(9, 3, 30), sleeve=(6, 2, 58), legs=(5, 3, 26), boots=(4, 4, 18), hands=(5, 4, 24), mask=(0, 6, 28), hood=(9, 3, 24))
    c = human(MAN, look, skirt_to=.56); H = c.H
    c.vol("head", "hood", ell(H(0, .035, .20), (.132, .125, .135))); c.vol("torso", "hood", cone(H(0, .03, .03), H(0, .02, -.05), .10, .15, (1.15, .9, 1))); c.vol("head", "mask", cone(H(0, -.06, .10), H(0, -.05, .02), .088, .075))
    cape(c, MAN, (9, 3, 22))
    belt(c, MAN, (5, 5, 16), wide=.055); c.paint(within(box((0, 0, 1.0), (.06, 1.2, .7), (0, 34, 0), .004), below(1.13)), (5, 5, 20), "top"); c.paint(below(.60, .012, 12), -7, "top"); c.paint(bands(2, .05, .016), 7, "mask"); c.paint(above(.24), 7, "boots"); c.paint(patches(.2, .3, 4), -4, ("top", "hood")); c.paint(patches(.16, .25, 6), 5, "legs")
    blade(c, held(c, MAN)); return c.finish(look, 1300)
