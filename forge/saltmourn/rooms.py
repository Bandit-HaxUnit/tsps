"""Inside things: furniture, the bank's counter, the tide caves and the drowned church (runs inside Blender)."""
from wild import *
@gear("table", size=(2, 1))
def table(): c = new(301); [beam(c, (x, y, 0), (x * .95, y, .62), .09, W(DECK)) for x in (-.8, .8) for y in (-.3, .3)]; [box(c, (-.95, -.42 + .21 * k, .62), (.95, -.23 + .21 * k, .70), tone(DECK, c.rng.uniform(-6, 6))) for k in range(4)]; lathe(c, None, (.3, .1, .70), [(.0, .02), (.13, .04)], 8, SILVER); c.tube([((-.4, -.1, .70), .07), ((-.4, -.1, .88), .06)], 7, W(LEAD)); candle(c, None, (.0, .15, .70), .14, .03); return c
@gear("maps", size=(2, 1), label="Harbour master's desk", examine="Tide tables. One night has been cut out with a knife.", actions=("Search",))
def maps(): c = new(302); box(c, (-.92, -.42, 0), (.92, .42, .68), lambda n, p: tone(OAK, 6 * (int(p.x * 3 + 9) % 2))); box(c, (-.98, -.48, .68), (.98, .48, .76), W(OAK)); c.hull([(x, y, z) for x in (-.6, .35) for y in (-.35, .3) for z in (.76, .775)], tone(CHALK, -10)); c.tube([((-.8, -.3, .80), .045), ((-.75, .35, .80), .045)], 6, CHALK); [c.tube([((.55, 0, .76), .11), ((.55, 0, .82), .09)], 8, BRONZE), candle(c, None, (.8, .25, .76), .16, .035)]; c.tube([((-.1, .05, .78), .02), ((.1, -.12, .78), .02)], 3, RUST); return c
@gear("bench", size=(2, 1), clip=0)
def bench(): c = new(303); box(c, (-.9, -.17, .34), (.9, .17, .42), W(DECK)); [box(c, (x - .06, -.15, 0), (x + .06, .15, .34), W(DECK)) for x in (-.7, .7)]; return c
@gear("hammock", size=(1, 2))
def hammock(): c = new(304); [beam(c, (0, y, 0), (0, y, 1.5), .11, W(DECK)) for y in (-.95, .95)]; rows = [[(x * .42, -.8 + 1.6 * u, 1.05 - .55 * math.sin(u * 3.14) + .16 * x * x) for x in np.linspace(-1, 1, 7)] for u in np.linspace(0, 1, 9)]; [lofted(c, rows, lambda n, p: tone((37, 2, 34), round(grain(p) * 6)), None, lambda p, s=s: (0, 0, s)) for s in (1, -1)]; [c.tube([((0, y * .95, 1.3), .025), ((0, y * .8, 1.05), .03)], 4, ROPE) for y in (-1, 1)]; c.rock((0, .45, .72), (.45, .3, .16), CHALK, n=9); return c
@gear("shelves")
def shelves():
    c = new(305); [box(c, (x - .04, -.05, 0), (x + .04, .42, 1.7), W(DECK)) for x in (-.45, .45)]; [box(c, (-.45, -.05, z), (.45, .42, z + .05), W(DECK)) for z in (.1, .55, 1.0, 1.45)]; r = c.rng
    for z in (.15, .60, 1.05, 1.5): [c.tube([((x, .15, z), .07), ((x, .15, z + .18), .06), ((x, .15, z + .28), .025)], 6, tone([(20, 4, 28), CHALK, (3, 4, 30), BRONZE][r.randrange(4)], 0), flat=True) for x in (-.28, 0, .27) if r.random() < .8]
    return c
@gear("counter")
def counter(): c = new(306); box(c, (-.5, -.28, 0), (.5, .28, .72), lambda n, p: tone((5, 2, 22), 7 * (int(p.x * 5 + 9) % 2))); box(c, (-.5, -.36, .72), (.5, .36, .82), W(OAK)); return c
@gear("booth", clip=2, label="Bank booth", examine="Your things are safe here. Dry, too, mostly.", actions=("Bank", "Collect"))
def booth():
    c = new(307); box(c, (-.5, -.28, 0), (.5, .28, .72), lambda n, p: tone((5, 2, 22), 7 * (int(p.x * 5 + 9) % 2))); box(c, (-.5, -.36, .72), (.5, .36, .82), W(OAK)); [beam(c, (x, 0, .82), (x, 0, 1.75), .035, BRONZE) for x in (-.36, -.18, .18, .36)]; box(c, (-.5, -.10, 1.75), (.5, .10, 1.95), W(OAK)); c.tube([((0, -.13, 1.85), .15), ((0, -.10, 1.85), .15)], 10, GOLD, flat=True); [c.tube([((-.35 + .1 * k, -.2, .82), .05), ((-.35 + .1 * k, -.2, .85 + .02 * k), .05)], 7, GOLD, flat=True) for k in range(3)]; return c
@gear("stove", size=(2, 1), label="Range", examine="It smells of eel.", actions=("Cook",))
def stove(): c = new(308); stones(c, 0, 0, 0, 0, 0, .1, SLAB) if False else box(c, (-.9, -.35, 0), (.9, .42, .75), W(SLAB), rough=.02); box(c, (-.95, -.40, .75), (.95, .45, .84), W(IRON, 6)); c.hull([(x, -.37, z) for x, z in ((-.4, .1), (.4, .1), (-.4, .5), (.4, .5), (0, .62))] + [(0, -.30, .3)], (5, 7, 50)); [c.tube([((x, -.30, .1), .10), ((x * 1.1, -.36, .5), 0)], 5, FLAME) for x in (-.18, .05, .2)]; c.tube([((.45, .05, .84), .22), ((.45, .05, 1.05), .27), ((.45, .05, 1.15), .20)], 9, W(IRON), flat=True); c.tube([((-.5, .25, .8), .14), ((-.5, .25, 2.0), .13)], 7, W(RUST), flat=True); fish(c, -.45, -.1, .82, .5, 20); return c
@gear("chest", size=(1, 1), label="Sea chest", examine="Locked, and not yours.")
def chest(): c = new(309); box(c, (-.40, -.26, 0), (.40, .26, .36), W(OAK)); c.hull([(x, .27 * math.cos(a), .36 + .27 * math.sin(a)) for x in (-.40, .40) for a in np.linspace(0, 3.14, 7)], W(OAK, 6)); [c.tube([((x - .03, 0, .36), .285), ((x + .03, 0, .36), .285)], 10, RUST, flat=True) and box(c, (x - .03, -.28, 0), (x + .03, .28, .36), RUST) for x in (-.28, .28)]; box(c, (-.07, -.31, .26), (.07, -.25, .42), BRONZE); return c
readable("log", lambda: log_(), label="Ship's log", examine="The last page is in another hand.")
def log_(): c = new(310); [beam(c, (x, .1, 0), (x * .6, .05, .95), .08, W(WET)) for x in (-.35, .35)]; m = rotation((-28, 0, 0)); q = lambda x, y, z: tuple(m @ A(x, y, z) + A(0, 0, .98)); c.hull([q(x, y, z) for x in (-.45, .45) for y in (-.30, .30) for z in (0, .05)], W(DECK)); [c.hull([q(s * x, y, z) for x, z in ((.01, .06), (.01, .15), (.36, .06), (.34, .11)) for y in (-.24, .24)], tone(CHALK, -8 + 5 * s)) for s in (-1, 1)]; [c.hull([q(s * .19 + a, y + e, .165 - .04 * abs(a + .1)) for a in (-.12, .1) for e in (-.008, .008)] + [q(s * .19, y, .15)], (5, 1, 20)) for s in (-1, 1) for y in (-.15, -.07, .01, .09)]; weed(c, (.35, -.25, .9), 4, .4); return c
# ---------------------------------------------------------------- the caves
@piece("nook", size=(5, 3), low=False, label="Smuggler's hole", examine="Under water twice a day. The perfect address.")
def nook(): return cave_mouth()
def cavewall(seed, w=4, h=1.9):
    c = new(seed); r = c.rng; c.rock((0, .1, h * .45), (w * 1.05, 1.4, h * 1.15), (33, 2, 22), n=18, square=.6)
    for k in range(20): z = r.uniform(0, h); c.rock((r.uniform(-.5, .5) * w, r.uniform(-.3, .3) - (z / h) ** 2 * .6, z), (r.uniform(1.0, 1.9), r.uniform(1.0, 1.5), r.uniform(.9, 1.7)), lambda n_, p, q=r.uniform(-8, 5): tone(SCUM if p.z < .5 else (33, 2, 26), q + round(grain(p, .4) * 5) + (6 if n_.z > .6 else 0)), turn=(r.uniform(-20, 20), r.uniform(-20, 20), r.uniform(0, 90)), n=11)
    return c
piece("cavewall", size=(4, 2), low=False)(lambda: cavewall(320)); piece("cavewall2", size=(4, 2), low=False)(lambda: cavewall(321))
@piece("stalagmite", clip=1)
def stalagmite(): c = new(322); r = c.rng; [c.tube([((x, y, 0), .24 * s), ((x, y, .5 * s), .15 * s), ((x + .02, y, 1.5 * s), 0)], 7, W((33, 2, 32), 7), flat=True) for x, y, s in ((0, .05, 1.0), (.28, -.15, .55), (-.25, -.2, .45))]; return c
@piece("glowcap", clip=0, light=(60, 0))
def glowcap():
    c = new(323); r = c.rng
    for k in range(6): x, y, h = r.uniform(-.35, .35), r.uniform(-.35, .35), r.uniform(.15, .5); c.tube([((x, y, 0), .03), ((x + .03, y, h), .025)], 5, (30, 2, 60)); lathe(c, None, (x + .03, y, h), [(.0, .09), (.08, .06), (.13, 0)], 7, (31, 6, 74), lining=(31, 5, 90))
    return c
@piece("ladder", clip=1, low=False, label="Ladder", examine="Up to the lighthouse, by the smell of lamp oil.", actions=("Climb-up",))
def ladder(): c = new(324); [beam(c, (x, .30, 0), (x, .12, 4.4), .08, W(DECK)) for x in (-.26, .26)]; [beam(c, (-.28, .30 - .012 * k, .28 + .30 * k), (.28, .30 - .012 * k, .28 + .30 * k), .05, W(SILVER)) for k in range(14)]; c.hull([(S_(a) * .7, .1 + C_(a) * .6, 4.4 + z) for a in range(0, 360, 40) for z in (0, .05)], (7, 5, 60)); return c
@piece("hatch", clip=0, label="Hatch", examine="A draught comes up through it, smelling of low tide.", actions=("Climb-down",))
def hatch(): c = new(325); box(c, (-.46, -.46, 0), (.46, .46, .05), W(IRON)); c.hull([(x, y, .055) for x in (-.36, .36) for y in (-.36, .36)] + [(0, 0, .05)], (33, 2, 6)); q = rotation((62, 0, 0)); [c.hull([tuple(q @ A(x, y, z) + A(0, .42, .05)) for x in (-.4 + .27 * k, -.15 + .27 * k) for y in (0, .8) for z in (0, .06)], tone(DECK, 6 * (k % 2))) for k in range(3)]; [beam(c, (x, .1, -.2), (x, .1, .4), .05, SILVER) for x in (-.2, .2)]; return c
@piece("caveexit", size=(3, 1), clip=2, low=False, label="Way out", examine="Grey light, and the sound of the sea.", actions=("Leave",))
def caveexit(): c = new(326); r = c.rng; [c.rock((1.35 * math.sin(a), 0, max(.2, 1.0 + 1.3 * math.cos(a))), (.9, 1.2, .9), tone((33, 2, 26), r.uniform(-7, 7)), turn=(0, 0, r.uniform(0, 90)), n=10) for a in np.linspace(-2.0, 2.0, 11)]; c.hull([(x, y, z) for y in (.1, .3) for x, z in ((-1, 0), (1, 0), (-.8, 1.5), (.8, 1.5), (0, 2))], (32, 2, 78)); return c
# ---------------------------------------------------------------- the church under the water
def nave(kind, seed):
    """Four tiles high: stone, a pilaster, or a tall window with the green sea behind it."""
    c = new(seed); x = -.5; h = 3.5; win = kind == "window"; hole = (lambda y, z: abs(y) < .30 and 1.0 < z < 2.5 + .6 * (1 - abs(y) / .30)) if win else None
    stones(c, -.5, .5, 0, h, x, .16, tone((34, 1, 30), 0), .42, seed, 7, hole)
    if win: box(c, (x - .03, -.30, 1.0), (x + .03, .30, 3.05), lambda n, p: tone([(31, 5, 44), (33, 5, 30), (22, 4, 34), (31, 4, 60)][int(p.z * 2.4 + p.y * 3 + 9) % 4], 0)); [beam(c, (x, y, 1.0), (x, y + .001, 3.05), .05, LEAD, .12) for y in (-.1, .1)]; [beam(c, (x, -.3, z), (x, .3, z), .04, LEAD, .12) for z in (1.5, 2.0, 2.5)]; box(c, (x - .24, -.36, .88), (x + .24, .36, 1.0), W(SLAB)); weed(c, (x + .2, 0, .95), 6, .6, seed, .2, (1, 0)); weed(c, (x - .2, 0, .95), 6, .6, seed, .2, (-1, 0))
    if kind == "pier": [box(c, (x - e, -.24, 0), (x + e, .24, h), W(tone(SLAB, -6), 6)) for e in (.34,)]; box(c, (x - .42, -.32, 0), (x + .42, .32, .35), W(SLAB)); box(c, (x - .42, -.32, 2.7), (x + .42, .32, 2.95), W(SLAB)); [barnacles(c, (x + s * .345, 0, 1.0), 12, .09, .04, seed=seed, axis="x", side=s) for s in (-1, 1)]
    return c
for k_, s_ in (("plain", 331), ("window", 332), ("pier", 333)): piece("nave_" + k_, shape=0, low=False)(lambda k=k_, s=s_: nave(k, s))
@piece("pillar", size=(2, 2), low=False, label="Pillar", examine="Thick enough to hide behind.")
def pillar(): c = new(334); r = c.rng; [c.tube([((0, 0, .5 + .55 * k), .62 + r.uniform(-.02, .02)), ((0, 0, 1.03 + .55 * k), .61 + r.uniform(-.02, .02))], 9, lambda n, p, q=r.uniform(-7, 5): tone(SCUM if p.z < 1.3 and grain(p) > -.2 else SLAB, q + round(grain(p) * 4)), phase=r.uniform(0, .3), flat=True) for k in range(6)]; [c.tube([((0, 0, z), a), ((0, 0, z + d), b)], 9, W(CHALK, 7), flat=True) for z, d, a, b in ((0, .5, .95, .75), (3.75, .35, .66, .95), (4.1, .3, .98, .98))]; [barnacles(c, (S_(a) * .62, C_(a) * .62, .9), 10, .25, .05, seed=a) for a in (180,)]; [weed(c, (S_(a) * .62, C_(a) * .62, 2.0), 6, .9, seed=a, out=(S_(a), C_(a))) for a in (200, 20, 100)]; return c
@piece("pew", size=(3, 1), clip=1)
def pew(): c = new(335); r = c.rng; box(c, (-1.4, -.1, .38), (1.4, .28, .46), W(WET, 6), rough=.02); box(c, (-1.4, .24, .4), (1.4, .33, 1.0), W(WET, 6), rough=.025); [box(c, (x - .06, -.16, 0), (x + .06, .36, 1.08), W(tone(WET, 6), 6)) for x in (-1.42, 1.42)]; weed(c, (-.6, -.1, .46), 6, .4, 1, .4); barnacles(c, (.7, -.12, .42), 9, .2); return c
@piece("altar", size=(3, 2), clip=1, label="Drowned altar", examine="A small handbell stands on it, quite dry.", actions=("Ring",))
def altar(): c = new(336); box(c, (-1.45, -.75, 0), (1.45, .85, .16), W(SLAB)); box(c, (-1.1, -.42, .16), (1.1, .5, .95), W(CHALK, 7)); box(c, (-1.25, -.52, .95), (1.25, .58, 1.10), W(CHALK, 6)); c.hull([(x, y, z) for x in (-.5, .5) for y, z in ((-.54, .35), (-.54, 1.12), (.59, 1.12), (-.50, 1.12), (-.50, .35))], tone((0, 4, 22), 0)); lathe(c, None, (0, -.1, 1.12), [(.03, .36), (.03, .22), (.10, .18), (.13, .05), (.17, 0)], 9, GOLD); [candle(c, None, (x, .15, 1.10), h, .05) for x, h in ((-.9, .3), (-.7, .18), (.75, .22), (.95, .34))]; weed(c, (1.0, -.5, 1.0), 7, .6); barnacles(c, (-.8, -.44, .5), 12, .25, .05); return c
@piece("churchexit", size=(3, 1), clip=2, low=False, label="Church door", examine="Out, while he is quiet.", actions=("Leave",))
def churchexit(): return church_door()
@piece("altar_small", size=(2, 1), clip=1, label="Lectern", examine="He keeps it lashed down. Habit.")
def altar_small(): c = new(337); cask(c, -.35, 0, 0, 1.1); cask(c, .35, 0, 0, 1.1); box(c, (-.95, -.36, .80), (.95, .36, .88), W(DECK)); [c.hull([(s * x, y, z) for x, z in ((.01, .89), (.01, .96), (.28, .89), (.26, .93)) for y in (-.2, .2)], CHALK) for s in (-1, 1)]; candle(c, None, (.7, 0, .88), .18, .04); candle(c, None, (-.7, 0, .88), .12, .04); return c
@piece("fallen_bell", size=(3, 3), clip=1, label="Church bell", examine="It has broken from its chain. It is swinging anyway.")
def fallen_bell(): from saltsea import bell; c = new(338); bell(c, None, (0, .1, 1.75), (.18, -.12, -1), 1.75); [c.rock((S_(a) * 1.05, C_(a) * 1.0, .06), (.5, .4, .28), tone(SLAB, a % 13 - 6), turn=(0, 0, a), n=8) for a in range(0, 360, 45)]; weed(c, (.5, -.6, 1.1), 7, .7); return c
