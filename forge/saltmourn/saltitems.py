"""Osric's three things, on the ground and worn: the bell-hammer, the drowned lantern and his handbell.
Worn models stand in the player's own space, on the labels the game's own weapons (50) and shields (28) move with."""
from saltsea import *
class Label: label = {None: 0, "all": 0}; bones = {}
def label(n): r = Label(); r.label = {"it": n}; return r
def hammer(c, foot, top, s):
    """A beam with the bell on its end, mouth away from the hand."""
    a, b = Vector(foot), Vector(top); d = (b - a).normalized(); c.tube([(a, .024 * s), (a.lerp(b, .4), .027 * s), (b, .034 * s)], 6, W_((6, 2, 24)), bone="it"); [c.tube([(a.lerp(b, t), .036 * s), (a.lerp(b, t + .035), .036 * s)], 6, RUST, bone="it") for t in (.02, .72, .82)]; side = d.cross(Vector((1, 0, 0))).normalized(); m = b - d * .06; bell(c, "it", tuple(m + side * .12 * s), tuple(-side), .46 * s); chain(c, "it", tuple(a.lerp(b, .45) + side * .03), tuple(m - side * .05), RUST, .014 * s, links=9)
def lantern_(c, at, s): x, y, z = at; lamp_in(c, "it", at, s, (31, 6, 78)); weeds(c, "it", [((x + S_(a) * .05 * s, y + C_(a) * .05 * s, z - .11 * s), (S_(a), C_(a), 0)) for a in (20, 140, 260)], .14 * s, .035 * s, 3); crust(c, "it", (), (), .01); cone_at(c, "it", (x + .05 * s, y, z - .20 * s), (1, 0, .2), .02 * s, SHELL)
def hand_bell(c, z, s): lathe(c, "it", (0, 0, z), [(.03 * s, .20 * s), (.09 * s, .17 * s), (.11 * s, .06 * s), (.16 * s, .0)], 10, W_((7, 5, 46)), lining=(7, 4, 18)); c.tube([((0, 0, z + .19 * s), .022 * s), ((0, 0, z + .30 * s), .034 * s), ((0, 0, z + .44 * s), .026 * s)], 7, (5, 3, 20), bone="it"); c.tube([((0, 0, z + .43 * s), .038 * s), ((0, 0, z + .47 * s), .030 * s)], 7, BRASS, bone="it"); c.ball((0, 0, z + .005), .035 * s, IRON, 1, bone="it"); [c.tube([((S_(a) * r, C_(a) * r, z + h), .007 * s) for a in range(0, 361, 36)], 3, (7, 6, 62), bone="it") for r, h in ((.108 * s, .075 * s), (.155 * s, .015 * s))]
def make(n, f): c = Creature(label(n)); f(c); return c
ITEMS = {
    "hammer_drop": lambda: make(0, lambda c: hammer(c, (0, .55, .06), (0, -.42, .06), 1.0)), "hammer_worn": lambda: make(50, lambda c: hammer(c, (-.235, .24, .56), (-.235, -.92, .80), 1.0)),
    "lantern_drop": lambda: make(0, lambda c: lantern_(c, (0, 0, .62), 2.2)), "lantern_worn": lambda: make(28, lambda c: lantern_(c, (.195, -.07, .76), 1.45)), "handbell": lambda: make(0, lambda c: hand_bell(c, .03, 1.6))}
def build(out, look=None):
    import os; from kit import preview
    for n, f in ITEMS.items(): m = f(); m.save(os.path.join(out, n + ".dat")); print("item", n, len(m.tris)); look and preview(look + "it_" + n + "-%d.png", [([m], None, -30)], size=300, ortho=1.6, look=(0, 0, .4), pitch=65, background=(.16, .2, .2), samples=4)
