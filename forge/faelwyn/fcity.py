"""The citadel: a white tower on a hill in the middle, that neither side built and neither can keep (runs inside Blender).
It is all on the ground's own plane, so that it is drawn from anywhere; what is walked on at the top is the map's second floor."""
from fbase import *
from fbase import _ring
TOP = 9.0; RISE_ = (112 - 54) / 16
marble = lambda n, p: tone(WHITE2, round(grain(p, .35) * 6) + round(6 * n.z) - (12 if grain(p, .16) > .75 else 0))
def ring8(c, rows, col, turn=22.5, n=8):
    for (r0, z0), (r1, z1) in zip(rows, rows[1:]): c.hull([(S_(turn + 360 * k / n) * r, C_(turn + 360 * k / n) * r, z) for k in range(n) for r, z in ((r0, z0), (r1, z1))], col, flat=True)
@piece("cit_tower", size=(13, 13), clip=2, low=False, label="The White Citadel", examine="Nobody remembers who built it. It has been taken four thousand times. It has never once been held for a year.", light=(26, 18))
def cit_tower():
    c = new(701); r = c.rng; ring8(c, [(7.0, -1.2), (6.9, .3), (6.5, .55)], W(WHITE3)); ring8(c, [(6.4, .55), (5.5, 2.6), (5.1, 5.0), (5.5, 6.9)], marble); ring8(c, [(5.5, 6.9), (6.6, 7.7), (8.4, 8.45), (9.6, 8.62)], W(WHITE2))
    for k in range(8):                                        # ribs like roots at the corners, that open into the crown
        a = 22.5 + 45 * k; c.tube([((S_(a) * 7.2, C_(a) * 7.2, -.8), .55), ((S_(a) * 6.4, C_(a) * 6.4, 1.2), .36), ((S_(a) * 5.4, C_(a) * 5.4, 3.6), .27), ((S_(a) * 5.4, C_(a) * 5.4, 6.2), .27), ((S_(a) * 7.2, C_(a) * 7.2, 7.8), .32), ((S_(a) * 9.4, C_(a) * 9.4, 8.5), .22)], 7, W(WHITE), flat=True)
    for k in range(8):                                        # tall windows, all dark but one
        a = 45 * k; q = lambda u, o, z, a=a: (S_(a) * (o + 0) + C_(a) * u, C_(a) * (o + 0) - S_(a) * u, z); at = lambda z: 5.0 + .10
        if k == 4: continue                                   # the door is on the south side
        for z, h, o in ((1.2, 3.0, 5.25), (4.9, 1.5, 4.72)):
            w = .42; pts = [(-w, z), (w, z), (w, z + h * .7), (0, z + h), (-w, z + h * .7)]; plate(c, q, [(u * 1.4, z - .1 + (y - z) * 1.09) for u, y in pts], -.4 + o, .10 + o, W(WHITE)); plate(c, q, pts, o, .16 + o, (10, 3, 104) if (k, z) == (2, 4.9) else (44, 2, 26 + 6 * (k % 3))); plate(c, q, [(-.03, z), (.03, z), (.03, z + h * .95), (-.03, z + h * .95)], o + .1, o + .22, W(SILVER))
    for j in range(26): a = 14 * j; b = a + 14; z = 1.0 + j * .24; rr = lambda z: np.interp(z, [.5, 2.6, 5.0, 6.9, 8], [6.35, 5.42, 5.02, 5.4, 6.6]) + .12; c.tube([((S_(a) * rr(z), C_(a) * rr(z), z), .11), ((S_(b) * rr(z + .24), C_(b) * rr(z + .24), z + .24), .11)], 5, W(BARK), flat=True); j % 2 == 0 and leafcloud_(c, (S_(a) * (rr(z) + .15), C_(a) * (rr(z) + .15), z + .1), r, j)
    return c
def leafcloud_(c, at, r, j): cols = LEAVES[("silver", "dusk", "pale")[j // 2 % 3]]; x, y, z = at; [c.hull([(x, y, z), (x + S_(a) * .35, y + C_(a) * .35, z + .05), (x + S_(a + 25) * .2, y + C_(a + 25) * .2, z + .2), (x + S_(a + 10) * .55, y + C_(a + 10) * .55, z - .2)], cols[k % 4]) for k, a in enumerate(range(j * 9, j * 9 + 360, 90))]
@piece("cit_deck", size=(19, 19), clip=0, low=False, floats=True, light=(30, 14))
def cit_deck():
    """The crown: two halves of one floor, a leaf laid into the west and a moon into the east, and a ring in the middle where they meet."""
    c = new(702); rings = [1.6, 3.2, 4.9, 6.6, 8.2, 9.75]; c.tube([((0, 0, TOP - .14), 1.6), ((0, 0, TOP), 1.6)], 16, W(WHITE), flat=True); n8 = lambda a, q: q * (1 / max(abs(C_((a % 45) - 22.5)), .9) * .955 if q > 8 else 1)
    for j, (a0, a1) in enumerate(zip(rings, rings[1:])):
        n = 16 + 8 * (j > 1)
        for k in range(n): s, t = 360 * k / n, 360 * (k + 1) / n; m = (s + t) / 2; west = S_(m) < 0; tint = (21, 1, 92) if west else (47, 1, 90); c.hull([(S_(v) * n8(v, q), C_(v) * n8(v, q), z) for v in (s + .25, t - .25) for q in (a0 + .015, a1 - .015) for z in (TOP - .14, TOP)], tone(tint if (j * 2 + k) % 3 == 0 else WHITE2, c.rng.uniform(-4, 4)), flat=True)
    up = lambda u, o, z: (u, z, TOP + o); leafsign(c, lambda u, o, z: (u - 5.0, z, TOP + o), 0, 0, 1.5, SILVER, 0, .02); moonsign(c, lambda u, o, z: (u + 5.0, z, TOP + o), 0, 0, 1.4, VIOLETL, 0, .02); _ring(c, up, 0, 0, 1.2, W(SILVER2), 0, .02); return c
@piece("cit_crown", size=(19, 19), clip=0, low=False, floats=True, light=(30, 14))
def cit_crown():
    """The parapet, eight boughs of stone that bend up over it, and the light they hold."""
    c = new(703); R = 9.9
    for k in range(8):
        a = 22.5 + 45 * k; b = a + 45; P = lambda v, q, z: (S_(v) * q, C_(v) * q, z); A0, B0 = A(*P(a, R, 0)), A(*P(b, R, 0)); lerp = lambda t, z: tuple(A0 + (B0 - A0) * t + A(0, 0, z)); who = "silver" if S_(a + 22.5) < -.01 else "dusk"
        c.hull([tuple(A(*lerp(t, z)) * A(f, f, 1)) for t in (0, 1) for z in (TOP - .35, TOP + .12) for f in (.985, 1.03)], W(WHITE)); c.tube([(lerp(0, TOP + .78), .10), (lerp(1, TOP + .78), .10)], 6, W(WHITE)); [c.tube([(lerp(t, TOP + .1), .07), (lerp(t, TOP + .42), .11), (lerp(t, TOP + .75), .06)], 6, W(WHITE), flat=False) for t in np.linspace(.12, .88, 6)]; lantern_(c, *lerp(.5, TOP + 1.25), who, 1.0, .02)
        c.tube([(P(a, R, TOP - 1.0), .50), (P(a, R + .25, TOP + 1.6), .34), (P(a, R + .3, TOP + 4.2), .26), (P(a, R - .9, TOP + 7.0), .18), (P(a, R - 3.0, TOP + 9.0), .05)], 7, W(WHITE), flat=True); c.tube([(P(a, R + .3, TOP + 3.6), .16), (P(a + 6, R + 1.3, TOP + 5.4), .10), (P(a + 8, R + 1.1, TOP + 7.0), .02)], 5, W(WHITE), flat=True)
        for z, q in ((2.4, .3), (4.6, .2)): leafcloud_(c, P(a, R + q, TOP + z), c.rng, 2 * k)
    shard(c, (0, 0, TOP + 9.4), 3.4, .55, (10, 1, 122), n=6); shard(c, (0, 0, TOP + 9.5), -1.3, .5, (10, 1, 112), n=6); return c
def hung(who):
    """Three cloths as long as the tower: whoever holds the citadel hangs theirs."""
    c = new(705)
    for f in (0, 1, 3):
        for s in ((-1, 1) if f == 0 else (0,)):
            u0 = s * 3.7; q = side(f, 9.0 if f else 8.9); w = 1.05; g = [7.9, 6.4, 4.9, 3.4, 2.2]
            for a, b in zip(g, g[1:]): c.hull([q(u0 + e * w, o + .10 * math.sin(z * 1.3), z) for e in (-1, 1) for z in (a, b) for o in (0, .05)], W(MAIN[who] if round(a * 10) % 3 else tone(MAIN[who], 3)), flat=True)
            plate(c, q, [(u0 - w, 2.2), (u0 + w, 2.2), (u0, 1.1)], -.03, .06, W(MAIN[who])); beam(c, q(u0 - w - .15, .02, 7.95), q(u0 + w + .15, .02, 7.95), .14, W(TRIM[who])); sign(who, c, q, u0, 5.3, .85, TRIM[who], .10, .17); [plate(c, q, [(u0 + e * w, z) for e in (-1, 1) for z in (y, y + .12)], .06, .14, W(TRIM[who])) for y in (7.3, 2.5)]
    return c
for who_ in ("silver", "dusk"): piece(f"cit_flag_{who_}", size=(17, 17), clip=0, low=False, floats=True, light=(30, 14))(lambda who=who_: hung(who))
@piece("cit_door", size=(3, 1), clip=1, low=False, label="Citadel door", examine="It has been broken down so often that they stopped hanging a door in it. There is a stair.", actions=["Climb", "Look-at"])
def cit_door():
    c = new(706); pts = [(-1.05, -.3), (1.05, -.3), (1.05, 1.9), (0, 3.1), (-1.05, 1.9)]; q = side(0, -.30); plate(c, q, [(u * 1.34, z * 1.12) for u, z in pts], -.6, .30, W(WHITE)); plate(c, q, pts, .2, .34, (44, 1, 10)); [plate(c, q, [(-.8 + .06 * k, .0 + .2 * k), (.8 - .06 * k, .0 + .2 * k), (.8 - .06 * k, .2 + .2 * k), (-.8 + .06 * k, .2 + .2 * k)], .33, .40, tone(WHITE3, -8 * k)) for k in range(6)]; leafsign(c, q, -.62, 2.95, .34, SILVER, .3, .38); moonsign(c, q, .62, 2.95, .32, VIOLETL, .3, .38); [lantern_(c, s * 1.3, .05, 1.9, "pale", 1.2, .2) for s in (-1, 1)]; return c
@piece("cit_stairdown", size=(3, 1), clip=1, plane=1, low=False, label="Stair", examine="Down, past everybody who has ever stood here.", actions=["Climb-down"])
def cit_stairdown(): c = new(707); box(c, (-1.2, -.45, .0), (1.2, .45, .05), (44, 1, 8)); [box(c, (-1.05 + .06 * k, -.4 + .15 * k, .04), (1.05 - .06 * k, -.25 + .15 * k, .10 - .012 * k), tone(WHITE2, -10 * k)) for k in range(5)]; [box(c, lo, hi, W(WHITE)) for lo, hi in (((-1.45, -.5, 0), (-1.15, .5, .42)), ((1.15, -.5, 0), (1.45, .5, .42)), ((-1.45, .36, 0), (1.45, .5, .42)))]; [lantern_(c, s * 1.3, 0, .95, "pale", .8, .02) for s in (-1, 1)]; return c
@piece("cit_rail", shape=0, clip=1, low=False)
def cit_rail(): c = new(708); x = -.5; box(c, (x - .16, -.5, -.6), (x + .16, .5, .16), W(WHITE2)); [c.tube([((x, y, .16), .055), ((x, y, .42), .10), ((x, y, .70), .055)], 6, W(WHITE), flat=False) for y in (-.33, 0, .33)]; box(c, (x - .14, -.5, .70), (x + .14, .5, .84), W(WHITE)); return c
def cstairs(w, d, rise=RISE_):
    c = new(709); n = d * 3; [box(c, (-w / 2 + .3, -d / 2 + d * k / n, -rise / 2 - 1), (w / 2 - .3, -d / 2 + d * (k + 1) / n, -rise / 2 + rise * (k + 1) / n), tone(WHITE2, 5 * (k % 2) + c.rng.uniform(-2, 2))) for k in range(n)]
    for s in (-1, 1):
        x = s * (w / 2 - .12); c.hull([(x + e, y, z) for e in (-.24, .24) for y, z in ((-d / 2, -rise / 2 - 1.2), (d / 2, rise / 2 - 1.2), (-d / 2, -rise / 2 + .5), (d / 2, rise / 2 + .5))], W(WHITE3), flat=True); curl(c, (x, -d / 2 - .1, -rise / 2 + .6), (x, d / 2, rise / 2 + .75), .15, W(BARK), bend=(0, 0, .12)); [c.tube([((x, y, z - .6), .30), ((x, y, z + 1.0), .20), ((x, y, z + 1.8), .05)], 7, W(WHITE), flat=True) or lantern_(c, x, y - .0, z + 2.3, "pale", 1.1, .1) for y, z in ((-d / 2, -rise / 2), (d / 2, rise / 2))]
    return c
piece("cit_stairs", size=(9, 6), clip=0, low=False, floats=True)(lambda: cstairs(9, 6)); piece("cit_stairs_side", size=(5, 6), clip=0, low=False, floats=True)(lambda: cstairs(5, 6))
@piece("cit_arch", size=(9, 1), clip=0, low=False, floats=True)
def cit_arch(): c = new(710); [c.tube([((s * 4.0, 0, -.6), .55), ((s * 3.9, 0, 1.4), .36), ((s * 3.4, 0, 3.8), .30), ((s * 1.8, 0, 5.4), .24), ((0, 0, 5.9), .18)], 7, W(WHITE), flat=True) for s in (-1, 1)]; [c.tube([((s * 3.8, 0, 2.6), .22), ((s * 4.6, 0, 4.6), .14), ((s * 4.2, 0, 6.4), .02)], 6, W(WHITE), flat=True) for s in (-1, 1)]; [lantern_(c, x, 0, z, w, 1.3, .5) for x, z, w in ((-2.2, 4.4, "silver"), (0, 5.2, "pale"), (2.2, 4.4, "dusk"))]; return c
@piece("cit_pillar", clip=2, low=False, label="Broken pillar", examine="Cut through by one stroke, or by four thousand.")
def cit_pillar(): c = new(711); c.tube([((0, 0, -.2), .46), ((0, 0, .25), .44), ((0, 0, .3), .30), ((.02, 0, 1.6), .28), ((.06, .04, 1.95), .16)], 9, W(WHITE2), flat=True); c.tube([((-.3, -.3, .0), .05), ((.25, -.3, 1.0), .05), ((.3, .2, 1.6), .03)], 5, W(BARK)); return c
