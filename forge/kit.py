"""Shared modelling and rigging for the forge scripts that run inside Blender.

Model: parts welded per bone; every colour comes from a small palette, so a variant is a list of recolours.
Rig: bones with rest pivots; writes a classic frame map and frames (children first, so pivots are absolute).
Units: tiles, z up, a character faces -y. Turns are 256 to the circle about the game's axes (x right, y down,
z north): +x leans the top toward the front, +y turns, +z swings what hangs below toward +x. A move is game
units along (x, -z up, y). A scale is 128 for unchanged, in the same axes.
"""
import bpy, bmesh, colorsys, math, os, random, sys
from mathutils import Matrix, Vector, Euler
TOOLKIT = sys.argv[sys.argv.index("--") + 1]
sys.path.insert(0, os.path.join(TOOLKIT, "tools"))
from author import Mesh, hsl, native_codec
ORIGIN, MOVE, TURN, SCALE, ALPHA, LIGHT = 0, 1, 2, 3, 5, 7
FRAME_MAP_START = 30000
u16 = lambda v: v.to_bytes(2, "big")
def smart(v): return bytes([v + 64]) if -64 <= v < 64 else u16(v + 49152)
def write(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f: f.write(data)

class Rig:
    """bones: name -> (parent, pivot). A rig used by several models must be the same everywhere."""
    def __init__(self, frame_map, bones, faces=0):
        self.id, self.bones, self.faces = frame_map, bones, faces
        self.label = {n: i + 1 for i, n in enumerate(bones)}
        self.kids = {n: [c for c, (p, _) in bones.items() if p == n] for n in bones}
        self.order = sorted(bones, key=lambda n: -self.depth(n))
        self.slots = [s for n in self.order for s in self.channels(n)]
        for k in range(1, faces + 1): self.slots += [(ALPHA, [k]), (LIGHT, [k])]
        assert len(self.slots) < 256, len(self.slots)
    def depth(self, n): return 0 if self.bones[n][0] is None else 1 + self.depth(self.bones[n][0])
    def below(self, n): return [n] + [d for c in self.kids[n] for d in self.below(c)]
    def channels(self, n):
        l = [self.label[d] for d in self.below(n)]
        return [(ORIGIN, []), (SCALE, l), (TURN, l), (MOVE, l)]
    def data(self):
        s = self.slots
        return bytes([len(s), *[t for t, _ in s], *[len(l) for _, l in s], *[x for _, l in s for x in l]])
    def frame(self, pose, light=None, alpha=None):
        """pose: bone -> dict(turn, move, scale). light/alpha: face label -> amount."""
        vals = []
        for n in self.order:
            x, y, z = self.bones[n][1]; p = pose.get(n, {})
            live = any(p.get(k) for k in ("turn", "move", "scale"))
            vals += [((x * 128, -z * 128, y * 128) if live else (0, 0, 0), 0), (p.get("scale", (128, 128, 128)), 128), (p.get("turn", (0, 0, 0)), 0), (p.get("move", (0, 0, 0)), 0)]
        for k in range(1, self.faces + 1): vals += [(((alpha or {}).get(k, 0), 0, 0), 0), ((0, 0, (light or {}).get(k, 0)), 0)]
        ints = [(tuple(round(c) for c in v), d) for v, d in vals]
        flags = [sum(1 << k for k in range(3) if v[k] != d) for v, d in ints]
        return u16(self.id) + bytes([len(ints), *flags]) + b"".join(smart(v[k]) for v, d in ints for k in range(3) if v[k] != d)
    def posed(self, verts, labels, pose):
        """The game's own arithmetic on (x, -z, y) vertices, for previews and checks."""
        out = [list(v) for v in verts]; by = {}
        for i, l in enumerate(labels): by.setdefault(l, []).append(i)
        for n in self.order:
            p = pose.get(n)
            if not p: continue
            x, y, z = self.bones[n][1]; o = (x * 128, -z * 128, y * 128); ids = [i for d in self.below(n) for i in by.get(self.label[d], ())]
            s = p.get("scale", (128,) * 3); t = [a * math.pi / 128 for a in p.get("turn", (0,) * 3)]; m = p.get("move", (0,) * 3)
            for i in ids:
                a, b, c = ((out[i][k] - o[k]) * s[k] / 128 for k in range(3))
                a, b = b * math.sin(t[2]) + a * math.cos(t[2]), b * math.cos(t[2]) - a * math.sin(t[2])
                b, c = b * math.cos(t[0]) - c * math.sin(t[0]), b * math.sin(t[0]) + c * math.cos(t[0])
                a, c = c * math.sin(t[1]) + a * math.cos(t[1]), c * math.cos(t[1]) - a * math.sin(t[1])
                out[i] = [a + o[0] + m[0], b + o[1] + m[1], c + o[2] + m[2]]
        return out

def ease(t): return t * t * (3 - 2 * t)
def keyed(keys):
    """keys: [(time 0..1, pose)] -> pose(t), eased between keys. A key's bones not named are at rest."""
    zero = {"turn": (0, 0, 0), "move": (0, 0, 0), "scale": (128, 128, 128)}
    def at(t):
        a = max((k for k in keys if k[0] <= t), key=lambda k: k[0], default=keys[0]); b = min((k for k in keys if k[0] > t), key=lambda k: k[0], default=a)
        f = 0 if b[0] == a[0] else ease((t - a[0]) / (b[0] - a[0])); out = {}
        for n in {*a[1], *b[1]}:
            p, q = a[1].get(n, {}), b[1].get(n, {})
            out[n] = {c: tuple(u + (v - u) * f for u, v in zip(p.get(c, zero[c]), q.get(c, zero[c]))) for c in {*p, *q}}
        return out
    return at
def layered(*poses):
    out = {}
    for p in poses:
        for n, ch in p.items():
            o = out.setdefault(n, {})
            for c, v in ch.items(): o[c] = tuple(a * b / 128 for a, b in zip(o[c], v)) if c == "scale" and c in o else tuple(a + b for a, b in zip(o.get(c, (0, 0, 0)), v)) if c != "scale" else v
    return out
ANIMS = {}
def animation(folder, rig, name, cycles, hold, pose, light=None, alpha=None, loop=True, ends=False):
    """pose(t) for t in 0..1. loop: t=1 is t=0. Otherwise the last frame is t=1 and is held, or with `ends` it
    is over then: whoever plays a held one stands still for as long as it lasts, so a move made on the way somewhere has to end."""
    n = max(1, round(cycles / hold)); ts = [k / n if loop else (k / (n - 1) if n > 1 else 1) for k in range(n)]
    frames = [rig.frame(pose(t), light and light(t), alpha and alpha(t)) for t in ts]
    for k, b in enumerate(frames): write(os.path.join(folder, name, "frames", f"0-{k}.dat"), b)
    write(os.path.join(folder, name, f"framemap-{rig.id}.dat"), rig.data())
    seq = b"\x01" + u16(n) + u16(hold) * n + b"".join(u16(k) for k in range(n)) + u16(0) * n
    write(os.path.join(folder, name, "seq.dat"), seq + (b"" if ends else b"\x02" + u16(n if loop else 1)) + b"\x05\x06\x00")
    ANIMS[name] = dict(rig=rig, pose=pose, cycles=n * hold, bytes=sum(map(len, frames)))

class Model:
    def __init__(self, rig=None, seed=1): self.rig, self.parts, self.rng, self.bone = rig, [], random.Random(seed), None
    def add(self, bm, colour, bone=None, face=0, flat=True, alpha=0):
        self.parts.append((bone or self.bone, bm, colour, face, flat, alpha)); return bm
    # ---- shapes
    def hull(self, points, colour, **k):
        bm = bmesh.new()
        for p in points: bm.verts.new(p)
        r = bmesh.ops.convex_hull(bm, input=bm.verts[:])
        bmesh.ops.delete(bm, geom=list({e for e in r["geom_interior"] + r["geom_unused"] if isinstance(e, bmesh.types.BMVert)}), context="VERTS")
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return self.add(bm, colour, **k)
    def rock(self, at, size, colour, turn=(0, 0, 0), n=16, square=.7, rough=.12, **k):
        m = Matrix.Translation(at) @ Euler([math.radians(a) for a in turn]).to_matrix().to_4x4(); pts = []; u = self.rng.uniform
        for i in range(n):
            z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996 + u(-.25, .25)
            v = [math.copysign(abs(c) ** square, c) for c in (r * math.cos(a), r * math.sin(a), z)]
            pts.append(m @ Vector([v[j] * size[j] / 2 * u(1 - rough, 1 + rough / 2) for j in range(3)]))
        return self.hull(pts, colour, **k)
    def tube(self, path, sides, colour, phase=0.0, squash=1.0, cap=True, **k):
        """path: [(point, radius)]; a radius of 0 is a tip."""
        bm = bmesh.new(); rings = []; pts = [Vector(p) for p, _ in path]
        for i, (p, r) in enumerate(path):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); q = d.to_track_quat("Z", "Y")
            rings.append([bm.verts.new(pts[i])] if r == 0 else [bm.verts.new(pts[i] + q @ Vector((r * math.cos(phase + 2 * math.pi * j / sides), squash * r * math.sin(phase + 2 * math.pi * j / sides), 0))) for j in range(sides)])
        for a, b in zip(rings, rings[1:]):
            for j in range(sides):
                f = [a[j % len(a)], a[(j + 1) % len(a)], b[(j + 1) % len(b)], b[j % len(b)]]; f = [v for i, v in enumerate(f) if v not in f[:i]]
                if len(f) > 2: bm.faces.new(f)
        if cap:
            for r in (rings[0], rings[-1]):
                if len(r) > 2: bm.faces.new(r)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return self.add(bm, colour, **k)
    def slab(self, corners, z0, z1, colour, bevel=.05, taper=0.0, **k):
        """A convex plate: corners (x, y) in order, top at z1 bevelled, bottom at z0 drawn in by taper."""
        c = Vector([sum(p[i] for p in corners) / len(corners) for i in range(2)]); pts = []
        for p in corners:
            d = Vector(p) - c; l = d.length
            pts += [(*(c + d * (1 - taper)), z0), (*p, z1 - bevel), (*(c + d * (1 - bevel * 1.4 / l)), z1)]
        return self.hull(pts, colour, **k)
    def ball(self, at, r, colour, detail=2, squash=(1, 1, 1), **k):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=r)
        for v in bm.verts: v.co = Vector((v.co.x * squash[0], v.co.y * squash[1], v.co.z * squash[2])) + Vector(at)
        return self.add(bm, colour, **k)
    def face(self, points, colour, both=False, **k):
        """A flat polygon facing its winding (both: from either side)."""
        bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in points])
        if both: bm.faces.new([bm.verts.new(p) for p in reversed(points)])
        bm.normal_update(); return self.add(bm, colour, **k)
    # ---- out
    def build(self, at=(0, 0, 0)):
        """Game mesh; `at` (tiles) becomes the model's origin."""
        mesh, skins, self.tris = Mesh(), [], []; faces, alphas = [], []; index = {}
        for bone, bm, colour, face, flat, alpha in self.parts:
            label = self.rig.label[bone] if self.rig else 0
            bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update()
            for f in bm.faces:
                ids = []; vs = [v.co - Vector(at) for v in f.verts]
                for p in vs:
                    k = (round(p.x * 128), round(p.z * 128), round(p.y * 128))
                    if (k, label) not in index: index[k, label] = len(mesh.v); mesh.v.append(k); skins.append(label)
                    ids.append(index[k, label])
                n = f.normal; mesh.out = lambda c, n=n: (n.x, n.z, n.y); before = len(mesh.f)
                col = colour(n, f.calc_center_median()) if callable(colour) else colour
                mesh.tri(*ids, hsl(*col), flat=flat)
                if len(mesh.f) > before: faces.append(face); alphas.append(alpha); self.tris.append((mesh.f[-1], col, face, alpha))
        self.mesh, self.skins = mesh, skins; verts = [[x, -y, z] for x, y, z in mesh.v]
        g = dict(vertices=verts, faces=[(a, c, b) for a, b, c in mesh.f], colors=list(mesh.c), priority=4, render_types=[1 if f else 0 for f in mesh.flat])
        if self.rig: g["vertex_skins"] = skins
        if any(faces): g["face_skins"] = faces
        if any(alphas): g["alpha"] = alphas
        self.game_verts = verts; self.colours = sorted({c for _, c, _, _ in self.tris}); return native_codec.model(g)
    def save(self, path, at=(0, 0, 0)):
        data = self.build(at); write(path, data)
        print(f"  {os.path.basename(path):22} {len(self.mesh.v):5} v {len(self.mesh.f):5} f {len(data):6} b"); return self
def shade(h, s, l, up=8, side=3, step=3):
    """A material lit a little by its own direction, in few tones."""
    return lambda n, c: (h, s, max(3, min(124, round((l + up * n.z + side * n.x) / step) * step)))

def preview(path, scenes, size=420, ortho=9.0, look=(0, 0, 2.6), pitch=70, background=(.03, .02, .05), glow=(2,), samples=6):
    """scenes: [(models, rig pose or None, yaw)] -> one image each, path with %d."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; mats = {}
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 3; sun.rotation_euler = (.7, -.3, .3); sc.collection.objects.link(sun)
    sc.world = bpy.data.worlds.new("w"); sc.world.color = background; sc.world.node_tree and None
    fill = bpy.data.objects.new("f", bpy.data.lights.new("f", "SUN")); fill.data.energy = 1.2; fill.rotation_euler = (1.2, .4, 2.6); sc.collection.objects.link(fill)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.type = "ORTHO"; cam.data.ortho_scale = ortho; sc.collection.objects.link(cam); sc.camera = cam
    sc.render.engine = "CYCLES"; sc.cycles.samples = samples; sc.render.resolution_x = sc.render.resolution_y = size; sc.view_settings.view_transform = "Standard"
    for k, (models, pose, yaw) in enumerate(scenes):
        old = [o for o in sc.collection.objects if o.type == "MESH"]
        for o in old: bpy.data.objects.remove(o)
        for m in models:
            vs = m.rig.posed(m.game_verts, m.skins, pose) if m.rig and pose else m.game_verts
            me = bpy.data.meshes.new("m"); me.from_pydata([(x / 128, z / 128, -y / 128) for x, y, z in vs], [], [(a, c, b) for (a, b, c), _, _, _ in m.tris]); idx = []; local = {}
            for _, c, f, _ in m.tris:
                key = (c, f in glow)
                if key not in mats:
                    q = bpy.data.materials.new("m"); b = q.node_tree.nodes["Principled BSDF"]
                    rgb = [v ** 2.2 for v in colorsys.hls_to_rgb(c[0] / 64 + 1 / 128, c[2] / 128, c[1] / 8 + 1 / 16)]
                    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = 1
                    if key[1]: b.inputs["Emission Color"].default_value = (*rgb, 1); b.inputs["Emission Strength"].default_value = .9
                    mats[key] = q
                if key not in local: local[key] = len(me.materials); me.materials.append(mats[key])
                idx.append(local[key])
            me.polygons.foreach_set("material_index", idx); sc.collection.objects.link(bpy.data.objects.new("m", me))
        r = Euler((math.radians(pitch), 0, math.radians(yaw))); cam.rotation_euler = r; cam.location = Vector(look) + r.to_matrix() @ Vector((0, 0, 60)); cam.data.clip_end = 200
        sc.render.filepath = path % k; bpy.ops.render.render(write_still=True)
