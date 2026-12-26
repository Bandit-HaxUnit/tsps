"""One smooth skin per creature, the way recent OSRS creatures are built.

A body is described as volumes (round cones, ellipsoids, boxes, skirts), each belonging to a bone and a material.
They melt into one surface, which is thinned to a game-sized mesh. Markings are then cut into that surface along
their own outline, so an eye or a stripe has a clean edge. Rigid extras (horns, blades) are ordinary kit shapes.
Units: tiles, z up, the creature faces -y, its left is +x.
"""
import bpy, math
import numpy as np
from kit import Model, Mesh, hsl, shade, native_codec, write
A = lambda *v: np.array(v, float)
def rotation(turn):
    x, y, z = (math.radians(a) for a in turn); cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return A((cz, -sz, 0), (sz, cz, 0), (0, 0, 1)) @ A((cy, 0, sy), (0, 1, 0), (-sy, 0, cy)) @ A((1, 0, 0), (0, cx, -sx), (0, sx, cx))
# ---- shapes: each returns a signed distance (negative inside) for an (n, 3) array
def cone(a, b, ra, rb, wide=(1, 1, 1)):
    a, b, w = A(*a), A(*b), A(*wide); a, b = a / w, b / w; ab = b - a; l = max(1e-9, ab @ ab)
    def f(p): q = p / w; t = np.clip((q - a) @ ab / l, 0, 1); return (np.linalg.norm(q - a - t[:, None] * ab, axis=1) - ra - (rb - ra) * t) * w.min()
    return f
def ell(c, r, turn=(0, 0, 0)):
    c, r, m = A(*c), A(*r), rotation(turn)
    def f(p): q = (p - c) @ m; k = np.linalg.norm(q / r, axis=1); return k * (k - 1) / np.maximum(1e-9, np.linalg.norm(q / r ** 2, axis=1))
    return f
def box(c, size, turn=(0, 0, 0), soft=.03):
    c, h, m = A(*c), A(*size) / 2 - soft, rotation(turn)
    def f(p): q = np.abs((p - c) @ m) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - soft
    return f
def skirt(z0, z1, r0, r1, at=(0, 0), soft=.02):
    """An upright cloth cone with flat ends: radii (x, y) at the bottom z0 and at the top z1."""
    def f(p):
        t = np.clip((p[:, 2] - z0) / (z1 - z0), 0, 1); rx = r0[0] + (r1[0] - r0[0]) * t; ry = r0[1] + (r1[1] - r0[1]) * t; x, y = p[:, 0] - at[0], p[:, 1] - at[1]
        k = np.sqrt((x / rx) ** 2 + (y / ry) ** 2); return np.maximum((k - 1) * np.minimum(rx, ry), np.abs(p[:, 2] - (z0 + z1) / 2) - (z1 - z0) / 2) - soft
    return f
# ---- outlines for markings
def union(*fs): return lambda p: np.min([f(p) for f in fs], axis=0)
def both(*fs): return lambda p: np.min([f(p * A(s, 1, 1)) for f in fs for s in (1, -1)], axis=0)
def within(f, g): return lambda p: np.maximum(f(p), g(p))
def above(z, wave=0, n=5, seed=0): return lambda p: z - p[:, 2] + wave * np.sin(np.arctan2(p[:, 1], p[:, 0]) * n + seed)
def below(z, wave=0, n=5, seed=0): return lambda p: p[:, 2] - z + wave * np.sin(np.arctan2(p[:, 1], p[:, 0]) * n + seed)
def behind(y): return lambda p: y - p[:, 1]
def before(y): return lambda p: p[:, 1] - y
def bands(axis, every, width, start=0, wave=0): return lambda p: np.abs((p[:, axis] - start + wave * np.sin(p[:, (axis + 1) % 3] * 9) + every / 2) % every - every / 2) - width / 2
def patches(size, share, seed=0, sides=True):
    """Soft irregular patches, `share` of the surface or so. sides: the same on both."""
    rng = np.random.RandomState(seed); w = rng.normal(size=(9, 3)) / size * 1.5; ph = rng.uniform(0, 6.28, 9)
    level = np.quantile(np.sin(rng.uniform(-4, 4, (4000, 3)) @ w.T + ph).mean(1), share)
    def f(p): q = p * A(1, 1, 1); q[:, 0] = np.abs(q[:, 0]) if sides else q[:, 0]; return (np.sin(q @ w.T + ph).mean(1) - level) * size * .8
    return f

def thirds(f, m):
    """A triangle with some of its sides (0-1, 1-2, 2-0) split at the vertices m -> its pieces."""
    a, b, c = f
    while m[0] is None and any(x is not None for x in m): a, b, c = b, c, a; m = m[1:] + m[:1]
    if m[0] is None: return [(a, b, c)]
    if m[1] is not None and m[2] is not None: return [(a, m[0], m[2]), (m[0], b, m[1]), (m[2], m[1], c), (m[0], m[1], m[2])]
    if m[1] is not None: return [(m[0], b, m[1]), (a, m[0], m[1]), (a, m[1], c)]
    if m[2] is not None: return [(a, m[0], m[2]), (m[0], b, c), (m[0], c, m[2])]
    return [(a, m[0], c), (m[0], b, c)]

class Creature(Model):
    def __init__(self, rig, seed=1, melt=.03):
        super().__init__(rig, seed); self.prims, self.carves, self.paints, self.melt, self.detail, self.layers = [], [], [], melt, [], []
    # ---- the body
    def vol(self, bone, mat, f): self.prims.append((bone, mat, f)); return self
    def pair(self, bone, mat, make):
        """A left and a right one: `make(s)` with s = 1 for its left (+x). '*' in the bone's name becomes L or R."""
        for s, n in ((1, "L"), (-1, "R")): self.vol(bone.replace("*", n), mat, make(s))
        return self
    def carve(self, f): self.carves.append(f); return self
    def fine(self, f): self.detail.append(f); return self
    def paint(self, f, colour, on=None):
        """Colour inside the outline, only on the named materials. A number instead of a colour changes the lightness."""
        self.paints.append((f, colour, None if on is None else {on} if isinstance(on, str) else set(on))); return self
    def surface(self, start, way):
        """Where a line from outside meets the skin (every volume so far)."""
        p = A(*start) + np.linspace(0, 1, 500)[:, None] * A(*way); hit = np.flatnonzero(self.field(p) < 0); return p[hit[0]] if len(hit) else p[250]
    def front(self, x, z, y=-4.): return self.surface((x, y, z), (0, 4. - y - 2.5, 0))
    def flank(self, y, z, x=1.2): return self.surface((x, y, z), (-x, 0, 0))
    def mark(self, at, size, colour, on=None, turn=0, side=False, deep=.05, one=False, square=False):
        """A marking that sits on the skin whatever its shape there: at (x, z) seen from the front, or (y, z) from the side."""
        p = self.flank(*at) if side else self.front(*at); i, o = (1, 0) if side else (0, 1); c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        def f(q):
            u, v = q[:, i] - p[i], q[:, 2] - p[2]; u, v = (u * c + v * s) / size[0], (v * c - u * s) / size[1]; k = np.maximum(abs(u), abs(v)) if square else np.hypot(u, v)
            return np.maximum((k - 1) * min(size), np.abs(q[:, o] - p[o]) - deep)
        return self.paint(f if one else both(f), colour, on)
    def eye(self, at, size, iris, rim=-22, on=None, side=False, turn=0, pupil=(.42, .75), look=0):
        """Rim, eye and pupil. look moves the pupil along the eye."""
        self.mark(at, (size * 1.75, size * 1.4), rim, on, turn, side); self.mark(at, (size * 1.3, size * .95), iris, on, turn, side); self.mark((at[0] + look * size, at[1]), (size * pupil[0], size * pupil[1]), (0, 0, 4), on, turn, side)
    def field(self, p):
        k = self.melt; d = np.array([f(p) for _, _, f in self.prims]); m = d.min(0); out = m - k * np.log(np.exp(-(d - m) / k).sum(0))
        for c in self.carves: out = np.maximum(out, -c(p))
        return out
    def grow(self, faces, step):
        """Volumes -> surface -> about `faces` triangles."""
        lo, hi = A(9, 9, 9), A(-9, -9, -9); probe = np.stack(np.meshgrid(*[np.arange(-4.2, 4.21, .1), np.arange(-4.2, 4.21, .1), np.arange(-.3, 6.5, .1)], indexing="ij"), -1).reshape(-1, 3)
        near = probe[self.field(probe) < .1]; lo, hi = near.min(0) - .15, near.max(0) + .15; lo[0] = -max(-lo[0], hi[0]); hi[0] = -lo[0]
        n = np.ceil((hi - lo) / step).astype(int) + 1; axes = [lo[i] + np.arange(n[i]) * step for i in range(3)]
        g = np.stack(np.meshgrid(*axes, indexing="ij"), -1).reshape(-1, 3); v = np.concatenate([self.field(c) for c in np.array_split(g, max(1, len(g) // 200000))]).reshape(n)
        cells = n - 1; tot = np.zeros((*cells, 3)); cnt = np.zeros(cells); cross = []
        for ax in range(3):
            a = v[tuple(slice(0, -1) if i == ax else slice(None) for i in range(3))]; b = v[tuple(slice(1, None) if i == ax else slice(None) for i in range(3))]
            hit = (a < 0) != (b < 0); t = np.where(hit, a / np.where(hit, a - b, 1), 0); idx = np.argwhere(hit); cross.append((idx, a[hit] < 0))
            pos = idx.astype(float); pos[:, ax] += t[hit]; o = [i for i in range(3) if i != ax]
            for du in (0, 1):
                for dv in (0, 1):
                    c = idx.copy(); c[:, o[0]] -= du; c[:, o[1]] -= dv; ok = ((c >= 0) & (c < cells)).all(1); np.add.at(tot, tuple(c[ok].T), pos[ok]); np.add.at(cnt, tuple(c[ok].T), 1)
        ids = np.full(cells, -1); live = cnt > 0; ids[live] = np.arange(live.sum()); verts = tot[live] / cnt[live][:, None] * step + lo; quads = []
        for ax, (idx, inside) in enumerate(cross):
            u, w = (ax + 1) % 3, (ax + 2) % 3; c = []
            for du, dw in ((1, 1), (0, 1), (0, 0), (1, 0)): k = idx.copy(); k[:, u] -= du; k[:, w] -= dw; c.append(ids[tuple(np.clip(k, 0, cells - 1).T)])
            q = np.stack(c, 1); q[~inside] = q[~inside][:, ::-1]; quads.append(q)
        quads = np.concatenate(quads); quads = quads[(quads >= 0).all(1)]
        me = bpy.data.meshes.new("skin"); me.from_pydata(verts.tolist(), [], quads.tolist()); ob = bpy.data.objects.new("skin", me); bpy.context.scene.collection.objects.link(ob)
        group = ob.vertex_groups.new(name="keep"); w = np.ones(len(verts))
        for f in self.detail: w = np.where(f(verts) < 0, .25, w)
        for value in np.unique(w): group.add(np.flatnonzero(w == value).tolist(), float(value), "REPLACE")
        ob.modifiers.new("t", "TRIANGULATE"); m = ob.modifiers.new("d", "DECIMATE"); m.ratio = min(1, faces / (2 * len(quads))); m.use_symmetry = True; m.symmetry_axis = "X"
        if self.detail: m.vertex_group = "keep"; m.vertex_group_factor = 1.0
        e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); em = e.to_mesh(); em.calc_loop_triangles()
        self.v = np.array([x.co[:] for x in em.vertices]); self.f = [tuple(t.vertices) for t in em.loop_triangles]; e.to_mesh_clear(); bpy.data.objects.remove(ob)
        for _ in range(2):                                    # back onto the surface: thinning shrinks round forms
            d = self.field(self.v); h = .004; g = np.stack([(self.field(self.v + e) - self.field(self.v - e)) / (2 * h) for e in np.eye(3) * h], 1)
            self.v -= np.clip(d, -.02, .02)[:, None] * g / np.maximum(.3, np.linalg.norm(g, axis=1))[:, None]
        self.v[np.abs(self.v[:, 0]) < .006, 0] = 0
        t = self.v[np.array(self.f)]
        if np.einsum("ij,ij->i", t[:, 0], np.cross(t[:, 1], t[:, 2])).sum() < 0: self.f = [(a, c, b) for a, b, c in self.f]
    def centres(self): return self.v[np.array(self.f)].mean(1)
    def cut(self, fn, mask=None, near=.22):
        """Splits faces along fn = 0, so that every face is on one side. Corners close to the line move onto it."""
        if mask is not None and not mask.any(): return
        val = fn(self.v); val[np.abs(val) < 1e-6] = 0; edges = {}
        for i, f in enumerate(self.f):
            if mask is None or mask[i]:
                for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): edges[min(a, b), max(a, b)] = 1
        verts = [*self.v]; moved = {}
        for a, b in edges:
            if val[a] * val[b] < 0:
                t = val[a] / (val[a] - val[b])
                for k, o, s in ((a, b, t), (b, a, 1 - t)):
                    if s < near and (k not in moved or s < moved[k][0]): moved[k] = (s, verts[k] + (verts[o] - verts[k]) * s)
        for k, (_, p) in moved.items(): verts[k] = p; val[k] = 0
        mid = {}
        for a, b in edges:
            if val[a] * val[b] < 0: t = val[a] / (val[a] - val[b]); mid[a, b] = len(verts); verts.append(verts[a] + (verts[b] - verts[a]) * t)
        out, src = [], []
        for i, (a, b, c) in enumerate(self.f):
            new = thirds((a, b, c), [mid.get((min(p, q), max(p, q))) for p, q in ((a, b), (b, c), (c, a))])
            out += new; src += [i] * len(new)
        self.v, self.f = np.array(verts), out; return src
    def split(self, marked):
        """Halves the marked edges; returns which face each new face came from."""
        verts = [*self.v]; mid = {}
        for a, b in marked: mid[a, b] = len(verts); verts.append((verts[a] + verts[b]) / 2)
        out, src = [], []
        for i, f in enumerate(self.f):
            for new in thirds(f, [mid.get((min(p, q), max(p, q))) for p, q in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))]): out.append(new); src.append(i)
        self.v, self.f = np.array(verts), out; return np.array(src)
    def refine(self, fn, mask, rounds=3, least=.022):
        """Smaller faces where the corners alone would miss the outline of a marking."""
        total = np.arange(len(self.f)); mask = np.ones(len(self.f), bool) if mask is None else mask
        for _ in range(rounds):
            f = np.array(self.f); val = fn(self.v)[f]; p = self.v[f]; marked = set()
            for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
                length = np.linalg.norm(p[:, a] - p[:, b], axis=1); wrong = np.zeros(len(f), bool)
                for t in (.25, .5, .75): x = fn(p[:, a] * (1 - t) + p[:, b] * t); flat = val[:, a] * (1 - t) + val[:, b] * t; wrong |= ((x < 0) != (flat < 0)) & (np.abs(x - flat) > .003)
                m = fn(p.mean(1)); wrong |= ((m < 0) != (val.mean(1) < 0)) & (np.abs(m - val.mean(1)) > .003)
                for i in np.flatnonzero(wrong & mask & (length > least)): x, y = int(f[i, a]), int(f[i, b]); marked.add((min(x, y), max(x, y)))
            if not marked: break
            src = self.split(marked); total, mask = total[src], mask[src]
        return total, mask
    def thin(self, col, bones, target):
        """Joins corners where the shape and the colours lose least, until `target` faces are left. Outlines of markings hold."""
        import heapq
        v = self.v; faces = {i: list(f) for i, f in enumerate(self.f)}; around = [set() for _ in v]; Q = np.zeros((len(v), 4, 4)); sides = {}
        for i, f in faces.items():
            n = np.cross(v[f[1]] - v[f[0]], v[f[2]] - v[f[0]]); size = np.linalg.norm(n); n = n / max(size, 1e-12); p = np.append(n, -n @ v[f[0]]); q = np.outer(p, p) * size / 2
            for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): around[a].add(i); Q[a] += q; sides.setdefault((min(a, b), max(a, b)), []).append((i, n))
        for (a, b), owners in sides.items():
            if len(owners) == 2 and col[owners[0][0]] != col[owners[1][0]]:
                e = v[b] - v[a]; l = np.linalg.norm(e); m = np.cross(e, owners[0][1] + owners[1][1]); m /= max(np.linalg.norm(m), 1e-12); p = np.append(m, -m @ v[a]); q = np.outer(p, p) * l * .03; Q[a] += q; Q[b] += q
        dear = np.ones(len(v))
        for f in self.detail: dear = np.where(f(v) < 0, 90, dear)
        H = np.hstack([v, np.ones((len(v), 1))]); stamp = [0] * len(v)
        def cost(a, b):                                       # a disappears into b
            d = v[b] - v[a]; return (float(H[b] @ (Q[a] + Q[b]) @ H[b]) + 2e-7 * float(d @ d)) * dear[a] + (1e-5 if bones[a] != bones[b] else 0)
        heap = [(cost(a, b), a, b, 0, 0) for x, y in sides for a, b in ((x, y), (y, x))]; heapq.heapify(heap); left = len(faces)
        while left > target and heap:
            c, a, b, sa, sb = heapq.heappop(heap)
            if stamp[a] != sa or stamp[b] != sb or stamp[a] < 0: continue
            gone = around[a] & around[b]
            if len(gone) != 2: continue
            na = {k for i in around[a] for k in faces[i]} - {a}; nb = {k for i in around[b] for k in faces[i]} - {b}
            if len(na & nb) != 2: continue
            bad = False                                       # a colour may not vanish, a face may not turn over
            for i in around[a] - gone:
                f = faces[i]; g = [b if k == a else k for k in f]; n0 = np.cross(v[f[1]] - v[f[0]], v[f[2]] - v[f[0]]); n1 = np.cross(v[g[1]] - v[g[0]], v[g[2]] - v[g[0]]); l = np.linalg.norm(n0) * np.linalg.norm(n1)
                if l < 1e-12 or n0 @ n1 < .55 * l: bad = True; break
            if not bad:
                kept = {col[i] for i in (around[a] | around[b]) - gone}
                bad = any(col[i] not in kept for i in gone)
            if bad: continue
            for i in gone:
                for k in faces[i]: around[k].discard(i)
                del faces[i]
            for i in around[a]: faces[i] = [b if k == a else k for k in faces[i]]
            around[b] |= around[a]; around[a] = set(); Q[b] += Q[a]; stamp[a] = -1; stamp[b] += 1; left -= 2
            for k in {k for i in around[b] for k in faces[i]} - {b}: heapq.heappush(heap, (cost(b, k), b, k, stamp[b], stamp[k])); heapq.heappush(heap, (cost(k, b), k, b, stamp[k], stamp[b]))
        keep = sorted(faces); used = sorted({k for i in keep for k in faces[i]}); new = {k: j for j, k in enumerate(used)}
        self.v = v[used]; self.f = [tuple(new[k] for k in faces[i]) for i in keep]; return [col[i] for i in keep], [bones[k] for k in used]
    def layer(self, melt=None):
        """A separate skin on the same skeleton, for what moves against the body: wings, capes, sleeves. Finish it like the body."""
        c = Creature(self.rig, 1, melt or self.melt); self.layers.append(c); return c
    def finish(self, colours, faces=1000, step=.035, keep=None):
        """colours: material -> (h, s, l). Grows the skin, separates the materials, lays the markings and thins the result to
        `faces` (or `keep`)."""
        self.grow(int(faces * 1.25), step); names = list(colours); by = {m: [f for _, k, f in self.prims if k == m] for m in {k for _, k, _ in self.prims}}
        dist = lambda m, p: np.min([f(p) for f in by[m]], axis=0)
        order = [m for m in names if m in by]
        assert set(by) <= set(colours), set(by) - set(colours)
        for m in order[1:] if len(order) == 2 else order if len(order) > 1 else []:
            edge = lambda p, m=m: dist(m, p) - np.min([dist(o, p) for o in order if o != m], axis=0); self.refine(edge, None, 2, .035); self.cut(edge)
        c = self.centres(); mats = np.argmin([dist(m, c) for m in order], axis=0); col = [colours[order[i]] for i in mats]
        for fn, colour, on in self.paints:
            mask = np.array([on is None or order[i] in on for i in mats])
            if not mask.any(): continue
            src, mask = self.refine(fn, mask); mats, col = mats[src], [col[i] for i in src]; src = self.cut(fn, mask)
            if src is None: continue
            mats, col, mask = mats[src], [col[i] for i in src], mask[src]; inside = (fn(self.centres()) < 0) & mask
            for i in np.flatnonzero(inside): h, s, l = col[i]; col[i] = colour if isinstance(colour, tuple) else (h, s, max(4, min(122, l + colour)))
        bones = [b for b, _, _ in self.prims]; owner = np.argmin([f(self.v) for _, _, f in self.prims], axis=0)
        col, owner = self.thin(col, owner, keep or faces); self.skin = (self.v, self.f, col, [self.rig.label[bones[i]] for i in owner]); return self
    # ---- out
    def build(self, at=(0, 0, 0)):
        if self.parts: super().build(at)
        else: self.game_verts, self.skins, self.mesh = [], [], Mesh()
        verts, labels, faces, colours, flat = [], [], [], [], []; index = {}
        for s in [self, *self.layers]:
            if not hasattr(s, "skin"): continue
            v, f, c, l = s.skin; ids = []
            for p, k in zip(np.round(v * 128).astype(int), l):
                key = (int(p[0]), int(-p[2]), int(p[1]), id(s))
                if key not in index: index[key] = len(verts); verts.append(list(key[:3])); labels.append(k)
                ids.append(index[key])
            for (a, b, d), col in zip(f, c):
                a, b, d = ids[a], ids[b], ids[d]
                if len({a, b, d}) == 3: faces.append((a, b, d)); colours.append(hsl(*col)); flat.append(0)
        o = len(verts); verts += self.game_verts; labels += self.skins; faces += [(a + o, c + o, b + o) for a, b, c in self.mesh.f]; colours += self.mesh.c; flat += [1 if x else 0 for x in self.mesh.flat]
        hems = getattr(getattr(self, "body", None), "hems", None); labels = hems(verts, labels) if hems else labels
        self.out = dict(vertices=verts, faces=faces, colors=colours, flat=flat, labels=labels)
        g = dict(vertices=verts, faces=faces, colors=colours, priority=4, vertex_skins=labels)
        if any(flat): g["render_types"] = flat
        self.fitted = len(faces); return native_codec.model(g)
