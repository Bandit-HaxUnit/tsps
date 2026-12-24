"""The grim, layered look: gaunt bodies, torn cloth, mail, straps, fur, rope and charms.

Everything here is added on top of a body as separate pieces. Angles: 0 is the front, 90 its left (+x), 180 the back.
"""
import bmesh, random
from mathutils import Vector
from skin import *
from rigs import *
from people import held
S_, C_ = lambda a: math.sin(math.radians(a)), lambda a: math.cos(math.radians(a))
tone = lambda col, d: (col[0], col[1], max(3, min(120, int(round(col[2] + d)))))
def grain(p, k=1.0): return math.sin(p[0] * 31 * k + p[2] * 17 * k) * math.sin(p[1] * 29 * k - p[2] * 23 * k + 1.3)
def worn(col, spread=5, low=None, dirt=(5, 2, 14), step=3):
    """Uneven, dirtier towards the height `low` = (from, to)."""
    def f(n, p):
        d = grain(p) * spread
        if low: d -= 14 * max(0, min(1, (low[0] - p.z) / (low[0] - low[1]))) ** 2
        return tone(col, round(d / step) * step)
    return f
def lofted(c, rows, colour, bone, out, close=False, flat=False):
    """Faces between rows of points, turned to where out(centre) points."""
    bm = bmesh.new(); v = [[bm.verts.new(p) for p in r] for r in rows]
    for a, b in zip(v, v[1:]):
        for j in range(len(a) - (0 if close else 1)):
            k = (j + 1) % len(a)
            for tri in ((a[j], a[k], b[k]), (a[j], b[k], b[j])) if j % 2 else ((a[j], a[k], b[j]), (a[k], b[k], b[j])):
                if (tri[0].co - tri[1].co).length < 1e-4 or (tri[1].co - tri[2].co).length < 1e-4 or (tri[0].co - tri[2].co).length < 1e-4: continue
                f = bm.faces.new(tri); f.normal_update()
                if f.normal.dot(Vector(out(f.calc_center_median()))) < 0: f.normal_flip()
    return c.add(bm, colour, bone=bone, flat=flat)
def drape(c, bone, rings, colour, arc=(0, 360), n=18, folds=7, deep=.05, hem=.05, seed=1, lining=None, tear=.25, flat=False):
    """Cloth hanging round a middle. rings: (z, rx, ry, cx, cy) from the top down; the last row is torn by up to `hem`."""
    rng = random.Random(seed); whole = arc[1] - arc[0] >= 360; m = n if whole else n + 1; ph = rng.uniform(0, 6); rows, inner = [], []
    bite = [rng.uniform(-.4, .6) * hem - (hem * 2.2 if rng.random() < tear else 0) * -1 for _ in range(m)]
    for i, (z, rx, ry, cx, cy) in enumerate(rings):
        t = i / (len(rings) - 1); row, ins = [], []
        for j in range(m):
            a = arc[0] + (arc[1] - arc[0]) * j / n; w = 1 + deep * (.25 + t) * (math.sin(folds * math.radians(a) + ph) + .5 * math.sin(folds * 2.3 * math.radians(a) + 1)); zz = z + (bite[j] if i == len(rings) - 1 else 0)
            x, y = cx + S_(a) * rx * w, cy - C_(a) * ry * w; row.append((x, y, zz)); ins.append((x - S_(a) * .014, y + C_(a) * .014, zz + .004))
        rows.append(row); inner.append(ins)
    mid = lambda p: min(rings, key=lambda r: abs(r[0] - p.z)); out = lambda p: (p.x - mid(p)[3], p.y - mid(p)[4], .02)
    lofted(c, rows, colour, bone, out, whole, flat)
    if lining: lofted(c, inner, lining, bone, lambda p: tuple(-x for x in out(p)), whole, flat); lofted(c, [rows[-1], inner[-1]], lining, bone, lambda p: (0, 0, -1), whole, flat)
def finer(rings, k=2):
    """More rows between the given ones."""
    return [tuple(a + (b - a) * i / k for a, b in zip(p, q)) for p, q in zip(rings, rings[1:]) for i in range(k)] + [rings[-1]]
def mail(steel=(10, 0, 31), rust=(5, 1, 25), size=.024):
    """Links as a checker of lighter and darker faces, rusty in places."""
    def f(n, p):
        a = math.atan2(p.x, -p.y); k = int(math.floor(p.z / size) + math.floor(a * 9)) % 2; r = grain(p, .42) > .38
        return tone(rust if r else steel, 4 if k else -4)
    return f
def on_body(c, bones, angle, z, middle=(0, 0), off=.006):
    """The skin of the named bones, met from outside at this angle -> (point, outward)."""
    d = A(S_(angle), -C_(angle), 0); fs = [f for b, _, f in c.prims if b in bones]; t = np.linspace(1.2, 0, 480)[:, None]; p = A(middle[0], middle[1], z) + t * d; k = c.melt
    v = np.array([f(p) for f in fs]); m = v.min(0); v = m - k * np.log(np.exp(-(v - m) / k).sum(0)); hit = np.flatnonzero(v < 0); q = p[hit[0]] if len(hit) else A(middle[0], middle[1], z) + d * .1
    return q + d * off, d
def ribbon(c, bone, pts, wide, thick, colour):
    """A strap through (point, outward) pairs."""
    P = [Vector(p) for p, _ in pts]; rows = []
    for i, (p, o) in enumerate(pts):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); o = Vector(o); u = t.cross(o).normalized() * wide / 2; q = P[i]; rows.append([q + u - o * thick, q + u + o * thick, q - u + o * thick, q - u - o * thick])
    cen = lambda p: min(range(len(P)), key=lambda i: (P[i] - p).length)
    lofted(c, rows, colour, bone, lambda p: (p - P[cen(p)]) + Vector(pts[cen(p)][1]) * thick * .4, flat=True)
def strap(c, bone, bones, path, wide, colour, thick=.008, middle=(0, 0), off=.006):
    """path: (angle, z) pairs lying on the body."""
    ribbon(c, bone, [on_body(c, bones, a, z, middle, off) for a, z in path], wide, thick, colour)
def lock(c, bone, p, out, length, wide, colour, fall=(0, 0, -1), lift=.25, back=False, bow=.35, flat=False):
    """One tapering lock of hair or a feather: rooted at p, lying outwards, pointing along `fall`."""
    p, o, d = Vector(p), Vector(out).normalized(), Vector(fall).normalized(); s = d.cross(o).normalized() * wide / 2; o = s.cross(d).normalized(); o = o if o.dot(Vector(out)) > 0 else -o
    mid = p + d * length * .5 + o * length * lift * bow; tip = p + d * length + o * length * lift; r = wide * .32; bm = bmesh.new(); L0, R0, M0, L1, R1, M1, T = (bm.verts.new(x) for x in (p - s, p + s, p + o * r, mid - s * .92, mid + s * .92, mid + o * r, tip))
    for f in ((L0, M0, M1), (L0, M1, L1), (M0, R0, R1), (M0, R1, M1), (L1, M1, T), (M1, R1, T)):
        f = bm.faces.new(f); f.normal_update()
        if f.normal.dot(o) < 0: f.normal_flip()
    if back:
        for f in ((L0, L1, R1), (L0, R1, R0), (L1, T, R1)):
            f = bm.faces.new(f); f.normal_update()
            if f.normal.dot(o) > 0: f.normal_flip()
    return c.add(bm, colour, bone=bone, flat=flat)
def chain(c, bone, a, b, colour=(10, 0, 32), r=.012, sag=.0, links=None):
    a, b = Vector(a), Vector(b); n = links or max(3, int((b - a).length / .035))
    for i in range(n):
        t = (i + .5) / n; p = a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); d = (b - a).normalized(); s = d.orthogonal().normalized(); s = s if i % 2 else d.cross(s); h = (b - a).length / n * .62
        c.hull([p + d * h, p - d * h, p + s * r, p - s * r, p + d.cross(s) * r * .4], tone(colour, 8 if i % 2 else 0), bone=bone, flat=False)
def skull(c, bone, at, size, colour=(8, 1, 74), face=(0, -1, 0)):
    """A small skull looking along `face`."""
    p, f = Vector(at), Vector(face).normalized(); s = f.cross(Vector((0, 0, 1))).normalized(); u = s.cross(f); q = lambda x, y, z: p + s * x * size + f * y * size + u * z * size
    c.hull([q(*v) for v in ((-.8, 0, .3), (.8, 0, .3), (-.55, .7, .55), (.55, .7, .55), (0, .2, 1), (-.5, -.8, .5), (.5, -.8, .5), (-.6, .75, -.2), (.6, .75, -.2), (0, -.8, -.3), (-.6, -.3, -.4), (.6, -.3, -.4))], colour, bone=bone, flat=False)
    c.hull([q(*v) for v in ((-.42, .3, -.2), (.42, .3, -.2), (-.38, .85, -.2), (.38, .85, -.2), (-.30, .8, -.8), (.30, .8, -.8), (0, .2, -.7))], tone(colour, -12), bone=bone, flat=False)
    for x in (-.34, .34): c.hull([q(x + a, y, .12 + b) for a, b in ((-.2, -.14), (.2, -.17), (.16, .2), (-.18, .17)) for y in (.6, .84)], (5, 1, 6), bone=bone, flat=False)
def candle(c, bone, at, h=.08, r=.018, lit=True):
    p = Vector(at); c.tube([(p, r * 1.25), (p + Vector((0, 0, h * .3)), r), (p + Vector((0, 0, h)), r * .9)], 5, (8, 1, 66), bone=bone, flat=False)
    if lit: c.tube([(p + Vector((0, 0, h)), r * .3), (p + Vector((0, 0, h + r * 1.3)), r * .62), (p + Vector((0, 0, h + r * 3.6)), 0)], 4, (7, 7, 78), bone=bone, flat=False)
def fingers(c, r, side, colour, claw=None, long=1.0, grip=True, y=0):
    """Four fingers and a thumb on a hand; closed round a grip or hanging half open."""
    s = 1 if side == "L" else -1; bone = "hand" + side; x, y0, z = r.at(bone); y0 += y
    w = A(x, y0 - .005, z + .035); c.hull([w + A(a, b, 0) for a in (-.022, .022) for b in (-.024, .024)] + [A(x + a, y0 + b, z - .078) for a in (-.014, .026) for b in (-.076, .036)] + [A(x + s * .030, y0 - .02, z - .030)], colour, bone=bone, flat=False)
    for i in range(4):
        a = A(x + s * .018, y0 - .060 + .026 * i, z - .070 - .004 * (i in (1, 2))); l = long * (.050 if i in (1, 2) else .043)
        path = [(a, .0135), (a + A(s * .004, -.004, -l), .012), (a + A(-s * (.034 if grip else .012), -.008, -l * (1.15 if grip else 1.9)), .009)]
        c.tube(path, 4, tone(colour, -4 * (i % 2)), bone=bone, flat=False)
        if claw: e = path[-1][0]; c.tube([(e, .009), (e + A(-s * .010, -.006, -.040), 0)], 3, claw, bone=bone, flat=False)
    a = A(x - s * .018, y0 - .055, z - .035); c.tube([(a, .0145), (a + A(-s * .014, -.030, -.030), .0125), (a + A(-s * .006, -.040, -.066), .009)], 4, colour, bone=bone, flat=False)

def gaunt(r, look, seed=1, melt=.018, wide=1.0, chest=1.0, head=1.0, legs=True, feet=True, thin=1.0, sleeve=None, hood=False):
    """A lean body with a real skull under the skin. Materials: skin, top, arm (upper arm), sleeve, legs, wrap (shins), boots."""
    c = Creature(r.rig, seed, melt); k = r.k; hx, hz = k["hips"], k["hip"]; sx, sz = k["shoulder"]; ex, ez = k["elbow"]; ax, az = k["hand"]; wz, nz, kz, le = k["waist"], k["neck"], k["knee"], k["lean"]; w, b = wide, thin; m = lambda n, o: n if n in look else o
    c.vol("root", "legs", ell((0, .01, hz + .02), (.140 * w, .105 * w, .11)))
    c.vol("torso", "top", cone((0, .005, wz), (0, -le * .35 + .01, sz - .16), .108 * w, .135 * w * chest, (1.16, .82, 1))); c.vol("torso", "top", ell((0, -le * .5 + .01, sz - .10), (.185 * w * chest, .125 * w * chest, .13)))
    c.vol("torso", "top", cone((-sx + .05, -le * .6 + .015, sz + .005), (sx - .05, -le * .6 + .015, sz + .005), .060 * b, .060 * b)); c.vol("torso", "skin", cone((0, -le * .55 + .02, sz), (0, -le + .01, nz + .06), .062, .046))
    H = lambda x, y, z: (x * head, -le + y * head, nz + z * head); q = head
    c.vol("head", "skin", ell(H(0, .022, .205), (.092 * q, .112 * q, .098 * q))); c.vol("head", "skin", ell(H(0, -.030, .145), (.076 * q, .072 * q, .085 * q)))            # skull, face
    c.vol("head", "skin", cone(H(-.050, -.092, .198), H(.050, -.092, .198), .020 * q, .020 * q)); c.pair("head", "skin", lambda s: ell(H(s * .058, -.070, .142), (.022 * q, .026 * q, .017 * q)))                         # brow, cheekbones
    c.vol("head", "skin", cone(H(0, -.104, .188), H(0, -.128, .138), .013 * q, .018 * q)); c.vol("jaw", "skin", ell(H(0, -.066, .066), (.044 * q, .044 * q, .032 * q))); c.pair("jaw", "skin", lambda s: cone(H(s * .062, .0, .098), H(s * .024, -.080, .060), .020 * q, .017 * q))
    c.pair("head", "skin", lambda s: ell(H(s * .094, .022, .150), (.011 * q, .024 * q, .034 * q))); c.carve(both(ell(H(.036, -.112, .172), (.022 * q, .026 * q, .016 * q)))); c.carve(both(ell(H(.078, -.070, .100), (.020 * q, .036 * q, .024 * q))))
    y = -le * .6; c.pair("armU*", m("arm", "top"), lambda s: cone((s * sx, y + .015, sz), (s * ex, y + .02, ez), .058 * b, .042 * b)); c.pair("armU*", m("arm", "top"), lambda s: ell((s * (sx + .015), y + .015, sz - .02), (.064 * b, .062 * b, .070 * b)))
    c.pair("armL*", m("sleeve", "skin"), lambda s: cone((s * ex, y + .02, ez), (s * (ex + ax) / 2, y - .005, (ez + az) / 2 + .03), .044 * b, .045 * b)); c.pair("armL*", m("sleeve", "skin"), lambda s: cone((s * (ex + ax) / 2, y - .005, (ez + az) / 2 + .03), (s * ax, y - .03, az + .02), .043 * b, .028 * b))
    c.pair("hand*", m("hands", "skin"), lambda s: ell((s * ax, y - .035, az - .040), (.024 * b, .042 * b, .046 * b)))
    if legs:
        c.pair("legU*", "legs", lambda s: cone((s * hx, .01, hz), (s * hx * 1.12, -.012, kz), .080 * b, .052 * b)); c.pair("legL*", m("wrap", "legs"), lambda s: cone((s * hx * 1.12, -.012, kz), (s * hx * 1.14, .018, .14), .050 * b, .036 * b)); c.pair("legL*", m("wrap", "legs"), lambda s: ell((s * hx * 1.13, .024, kz - .10), (.048 * b, .054 * b, .095)))
    if feet: c.pair("legL*" if legs else "root", "boots", lambda s: cone((s * hx * 1.14, .032, .042), (s * hx * 1.35, -.120, .030), .046 * b, .034 * b, (1, 1, .85))); c.pair("legL*" if legs else "root", "boots", lambda s: cone((s * hx * 1.14, .018, .20), (s * hx * 1.14, .022, .06), .046 * b, .045 * b))
    c.fine(ell(H(0, -.045, .14), (.12 * q, .13 * q, .16 * q))); c.H, c.head = H, head; return c
def grim_face(c, look, eye=(8, 1, 70), stubble=None, brow=(5, 2, 12), size=1.0, on="skin", scar=True, mouth=True):
    """Sunken eyes, hollow cheeks, a thin mouth."""
    H, q = c.H, c.head * size; h, s, l = look[on]; x, _, z = H(.036, 0, .172); at = lambda a, b: (H(a, 0, 0)[0], H(0, 0, b)[2])
    c.paint(both(ell(H(.036, -.09, .172), (.031 * q, .07 * q, .024 * q))), tone((h, s, l), -17), on); c.mark((x, z), (.0165 * q, .0085 * q), eye, on); c.mark((x - .002, z), (.0062 * q, .0095 * q), (0, 0, 4), on)
    if brow: c.mark(at(.036, .200), (.030 * q, .0075 * q), brow, on, 14, square=True)
    c.paint(both(ell(H(.066, -.07, .100), (.024 * q, .05 * q, .034 * q))), -10, on); c.paint(both(ell(H(.056, -.08, .144), (.024 * q, .05 * q, .011 * q))), 6, on); c.paint(above(H(0, 0, .222)[2]), -6, on)
    if stubble: c.paint(within(ell(H(0, -.06, .062), (.085 * q, .10 * q, .040 * q)), before(H(0, .0, 0)[1])), stubble, on)
    if mouth: c.mark(at(0, .080), (.030 * q, .0065 * q), (1, 2, max(5, l - 40)), on, one=True)
    if scar: c.mark(at(-.050, .135), (.006 * q, .034 * q), (1, 2, max(20, l - 8)), on, 24, one=True)

# ---- more pieces
def lathe(c, bone, at, profile, n, colour, wobble=0, seed=1, squash=(1, 1), lining=None, flat=False, lean=(0, 0)):
    """A turned shape: profile (radius, height) from the top middle outwards and down. Hats, helmets, pots."""
    rng = random.Random(seed); at = Vector(at); w = [1 + rng.uniform(-wobble, wobble) for _ in range(n)]; up = [rng.uniform(-wobble, wobble) for _ in range(n)]
    ring = lambda r, z, d=0: [tuple(at + Vector((S_(360 * j / n) * r * w[j] * squash[0] + lean[0] * z, -C_(360 * j / n) * r * w[j] * squash[1] + lean[1] * z, z - d + up[j] * r))) for j in range(n)]
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        out = lambda p, s=1: ((p.x - at.x) / max(.01, math.hypot(p.x - at.x, p.y - at.y)) * (z0 - z1) * s, (p.y - at.y) / max(.01, math.hypot(p.x - at.x, p.y - at.y)) * (z0 - z1) * s, (r1 - r0) * s)
        lofted(c, [ring(r0, z0), ring(r1, z1)], colour, bone, out, True, flat)
        if lining: lofted(c, [ring(r0 * .97, z0, .012), ring(r1 * .97, z1, .012)], lining, bone, lambda p: out(p, -1), True, flat)
def hoop(c, bone, z, rx, ry, wide, colour, cx=0, cy=0, thick=.009, n=14, wave=.01):
    """A belt or a band all the way round."""
    ribbon(c, bone, [((cx + S_(a) * rx, cy - C_(a) * ry, z + wave * S_(2 * a)), (S_(a), -C_(a), 0)) for a in [360 * i / n for i in range(n + 1)]], wide, thick, colour)
def dome(c, bone, at, size, colour, turn=(0, 0, 0), low=-.15, n=7):
    """A plate of armour, a cap of moss: the upper part of an egg."""
    m = rotation(turn); c.hull([tuple(A(*at) + m @ A(math.cos(t) * k * size[0], math.sin(t) * k * size[1], z * size[2])) for t in np.arange(0, 6.2, 6.283 / n) for k, z in ((1, low), (.86, .45), (.42, .9))], colour, bone=bone, flat=False)
def skirts(c, bone, top, low, colour, arc=(0, 360), out=0, n=18, rows=4, folds=9, deep=.06, hem=.05, seed=1, lining=None, tear=.25, end=None):
    """Cloth between two rings (z, rx, ry, cy); `end` stops it higher up, `out` lies it over what is below."""
    e = end if end is not None else low[0]; at = lambda z: (lambda t: (z, top[1] + (low[1] - top[1]) * t + out, top[2] + (low[2] - top[2]) * t + out, 0, top[3] + (low[3] - top[3]) * t))((top[0] - z) / (top[0] - low[0]))
    drape(c, bone, [at(top[0] + (e - top[0]) * i / rows) for i in range(rows + 1)], colour, arc, n, folds, deep, hem, seed, lining, tear)
def coat(c, bones, bone_of, rows, ys, wide, hair, seed=1, fall=(.10, .22, -1), lift=.12, bow=.9, keep=None, back=None):
    """Overlapping locks on both flanks: rows (height, length), ys (from, to, step)."""
    rng = random.Random(seed); fs = [f for b, _, f in c.prims if b in bones]
    for i, (z, l) in enumerate(rows):
        for k, y in enumerate(np.arange(ys[0] + ys[2] * .5 * (i % 2), ys[1], ys[2])):
            if keep and not keep(y, z): continue
            zz = z + rng.uniform(-.02, .02); q = A(1.4, y, zz) + np.linspace(0, 1, 400)[:, None] * A(-1.4, 0, 0); hit = np.flatnonzero(np.min([f(q) for f in fs], axis=0) < .012)
            if not len(hit) or q[hit[0]][0] < wide * .3: continue
            x = q[hit[0]][0]; ll = l * rng.uniform(.8, 1.2); col = hair[(k * 3 + i) % len(hair)]
            for s in (1, -1): lock(c, bone_of(y), (s * x, y + .06 * wide * s, zz), (s, 0, .2), ll, wide, worn(col, 3), fall=(s * fall[0], fall[1], fall[2]), lift=lift, bow=bow, back=back is not None and z < back)
def shins(c, r, hair, zs, wide, length, lw, legs=("foreL", "hindL"), n=5, lift=.16):
    """Hair round the lower legs of a beast."""
    for up in legs:
        for s, side in ((1, "L"), (-1, "R")):
            x, y, _ = r.at(up + side)
            for i, z in enumerate(zs):
                for k in range(n): a = 360 / n * (k + .5 * (i % 2)); lock(c, up + side, (x + S_(a) * wide * (1 - .1 * i), y - .01 - C_(a) * wide * (1.05 - .1 * i), z), (S_(a), -C_(a), .1), length, lw, worn(hair[(k + i) % len(hair)], 3), lift=lift, bow=.9)
def rune(c, bone, at, way, up, size, colour, kind=0):
    """A small raised sign on a surface: at, facing `way`."""
    p, o, u = Vector(at), Vector(way).normalized(), Vector(up).normalized(); s = u.cross(o).normalized(); r = size * .13
    marks = {0: [((0, .1), (.35, .45)), ((0, .1), (-.35, .45))], 1: [((0, .5), (.35, .2)), ((.35, .2), (0, -.05))], 2: [((-.3, -.3), (.3, .3)), ((-.3, .3), (.3, -.3))]}[kind]
    for (x0, y0), (x1, y1) in [((0, -.5), (0, .5)), *marks]:
        a, b = p + s * x0 * size + u * y0 * size, p + s * x1 * size + u * y1 * size; d = (b - a).normalized().cross(o) * r; c.hull([a + d, a - d, b + d, b - d, (a + b) / 2 + o * r], colour, bone=bone, flat=False)
def rag(c, bone, pts, wide, colour, thick=.006): ribbon(c, bone, pts, wide, thick, colour)
def lock_ring(c, bone, at, rx, ry, n, length, wide, cols, lift=.2, bow=.8, back=True, start=0, arc=360, fall=0.0, up=.15, spread=3, down=-1, rows=1, drop=.06, grow=.012, bend=0):
    """Rows of locks or leaves round a middle: hair, collars, skirts of leaves."""
    for row in range(rows):
        for k in range(n):
            a = start + arc * (k + .5 * (row % 2)) / n; l = length * (.85 + .3 * ((k * 5 + row) % 4) / 3); r = grow * (rows - 1 - row)
            lock(c, bone, (at[0] + S_(a) * (rx + r), at[1] - C_(a) * (ry + r), at[2] + drop * (row - rows + 1)), (S_(a), -C_(a), up), l, wide, worn(cols[(k * 3 + row) % len(cols)], spread), lift=lift, bow=bow, back=back and row == 0, fall=(S_(a) * fall, -C_(a) * fall + bend, down))
def stilts(c, r, colour, thick=.0125, foot=.075, claw=(6, 1, 16)):
    """A bird's lower legs and toes, too thin for the skin."""
    for s, n in ((1, "L"), (-1, "R")):
        x, y, z = r.at("legL" + n); c.tube([((x, y - .004, z + .03), thick * 1.3), ((x, y + .002, z * .55), thick), ((x, y - .010, .020), thick * 1.15)], 5, lambda n, p: tone(colour, -6 if int(p.z * 60) % 2 else 3), bone="legL" + n, flat=False)
        for a in (-34, 0, 34, 180): l = foot * (.6 if a == 180 else 1); e = A(x + S_(a) * l * s, y - .010 - C_(a) * l, .010); c.tube([((x, y - .010, .020), thick), (tuple((A(x, y - .010, .022) + e) / 2 + A(0, 0, .006)), thick * .85), (tuple(e), thick * .6)], 4, colour, bone="legL" + n, flat=False); c.tube([(tuple(e), thick * .6), (tuple(e + A(S_(a) * .016 * s, -C_(a) * .016, -.006)), 0)], 3, claw, bone="legL" + n, flat=False)
def over(c, bones, bone, ys, zc, colour, lining, drop=.15, off=.02, n=12, reach=105, hem=.04, seed=1, x=0):
    """A cloth laid over a beast's back, hanging `drop` below where it leaves the body. Rows run along y."""
    rng = random.Random(seed); fs = [f for b, _, f in c.prims if b in bones]; rows = []; k = c.melt
    for y in ys:
        row = []
        for u in np.linspace(-1, 1, n + 1):
            a = u * reach; m = min(abs(a), 88) * (1 if a >= 0 else -1); d = A(S_(m), 0, C_(m)); q = A(x, y, zc) + np.linspace(1.2, 0, 400)[:, None] * d; v = np.array([f(q) for f in fs]); mn = v.min(0); v = mn - k * np.log(np.exp(-(v - mn) / k).sum(0)); hit = np.flatnonzero(v < 0); p = q[hit[0]] + d * off if len(hit) else A(x, y, zc) + d * .1
            if abs(a) > 88: p = p + A(.02 * u, 0, -drop * (abs(a) - 88) / (reach - 88))
            row.append(p)
        for e in (0, -1): row[e] = row[e] + A(0, 0, rng.uniform(-hem, hem))
        rows.append([tuple(p) for p in row])
    lofted(c, rows, colour, bone, lambda p: (p.x - x, 0, p.z - zc + .02)); lofted(c, [[(x + (p[0] - x) * .97, p[1], p[2] - .012) for p in r_] for r_ in rows], lining, bone, lambda p: (x - p.x, 0, zc - p.z)); return rows
def robe(c, colour, low=.035, wide=(.305, .285), lining=None, hem=.03, seed=4, n=22, deep=.07): skirts(c, "root", (.905, .150, .118, 0), (low, *wide, .02), colour, n=n, rows=4, deep=deep, hem=hem, seed=seed, lining=lining)
def sleeves(c, r, colour, wide=1.0, lining=(4, 1, 8), hem=.05, end=.66, tear=.25):
    (ex, ez), (ax, az), y = r.k["elbow"], r.k["hand"], -r.k["lean"] * .6; mid = lambda t: (s * (ex + (ax - ex) * t), y + .02 - .05 * t)
    for s, n in ((1, "L"), (-1, "R")): drape(c, "armL" + n, [(ez + .035 + (end - ez - .035) * t, (.058 + .060 * t) * wide, (.062 + .080 * t) * wide, *mid(t)) for t in (0, .35, .7, 1)], colour, n=10, folds=5, deep=.06, hem=hem, seed=30 + s, lining=lining, tear=tear)
def cowl(c, colour, lining, front=30, tail=True, big=1.0):
    drape(c, "head", [(1.548, .022, .060, 0, .020), (1.528, .084 * big, .135 * big, 0, -.030), (1.465, .118 * big, .172 * big, 0, -.062), (1.385, .124 * big, .168 * big, 0, -.066), (1.305, .112 * big, .146 * big, 0, -.062), (1.225, .104, .114, 0, -.055)], colour, arc=(front, 360 - front), n=14, folds=5, deep=.03, hem=.01, seed=9, lining=lining)
    if tail: c.tube([((0, .055, 1.535), .060), ((.01, .150, 1.515), .038), ((.015, .215, 1.440), 0)], 6, colour, bone="head", flat=False)
def collar(c, colour, lining, seed=6, low=1.065, wide=.272): drape(c, "torso", [(1.275, .088, .088, 0, -.055), (1.215, .140, .122, 0, -.045), (1.145, .228, .165, 0, -.03), (low, wide, wide * .70, 0, -.02)], colour, n=18, folds=7, deep=.045, hem=.045, seed=seed, lining=lining)
def flower(c, bone, at, size, colour, way=(0, -1, .4), eye=(8, 5, 60)):
    p, o = Vector(at), Vector(way).normalized(); s = o.orthogonal().normalized(); u = o.cross(s)
    for k in range(5): a = math.radians(72 * k); d = s * math.cos(a) + u * math.sin(a); lock(c, bone, p, o, size, size * .85, tone(colour, -5 * (k % 2)), fall=tuple(d), lift=.25, back=True)
    c.hull([p + o * size * .35, p + s * size * .25, p - s * size * .25, p + u * size * .25, p - u * size * .25], eye, bone=bone, flat=False)
