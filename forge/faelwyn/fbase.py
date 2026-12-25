"""Faelwyn's materials and what it borrows: white stone, pale bark, silver and green against violet and white (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their tile.
Furniture and small things come from Sanctevere, Mascarelle and Asterfell, in elven colours; what gives the place its face (trees,
houses, bridges, the citadel) is its own. Two signs: the Silverbough's leaf, and the Duskbloom's moon with a flower in it.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path += [os.path.join(HERE, p) for p in ("../sanctevere", "../harrowfield", "..", "../library", "../mascarelle", "../asterfell")]
import sbase, pieces as base
SILVER, SILVER2, TARNISH = (39, 1, 88), (39, 1, 70), (40, 1, 48)
WHITE, WHITE2, WHITE3, SHADE_ = (9, 0, 106), (9, 0, 92), (43, 0, 76), (43, 1, 54)       # the stone in the light, and out of it
GREEN, GREENL, GREEND = (22, 4, 34), (21, 4, 48), (23, 4, 20); VIOLET, VIOLETL, VIOLETD = (50, 5, 34), (49, 4, 52), (51, 5, 18)
for k_, v_ in dict(WHITE=WHITE, WHITE2=WHITE2, WHITE3=WHITE3, SHADE_=SHADE_, GILT=SILVER, OLDG=TARNISH, HONEY=(40, 1, 56), HONEY2=(40, 1, 46), BLUE=GREEN, DBLUE=GREEND, SKY=GREENL).items(): setattr(sbase, k_, v_)
for m_ in (sbase.ahouse, sbase.atown, sbase.agrand, sbase.adeep, sbase.mhouse, sbase.mtown, sbase.mgrand):
    for k_, v_ in dict(GOLD=SILVER, DGOLD=TARNISH, GILT=SILVER, OLDGOLD=TARNISH, STONE=WHITE2, STONE2=WHITE3, PALE=WHITE, MARBLE=WHITE, MARBLE2=WHITE2, VIOLET=GREEN, DVIOLET=GREEND, LILAC=GREENL, RED_=GREEN, DRED=GREEND, ROSE=WHITE2, TIMBER=(8, 1, 44), TIMBER2=(8, 1, 58), PLANK=(8, 1, 60), WALNUT=(8, 1, 40), DARKWOOD=(8, 1, 26), BRASS=SILVER, SLATE=(40, 1, 56), SLATE2=(40, 1, 46)).items():
        if hasattr(m_, k_): setattr(m_, k_, v_)
MASC, ASTER = sbase.MASC, sbase.ASTER; base.PIECES.clear()
import scity, scath
SANCT = dict(base.PIECES); base.PIECES.clear()
from sbase import *
from sbase import star8 as _ring
from ahouse import shard
PIECES = base.PIECES; HERE = os.path.dirname(os.path.abspath(__file__))
# said again, because the borrowed modules have colours of the same names
SILVER, SILVER2, TARNISH = (39, 1, 88), (39, 1, 70), (40, 1, 48)
WHITE, WHITE2, WHITE3, SHADE_ = (9, 0, 106), (9, 0, 92), (43, 0, 76), (43, 1, 54)       # the stone in the light, and out of it
GREEN, GREENL, GREEND = (22, 4, 34), (21, 4, 48), (23, 4, 20); VIOLET, VIOLETL, VIOLETD = (50, 5, 34), (49, 4, 52), (51, 5, 18)
BARK, BARK2, WOOD, WOODL, WOODD, ROPE = (9, 0, 96), (43, 0, 64), (8, 1, 60), (8, 1, 74), (8, 2, 38), (8, 2, 58)
MOON, GLOWG, GLOWV, GLOWW = (39, 1, 118), (20, 3, 100), (48, 3, 100), (10, 1, 120); BLOOD = (1, 3, 22); IRONB = (42, 1, 24); STONEG = (43, 1, 40); MOSS = (20, 3, 30)
LEAVES = {"silver": [(24, 1, 84), (22, 2, 66), (25, 1, 102), (21, 2, 50)], "dusk": [(49, 2, 62), (50, 2, 48), (48, 1, 92), (51, 3, 34)], "pale": [(10, 1, 104), (11, 1, 92), (9, 0, 110), (12, 2, 76)]}
GLOWS = {"silver": GLOWG, "dusk": GLOWV, "pale": GLOWW}; MAIN = {"silver": GREEN, "dusk": VIOLET, "pale": WHITE2}; DEEP = {"silver": GREEND, "dusk": VIOLETD, "pale": WHITE3}; TRIM = {"silver": SILVER, "dusk": WHITE, "pale": SILVER2}
def bark(n, p): return tone(BARK, round(grain(p, .5) * 5) - (18 if grain(p, .23) > .72 else 0) - (10 if p.z < .5 else 0) + round(4 * n.z))
def leafsign(c, q, u, z, r, col=SILVER, a=0, b=.05):
    """The Silverbough: one leaf on a bent stem."""
    plate(c, q, [(u, z + r), (u + r * .42, z + r * .25), (u + r * .30, z - r * .35), (u, z - r * .62), (u - r * .30, z - r * .35), (u - r * .42, z + r * .25)], a, b, col); plate(c, q, [(u - .05 * r, z + r * .8), (u + .05 * r, z + r * .8), (u + .22 * r, z - r * 1.0), (u + .10 * r, z - r * 1.0)], b, b + .02, col if callable(col) else tone(col, -30))
def moonsign(c, q, u, z, r, col=WHITE, a=0, b=.05):
    """The Duskbloom: a moon lying on its back, and a flower of five leaves standing in it."""
    n = 9; arc = [(120 + 300 * 0 + 240 * k / n) for k in range(n + 1)]
    for s, t in zip(arc, arc[1:]): w = lambda v: r * (.30 * math.sin(math.radians((v - 120) / 240 * 180)) + .02); plate(c, q, [(u + S_(v) * (r - d), z + C_(v) * (r - d)) for v in (s, t) for d in (0, w(v))], a, b, col)
    for k in range(5): v = -72 + 36 * k; plate(c, q, [(u, z - r * .28), (u + S_(v - 13) * r * .45, z - r * .28 + C_(v - 13) * r * .45), (u + S_(v) * r * .78, z - r * .28 + C_(v) * r * .78), (u + S_(v + 13) * r * .45, z - r * .28 + C_(v + 13) * r * .45)], a, b, col)
def sign(who, *a, **k): return (leafsign if who == "silver" else moonsign)(*a, **k)
def lantern_(c, x, y, z, who="pale", s=1.0, hang=.3):
    """A drop of light in a cage of two leaves."""
    c.tube([((x, y, z + hang), .012), ((x, y, z), .012)], 3, SILVER2); c.tube([((x, y, z), .02 * s), ((x, y, z - .12 * s), .10 * s), ((x, y, z - .26 * s), .09 * s), ((x, y, z - .40 * s), 0)], 6, GLOWS[who], flat=False); [c.tube([((x, y, z + .02), .02 * s), ((x + S_(a) * .13 * s, y + C_(a) * .13 * s, z - .18 * s), .018 * s), ((x, y, z - .44 * s), .012 * s)], 3, W(TRIM[who])) for a in (0, 120, 240)]
def curl(c, a, b, r, col, bend=(0, 0, .5), n=5, **k):
    """A bough or a rail that bows on its way from a to b."""
    a, b, h = A(*a), A(*b), A(*bend); pts = [a + (b - a) * t + h * 4 * t * (1 - t) for t in np.linspace(0, 1, n + 1)]; return c.tube([(tuple(p), r * (1 - .35 * j / n)) for j, p in enumerate(pts)], k.pop("sides", 5), col, **k)
