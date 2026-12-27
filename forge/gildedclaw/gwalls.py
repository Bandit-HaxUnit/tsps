"""Walls of a tile, doors, and what stands over them."""
from gbase import *
PAPER_ = lambda n, p: tone(RED2, 7 if (int(p.y * 8 + 40) + int(p.z * 6)) % 2 else -2)
def panel(kind, wall, dado, trim=GOLD2, seed=1, tall=WALL, lit=LAMP):
    """One tile of wall. kind: plain, window, lamp, pier, door (open), and what fills a door: see leaf()."""
    c = new(seed); x = -.5; t = .10; door = kind == "door"
    runs = ((-.5, -.44), (.44, .5)) if door else ((-.5, 0), (0, .5))
    for a, b in runs:
        box(c, (x - t - .03, a, 0), (x + t + .03, b, .62), W(dado)); c.hull([(x + s * t, y, z) for s in (-1, 1) for y in (a, b) for z in (.62, tall)], wall if callable(wall) else W(wall), flat=True)
        box(c, (x - t - .05, a, .60), (x + t + .05, b, .67), W(trim)); box(c, (x - t - .06, a, 0), (x + t + .06, b, .10), W(trim))
    if door:
        box(c, (x - t, -.44, 1.86), (x + t, .44, tall), W(dado)); [box(c, (x - t - .06, s * .45 - .05, 0), (x + t + .06, s * .45 + .05, 1.90), W(trim)) for s in (-1, 1)]; box(c, (x - t - .06, -.5, 1.84), (x + t + .06, .5, 1.94), W(trim))
    box(c, (x - t - .07, -.505, tall - .10), (x + t + .07, .505, tall), W(trim))
    for s in (-1, 1):
        q = lambda u, o, z, s=s: (x + s * (t + o), u, z)
        if kind == "window": window(c, q, 0, .80, .27, 1.05, trim, lit)
        if kind == "lamp": plate(c, q, [(-.09, 1.18), (.09, 1.18), (0, 1.06), (-.09, 1.40), (.09, 1.40)], 0, .05, W(trim)); c.tube([(q(0, .05, 1.26), .025), (q(0, .16, 1.24), .03), (q(0, .16, 1.34), .035)], 5, trim); c.tube([(q(0, .16, 1.33), .05), (q(0, .16, 1.46), .085), (q(0, .16, 1.60), .06)], 7, BULB, flat=False)
        if kind == "pier": c.tube([(q(0, .02, 0), .14), (q(0, .02, .66), .12)], 8, W(dado)); c.tube([(q(0, .02, .66), .095), (q(0, .02, 1.84), .085)], 8, W(CREAM), flat=False); c.tube([(q(0, .02, 1.80), .09), (q(0, .02, 2.05), .16)], 8, W(trim), flat=False)
        if kind == "plain": [plate(c, q, [(a * .36, z) for a in (-1, 1) for z in (z0, z0 + .03)], 0, .015, W(trim)) for z0 in (.80, 1.86)]; [plate(c, q, [(a * .36 + e, z) for e in (-.014, .014) for z in (.80, 1.88)], 0, .015, W(trim)) for a in (-1, 1)]
    return c
KITS = {"cas": (PAPER_, WALNUT, GOLD2), "out": ((0, 5, 20), COAL, GOLD), "staff": ((8, 2, 60), (7, 1, 34), BRASS), "vault": (SLATE2, COAL, STEEL2), "strip": ((6, 4, 40), (5, 3, 20), GOLD2), "dive": ((22, 2, 34), (5, 3, 16), (5, 4, 26))}
for k_, (kit_, (wall_, dado_, trim_)) in enumerate(KITS.items()):
    for j_, kind_ in enumerate(("plain", "window", "lamp", "pier", "door")):
        if (kit_, kind_) in (("staff", "window"), ("vault", "window"), ("dive", "pier"), ("staff", "pier")): continue
        piece(f"{kit_}_{kind_}", shape=0, clip=0 if kind_ == "door" else 2, low=False, light=(30, 16))(lambda kind_=kind_, w=wall_, d=dado_, t=trim_, s=10 * k_ + j_: panel(kind_, w, d, t, s))
def leaf(face, trim, extra=None, seed=60, frame=WALNUT):
    """A door that is shut, in its frame."""
    c = panel("door", frame, frame, trim, seed); x = -.5; box(c, (x - .045, -.42, .02), (x + .045, .42, 1.84), W(face))
    for s in (-1, 1):
        q = lambda u, o, z, s=s: (x + s * (.045 + o), u, z); [plate(c, q, [(a * .30, z) for a in (-1, 1) for z in (z0, z1)], 0, .02, W(tone(face, 5))) for z0, z1 in ((.16, .80), (.96, 1.70))]
        c.ball(q(.32, .05, .90), .04, trim, 1); extra and extra(c, q)
    return c
def door(name, label, examine, face, trim, extra=None, actions=("Open",), frame=WALNUT): piece(name, shape=0, clip=2, low=False, label=label, examine=examine, actions=actions, light=(30, 16))(lambda: leaf(face, trim, extra, 60, frame))
keyhole = lambda c, q: (plate(c, q, [(a * .07 + .28, z) for a in (-1, 1) for z in (.98, 1.18)], .0, .035, GOLD), plate(c, q, [(.28 + a * .018, z) for a in (-1, 1) for z in (1.02, 1.12)], .03, .045, BLACK))
def dial(c, q): plate(c, q, [(math.sin(t) * .17, 1.20 + math.cos(t) * .17) for t in np.linspace(0, 6.283, 13)[:-1]], 0, .06, W(STEEL)); [plate(c, q, [(math.sin(t) * r + a * .012, 1.20 + math.cos(t) * r) for r in (.10, .16) for a in (-1, 1)], .05, .07, BLACK) for t in np.linspace(0, 6.283, 9)[:-1]]; c.tube([(q(0, .05, 1.20), .05), (q(0, .13, 1.20), .04)], 8, GOLD)
def staffsign(c, q): plate(c, q, [(a * .26, z) for a in (-1, 1) for z in (1.30, 1.52)], .02, .04, W(RED)); [plate(c, q, [(a * .20, z + e) for a in (-1, 1) for e in (0, .025)], .035, .05, CREAM) for z in (1.36, 1.43)]
door("door_staff", "Staff door", "'STAFF ONLY.' Under it, smaller: 'yes, you too.'", (20, 3, 20), BRASS, lambda c, q: (staffsign(c, q), keyhole(c, q)), ("Open", "Listen-at"))
door("door_lock", "Locked door", "A very good lock. Pip would like to meet whoever made it.", WALNUT, GOLD, keyhole, ("Open", "Listen-at"))
door("door_code", "Dial door", "It wants four numbers, in the right order. It doesn't say please.", STEEL2, STEEL, dial, ("Open", "Listen-at"), IRON_)
door("door_guest", "Velvet door", "Buttoned velvet. It closes with a sigh, like somebody who's just lost.", RED2, GOLD, lambda c, q: [c.ball(q(-.22 + .22 * i + .11 * (j % 2), .02, .3 + .22 * j), .028, GOLD, 1) for i in range(3) for j in range(7) if abs(-.22 + .22 * i + .11 * (j % 2)) < .3])
@piece("door_open", shape=0, clip=0, low=False, light=(30, 16))
def door_open(): c = panel("door", WALNUT, WALNUT, GOLD2, 61); box(c, (-.44, .37, .02), (.36, .43, 1.84), W(WALNUT)); c.ball((.26, .34, .9), .04, GOLD, 1); return c
@piece("door_blown", shape=0, clip=0, low=False, light=(30, 16))
def door_blown():
    c = panel("door", COAL, COAL, GOLD3, 62); r = c.rng; [box(c, (-.5 + .2 * k + r.uniform(-.1, .1), r.uniform(-.3, .1), .01 + .03 * k), (-.2 + .2 * k, r.uniform(.15, .4), .05 + .03 * k), tone(WALNUT2, r.uniform(-4, 6)), turn=r.uniform(-60, 60)) for k in range(5)]; [c.rock((-.5 + s * .13, y, z), (.05, .16, .14), BLACK, n=7) for s in (-1, 1) for y, z in ((-.46, 1.2), (.47, .7), (-.45, .4))]; return c
@piece("vaultdoor", size=(3, 1), clip=2, low=False, label="Vault door", examine="Eleven tons, and a brass plate: 'Do knock.'", actions=("Open", "Listen-at"), light=(34, 22))
def vaultdoor():
    c = new(64); box(c, (-1.5, -.2, 0), (1.5, .3, 2.5), W(COAL)); q = side(0, .2); R = 1.12; m = 24; [plate(c, q, [(math.sin(t) * R * f, 1.2 + math.cos(t) * R * f) for t in (6.283 * k / m, 6.283 * (k + 1) / m) for f in (.80, 1.0)], 0, .16, tone(GOLD, -8 if k % 2 else 2)) for k in range(m)]
    plate(c, q, [(math.sin(t) * R * .84, 1.2 + math.cos(t) * R * .84) for t in np.linspace(0, 6.283, 17)[:-1]], 0, .12, W(STEEL)); [c.ball(q(math.sin(t) * R * .90, .17, 1.2 + math.cos(t) * R * .90), .05, IVORY, 1) for t in np.linspace(0, 6.283, 13)[:-1]]
    [c.tube([(q(0, .20, 1.2), .05), (q(math.sin(t) * .52, .24, 1.2 + math.cos(t) * .52), .045)], 6, GOLD) for t in np.linspace(0, 6.283, 6)[:-1]]; [c.tube([(q(math.sin(t) * .52, .24, 1.2 + math.cos(t) * .52), .04), (q(math.sin(t + .42) * .52, .24, 1.2 + math.cos(t + .42) * .52), .04)], 6, GOLD, cap=False) for t in np.linspace(0, 6.283, 16)[:-1]]; c.ball(q(0, .22, 1.2), .14, GOLD, 1); claw(c, side(0, .2), 0, 2.36, .16); return c
@piece("vaultdoor_open", size=(3, 1), clip=0, low=False, light=(34, 22))
def vaultdoor_open():
    c = new(65); [box(c, (s * 1.27 - .23, -.2, 0), (s * 1.27 + .23, .3, 2.5), W(COAL)) for s in (-1, 1)]; box(c, (-1.5, -.2, 2.2), (1.5, .3, 2.5), W(COAL)); q = side(3, 1.0)
    plate(c, lambda u, o, z: (-1.02 - o, .3 + u, z), [(1.0 + math.sin(t) * .98, 1.15 + math.cos(t) * .98) for t in np.linspace(0, 6.283, 17)[:-1]], 0, .22, W(STEEL)); return c
