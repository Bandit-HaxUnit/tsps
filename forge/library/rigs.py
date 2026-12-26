"""Skeletons and their animations, shared by every creature of the same build. Turns are 256 to the circle:
+x leans what stands on the pivot forwards and swings what hangs below it back; +z swings what hangs below to its left (+x)."""
import math
from kit import Rig, keyed, layered, FRAME_MAP_START
S, C, T = math.sin, math.cos, 2 * math.pi
RIGS = {}
def rig(name, plan, **size):
    """A build: its pivots come from `size`, its animations from the plan. Frame maps are numbered in creature order (ids.json)."""
    if name not in RIGS: RIGS[name] = plan(name, **size)
    return RIGS[name]
class Build:
    def __init__(self, name, bones): self.name, self.bones, self.rig = name, bones, None
    def bind(self, number): self.rig = Rig(number, self.bones); return self
    def at(self, bone): return self.bones[bone][1]
def turn(x=0, y=0, z=0): return {"turn": (x, y, z)}
def move(x=0, y=0, z=0): return {"move": (x, y, z)}
def tm(t=(0, 0, 0), m=(0, 0, 0)): return {"turn": t, "move": m}
def loop(cycles, hold, pose): return dict(cycles=cycles, hold=hold, pose=pose, loop=True)
def once(cycles, hold, *keys): return dict(cycles=cycles, hold=hold, pose=keyed(list(keys)), loop=False)

class Biped(Build):
    """People, goblins, ogres. arms: how far the hands reach; swagger: how much the body sways."""
    def __init__(self, name, hip=.76, knee=.40, waist=.84, neck=1.24, shoulder=(.25, 1.13), elbow=(.345, .90), hand=(.40, .68), hips=.10, lean=0.0, heavy=0.0, chin=None):
        self.k = dict(hip=hip, knee=knee, waist=waist, neck=neck, shoulder=shoulder, elbow=elbow, hand=hand, hips=hips, lean=lean); self.heavy = heavy; b = {"root": (None, (0, 0, hip)), "torso": ("root", (0, 0, waist))}
        b["head"] = ("torso", (0, -lean, neck)); b["jaw"] = ("head", (0, -lean - .02, chin or neck + .12)); b["cape"] = ("torso", (0, .10, neck - .06))
        for s, n in ((1, "L"), (-1, "R")):
            b["armU" + n] = ("torso", (s * shoulder[0], -lean * .6, shoulder[1])); b["armL" + n] = ("armU" + n, (s * elbow[0], -lean * .6 + .02, elbow[1])); b["hand" + n] = ("armL" + n, (s * hand[0], -lean * .6 - .03, hand[1]))
            b["legU" + n] = ("root", (s * hips, 0, hip)); b["legL" + n] = ("legU" + n, (s * hips * 1.1, -.01, knee))
            b["hem" + n] = ("root", (0, 0, hip))              # what hangs from the hips over that leg: a robe, a gown, the tails of a coat
        super().__init__(name, b)
    HEM = 12                                                  # how far it goes with the leg
    def hem(self, a): return {"hemL": turn(-self.HEM * S(a)), "hemR": turn(self.HEM * S(a))}
    def hems(self, vertices, labels):
        """The low part of whatever is fixed to the hips goes to the hem of its side; a strip in the middle stays, so the cloth pulls and doesn't tear."""
        if "hemL" not in self.bones or "legUL" not in self.bones: return labels
        root, l, r = (self.rig.label[n] for n in ("root", "hemL", "hemR")); low = -self.k["hip"] * .62 * 128
        return [k if k != root or y < low or abs(x) < 2.5 else l if x > 0 else r for (x, y, _), k in zip(vertices, labels)]
    def anims(self):
        w = self.heavy; hold = 4 if w < .5 else 5; u = self.k["hip"] / .76; slow = 1 + .7 * w
        breathe = lambda t: layered({"torso": turn(1.5 * S(T * t)), "head": turn(-1.2 * S(T * t), 2 * S(T * t)), "armUL": turn(1.5 * S(T * t + .6), 0, 1.5 + S(T * t)), "armUR": turn(1.5 * S(T * t + .3), 0, -1.5 - S(T * t)), "armLL": turn(-4), "armLR": turn(-4), "cape": turn(1.5 * S(T * t - .8)), "root": move(0, .8 * S(T * t))})
        def walk(t):
            a = T * t; s = 17 - 3 * w; out = {"root": tm((2 + 2 * w, 3 * S(a), (1 + 3 * w) * S(a)), (0, -2.2 * u * abs(S(a)) + 1.5, 0)), "torso": turn(2, -6 * S(a)), "head": turn(-2, 3 * S(a)), "cape": turn(9 + 3 * S(2 * a)), **self.hem(a)}
            for n, p in (("L", 0), ("R", math.pi)): out["legU" + n] = turn(-s * S(a + p)); out["legL" + n] = turn(5 + 15 * max(0, C(a + p))); out["armU" + n] = turn(s * .8 * S(a + p), 0, 2 if n == "L" else -2); out["armL" + n] = turn(-9 - 5 * max(0, -S(a + p)))
            return out
        stance = {"legUL": turn(-9), "legLL": turn(8), "legUR": turn(8), "legLR": turn(4)}
        swing = once(44 * slow, 3, (0, {}), (.34, {"torso": turn(-5, 16), "head": turn(3, -10), "armUR": turn(-72, 0, -14), "armLR": turn(-34), "handR": turn(20), "armUL": turn(-16, 0, 6), "root": move(0, 0, 4), **stance}),
            (.52, {"torso": turn(12, -16), "head": turn(-6, 8), "armUR": turn(-30, 0, 14), "armLR": turn(-8), "handR": turn(-22), "armUL": turn(16, 0, 10), "root": move(0, 3, -10), **stance}), (.68, {"torso": turn(10, -20), "head": turn(-5, 8), "armUR": turn(-10, 0, 20), "armLR": turn(-6), "handR": turn(-16), "armUL": turn(18, 0, 10), "root": move(0, 3, -10), **stance}), (1, {}))
        stab = once(40, 3, (0, {}), (.36, {"torso": turn(-3, 22), "head": turn(2, -14), "armUR": turn(30, 0, -8), "armLR": turn(-62), "handR": turn(-30), "armUL": turn(-26, 0, 8), "root": move(0, 0, 5), **stance}), (.52, {"torso": turn(10, -14), "head": turn(-5, 8), "armUR": turn(-52), "armLR": turn(-6), "handR": turn(-64 + 6), "armUL": turn(20, 0, 8), "root": move(0, 4, -14), **stance}), (.66, {"torso": turn(9, -12), "head": turn(-5, 8), "armUR": turn(-50), "armLR": turn(-8), "handR": turn(-60), "armUL": turn(18, 0, 8), "root": move(0, 4, -13), **stance}), (1, {}))
        slam = once(50 * slow, 3, (0, {}), (.4, {"torso": turn(-12), "head": turn(6), "armUR": turn(-104, 0, 8), "armUL": turn(-104, 0, -8), "armLR": turn(-26), "armLL": turn(-26), "root": move(0, -3, 6), **stance}), (.55, {"torso": turn(26), "head": turn(-16), "armUR": turn(-34, 0, 8), "armUL": turn(-34, 0, -8), "armLR": turn(-6), "armLL": turn(-6), "root": move(0, 9, -9), "legUL": turn(-20), "legLL": turn(22), "legUR": turn(-8), "legLR": turn(18)}), (.72, {"torso": turn(27), "head": turn(-16), "armUR": turn(-32, 0, 8), "armUL": turn(-32, 0, -8), "root": move(0, 9, -9), "legUL": turn(-20), "legLL": turn(22), "legUR": turn(-8), "legLR": turn(18)}), (1, {}))
        cast = once(48, 3, (0, {}), (.36, {"torso": turn(-7), "head": turn(4), "armUR": turn(-26, 0, -30), "armLR": turn(-56), "armUL": turn(-26, 0, 30), "armLL": turn(-56), "root": move(0, 2, 3)}), (.54, {"torso": turn(9), "head": turn(-6), "armUR": turn(-66, 0, 8), "armLR": turn(-8), "armUL": turn(-66, 0, -8), "armLL": turn(-8), "root": move(0, 1, -7), **stance}), (.74, {"torso": turn(8), "head": turn(-6), "armUR": turn(-68, 0, 6), "armLR": turn(-8), "armUL": turn(-68, 0, -6), "armLL": turn(-8), "root": move(0, 1, -7), **stance}), (1, {}))
        shoot = once(46, 3, (0, {}), (.3, {"torso": turn(0, 26), "head": turn(0, -24), "armUL": turn(-64, 0, 0), "armLL": turn(0), "armUR": turn(-58, 0, 10), "armLR": turn(-30), **stance}), (.55, {"torso": turn(-2, 34), "head": turn(0, -32), "armUL": turn(-65), "armUR": turn(-52, 0, -26), "armLR": turn(-88), **stance}), (.62, {"torso": turn(-1, 32), "head": turn(0, -30), "armUL": turn(-62), "armUR": turn(-40, 0, -34), "armLR": turn(-70), **stance}), (.8, {"torso": turn(0, 26), "head": turn(0, -24), "armUL": turn(-60), "armUR": turn(-26, 0, -20), "armLR": turn(-40), **stance}), (1, {}))
        invoke = once(57, 3, (0, {}), (.40, {"torso": turn(-8), "head": turn(-8), "armUR": turn(-62, 0, -10), "armLR": turn(-30), "handR": turn(98, 0, 10), "armUL": turn(-58, 0, 22), "armLL": turn(-34), "root": move(0, -3, 4), **stance}), (.52, {"torso": turn(8), "head": turn(8), "armUR": turn(-30, 0, -4), "armLR": turn(-12), "handR": turn(34, 0, 4), "armUL": turn(-74, 0, 4), "armLL": turn(-6), "root": move(0, 5, -7), "legUL": turn(-16), "legLL": turn(18), "legUR": turn(-2), "legLR": turn(12)}), (.74, {"torso": turn(9), "head": turn(9), "armUR": turn(-30, 0, -4), "armLR": turn(-12), "handR": turn(33, 0, 4), "armUL": turn(-72, 0, 4), "armLL": turn(-6), "root": move(0, 5, -7), "legUL": turn(-16), "legLL": turn(18), "legUR": turn(-2), "legLR": turn(12)}), (1, {}))
        block = once(24, 3, (0, {}), (.4, {"torso": turn(-9, -8), "head": turn(8, 4), "armUL": turn(-44, 0, -10), "armLL": turn(-46), "armUR": turn(-14, 0, -8), "armLR": turn(-30), "root": move(0, 3, 6), "legUL": turn(-8), "legLL": turn(12), "legUR": turn(6), "legLR": turn(8)}), (1, {}))
        h = self.k["hip"] * 128
        fall = {"root": tm((-60, 0, 5), (0, h - 17 - 8 * w, 22)), "torso": turn(-4), "head": turn(-6, 14), "armUL": turn(10, 0, 26), "armUR": turn(8, 0, -30), "armLL": turn(-10), "armLR": turn(-6), "legUL": turn(4, 0, 6), "legUR": turn(-10, 0, -4), "legLR": turn(16), "handR": turn(0, 0, -10)}
        death = once(66, 3, (0, {}), (.22, {"torso": turn(-10, 8), "head": turn(-12), "armUL": turn(-30, 0, 14), "armUR": turn(-20, 0, -18), "root": move(0, 5, 5), "legUL": turn(-10), "legLL": turn(16), "legUR": turn(-10), "legLR": turn(20)}), (.6, {**fall, "root": tm((-56, 0, 5), (0, h - 26, 20))}), (.7, fall), (1, fall))
        still = loop(96, 96, lambda t: {"head": turn(-3), "armUL": turn(-30, 0, 16), "armLL": turn(-40), "armUR": turn(-8, 0, -12), "armLR": turn(-14)})     # one frame: caught in the middle of a word
        return dict(still=still, idle=loop(96, 6, breathe), walk=loop(60 * slow, hold, walk), swing=swing, stab=stab, slam=slam, cast=cast, invoke=invoke, shoot=shoot, block=block, death=death)

class Quad(Build):
    """Four legs: cattle, wolves, boars, toads. front/back: leg pivots (x, y, z); neck and head pivots (y, z); tail (y, z) root and middle."""
    def __init__(self, name, front=(.16, -.36, .62), back=(.16, .40, .64), knees=(.32, .34), hock=.05, spine=.80, neck=(-.48, .86), head=(-.72, .98), jaw=(-.80, .92), tail=((.58, .82), (.66, .60)), heavy=0.0, stride=20, hop=False):
        self.heavy, self.stride, self.hop, self.z = heavy, stride, hop, spine; b = {"root": (None, (0, 0, spine)), "chest": ("root", (0, front[1] * .4, spine)), "rump": ("root", (0, back[1] * .5, spine)), "neck": ("chest", (0, *neck)), "head": ("neck", (0, *head)), "jaw": ("head", (0, *jaw)), "tail": ("rump", (0, *tail[0])), "tail2": ("tail", (0, *tail[1]))}
        for s, n in ((1, "L"), (-1, "R")):
            b["ear" + n] = ("head", (s * .10, head[0] + .03, head[1] + .10))
            b["foreU" + n] = ("chest", (s * front[0], front[1], front[2])); b["foreL" + n] = ("foreU" + n, (s * front[0], front[1], knees[0])); b["hindU" + n] = ("rump", (s * back[0], back[1], back[2])); b["hindL" + n] = ("hindU" + n, (s * back[0], back[1] + hock, knees[1]))
        super().__init__(name, b)
    def anims(self):
        w, s = self.heavy, self.stride; slow = 1 + .5 * w; z = self.z * 128
        flick = lambda t, at, d: S(math.pi * min(1, max(0, (t - at) / d)))
        idle = lambda t: {"root": move(0, .8 * S(T * t)), "neck": turn(3 * S(T * t), 4 * S(T * t + 1)), "head": turn(-2 * S(T * t), 3 * S(T * t + .7)), "tail": turn(3 * S(T * t), 0, 9 * S(2 * T * t)), "tail2": turn(0, 0, 11 * S(2 * T * t - .9)), "earL": turn(0, 0, 14 * flick(t, .55, .12)), "earR": turn(0, 0, -14 * flick(t, .2, .12)), "chest": turn(.8 * S(T * t))}
        if self.hop:
            def walk(t):
                up = max(0, S(math.pi * min(1, max(0, (t - .22) / .5)))); crouch = max(0, S(math.pi * min(1, t / .26))) + max(0, S(math.pi * min(1, max(0, (t - .7) / .3)))); stretch = up
                out = {"root": tm((-7 * up + 5 * max(0, t - .5) * up, 0, 0), (0, -z * .5 * up + 3 * crouch, 0)), "head": turn(3 * crouch), "neck": turn(-3 * up)}
                for n in "LR": out["hindU" + n] = turn(30 * stretch - 4 * crouch); out["hindL" + n] = turn(-26 * stretch); out["foreU" + n] = turn(-26 * stretch); out["foreL" + n] = turn(18 * stretch)
                return out
        else:
            def walk(t):
                a = T * t; out = {"root": tm((0, 0, 1.6 * S(a)), (0, -1.4 * abs(S(a)) + 1, 0)), "chest": turn(0, 2.5 * S(a)), "rump": turn(0, -2.5 * S(a)), "neck": turn(3 * S(2 * a)), "head": turn(-2 * S(2 * a - .5)), "tail": turn(4, 0, 8 * S(a)), "tail2": turn(0, 0, 9 * S(a - .8)), "earL": turn(2 * S(2 * a)), "earR": turn(2 * S(2 * a))}
                for n, p in (("foreUL", 0), ("hindUR", .35), ("foreUR", math.pi), ("hindUL", math.pi + .35)):
                    out[n] = turn(-s * S(a + p)); lift = max(0, C(a + p)); out[n.replace("U", "L", 1)] = turn((24 if n[0] == "f" else -4) * lift + (0 if n[0] == "f" else 12 * lift))
                return out
        push = {"hindUL": turn(12), "hindUR": turn(8), "hindLL": turn(-6), "hindLR": turn(-6)}
        bite = once(36, 3, (0, {}), (.34, {"root": move(0, 5, 8), "neck": turn(-14), "head": turn(-8), "jaw": turn(26), "foreUL": turn(-6), "foreUR": turn(-6), "hindUL": turn(-8), "hindUR": turn(-8)}), (.52, {"root": move(0, -3, -20), "chest": turn(4), "neck": turn(14), "head": turn(2), "jaw": turn(28), "foreUL": turn(-20), "foreUR": turn(-14), **push}), (.62, {"root": move(0, -2, -19), "neck": turn(12), "head": turn(4), "jaw": turn(0), "foreUL": turn(-20), "foreUR": turn(-14), **push}), (1, {}))
        ram = once(42 * slow, 3, (0, {}), (.38, {"root": move(0, 3, 10), "neck": turn(20), "head": turn(20), "foreUL": turn(8), "foreUR": turn(8), "hindUL": turn(-10), "hindUR": turn(-10), "tail": turn(-30)}), (.54, {"root": move(0, -2, -24), "chest": turn(-2), "neck": turn(8), "head": turn(6), "foreUL": turn(-26), "foreUR": turn(-20), "tail": turn(-24), **push}), (.66, {"root": tm((-4, 0, 0), (0, -5, -22)), "neck": turn(-16), "head": turn(-10), "foreUL": turn(-20), "foreUR": turn(-16), "tail": turn(-10), **push}), (1, {}))
        rear = once(52 * slow, 3, (0, {}), (.4, {"root": tm((-24, 0, 0), (0, -14, 6)), "neck": turn(6), "head": turn(8), "jaw": turn(18), "foreUL": turn(-34), "foreLL": turn(46), "foreUR": turn(-24), "foreLR": turn(50), "hindUL": turn(22), "hindUR": turn(22)}), (.58, {"root": tm((4, 0, 0), (0, 5, -12)), "neck": turn(6), "head": turn(-4), "foreUL": turn(-10), "foreUR": turn(-6), "hindUL": turn(-4), "hindUR": turn(-4)}), (.7, {"root": tm((3, 0, 0), (0, 4, -11)), "neck": turn(5), "foreUL": turn(-8), "foreUR": turn(-5), "hindUL": turn(-3), "hindUR": turn(-3)}), (1, {}))
        block = once(24, 3, (0, {}), (.4, {"root": move(0, 3, 9), "neck": turn(-8, 12), "head": turn(-4, 8), "jaw": turn(12), "foreUL": turn(-9), "foreUR": turn(-9), "hindUL": turn(-9), "hindUR": turn(-9), "earL": turn(14), "earR": turn(14), "tail": turn(12)}), (1, {}))
        down = {"root": tm((0, 0, 58), (0, z * .62, 0)), "neck": turn(6, 0, 6), "head": turn(-4, 0, 5), "jaw": turn(8), "foreUL": turn(-14, 0, -4), "foreUR": turn(8, 0, 6), "foreLL": turn(16), "foreLR": turn(20), "hindUL": turn(12, 0, -4), "hindUR": turn(-6, 0, 6), "tail": turn(0, 0, 8)}
        death = once(63, 3, (0, {}), (.25, {"root": move(0, 9, 0), "neck": turn(-12, 10), "head": turn(-8), "jaw": turn(22), "foreUL": turn(-24), "foreLL": turn(46), "foreUR": turn(-18), "foreLR": turn(40)}), (.62, {**down, "root": tm((0, 0, 62), (0, z * .58, 0))}), (.72, down), (1, down))
        return dict(idle=loop(108, 6, idle), walk=loop((54 if not self.hop else 48) * slow, 4 if not self.hop else 3, walk), bite=bite, ram=ram, rear=rear, block=block, death=death)

class Bird(Build):
    """Two legs, two wings: hens, crows, gryphon-like things. The body lies along y."""
    def __init__(self, name, hip=(.07, .02, .24), knee=.13, body=.32, neck=(-.12, .40), head=(-.17, .56), beak=(-.24, .57), wing=(.11, -.03, .40), tail=(.18, .38), size=1.0):
        self.size, self.z = size, body; b = {"root": (None, (0, 0, body)), "neck": ("root", (0, *neck)), "head": ("neck", (0, *head)), "jaw": ("head", (0, *beak)), "tail": ("root", (0, *tail))}
        for s, n in ((1, "L"), (-1, "R")): b["wing" + n] = ("root", (s * wing[0], wing[1], wing[2])); b["tip" + n] = ("wing" + n, (s * wing[0] * 1.3, wing[1] + .14 * size, wing[2])); b["legU" + n] = ("root", (s * hip[0], hip[1], hip[2])); b["legL" + n] = ("legU" + n, (s * hip[0], hip[1] + .01, knee))
        super().__init__(name, b)
    def anims(self):
        k = self.size; z = self.z * 128
        def idle(t):
            peck = S(math.pi * min(1, max(0, (t - .45) / .35))) ** 2; dip = S(3 * T * t) * 3 * peck
            return {"root": tm((22 * peck, 0, 0), (0, 0, 0)), "neck": turn(16 * peck, 9 * S(T * t) * (1 - peck)), "head": turn(12 * peck + dip, 12 * S(T * t + .5) * (1 - peck)), "tail": turn(-6 * peck), "legUL": turn(-22 * peck), "legUR": turn(-22 * peck), "wingL": turn(0, 0, 2 * S(2 * T * t)), "wingR": turn(0, 0, -2 * S(2 * T * t))}
        def walk(t):
            a = T * t; out = {"root": tm((0, 0, 3 * S(a)), (0, -1.5 * k * abs(S(a)), 0)), "neck": tm((5 * S(2 * a), 0, 0), (0, 0, 3 * k * S(2 * a))), "head": tm((-5 * S(2 * a), 0, 0)), "tail": turn(0, 5 * S(a))}
            for n, p in (("L", 0), ("R", math.pi)): out["legU" + n] = turn(-24 * S(a + p)); out["legL" + n] = turn(26 * max(0, C(a + p)))
            return out
        flap = lambda d: {"wingL": turn(0, 0, 0 + d), "wingR": turn(0, 0, -d), "tipL": turn(0, 0, d * .5), "tipR": turn(0, 0, -d * .5)}
        peck = once(33, 3, (0, {}), (.3, {"root": tm((-12, 0, 0), (0, -4 * k, 5 * k)), "neck": turn(-14), "head": turn(6), "jaw": turn(16), "legUL": turn(12), "legUR": turn(12), **flap(58)}), (.52, {"root": tm((16, 0, 0), (0, -3 * k, -12 * k)), "neck": turn(20), "head": turn(-4), "legUL": turn(-30), "legUR": turn(-26), **flap(20)}), (.64, {"root": tm((15, 0, 0), (0, 0, -10 * k)), "neck": turn(20), "head": turn(-2), "legUL": turn(-20), "legUR": turn(-16), **flap(34)}), (1, {}))
        block = once(24, 3, (0, {}), (.4, {"root": tm((-10, 0, 0), (0, -5 * k, 6 * k)), "neck": turn(-8), "jaw": turn(14), "legUL": turn(10), "legUR": turn(10), **flap(66)}), (1, {}))
        down = {"root": tm((0, 0, 60), (0, z * .72, 0)), "neck": turn(-10, 0, 8), "head": turn(-10), "legUL": turn(-20), "legUR": turn(-8), "legLL": turn(24), "legLR": turn(30), "wingL": turn(0, 0, 8), "wingR": turn(0, 0, -26)}
        death = once(54, 3, (0, {}), (.25, {"root": move(0, -8 * k, 0), "neck": turn(-16), "jaw": turn(18), **flap(70)}), (.6, {**down, **{"wingL": turn(0, 0, 40)}}), (.72, down), (1, down))
        return dict(idle=loop(120, 5, idle), walk=loop(36, 3, walk), peck=peck, block=block, death=death)
