"""The Cinder Maw: a lava boss room, written entirely by script.

Coordinates: x east, z north, y up, in game units (128 = one tile), relative to the map square's south-west
corner, with y = 0 at the lava surface. The arena's centre is the tile corner (32, 32).
Outputs (out/): chunk_<i>_<j>.bin (static room, one per 8x8 tiles), rift.bin, terrain.bin, room.json.

  python -I build.py <asset-process folder>
"""
import sys, math, random, json, pathlib
AP = pathlib.Path(sys.argv[1]); sys.path.insert(0, str(AP / 'tools'))
sys.path.insert(1, str(AP / 'client/rust-client/tools/native-assets'))
import native_codec

OUT = pathlib.Path(__file__).parent / 'out'; OUT.mkdir(exist_ok=True)
for old in OUT.iterdir(): old.unlink()
R = random.Random(5912)
T, CX, CZ = 128, 32 * 128, 32 * 128
FLOOR_STEP = 22; FLOOR = FLOOR_STEP * 8              # walking height above the lava
LAVA = 40                                            # the cache's animated lava texture
def hsl(h, s, l): return (h << 10) | (s << 7) | max(2, min(126, int(round(l))))
def lerp(a, b, t): return a + (b - a) * t
def clamp(t): return max(0.0, min(1.0, t))

def rock(l, y, glow=1.0):
    """Basalt, lit from below: near the lava it turns ember red and brighter."""
    g = clamp(1 - y / 170) * glow
    if g > .82: return hsl(3, 6, l + 12)
    if g > .58: return hsl(2, 4, l + 5)
    if g > .30: return hsl(2, 2, l + 2)
    return hsl(4, 1, l)
HOT, HOTTER, EMBER = hsl(5, 7, 52), hsl(6, 7, 68), hsl(3, 7, 34)
BRONZE, BRONZE_HI, BRONZE_LO = hsl(5, 4, 34), hsl(6, 4, 46), hsl(4, 4, 20)

class Part:
    """One welded piece. It goes whole into the chunk its anchor is in, so no lit surface is cut."""
    def __init__(self, ax, az): self.a = (ax, az); self.v = []; self.ix = {}; self.f = []; self.uv = []
    def p(self, x, y, z):
        k = (round(x), round(y), round(z))
        if k not in self.ix: self.ix[k] = len(self.v); self.v.append(k)
        return self.ix[k]
    def tri(self, a, b, c, col, out=None, flat=False, tex=-1, uv=-1):
        if len({a, b, c}) < 3: return
        A, B, C = (self.v[i] for i in (a, b, c))
        u = [B[i] - A[i] for i in range(3)]; w = [C[i] - A[i] for i in range(3)]
        n = (u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0])
        if not any(n): return
        if out is not None:
            m = [(A[i]+B[i]+C[i]) / 3 for i in range(3)]; d = out(m) if callable(out) else out
            if sum(n[i]*d[i] for i in range(3)) < 0: b, c = c, b
        self.f.append((a, b, c, col, flat, tex, uv))
    def quad(self, a, b, c, d, col, out=None, flat=False):
        self.tri(a, b, c, col, out, flat); self.tri(a, c, d, col, out, flat)
    def lava(self, a, b, c, d, out):
        """A textured quad; a->b is the texture's u, a->d its v."""
        self.uv.append((a, b, d)); k = len(self.uv) - 1
        self.tri(a, b, c, 127, out, False, LAVA, k); self.tri(a, c, d, 127, out, False, LAVA, k)
    def fan(self, ring, col, out, centre=None, flat=False):
        if centre is None:
            n = len(ring); centre = [sum(self.v[i][k] for i in ring) / n for k in range(3)]
        m = self.p(*centre)
        for i, a in enumerate(ring): self.tri(a, ring[(i+1) % len(ring)], m, col, out, flat)
PARTS = []
def part(ax, az): q = Part(ax, az); PARTS.append(q); return q
UP = (0, 1, 0)

# ---------------------------------------------------------------- columns
def column(x, z, r, top, tone, n=6, base=-20, lean=0.0, cap=True):
    q = part(x, z); ph = R.random() * 6.28; out = lambda m: (m[0]-x, 0, m[2]-z)
    ys = [base] + [y for y in (34, 84, 150, 260) if y < top - 45] + [top - 9]
    rings = []
    for k, y in enumerate(ys):
        rr = r * (1.07 if k == 0 else 1.0 + R.uniform(-.03, .02))
        rings.append([q.p(x + lean*y + rr*math.cos(ph+i*2*math.pi/n), y, z + rr*math.sin(ph+i*2*math.pi/n)) for i in range(n)])
    side = [tone + R.uniform(-2.5, 2.5) for _ in range(n)]
    for lo, hi, y0, y1 in zip(rings, rings[1:], ys, ys[1:]):
        for i in range(n):
            j = (i+1) % n; q.quad(lo[i], lo[j], hi[j], hi[i], rock(side[i], (y0+y1)/2), out, True)
    lip = [q.p(x + lean*top + r*.86*math.cos(ph+i*2*math.pi/n), top, z + r*.86*math.sin(ph+i*2*math.pi/n)) for i in range(n)]
    for i in range(n):
        j = (i+1) % n; q.quad(rings[-1][i], rings[-1][j], lip[j], lip[i], rock(tone+8, top, .35), lambda m: (m[0]-x, 20, m[2]-z), True)
    q.fan(lip, rock(tone+3, top, .35), UP, (x + lean*top, top + R.choice((0, 0, 5)), z), True)

# ---------------------------------------------------------------- lava lake
LAKE_R = 20.7
for tx in range(11, 53):
    for tz in range(11, 53):
        if math.hypot(tx+.5-32, tz+.5-32) > LAKE_R: continue
        if math.hypot(tx+.5-32, tz+.5-32) < 9.6: continue        # under the platform
        q = part((tx+.5)*T, (tz+.5)*T); q.lake = True
        a, b, c, d = q.p(tx*T, 0, tz*T), q.p((tx+1)*T, 0, tz*T), q.p((tx+1)*T, 0, (tz+1)*T), q.p(tx*T, 0, (tz+1)*T)
        q.lava(a, b, c, d, UP)

def on_walk(x, z, m=0):     # x, z in tiles from the square's corner; m = margin
    return math.hypot(x-32, z-32) < 12.0+m or (29-m < x < 35+m and 12 < z < 24) or (27-m < x < 37+m and 11 < z < 19+m)

def plate(x, z, r):         # a slab of cooled crust floating on the lava
    q = part(x, z); n = R.randint(5, 8); ph = R.random()*6.28
    pts = [(ph+i*2*math.pi/n, r*R.uniform(.72, 1.15)) for i in range(n)]
    lo = [q.p(x+k*1.12*math.cos(a), 1, z+k*1.12*math.sin(a)) for a, k in pts]
    hi = [q.p(x+k*math.cos(a), 9, z+k*math.sin(a)) for a, k in pts]
    for i in range(n): q.quad(lo[i], lo[(i+1)%n], hi[(i+1)%n], hi[i], EMBER, lambda m: (m[0]-x, 6, m[2]-z), True)
    q.fan(hi, hsl(3, 2, R.randint(11, 17)), UP, (x, 12, z), True)
placed = []
for _ in range(1500):
    a, d, r = R.random()*6.28, R.uniform(12.6, 16.8), R.uniform(.22, .75)
    x, z = 32+d*math.cos(a), 32+d*math.sin(a)
    if on_walk(x, z, r+.15) or (z > 43 and abs(x-32) < 4) or any(math.hypot(x-u, z-w) < r+s+.12 for u, w, s in placed): continue
    placed.append((x, z, r)); plate(x*T, z*T, r*T)
    if len(placed) > 75: break
for _ in range(400):        # stubs of broken column standing in the lake
    a, d = R.random()*6.28, R.uniform(13.4, 16.3); x, z = 32+d*math.cos(a), 32+d*math.sin(a)
    if on_walk(x, z, .6) or (z > 42 and abs(x-32) < 5) or any(math.hypot(x-u, z-w) < s+.5 for u, w, s in placed): continue
    placed.append((x, z, .9))
    low = math.sin(a) < -.35
    for k in range(3): column((x+R.uniform(-.45, .45))*T, (z+R.uniform(-.45, .45))*T, R.uniform(26, 44), R.uniform(24, 50 if low else 130), 16)
    if len(placed) > 92: break

# ---------------------------------------------------------------- basalt walls
FALLS = [(math.radians(14), 1.35), (math.radians(166), 1.35)]
def height_factor(a): return clamp((math.sin(a) + .80) / .55)
for layer, (rad, lo, hi, size, tone) in enumerate([(17.7, 120, 250, 62, 18), (18.7, 280, 420, 70, 16), (19.8, 420, 590, 80, 14)]):
    n = int(2*math.pi*rad / .86)
    for i in range(n):
        a = 2*math.pi*(i + .5*(layer % 2))/n; k = height_factor(a); rr = rad + R.uniform(-.22, .22)
        x, z = 32+rr*math.cos(a), 32+rr*math.sin(a)
        if z > 42 and abs(x-32) < 7.0: continue                                     # the maw stands here
        if any(abs((a-f+math.pi) % (2*math.pi) - math.pi)*rad < w and layer < 2 for f, w in FALLS): continue
        if z < 19 and 26.6 < x < 37.4 and layer == 0: continue                      # the landing
        north = 1 + .16*max(0, math.sin(a))
        top = lerp(R.uniform(14, 34) + 14*layer, R.uniform(lo, hi)*north, k*k*(3-2*k))
        column(x*T, z*T, size*R.uniform(.88, 1.12), top, tone + R.uniform(-2, 3))

def lavafall(x, z, dx, dz, width, top, steps=5, run=70):
    """A sheet of lava coming down toward (dx, dz) and curling out into the lake."""
    q = part(x, z); sx, sz = -dz, dx; cols = 3; rows = []
    for s in range(steps+1):
        t = s/steps; y = top*(1-t) + 3; o = run*(t**3) + 10*math.sin(t*6)
        rows.append([q.p(x+dx*(o+14*(1-abs(2*c/cols-1)))+sx*width*(c/cols-.5), y, z+dz*(o+14*(1-abs(2*c/cols-1)))+sz*width*(c/cols-.5)) for c in range(cols+1)])
    for r0, r1 in zip(rows, rows[1:]):
        for c in range(cols): q.lava(r0[c], r0[c+1], r1[c+1], r1[c], (dx, .3, dz))
for a, w in FALLS:
    ca, sa = math.cos(a), math.sin(a)
    lavafall((32+18.7*ca)*T, (32+18.7*sa)*T, -ca, -sa, 2.5*T, 430, run=130)
    for s in (-1, 1): column((32+18.0*ca - s*1.55*sa)*T, (32+18.0*sa + s*1.55*ca)*T, 74, 470+R.uniform(-20, 40), 19)

# ---------------------------------------------------------------- platform
def slab(poly, ax, az, tone, sink=0, glow=False):
    """A flagstone: grout line, bevel, and a flat top inset from both. poly: (x, z) in units, any winding."""
    q = part(ax, az); mx = sum(p[0] for p in poly)/len(poly); mz = sum(p[1] for p in poly)/len(poly)
    def inset(d):
        o = []
        for x, z in poly:
            l = math.hypot(x-mx, z-mz) or 1; o.append((x-(x-mx)/l*d, z-(z-mz)/l*d))
        return o
    top = FLOOR - sink
    a = [q.p(x, FLOOR-14, z) for x, z in poly]; b = [q.p(x, top-4, z) for x, z in inset(4)]; c = [q.p(x, top, z) for x, z in inset(10)]
    n = len(poly); out = lambda m: (m[0]-mx, 12, m[2]-mz)
    for i in range(n):
        j = (i+1) % n
        q.quad(a[i], a[j], b[j], b[i], EMBER if glow else hsl(4, 1, 7), out)
        q.quad(b[i], b[j], c[j], c[i], hsl(4, 1, tone+7), out)
    q.fan(c, hsl(4, 1, tone), UP, (mx, top, mz))
def arc_slab(r0, r1, a0, a1, tone, **k):
    n = max(1, round((a1-a0)*r1/70)); g = 2
    poly = [(CX+(r1-g)*math.cos(lerp(a0, a1, i/n)), CZ+(r1-g)*math.sin(lerp(a0, a1, i/n))) for i in range(n+1)]
    poly += [(CX+(r0+g)*math.cos(lerp(a1, a0, i/n)), CZ+(r0+g)*math.sin(lerp(a1, a0, i/n))) for i in range(n+1)]
    m = (a0+a1)/2; slab(poly, CX+(r0+r1)/2*math.cos(m), CZ+(r0+r1)/2*math.sin(m), tone, **k)

# under everything: a dark bed that shows in the joints, with the fire below glowing in the ring channels
def disc(r0, r1, y, col, n=48):
    for s in range(8):
        am = (s+.5)*math.pi/4; q = part(CX+(r0+r1)/2*math.cos(am), CZ+(r0+r1)/2*math.sin(am))
        for i in range(n//8):
            a0, a1 = (s+i*8/n)*math.pi/4, (s+(i+1)*8/n)*math.pi/4
            P = lambda r, a: q.p(CX+r*math.cos(a), y, CZ+r*math.sin(a))
            q.quad(P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), col, UP)
disc(0, 10.4*T, FLOOR-15, hsl(4, 1, 6))
RINGS = [(1.55, 2.95, 8), (3.45, 5.0, 14), (5.0, 6.3, 18), (6.3, 8.1, 16), (8.55, 10.25, 22)]
for k, (r0, r1, n) in enumerate(RINGS):
    cuts = [i + (R.uniform(-.17, .17) if k else 0) for i in range(n)]; cuts.append(cuts[0]+n)
    for i in range(n):
        a0, a1 = [(c + .37*k)*2*math.pi/n for c in cuts[i:i+2]]
        tone = R.choice((15, 16, 18, 20, 21)) + (3 if k == 0 else 0); roll = R.random()
        if k in (1, 2, 3) and roll < .22:            # a broken stone: split across, one half sunk
            rm = lerp(r0, r1, R.uniform(.4, .6))*T
            arc_slab(r0*T, rm, a0, a1, tone, sink=R.choice((0, 3))); arc_slab(rm, r1*T, a0, a1, tone-3, sink=R.choice((3, 5)))
        elif k in (1, 2, 3) and roll < .42:
            am = lerp(a0, a1, R.uniform(.38, .62)); arc_slab(r0*T, r1*T, a0, am, tone); arc_slab(r0*T, r1*T, am, a1, tone+2, sink=2)
        else: arc_slab(r0*T, r1*T, a0, a1, tone, sink=R.choice((0, 0, 0, 2)), glow=k == 0)
def channel(r0, r1):        # recessed ring of fire with bronze lips
    n = 64
    for s in range(8):
        am = (s+.5)*math.pi/4; q = part(CX+r1*math.cos(am), CZ+r1*math.sin(am))
        for i in range(n//8):
            a0, a1 = (s+i*8/n)*math.pi/4, (s+(i+1)*8/n)*math.pi/4
            P = lambda r, y, a: q.p(CX+r*T*math.cos(a), FLOOR+y, CZ+r*T*math.sin(a))
            rows = [(r0-.02, -2), (r0+.03, 3), (r0+.11, 3), (r0+.15, -11), (r1-.15, -11), (r1-.11, 3), (r1-.03, 3), (r1+.02, -2)]
            cols = [BRONZE_LO, BRONZE_HI, EMBER, None, EMBER, BRONZE_HI, BRONZE_LO]
            for (p0, y0), (p1, y1), c in zip(rows, rows[1:], cols):
                if c is None: c = HOTTER if (i+s) % 3 == 0 else HOT
                q.quad(P(p0, y0, a0), P(p1, y1, a0), P(p1, y1, a1), P(p0, y0, a1), c, UP)
channel(2.95, 3.45); channel(8.1, 8.55)
# the boss's mark: an eight-pointed bronze star on a dark disc
q = part(CX+1, CZ+1); star = []
for i in range(16):
    a = i*math.pi/8; r = (1.42 if i % 4 == 0 else 1.05 if i % 2 == 0 else .52)*T
    star.append(q.p(CX+r*math.cos(a), FLOOR+1, CZ+r*math.sin(a)))
hub = q.p(CX, FLOOR+5, CZ)
for i in range(16): q.tri(star[i], star[(i+1) % 16], hub, BRONZE_HI if i % 2 else BRONZE, UP, True)
q = part(CX+2, CZ+2); ring = [q.p(CX+1.56*T*math.cos(i*math.pi/16), FLOOR-3, CZ+1.56*T*math.sin(i*math.pi/16)) for i in range(32)]
q.fan(ring, hsl(3, 2, 11), UP)

def rim():                  # raised kerb, then the cliff the platform stands on
    n = 72; gap = math.asin(2.15/10.8)
    prof = [(10.22, FLOOR-17), (10.26, FLOOR+15), (10.36, FLOOR+20), (10.86, FLOOR+20), (10.98, FLOOR+13), (11.05, FLOOR-22), (10.82, FLOOR-34), (11.0, 90), (11.35, 38), (11.75, -8)]
    jag = [R.uniform(-.13, .13) for _ in range(n)]
    for i in range(n):
        a0, a1 = i*2*math.pi/n, (i+1)*2*math.pi/n; am = (a0+a1)/2
        door = abs((am + math.pi/2 + math.pi) % (2*math.pi) - math.pi) < gap
        q = part(CX+10.6*T*math.cos(am), CZ+10.6*T*math.sin(am))
        for s, ((r0, y0), (r1, y1)) in enumerate(zip(prof, prof[1:])):
            if door and s < 5: continue
            j0 = lambda r, y, k: q.p(CX+(r+(jag[k % n] if y < 100 else 0))*T*math.cos(k*2*math.pi/n), y, CZ+(r+(jag[k % n] if y < 100 else 0))*T*math.sin(k*2*math.pi/n))
            if s in (0, 1): col = hsl(4, 1, 22)
            elif s == 2: col = BRONZE_LO if i % 6 == 0 else hsl(4, 1, 19 + (i % 2)*3)
            elif s in (3, 4): col = hsl(4, 1, 17)
            else: col = rock(13 + (i*7 % 5), (y0+y1)/2)
            q.quad(j0(r0, y0, i), j0(r0, y0, i+1), j0(r1, y1, i+1), j0(r1, y1, i), col, (lambda m: (CX-m[0], 1, CZ-m[2])) if s == 0 else (lambda m: (m[0]-CX, 6000 if 1 <= s <= 2 else 20, m[2]-CZ)), s > 4)
rim()

def box(cx, cz, w, d, y0, y1, tone, bev=6, taper=0.0, col=None, ax=None):
    q = part(cx, cz) if ax is None else part(*ax); w2, d2 = w/2, d/2
    ringf = lambda e, y: [q.p(cx+sx*(w2+e), y, cz+sz*(d2+e)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    lv = [(taper, y0), (0, y1-bev), (-bev, y1)]; rs = [ringf(e, y) for e, y in lv]
    out = lambda m: ((m[0]-cx)/w2, .15, (m[2]-cz)/d2)
    for k, (a, b) in enumerate(zip(rs, rs[1:])):
        for i in range(4): q.quad(a[i], a[(i+1) % 4], b[(i+1) % 4], b[i], col or (hsl(4, 1, tone+7) if k else rock(tone, (y0+y1)/2)), out, True)
    q.fan(rs[-1], col or hsl(4, 1, tone+3), UP, flat=True)

# ---------------------------------------------------------------- causeway and landing
def paving(x0, x1, z0, z1):
    z = z0
    while z < z1 - .05:
        d = min(R.choice((.75, 1.0, 1.25)), z1-z); d = z1-z if z1-z-d < .4 else d; x = x0
        while x < x1 - .05:
            w = min(R.choice((.8, 1.1, 1.5)), x1-x); w = x1-x if x1-x-w < .45 else w; g = 2
            P = [(x*T+g, z*T+g), ((x+w)*T-g, z*T+g), ((x+w)*T-g, (z+d)*T-g), (x*T+g, (z+d)*T-g)]
            slab(P, (x+w/2)*T, (z+d/2)*T, R.choice((15, 17, 18, 20)), sink=R.choice((0, 0, 2, 4))); x += w
        z += d
    q = part((x0+x1)/2*T, (z0+z1)/2*T)
    q.quad(*[q.p(x*T, FLOOR-15, z*T) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1))], hsl(4, 1, 6), UP)
paving(30, 34, 18, 21.95); paving(28, 36, 13, 18)
def cliff(x0, z0, x1, z1, nx, nz):   # kerb and broken rock face along an open edge; (nx, nz) points out
    n = max(1, round(math.hypot(x1-x0, z1-z0)/.8)); jag = [R.uniform(0, .22) for _ in range(n+1)]
    prof = [(0, -17), (.03, 15), (.1, 19), (.34, 19), (.42, 12), (.46, -26), (.3, -38), (.42, 80-FLOOR), (.72, -8-FLOOR)]
    for i in range(n):
        q = part((lerp(x0, x1, (i+.5)/n))*T, (lerp(z0, z1, (i+.5)/n))*T)
        def P(o, y, k):
            e = o + (jag[k] if y < -60 else 0); return q.p((lerp(x0, x1, k/n)+nx*e)*T, FLOOR+y, (lerp(z0, z1, k/n)+nz*e)*T)
        for s, ((o0, y0), (o1, y1)) in enumerate(zip(prof, prof[1:])):
            out = (-nx, .2, -nz) if s == 0 else (nx, 3 if s in (1, 2) else .1, nz)
            col = hsl(4, 1, 21 + (i % 2)*3) if s < 3 else hsl(4, 1, 16) if s < 5 else rock(13+i % 3, FLOOR+(y0+y1)/2)
            q.quad(P(o0, y0, i), P(o0, y0, i+1), P(o1, y1, i+1), P(o1, y1, i), col, out, s > 4)
cliff(30, 18.4, 30, 21.7, -1, 0); cliff(34, 18.4, 34, 21.7, 1, 0)
cliff(28, 13, 28, 18, -1, 0); cliff(36, 13, 36, 18, 1, 0); cliff(28, 13, 36, 13, 0, -1)
cliff(28, 18, 29.6, 18, 0, 1); cliff(34.4, 18, 36, 18, 0, 1)
for x, z in ((27.78, 12.78), (36.22, 12.78), (27.78, 18.24), (36.22, 18.24)):   # corner stones close the kerbs
    box(x*T, z*T, 96, 96, -10, FLOOR-14, 14, 8, 34); box(x*T, z*T, 78, 78, FLOOR-16, FLOOR+30, 18, 8, 0)
    box(x*T, z*T, 54, 54, FLOOR+30, FLOOR+52, 21, 8, 0)
for x in (29.72, 34.28):
    for z in (18.25, 21.75):         # gate stones at both ends of the causeway
        box(x*T, z*T, 74, 74, -10, FLOOR+34, 17, 7, 6); box(x*T, z*T, 50, 50, FLOOR+34, FLOOR+88, 20, 9, 3)
        box(x*T, z*T, 56, 56, FLOOR+60, FLOOR+70, 0, 3, 0, BRONZE)

# ---------------------------------------------------------------- pylons with braziers (their fires are locs)
PYLONS = [(25, 25), (38, 25), (25, 38), (38, 38)]; BOWL = 118
for tx, tz in PYLONS:
    x, z = (tx+.5)*T, (tz+.5)*T; n = 8; q = part(x, z)
    prof = [(62, -12, 14), (62, 14, 21), (54, 20, 24), (36, 26, 14), (29, 72, 17), (34, 84, 0), (50, 98, 0), (60, BOWL, 0), (52, BOWL+3, 1), (44, BOWL-12, 2), (0, BOWL-15, 2)]
    rs = [[q.p(x+r*math.cos((i+.5)*2*math.pi/n), FLOOR+y, z+r*math.sin((i+.5)*2*math.pi/n)) for i in range(n)] for r, y, _ in prof]
    for k in range(1, len(prof)):
        t = prof[k][2]; col = {0: BRONZE, 1: BRONZE_HI, 2: HOT}.get(t) or hsl(4, 1, t)
        up = 1 if k in (1, 4, 5, 6, 7) else 200
        for i in range(n):
            j = (i+1) % n; q.quad(rs[k-1][i], rs[k-1][j], rs[k][j], rs[k][i], col, (lambda m: (x-m[0], 30, z-m[2])) if k == 9 else (lambda m, up=up: (m[0]-x, up*.2, m[2]-z)))
    for i in range(4):               # claws holding the bowl
        a = i*math.pi/2; c, s = math.cos(a), math.sin(a)
        rings = []
        for r, y, w in ((46, 22, 11), (64, 66, 9), (72, 112, 7), (58, 154, 1)):
            rings.append([q.p(x+(r+u*w)*c-v*w*s, FLOOR+y, z+(r+u*w)*s+v*w*c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for lo, hi, (r0, y0) in zip(rings, rings[1:], ((55, 44), (68, 90), (66, 134))):
            mx, mz = x+r0*c, z+r0*s
            for i2 in range(4): q.quad(lo[i2], lo[(i2+1) % 4], hi[(i2+1) % 4], hi[i2], hsl(4, 1, 20), lambda m: (m[0]-mx, 0, m[2]-mz), True)

# ---------------------------------------------------------------- the maw
MZ = 46.2*T                          # front plane; the face looks south
YS = .78
def P3(q, x, y, o): return q.p(CX+x, y*YS, MZ+o)      # o > 0 is deeper into the wall
S = (0, .15, -1)
def arch(w, h, n=14):               # opening outline from right foot over the top to the left foot
    return [(w*math.cos(math.pi*i/n), h*.36 + h*.64*math.sin(math.pi*i/n)) if 0 < i < n else ((w if i == 0 else -w), h*.36) for i in range(n+1)]
def outline(w, h): a = arch(w, h); return [(w*1.04, -20)] + a + [(-w*1.04, -20)]
frames = [(300, 330, 190), (318, 352, 44), (340, 378, 8), (372, 414, -14), (386, 430, -10), (404, 450, 34)]
q = part(CX, MZ); rows = [[P3(q, x, y, o) for x, y in outline(w, h)] for w, h, o in frames]
cols = [None, EMBER, None, BRONZE, None]
for k, (a, b) in enumerate(zip(rows, rows[1:])):
    for i in range(len(a)-1):
        y = q.v[a[i]][1]; c = cols[k] or (rock(17+(i*5 % 4), y) if k else rock(12, y*.5))
        q.quad(a[i], a[i+1], b[i+1], b[i], c, (lambda m: (CX-m[0], 120-m[1], -60)) if k < 2 else S, k != 0)
q = part(CX, MZ); inner = outline(400, 446); n = len(inner)
def edge(i):                         # the plate's outer edge, walked in step with the arch
    x, y = inner[i]; t = max(abs(x)/440, y/480, .001)
    return (440 if x > 0 else -440, y) if abs(x)/440 >= y/480 else (x/t, 480)
for i in range(n-1):
    (xa, ya), (xb, yb) = edge(i), edge(i+1)
    ids = [P3(q, *inner[i], 38), P3(q, *inner[i+1], 38), P3(q, xb, yb, 44), P3(q, xa, ya, 44)]
    q.quad(*ids, rock(14 + i % 3, inner[i][1]*YS), S, True)
    if (xa == 440) != (xb == 440) or (xa == -440) != (xb == -440): q.tri(ids[2], ids[3], P3(q, math.copysign(440, xa+xb), 480, 44), rock(14, 400), S, True)
# brow, cheeks and crown as stepped masonry, four depths
def block(x0, x1, y0, y1, o, depth, tone, slope=0, top_in=0):
    q = part(CX+(x0+x1)/2, MZ); b = 9
    lo = [P3(q, x, y0, z) for x, z in ((x0, o), (x1, o), (x1, o+depth), (x0, o+depth))]
    hi = [P3(q, x, y1-b, z) for x, z in ((x0+top_in, o+slope), (x1-top_in, o+slope), (x1-top_in, o+depth), (x0+top_in, o+depth))]
    tp = [P3(q, x, y1, z) for x, z in ((x0+top_in+b, o+slope+b), (x1-top_in-b, o+slope+b), (x1-top_in-b, o+depth), (x0+top_in+b, o+depth))]
    mx = CX+(x0+x1)/2; mz = MZ+o+depth/2; out = lambda m: ((m[0]-mx)/(x1-x0), .1, (m[2]-mz)/depth)
    for a, c, col in ((lo, hi, rock(tone, (y0+y1)/2)), (hi, tp, hsl(4, 1, tone+8))):
        for i in (0, 1, 3): q.quad(a[i], a[(i+1) % 4], c[(i+1) % 4], c[i], col, out, True)
    q.fan(tp, hsl(4, 1, tone+4), UP, flat=True)
for s in (-1, 1):
    def B(x0, x1, *a, **k): block(*(sorted((s*x0, s*x1))), *a, **k)
    B(392, 560, -20, 250, 20, 200, 17, 12); B(400, 540, 250, 420, 36, 190, 15, 12, 8)       # cheek
    B(540, 720, -20, 330, 60, 170, 14, 14); B(560, 700, 330, 520, 80, 150, 16, 14, 10)
    B(700, 900, -20, 400, 100, 140, 13, 14); B(720, 880, 400, 590, 120, 130, 15, 12, 14)
    B(486, 530, -20, 470, -8, 60, 21, 6, 4)                                               # pilaster
    B(470, 546, 446, 482, -20, 80, 23, 0, 0)
B = block
B(-420, 420, 440, 520, 48, 190, 16, 10); B(-400, -150, 520, 640, 60, 180, 15, 12, 6); B(150, 400, 520, 640, 60, 180, 15, 12, 6)
B(-150, 150, 520, 700, 40, 200, 18, 16, 14); B(-420, 420, 640, 690, 84, 160, 14, 8, 20); B(-90, 90, 690, 780, 60, 170, 17, 14, 24)
# eyes: slanted sockets with fire behind the brow
for s in (-1, 1):
    q = part(CX+s*230, MZ); e = [(-92, -4), (-20, -36), (78, -14), (96, 34), (0, 14)]
    X = lambda u: s*(-u) + s*260
    fr = [P3(q, X(u*1.25), 580+v*1.3, 40) for u, v in e]; bk = [P3(q, X(u), 580+v, 52) for u, v in e]
    fr2 = [P3(q, X(u*1.25), 580+v*1.3, 62) for u, v in e]
    for i in range(5):
        j = (i+1) % 5; q.quad(fr[i], fr[j], bk[j], bk[i], hsl(4, 1, 24), S, True)
        q.quad(fr[i], fr[j], fr2[j], fr2[i], hsl(4, 1, 13), lambda m: (m[0]-CX-s*260, m[1]-580*YS, 0), True)
    q.fan(bk, HOTTER, S, flat=True)
    q = part(CX+s*230, MZ)          # heavy brow ridge over each eye
    a = [(-130, 40), (110, 84)]; W = [(0, 30), (26, 8), (30, -20), (0, -34), (-22, -10)]
    ends = [[P3(q, X(u), 580+v+dy, 20+dz) for dy, dz in W] for u, v in a]
    for i in range(5): q.quad(ends[0][i], ends[0][(i+1) % 5], ends[1][(i+1) % 5], ends[1][i], hsl(4, 1, 22), lambda m: (0, m[1]-640*YS, -(MZ+15-m[2]) if m[2] > MZ+15 else -30), True)
    for r in ends: q.fan(r, hsl(4, 1, 18), (((q.v[r[0]][0]-CX-s*260) or 1), 0, 0), flat=True)
def spike(q, pts, col0, col1, n=6):  # tapered curved horn through (x, y, o, radius)
    rings = []
    for k, (x, y, o, r) in enumerate(pts):
        x1, y1, *_ = pts[min(k+1, len(pts)-1)]; x0, y0, *_ = pts[max(k-1, 0)]
        dx, dy = x1-x0, y1-y0; l = math.hypot(dx, dy) or 1; nx, ny = -dy/l, dx/l
        rings.append([P3(q, x+nx*r*math.cos(i*2*math.pi/n), y+ny*r*math.cos(i*2*math.pi/n), o+r*math.sin(i*2*math.pi/n)) for i in range(n)])
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        t = k/max(1, len(rings)-2); mx, my, mo = [(pts[k][i]+pts[k+1][i])/2 for i in range(3)]
        col = hsl(5, 2 if t < .8 else 3, lerp(col0, col1, t))
        for i in range(n): q.quad(a[i], a[(i+1) % n], b[(i+1) % n], b[i], col, lambda m: (m[0]-CX-mx, m[1]-my*YS, m[2]-MZ-mo))
for s in (-1, 1):
    q = part(CX+s*600, MZ)
    spike(q, [(s*430, 610, 90, 74), (s*560, 640, 60, 70), (s*690, 700, 20, 60), (s*770, 800, -20, 46), (s*780, 910, -50, 30), (s*735, 1000, -70, 15), (s*690, 1050, -80, 1)], 20, 50, 7)
for x, y, l, w in ((-232, 296, 120, 27), (-140, 346, 150, 31), (-48, 362, 104, 25), (48, 362, 104, 25), (140, 346, 150, 31), (232, 296, 120, 27)):
    q = part(CX+x, MZ); spike(q, [(x, y+26, 26, w), (x*.99, y-l*.4, 6, w*.8), (x*.97, y-l*.8, 4, w*.4), (x*.96, y-l, 10, 1)], 34, 56)
for x, l, w in ((-262, 150, 32), (-176, 104, 26), (176, 104, 26), (262, 150, 32)):
    q = part(CX+x, MZ); spike(q, [(x, -16, -14, w), (x*.98, l*.5, -26, w*.8), (x*.95, l, -10, 1)], 30, 54)
lavafall(CX, MZ+120, 0, -1, 560, 236, 6, 190)
q = part(CX, MZ); q.quad(P3(q, -330, -10, 182), P3(q, 330, -10, 182), P3(q, 330, 350, 182), P3(q, -330, 350, 182), HOT, S)

# ================================================================ export
def encode(parts, ox, oy, oz):
    v, faces, cols, flat, tex, coord, tt = [], [], [], [], [], [], []
    for p in parts:
        b = len(v); u = len(tt)
        v += [[x-ox, -(y-oy), z-oz] for x, y, z in p.v]; tt += [tuple(b+i for i in t) for t in p.uv]
        for a, q_, c, col, fl, tx, uv in p.f:
            faces.append((b+a, b+c, b+q_)); cols.append(col); flat.append(1 if fl else 0); tex.append(tx); coord.append(u+uv if uv >= 0 else -1)
    g = dict(vertices=v, faces=faces, colors=cols, priority=0, render_types=flat)
    if tt: g.update(face_textures=tex, texture_coords=coord, texture_types=[0]*len(tt), texture_triangles=tt)
    return native_codec.model(g), len(v), len(faces), len(tt)

def walkable(tx, tz):
    if (tx, tz) in PYLONS: return False
    disc_ok = all(math.hypot(tx+i-32, tz+j-32) <= 10.22 for i in (0, 1) for j in (0, 1))
    return disc_ok or (30 <= tx < 34 and 18 <= tz < 23) or (28 <= tx < 36 and 13 <= tz < 18)
high = {(tx+i, tz+j) for tx in range(64) for tz in range(64) if walkable(tx, tz) or (tx, tz) in PYLONS for i in (0, 1) for j in (0, 1)}
RN = random.Random(7); noise = [[RN.random() for _ in range(64)] for _ in range(64)]
def ground(x, z):                    # height of a terrain corner in steps of 8 units above the lava
    if (x, z) in high: return FLOOR_STEP
    d = math.hypot(x-32, z-32)
    if d < 20.3: return 0
    k = height_factor(math.atan2(z-32, x-32)); back = clamp((d-20)/9)
    return int(lerp(3 + 26*back**1.5, 46 + 16*back, k*k*(3-2*k)) + 5*noise[x][z])
# The cache's transparent (0xff00ff) overlays: not drawn in the world, but clickable and on the minimap,
# in their secondary colour: near-black stone, and amber.
STONE_TILE, LAVA_TILE = 58, 256
def terrain():
    b = bytearray(); w = lambda n: b.extend((n >> 8, n & 255))
    for level in range(4):
        for x in range(64):
            for z in range(64):
                if level == 0:
                    if not walkable(x, z): w(49+1)
                    if math.hypot(x+.5-32, z+.5-32) > 20: w(81 + 1 + (240 if noise[x][z] < .6 else 241))
                    else:                # invisible, but the client only takes walk clicks on a tile that exists
                        w(2); w(1 + (STONE_TILE if (x, z) in PYLONS or walkable(x, z) else LAVA_TILE))
                    h = ground(x, z); w(1); b.append(h if h > 1 else 1)
                else: w(0)
    return bytes(b)
(OUT/'terrain.bin').write_bytes(terrain())

chunks = {}
for p in PARTS:
    if p.f: chunks.setdefault((int(p.a[0]//1024), int(p.a[1]//1024)), []).append(p)
info = dict(region=5912, chunks=[], pylons=PYLONS, bowl=BOWL, walkable=[(x, z) for x in range(64) for z in range(64) if walkable(x, z)])
for (i, j), ps in sorted(chunks.items()):
    # A loc stands at the terrain height of its footprint's centre corner: cancel it, so every chunk shares one zero.
    data, nv, nf, nt = encode(ps, i*1024+512, ground(i*8+4, j*8+4)*8, j*1024+512); name = f'chunk_{i}_{j}.bin'
    assert nt <= 255, (name, nt)
    (OUT/name).write_bytes(data); info['chunks'].append(dict(file=name, x=i*8, z=j*8, verts=nv, tris=nf))

# the way out: a rift of fire between two horns, 2x1 tiles, its own loc so it can be clicked
PARTS.clear(); CX, MZ = 0, 0
for s in (-1, 1):
    box(s*92, 0, 62, 70, 0, 26, 18, 6, 4); q = part(0, 0)
    spike(q, [(s*92, 14, 0, 27), (s*108, 90, 0, 25), (s*100, 170, 0, 20), (s*68, 238, 0, 13), (s*26, 276, 0, 1)], 20, 46)
q = part(0, 0); pts = [(-66, 12), (66, 12), (80, 90), (74, 165), (44, 222), (0, 252), (-44, 222), (-74, 165), (-80, 90)]
for o, d in ((-5, -1), (5, 1)):
    r = [q.p(x, y, o) for x, y in pts]; r2 = [q.p(x*.62, 120+(y-120)*.66, o*2) for x, y in pts]
    for i in range(9): q.quad(r[i], r[(i+1) % 9], r2[(i+1) % 9], r2[i], HOT, (0, 0, d), True)
    q.uv.append((q.p(-64, 60, o*2), q.p(64, 60, o*2), q.p(-64, 188, o*2))); m = q.p(0, 125, o*2.4)
    for i in range(9): q.tri(r2[i], r2[(i+1) % 9], m, 127, (0, 0, d), False, LAVA, len(q.uv)-1)
data, nv, nf, _ = encode(PARTS, 0, 0, 0); (OUT/'rift.bin').write_bytes(data)
info['rift'] = dict(verts=nv, tris=nf); (OUT/'room.json').write_text(json.dumps(info))
print(len(info['chunks']), 'chunks', sum(c['tris'] for c in info['chunks']), 'tris; biggest', max(c['tris'] for c in info['chunks']), '; walkable tiles', len(info['walkable']))
