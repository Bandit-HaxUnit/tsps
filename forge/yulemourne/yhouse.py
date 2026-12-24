"""Yulemourne's houses: black logs under deep snow, warm windows, and what is left of them at midnight (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their tile
and look the same from both sides. The building blocks (box, beam, courses) are Harrowfield's. A piece made with `lit` comes
twice: as the village shows itself, and as `<name>_dark`, how it is.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, "../harrowfield"), os.path.join(HERE, ".."), os.path.join(HERE, "../library")]
import pieces as base
from pieces import *
PIECES = base.PIECES; PIECES.clear(); base.MOSS = MOSS = (37, 1, 60)                         # Harrowfield's own stay in Harrowfield; no moss, but frost
LOG, LOG2, BARK, GREYW = (5, 2, 17), (5, 2, 23), (6, 1, 13), (7, 1, 34); SNOW, SHADE, ICE, FROST = (37, 1, 100), (37, 2, 78), (35, 3, 82), (36, 2, 62)
ROCK, ROCK2, LEAD = (38, 1, 32), (38, 1, 42), (38, 1, 24); RED, DRED, GREEN_, GOLD_ = (1, 6, 28), (0, 5, 18), (18, 4, 18), (7, 5, 48); LIT, FLAME, EMBER = (7, 6, 86), (6, 7, 92), (3, 7, 44); BLACK, BONE, BLOOD = (38, 2, 7), (8, 1, 70), (0, 6, 20); ROPE = (7, 2, 40)
P1, P2, P3 = (19, 4, 15), (18, 4, 20), (20, 3, 12)
WALL = 2.15
W = lambda col, k=6: worn(col, k)
snowy = lambda col, t=.45, d=0: lambda n, p: tone(SNOW if n.z > .75 else SHADE, round(grain(p, .4) * 4) + d) if n.z > t else tone(col, round(grain(p) * 6))
white = lambda n, p: tone(SNOW if n.z > .55 else SHADE if n.z > -.1 else FROST, round(grain(p, .3) * 3))
def lit(name, **k):
    """Two pieces from f(dark): the pretty one, and the real one."""
    dim = k.pop("dim", {})
    def add(f): piece(name, twin=name + "_dark", **k)(lambda: f(False)); piece(name + "_dark", **{**k, **dim})(lambda: f(True)); return f
    return add
def cap(c, x, y, z, w, d, h=.14, seed=1, turn=0, n=9):
    """A cushion of snow on something flat."""
    r = random.Random(seed); m = rotation((0, 0, turn)); pts = []
    for k in range(n): a = 2 * math.pi * k / n; q = r.uniform(.92, 1.08); u, v = (math.copysign(abs(f) ** .6, f) for f in (math.cos(a), math.sin(a))); pts += [(u * w / 2 * q, v * d / 2 * q, 0), (u * w / 2 * q * 1.02, v * d / 2 * q * 1.02, h * .45), (u * w * .33, v * d * .33, h * r.uniform(.85, 1.1))]
    c.hull([tuple(m @ A(*p) + A(x, y, z)) for p in pts], white, flat=False)
def icicles(c, a, b, n, long=.4, seed=1, r=.028):
    g = random.Random(seed); a, b = A(*a), A(*b)
    for k in range(n): p = a + (b - a) * ((k + g.uniform(.1, .9)) / n); l = long * g.uniform(.3, 1.15); c.tube([(tuple(p), r * (.7 + l)), (tuple(p + A(0, 0, -l)), 0)], 4, tone(ICE, g.uniform(-8, 10)), flat=False)
def drift(c, x, y, w, d, h, seed=1): r = random.Random(seed); c.hull([(x + math.cos(a) * w / 2 * f * r.uniform(.9, 1.1), y + math.sin(a) * d / 2 * f * r.uniform(.9, 1.1), z) for a in np.linspace(0, 5.6, 9) for f, z in ((1, -.05), (.72, h * .6), (.3, h))], white, flat=False)
def panes(c, x, y0, y1, z0, z1, n=2, m=3, dark=False, frame=GREYW):
    box(c, (x - .02, y0, z0), (x + .02, y1, z1), (36, 3, 6) if dark else (lambda n_, p: tone(LIT, -12 if (p.z * 7 + p.y * 5) % 2 < .8 else 0)))
    [beam(c, (x, y0 + (y1 - y0) * k / n, z0), (x, y0 + (y1 - y0) * k / n + .001, z1), .035, frame, .09) for k in range(1, n)]; [beam(c, (x, y0, z0 + (z1 - z0) * k / m), (x, y1, z0 + (z1 - z0) * k / m), .035, frame, .09) for k in range(1, m)]
def boards(c, x, y0, y1, z0, z1, seed=1):
    """Nailed over a window from both sides, and something has been at them."""
    r = random.Random(seed)
    for s in (-1, 1):
        for k in range(3): z = z0 + (z1 - z0) * (k + .5) / 3 + r.uniform(-.05, .05); t = r.uniform(-.09, .09); c.hull([(x + s * e, y, z + q + (t if y > 0 else -t)) for e in (.06, .11) for y in (y0 - .10, y1 + .10) for q in (-.07, .07)], tone(GREYW, r.uniform(-14, 0)), flat=True)
        [c.hull([(x + s * .125, y + e, z) for e, z in ((0, z1 - .05), (.03, z1 - .08), (-.12, z0 + .1), (-.10, z0 + .08))] + [(x + s * .10, y - .05, (z0 + z1) / 2)], (1, 5, 14)) for y in (-.06, .02, .10)]
def wreath(c, at, r=.2, dark=False, out=(0, -1, 0)):
    p = A(*at); o = A(*out); s = A(-o[1], o[0], 0) if abs(o[2]) < .5 else A(1, 0, 0)
    for k in range(12): a = 30 * k; q = p + s * S_(a) * r + A(0, 0, C_(a) * r); t = s * C_(a) + A(0, 0, -S_(a)); lock(c, None, tuple(q), tuple(o), r * .8, r * .45, tone(P2 if not dark else GREYW, 6 * (k % 2) - (0 if not dark else 14)), fall=tuple(t + (s * S_(a) + A(0, 0, C_(a))) * (.5 if k % 2 else -.2)), lift=.35, back=True)
    if not dark: [c.ball(tuple(p + s * S_(a) * r + A(0, 0, C_(a) * r) + o * .06), r * .14, (0, 7, 38), 1) for a in (20, 95, 170, 250, 320)]; [lock(c, None, tuple(p + A(0, 0, -r) + o * .05), tuple(o), r * 1.1, r * .4, RED, fall=(k * .4 * s[0], k * .4 * s[1], -1), back=True) for k in (-1, 1)]
    else: skull(c, None, tuple(p + A(0, 0, -r * .2) + o * .05), r * .42, BONE, tuple(o))

# ---------------------------------------------------------------- walls
def logs(c, x, y0, y1, z0, z1, r=.155, seed=1, col=LOG):
    g = random.Random(seed); z = z0 + r * .8; k = 0
    while z < z1: q = g.uniform(-.012, .012); c.tube([((x + q, y0, z), r), ((x - q, y1, z), r * .97)], 7, (lambda t, z=z: lambda n, p: tone(col if abs(n.y) < .8 else (6, 3, 40), t + round(grain(p, 1.5) * 4) + (5 if n.z > .5 else 0)))(g.uniform(-4, 5)), flat=False); z += r * 1.72; k += 1
def logwall(kind, dark=False, seed=1):
    c = new(seed); x = -.5; door, win = kind == "door", kind.startswith("window")
    stones(c, -.5, -.44 if door else .5, 0, .34, x, .15, ROCK, .34, seed); door and stones(c, .44, .5, 0, .34, x, .15, ROCK, .34, seed)
    if door: [logs(c, x, a, b, .3, 1.8, seed=seed) for a, b in ((-.5, -.42), (.42, .5))]; logs(c, x, -.5, .5, 1.82, WALL, seed=seed)
    elif win: logs(c, x, -.5, .5, .3, .80, seed=seed); [logs(c, x, a, b, .82, 1.62, seed=seed) for a, b in ((-.5, -.30), (.30, .5))]; logs(c, x, -.5, .5, 1.66, WALL, seed=seed)
    else: logs(c, x, -.5, .5, .3, WALL, seed=seed)
    if kind == "post": beam(c, (x, -.5, 0), (x, -.5, WALL), .30, W(LOG2, 5)); [c.hull([(x + a, -.5 + b, z) for a, b, z in ((-.17, -.17, h), (.17, -.17, h), (.17, .17, h), (-.17, .17, h), (0, 0, h + .10), (0, 0, h - .10))], W(RED if not dark else GREYW)) for h in (.55, 1.65)]
    if kind == "plain": [beam(c, (x + s * .15, .12, .55), (x + s * .15, .12, 1.95), .05, W(GREYW)) for s in (-1, 1)]
    if win:
        panes(c, x, -.27, .27, .86, 1.58, dark=dark); [beam(c, (x, s * .30, .78), (x, s * .30, 1.68), .09, W(LOG2), .36) for s in (-1, 1)]; [beam(c, (x, -.36, z), (x, .36, z), .09, W(LOG2), .38) for z in (.82, 1.64)]
        if dark: boards(c, x, -.27, .27, .86, 1.58, seed)
        for s in (-1, 1):
            for t in (-1, 1): z = 0 if not dark or s * t > 0 else -.12; box(c, (x + t * .19 - .025, .34 if s > 0 else -.56, .84 + z), (x + t * .19 + .025, .56 if s > 0 else -.34, 1.62 + z), tone(RED if not dark else GREYW, c.rng.uniform(-3, 3) - (0 if not dark else 14)), turn=0 if not dark else 7 * t * s); not dark and c.hull([(x + t * .225, s * .45 + a, 1.25 + b) for a, b in ((0, -.09), (.07, .02), (.035, .07), (0, .04), (-.035, .07), (-.07, .02))] + [(x + t * .20, s * .45, 1.25)], GOLD_)
        [cap(c, x + s * .22, 0, .84, .20, .66, .09, seed + s) for s in (-1, 1)]; [icicles(c, (x + s * .30, -.3, .84), (x + s * .30, .3, .84), 4, .22, seed + s) for s in (-1, 1)]
        if kind == "window2": [candle(c, None, (x + s * .20, y, .90), .13, .03, not dark) for s in (-1, 1) for y in (-.12, .12)]
    if door:
        [beam(c, (x, s * .45, 0), (x, s * .45, 1.86), .12, W(LOG2), .36) for s in (-1, 1)]; beam(c, (x, -.52, 1.86), (x, .52, 1.86), .14, W(RED if not dark else GREYW), .40)
        for k in range(4): box(c, (x + .06 + .185 * k, .37, .04), (x + .235 + .185 * k, .42, 1.76), tone(RED if not dark else LOG2, c.rng.uniform(-4, 4)))
        [box(c, (x + .05, .355, z), (x + .76, .435, z + .06), IRON) for z in (.35, 1.45)]; wreath(c, (x + .42, .33, 1.12), .17, dark); wreath(c, (x + .42, .46, 1.12), .17, dark, (0, 1, 0)); box(c, (x - .32, -.42, -.05), (x + .26, .42, .06), snowy(ROCK2, .5), rough=.012)
        if dark: [box(c, (x + .12 + .05 * k, .345, .62), (x + .135 + .05 * k, .37, .84), (1, 5, 14)) for k in range(9)]
    return c
for k_, s_ in (("plain", 5), ("plain2", 6), ("post", 7)): piece("log_" + k_, shape=0, low=False)(lambda k=k_, s=s_: logwall(k, False, s))
for k_, s_ in (("window", 9), ("window2", 11)): lit("log_" + k_, shape=0, low=False)(lambda dark, k=k_, s=s_: logwall(k, dark, s))
lit("log_door", shape=0, clip=0, low=False)(lambda dark: logwall("door", dark, 8))
def stonewall(kind, dark=False, seed=1, h=2.3, col=ROCK):
    c = new(seed); x = -.5; r = c.rng; hole = {"door": lambda y, z: abs(y) < .43 and z < 1.60 + .3 * (1 - abs(y) / .43), "window": lambda y, z: abs(y) < .24 and .70 < z < 1.55 + .45 * (1 - abs(y) / .24)}.get(kind); stones(c, -.5, .5, 0, h, x, .16, col, .36, seed, 7, hole)
    if kind == "window": [panes(c, x + s * .165, -.24, .24, .70, 1.95, 3, 5, dark, LEAD) for s in (-1, 1)]; [c.hull([(x + e, s * y, z) for e in (-.19, .19) for y, z in ((.24, .68), (.36, .68), (.24, 1.52), (.36, 1.56), (0, 1.96), (0, 2.12))], tone(ROCK2, r.uniform(-4, 6)), flat=True) if False else [box(c, (x - .19, s * .29 - .06, .68 + .22 * k), (x + .19, s * .29 + .06, .88 + .22 * k), tone(ROCK2, r.uniform(-6, 6)), rough=.01) for k in range(4)] for s in (-1, 1)]; [c.hull([(x + e, s * a, z) for e in (-.19, .19) for a, z in ((.35, 1.55), (.23, 1.55), (0, 1.98), (0, 2.14))], tone(ROCK2, 2 * s), flat=True) for s in (-1, 1)]; box(c, (x - .24, -.34, .58), (x + .24, .34, .70), W(ROCK2)); [cap(c, x + s * .20, 0, .70, .14, .6, .07, seed + s) for s in (-1, 1)]; [icicles(c, (x + s * .24, -.3, .60), (x + s * .24, .3, .60), 4, .22, seed + s) for s in (-1, 1)]
    if kind == "door":
        [box(c, (x - .20, s * .48 - .06, .30 * k), (x + .20, s * .48 + .05, .28 + .30 * k), tone(ROCK2, r.uniform(-7, 6)), rough=.01) for s in (-1, 1) for k in range(6)]; [c.hull([(x + e, s * a, z) for e in (-.20, .20) for a, z in ((.52, 1.62), (.41, 1.62), (0, 1.92), (0, 2.10))], tone(ROCK2, 3 * s), flat=True) for s in (-1, 1)]; [box(c, (x + .06 + .185 * k, .37, .04), (x + .235 + .185 * k, .42, 1.62), tone(LOG2, r.uniform(-4, 4))) for k in range(4)]; [box(c, (x + .05, .355, z), (x + .76, .435, z + .06), IRON) for z in (.35, 1.3)]; box(c, (x - .32, -.42, -.05), (x + .26, .42, .06), snowy(ROCK2, .5), rough=.012); wreath(c, (x + .42, .33, 1.05), .17, dark)
    box(c, (x - .20, -.51, h - .10), (x + .20, .51, h), snowy(ROCK2, .5)); return c
piece("stone_plain", shape=0, low=False)(lambda: stonewall("plain", False, 15)); piece("stone_plain2", shape=0, low=False)(lambda: stonewall("plain", False, 16)); lit("stone_door", shape=0, clip=0, low=False)(lambda d: stonewall("door", d, 17)); lit("stone_window", shape=0, low=False)(lambda d: stonewall("window", d, 18))
def barn(kind, seed=1):
    c = new(seed); x = -.5; r = c.rng; y = -.5
    while y < .49:
        w = r.uniform(.13, .2); w = .5 - y if .5 - y - w < .08 else w; low = 1.85 if kind == "door" and abs(y + w / 2) < .44 else .95 if kind == "half" else r.uniform(0, .08); top = WALL - r.uniform(0, .04) if kind != "half" else .92
        box(c, (x - .04, y + .006, 0 if kind == "half" else low), (x + .04, y + w - .006, top), tone(LOG2 if r.random() > .2 else GREYW, r.uniform(-6, 6))); y += w
    for z in {"door": (1.95,), "half": (.80, 2.05), "plain": (.35, 1.55)}[kind]: beam(c, (x, -.5, z), (x, .5, z), .11, W(LOG), .18)
    [beam(c, (x, s * .5, 0), (x, s * .5, WALL), .17, W(LOG)) for s in (-1, 1)]; kind == "half" and cap(c, x, 0, .92, .16, .95, .08, seed); return c
for k_ in ("plain", "door", "half"): piece("barn_" + k_, shape=0, clip={"plain": 2, "door": 0, "half": 1}[k_], low=False)(lambda k=k_: barn(k, 20 + len(k)))
@piece("fence", shape=0, clip=1)
def fence(): c = new(25); x = -.5; [beam(c, (x, y, -.3), (x, y, .82), .13, W(LOG2)) for y in (-.46, .04)]; [beam(c, (x + .02, -.52, z), (x - .02, .52, z + .03), .09, W(GREYW, 8), .06) for z in (.30, .60)]; [cap(c, x, y, .80, .2, .2, .12, 3 + int(y * 9)) for y in (-.46, .04)]; cap(c, x, .28, .67, .10, .40, .06, 5); return c
@piece("railing", shape=0, clip=1)
def railing(): c = new(26); x = -.5; stones(c, -.5, .5, -.6, .50, x, .17, ROCK, .30, 26); cap(c, x, 0, .48, .46, 1.02, .17, 27); return c

# ---------------------------------------------------------------- roofs
def turned(c):
    for part in c.parts:
        for v in part[1].verts: v.co = Vector((-v.co.y, v.co.x, v.co.z))
    return c
def finial(c, x, z, s, dark=False, big=1.0):
    """Two carved beasts crossing over a gable's top."""
    for k in (-1, 1): p = lambda y, q: (x + s * .10, k * y * big, z + q * big); c.tube([(p(-.30, -.42), .075), (p(.10, .12), .075), (p(.30, .46), .07), (p(.34, .70), .06), (p(.50, .78), .055), (p(.66, .66), .025)], 5, W(RED if not dark else LOG, 5), flat=False); c.tube([(p(.33, .72), .04), (p(.22, .96), 0)], 4, W(LOG2)); c.ball(p(.44, .78), .03, GOLD_ if not dark else EMBER, 1)
def snowroof(c, w, d, rise, base_=WALL, over=.42, seed=1, patch=.18, at=(0, 0), thick=.17):
    z, L, half = courses(c, w, d, rise, .40, .52, LOG, .05, seed, over=over, sag=.10, base=base_, ragged=.05); r = random.Random(seed + 7); n = max(4, round(2 * L / .62)); cuts = [-L - .05 + (2 * L + .10) * k / n for k in range(n + 1)]
    for s in (-1, 1):
        t = [r.uniform(.03, patch) for _ in range(n + 1)]; h = [thick * r.uniform(.7, 1.35) for _ in range(n + 1)]
        for k in range(n):
            pts = [];
            for q, x in ((k, cuts[k] - .01), (k + 1, cuts[k + 1] + .01)): pts += [(x, s * half * (1 - t[q]), z(x, t[q]) + .03), (x, s * half * (1 - t[q] - .03), z(x, t[q]) + .06 + h[q]), (x, s * half * .5, z(x, .5) + .03), (x, s * half * .5, z(x, .5) + .05 + h[q] * 1.15), (x, 0, z(x, 1) - .05), (x, 0, z(x, 1) + .14 + h[q])]
            c.hull(pts, white, flat=False)
        icicles(c, (-L + .1, s * half * .985, z(0, 0) + .06), (L - .1, s * half * .985, z(0, 0) + .06), round(L * 4.4), .42, seed + s)
    return z, L, half
def roof(w, d, turn=False, rise=None, smoke=None, seed=1, dark=False, attic=True):
    c = new(seed); rise = rise or d * .66; z, L, half = snowroof(c, w, d, rise, seed=seed)
    for s in (-1, 1):
        x = s * w / 2; c.hull([(x + e, y, q) for e in (-.05, .05) for y, q in ((-d / 2, WALL - .03), (d / 2, WALL - .03), (0, WALL + rise - .05))], lambda n, p: tone(LOG2, 7 * (int(p.y * 5 + 40) % 2) - 4 + round(grain(p) * 3)), flat=True); [beam(c, (s * (L + .02), k * (half + .02), z(0, 0) - .02), (s * (L + .02), 0, z(L, 1) + .02), .10, W(RED if not dark else LOG2), .24) for k in (-1, 1)]; beam(c, (x + s * .05, -d / 2, WALL), (x + s * .05, d / 2, WALL), .16, W(LOG)); finial(c, s * L, z(L, 1), s, dark)
        if attic: y0 = WALL + rise * .34; c.tube([((x + s * .04, 0, y0), .30), ((x + s * .10, 0, y0), .28)], 9, W(LOG), flat=True); c.tube([((x + s * .09, 0, y0), .22), ((x + s * .115, 0, y0), .21)], 9, LIT if not dark else (0, 6, 16), flat=True); [beam(c, (x + s * .125, a[0], y0 + a[1]), (x + s * .125, -a[0], y0 - a[1]), .035, LOG) for a in ((.21, 0), (.001, .21))]
    if smoke:
        x, y = smoke; chimney(c, x, y, WALL + rise + .55, seed=seed); cap(c, x, y, WALL + rise + .64, .80, .80, .12, seed); top = WALL + rise + 1.0
        if not dark: [c.ball((x + .10 * k * k * .5, y, top + .30 * k), .13 + .055 * k, tone((36, 1, 74), -5 * k), 1, alpha=70 + 28 * k) for k in range(5)]
    return turned(c) if turn else c
def roofing(name, w, d, turn=False, **k): lit(name, size=(d, w) if turn else (w, d), clip=0, up=UP, plane=1, low=False)(lambda dark: roof(w, d, turn=turn, dark=dark, **k))
roofing("roof_a", 7, 6, smoke=(2.0, 1.2), seed=51); roofing("roof_b", 6, 5, smoke=(-1.6, .9), seed=52); roofing("roof_c", 7, 6, turn=True, seed=53, smoke=(1.8, -1.2)); roofing("roof_bank", 9, 7, seed=54, smoke=(3.0, 1.4)); roofing("roof_inn", 12, 8, seed=55, smoke=(-3.8, 1.6), rise=5.4)
@lit("roof_mayor", size=(9, 8), clip=0, up=UP, plane=1, low=False)
def roof_mayor(dark):
    """The mayor's: a cross gable and a round stair tower with a witch's hat."""
    c = roof(9, 8, rise=5.0, seed=57, smoke=(-3.0, 1.8), dark=dark, attic=False); z0 = WALL
    c.hull([(x, y, z) for y in (-4.15, -.6) for x, z in ((-1.7, z0), (1.7, z0), (0, z0 + 3.0))], lambda n, p: tone(LOG2, 7 * (int(p.x * 5 + 40) % 2) - 4), flat=True); [c.hull([(s * a, y, q) for y in (-4.6, -.4) for a, q in ((2.25, z0 - .35), (2.15, z0 - .10), (0, z0 + 3.05), (0, z0 + 3.42))], white, flat=False) for s in (-1, 1)]; [beam(c, (s * 2.2, -4.62, z0 - .3), (0, -4.62, z0 + 3.25), .10, W(RED if not dark else LOG2), .24) for s in (-1, 1)]; icicles(c, (-2.1, -4.62, z0 - .25), (2.1, -4.62, z0 - .25), 9, .5, 3)
    box(c, (-.62, -4.22, z0 + .35), (.62, -4.14, z0 + 1.35), LIT if not dark else (0, 6, 14)); [beam(c, (x, -4.24, z0 + .3), (x + .001, -4.24, z0 + 1.4), .06, LOG) for x in (-.62, -.2, .2, .62)]; [beam(c, (-.66, -4.24, z), (.66, -4.24, z), .06, LOG) for z in (z0 + .32, z0 + .85, z0 + 1.38)]
    x, y = 3.4, -2.9; c.tube([((x, y, z0 - .4), 1.05), ((x, y, z0 + 3.4), 1.05)], 10, lambda n, p: tone(LOG2, 6 * (int(p.z * 4) % 2) - 3), flat=True); [c.hull([(x + S_(a) * q + C_(a) * u, y - C_(a) * q + S_(a) * u, z0 + 2.0 + v) for q in (.9, 1.09) for u, v in ((-.2, 0), (.2, 0), (-.2, .7), (.2, .7), (0, .95))], LIT if not dark else (0, 6, 14), flat=True) for a in (-60, 0, 60, 130)]
    lathe(c, None, (x, y, z0 + 3.3), [(.0, 3.6), (.30, 2.4), (.75, 1.1), (1.25, .25), (1.55, .0), (1.45, -.10)], 11, white, wobble=.03); icicles(c, (x - 1.4, y - .5, z0 + 3.25), (x + 1.3, y - .7, z0 + 3.25), 7, .5, 5); c.tube([((x, y, z0 + 6.8), .04), ((x, y, z0 + 7.7), .02)], 4, IRON); [c.tube([((x, y, z0 + 7.3), .03), ((x + S_(a) * .35, y, z0 + 7.3 + C_(a) * .35), 0)], 3, GOLD_) for a in range(0, 360, 45)]; return c
@lit("roof_chapel", size=(9, 13), clip=0, up=UP, plane=1, low=False)
def roof_chapel(dark):
    """A stave church: roof over roof over roof, and a beast on every gable."""
    c = new(60); z0 = WALL; r = c.rng
    def tier(w, d, base_, rise, y0, seed, clere=0):
        t = new(seed); snowroof(t, d, w, rise, base_=base_, over=.55, seed=seed, patch=.14); L = d / 2 + .55
        for s in (-1, 1): x = s * d / 2; t.hull([(x + e, y, q) for e in (-.05, .05) for y, q in ((-w / 2, base_), (w / 2, base_), (0, base_ + rise))], lambda n, p: tone(LOG2, 7 * (int(p.y * 5 + 40) % 2) - 5), flat=True); [beam(t, (s * (L + .02), k * (w / 2 + .55), base_ - rise * .55 * 2 / w + .05), (s * (L + .02), 0, base_ + rise + .12), .10, W(RED if not dark else LOG2), .22) for k in (-1, 1)]; finial(t, s * L, base_ + rise + .05, s, dark, 1.25)
        for part in t.parts:
            for v in part[1].verts: v.co = Vector((-v.co.y, v.co.x + y0, v.co.z))
        c.parts += t.parts
    def storey(w, d, a, b, y0, n):
        box(c, (-w / 2, y0 - d / 2, a), (w / 2, y0 + d / 2, b), lambda n_, p: tone(LOG2, 6 * (int((p.x + p.y) * 4 + 80) % 2) - 5))
        for s in (-1, 1):
            for k in range(n): y = y0 + d * ((k + .5) / n - .5); c.hull([(s * (w / 2 + e), y + u, a + (b - a) * v) for e in (-.02, .05) for u, v in ((-.18, .25), (.18, .25), (-.18, .65), (.18, .65), (0, .85))], LIT if not dark else (0, 6, 14), flat=True)
    tier(9, 13, z0 - .1, 2.6, 0, 61); storey(5.2, 9.6, z0 + .6, z0 + 3.2, .3, 6); tier(5.2, 9.6, z0 + 3.1, 3.4, .3, 62); storey(2.7, 2.7, z0 + 5.0, z0 + 8.0, .2, 2)
    [c.hull([(u, .2 + s * (1.35 + e), z0 + 6.9 + v) for e in (-.02, .05) for u, v in ((-.3, 0), (.3, 0), (-.3, .6), (.3, .6), (0, .95))], LIT if not dark else (0, 6, 14), flat=True) for s in (-1, 1)]
    c.hull([(sx * q, .2 + sy * q, z) for sx in (-1, 1) for sy in (-1, 1) for q, z in ((2.0, z0 + 7.85), (1.9, z0 + 8.1), (.75, z0 + 9.5))], white, flat=False); [icicles(c, (sx * 1.95, .2 - 1.95, z0 + 7.95), (sx * 1.95, .2 + 1.95, z0 + 7.95), 8, .5, 7 + sx) for sx in (-1, 1)]; icicles(c, (-1.9, -1.75, z0 + 7.95), (1.9, -1.75, z0 + 7.95), 8, .5, 5); box(c, (-.62, -.42, z0 + 9.3), (.62, .82, z0 + 10.2), W(LOG2)); c.hull([(sx * q, .2 + sy * q, z) for sx in (-1, 1) for sy in (-1, 1) for q, z in ((1.0, z0 + 10.1), (.95, z0 + 10.3))] + [(0, .2, z0 + 14.2)], white, flat=False)
    c.tube([((0, .2, z0 + 14.0), .05), ((0, .2, z0 + 15.4), .025)], 5, IRON); beam(c, (-.38, .2, z0 + 14.9), (.38, .2, z0 + 14.9), .07, GOLD_ if not dark else IRON); return c
@lit("roof_shop", size=(14, 10), clip=0, up=UP, plane=1, low=False)
def roof_shop(dark):
    """The toy workshop: three smoking stacks and a great cogwheel in the gable that has never been seen to stop."""
    c = roof(14, 10, rise=5.2, seed=70, dark=dark, attic=False)
    for x, y in ((-4.5, 1.8), (-1.0, 2.0), (2.6, 1.7)): top = WALL + 7.0; c.tube([((x, y, WALL + 1.5), .50), ((x, y, top), .38), ((x, y, top + .05), .52), ((x, y, top + .35), .52)], 9, lambda n, p: tone((2, 3, 22), 5 * (int(p.z * 5) % 2) + round(grain(p) * 4)), flat=True); [c.ball((x + .16 * k * k * .4, y, top + .6 + .45 * k), .28 + .10 * k, tone((36, 1, 60) if not dark else (1, 4, 20), -5 * k), 1, alpha=60 + 26 * k) for k in range(5)]
    for s in (-1, 1):
        x = s * 7.12; z0 = WALL + 1.9; c.tube([((x, 0, z0), 1.25), ((x + s * .14, 0, z0), 1.22)], 16, W(GOLD_ if not dark else (4, 4, 22), 7), flat=True); [c.hull([(x + s * e, (S_(a) * q + C_(a) * u), z0 + C_(a) * q - S_(a) * u) for e in (0, .14) for q, u in ((1.1, -.17), (1.1, .17), (1.55, -.11), (1.55, .11))], W(GOLD_ if not dark else (4, 4, 22), 7), flat=True) for a in range(0, 360, 30)]; c.tube([((x + s * .10, 0, z0), .80), ((x + s * .18, 0, z0), .78)], 14, LIT if not dark else (0, 6, 14), flat=True); [beam(c, (x + s * .20, S_(a) * .82, z0 + C_(a) * .82), (x + s * .20, -S_(a) * .82, z0 - C_(a) * .82), .08, LOG) for a in (0, 60, 120)]
    return c
@piece("roof_stable", size=(13, 6), clip=0, up=UP, plane=1, low=False)
def roof_stable(): return roof(13, 6, rise=2.6, seed=71, attic=False)
