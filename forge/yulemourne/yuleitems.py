"""What Old Father Yule leaves behind: his hood with the antlers through it, the lantern that does not go out, and a toy that is alive.
Worn models stand in the player's own space, on the labels the game's own hats (2) and shields (28) move with."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from yulebeasts import *
class Label: label = {None: 0, "all": 0}; bones = {}
def label(n): r = Label(); r.label = {"it": n}; return r
def hood(c, at, s, cloak=True):
    x, y, z = at; q = lambda a, r, h, f=0: (x + S_(a) * r * s, y - C_(a) * r * 1.25 * s + f * s, z + h * s); col = W_((0, 5, 20), 7); rows = [[q(a, r, h, f) for a in range(38, 323, 19)] for r, h, f in ((.02, .285, .02), (.095, .262, -.01), (.142, .18, -.03), (.150, .06, -.03), (.150, -.06, -.02), (.175, -.15, .0))]
    mid = Vector((x, y, z + .05 * s)); lofted(c, rows, col, "it", lambda p: p - mid, False); lofted(c, [[tuple(Vector(p) * .95 + mid * .05) for p in r] for r in rows], (0, 3, 6), "it", lambda p: mid - p, False)
    rim = [q(a, .152, h, -.035) for a, h in ((38, -.17), (38, -.12), (38, -.07), (38, -.02), (38, .03), (38, .08), (36, .13), (32, .175), (22, .215), (8, .24))]; rim += [(2 * x - a, b, h) for a, b, h in reversed(rim)]
    [c.ball(p, (.034 + .007 * (k % 2)) * s, W_([(8, 0, 66), (8, 0, 54), (8, 1, 60)][k % 3], 4), 1, bone="it") for k, p in enumerate(rim)]
    head = Vector((x, y - .02 * s, z + .04 * s)); lofted(c, [[q(a, r, h) for a in range(-84, 85, 24)] for r, h in ((.05, .20), (.092, .15), (.100, .07), (.098, .0), (.080, -.07), (.045, -.12))], W_((5, 2, 24), 3), "it", lambda p: p - head, False)
    c.tube([(q(0, .100, .075), .010 * s), (q(0, .124, .015), .018 * s), (q(0, .100, .0), .008 * s)], 5, (5, 2, 30), bone="it"); [c.ball(q(a, .101, .075), .0125 * s, (7, 7, 88), 1, bone="it") for a in (-26, 26)]
    c.tube([(q(180, .05, .24), .06 * s), (q(180, .16, .18), .040 * s), (q(180, .20, .02), 0)], 6, col, bone="it")
    for k in (1, -1): b = antler(c, "it", (x + k * .055 * s, y + .0, z + .25 * s), k, .52 * s, (6, 1, 36), out=.72, back=.35, thick=.024 * s, tines=((.18, .20, .02), (.38, .30, .08), (.62, .28, .0), (.84, .2, -.1))); [c.ball(tuple(b(t) + A(0, 0, -.04 * s)), .020 * s, W_(cc), 1, bone="it") for t, cc in ((.45, (1, 6, 28)), (.72, (7, 5, 50)))]
def lantern_(c, at, s): x, y, z = at; c.tube([((x + S_(a) * .07 * s, y, z + .02 * s + C_(a) * .07 * s), .010 * s) for a in range(-100, 101, 25)], 4, IRON, bone="it"); Y.lantern(c, at, s, "it"); [c.tube([((x, y, z - .15 * s), .022 * s), ((x, y, z - .10 * s), 0)], 5, (8, 7, 92), bone="it")]; icicles(c, "it", [(x + S_(a) * .055 * s, y + C_(a) * .055 * s, z - .235 * s) for a in (20, 140, 260)], .07 * s, .010 * s, 3); [lock(c, "it", (x + S_(a) * .05 * s, y + C_(a) * .05 * s, z - .04 * s), (S_(a), C_(a), .3), .08 * s, .035 * s, (20, 3, 22), fall=(S_(a), C_(a), .1), back=True) for a in (0, 70, 200)]
def make(n, f): c = Creature(label(n)); f(c); return c
ITEMS = {"hood_drop": lambda: make(0, lambda c: hood(c, (0, 0, .30), 1.25)), "hood_worn": lambda: make(2, lambda c: hood(c, (0, -.02, 1.46), .92)), "lantern_drop": lambda: make(0, lambda c: lantern_(c, (0, 0, .62), 2.2)), "lantern_worn": lambda: make(28, lambda c: lantern_(c, (.195, -.07, .76), 1.45))}
def build(out, look=None):
    import os, shutil; from kit import preview; shutil.copy(os.path.join(HERE, "../library/out/model/yf_pet.bin"), os.path.join(out, "toy.dat"))      # the toy in the hand is the toy on the floor
    for n, f in ITEMS.items(): m = f(); m.save(os.path.join(out, n + ".dat")); print("item", n); look and preview(look + "it_" + n + "-%d.png", [([m], None, -30)], size=260, ortho=2.4 if "hood" in n else 1.6, look=(0, 0, 1.6 if n == "hood_worn" else .5), pitch=65, background=(.16, .2, .2), samples=4)
