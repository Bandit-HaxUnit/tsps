"""Inside things: homes, the counting house, the chapel, the workshop and its machines, Yule's hall and the inside of the Sack (runs inside Blender)."""
from ywild import *
from kit import Rig
WOOD = lambda n, p: tone(LOG2, 6 * (int(p.x * 5 + 40) % 2) - 3)
@piece("table", size=(2, 1), clip=1)
def table(): c = new(301); [beam(c, (x, y, 0), (x, y, .62), .10, W(LOG)) for x in (-.78, .78) for y in (-.28, .28)]; box(c, (-.95, -.42, .62), (.95, .42, .72), WOOD); box(c, (-.95, -.14, .72), (.95, .14, .73), RED); lathe(c, None, (.35, .02, .73), [(.0, .16), (.05, .20)], 9, W(GREYW)); c.rock((.35, .02, .84), (.3, .28, .2), (5, 4, 34), n=10); candle(c, None, (-.2, .05, .73), .2, .035); c.tube([((-.6, -.1, .73), .06), ((-.6, -.1, .92), .07)], 7, (2, 3, 26)); return c
@piece("chair", clip=1)
def chair(): c = new(302); [beam(c, (x, y, 0), (x, y, .42 if y < 0 else 1.05), .06, W(LOG)) for x in (-.2, .2) for y in (-.2, .2)]; box(c, (-.24, -.24, .42), (.24, .24, .48), WOOD); box(c, (-.22, .17, .62), (.22, .23, 1.02), W(LOG2)); return c
@piece("bed", size=(1, 2), clip=1)
def bed(): c = new(303); box(c, (-.42, -.9, .18), (.42, .9, .38), W(LOG2)); [beam(c, (x, y, 0), (x, y, h), .10, W(LOG)) for x in (-.42, .42) for y, h in ((-.9, .7), (.9, 1.05))]; box(c, (-.42, .84, .4), (.42, .92, .95), W(LOG2)); c.hull([(x, y, z) for x in (-.40, .40) for y in (-.85, .45) for z in (.38, .55)] + [(0, -.2, .62)], lambda n, p: (0, 5, 26) if (int(p.x * 5 + 20) + int(p.y * 5 + 20)) % 2 else (18, 3, 20)); c.rock((0, .65, .50), (.62, .36, .20), (8, 0, 78), n=10); return c
@piece("cot", size=(1, 2), clip=1, label="Small bed", examine="Made neatly. Under the pillow there is a knife, a biscuit and a list.", actions=("Search",))
def cot(): c = new(304); box(c, (-.34, -.75, .16), (.34, .7, .32), W(LOG2)); [beam(c, (x, y, 0), (x, y, .75), .07, W(LOG)) for x in (-.34, .34) for y in (-.75, .7)]; c.hull([(x, y, z) for x in (-.32, .32) for y in (-.7, .3) for z in (.32, .46)] + [(0, -.2, .52)], (37, 3, 30)); c.rock((0, .5, .42), (.46, .28, .16), (8, 0, 78), n=9); doll(c, (.12, .10, .72), .4, 1); return c
@piece("shelves", clip=1)
def shelves(): c = new(305); r = c.rng; [box(c, (x - .04, -.02, 0), (x + .04, .42, 1.75), W(LOG2)) for x in (-.45, .45)]; [box(c, (-.45, -.02, z), (.45, .42, z + .05), W(LOG2)) for z in (.1, .55, 1.0, 1.45)]; [c.tube([((x, .18, z), .07), ((x, .18, z + .18), .06), ((x, .18, z + .26), .03)], 6, [(0, 4, 26), (8, 1, 60), (18, 3, 24), GOLD_][r.randrange(4)], flat=True) for z in (.15, .60, 1.05, 1.5) for x in (-.28, 0, .27) if r.random() < .85]; return c
@piece("counter", clip=1)
def counter(): c = new(306); box(c, (-.5, -.28, 0), (.5, .28, .74), WOOD); box(c, (-.5, -.36, .74), (.5, .36, .84), W(LOG)); return c
@piece("booth", clip=1, label="Bank booth", examine="They keep what you give them, and never ask where you got it. They expect the same.", actions=("Bank", "Collect"))
def booth(): c = new(307); box(c, (-.5, -.28, 0), (.5, .28, .74), WOOD); box(c, (-.5, -.36, .74), (.5, .36, .84), W(LOG)); [beam(c, (x, 0, .84), (x, 0, 1.8), .035, GOLD_) for x in (-.38, -.19, .19, .38)]; box(c, (-.5, -.10, 1.8), (.5, .10, 1.98), W(LOG)); wreath(c, (0, -.12, 1.72), .14); [c.tube([((-.35 + .1 * k, -.2, .84), .05), ((-.35 + .1 * k, -.2, .87 + .02 * k), .05)], 7, GOLD_, flat=True) for k in range(3)]; return c
def hearthstone(c, w, fire, h=2.2): r = c.rng; [box(c, (s * w * .42 - .22, -.32, .24 * k), (s * w * .42 + .22, .46, .24 * k + .23), tone(ROCK2, r.uniform(-9, 7)), rough=.012) for s in (-1, 1) for k in range(4)]; box(c, (-w * .55, -.40, .96), (w * .55, .46, 1.12), W(LOG)); c.hull([(x, y, z) for x, y, z in [(s * w * .48, q, 1.12) for s in (-1, 1) for q in (-.3, .46)] + [(s * w * .24, q, h) for s in (-1, 1) for q in (.05, .46)]], W(ROCK, 7), flat=True); box(c, (-w * .4, .30, 0), (w * .4, .44, .96), BLACK); [c.tube([((x, 0, .1), .08), ((-x, .15, .22), .07)], 6, W(BARK)) for x in (-.3, .3)]; fire and [c.tube([((x, .05, .15), .13), ((x * 1.2, .05, .4), .13), ((x * .6, .08, h_), 0)], 6, col) for x, h_, col in ((0, .86, FLAME), (.2, .66, (5, 7, 74)), (-.2, .70, (6, 7, 82)))]
@piece("range", size=(2, 1), clip=2, label="Range", examine="Somebody has left a goose in it. It has been done for years.", actions=("Cook",), light=(32, 14))
def range_(): c = new(308); hearthstone(c, 1.9, True); c.tube([((0, -.05, .62), .02), ((0, -.05, .95), .02)], 3, IRON); lathe(c, None, (0, -.08, .42), [(.0, .06), (.05, .16), (.20, .17)], 9, W(IRON)); [c.tube([((-.6 + .3 * k, -.42, 1.02), .05), ((-.6 + .3 * k, -.44, .72), .06), ((-.52 + .3 * k, -.46, .68), .05)], 5, [RED, (18, 4, 22), (8, 0, 80), RED, (37, 3, 32)][k]) for k in range(5)]; candle(c, None, (.8, -.1, 1.12), .2, .04); return c
@piece("furnace", size=(2, 2), clip=2, low=False, label="Furnace", examine="It melts lead for soldiers. The lead ones.", actions=("Smelt",), light=(30, 16))
def furnace(): c = new(309); c.tube([((0, 0, 0), .95), ((0, 0, 1.2), .85), ((0, 0, 1.9), .42), ((0, 0, 3.0), .34)], 9, lambda n, p: tone(ROCK2, 8 * (int(p.z * 4) % 2) - 4 + round(grain(p) * 5)), flat=True); c.hull([(x, -.98, z) for x, z in ((-.38, .15), (.38, .15), (-.38, .62), (.38, .62), (0, .92))] + [(0, -.7, .4)], (5, 7, 60)); [c.tube([((S_(a) * .92, C_(a) * .92, z), .05) for a in range(0, 361, 40)], 4, IRON) for z in (.1, 1.15)]; return c
@piece("anvil", clip=1, label="Anvil", examine="For small, exact things.", actions=("Smith",))
def anvil(): c = new(310); c.tube([((0, 0, 0), .30), ((0, 0, .42), .27)], 9, W(LOG2), flat=True); c.hull([(x, y, z) for x, y, z in ((-.2, -.13, .42), (.2, -.13, .42), (-.2, .13, .42), (.2, .13, .42), (-.12, -.07, .52), (.12, .07, .52), (-.12, .07, .52), (.12, -.07, .52))], IRON); c.hull([(x, y, z) for x, y, z in ((-.30, -.13, .54), (.24, -.13, .54), (-.30, .13, .54), (.24, .13, .54), (-.30, -.13, .70), (.24, -.13, .70), (-.30, .13, .70), (.24, .13, .70), (.52, 0, .66))], W(IRON, 6)); return c
@piece("desk", size=(2, 1), clip=1, label="Mayor's desk", examine="Forty years of paper, very neatly stacked.", actions=("Search",))
def desk(): c = new(311); [box(c, (s * .65 - .28, -.38, 0), (s * .65 + .28, .38, .70), WOOD) for s in (-1, 1)]; box(c, (-.98, -.46, .70), (.98, .46, .80), W(LOG)); [box(c, (x - .15, y - .11, .80), (x + .15, y + .11, .80 + h), tone((8, 1, 80), -6 * k), turn=9 * k) for k, (x, y, h) in enumerate(((-.6, .1, .16), (.55, .12, .24), (.1, -.1, .02)))]; c.tube([((.2, .1, .80), .05), ((.2, .1, .90), .04)], 6, BLACK); lock(c, None, (.2, .1, .9), (1, 0, .3), .4, .08, (8, 0, 88), fall=(.6, 0, .8), back=True); candle(c, None, (-.2, .25, .8), .2, .04); return c
@piece("books", clip=2, label="Bookcase", examine="Ledgers. Forty of them, all for the same year.", actions=("Search",))
def books(): c = new(312); r = c.rng; box(c, (-.48, .36, 0), (.48, .44, 1.95), W(LOG)); [box(c, (x - .04, 0, 0), (x + .04, .42, 1.95), W(LOG2)) for x in (-.46, .46)]; [box(c, (-.46, 0, z), (.46, .42, z + .05), W(LOG2)) for z in (.05, .5, .95, 1.4, 1.9)]; [box(c, (-.40 + .09 * k, .06, z), (-.33 + .09 * k, .34, z + r.uniform(.26, .38)), [(0, 4, 20), (18, 3, 18), (37, 3, 22), (5, 3, 24)][r.randrange(4)]) for z in (.10, .55, 1.0, 1.45) for k in range(9) if r.random() < .9]; return c
@piece("rug", size=(3, 2), clip=0)
def rug(): c = new(313); c.hull([(x, y, z) for x in (-1.4, 1.4) for y in (-.9, .9) for z in (0, .02)], (0, 4, 22)); c.hull([(x, y, z) for x in (-1.2, 1.2) for y in (-.7, .7) for z in (.0, .03)], (8, 1, 62)); c.hull([(x, y, z) for x in (-1.1, 1.1) for y in (-.6, .6) for z in (.0, .04)], (18, 3, 18)); [c.hull([(x + a, b, .05) for a, b in ((-.25, 0), (.25, 0), (0, .4), (0, -.4))] + [(x, 0, .03)], (0, 5, 28)) for x in (-.7, 0, .7)]; return c
@piece("chest", clip=1, label="Chest", examine="Locked, tied, and then nailed.")
def chest(): c = new(314); box(c, (-.40, -.26, 0), (.40, .26, .36), W(LOG2)); c.hull([(x, .27 * math.cos(a), .36 + .27 * math.sin(a)) for x in (-.40, .40) for a in np.linspace(0, 3.14, 7)], W(LOG)); [box(c, (x - .03, -.28, 0), (x + .03, .28, .37), IRON) for x in (-.28, .28)]; box(c, (-.07, -.31, .26), (.07, -.25, .42), GOLD_); return c
@piece("pew", size=(3, 1), clip=1)
def pew(): c = new(315); box(c, (-1.4, -.1, .38), (1.4, .28, .46), WOOD); box(c, (-1.4, .24, .4), (1.4, .33, 1.0), WOOD); [box(c, (x - .06, -.16, 0), (x + .06, .36, 1.08), W(LOG)) for x in (-1.42, 1.42)]; return c
@lit("altar", size=(3, 1), clip=1, label="Altar", examine="Forty candles. They are lit from the last one, every night.", actions=("Pray-at",), dim=dict(examine="Behind the altar cloth somebody has carved a pair of antlers."))
def altar(dark):
    c = new(316); box(c, (-1.2, -.35, 0), (1.2, .35, .8), W(ROCK2)); box(c, (-1.35, -.42, .8), (1.35, .42, .92), W(LOG)); box(c, (-.6, -.44, .2), (.6, -.41, .92), (0, 5, 26) if not dark else BLACK); [candle(c, None, (-1.15 + .23 * k, .1 * (k % 2), .92), .16 + .05 * ((k * 3) % 5), .035, not dark) for k in range(11) if k != 5]; dark or c.tube([((0, .2, .92), .05), ((0, .2, 1.9), .04)], 5, GOLD_); dark or beam(c, (-.3, .2, 1.6), (.3, .2, 1.6), .07, GOLD_); dark and [antler(c, (s * .1, .2, .92), s, .9) for s in (-1, 1)]; return c
@piece("lectern", clip=1, label="Lectern", examine="The sermon is about sharing. The margin is about who.", actions=("Read",))
def lectern(): c = new(317); beam(c, (0, .05, 0), (0, .05, 1.0), .12, W(LOG)); box(c, (-.25, -.2, 0), (.25, .3, .08), W(LOG)); c.hull([(x, y, z + e) for x in (-.32, .32) for y, z in ((-.22, .98), (.22, 1.22)) for e in (0, .05)], W(LOG2)); [c.hull([(s * a, y, z + e) for a in (.01, .27) for y, z in ((-.18, 1.03), (.18, 1.25)) for e in (0, .03)], (8, 1, 80)) for s in (-1, 1)]; return c
# ---------------------------------------------------------------- the workshop; everything that moves turns on one rig
MACH = Rig(30713, {"base": (None, (0, 0, 0)), "wheel": ("base", (-.55, -.42, 1.25)), "wheel2": ("base", (.35, -.42, 1.55)), "press": ("base", (0, 0, 1.4)), "belt": ("base", (0, 0, .7)), "table": ("base", (0, 0, .5)), "lid": ("base", (0, .3, .5))})
def machine(seed): c = Model(MACH, seed); c.bone = "base"; return c
BRASS, OLDIRON = (6, 5, 38), (38, 1, 20)
def cog(c, x, y, z, r, teeth, bone, col=BRASS):
    c.bone = bone; c.tube([((x, y - .05, z), r * .82), ((x, y + .05, z), r * .82)], 14, W(col, 5), flat=True); [c.hull([(x + S_(a) * q + C_(a) * u, y + e, z + C_(a) * q - S_(a) * u) for e in (-.05, .05) for q, u in ((r * .7, -r * .13), (r * .7, r * .13), (r, -r * .08), (r, r * .08))], tone(col, 4)) for a in np.linspace(0, 360, teeth, endpoint=False)]; [beam(c, (x + S_(a) * r * .7, y - .07, z + C_(a) * r * .7), (x - S_(a) * r * .7, y - .07, z - C_(a) * r * .7), r * .12, LOG) for a in (0, 60, 120)]; c.tube([((x, y - .12, z), r * .16), ((x, y + .3, z), r * .16)], 7, OLDIRON); c.bone = "base"
TICK = "yulemourne_machine"
@piece("cogs", size=(3, 1), clip=2, low=False, label="Clockwork", examine="It has no key and no spring. It just doesn't stop.", anim=TICK)
def cogs(): c = machine(321); box(c, (-1.4, .1, 0), (1.4, .45, 2.4), lambda n, p: tone(LOG2, 6 * (int(p.x * 4 + 40) % 2) - 3)); cog(c, -.55, -.10, 1.25, .75, 12, "wheel"); cog(c, .35, -.10, 1.55, .42, 7, "wheel2", (4, 4, 28)); c.tube([((1.0, .1, .2), .16), ((1.0, .1, 2.2), .16)], 8, W(BRASS)); [c.tube([((1.0, .1, z), .2), ((1.0, .1, z + .08), .2)], 8, OLDIRON) for z in (.3, 1.2, 2.1)]; return c
@piece("stamper", size=(2, 2), clip=2, low=False, label="Face press", examine="It stamps a smile on them. Every face goes in with a different expression.", anim=TICK)
def stamper(): c = machine(322); [beam(c, (x, y, 0), (x, y, 2.7), .18, W(OLDIRON)) for x in (-.8, .8) for y in (-.4, .4)]; box(c, (-.95, -.6, 0), (.95, .6, .55), W(LOG)); box(c, (-.95, -.55, 2.5), (.95, .55, 2.85), W(OLDIRON)); c.bone = "press"; c.tube([((0, 0, 1.6), .12), ((0, 0, 2.9), .12)], 8, W(BRASS)); box(c, (-.5, -.38, 1.3), (.5, .38, 1.65), W(OLDIRON)); [c.ball((s * .16, -.2, 1.29), .06, BLACK, 1) for s in (-1, 1)]; c.bone = "base"; [c.ball((x, -.1, .64), .13, (6, 2, 60), 1, flat=False) for x in (-.3, 0, .3)]; return c
@piece("conveyor", size=(4, 1), clip=1, label="Toy line", examine="They go in as wood. You hope they go in as wood.", anim=TICK)
def conveyor():
    c = machine(323); [beam(c, (x, y, 0), (x, y, .55), .10, W(LOG)) for x in (-1.6, 0, 1.6) for y in (-.3, .3)]; box(c, (-1.9, -.36, .5), (1.9, .36, .62), W(LOG2)); [c.tube([((x, -.38, .58), .07), ((x, .38, .58), .07)], 7, OLDIRON) for x in np.arange(-1.8, 1.9, .3)]; [box(c, (s * 1.7 - .28, -.45, 0), (s * 1.7 + .28, .45, 1.45), WOOD) for s in (-1, 1)]; c.bone = "belt"
    for k in range(4):
        x = -1.9 + .95 * k
        if k % 2: c.tube([((x, 0, .66), .09), ((x, 0, .92), .085)], 7, RED, flat=True); c.tube([((x, 0, .92), .07), ((x, 0, 1.08), .07)], 7, (6, 3, 62), flat=True); c.tube([((x, 0, 1.08), .08), ((x, 0, 1.25), .09)], 7, BLACK, flat=True)
        else: doll(c, (x, 0, 1.12), .52, k)
    c.bone = "base"; return c
@piece("turntable", size=(2, 2), clip=1, label="Turning stand", examine="Dolls, going round. The same one always seems to be looking at you.", anim=TICK)
def turntable(): c = machine(324); c.tube([((0, 0, 0), .5), ((0, 0, .42), .35)], 9, W(LOG), flat=True); c.bone = "table"; c.tube([((0, 0, .42), .88), ((0, 0, .52), .88)], 14, W(LOG2), flat=True); c.tube([((0, 0, .5), .05), ((0, 0, 1.6), .05)], 5, BRASS); [doll(c, (S_(a) * .60, C_(a) * .60, 1.08), .62, k) for k, a in enumerate(range(0, 360, 60))]; lathe(c, None, (0, 0, 1.5), [(.0, .85), (.12, .55), (.4, 0)], 10, lambda n, p: RED if int((math.atan2(p.x, p.y) + 4) * 3) % 2 else (8, 1, 78)); c.bone = "base"; return c
@piece("workbench", size=(2, 1), clip=1, label="Workbench", examine="A drawer full of glass eyes, sorted by colour. One drawer is labelled 'returned'.", actions=("Search",))
def workbench(): c = new(325); [beam(c, (x, y, 0), (x, y, .7), .13, W(LOG)) for x in (-.8, .8) for y in (-.3, .3)]; box(c, (-.98, -.45, .68), (.98, .45, .80), WOOD); [c.ball((-.7 + .11 * k, -.25, .84), .04, (8, 0, 90), 1) and c.ball((-.7 + .11 * k, -.285, .845), .02, [(37, 5, 30), (18, 5, 24), (5, 5, 20)][k % 3], 1) for k in range(6)]; doll(c, (.35, .1, 1.35), .60, 2); [c.tube([((.7, -.2 + .1 * k, .82), .02), ((.92, -.2 + .1 * k, .82), .015)], 4, OLDIRON if k % 2 else LOG2) for k in range(4)]; candle(c, None, (-.75, .25, .8), .22, .04); box(c, (-.4, .05, .8), (.05, .35, 1.0), RED); return c
@piece("toyshelf", clip=2, label="Toy shelf", examine="Each one has a paper label. 'Anna.' 'Oskar.' 'The Lindqvists'.")
def toyshelf(): c = new(326); [box(c, (x - .04, 0, 0), (x + .04, .44, 2.1), W(LOG2)) for x in (-.46, .46)]; [box(c, (-.46, 0, z), (.46, .44, z + .05), W(LOG2)) for z in (.05, .55, 1.05, 1.55, 2.05)]; [(doll(c, (x, .2, z + .44), .46, k + j) if (k + j) % 3 else (box(c, (x - .1, .1, z), (x + .1, .3, z + .2), [(37, 4, 34), GOLD_, RED][k % 3]), c.ball((x, .2, z + .28), .08, (6, 2, 58), 1))) for j, z in enumerate((.10, .60, 1.10, 1.60)) for k, x in enumerate((-.27, .02, .29))]; return c
def heap(seed, w, h, n):
    c = new(seed); g = c.rng; c.rock((0, 0, h * .2), (w * .9, w * .9, h * .9), (5, 2, 14), n=16)
    for k in range(n):
        t = k / n; a = k * 137.5; q = w * .47 * (1 - t * .85); x, y, z = S_(a) * q, C_(a) * q, h * t * .85 + .05; kind = k % 5; s = g.uniform(.8, 1.3)
        if kind in (0, 3): doll(c, (x, y, z + .55 * s), .62 * s, k)
        elif kind == 1: box(c, (x - .15 * s, y - .15 * s, z), (x + .15 * s, y + .15 * s, z + .3 * s), [(37, 3, 28), (0, 5, 26), (18, 3, 20)][k % 3], turn=g.uniform(0, 80))
        elif kind == 2: c.ball((x, y, z + .13), .17 * s, [(0, 5, 30), (7, 5, 42), (36, 3, 36)][k % 3], 1)
        else: c.tube([((x, y, z), .10 * s), ((x + .1, y, z + .3 * s), .10 * s)], 7, RED, flat=True); c.tube([((x + .1, y, z + .3 * s), .08 * s), ((x + .14, y, z + .48 * s), .08 * s)], 7, (6, 3, 60), flat=True)
    return c
piece("toyheap", size=(2, 2), clip=1, label="Heap of toys", examine="At the bottom they stop being toys.")(lambda: heap(327, 1.9, 1.1, 22)); piece("toyheap_big", size=(3, 3), clip=2, low=False, label="Heap of toys", examine="Forty years of them.")(lambda: heap(328, 2.9, 2.4, 42)); piece("toys", clip=0)(lambda: heap(329, .8, .35, 6))
# ---------------------------------------------------------------- Yule's hall
def hallwall(kind, seed):
    c = new(seed); x = -.5; h = 4.6; y = -.5; r = c.rng; TI = (5, 2, 16)
    while y < .49: w = r.uniform(.18, .26); w = .5 - y if .5 - y - w < .1 else w; box(c, (x - .10, y + .006, 0), (x + .10, y + w - .006, h), tone(TI, r.uniform(-5, 5))); y += w
    beam(c, (x, -.5, h - .2), (x, .5, h - .2), .3, W(LOG)); beam(c, (x, -.5, .2), (x, .5, .2), .3, W(LOG))
    if kind == "pier": [beam(c, (x + s * .16, 0, 0), (x + s * .16, 0, h), .34, W((4, 3, 20)), .2) for s in (-1, 1)]; [c.tube([((x + s * .30, S_(a) * .14, 1.4 + .16 * k), .05), ((x + s * .30, S_(a + 60) * .14, 1.56 + .16 * k), .05)], 5, DRED) for s in (-1, 1) for k in range(14) for a in [60 * k]]
    if kind == "trophy": [(box(c, (x + s * .10 - .04, -.3, 2.2), (x + s * .10 + .04, .3, 2.95), W(LOG2)), c.rock((x + s * .30, 0, 2.5), (.42, .26, .34), (5, 2, 26), n=12), [c.tube([((x + s * .24, t * .10, 2.66), .035), ((x + s * .30, t * .34, 2.95), .03), ((x + s * .36, t * .42, 3.35), 0)], 4, BONE) for t in (-1, 1)], c.ball((x + s * .5, 0, 2.48), .06, (0, 6, 34), 1)) for s in (-1, 1)]
    return c
for k_, s_ in (("plain", 331), ("pier", 332), ("trophy", 333)): piece("hall_" + k_, shape=0, low=False)(lambda k=k_, s=s_: hallwall(k, s))
@piece("hallpillar", size=(2, 2), clip=2, low=False, label="Carved pillar", examine="People, holding up the roof. Their faces are very detailed.")
def hallpillar():
    c = new(334); c.tube([((0, 0, 0), .8), ((0, 0, .35), .72)], 8, W(ROCK2), flat=True); c.tube([((0, 0, .35), .52), ((0, 0, 4.4), .46)], 9, lambda n, p: tone((4, 2, 16), round(grain(p, .6) * 6)), flat=True)
    for k in range(5): a = 72 * k; z = .9 + .62 * k; x, y = S_(a) * .5, C_(a) * .5; c.ball((x, y, z + .72), .15, (5, 2, 24), 1, flat=False); c.tube([((x, y, z), .16), ((x, y, z + .6), .14)], 6, (5, 2, 21), flat=True); [c.tube([((x + C_(a) * s * .14, y - S_(a) * s * .14, z + .52), .05), ((x + C_(a) * s * .24, y - S_(a) * s * .24, z + .95), .045)], 4, (5, 2, 24)) for s in (-1, 1)]
    c.tube([((0, 0, 4.3), .7), ((0, 0, 4.7), .95)], 8, W(LOG), flat=True); return c
@lit("hearth", size=(2, 2), clip=1, label="Hall fire", examine="As long as it burns, you can feel your fingers.", light=(36, 12), dim=dict(actions=("Light",), examine="Out. There is still a little red at the bottom."))
def hearth(dark):
    c = new(335); r = c.rng; [c.rock((S_(a) * .80, C_(a) * .80, .2), (.5, .40, .46), W(ROCK2, 7), turn=(0, 0, -a), n=11) for a in range(0, 360, 40)]; [c.tube([((S_(a) * .6, C_(a) * .6, .1), .11), ((S_(a + 160) * .2, C_(a + 160) * .2, .55), .09)], 6, W(BARK if not dark else BLACK), flat=True) for a in range(20, 380, 60)]
    if not dark: [c.tube([((x, y, .25), w), ((x * 1.3, y * 1.3, .75), w * 1.2), ((x * .5 + .05, y * .5, h), 0)], 6, col) for x, y, w, h, col in ((0, 0, .32, 2.1, FLAME), (.26, .12, .22, 1.55, (5, 7, 74)), (-.24, -.08, .23, 1.65, (5, 7, 80)), (.02, -.28, .19, 1.25, (7, 7, 98)), (-.08, .26, .19, 1.35, (4, 7, 62)))]
    else: [c.rock((S_(a) * .2, C_(a) * .2, .30), (.14, .14, .1), (2, 7, 34), n=6) for a in (0, 130, 250)]
    return c
@piece("throne", size=(3, 2), clip=2, low=False, label="Yule's chair", examine="It is made of sleds.")
def throne(): c = new(336); box(c, (-1.0, -.7, 0), (1.0, .6, .8), W((4, 2, 18))); box(c, (-1.0, .45, .8), (1.0, .75, 3.2), lambda n, p: tone(DRED, 7 * (int(p.x * 3 + 30) % 2) - 4)); [(box(c, (s * 1.05 - .16, -.75, .8), (s * 1.05 + .16, .6, 1.25), W(LOG2)), c.tube([((s * 1.05, .7, .1), .07), ((s * 1.15, .7, 2.6), .07), ((s * 1.35, .5, 3.3), .06), ((s * 1.2, .2, 3.6), .05)], 5, W(IRON)), antler(c, (s * .35, .6, 3.1), s, 1.6)) for s in (-1, 1)]; skull(c, None, (0, .45, 3.3), .42, BONE); c.rock((0, -.1, .85), (1.7, 1.1, .3), W((5, 2, 30)), n=14); return c
@piece("longtable", size=(2, 5), clip=1, label="Feast", examine="Every plate is empty. Every plate has been licked.")
def longtable(): c = new(337); [beam(c, (x, y, 0), (x, y, .7), .16, W(LOG)) for x in (-.6, .6) for y in (-2.1, 0, 2.1)]; box(c, (-.85, -2.4, .7), (.85, 2.4, .84), lambda n, p: tone(LOG2, 6 * (int(p.x * 5 + 40) % 2) - 3)); [lathe(c, None, (s * .5, y, .84), [(.0, .14), (.03, .22)], 9, W(GREYW)) for s in (-1, 1) for y in np.arange(-2.0, 2.1, .8)]; [candle(c, None, (.0, y, .84), .3, .05) for y in (-1.5, .1, 1.6)]; [c.tube([((s * .2, y, .86), .03), ((s * .1, y + .3, .87), .03)], 4, BONE) for s in (-1, 1) for y in (-1.0, .5)]; return c
@piece("hallexit", size=(3, 1), clip=2, low=False, label="Hall door", examine="Snow blows in under it.", actions=("Leave",))
def hallexit(): return halldoor()
@piece("listscroll", size=(2, 1), clip=1, low=False, label="The List", examine="It goes on into the dark. The handwriting changes every few lines.", actions=("Read",))
def listscroll(): c = new(338); [beam(c, (s * .75, .1, 0), (s * .75, .1, 2.6), .12, W(LOG)) for s in (-1, 1)]; c.tube([((-.8, .05, 2.5), .13), ((.8, .05, 2.5), .13)], 8, W(LOG2)); c.hull([(x, y, z) for x in (-.62, .62) for y, z in ((-.05, 2.5), (-.03, 2.5), (-.10, .3), (-.08, .3))], (7, 2, 62)); c.hull([(x, y, z) for x in (-.62, .62) for y, z in ((-.10, .3), (-.8, .03), (-.8, .0), (-.08, .0))], (7, 2, 56)); [box(c, (-.5, -.115, 2.30 - .10 * k), (-.5 + [.8, .6, .95, .7, .5][k % 5], -.06, 2.33 - .10 * k), (0, 6, 18) if k % 4 == 0 else (5, 1, 16)) for k in range(18)]; return c
# ---------------------------------------------------------------- inside the Sack
def sackwall(seed):
    c = new(seed); r = c.rng
    for k in range(9): x = -2.0 + .5 * k; c.tube([((x, .1 + r.uniform(-.1, .1), -.1), .42), ((x + r.uniform(-.1, .1), -.05, 1.0), .36), ((x + r.uniform(-.15, .15), .15, 2.1), .40), ((x, .45, 3.2), .30)], 6, lambda n, p, q=r.uniform(-4, 4): tone((6, 3, 20), q + round(grain(p, 1.2) * 4)), flat=False)
    [c.tube([((x, -.38, z), .05), ((x + .1, -.52, z + .1), .045), ((x + .16, -.55, z + .28), .02)], 4, (6, 2, 40)) for x, z in ((-1.1, 1.2), (.6, .8), (1.4, 1.6))]; box(c, (-.3, -.36, .4), (.35, -.30, 1.0), W((0, 3, 22))); return c
piece("sackwall", size=(4, 2), low=False)(lambda: sackwall(341)); piece("sackwall2", size=(4, 2), low=False)(lambda: sackwall(342))
@piece("sackslit", size=(3, 1), clip=1, low=False, label="Torn seam", examine="Firelight, and cold air. Somebody small could get through.", actions=("Climb-out",), light=(40, 10))
def sackslit(): c = sackwall(343); c.hull([(x, -.62, z) for x, z in ((0, .1), (.32, .8), (.28, 1.7), (.02, 2.4), (-.26, 1.6), (-.30, .7))] + [(0, -.45, 1.2)], (6, 6, 72)); [c.tube([((s * .34, -.60, z), .025), ((s * .1, -.66, z + .1), .02)], 4, ROPE) for s in (-1, 1) for z in (.5, .9, 1.3, 1.7)]; return c
@piece("runner", size=(3, 4), clip=0)
def runner():                                                 # the red cloth up the middle of the hall, trodden through where people knelt
    c = new(344); r = c.rng; red = [(1, 5, 20), (1, 5, 17), (0, 4, 15), (2, 4, 19)]
    for j in range(8):
        for i in range(5):
            if r.random() < .07: continue
            x0, x1, y0, y1 = -1.15 + .46 * i, -1.15 + .46 * (i + 1), -2 + .5 * j, -2 + .5 * (j + 1); c.hull([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (0, .03)], tone(red[(i * 3 + j * 5) % 4], r.uniform(-1, 2)))
    for s in (-1, 1): c.hull([(s * x, y, z) for x in (1.13, 1.27) for y in (-2, 2) for z in (0, .035)], (6, 4, 32)); [c.hull([(s * (1.0 - .16 * a), y + b, z) for a, b in ((0, 0), (1, .12), (0, .24), (.3, .12)) for z in (.03, .045)], (6, 4, 30)) for y in np.arange(-1.9, 1.8, .5)]
    return c
