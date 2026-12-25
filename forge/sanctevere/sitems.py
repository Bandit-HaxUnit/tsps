"""What Sanctevere leaves behind: a Keeper's hood and mantle to go unseen in, what the two Hierarchs carried, and a keepsake for each
of the three endings. Worn models stand in the player's own space, on the labels the game's own hats (2), weapons (50), shields (28)
and capes (9) move with."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from holyfolk import *
from holyfolk import ring_ as circle_
class Label: label = {None: 0, "all": 0}; bones = {}
def label(n): r = Label(); r.label = {"it": n}; return r
def make(n, f): c = Creature(label(n)); f(c); return c
def frame(a, b): a, b = A(*a), A(*b); d = (b - a) / np.linalg.norm(b - a); up = A(0, 0, 1) if abs(d[2]) < .7 else A(0, -1, 0); up = up - d * float(up @ d); return a, b, d, up / np.linalg.norm(up)
def ringed(c, m, d, up, r, col, spikes=0, thick=.014):
    c.tube([(tuple(m - d * r * C_(t) + up * r * S_(t)), thick) for t in range(0, 361, 24)], 5, K(col, 6), bone="it", flat=False); [c.hull([tuple(m - d * r * C_(t + e) + up * r * S_(t + e)) for e in (-7, 7)] + [tuple(m - d * r * 1.42 * C_(t) + up * r * 1.42 * S_(t))], col, bone="it") for t in range(60, 301, 240 // max(1, spikes - 1))] if spikes else None
def crosier(c, a, b, s):
    a, b, d, up = frame(a, b); r = .15 * s; c.tube([(tuple(a), .016 * s), (tuple(b), .018 * s)], 7, CREAM, bone="it"); [c.tube([(tuple(a + (b - a) * u - d * .012), .027 * s), (tuple(a + (b - a) * u + d * .012), .027 * s)], 7, GOLD, bone="it") for u in (.02, .42, .72, .97)]; ringed(c, b + d * r, d, up, r, GOLD, 5, .016 * s); m = b + d * r; c.hull([tuple(m + d * r * q) for q in (-.55, .75)] + [tuple(m - d * r * .15 + v * r * .34 * e) for v in (up, np.cross(d, up)) for e in (-1, 1)], (9, 5, 94), bone="it")
def sceptre(c, a, b, s):
    a, b, d, up = frame(a, b); r = .15 * s; c.tube([(tuple(a), .010 * s), (tuple(a + (b - a) * .12), .024 * s), (tuple(b), .018 * s)], 6, INK_, bone="it"); [c.tube([(tuple(a + (b - a) * u - d * .010), .028 * s), (tuple(a + (b - a) * u + d * .010), .028 * s)], 6, BONEG, bone="it") for u in (.36, .5, .9, .96)]; m = b + d * r
    c.tube([(tuple(m - d * r * C_(t) + up * r * S_(t)), .017 * s) for t in range(0, 291, 24)], 5, K((7, 5, 36), 7), bone="it", flat=False); [c.hull([tuple(m - d * r * C_(t + e) + up * r * S_(t + e)) for e in (-8, 8)] + [tuple(m - d * r * 1.6 * C_(t + 10) + up * r * 1.6 * S_(t + 10))], BONEG, bone="it") for t in (70, 120, 170, 220, 270)]; side_ = np.cross(d, up); c.hull([tuple(m + d * r * q) for q in (-.6, .6)] + [tuple(m + v * r * .36 * e) for v in (up, side_) for e in (-1, 1)], GEM, bone="it")
def glory(c, at, s):
    """The gold ring that stands behind a Hierarch's head."""
    x, y, z = at; m = A(x, y + .30 * s, z + .10 * s); R = .25 * s; c.tube([(tuple(m + A(S_(t) * R, 0, C_(t) * R)), .017 * s) for t in range(0, 361, 18)], 5, K(GOLD, 7), bone="it", flat=False)
    [c.hull([tuple(m + A(S_(t + e) * R, v, C_(t + e) * R)) for e in (-6, 6) for v in (-.010 * s, .010 * s)] + [tuple(m + A(S_(t) * (R + l * s), 0, C_(t) * (R + l * s)))], GOLD if k % 2 else (8, 6, 70), bone="it") for k, t in enumerate(range(0, 360, 24)) for l in [.12 if k % 2 == 0 else .06]]; c.tube([(tuple(m - A(0, 0, R)), .010 * s), (tuple(A(x, y + .24 * s, z + .0 * s)), .010 * s)], 4, GOLD, bone="it"); hoop(c, "it", z + .13 * s, .124 * s, .142 * s, .026 * s, GOLD, cy=y + .125 * s)
def oldface(c, at, s):
    """The face the First wore, with somebody else's bones showing round it."""
    x, y, z = at; q = lambda u, v, h: (x + u * s, y + v * s, z + h * s); skin = lambda n, p: K((6, 2, 74), 4)(n, p); c.hull([q(e * u, v, h) for e in (-1, 1) for u, v, h in ((.05, -.045, -.10), (.085, .01, -.05), (.10, .03, .06), (.085, -.02, .16), (.03, -.045, .17), (.03, -.060, .02))], skin, bone="it", flat=False); c.hull([q(-.016, -.05, .06), q(.016, -.05, .06), q(-.022, -.095, -.005), q(.022, -.095, -.005), q(0, -.05, -.03)], (6, 2, 80), bone="it")
    for e in (-1, 1): c.hull([q(e * u, -.062, h) for u, h in ((.022, .058), (.062, .062), (.058, .080), (.026, .080))] + [q(e * .04, -.045, .07)], (0, 1, 5), bone="it"); c.hull([q(e * u, -.068, h) for u, h in ((.018, .090), (.070, .098), (.068, .108), (.018, .102))] + [q(e * .04, -.045, .098)], (8, 1, 60), bone="it"); [c.tube([(q(e * (.09 + .01 * k), .02, .12 + .04 * k), .018 * s), (q(e * (.15 + .02 * k), .05, .20 + .05 * k), .012 * s), (q(e * (.17 + .03 * k), .08, .31 + .06 * k), 0)], 5, K(BONEG), bone="it", flat=False) for k in (0, 1)]
    c.hull([q(-.04, -.066, -.045), q(.04, -.066, -.045), q(.03, -.066, -.055), q(-.03, -.066, -.055), q(0, -.04, -.05)], (1, 3, 36), bone="it"); [c.tube([(q(u, -.02, .16), .016 * s), (q(u * 1.2, .06, .23 - abs(u) * .4), .017 * s), (q(u * 1.3, .15, .17), .006 * s)], 5, K(BONEG), bone="it", flat=False) for u in (-.07, -.025, .025, .07)]; c.hull([q(-.018, -.055, .165), q(.018, -.055, .165), q(0, -.05, .20), q(0, -.05, .135), q(0, -.080, .165)], GEM, bone="it")
def cape(c, s, up, main, edge, lining, high=False, signs=()):
    rows = [((z * s + up), rx * s, ry * s, 0, cy * s) for z, rx, ry, cy in ((1.47, .135, .11, .02), (1.36, .245, .165, .02), (1.0, .27, .20, .06), (.55, .32, .27, .10), (.12, .37, .33, .15))]; f = lambda n, p: K(edge if edge and (p.z - up) / s < .20 else main, 5)(n, p)
    drape(c, "it", rows, f, arc=(72, 288), n=18, folds=7, deep=.05 * s, hem=.03 * s, seed=6, lining=lining); [c.ball((e * .10 * s, -.125 * s, 1.42 * s + up), .026 * s, edge or main, 1, bone="it") for e in (-1, 1)]
    if high: c.tube([((S_(a) * .15 * s, (.03 - C_(a) * .12) * s, 1.50 * s + up), .030 * s) for a in range(70, 291, 20)], 5, K(edge), bone="it", flat=False)
    for x, z, y, r, col in signs: circle_(c, "it", (x * s, y * s, z * s + up), r * s, col, .013 * s, face=0)
def hood(c, at, s, col, lining):
    x, y, z = at; cy = y + .13 * s; drape(c, "it", [(z + .235 * s, .03 * s, .05 * s, x, cy), (z + .20 * s, .118 * s, .140 * s, x, cy), (z + .06 * s, .145 * s, .165 * s, x, cy + .01), (z - .10 * s, .150 * s, .155 * s, x, cy + .02), (z - .19 * s, .20 * s, .175 * s, x, cy + .01)], K(col, 4), arc=(38, 322), n=18, folds=4, deep=.012 * s, hem=.02 * s, seed=3, lining=lining); c.hull([(x + S_(a) * .125 * s, cy + C_(a) * .148 * s, z + .195 * s) for a in range(0, 360, 30)] + [(x, cy + .02 * s, z + .262 * s)], K(col, 4), bone="it", flat=False)
def taper(c, at, s):
    x, y, z = at; lathe(c, "it", (x, y, z), [(.03 * s, -.08 * s), (.10 * s, -.03 * s), (.115 * s, .0), (.06 * s, -.01 * s), (.0, -.01 * s)], 10, K(GOLD, 6)); c.tube([((x, y, z - .01 * s), .045 * s), ((x, y, z + .17 * s), .040 * s)], 8, CHALK, bone="it"); c.tube([((x, y, z + .17 * s), .012 * s), ((x, y, z + .21 * s), .036 * s), ((x, y, z + .33 * s), 0)], 6, (8, 7, 92), bone="it"); c.tube([((x + S_(a) * .05 * s, y - .11 * s, z - .03 * s + C_(a) * .05 * s), .009 * s) for a in range(0, 361, 45)], 4, GOLD, bone="it")
H_ = (0, -.115, 1.475); HAND = (-.235, .16, .58); SIGNS = [(0, 1.05, .285, .11, GOLD)]
ITEMS = {"hood_drop": lambda: make(0, lambda c: hood(c, (0, -.12, .24), 1.3, (8, 1, 84), DBLUE)), "hood_worn": lambda: make(2, lambda c: hood(c, H_, 1.0, (8, 1, 84), DBLUE)), "mantle_drop": lambda: make(0, lambda c: cape(c, .55, 0, (8, 1, 84), BLUE, DBLUE)), "mantle_worn": lambda: make(9, lambda c: cape(c, 1, 0, (8, 1, 84), BLUE, DBLUE)),
    "crosier_drop": lambda: make(0, lambda c: crosier(c, (0, .70, .06), (0, -.34, .06), 1.2)), "crosier_worn": lambda: make(50, lambda c: crosier(c, (-.235, .42, .52), (-.235, -.76, .78), 1.1)), "glory_drop": lambda: make(0, lambda c: glory(c, (0, -.2, .22), 1.3)), "glory_worn": lambda: make(2, lambda c: glory(c, H_, 1.0)),
    "face_drop": lambda: make(0, lambda c: oldface(c, (0, -.05, .22), 1.9)), "face_worn": lambda: make(2, lambda c: oldface(c, (H_[0], H_[1] - .035, H_[2] - .005), 1.18)), "sceptre_drop": lambda: make(0, lambda c: sceptre(c, (0, .70, .06), (0, -.34, .06), 1.2)), "sceptre_worn": lambda: make(50, lambda c: sceptre(c, (-.235, .42, .52), (-.235, -.76, .78), 1.1)),
    "candle_drop": lambda: make(0, lambda c: taper(c, (0, 0, .14), 1.7)), "candle_worn": lambda: make(28, lambda c: taper(c, (.245, -.13, .72), 1.0)), "silence_drop": lambda: make(0, lambda c: cape(c, .55, 0, DBLUE, (42, 1, 62), INK_, True)), "silence_worn": lambda: make(9, lambda c: cape(c, 1, 0, DBLUE, (42, 1, 62), INK_, True, [(0, 1.05, .285, .11, (42, 1, 70))])),
    "vestment_drop": lambda: make(0, lambda c: cape(c, .55, 0, CHALK, GOLD, BLUE, True)), "vestment_worn": lambda: make(9, lambda c: cape(c, 1, 0, CHALK, GOLD, BLUE, True, SIGNS))}
def build(out, look=None):
    import shutil; from kit import preview; os.makedirs(out, exist_ok=True); shutil.copy(os.path.join(HERE, "../library/out/model/sv_pet.bin"), os.path.join(out, "pet.dat"))      # the one in the hand is the one on the floor
    for n, f in ITEMS.items():
        m = f(); m.save(os.path.join(out, n + ".dat")); print("item", n, len(m.tris))
        for ang, tag in ((-30, "%d"), (150, "%d9")) if n.endswith("worn") else ((-30, "%d"),): look and preview(look + "it_" + n + "-" + tag + ".png", [([m], None, ang)], size=260, ortho=1.7 if n[-4:] != "worn" or "face" not in n else .9, look=(0, 0, .8 if n in ("mantle_worn", "silence_worn", "vestment_worn", "candle_worn") else 1.45 if n in ("glory_worn", "hood_worn", "face_worn") else .6 if n.endswith("worn") else .3), pitch=70, background=(.16, .2, .2), samples=4)
