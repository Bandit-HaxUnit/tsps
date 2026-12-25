"""What Mascarelle leaves behind: the Count's sun, the doctor's beak and cane, a mask for each ending, and a very small dancer.
Worn models stand in the player's own space, on the labels the game's own hats (2) and hammers (50) move with."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from maskbeasts import *
class Label: label = {None: 0, "all": 0}; bones = {}
def label(n): r = Label(); r.label = {"it": n}; return r
def make(n, f): c = Creature(label(n)); f(c); return c
def sun(c, at, s): face(c, "it", at, 1.5 * s, col=GILT, trim=(7, 5, 32), mood=1, lips=(0, 6, 26), rays=18, ray=.85)
def doctor(c, at, s):
    x, y, z = at; beak(c, "it", at, 1.15 * s, col=(8, 1, 74), long=.42, drop=.12); lathe(c, "it", (x, y + .13 * s, z + .10 * s), [(0, .22 * s), (.115 * s, .215 * s), (.128 * s, .02), (.29 * s, .005), (.295 * s, -.010), (.12 * s, -.012)], 14, K((0, 0, 9), 5)); hoop(c, "it", z + .145 * s, .135 * s, .135 * s, .045 * s, RED, cy=y + .13 * s)
def cane(c, a, b, s):
    a, b = A(*a), A(*b); d = (b - a) / np.linalg.norm(b - a); c.tube([(tuple(a), .020 * s), (tuple(b - d * .05), .018 * s)], 7, (4, 2, 12), bone="it"); c.ball(tuple(a), .03 * s, BRASS, 1, bone="it"); c.tube([(tuple(b - d * .16), .026 * s), (tuple(b - d * .10), .026 * s)], 7, BRASS, bone="it"); up = A(0, 0, 1) if abs(d[2]) < .7 else A(0, -1, 0)
    c.ball(tuple(b), .075 * s, K(BONE), 1, bone="it"); c.tube([(tuple(b + up * .03 * s), .034 * s), (tuple(b + up * .13 * s + d * .05 * s), .022 * s), (tuple(b + up * .22 * s + d * .0), 0)], 5, K(BONE), bone="it"); [c.ball(tuple(b + up * .035 * s + A(e * .05 * s, 0, 0) + d * .03 * s), .017 * s, GREEN, 1, bone="it") for e in (-1, 1)]
def mourner(c, at, s): x, y, z = at; face(c, "it", at, 1.25 * s, col=(8, 0, 78), trim=(0, 0, 12), mood=-1, half=True); c.tube([((x + .045 * s, y - .02 * s, z - .01 * s), .008 * s), ((x + .05 * s, y - .02 * s, z - .10 * s), .010 * s)], 4, BLACK, bone="it"); lily(c, "it", (x - .13 * s, y + .02 * s, z + .10 * s), .13 * s, (0, 0, 10))
def reveller(c, at, s): x, y, z = at; face(c, "it", at, 1.25 * s, col=GILT, trim=RED, mood=1, half=True, rays=9, ray=.45); feathers(c, "it", (x + .13 * s, y + .02 * s, z + .10 * s), [RED, TEAL, GILT], n=5, long=.36 * s)
H_ = (0, -.115, 1.475)
ITEMS = {"sun_drop": lambda: make(0, lambda c: sun(c, (0, 0, .30), 1.3)), "sun_worn": lambda: make(2, lambda c: sun(c, H_, 1.0)), "beak_drop": lambda: make(0, lambda c: doctor(c, (0, 0, .30), 1.2)), "beak_worn": lambda: make(2, lambda c: doctor(c, H_, .95)),
    "cane_drop": lambda: make(0, lambda c: cane(c, (0, .62, .06), (0, -.42, .06), 1.3)), "cane_worn": lambda: make(50, lambda c: cane(c, (-.235, .16, .58), (-.235, -.86, .80), 1.1)),
    "mourner_drop": lambda: make(0, lambda c: mourner(c, (0, 0, .25), 1.4)), "mourner_worn": lambda: make(2, lambda c: mourner(c, H_, 1.0)), "reveller_drop": lambda: make(0, lambda c: reveller(c, (0, 0, .25), 1.4)), "reveller_worn": lambda: make(2, lambda c: reveller(c, H_, 1.0))}
def build(out, look=None):
    import shutil; from kit import preview; os.makedirs(out, exist_ok=True); shutil.copy(os.path.join(HERE, "../library/out/model/m_pet.bin"), os.path.join(out, "pet.dat"))      # the one in the hand is the one on the floor
    for n, f in ITEMS.items(): m = f(); m.save(os.path.join(out, n + ".dat")); print("item", n, len(m.tris)); look and preview(look + "it_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=1.5, look=(0, 0, 1.45 if n.endswith("worn") and "cane" not in n else .6 if n == "cane_worn" else .3), pitch=70, background=(.16, .2, .2), samples=4)
