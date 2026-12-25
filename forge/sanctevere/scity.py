"""The city: its wall and gate, the terraces it climbs, houses, streets, the market, gardens, and the land outside (runs inside Blender)."""
from sbase import *
RISE = 2.25                                                   # from one terrace to the next
# ---------------------------------------------------------------- walls of houses
for name_, col_, seed_ in (("white", (9, 1, 98), 10), ("cream", (8, 2, 88), 20)):
    for j_, kind_ in enumerate(("window", "door", "plain", "pier")): piece(f"{name_}_{kind_}", shape=0, clip=0 if kind_ == "door" else 2, low=False)(lambda kind=kind_, col=col_, s=seed_ + j_: palazzo(kind, col, s))
def top(name, w, d, col=(9, 1, 98), turn=False, extra=None, **k):
    def make(): c = upper(w, d, col, **k); extra and extra(c); return turned(c) if turn else c
    piece(name, size=(d, w) if turn else (w, d), clip=0, up=UP, plane=1, low=False)(make)
CREAM = (8, 2, 88)
top("top_a", 7, 6, seed=1, pots=((.25, .15),)); top("top_b", 6, 7, CREAM, seed=2, pots=((-.2, .2),)); top("top_c", 10, 8, seed=3, tall=2.7, rise=1.7, balconies=(0, 1), pots=((.3, .2), (-.3, -.2)))
top("top_d", 9, 8, CREAM, seed=4, pots=((-.25, .22),), rise=1.6); top("top_e", 6, 6, seed=5, tall=2.2, pots=((.2, -.2),))
def innsign(c): beam(c, (-2.2, -4.5, 3.6), (-2.2, -5.7, 3.6), .10, W(OAKH)); ringmark(c, side(1, -2.2), -5.2, 2.95, .5, W(GILT), -.03, .03)
top("top_inn", 12, 9, CREAM, seed=6, tall=2.9, rise=1.9, balconies=(0, 2), pots=((.3, .2), (-.32, .2), (.05, -.2)), extra=innsign)
def gallery_top(c):
    q = side(0, 4); [column(c, x, -4.35, .02, WALLTOP + 2.7, .20) for x in (-7.6, -5.0, -2.4, 2.4, 5.0, 7.6)]; plate(c, q, [(-8.6, 4.8), (8.6, 4.8), (-8.6, 5.15), (8.6, 5.15)], 0, .75, W(WHITE)); plate(c, q, [(-3.2, 5.15), (3.2, 5.15), (0, 7.0)], .1, .68, W(WHITE2)); [c.hull([q(s * x, o, z) for x, z in ((3.4, 5.1), (3.4, 5.35), (0, 7.05), (0, 7.3)) for o in (0, .8)], W(GILT)) for s in (-1, 1)]; ringmark(c, q, 0, 5.85, .5, W(GILT), .66, .74)
top("top_gallery", 17, 8, gap=2.0, seed=7, tall=2.9, rise=1.7, pots=(), balconies=(), extra=gallery_top); top("top_archive", 15, 8, gap=1.9, seed=8, tall=2.7, rise=1.8, pots=((.3, .2),), balconies=(0,))
def keep_top(c):
    for x, y in ((-4.6, -6.9), (4.6, -6.9), (-4.6, 6.9), (4.6, 6.9)): c.tube([((x, y, 2.1), 1.05), ((x, y, 7.2), 1.0)], 9, W(WHITE2), flat=True); c.tube([((x, y, 7.2), 1.25), ((x, y, 7.7), 1.25)], 9, W(WHITE), flat=True); [box(c, (x + S_(a) * 1.1 - .14, y + C_(a) * 1.1 - .14, 7.7), (x + S_(a) * 1.1 + .14, y + C_(a) * 1.1 + .14, 8.1), W(WHITE)) for a in range(0, 360, 45)]; c.tube([((x, y, 7.7), .85), ((x, y, 10.2), 0)], 9, W(HONEY), flat=True); finial(c, x, y, 10.1, .7)
    [plate(c, side(0, 7.5), [(u - .5, 1.9), (u + .5, 1.9), (u - .5, 4.4), (u + .5, 4.4), (u, 1.4)], .02, .07, W(BLUE)) or ringmark(c, side(0, 7.5), u, 3.2, .36, W(GILT), .06, .10) for u in (-2.4, 2.4)]
top("top_keep", 10, 15, gap=2.2, seed=9, tall=2.8, rise=1.5, pots=(), balconies=(), extra=keep_top); top("top_palace", 12, 13, gap=2.0, seed=11, tall=3.2, rise=2.0, balconies=(0, 3), pots=((.3, .3), (-.3, .3)), extra=lambda c: bigdome(c, 0, 0, WALLTOP + 5.0, 2.6, 2.7, GILT, 14, 3))
top("top_rest", 11, 9, seed=12, tall=2.4, rise=1.6, pots=((.3, .2),))
# ---------------------------------------------------------------- the city wall
def ashlar(c, y0, y1, z0, z1, x=-.5, t=.42, col=WHITE2, h=.62):
    r = c.rng; z = z0; k = 0
    while z < z1 - .02:
        e = min(z + h, z1); m = (y0 + y1) / 2 + (.12 if k % 2 else -.12); [box(c, (x - t, a + .006, z + .008), (x + t, b - .006, e - .008), tone(col, r.uniform(-5, 4) - (8 if z < .5 else 0))) for a, b in ((y0, m), (m, y1))]; z = e; k += 1
def cwall(kind):
    c = new(40 + len(kind)); ashlar(c, -.5, .5, -.6 if kind != "door" else 2.5, 4.2);
    if kind == "door": [box(c, (-.94, s * .44 - .07, -.3), (-.06, s * .44 + .07, 2.5), W(WHITE)) for s in (-1, 1)]; box(c, (-.98, -.5, 2.42), (-.02, .5, 2.55), W(GILT))
    box(c, (-1.05, -.505, 4.2), (.05, .505, 4.42), W(WHITE)); box(c, (-1.0, -.505, 3.86), (0, .505, 3.95), W(GILT)); [box(c, (-.5 + s * .5 - .12, -.36, 4.42), (-.5 + s * .5 + .12, .16, 5.0), W(WHITE)) for s in (-1, 1)]
    if kind == "pier": [box(c, (-1.25, -.34, -.6), (.25, .34, z), W(WHITE)) for z in (3.4,)]; c.hull([(x, y, 3.4) for x in (-1.25, .25) for y in (-.34, .34)] + [(x, y, 4.1) for x in (-.95, -.05) for y in (-.34, .34)], W(WHITE2))
    if kind == "banner":
        for s in (-1, 1): q = lambda u, o, z, s=s: (-.5 + s * (.42 + o), u, z); plate(c, q, [(-.32, 3.7), (.32, 3.7), (.32, 1.5), (0, 1.1), (-.32, 1.5)], .02, .06, W(BLUE)); ringmark(c, q, 0, 2.6, .24, W(GILT), .05, .09); plate(c, q, [(-.38, 3.66), (.38, 3.66), (-.38, 3.76), (.38, 3.76)], .0, .12, W(GILT))
    return c
for k_ in ("plain", "pier", "banner", "door"): piece("cwall_" + k_, shape=0, clip=0 if k_ == "door" else 2, low=False)(lambda k=k_: cwall(k))
def spire(c, x, y, z, r, h, col=HONEY, n=8, fin=1.0):
    """Tiles in rings, with a gilded rib down every corner."""
    m = max(3, round(h / 1.1))
    for k in range(m): a, b = k / m, (k + 1) / m; c.tube([((x, y, z + h * a), r * (1 - a) + .04), ((x, y, z + h * b), max(.02, r * (1 - b)))], n, tone(col, 5 * (k % 2)), flat=True)
    [c.tube([((x + S_(t) * r, y + C_(t) * r, z), .05 * max(1, r)), ((x, y, z + h), .02)], 4, W(GILT)) for t in range(0, 360, 360 // n)]; fin and finial(c, x, y, z + h, fin)
@piece("walltower", size=(3, 3), clip=2, low=False)
def walltower():
    c = new(50); r = c.rng; [c.tube([((0, 0, z), 1.62 - .02 * z), ((0, 0, z + .98), 1.60 - .02 * z)], 10, tone(WHITE2, r.uniform(-4, 4) + 4 * (int(z) % 2)), flat=True) for z in range(-1, 7)]; c.tube([((0, 0, 5.4), 1.56), ((0, 0, 5.6), 1.56)], 10, W(GILT), flat=True); c.tube([((0, 0, 7), 1.55), ((0, 0, 7.4), 1.95), ((0, 0, 7.9), 1.95)], 10, W(WHITE), flat=True); [box(c, (S_(a) * 1.78 - .18, C_(a) * 1.78 - .18, 7.9), (S_(a) * 1.78 + .18, C_(a) * 1.78 + .18, 8.45), W(WHITE)) for a in range(0, 360, 36)]
    [lancet(c, lambda u, o, z, a=a: (S_(a) * (1.50 + o) + C_(a) * u, C_(a) * (1.50 + o) - S_(a) * u, z), 0, 3.2, .16, 1.3, glass=(39, 5, 26)) for a in range(0, 360, 90)]; spire(c, 0, 0, 7.9, 1.55, 3.6); return c
@piece("citygate", size=(9, 3), clip=0, low=False, label="The Open Gate", examine="It has not been closed in two thousand years. Nobody has ever wanted to get in badly enough, or out.", actions=["Read"])
def citygate():
    c = new(51)
    for s in (-1, 1):
        for z in range(-1, 8): box(c, (s * 3.5 - 1.0 + .02 * z, -1.35, z), (s * 3.5 + 1.0 - .02 * z, 1.35, z + .985), tone(WHITE2, c.rng.uniform(-4, 4)))
        box(c, (s * 3.5 - 1.2, -1.55, 7.98), (s * 3.5 + 1.2, 1.55, 8.4), W(WHITE)); box(c, (s * 3.5 - 1.08, -1.43, 6.6), (s * 3.5 + 1.08, 1.43, 6.78), W(GILT)); [box(c, (s * 3.5 + a * 1.0 - .18, b * 1.3 - .18, 8.4), (s * 3.5 + a * 1.0 + .18, b * 1.3 + .18, 9.0), W(WHITE)) for a in (-1, 0, 1) for b in (-1, 1)]; spire(c, s * 3.5, 0, 8.4, 1.05, 4.2, fin=1.1)
        for f in (0, 2): q = side(f, 1.35); u = s * 3.5 * (1 if f == 0 else -1); plate(c, q, [(u - .55, 6.2), (u + .55, 6.2), (u + .55, 2.9), (u, 2.2), (u - .55, 2.9)], .02, .08, W(BLUE)); ringmark(c, q, u, 4.6, .44, W(GILT), .07, .12)
        statue(c, (s * 2.15, -1.62, .9), .95, arms="open"); box(c, (s * 2.15 - .42, -2.0, -.3), (s * 2.15 + .42, -1.25, .9), W(WHITE))
    n = 10; pts = [(2.5 * math.cos(math.pi * k / n), 3.0 + 1.9 * math.sin(math.pi * k / n)) for k in range(n + 1)]; [c.hull([(x * f, y, 3.0 + (z - 3.0) * f) for y in (-1.2, 1.2) for x, z in (a, b) for f in (1, 1.28)], tone(WHITE, 5 * (k % 2)), flat=True) for k, (a, b) in enumerate(zip(pts, pts[1:]))]
    box(c, (-2.6, -1.15, 5.35), (2.6, 1.15, 6.5), W(WHITE2)); box(c, (-2.7, -1.3, 6.5), (2.7, 1.3, 6.75), W(WHITE)); [ringmark(c, side(f, 1.15), 0, 7.75, .95, W(GILT), -.06, .06) for f in (0,)]; beam(c, (0, -1.15, 6.7), (0, -1.15, 6.95), .3, W(GILT)); [plate(c, side(f, 1.15), [(-2.3, 5.55), (2.3, 5.55), (-2.3, 6.25), (2.3, 6.25)], .02, .05, W(GILT, 8)) for f in (0, 2)]; return c
# ---------------------------------------------------------------- the terraces
@piece("rampart", shape=0, clip=2, low=False)
def rampart():
    """The face of a terrace, a tile thick, with a balustrade along the top of it."""
    c = new(60); r = c.rng; [box(c, (-1.52, y0 + .005, z), (-.5 - .05 * (z < .3) * -1, y0 + .495, z + .745), tone(WHITE2, r.uniform(-5, 4))) for z in (-.75, 0, .75, 1.5) for y0 in (-.5, 0)]; box(c, (-1.55, -.505, RISE), (-.38, .505, RISE + .16), W(WHITE)); box(c, (-.52, -.505, RISE - .30), (-.42, .505, RISE - .20), W(GILT)); x = -.62
    [c.tube([((x, y, RISE + .16), .05), ((x, y, RISE + .34), .085), ((x, y, RISE + .62), .045)], 6, W(WHITE), flat=False) for y in (-.33, 0, .33)]; box(c, (x - .12, -.505, RISE + .62), (x + .12, .505, RISE + .74), W(WHITE)); return c
def pier_(topping):
    """Stands where two faces meet."""
    c = new(61); [box(c, (-.56, -.56, z), (.56, .56, z + .745), tone(WHITE2, 4 * (k % 2))) for k, z in enumerate((-.9, -.15, .6))]; box(c, (-.64, -.64, 1.3), (.64, .64, 1.55), W(WHITE)); box(c, (-.60, -.60, 1.12), (.60, .60, 1.2), W(GILT)); topping(c); return c
piece("pier_urn", clip=2, low=False)(lambda: pier_(lambda c: (lathe(c, None, (0, 0, 1.55), [(.22, 0), (.14, .16), (.40, .5), (.46, .72), (.36, .72)], 9, W(WHITE)), [c.rock((S_(a) * .22, C_(a) * .22, 2.35), (.42, .42, .36), tone([LEAFG, LEAFL, (9, 2, 106)][k % 3], 0), n=9) for k, a in enumerate(range(0, 360, 60))])))
piece("pier_statue", clip=2, low=False)(lambda: pier_(lambda c: statue(c, (0, 0, 1.55), 1.0, arms="pray")))
def stairway(w, d, rise=RISE):
    c = new(62); steps_(c, w - .5, -d / 2, d / 2, -rise / 2, rise / 2, d * 3, WHITE)
    for s in (-1, 1):
        c.hull([(s * (w / 2 - e), y, z) for e in (-.05, .32) for y, z in ((-d / 2, -rise / 2 - 1), (d / 2, -rise / 2 - 1), (-d / 2, -rise / 2 + .55), (d / 2, rise / 2 + .55))], W(WHITE2), flat=True); c.hull([(s * (w / 2 - e), y, z + u) for e in (-.12, .40) for y, z in ((-d / 2, -rise / 2 + .55), (d / 2, rise / 2 + .55)) for u in (0, .14)], W(WHITE), flat=True)
        for y, z in ((-d / 2, -rise / 2), (d / 2, rise / 2)): box(c, (s * (w / 2 - .13) - .32, y - .32, z - 1), (s * (w / 2 - .13) + .32, y + .32, z + .95), W(WHITE)); c.ball((s * (w / 2 - .13), y, z + 1.15), .24, W(GILT), 1)
    return c
piece("stairs_main", size=(9, 4), clip=0, low=False)(lambda: stairway(9, 4)); piece("stairs_side", size=(4, 4), clip=0, low=False)(lambda: stairway(4, 4))
# ---------------------------------------------------------------- the streets
@piece("lamp", clip=1, low=False, light=(44, 12))
def lamp():
    c = new(70); lathe(c, None, (0, 0, 0), [(.30, 0), (.28, .20), (.16, .30), (.10, .42)], 8, W(WHITE)); c.tube([((0, 0, .4), .06), ((0, 0, 2.3), .045)], 7, W(GILT)); [c.tube([((0, 0, 2.05), .03), ((s * .32, 0, 2.1), .03), ((s * .36, 0, 2.3), .025)], 5, W(GILT)) for s in (-1, 1)]
    for x, z in ((-.36, 2.28), (.36, 2.28), (0, 2.42)): c.tube([((x, 0, z), .06), ((x, 0, z + .04), .11), ((x, 0, z + .30), .10), ((x, 0, z + .42), .02)], 6, LIGHT); lathe(c, None, (x, 0, z), [(.12, .30), (.02, .46)], 6, GILT)
    return c
@piece("banner", clip=1, low=False)
def banner(): c = new(71); c.tube([((0, 0, 0), .24), ((0, 0, .3), .20)], 8, W(WHITE2)); c.tube([((0, 0, .3), .06), ((0, 0, 4.3), .045)], 6, W(GILT)); beam(c, (-.62, 0, 4.0), (.62, 0, 4.0), .06, W(GILT)); [plate(c, side(f, .02), [(-.55, 3.98), (.55, 3.98), (.55, 1.9), (0, 1.3), (-.55, 1.9)], 0, .03, W(BLUE)) or ringmark(c, side(f, .02), 0, 3.0, .40, W(GILT), .02, .06) or plate(c, side(f, .02), [(-.55, 3.55), (.55, 3.55), (-.55, 3.66), (.55, 3.66)], .02, .05, W(GILT)) for f in (0, 2)]; ringmark(c, side(0, 0), 0, 4.62, .28, W(GILT), -.03, .03); return c
@piece("bellpost", size=(2, 1), clip=1, low=False, label="Hour bell", examine="It rings for prayers, for supper, and for people who have been invited to rest.", actions=["Ring"])
def bellpost(): c = new(72); [box(c, (s * .8 - .13, -.13, 0), (s * .8 + .13, .13, 2.5), W(WHITE)) for s in (-1, 1)]; box(c, (-1.0, -.17, 2.5), (1.0, .17, 2.72), W(WHITE2)); finial(c, 0, 0, 2.75, .7); lathe(c, None, (0, 0, 1.45), [(.02, .95), (.16, .88), (.24, .50), (.30, .16), (.44, .0), (.38, .0)], 11, W(GILT)); c.tube([((0, 0, 1.6), .03), ((0, 0, 1.35), .07)], 5, IRONB); return c
@piece("fountain", size=(5, 5), clip=2, low=False, label="Fountain of the Open Hand", examine="A Hierarch pours water out for everybody. There are coins in it with the same face on both sides.", actions=["Look-into"])
def fountain():
    c = new(73); r = c.rng
    for k in range(16): a0, a1 = 22.5 * k + .5, 22.5 * (k + 1) - .5; [c.hull([(S_(a) * f, C_(a) * f, z) for a in (a0, a1) for f in fs for z in zs], tone(col, r.uniform(-5, 3)), flat=True) for fs, zs, col in (((2.0, 2.38), (0, .52), WHITE2), ((1.92, 2.46), (.52, .64), WHITE))]
    c.hull([(S_(a) * 2.02, C_(a) * 2.02, z) for a in range(0, 360, 20) for z in (.05, .42)], lambda n, p: tone((37, 4, 60), 8 if math.sin(math.hypot(p.x, p.y) * 9) > 0 else 0)); lathe(c, None, (0, 0, 0), [(.8, .3), (.45, .5), (.36, 1.0), (1.05, 1.35), (1.12, 1.45)], 14, W(WHITE)); c.tube([((0, 0, 1.40), 1.02), ((0, 0, 1.47), 1.02)], 14, (37, 4, 66)); statue(c, (0, 0, 1.4), 1.15, arms="open")
    [c.tube([((S_(a) * 1.05, C_(a) * 1.05, 1.42), .04), ((S_(a) * 1.35, C_(a) * 1.35, 1.2), .035), ((S_(a) * 1.55, C_(a) * 1.55, .45), .06)], 5, (37, 2, 90), alpha=80) for a in range(0, 360, 45)]; return c
@piece("statue_bless", clip=2, low=False, label="Statue of a Hierarch", examine="'ANSELIN, FORTY-FIRST OF THE LINE.' It could be any of them.", actions=["Study"])
def statue_bless(): c = new(74); box(c, (-.48, -.48, -.1), (.48, .48, .75), W(WHITE2)); box(c, (-.54, -.54, .75), (.54, .54, .88), W(WHITE)); statue(c, (0, 0, .88), 1.1, arms="bless"); return c
@piece("statue_pray", clip=2, low=False, label="Statue of a Hierarch", examine="'OSMUND, NINETEENTH OF THE LINE.' The sculptor had clearly seen the others.", actions=["Study"])
def statue_pray(): c = new(75); box(c, (-.48, -.48, -.1), (.48, .48, .75), W(WHITE2)); box(c, (-.54, -.54, .75), (.54, .54, .88), W(WHITE)); statue(c, (0, 0, .88), 1.1, arms="pray"); return c
@piece("dovecote", clip=2, low=False, label="Dovecote", examine="White doves. They fly over the wall every morning, and every evening they come back. They needn't.")
def dovecote():
    c = new(76); c.tube([((0, 0, 0), .20), ((0, 0, 1.6), .14)], 7, W(WHITE2)); c.tube([((0, 0, 1.6), .55), ((0, 0, 2.7), .52)], 8, W(WHITE), flat=True); spire(c, 0, 0, 2.7, .72, 1.0, fin=.5); c.tube([((0, 0, 1.6), .68), ((0, 0, 1.68), .68)], 8, W(GILT), flat=True)
    for k, a in enumerate(range(0, 360, 45)):
        q = lambda u, o, z, a=a: (S_(a) * (.50 + o) + C_(a) * u, C_(a) * (.50 + o) - S_(a) * u, z); plate(c, q, ogee(.09, .26, 1.8 + .45 * (k % 2)), 0, .03, SOOT)
        if k % 3 == 0: p = q(0, .16, 1.76); c.ball(p, .09, (9, 0, 116), 1, (1, 1.3, .9)); c.ball((p[0] + S_(a) * .08, p[1] + C_(a) * .08, p[2] + .09), .05, (9, 0, 118), 1)
    return c
@piece("signpost", clip=1, low=False, label="Signpost", examine="White letters, freshly painted. They are painted every month.", actions=["Read"])
def signpost(): c = new(77); c.tube([((0, 0, 0), .07), ((0, 0, 2.1), .05)], 6, W(GILT)); [c.hull([(s * x, y, z + u) for x, y in ((.05, -.05), (.05, .05), (.75, -.05), (.75, .05)) for u in (0, .2)] + [(s * .92, 0, z + .1)], W(WHITE)) for s, z in ((1, 1.7), (-1, 1.42), (1, 1.14))]; ringmark(c, side(0, 0), 0, 2.4, .22, W(GILT), -.02, .02); return c
@piece("notice", size=(2, 1), clip=1, low=False, label="Notice board", examine="Every notice is signed with a small gold ring.", actions=["Read"])
def notice(): c = new(78); [box(c, (s * .9 - .09, -.09, 0), (s * .9 + .09, .09, 1.9), W(WHITE)) for s in (-1, 1)]; box(c, (-.85, -.04, .75), (.85, .04, 1.75), W(PLANKH)); c.hull([(x, y, 1.85) for x in (-1.1, 1.1) for y in (-.25, .25)] + [(x, 0, 2.2) for x in (-1.0, 1.0)], W(HONEY)); [box(c, (x, -.07, z), (x + .3, -.04, z + .38), tone(WAX, 3 * k), turn=t) for k, (x, z, t) in enumerate(((-.7, 1.2, 0), (-.3, 1.15, 0), (.1, 1.25, 0), (.45, 1.1, 0), (-.5, .82, 0), (.15, .8, 0)))]; return c
lend(ASTER, "bench", clip=1); lend(ASTER, "crates"); lend(ASTER, "barrel"); lend(ASTER, "sacks"); lend(ASTER, "woodpile"); lend(ASTER, "cart"); lend(ASTER, "beehive", label="Beehive", examine="The bees are kept by the Almoner. So is everything else.")
@piece("well", size=(2, 2), clip=1, low=False, label="Well", examine="The water is clean and sweet. It has been, ever since the first Hierarch had the old one filled in.", actions=["Look-into"])
def well(): c = new(79); [c.rock((S_(a) * .74, C_(a) * .74, z), (.40, .30, .28), tone(WHITE2, c.rng.uniform(-6, 5)), (0, 0, -a), n=12, square=.4) for k, z in enumerate((.12, .36, .60)) for a in range(12 * (k % 2), 360, 30)]; c.tube([((0, 0, .30), .60), ((0, 0, .32), .60)], 12, (38, 4, 30)); [column(c, s * .86, 0, .5, 2.1, .09, 7) for s in (-1, 1)]; c.tube([((0, 0, 2.1), 1.2), ((0, 0, 2.2), 1.2)], 4, W(WHITE), flat=True); spire(c, 0, 0, 2.2, 1.15, .9, n=4, fin=.5); c.tube([((0, 0, 2.0), .012), ((0, 0, 1.0), .012)], 3, ROPE); lathe(c, None, (0, 0, .78), [(.12, 0), (.15, .24)], 8, W(PLANKH)); return c
def stall(name, label, examine, goods, seed):
    def make():
        c = new(seed); [c.tube([((x, y, 0), .055), ((x, y, 2.35 if y > 0 else 1.95), .045)], 6, W(GILT)) for x in (-1.38, 1.38) for y in (-.40, .42)]; box(c, (-1.42, -.46, .62), (1.42, .30, .74), W(WHITE)); box(c, (-1.36, -.42, 0), (1.36, -.34, .62), W(WHITE2)); [plate(c, side(0, .42), [(u - .28, .14), (u + .28, .14), (u - .28, .54), (u + .28, .54)], 0, .03, W(BLUE)) for u in (-.9, 0, .9)]; n = 9
        [c.hull([(-1.5 + 3.0 * (k + e) / n, y, z + u) for e in (0, 1) for y, z in ((-.66, 1.90), (.48, 2.42)) for u in (0, .03)], W(BLUE if k % 2 else (9, 1, 100))) for k in range(n)]; [c.hull([(-1.5 + 3.0 * (k + e) / n, -.67, z) for e in (0, 1) for z in (1.91, 1.74)] + [(-1.5 + 3.0 * (k + .5) / n, -.66, 1.62)], W((9, 1, 100) if k % 2 else GILT)) for k in range(n)]; goods(c); return c
    piece(name, size=(3, 1), clip=1, low=False, label=label, examine=examine, actions=["Trade"])(make)
stall("stall_bread", "Baker's stall", "White rolls with a ring pressed into the top. The poor get theirs for nothing.", lambda c: [c.rock((-1.1 + .3 * k, -.14 + .18 * (k % 2), .80), (.28, .26, .15), W((7, 4, 60)), n=11) for k in range(8)], 81)
stall("stall_cloth", "Vestment stall", "White wool, blue wool, and gold thread by the yard.", lambda c: [c.tube([((-1.05 + .42 * k, -.36, .85), .12), ((-1.05 + .42 * k, .2, .85), .12)], 8, W([WHITE, BLUE, GILT, (9, 1, 96), DBLUE, WHITE][k])) for k in range(6)], 82)
stall("stall_herbs", "Infirmarer's stall", "Everything in it is cheap. The church makes up the difference.", lambda c: [lathe(c, None, (-1.1 + .44 * k, -.08, .74), [(.10, 0), (.13, .12), (.05, .24), (.06, .30)], 8, [(20, 4, 36), SKY, GILT, (1, 5, 40), (30, 3, 50), BLUE][k]) for k in range(6)], 83)
stall("stall_relics", "Relic seller's stall", "Small gold rings, and knuckles of every Hierarch. There seem to be a great many knuckles.", lambda c: [ringmark(c, lambda u, o, z, k=k: (-1.1 + .37 * k + u, -.1 + .12 * (k % 2) + o, z), 0, .94, .15, W(GILT), -.02, .02) for k in range(7)], 84)
stall("stall_tools", "Tool stall", "Good plain things. The ring on the handle is only stamped on.", lambda c: [(c.tube([((-1.1 + .5 * k, -.3, .78), .03), ((-1.0 + .5 * k, .2, .80), .03)], 5, W(OAKH)), c.hull([(-1.2 + .5 * k + a, -.34 + b, .78 + d) for a in (0, .22) for b in (0, .10) for d in (0, .06)], W(STEEL))) for k in range(5)], 85)
stall("stall_fruit", "Orchard stall", "Lemons, mostly. It is always warm inside the wall.", lambda c: [c.ball((-1.15 + .17 * k, -.22 + .16 * (k % 3), .80 + .05 * (k % 2)), .085, [(9, 6, 68), (1, 5, 40), (13, 4, 44)][k // 5 % 3], 1) for k in range(14)], 86)
# ---------------------------------------------------------------- what grows
def cypress_(seed, h): c = new(seed); c.tube([((0, 0, 0), .12), ((0, 0, .7), .09)], 6, W(OAKH)); n = 8; [c.tube([((0, 0, .45 + (h - .45) * k / n), .10 + .46 * math.sin(math.pi * min(1, (k + .8) / n)) ** .7), ((0, 0, .45 + (h - .45) * (k + 1.4) / n), .03 + .34 * math.sin(math.pi * min(1, (k + 1.6) / n)) ** .7 if k < n - 1 else 0)], 8, tone(LEAFD, 6 * (k % 2) + 2), phase=.4 * k, flat=True) for k in range(n)]; return c
piece("cypress", clip=1, low=False)(lambda: cypress_(90, 4.6))
@piece("hedge", clip=1)
def hedge(): c = new(91); r = c.rng; box(c, (-.5, -.36, 0), (.5, .36, .92), W(LEAFD)); [c.rock((-.42 + .21 * (k % 5), -.30 + .30 * (k // 5), .86 + r.uniform(-.03, .04)), (.30, .36, .26), tone([LEAFG, LEAFD, LEAFL][k % 3], r.uniform(-4, 4)), n=8) for k in range(15)]; return c
@piece("roses", clip=0, label="White roses", examine="They grow all year. Old Fennick can't say why, and doesn't.", actions=["Pick"])
def roses(): c = new(92); r = c.rng; [c.rock((r.uniform(-.34, .34), r.uniform(-.34, .34), .2), (.42, .42, .5), tone(LEAFG, r.uniform(-6, 4)), n=9) for _ in range(5)]; [c.ball((r.uniform(-.44, .44), r.uniform(-.44, .44), r.uniform(.36, .58)), .085, tone((9, 1, 116) if k % 4 else (8, 4, 90), 0), 1) for k in range(11)]; return c
def lemon(seed):
    c = new(seed); t = trunk(c, 1.6, .14, (6, 2, 34), (.05, .0), 4, seed); crown(c, t + A(0, 0, .45), (1.7, 1.7, 1.4), [LEAFG, LEAFL, LEAFD], 8, 22, seed, .2); r = c.rng; [c.ball(tuple(t + A(S_(a) * .82, C_(a) * .82, h)), .10, (9, 6, 70), 1) for a, h in [(47 * k, r.uniform(.05, .9)) for k in range(10)]]; return c
def oliv(seed): c = new(seed); t = trunk(c, 1.9, .20, (7, 1, 48), (.25, .1), 5, seed); crown(c, t + A(0, 0, .5), (2.3, 2.2, 1.6), [(18, 2, 44), (20, 2, 36), (17, 2, 54)], 9, 22, seed, .25); return c
def birch(seed): c = new(seed); t = trunk(c, 2.6, .16, (9, 0, 96), (.1, .15), 4, seed, lambda n, p: (8, 0, 34) if int(p.z * 8 + 3 * grain(p, 2)) % 5 == 0 else tone((9, 0, 98), round(grain(p) * 4))); crown(c, t + A(0, 0, .6), (2.0, 2.0, 2.2), [(12, 4, 48), (10, 5, 54), (14, 4, 42)], 9, 22, seed, .2); return c
tree("lemon", "Lemon tree", "The leaves smell better than the lemons.", lambda: lemon(93), .14, (6, 2, 34)); tree("olive", "Tree", "An olive tree. It was old when the wall was built.", lambda: oliv(94), .20, (7, 1, 48)); tree("birch", "Tree", "White bark and gold leaves. Of course it has.", lambda: birch(95), .16, (9, 0, 90))
lend(ASTER, "tuft"); lend(ASTER, "reeds"); lend(ASTER, "mushrooms"); lend(ASTER, "hay"); lend(ASTER, "sheaf")
@piece("lilies", clip=0)
def lilies(): c = new(96); g = c.rng; [(c.tube([((x, y, -.02), .016), ((x, y, h), .012)], 3, LEAFG), [c.hull([(x, y, h), (x + S_(a + 24) * .05, y + C_(a + 24) * .05, h + .10), (x + S_(a - 24) * .05, y + C_(a - 24) * .05, h + .10), (x + S_(a) * .13, y + C_(a) * .13, h + .13)], (9, 1, 118)) for a in range(0, 360, 60)], c.ball((x, y, h + .06), .03, GILT, 1)) for x, y, h in [(g.uniform(-.36, .36), g.uniform(-.36, .36), g.uniform(.3, .6)) for _ in range(6)]]; return c
@piece("vine", size=(3, 1), clip=1, low=False, label="Vines", examine="White grapes. The church has the first pressing, and the city has all the rest.", actions=["Pick"])
def vine(): c = new(97); r = c.rng; [c.tube([((x, 0, -.1), .05), ((x, 0, 1.35), .04)], 5, W(PLANKH)) for x in (-1.35, 0, 1.35)]; [beam(c, (-1.4, 0, z), (1.4, 0, z), .03, W(OAKH)) for z in (.7, 1.25)]; [c.rock((x, r.uniform(-.16, .16), r.uniform(.65, 1.35)), (.46, .34, .30), tone([LEAFG, LEAFL, LEAFD][k % 3], r.uniform(-4, 4)), n=8) for k, x in enumerate(np.linspace(-1.3, 1.3, 13))]; [c.tube([((x, -.2, .92), .07), ((x, -.2, .70), .015)], 5, (12, 4, 66), flat=False) for x in np.linspace(-1.15, 1.15, 7)]; return c
@piece("pergola", size=(3, 3), clip=0, low=False)
def pergola(): c = new(98); r = c.rng; [column(c, x, y, 0, 2.3, .11, 8) for x in (-1.3, 1.3) for y in (-1.3, 1.3)]; [beam(c, (-1.6, y, 2.36), (1.6, y, 2.36), .12, W(WHITE)) for y in (-1.3, 1.3)]; [beam(c, (x, -1.6, 2.48), (x, 1.6, 2.48), .09, W(WHITE)) for x in np.linspace(-1.4, 1.4, 6)]; [c.rock((r.uniform(-1.5, 1.5), r.uniform(-1.5, 1.5), 2.58), (.6, .6, .28), tone([LEAFG, LEAFL][k % 2], r.uniform(-5, 5)), n=8) for k in range(16)]; [c.ball((r.uniform(-1.5, 1.5), r.uniform(-1.5, 1.5), 2.72), .10, (9, 1, 116), 1) for _ in range(14)]; return c
# ---------------------------------------------------------------- the knights' yard, and the pilgrims outside the gate
@piece("dummy", clip=1, low=False, label="Training post", examine="It wears a heretic's hat. Somebody has drawn a face on it, and somebody else has rubbed it out.")
def dummy(): c = new(100); c.tube([((0, 0, 0), .09), ((0, 0, 1.7), .07)], 6, W(PLANKH)); beam(c, (-.55, 0, 1.25), (.55, 0, 1.25), .10, W(PLANKH)); c.rock((0, 0, 1.0), (.5, .36, .8), W((8, 3, 60)), n=16); c.ball((0, 0, 1.62), .17, W((8, 3, 56)), 1); lathe(c, None, (0, 0, 1.70), [(.30, 0), (.10, .10), (0, .42)], 8, W(SHADE_)); return c
@piece("weaponrack", size=(2, 1), clip=1, low=False, label="Weapon rack", examine="Every blade is clean. They would like it to stay that way, and say so.")
def weaponrack(): c = new(101); [box(c, (s * .9 - .07, -.12, 0), (s * .9 + .07, .12, 1.5), W(OAKH)) for s in (-1, 1)]; [beam(c, (-.9, 0, z), (.9, 0, z), .08, W(OAKH)) for z in (.35, 1.3)]; [(c.tube([((x, -.08, .1), .025), ((x, .0, 1.95), .022)], 5, W(PLANKH)), c.hull([(x + a, .0 + b, z) for a, z in ((-.07, 1.95), (.07, 1.95), (0, 2.4)) for b in (-.02, .02)], W(STEEL))) for x in (-.6, -.25, .1, .45)]; return c
def tent_(col):
    c = new(102); z = 2.1; [c.hull([(s * 1.35, y, 0), (s * 1.35, y + .7, 0), (0, y, z), (0, y + .7, z)] + [(s * 1.30, y, 0), (s * 1.30, y + .7, 0)], W(col if k % 2 else (9, 1, 96)), flat=True) for s in (-1, 1) for k, y in enumerate((-1.4, -.7, 0, .7))]; c.hull([(x, 1.38, 0) for x in (-1.3, 1.3)] + [(0, 1.38, z - .05), (0, 1.36, 0)], W(WHITE2)); [c.hull([(s * 1.3, -1.38, 0), (s * .5, -1.42, 0), (0, -1.38, z - .05)] + [(s * 1.28, -1.36, 0)], W((9, 1, 90))) for s in (-1, 1)]; c.tube([((0, -1.45, 0), .045), ((0, -1.45, 2.5), .035)], 5, W(GILT)); ringmark(c, side(0, 1.45), 0, 2.75, .2, W(GILT), -.02, .02); return c
piece("tent", size=(3, 3), clip=1, low=False, label="Pilgrim's tent", examine="They have come from the other side of the world to be blessed. They will be.")(lambda: tent_(BLUE)); lend(ASTER, "campfire")
@piece("waystone", clip=1, label="Waystone", examine="A hand's width of white marble at every hundred steps.", actions=["Read"])
def waystone(): c = new(103); c.hull([(x * w, y * .18, z) for z, w in ((-.2, .34), (.9, .30)) for x in (-1, 1) for y in (-1, 1)] + [(x, y, 1.12) for x in (-.16, .16) for y in (-.18, .18)], W(WHITE)); ringmark(c, side(0, .18), 0, .72, .17, W(GILT), 0, .03); return c
@piece("lantern", clip=0, light=(50, 8), label="Candle lantern", examine="One for everybody who has gone to their rest. They fill the whole field.")
def lantern(): c = new(104); r = c.rng; [(c.tube([((x, y, 0), .10), ((x, y, .22 * s), .11)], 6, (8, 4, 92)), c.tube([((x, y, .22 * s), .12), ((x, y, .28 * s), .05)], 6, W(GILT))) for x, y, s in ((-.22, .15, 1), (.24, .22, 1.2), (.02, -.26, .9))]; return c
@piece("jetty", size=(2, 4), clip=0, plane=1, up=0)
def jetty(): c = new(105); [box(c, (-.95, -2 + .4 * k + .02, -.10), (.95, -2 + .4 * (k + 1) - .02, 0), tone(PLANKH, c.rng.uniform(-6, 6))) for k in range(10)]; [c.tube([((x, y, -2.0), .09), ((x, y, .5), .08)], 6, W(WHITE3)) for x in (-.95, .95) for y in (-1.9, 0, 1.9)]; return c
# ---------------------------------------------------------------- the land outside
def chalk(n, p): return tone((18, 3, 40) if n.z > .62 and p.z > .9 else (8, 1, 84), 7 * n.z + 4 * n.x + round(grain(p, .2) * 4))
def crag_(seed, parts): c = new(seed); [c.rock(at, s, chalk, t, n=22, square=.5, rough=.2) for at, s, t in parts]; return c
piece("boulder", clip=2, size=(2, 2))(lambda: crag_(110, (((0, 0, .45), (1.7, 1.5, 1.4), (8, 5, 20)), ((.5, -.4, .2), (.9, .8, .7), (0, 0, 60))))); piece("stone_small", clip=1)(lambda: crag_(111, (((0, 0, .16), (.82, .74, .58), (4, 5, 20)),)))
piece("crag", clip=2, size=(4, 4), low=False)(lambda: crag_(112, (((0, 0, 1.6), (2.8, 2.5, 5.6), (5, 6, 10)), ((1.1, .7, .8), (1.8, 1.8, 3.2), (0, -8, 40)), ((-1.1, -.8, .6), (1.9, 1.7, 2.4), (6, 8, 70)), ((.8, -1.2, .35), (1.4, 1.2, 1.4), (0, 0, 20)), ((-1.0, 1.1, 1.0), (1.6, 1.6, 3.8), (-6, 4, 0)))))
@piece("marbleblock", size=(2, 2), clip=2, label="Cut marble", examine="Squared, numbered, and waiting for a Hierarch to be carved out of it. They only ever need the one drawing.")
def marbleblock(): c = new(113); box(c, (-.85, -.6, 0), (.75, .55, .9), W(WHITE)); box(c, (-.5, -.45, .9), (.6, .4, 1.6), W(WHITE2), turn=9); [beam(c, (x, -.85, .03), (x, .8, .03), .10, W(PLANKH)) for x in (-.6, .5)]; return c
for o_ in ("iron", "coal", "mithril", "empty"): lend(ASTER, "ore_" + o_)
