"""Faelwyn's houses and what stands about them: the Silverbough's halls like boats turned over, the Duskbloom's steep moonlit spires,
the plain white houses of the settlements between; and what a thousand years of war leaves lying around (runs inside Blender)."""
from fbase import *
WOODS = {"silver": (8, 1, 70), "dusk": (43, 1, 80), "pale": (9, 1, 88)}; TILE = {"silver": [(22, 3, 40), (22, 2, 52), (21, 3, 34)], "dusk": [(49, 3, 34), (49, 3, 44), (50, 4, 28)], "pale": [(10, 1, 86), (10, 2, 74), (9, 1, 94)]}
PANE = {"silver": (21, 3, 92), "dusk": (48, 4, 92), "pale": (10, 3, 106)}
# ---------------------------------------------------------------- walls: they stand on the west edge of their tile
def wall_(who, kind, seed):
    """White stone below, a panel above, and a bough that grew where a post should be."""
    c = new(seed); r = c.rng; x = -.5; t = .09; H = WALLTOP; stone, skin = WHITE2, WOODS[who]
    lo, hi = -.5, .5
    if kind != "door":
        for k in range(2): box(c, (x - t - .03, lo + .5 * k + .004, -.4), (x + t + .03, lo + .5 * (k + 1) - .004, .42 + .05 * k), tone(stone, r.uniform(-6, 5)))
        for k in range(4): box(c, (x - t, lo + .25 * k + .003, .42), (x + t, lo + .25 * (k + 1) - .003, H), tone(skin, r.uniform(-7, 5)))
    box(c, (x - t - .06, lo, H - .13), (x + t + .06, hi, H + .02), W(TRIM[who])); q = lambda s: (lambda u, o, z: (x + s * (t + o), u, z))
    for s in (-1, 1):
        if kind == "plain": c.tube([((x + s * (t + .02), -.5, .3), .05), ((x + s * (t + .04), -.18, 1.0), .042), ((x + s * (t + .02), .28, 1.62), .035), ((x + s * (t + .02), .5, H - .1), .03)], 5, W(BARK)); [c.hull([(x + s * (t + .05), a, z + .11), (x + s * (t + .05), a + .07, z), (x + s * (t + .05), a - .07, z), (x + s * (t + .03), a, z - .10), (x + s * (t + .09), a, z)], LEAVES[who][k]) for k, (a, z) in enumerate(((-.05, 1.30), (.2, 1.36), (-.30, .98)))]
        if kind == "pier": c.tube([((x + s * (t + .05), 0, -.2), .17), ((x + s * (t + .03), 0, .5), .11), ((x + s * (t + .03), 0, 1.5), .09), ((x + s * (t + .10), 0, H), .15)], 7, W(BARK), flat=True); sign(who, c, q(s), 0, 1.35, .26, W(TRIM[who]), .10, .15) if who != "pale" else None
        if kind == "window":
            pts = [(0, 1.92), (.20, 1.55), (.25, 1.15), (.17, .78), (0, .62), (-.17, .78), (-.25, 1.15), (-.20, 1.55)]; plate(c, q(s), [(u * 1.28, 1.24 + (z - 1.24) * 1.13) for u, z in pts], 0, .05, W(TRIM[who])); plate(c, q(s), pts, .03, .07, PANE[who]); plate(c, q(s), [(-.02, .66), (.02, .66), (.02, 1.88), (-.02, 1.88)], .07, .10, W(TRIM[who])); [plate(c, q(s), [(0, z), (0, z + .05), (e * .2, z + .27), (e * .2, z + .22)], .07, .10, W(TRIM[who])) for z in (.85, 1.2) for e in (-1, 1)]
    if kind == "door":                                        # an open arch of two boughs
        for e in (-1, 1): c.tube([((x, e * .47, -.3), .10), ((x, e * .46, .8), .075), ((x, e * .38, 1.5), .07), ((x, 0, 1.98), .06)], 6, W(BARK), flat=True); c.hull([(x + a, e * .5, z) for a in (-t, t) for z in (1.2, H - .05)] + [(x + a, 0, z) for a in (-t, t) for z in (1.98, H - .05)] + [(x + a, e * .40, 1.52) for a in (-t, t)], W(skin), flat=True)
        lantern_(c, x, 0, 1.78, who, .7, .15)
    return c
for who_ in ("silver", "dusk", "pale"):
    for k_, kind_ in enumerate(("plain", "pier", "window", "door")): piece(f"{who_}_{kind_}", shape=0, clip=0 if kind_ == "door" else 2, low=False)(lambda who=who_, kind=kind_, k=k_: wall_(who, kind, 520 + k))
# ---------------------------------------------------------------- roofs
def boatroof(who, w, d, seed, rise=2.9):
    """A hull turned over: the eaves swing out, the ridge climbs at both ends. The ridge runs along the longer side."""
    c = new(seed); r = c.rng; turn = d > w; L, B = (d, w) if turn else (w, d); m, n = 7, max(6, round(L * 1.1)); z0 = WALLTOP - .02; hb = B / 2 + .62
    prof = [(hb * (1 - t) ** 1.0 * (1 - .22 * math.sin(math.pi * t)), z0 - .10 + rise * (t ** 1.25)) for t in np.linspace(0, 1, m + 1)]
    def P(j, u, s, lift=0): y, z = prof[j]; e = abs(u) ** 3; q = (u * (L / 2 + .50 + .35 * j / m), s * max(y, .02) * (1 - .10 * e), z + .55 * e * (j / m) + .22 * e * (1 - j / m) + lift); return (-q[1], q[0], q[2]) if turn else q
    for s in (-1, 1):
        for j in range(m):
            for k in range(n): a, b = -1 + 2 * k / n, -1 + 2 * (k + 1) / n; g = .012; col = tone(TILE[who][(k * 5 + j * 3 + (k * j) % 2) % 3], r.uniform(-4, 4) + 2 * j); jj = j + 1; c.hull([P(j, a + g, s, .10), P(j, b - g, s, .10), P(jj, a + g, s, .02), P(jj, b - g, s, .02), P(j, a + g, s, 0), P(j, b - g, s, 0), P(jj, a + g, s, -.05), P(jj, b - g, s, -.05)], col, flat=True)
        c.tube([(P(0, u, s, .04), .075) for u in np.linspace(-1.02, 1.02, 9)], 5, W(TRIM[who]))
    c.tube([(P(m, u, 1, .10), .11) for u in np.linspace(-1.06, 1.06, 9)], 6, W(BARK), flat=True)
    for e in (-1, 1):                                         # gables of pale wood with the house's sign, and a curled end
        for j in range(m): c.hull([P(j, e * .93, s, dz) for s in (-1, 1) for dz in (-.05, -.09)] + [P(j + 1, e * .93, s, dz) for s in (-1, 1) for dz in (-.05, -.09)] + [P(j, e * .90, s, -.05) for s in (-1, 1)] + [P(j + 1, e * .90, s, -.05) for s in (-1, 1)], tone(WOODS[who], -4 + 2 * (j % 2)), flat=True)
        x0 = P(3, e * .935, 1)[1 if turn else 0]; face = ({1: 2, -1: 0} if turn else {1: 1, -1: 3})[e]; sign(who if who != "pale" else "silver", c, side(face, abs(x0)), 0, z0 + rise * .36, .42, W(TRIM[who]), .0, .07)
        a, b = P(m, e * 1.06, 1, .10), P(m, e * 1.0, 1, .10); d_ = A(*a) - A(*b); d_ = d_ / np.linalg.norm(d_); p = A(*a); pts = [p, p + d_ * .4 + A(0, 0, .28), p + d_ * .48 + A(0, 0, .75), p + d_ * .15 + A(0, 0, .95)]; c.tube([(tuple(q), .10 - .022 * k) for k, q in enumerate(pts)], 5, W(BARK), flat=True); lantern_(c, *(pts[-1] + A(0, 0, -.12)), who, .8, .1)
        [c.tube([(P(0, e * .95, s, -.02), .06), (P(m, e * .97, s, .04), .06)], 5, W(TRIM[who])) for s in (-1, 1)]
    return c
def spireroof(who, w, d, seed, rise=5.4):
    """A steep four-sided spire that starts nearly flat, white ribs, a moon on top of it."""
    c = new(seed); r = c.rng; m = 8; z0 = WALLTOP - .02; hw, hd = w / 2 + .55, d / 2 + .55
    ring = [((1 - t) ** 1.75 + .03, z0 - .05 + rise * t ** 1.05) for t in np.linspace(0, 1, m + 1)]
    for f in range(4):
        W_, D_ = (hw, hd) if f % 2 == 0 else (hd, hw); q = side(f, 0)
        for j in range(m):
            (s0, a0), (s1, a1) = ring[j], ring[j + 1]; n = max(1, round(W_ * s0 * 1.7))
            for k in range(n): u0, u1 = -1 + 2 * k / n, -1 + 2 * (k + 1) / n; c.hull([q(u0 * W_ * s0, D_ * s0, a0 + .07), q(u1 * W_ * s0, D_ * s0, a0 + .07), q(u0 * W_ * s1, D_ * s1, a1), q(u1 * W_ * s1, D_ * s1, a1), q(u0 * W_ * s0, D_ * s0 - .06, a0 - .02), q(u1 * W_ * s0, D_ * s0 - .06, a0 - .02)], tone(TILE[who][(k * 3 + j * 5 + f) % 3], r.uniform(-4, 4)), flat=True)
        s = 1 if f < 2 else -1; e = 1 if f in (1, 2) else -1; c.tube([((e * hw * a, (1 if f in (2, 3) else -1) * hd * a, z + .05), .085 - .006 * j) for j, (a, z) in enumerate(ring)], 5, W(WHITE)); x, y = e * hw, (1 if f in (2, 3) else -1) * hd; c.tube([((x, y, z0), .09), ((x * 1.07, y * 1.07, z0 + .28), .07), ((x * 1.06, y * 1.06, z0 + .62), .03)], 5, W(WHITE)); lantern_(c, x * 1.02, y * 1.02, z0 - .08, who, .8, .12)
        a, z = ring[2]; g = side(f, D_ * a - .15); plate(c, g, [(-.34, z - .75), (.34, z - .75), (.34, z + .15), (0, z + .85), (-.34, z + .15)], -.6, .12, W(WHITE2)); plate(c, g, [(-.20, z - .55), (.20, z - .55), (.20, z + .10), (0, z + .52), (-.20, z + .10)], .10, .16, PANE[who])
    top_ = z0 + rise; c.tube([((0, 0, top_ - .4), .12), ((0, 0, top_ + .5), .045)], 6, W(SILVER)); moonsign(c, side(0, 0), 0, top_ + 1.0, .52, WHITE, -.05, .05); return c
def topped(name, w, d, who, make, **k): piece(name, size=(w, d), clip=0, up=UP, plane=1, low=False)(lambda: make(who, w, d, 540 + w * d, **k))
for n_, w_, d_ in (("a", 7, 7), ("b", 8, 8), ("c", 8, 11)): topped(f"silver_top_{n_}", w_, d_, "silver", boatroof); topped(f"dusk_top_{n_}", w_, d_, "dusk", spireroof)
topped("pale_top_a", 7, 6, "pale", boatroof, rise=2.3); topped("pale_top_b", 6, 7, "pale", boatroof, rise=2.3)
# ---------------------------------------------------------------- the bases' hedges and gates
@piece("silver_fence", shape=0, clip=2, low=False)
def silver_fence():
    c = new(560); x = -.5; [c.tube([((x, y, -.3), .13), ((x + .03 * (k % 2), y + .02, 1.6), .10), ((x, y, 2.5 + .2 * (k % 2)), .02)], 6, W(BARK), flat=True) for k, y in enumerate((-.38, -.12, .13, .38))]; [curl(c, (x, -.5, z), (x, .5, z + .1), .05, W(SILVER2), bend=(.12 * s, 0, 0)) for z, s in ((.7, 1), (1.3, -1), (1.8, 1))]; [c.hull([(x + s * .16, y, z + .13), (x + s * .16, y + .09, z), (x + s * .16, y - .09, z), (x + s * .13, y, z - .12), (x + s * .22, y, z)], LEAVES["silver"][k % 4]) for k, (y, z, s) in enumerate(((-.3, 1.0, 1), (.2, 1.5, 1), (.0, .8, -1), (.35, 1.2, -1), (-.2, 1.7, -1)))]; return c
@piece("dusk_fence", shape=0, clip=2, low=False)
def dusk_fence():
    c = new(561); x = -.5; box(c, (x - .16, -.5, -.4), (x + .16, .5, .5), W(WHITE2)); box(c, (x - .10, -.5, 1.95), (x + .10, .5, 2.1), W(WHITE)); [c.tube([((x, y, .5), .07), ((x, y, 2.0), .05)], 6, W(WHITE)) for y in (-.5, 0, .5)]
    for y in (-.25, .25): c.hull([(x + a, y + b, z) for a in (-.03, .03) for b, z in ((0, 1.9), (.16, 1.4), (.18, .9), (0, .52), (-.18, .9), (-.16, 1.4))], (48, 4, 56), flat=True); [c.hull([(x + a, y + b, z) for a in (-.05, .05) for b, z in ((-.18, .88), (.18, .94), (-.18, .92), (.18, .98))], W(WHITE))]
    c.tube([((x, 0, 2.05), .08), ((x, 0, 2.55), 0)], 5, W(SILVER)); return c
def gate_(who):
    """Five tiles wide, two deep; the middle three are open."""
    c = new(565); col = BARK if who == "silver" else WHITE
    for s in (-1, 1): c.tube([((s * 2.0, 0, -.5), .62), ((s * 1.95, 0, 1.0), .42), ((s * 1.8, 0, 3.0), .36), ((s * 1.1, 0, 4.4), .28), ((0, 0, 5.1), .22)], 8, W(col), flat=True); c.tube([((s * 2.1, 0, 2.6), .28), ((s * 2.7, 0, 4.4), .18), ((s * 2.5, 0, 5.8), .04)], 6, W(col), flat=True); lantern_(c, s * 1.35, -.2, 3.7, who, 1.2, .3); [plate(c, side(f, .42), [(s * 2.05 + a, z) for a, z in ((-.42, 3.2), (.42, 3.2), (.42, 1.5), (0, 1.05), (-.42, 1.5))], .02, .05, W(MAIN[who])) or sign(who, c, side(f, .42), (s if f == 0 else s) * 2.05, 2.4, .32, W(TRIM[who]), .05, .08) for f in (0, 2)]
    [sign(who, c, side(f, .1), 0, 6.0, .85, TRIM[who], -.02, .08) for f in (0, 2)]; return c
for who_ in ("silver", "dusk"): piece(f"{who_}_gate", size=(5, 2), clip=0, low=False, label={"silver": "The Leaf Gate", "dusk": "The Moon Gate"}[who_], examine={"silver": "Two boughs, trained together over six hundred years. Somebody carved a name on each. Somebody cut both out.", "dusk": "White stone, polished by hand every new moon. It isn't locked. It has never needed to be."}[who_], actions=["Look-at"])(lambda who=who_: gate_(who))
def standard(who, tall=4.4, ragged=False):
    c = new(570); c.rock((0, 0, .05), (.7, .7, .3), W(WHITE3), n=9); c.tube([((0, 0, 0), .06), ((0, 0, tall), .04)], 6, W(BARK)); beam(c, (-.6, 0, tall - .3), (.6, 0, tall - .3), .06, W(TRIM[who])); hem = [(.55, 1.6), (.28, 1.1), (0, 1.5), (-.28, 1.05), (-.55, 1.6)] if not ragged else [(.55, 2.3), (.3, 1.7), (.12, 2.4), (-.2, 1.5), (-.55, 2.5)]
    for f in (0, 2):
        q = side(f, .02); L = [(.55, tall - .32), *[(u, z + tall - 4.4) for u, z in hem], (-.55, tall - .32)]
        for (u0, z0), (u1, z1) in zip(L[1:-1], L[2:-1]): plate(c, q, [(u0, tall - .32), (u1, tall - .32), (u0, z0), (u1, z1)], 0, .03, W(MAIN[who] if abs(u0 + u1) > .3 else tone(MAIN[who], 4)))
        sign(who, c, q, 0, tall - 1.35, .40, TRIM[who], .03, .06)
    sign(who, c, side(0, 0), 0, tall + .32, .28, TRIM[who], -.03, .03); return c
for who_ in ("silver", "dusk"): piece(f"banner_{who_}", clip=1, low=False, label={"silver": "Silverbough banner", "dusk": "Duskbloom banner"}[who_], examine={"silver": "A silver leaf on green. The stitching is new. The cloth is four hundred years old.", "dusk": "A moon and a flower on violet. It has been mended with somebody's hair."}[who_])(lambda who=who_: standard(who)); piece(f"torn_{who_}", clip=1, low=False)(lambda who=who_: standard(who, 3.2, True))
# ---------------------------------------------------------------- the war, lying about
@piece("trebuchet", size=(3, 4), clip=1, low=False, label="Moonthrower", examine="It throws light, and what the light is wrapped round. They built it with one bolt loose, so that it always misses the trees.", actions=["Look-at"])
def trebuchet():
    c = new(580); 
    for s in (-1, 1): beam(c, (s * 1.0, -1.8, .2), (s * 1.0, 1.8, .2), .22, W(WHITE2)); [beam(c, (s * 1.0, y, .2), (s * .7, 0, 2.6), .17, W(WHITE)) for y in (-1.3, 1.3)]; c.tube([((s * 1.25, y, .3), .34) for y in ()] or [((s * 1.15, -1.5, .32), .36), ((s * 1.32, -1.5, .32), .36)], 10, W(SILVER2), flat=True); c.tube([((s * 1.15, 1.5, .32), .36), ((s * 1.32, 1.5, .32), .36)], 10, W(SILVER2), flat=True)
    [beam(c, (-1.0, y, .3), (1.0, y, .3), .18, W(WHITE2)) for y in (-1.6, 0, 1.6)]; c.tube([((-.85, 0, 2.6), .10), ((.85, 0, 2.6), .10)], 7, W(SILVER)); curl(c, (0, -1.5, 1.4), (0, 2.6, 4.6), .16, W(WHITE), bend=(0, .1, .25)); c.rock((0, -1.6, 1.1), (.9, .8, .9), W(VIOLET), n=12); c.tube([((0, 2.6, 4.6), .02), ((0, 2.7, 3.4), .02)], 3, ROPE); c.ball((0, 2.7, 3.2), .30, GLOWV, 1); moonsign(c, side(0, 1.95), 0, 1.15, .3, WHITE); return c
@piece("barricade", size=(3, 1), clip=1, low=False)
def barricade(): c = new(581); r = c.rng; [c.tube([((x, .3, -.2), .09), ((x + r.uniform(-.1, .1), -.55, 1.25 + r.uniform(-.2, .2)), .015)], 5, W(BARK), flat=True) for x in np.linspace(-1.35, 1.35, 9)]; c.tube([((-1.5, .1, .45), .09), ((1.5, .05, .55), .08)], 6, W(BARK), flat=True); [c.tube([((x, -.3, .9), .012), ((x + .15, .35, 1.35), .012)], 3, WOODL) for x in (-.8, .3, .9)]; return c
@piece("arrows", clip=0, low=False, light=(30, 12))
def arrows():
    c = new(582); r = c.rng
    for k in range(6): x, y, a, l = r.uniform(-.4, .4), r.uniform(-.4, .4), r.uniform(-.35, .35), r.uniform(.5, .75); t = (x + a, y + .25, l); c.tube([((x, y, -.05), .013), (t, .013)], 4, WOODL); g = LEAVES["silver" if k % 2 else "dusk"][k % 3]; c.hull([t, (t[0] + .05, t[1], t[2] - .02), (t[0], t[1] + .05, t[2] - .02), (t[0] - a * .3, t[1] - .08, t[2] - .18)], g)
    return c
@piece("oldblood", size=(2, 2), clip=0, low=False, label="Old leaves", examine="Under the leaves the ground is brown, and it isn't mud. Nothing else grows here. The trees lean away a little.", actions=["Look-under"], light=(26, 14))
def oldblood():
    c = new(583); r = c.rng; c.rock((0, 0, -.03), (1.7, 1.5, .10), W(BLOOD, 10), n=13); c.rock((.4, .5, -.03), (.8, .7, .09), W((1, 2, 28)), n=9)
    for k in range(26): x, y = r.gauss(0, .5), r.gauss(0, .45); a = r.uniform(0, 360); c.hull([(x + S_(a) * .13, y + C_(a) * .13, .06 + r.uniform(0, .05)), (x + S_(a + 90) * .06, y + C_(a + 90) * .06, .05), (x - S_(a + 90) * .06, y - C_(a + 90) * .06, .07), (x - S_(a) * .13, y - C_(a) * .13, .05)], LEAVES[("silver", "dusk", "pale")[k % 3]][k % 4])
    return c
@piece("cairn", clip=1, low=False, label="Sword cairn", examine="Swords of both kinds, points down, so many that they hold each other up. Nobody takes one. Nobody has cleaned one either.", actions=["Look-at"])
def cairn():
    c = new(584); r = c.rng; [c.rock((S_(a) * .25, C_(a) * .25, .08), (.45, .4, .3), W(WHITE3), n=8) for a in range(0, 360, 72)]
    for k in range(7): a = 51 * k; x, y = S_(a) * .22, C_(a) * .22; t = (x * 2.0, y * 2.0, 1.25 + .2 * (k % 3)); col = SILVER2 if k % 2 else (47, 2, 62); c.tube([((x * .5, y * .5, .1), .035), (tuple(A(x * .5, y * .5, .1) + (A(*t) - A(x * .5, y * .5, .1)) * .72), .05)], 4, W(col), squash=.3); m = A(x * .5, y * .5, .1) + (A(*t) - A(x * .5, y * .5, .1)) * .74; c.tube([(tuple(m + A(C_(a), -S_(a), 0) * .16), .025), (tuple(m - A(C_(a), -S_(a), 0) * .16), .025)], 4, W(TARNISH)); c.tube([(tuple(m), .025), (t, .02)], 5, W(GREEN if k % 2 else VIOLET))
    return c
def fallen(who):
    """Somebody asleep under a cloak: only a shape, and hands folded over a leaf."""
    c = new(585); col = MAIN[who]; c.tube([((0, -.80, .10), .13), ((0, -.35, .16), .21), ((0, .15, .20), .26), ((0, .50, .18), .27), ((0, .68, .14), .13)], 8, W(col), squash=.6, flat=True); c.ball((0, .86, .16), .13, (9, 1, 96), 1); c.tube([((0, .98, .16), .14), ((0, 1.0, .08), .19), ((0, .80, .03), .17)], 7, W(LEAVES["pale"][0] if who == "silver" else (43, 0, 104)), squash=.6); [c.tube([((s * .22, .45, .26), .05), ((s * .03, .22, .38), .04)], 5, W(col)) for s in (-1, 1)]; sign(who, c, lambda u, o, z: (u, z, .37 + o), 0, .20, .13, GLOWS[who], 0, .03); [c.hull([(x, y, .02), (x + .1, y + .05, .05), (x + .04, y + .12, .03), (x + .05, y + .05, .09)], LEAVES[who][k % 4]) for k, (x, y) in enumerate(((.35, -.4), (-.45, .1), (.32, .6), (-.4, -.6)))]; return c
for who_ in ("silver", "dusk"): piece(f"fallen_{who_}", size=(1, 2), clip=0, low=False, label={"silver": "Fallen Silverbough", "dusk": "Fallen Duskbloom"}[who_], examine="They look asleep. Somebody has already closed their eyes.", actions=["Carry"])(lambda who=who_: fallen(who))
def bier(who):
    c = new(586); [box(c, (-1.0 + .5 * k, -.42, .55), (-.52 + .5 * k, .42, .66), tone(WOODL, 4 * (k % 2))) for k in range(4)]; [c.tube([((x, y, -.1), .08), ((x, y, .56), .06)], 5, W(BARK)) for x in (-.85, .85) for y in (-.32, .32)]; plate(c, side(0, .42), [(-.8, .62), (.8, .62), (.8, .28), (0, .14), (-.8, .28)], 0, .03, W(MAIN[who])); sign(who, c, side(0, .42), 0, .42, .14, TRIM[who], .03, .06); r = c.rng; [c.rock((r.uniform(-.8, .8), r.uniform(-.3, .3), .70), (.24, .22, .13), tone(LEAVES[who][k % 4], 0), n=7) for k in range(12)]; [lantern_(c, s * 1.02, .45, .95, who, .6, .02) for s in (-1, 1)]; return c
for who_ in ("silver", "dusk"): piece(f"bier_{who_}", size=(2, 1), clip=1, low=False, label={"silver": "Silverbough bier", "dusk": "Duskbloom bier"}[who_], examine="A bed of leaves for one. It is made again every morning, by whoever is awake.", actions=["Lay-down"])(lambda who=who_: bier(who))
@piece("seren", size=(3, 3), clip=2, low=False, label="Seren, weeping", examine="Older than the war. Nobody carved her, they say on both sides, and each side says that the other says so too.", actions=["Look-at"], light=(34, 12))
def seren():
    c = new(590); stone = lambda n, p: tone((39, 1, 104), round(grain(p, .5) * 6) + round(6 * n.z) - (16 if p.z < .4 else 0)); c.rock((0, .1, .05), (2.6, 2.3, .8), W(WHITE3), n=14); c.rock((0, .1, .4), (1.9, 1.7, .5), stone, n=12)
    c.tube([((0, .1, .5), 1.0), ((0, .05, 1.2), .72), ((0, .05, 2.2), .48), ((0, .02, 3.1), .33), ((0, 0, 3.7), .40), ((0, 0, 4.05), .30), ((0, -.03, 4.25), .13), ((0, -.10, 4.5), .11)], 11, stone, flat=True); c.ball((0, -.22, 4.78), .27, stone, 2, squash=(.85, 1, 1.12)); c.tube([((0, -.05, 5.0), .20), ((0, .22, 4.8), .28), ((0, .38, 4.2), .26), ((0, .50, 3.2), .22), ((0, .70, 2.0), .12), ((0, .85, 1.1), .03)], 7, stone, flat=True)
    for s in (-1, 1): c.tube([((s * .34, 0, 3.92), .15), ((s * .58, -.28, 3.35), .13), ((s * .20, -.62, 3.55), .085), ((s * .07, -.52, 4.35), .06)], 7, stone, flat=True); c.hull([(s * .07 + a, -.50 + b, z) for a, b, z in ((-.05, 0, 4.3), (.05, 0, 4.3), (0, .03, 4.72), (0, -.07, 4.5))], stone); c.tube([((s * .22, -.10, 4.80), .05), ((s * .50, .06, 5.02), .008)], 4, stone); [c.tube([((s * .25, .25, 3.7 - .3 * k), .05), ((s * (1.1 + .25 * k), .85, 4.9 - .75 * k), .05), ((s * (1.55 + .15 * k), 1.05, 4.2 - .95 * k), .015)], 5, (39, 1, 112), flat=True) for k in range(4)]; [c.hull([(s * .25, .28, 3.6 - .3 * k), (s * (1.1 + .25 * k), .87, 4.86 - .75 * k), (s * (1.35 + .2 * k), 1.0, 3.9 - .85 * k), (s * .35, .32, 3.2 - .3 * k), (s * .7, .60, 3.7 - .5 * k)], (39, 2, 96), flat=True) for k in range(3)]; c.tube([((s * .08, -.52, 4.62), .022), ((s * .10, -.72, 3.9), .02), ((s * .12, -.78, 2.4), .03), ((s * .16, -1.0, .6), .05)], 4, (38, 4, 108), flat=False)
    [shard(c, (S_(a) * 1.1, .1 + C_(a) * 1.0, .2), .5 + .3 * (k % 3), .12, (38, 3, 98 + 5 * (k % 3)), (S_(a) * .2, C_(a) * .2), turn=13 * k) for k, a in enumerate(range(30, 360, 47))]; return c
@piece("greathorn", size=(3, 1), clip=1, low=False, label="The Horn of the Quiet", examine="It is as long as two people lying down. It takes one breath from each side to sound it.", actions=["Look-at"])
def greathorn(): c = new(591); path = [((-1.4, 0, 1.0), .05), ((-.8, 0, .85), .09), ((0, 0, .85), .15), ((.7, 0, 1.05), .24), ((1.25, 0, 1.55), .38), ((1.45, 0, 1.85), .50)]; c.tube(path, 9, W((9, 1, 98)), flat=True); [c.tube([(p, r * 1.08), ((p[0] + .1, 0, p[2] + .02), r * 1.12)], 9, W(SILVER if k % 2 else VIOLETL), flat=True) for k, (p, r) in enumerate(path[1:5])]; [c.tube([((x, s * .35, -.1), .06), ((x, 0, .72), .05)], 5, W(BARK)) for x in (-.75, .6) for s in (-1, 1)]; return c
@piece("oathstone", size=(2, 1), clip=1, low=False, label="Two-name stone", examine="Two names, side by side. A thousand years of fingers have worn them down to the same shape.", actions=["Read"])
def oathstone(): c = new(592); c.hull([(x, y, z) for y in (-.14, .16) for x, z in ((-.8, -.2), (.8, -.2), (.72, 1.5), (.35, 1.8), (-.2, 1.7), (-.7, 1.45))], lambda n, p: tone(WHITE3, round(grain(p, .5) * 7)), flat=True); [plate(c, side(0, .14), [(u + d, z), (u + d + .05, z), (u + d + .05 + .03, z - .14), (u + d + .03, z - .14)], 0, .02, SHADE_) for u in (-.55, .15) for d in (0, .1, .2, .3) for z in (1.25,)]; leafsign(c, side(0, .14), -.38, .75, .20, SILVER2); moonsign(c, side(0, .14), .34, .75, .20, VIOLETL); c.rock((0, -.3, 0), (1.9, .7, .2), W(MOSS), n=10); return c
@piece("carvedtree", clip=1, low=False, label="Carved stump", examine="Tallies. Lines of five, all the way round, and all the way down into the roots.", actions=["Read"])
def carvedtree(): c = new(593); c.tube([((0, 0, -.2), .52), ((0, 0, .3), .40), ((0, 0, 1.25), .36)], 10, bark, flat=True); c.tube([((0, 0, 1.24), .34), ((0, 0, 1.27), .34)], 10, W(WOODL)); [c.tube([((S_(a) * .38, C_(a) * .38, 0), .12), ((S_(a) * .8, C_(a) * .8, -.12), .05)], 4, bark) for a in range(0, 360, 60)]; [plate(c, side(f, .355), [(u, z), (u + .025, z), (u + .025, z + .15), (u, z + .15)], 0, .02, SHADE_) for f in range(4) for z in (.45, .7, .95) for u in (-.16, -.09, -.02, .05, .12)]; return c
@piece("letterbox", clip=1, low=False, label="Hollow root", examine="Somebody has kept this dry for a very long time.", actions=["Reach-in"])
def letterbox(): c = new(594); [c.tube([((s * .55, .1, -.2), .22), ((s * .42, 0, .55), .17), ((0, 0, .95), .19)], 7, bark, flat=True) for s in (-1, 1)]; c.rock((0, .25, .3), (.9, .5, .9), W(SHADE_), n=9); box(c, (-.22, -.15, .02), (.22, .15, .20), W(WOODD)); c.hull([(-.12, -.08, .21), (.14, -.1, .21), (.12, .1, .24), (-.1, .08, .23)], (9, 1, 104)); return c
@piece("target", clip=1, low=False, label="Archery target", examine="All the holes are in the middle. There is only one hole.")
def target(): c = new(595); [c.tube([((s * .35, .35, -.1), .05), ((0, 0, 1.9), .04)], 5, W(BARK)) for s in (-1, 1)]; [c.tube([((0, -.10 - .02 * k, 1.2), r), ((0, -.14 - .02 * k, 1.2), r)], 14, W(col), flat=True) for k, (r, col) in enumerate(((.62, WHITE), (.46, GREENL), (.30, WHITE), (.13, VIOLETL)))]; c.tube([((0, -.2, 1.2), .012), ((.05, -.75, 1.3), .012)], 4, WOODL); return c
@piece("snare", clip=0, low=False, label="Snare", examine="A loop of silver thread under the leaves. You nearly didn't see it.", actions=["Disarm"], light=(40, 10))
def snare(): c = new(596); c.tube([((S_(a) * .36, C_(a) * .36, .05), .018) for a in range(0, 361, 30)], 4, (39, 1, 112)); c.tube([((.36, 0, .05), .012), ((.48, .1, .8), .012)], 3, (39, 1, 104)); r = c.rng; [c.hull([(x, y, .04), (x + .14, y + .04, .07), (x + .05, y + .12, .05), (x + .06, y + .05, .11)], LEAVES["pale" if k % 2 else "silver"][k % 4]) for k in range(9) for x, y in [(r.uniform(-.45, .35), r.uniform(-.45, .35))]]; return c
@piece("spikes", size=(1, 1), clip=0, low=False, label="Spring stakes", examine="Sharpened boughs, bent back and tied. One end of the string is under your foot.", actions=["Disarm"])
def spikes(): c = new(597); [c.tube([((x, .45, -.05), .05), ((x + .02, .1, .28), .04), ((x, -.35, .16), .008)], 5, W(BARK), flat=True) for x in (-.36, -.12, .12, .36)]; c.tube([((-.48, .3, .2), .04), ((.48, .3, .2), .04)], 5, W(WOODD)); c.tube([((0, .3, .2), .01), ((.1, -.48, .04), .01)], 3, (39, 1, 110)); return c
@piece("moonwell", size=(3, 3), clip=1, low=False, label="Moonwell", examine="The moon is in it, even at noon.", actions=["Drink-from"], light=(40, 10))
def moonwell():
    c = new(598); n = 12
    for k in range(n): a, b = 360 * k / n, 360 * (k + 1) / n; c.hull([(S_(v) * q, C_(v) * q, z) for v in (a + 1, b - 1) for q, z in ((.95, -.3), (1.38, -.3), (.95, .58), (1.30, .58))], tone(WHITE, 5 * (k % 2)), flat=True); c.hull([(S_(v) * q, C_(v) * q, z) for v in (a, b) for q in (.90, 1.38) for z in (.58, .68)], W(SILVER2), flat=True)
    c.tube([((0, 0, .30), .98), ((0, 0, .42), .96)], 14, (45, 3, 88), flat=True); c.tube([((.2, .1, .42), .42), ((.2, .1, .44), .40)], 12, (39, 0, 122), flat=True); [curl(c, (S_(a) * 1.2, C_(a) * 1.2, .6), (S_(a + 60) * .2, C_(a + 60) * .2, 2.9), .07, W(WHITE), bend=(S_(a) * .35, C_(a) * .35, .3)) for a in (0, 120, 240)]; moonsign(c, side(0, 0), 0, 3.2, .4, WHITE, -.04, .04); return c
@piece("roofhorn", clip=1, low=False, label="War horn", examine="For the ordinary kind of morning.")
def roofhorn(): c = new(599); [c.tube([((s * .3, 0, -.1), .05), ((0, 0, 1.1), .04)], 5, W(BARK)) for s in (-1, 1)]; c.tube([((-.35, 0, 1.0), .03), ((0, 0, 1.1), .06), ((.35, 0, 1.45), .15)], 7, W((9, 2, 92)), flat=True); return c
@piece("ruinarch", size=(4, 1), clip=1, low=False, label="Old arch", examine="It is older than either side. Both have carved their sign into it. Both signs are on top of something else.", actions=["Study"])
def ruinarch():
    c = new(600); r = c.rng; s_ = lambda n, p: tone(WHITE3, round(grain(p, .5) * 8) - (12 if n.z > .7 and p.z < 3 else 0)); [box(c, (s * 1.6 - .32, -.32, z), (s * 1.6 + .32, .32, z + .58), s_, turn=r.uniform(-4, 4)) for s in (-1, 1) for z in np.arange(-.3, 2.6 if s < 0 else 2.0, .6)]
    pts = [(1.6 * math.cos(math.pi * k / 9), 2.7 + 1.5 * math.sin(math.pi * k / 9)) for k in range(4, 10)]; [c.hull([(x * f, y, 2.7 + (z - 2.7) * f) for y in (-.3, .3) for x, z in (a, b) for f in (.86, 1.18)], s_, flat=True) for a, b in zip(pts, pts[1:])]; [c.rock((x, y, .1), (.7, .6, .5), s_, n=8) for x, y in ((.7, -.2), (1.0, .3))]; leafsign(c, side(0, .32), -1.6, 1.3, .22, SILVER2); moonsign(c, side(0, .32), 1.6, 1.1, .22, VIOLETL); curl(c, (-1.9, -.3, 0), (-.9, -.3, 3.9), .06, W(MOSS), bend=(-.5, 0, 0)); return c
def flower(who, n=5):
    c = new(610 + n); r = c.rng; cols = LEAVES[who]
    for k in range(n): x, y, h = r.uniform(-.36, .36), r.uniform(-.36, .36), r.uniform(.22, .5); c.tube([((x, y, -.02), .014), ((x + .04, y, h), .010)], 3, GREEN); [c.hull([(x + .04, y, h - .02), (x + .04 + S_(a) * .10, y + C_(a) * .10, h + .07), (x + .04 + S_(a + 30) * .06, y + C_(a + 30) * .06, h + .02), (x + .04 + S_(a) * .05, y + C_(a) * .05, h - .01)], tone(cols[(k + 1) % 2 * 2], 4)) for a in range(0, 360, 72)]; c.ball((x + .04, y, h + .02), .028, GLOWS[who], 1)
    [c.hull([(x, y, 0), (x + S_(a) * .22, y + C_(a) * .22, .20), (x + S_(a + 20) * .1, y + C_(a + 20) * .1, .04), (x + S_(a) * .12, y + C_(a) * .12, .16)], GREENL) for k in range(5) for x, y, a in [(r.uniform(-.3, .3), r.uniform(-.3, .3), r.uniform(0, 360))]]; return c
for who_, n_, e_ in (("silver", "Leafsilver", "It grows where a Silverbough fell, they say. It grows everywhere."), ("dusk", "Duskbloom", "It opens for the moon, and for anybody who sits still."), ("pale", "Quietcup", "White, with a little rain in it. Both sides wear one for the truce.")): piece(f"flower_{who_}", clip=0, low=False, label=n_, examine=e_, actions=["Pick"], light=(44, 10))(lambda who=who_: flower(who))
@piece("fern", clip=0, low=False, light=(30, 12))
def fern(): c = new(620); [curl(c, (0, 0, 0), (S_(a) * .5, C_(a) * .5, .22 + .1 * (k % 2)), .035, tone((22, 3, 42), 6 * (k % 3)), bend=(0, 0, .2), n=4, sides=3) for k, a in enumerate(range(0, 360, 40))]; return c
@piece("rootarch", size=(3, 1), clip=1, low=False)
def rootarch(): c = new(621); c.tube([((-1.5, 0, -.4), .42), ((-1.1, .05, .7), .30), ((0, 0, 1.35), .26), ((1.05, -.05, .8), .22), ((1.5, 0, -.4), .30)], 8, bark, flat=True); [c.tube([((-1.1 + .8 * k, 0, .9 + .3 * (k == 1)), .12), ((-1.3 + 1.1 * k, .5, 1.5), .03)], 5, bark, flat=True) for k in range(3)]; [c.rock((x, 0, z), (.7, .5, .16), W(MOSS), n=8) for x, z in ((-.4, 1.45), (.6, 1.3))]; return c
# ---------------------------------------------------------------- lent
for n_, more in dict(table={}, chair={}, bed={}, shelves={}, counter={}, rug={}, chest=dict(examine="Arrowheads, a comb, and a child's shoe that is older than most kingdoms."), candelabrum={}, fireplace={}, books=dict(examine="The history of the war. It stops every few pages, and starts again in another hand."), booth=dict(label="Bank booth", examine="Neither side will rob it. Neither side trusts the other to believe that."), range=dict(examine="Soup of leaves. It is better than it sounds."), furnace=dict(examine="It burns without smoke. Smoke tells people where you live."), anvil=dict(examine="The hammer is wrapped in cloth."), loom=dict(examine="Half a cloak, in a green that you lose when you look away."), desk={}, sickbed=dict(label="Bed", examine="Clean linen.")).items(): lend(SANCT, n_, **more)
for n_ in ("bench", "crates", "barrel", "sacks", "woodpile", "tuft", "reeds", "mushrooms", "weaponrack", "campfire", "boulder", "stone_small", "crag", "lilies", "dummy", "jetty", "ore_iron", "ore_coal", "ore_mithril", "ore_empty"): lend(SANCT, n_)
lend(SANCT, "waystone", "signpost", label="Waystone", examine="Leaves point one way, moons the other. Somebody has scratched a small arrow between them.", actions=["Read"])
