"""Sanctevere's materials and what it borrows: white stone, honey-gold tiles, gilding and blue banners (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their tile.
Building blocks come from Mascarelle (marble, windows, domes), furniture from Asterfell, both in this city's own colours and with
its own sign: the Unbroken Ring, a gold ring with one flame in it.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path += [os.path.join(HERE, p) for p in ("../harrowfield", "..", "../library", "../mascarelle", "../asterfell")]
import pieces as base
import mhouse, mtown, mgrand
MASC = dict(base.PIECES)
import ahouse, atown, agrand, adeep
ASTER = dict(base.PIECES); base.PIECES.clear()
from pieces import *
from mhouse import plate, ogee, window, swag, palazzo, hip, upper, turned, shifted, balcony
from mgrand import dome as bigdome, column, bigside, parapet
from ahouse import side
PIECES = base.PIECES
WHITE, WHITE2, WHITE3, SHADE_ = (9, 1, 104), (8, 1, 88), (8, 1, 72), (7, 1, 54)          # the stone in the sun, and out of it
GILT, OLDG, HONEY, HONEY2 = (7, 6, 56), (7, 5, 38), (7, 4, 52), (6, 4, 42)               # gilding, and the tiles
BLUE, DBLUE, SKY = (39, 5, 34), (40, 5, 18), (38, 3, 64); LIGHT, FLAMEC = (9, 3, 112), (8, 7, 92)
OAKH, OAKD, PLANKH = (6, 3, 26), (5, 3, 18), (6, 3, 40); IRONB, STEEL, ROPE, WAX, BONE = (42, 1, 20), (42, 1, 62), (7, 2, 48), (9, 2, 100), (8, 2, 78)
LEAFG, LEAFD, LEAFL = (20, 4, 28), (21, 4, 18), (17, 4, 38); GREENG = (24, 2, 30); ASH_, SOOT, WET = (8, 0, 30), (6, 1, 12), (38, 1, 22)
WALLTOP = 2.15
W = lambda col, k=6: worn(col, k)
def star8(c, q, u, z, r, col, a=0, b=.05, n=8, thin=.18):
    """The Unbroken Ring: a ring, and one flame standing in it."""
    m = 14; R0, R1 = r * .82, r * 1.02
    for k in range(m): p, s = 360 * k / m, 360 * (k + 1) / m; plate(c, q, [(u + S_(t) * l, z + C_(t) * l) for t in (p, s) for l in (R0, R1)], a, b, col)
    plate(c, q, [(u, z + r * .66), (u + r * .20, z + r * .05), (u + r * .24, z - r * .20), (u + r * .12, z - r * .44), (u - r * .12, z - r * .44), (u - r * .24, z - r * .20), (u - r * .14, z + r * .12)], a, b, col)
ringmark = star8
def flame(c, x, y, z, s=1.0, *_, **__): c.tube([((x, y, z), .010 * s), ((x, y, z + .05 * s), .034 * s), ((x, y, z + .18 * s), 0)], 5, FLAMEC, flat=False)
def finial(c, x, y, z, s=1.0):
    """A gilded ring on a spike: the top of everything in Sanctevere."""
    c.tube([((x, y, z - .3), .06 * s), ((x, y, z + .55 * s), .03 * s)], 6, W(GILT)); c.ball((x, y, z + .12 * s), .10 * s, GILT, 1); ringmark(c, side(0, -y), x, z + .92 * s, .36 * s, W(GILT), -.03, .03)
mhouse_old = {k: getattr(mhouse, k) for k in ('TERRA', 'GILT', 'LIT', 'MARBLE2')}
SAME = dict(STONE=WHITE2, STONE2=WHITE3, PALE=WHITE, DARK=SHADE_, TIMBER=OAKH, TIMBER2=PLANKH, PLANK=PLANKH, SLATE=HONEY, SLATE2=HONEY2, MOSSY=WHITE3, VIOLET=BLUE, DVIOLET=DBLUE, LILAC=SKY, STAR=LIGHT, GOLD=GILT, DGOLD=GILT, IRONW=IRONB, BRASS=GILT, WAX=WAX, BONE=BONE, ROPE=ROPE, star8=star8, finial=finial, flame=flame)
for m_ in (ahouse, atown, agrand, adeep): [setattr(m_, k_, v_) for k_, v_ in SAME.items() if hasattr(m_, k_)]
for m_ in (mhouse, mtown, mgrand): [setattr(m_, k_, v_) for k_, v_ in dict(GILT=GILT, OLDGOLD=OLDG, MARBLE=WHITE, MARBLE2=WHITE2, TERRA=HONEY, TERRA2=HONEY2, BRICK=WHITE3, RED_=BLUE, DRED=DBLUE, ROSE=WHITE2, LIT=(38, 3, 70), WALNUT=OAKH, DARKWOOD=OAKD, BRONZE=OLDG).items() if hasattr(m_, k_)]
ROOF, ROOF2 = (39, 2, 46), (40, 2, 36)                         # houses under blue slate, so that the only gold roofs are the church's
for f_ in (mhouse.hip, mhouse.upper, mhouse.palazzo, mhouse.window):
    swap = {(3, 4, 27): ROOF, mhouse_old["TERRA"]: ROOF, mhouse_old["GILT"]: GILT, mhouse_old["LIT"]: (38, 3, 70), mhouse_old["MARBLE2"]: WHITE2}; f_.__defaults__ = tuple(swap.get(v, v) if isinstance(v, tuple) and len(v) == 3 else v for v in f_.__defaults__ or ())
mhouse.TERRA2 = ROOF2; mhouse.BRICK = WHITE3; mhouse.fallen = lambda *a, **k: None
base.STONE, base.PALE, base.SLATE, base.MOSS, base.OAK, base.OLD, base.PLANK, base.PLASTER, base.IRON, base.GOLD, base.GLOW, base.DARK = WHITE2, WHITE, HONEY, WHITE3, OAKH, PLANKH, PLANKH, WHITE, IRONB, GILT, (9, 5, 88), SHADE_
def lend(src, name, new=None, **over):
    """A piece of another area's, in these colours and with words of its own."""
    p = {**src[name], "name": new or name}; p.pop("twin", None); p.setdefault("shade", None); p.pop("shade"); p.update(over); p["actions"] = list(p.get("actions") or []); p["light"] = list(p["light"]); PIECES[p["name"]] = p
def lathe(c, bone, at, rows, n, col, lining=None, **_):
    x, y, z = at
    for (r0, h0), (r1, h1) in zip(rows, rows[1:]): c.tube([((x, y, z + h0), max(r0, .001)), ((x, y, z + h1), max(r1, .001))], n, col, bone=bone, flat=False)
LITG = (38, 4, 56)
def glassy(n, p):
    """Coloured glass: deep blue, sky, gold and a little rose, in lozenges."""
    k = int((p.x + p.y) * 7 + 40) + int(p.z * 5); return [(39, 6, 40), (38, 4, 62), (8, 6, 66), (39, 6, 28), (1, 4, 46), (38, 5, 52), (9, 4, 84)][k % 7]
def lancet(c, q, u, z, w, h, trim=GILT, deep=.06, glass=glassy):
    """A tall pointed window in a gilded frame."""
    inner, outer = ogee(w, h, z), ogee(w + .10, h + .2, z - .05); mv = lambda pts: [(u + x, y) for x, y in pts]; plate(c, q, mv(outer), -.02, deep, W(trim, 6)); m = 3
    for k in range(m): a, b = z + h * .62 * k / m, z + h * .62 * (k + 1) / m; plate(c, q, [(u + s * w, y) for s in (-1, 1) for y in (a, b)], 0, deep + .02, glass)
    plate(c, q, [(u + x, y) for x, y in inner if y >= z + h * .60], 0, deep + .02, glass); plate(c, q, [(u - .03, z), (u + .03, z), (u - .03, z + h * .92), (u + .03, z + h * .92)], deep, deep + .05, W(WHITE)); plate(c, q, [(u - w - .12, z - .14), (u + w + .12, z - .14), (u - w - .12, z - .03), (u + w + .12, z - .03)], 0, deep + .12, W(WHITE2))
def statue(c, at, s=1.0, col=WHITE, arms="open", crown=True):
    """A Hierarch in stone: a long robe, a gold ring behind the head, hands held out. It is always the same face."""
    x, y, z = at; p = lambda a, b, h: (x + a * s, y + b * s, z + h * s); f = lambda n, v: tone(col, round(grain(v, .7) * 4) + (4 if n.z > .4 else 0))
    c.tube([(p(0, 0, 0), .34 * s), (p(0, 0, .5), .25 * s), (p(0, 0, 1.05), .19 * s), (p(0, 0, 1.38), .22 * s), (p(0, 0, 1.52), .10 * s)], 9, f, flat=False); c.ball(p(0, -.01, 1.68), .125 * s, f, 1); c.tube([(p(0, .02, 1.76), .135 * s), (p(0, .02, 1.86), .10 * s)], 8, f, flat=False); c.tube([(p(S_(a) * .30, .10, 1.70 + C_(a) * .30), .032 * s) for a in range(0, 361, 30)], 4, W(GILT) if crown else f)
    for e in (-1, 1):
        w = {"open": (e * .44, -.32, .98), "pray": (e * .05, -.30, 1.22), "bless": (.32, -.26, 1.72) if e > 0 else (-.20, -.26, .96)}[arms]; c.tube([(p(e * .20, 0, 1.40), .075 * s), (p(e * .33, -.12, 1.10 if arms != "bless" or e < 0 else 1.34), .085 * s), (p(*w), .055 * s)], 6, f, flat=False)
        c.hull([p(e * .10 + a, -.21 - b, h) for a, b, h in ((-.045, 0, 1.36), (.045, 0, 1.36), (-.055, .12, .10), (.055, .12, .10))] + [p(e * .10, -.15, .7)], W(GILT) if crown else f, flat=True)
def steps_(c, w, y0, y1, z0, z1, n, col=WHITE2):
    for k in range(n): a = y0 + (y1 - y0) * k / n; box(c, (-w / 2, a, min(z0, z1) - 1.2), (w / 2, y0 + (y1 - y0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n), tone(col, 4 * (k % 2)))
