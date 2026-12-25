"""What Asterfell leaves behind: the elder's crook and crown, a blade grown from the star's shell, its broken halo, a cloak and a lantern
for the two endings, and a very small star. Worn models stand in the player's own space, on the labels the game's own hats (2), hammers (50) and capes (9) and shields (28) move with."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from starbeasts import *
class Label: label = {None: 0, "all": 0}; bones = {}
def label(n): r = Label(); r.label = {"it": n}; return r
def make(n, f): c = Creature(label(n)); f(c); return c
def frame(a, b): a, b = A(*a), A(*b); d = (b - a) / np.linalg.norm(b - a); up = A(0, 0, 1) if abs(d[2]) < .7 else A(0, -1, 0); up = up - d * float(up @ d); return a, b, d, up / np.linalg.norm(up)
def crook_(c, a, b, s):
    a, b, d, up = frame(a, b); r = .15 * s; c.tube([(tuple(a), .018 * s), (tuple(b), .021 * s)], 7, (5, 2, 20), bone="it"); [c.tube([(tuple(a + (b - a) * u - d * .012), .028 * s), (tuple(a + (b - a) * u + d * .012), .028 * s)], 7, BRASSY, bone="it") for u in (.45, .72, .97)]
    m = b + d * r; c.tube([(tuple(m - d * r * C_(t) + up * r * S_(t)), .021 * s) for t in range(0, 301, 25)], 6, K(BRASSY, 7), bone="it", flat=False); c.hull([tuple(m + d * r * .55 * q) for q in (-1, 1)] + [tuple(m + up * r * .30 * C_(t) + np.cross(d, up) * r * .30 * S_(t)) for t in range(0, 360, 72)], STARW, bone="it")
def crown(c, at, s):
    x, y, z = at; hoop(c, "it", z + .135 * s, .125 * s, .142 * s, .034 * s, BRASSY, cy=y + .125 * s); [c.hull([(x + S_(a + e) * .122 * s, y + .125 * s - C_(a + e) * .139 * s, z + .145 * s) for e in (-7, 7)] + [(x + S_(a) * .10 * s, y + .125 * s - C_(a) * .12 * s, z + .15 * s), (x + S_(a) * (.135 + l * .32) * s, y + .125 * s - C_(a) * (.15 + l * .32) * s, z + (.15 + l) * s)], [BRASSY, PGOLD][k % 2], bone="it") for k, a in enumerate(range(-120, 121, 24)) for l in [.22 if k % 2 else .12]]; c.hull([(x + S_(t) * .026 * s, y - .020 * s, z + .145 * s + C_(t) * .034 * s) for t in range(0, 360, 60)] + [(x, y - .045 * s, z + .145 * s)], LIGHT_, bone="it")
def shardblade(c, a, b, s):
    a, b, d, up = frame(a, b); side = np.cross(d, up); g = a + (b - a) * .26; c.tube([(tuple(a), .020 * s), (tuple(g), .020 * s)], 7, (48, 4, 12), bone="it"); c.ball(tuple(a), .032 * s, BRASSY, 1, bone="it"); c.hull([tuple(g + side * u * s + d * v * s + up * w * s) for u, v in ((-.13, .03), (.13, .03), (-.10, -.02), (.10, -.02)) for w in (-.018, .018)], BRASSY, bone="it")
    L = b - g; c.hull([tuple(g + side * .045 * s * e) for e in (-1, 1)] + [tuple(g + up * .02 * s * e) for e in (-1, 1)] + [tuple(g + L * .62 + side * .060 * s * e) for e in (-1, 1)] + [tuple(g + L * .62 + up * .024 * s * e) for e in (-1, 1)] + [tuple(b)], PALEV, bone="it"); c.hull([tuple(g + L * .05 + up * .026 * s * e) for e in (-1, 1)] + [tuple(g + L * .05 + side * .014 * s * e) for e in (-1, 1)] + [tuple(g + L * .85 + up * .020 * s * e) for e in (-1, 1)], LIGHT_, bone="it")
    [c.hull([tuple(g + L * u + side * e * .03 * s + d * q) for q in (-.045 * s, .045 * s)] + [tuple(g + L * u + up * .015 * s), tuple(g + L * u - up * .015 * s), tuple(g + L * (u + .12) + side * e * .15 * s)], [GLASS, DGLASS][k % 2], bone="it") for k, (u, e) in enumerate(((.10, 1), (.24, -1), (.38, 1), (.52, -1)))]
def halo_(c, at, s):
    x, y, z = at; m = A(x, y + .30 * s, z + .10 * s); R = .23 * s
    for k in range(9):
        a = -104 + 26 * k; l = (.26 if k % 2 == 0 else .15) * s; o = m + A(S_(a) * R, 0, C_(a) * R); c.hull([tuple(o + A(C_(a) * w, v, -S_(a) * w)) for w in (-.017 * s, .017 * s) for v in (-.010 * s, .010 * s)] + [tuple(o + A(S_(a) * l, .02 * s, C_(a) * l))], [GOLDL, PALEV][k % 2], bone="it")
        if k not in (2, 7): c.hull([tuple(m + A(S_(b) * q, v, C_(b) * q)) for b in (a - 11, a + 11) for q in (R - .016 * s, R + .016 * s) for v in (-.012 * s, .012 * s)], GOLDL, bone="it")
    c.tube([(tuple(m + A(0, 0, -R * .1)), .010 * s), (tuple(A(x, y + .22 * s, z + .04 * s)), .010 * s)], 4, BRASSY, bone="it"); hoop(c, "it", z + .13 * s, .122 * s, .138 * s, .016 * s, BRASSY, cy=y + .125 * s)
def cloak(c, s=1, up=0):
    rows = [((z * s + up), rx * s, ry * s, 0, cy * s) for z, rx, ry, _, cy in ((1.47, .135, .11, 0, .02), (1.36, .245, .165, 0, .02), (1.0, .27, .20, 0, .06), (.55, .32, .27, 0, .10), (.12, .37, .33, 0, .15))]; f = lambda n, p: K(PGOLD if (p.z - up) / s < .20 else VIOLET, 5)(n, p)
    drape(c, "it", rows, f, arc=(72, 288), n=18, folds=7, deep=.05 * s, hem=.03 * s, seed=6, lining=DVIOLET); [emblem(c, "it", (e * .10 * s, -.125 * s, 1.42 * s + up), .034 * s, PGOLD) for e in (-1, 1)]
    [emblem(c, "it", (x * s, (cy + .02) * s, z * s + up), q * s, STARW if k % 2 else PGOLD) for k, (x, z, cy, q) in enumerate(((0, 1.12, .25, .075), (-.13, .86, .28, .045), (.12, .74, .31, .050), (-.03, .55, .37, .060), (.18, .42, .37, .040), (-.18, .38, .37, .045)))]
def lantern_(c, at, s):
    x, y, z = at; [c.tube([((x + S_(a) * .02 * s, y + C_(a) * .02 * s, z), .010 * s), ((x + S_(a) * .085 * s, y + C_(a) * .085 * s, z - .09 * s), .011 * s), ((x + S_(a) * .085 * s, y + C_(a) * .085 * s, z - .24 * s), .011 * s), ((x + S_(a) * .03 * s, y + C_(a) * .03 * s, z - .30 * s), .010 * s)], 4, BRASSY, bone="it") for a in range(0, 360, 60)]; lathe(c, "it", (x, y, z), [(.02 * s, .03 * s), (.07 * s, -.03 * s), (.095 * s, -.08 * s), (.0, -.085 * s)], 9, K((7, 4, 30))); lathe(c, "it", (x, y, z), [(.0, -.235 * s), (.095 * s, -.24 * s), (.075 * s, -.29 * s), (.0, -.30 * s)], 9, K((7, 4, 30)))
    emblem(c, "it", (x, y, z - .16 * s), .055 * s, LIGHT_); c.ball((x, y, z - .16 * s), .048 * s, LIGHT_, 1, bone="it"); c.tube([((x + S_(a) * .035 * s, y, z + .05 * s + C_(a) * .035 * s), .007 * s) for a in range(0, 361, 45)], 4, BRASSY, bone="it")
H_ = (0, -.115, 1.475); HAND = (-.235, .16, .58)
ITEMS = {"crook_drop": lambda: make(0, lambda c: crook_(c, (0, .70, .06), (0, -.34, .06), 1.2)), "crook_worn": lambda: make(50, lambda c: crook_(c, (-.235, .42, .52), (-.235, -.76, .78), 1.1)),
    "crown_drop": lambda: make(0, lambda c: crown(c, (0, -.12, .02), 1.5)), "crown_worn": lambda: make(2, lambda c: crown(c, H_, .96)), "blade_drop": lambda: make(0, lambda c: shardblade(c, (0, .60, .06), (0, -.62, .06), 1.1)), "blade_worn": lambda: make(50, lambda c: shardblade(c, HAND, (-.235, -.98, .84), 1.05)),
    "halo_drop": lambda: make(0, lambda c: halo_(c, (0, -.2, .20), 1.4)), "halo_worn": lambda: make(2, lambda c: halo_(c, H_, 1.0)), "cloak_drop": lambda: make(0, lambda c: cloak(c, .55)), "cloak_worn": lambda: make(9, lambda c: cloak(c)), "lantern_drop": lambda: make(0, lambda c: lantern_(c, (0, 0, .42), 1.4)), "lantern_worn": lambda: make(28, lambda c: lantern_(c, (.245, -.13, .72), 1.1))}
def build(out, look=None):
    import shutil; from kit import preview; os.makedirs(out, exist_ok=True); shutil.copy(os.path.join(HERE, "../library/out/model/st_pet.bin"), os.path.join(out, "pet.dat"))      # the one in the hand is the one on the floor
    for n, f in ITEMS.items(): m = f(); m.save(os.path.join(out, n + ".dat")); print("item", n, len(m.tris)); look and preview(look + "it_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=1.7, look=(0, 0, .8 if n in ("cloak_worn", "lantern_worn") else 1.45 if n in ("crown_worn", "halo_worn") else .6 if n.endswith("worn") else .3), pitch=70, background=(.16, .2, .2), samples=4)
