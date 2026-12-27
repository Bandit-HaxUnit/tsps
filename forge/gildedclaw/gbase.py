"""The Gilded Claw's materials and what it borrows: gold, deep red, black glass and warm lamps on a wet night (runs inside Blender).

Tiles, z up, x east, y north; a piece is centred on its footprint and looks south. Walls stand on the west edge of their tile and
look the same from both sides. Building blocks are Mascarelle's and Harrowfield's; everything that is seen here is made here.
"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path += [os.path.join(HERE, p) for p in ("../harrowfield", "..", "../library", "../mascarelle")]
import pieces as base
import mhouse, mtown, mgrand
from pieces import *
from mhouse import plate, ogee, window, swag, turned, shifted, side
from mgrand import column
PIECES = base.PIECES; PIECES.clear()
GOLD, GOLD2, GOLD3, BRASS = (7, 6, 58), (7, 6, 44), (6, 5, 30), (7, 5, 38); BULB, LAMP, GLOW_ = (9, 5, 118), (8, 7, 96), (7, 7, 80)
RED, RED2, DRED, WINE = (0, 6, 30), (0, 6, 22), (0, 6, 13), (62, 5, 14); CREAM, IVORY = (8, 2, 92), (8, 1, 104); BLACK, COAL, SLATE, SLATE2 = (0, 0, 6), (42, 1, 14), (41, 1, 22), (41, 1, 30)
WALNUT, WALNUT2, OAK_ = (4, 4, 20), (4, 4, 13), (5, 4, 32); FELT, FELT2 = (21, 5, 24), (21, 5, 16); STEEL, STEEL2, IRON_ = (40, 1, 60), (40, 1, 44), (40, 1, 24)
TEAL, PINK, SKYB = (31, 5, 40), (60, 5, 62), (37, 5, 56); LEAF_, LEAFD_, LEAFL_ = (20, 5, 26), (21, 5, 16), (17, 5, 36); WATERC, PAPER, SAND = (36, 5, 46), (8, 3, 84), (7, 3, 60)
WALL = 2.15
W = lambda col, k=5: worn(col, k)
def lathe(c, bone, at, rows, n, col, lining=None, **_):
    x, y, z = at
    for (r0, h0), (r1, h1) in zip(rows, rows[1:]): c.tube([((x, y, z + h0), max(r0, .001)), ((x, y, z + h1), max(r1, .001))], n, col, bone=bone, flat=False)
def bulb(c, x, y, z, r=.05, col=BULB): c.ball((x, y, z), r, col, 1)
def bulbs(c, a, b, n, r=.05, col=BULB): a, b = A(*a), A(*b); [c.ball(tuple(a + (b - a) * (k / max(1, n - 1))), r, col if k % 2 == 0 else LAMP, 1) for k in range(n)]
FONT = {"A": "01110100011000111111100011000110001", "C": "01111100001000010000100001000001111", "D": "11110100011000110001100011000111110", "E": "11111100001000011110100001000011111", "G": "01111100001000010011100011000101111", "I": "11111001000010000100001000010011111", "L": "10000100001000010000100001000011111", "W": "10001100011000110101101011101110001", "O": "01110100011000110001100011000101110", "N": "10001110011010110011100011000110001", "S": "01111100001000001110000010000111110", "H": "10001100011000111111100011000110001", "T": "11111001000010000100001000010000100", "B": "11110100011000111110100011000111110", "R": "11110100011000111110101001001010001", "P": "11110100011000111110100001000010000", "K": "10001100101010011000101001001010001", "U": "10001100011000110001100011000101110", " ": "0" * 35}
def sign(c, q, text, z, s=.12, col=BULB, back=None, out=.06, lit=.42):
    """Words in little lamps: five across and seven high for a letter."""
    w = (len(text) * 6 - 1) * s
    if back: plate(c, q, [(a * (w / 2 + s * 1.6), z + b) for a in (-1, 1) for b in (-s * 1.6, s * 7 + s * .8)], -.06, out - .03, W(back)); [plate(c, q, [(a * (w / 2 + s * 2.0), z + b + e) for a in (-1, 1) for e in (-s * .35, s * .35)], -.05, out + .01, W(GOLD)) for b in (-s * 1.7, s * 7.0 + s * .7)]
    for k, ch in enumerate(text):
        for j, on in enumerate(FONT[ch]):
            if on == "1": u, v = -w / 2 + (k * 6 + j % 5 + .5) * s, z + (6 - j // 5 + .5) * s; plate(c, q, [(u + a * s * lit, v + b * s * lit) for a, b in ((-1, -.5), (-.5, -1), (.5, -1), (1, -.5), (1, .5), (.5, 1), (-.5, 1), (-1, .5))], out - .03, out + .04, col if (j + k) % 3 else LAMP)
def claw(c, q, u, z, s=1.0, col=GOLD, out=.05):
    """The house's sign: a dragon's claw, held out as if for a tip."""
    at = lambda a, o, b: q(u + a * s, out + o * s, z + b * s)
    for k, (x, l, b) in enumerate(((-.42, .72, -.34), (-.15, .92, -.12), (.15, .92, .12), (.42, .72, .34))):
        c.tube([(at(x * .55, .06, -.10), .12 * s), (at(x, .16, l * .45), .115 * s), (at(x + b * .5, .20, l * .85), .075 * s)], 6, W(col, 6), flat=False); c.tube([(at(x + b * .5, .20, l * .82), .078 * s), (at(x + b * .78, .16, l * 1.10), .05 * s), (at(x + b * .62, .10, l * 1.34), 0)], 5, IVORY, flat=False)
    c.tube([(at(.40, .06, -.30), .10 * s), (at(.68, .15, -.05), .085 * s)], 6, W(col, 6), flat=False); c.tube([(at(.67, .15, -.07), .085 * s), (at(.86, .14, .14), .04 * s), (at(.84, .10, .30), 0)], 5, IVORY, flat=False)
    c.hull([at(math.sin(a) * .44, o, -.24 + math.cos(a) * .34) for a in np.linspace(0, 2 * math.pi, 9)[:-1] for o in (0, .15)], W(col, 6), flat=False)
def coins(c, n, cx, cy, r, z=0, seed=1, size=.075):
    """Loose coins, lying as they fell."""
    g = random.Random(seed)
    for k in range(n): a, d = g.uniform(0, 6.283), r * math.sqrt(g.random()); x, y = cx + math.cos(a) * d, cy + math.sin(a) * d; h = z(x, y) if callable(z) else z; e = g.uniform(.8, 1.2) * size; tilt = g.uniform(-.03, .03); c.hull([(x + math.cos(t) * e, y + math.sin(t) * e, h + b + tilt * math.cos(t)) for t in np.linspace(0, 6.283, 7)[:-1] for b in (0, .022)], tone(GOLD, g.uniform(-10, 14)))
def chips(c, x, y, z, n, col, r=.055): [c.tube([((x, y, z + .024 * k), r), ((x, y, z + .024 * k + .020), r)], 7, col if k % 2 == 0 else IVORY) for k in range(n)]
def legs(c, w, d, h, col=WALNUT, r=.05): [c.tube([((sx * w, sy * d, 0), r * .7), ((sx * w, sy * d, h * .5), r * 1.3), ((sx * w, sy * d, h), r)], 6, W(col), flat=False) for sx in (-1, 1) for sy in (-1, 1)]
def oval(rx, ry, n=16): return [(rx * math.cos(t), ry * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n + 1)[:-1]]
def disc(c, pts, z0, z1, col, **k): return c.hull([(x, y, z) for x, y in pts for z in (z0, z1)], col, flat=True, **k)
