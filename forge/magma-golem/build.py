"""The magma golem: rock plates over a glowing lava body, its skeleton and its idle animation.
    blender -b --python-exit-code 1 -P forge/magma-golem/build.py -- <toolkit>/asset-process [--preview]
Writes out/model.bin and out/idle/ (seq.dat, framemap-30000.dat, frames/0-N.dat: what tsps's asset store takes).

Units: 1 Blender unit = 1 tile = 128 game units. It stands on z = 0 and faces -Y (south). Game axes: x, -z up, y.
Each part belongs to one bone; its vertices carry that bone's label. A frame applies the bones children first,
so every pivot is simply its place in the rest pose. Turns are 256 to the circle, about the game's axes:
+x leans the top forward, +y turns, +z swings what hangs below toward +x.
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Matrix, Vector, Euler
argv = sys.argv[sys.argv.index("--") + 1:]
sys.path.insert(0, os.path.join(argv[0], "tools"))
from author import Mesh, hsl, native_codec
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "out"); IDLE = os.path.join(OUT, "idle")
rng = random.Random(7)

# ---- skeleton: name -> (parent, pivot). Children first is the order frames apply them in.
BONES = {
    "hips": (None, (0, .05, 1.2)), "waist": (None, (0, .05, 1.3)), "chest": ("waist", (0, .05, 1.75)),
    "head": ("chest", (0, -.38, 2.62)), "jaw": ("head", (0, -.5, 2.5)),
    "armR": ("chest", (-1.1, 0, 2.5)), "foreR": ("armR", (-1.38, .05, 1.7)), "fistR": ("foreR", (-1.42, -.18, .98)),
    "armL": ("chest", (1.1, 0, 2.5)), "foreL": ("armL", (1.38, .05, 1.7)), "fistL": ("foreL", (1.42, -.18, .98)),
    "shardA": ("chest", (-.55, .75, 3.35)), "shardB": ("chest", (.1, .85, 3.65)), "shardC": ("chest", (.7, .75, 3.3)),
}
LABEL = {n: i + 1 for i, n in enumerate(BONES)}
ROCK_FACE, LAVA_FACE = 1, 2                         # face labels: the idle pulses the lava's lightness
def below(name): return [name] + [d for c, (p, _) in BONES.items() if p == name for d in below(c)]
def depth(name): return 0 if BONES[name][0] is None else 1 + depth(BONES[name][0])
ORDER = sorted(BONES, key=lambda n: -depth(n))

# ---- parts: (bone, bmesh, colour(normal, centre) -> (h, s, l), face label, flat)
parts = []
def rock_colour(base, warm=0.0):
    def f(n, c):
        l = base + 2 + 8 * n.z + 3 * n.x + rng.uniform(-1.5, 1.5)
        if warm and n.z < -.45: return (3, 4, int(20 + 8 * warm))         # undersides catch the lava's light
        return (5, 1, max(6, int(l)))
    return f
def lava_colour(n, c): return (6, 7, 50) if n.z > .35 else (5, 7, 43) if n.z > -.4 else (3, 7, 32)
def hull(points):
    bm = bmesh.new()
    for p in points: bm.verts.new(p)
    r = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    bmesh.ops.delete(bm, geom=list({e for e in r["geom_interior"] + r["geom_unused"] if isinstance(e, bmesh.types.BMVert)}), context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def rock(bone, at, size, turn=(0, 0, 0), n=20, square=.62, tone=17, warm=1.0):
    """A boulder: the hull of jittered points on a rounded box. square: lower is boxier."""
    m = Matrix.Translation(at) @ Euler([math.radians(a) for a in turn]).to_matrix().to_4x4(); pts = []
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996 + rng.uniform(-.25, .25)
        v = Vector((r * math.cos(a), r * math.sin(a), z)); v = Vector([math.copysign(abs(c) ** square, c) for c in v])
        pts.append(m @ Vector([v[k] * size[k] / 2 * rng.uniform(.88, 1.05) for k in range(3)]))
    parts.append((bone, hull(pts), rock_colour(tone, warm), ROCK_FACE, True))
def lava(bone, a, b, ra, rb, n=8):
    """A glowing limb between a and b, seen in the gaps between the rocks."""
    a, b = Vector(a), Vector(b); q = (b - a).to_track_quat("Z", "Y"); pts = []
    for p, r in ((a, ra), (b, rb)):
        for dz, k in ((-.5, .5), (0, 1), (.5, .5)):
            for i in range(n):
                t = 2 * math.pi * i / n; pts.append(p + q @ Vector((r * k * math.cos(t), r * k * math.sin(t), dz * r)))
    parts.append((bone, hull(pts), lava_colour, LAVA_FACE, False))
def prism(bone, at, tip, r, sides=6, tone=15, hot=False):
    """A basalt column or, with hot, a horn: the room's columns, growing out of its back."""
    at, tip = Vector(at), Vector(tip); q = (tip - at).to_track_quat("Z", "Y"); bm = bmesh.new()
    ring = lambda c, k: [bm.verts.new(c + q @ Vector((r * k * math.cos(2 * math.pi * i / sides), r * k * math.sin(2 * math.pi * i / sides), 0))) for i in range(sides)]
    lo, mid = ring(at, 1), ring(at.lerp(tip, .72), .86 if not hot else .5)
    top = bm.verts.new(tip) if hot else ring(tip, .5)
    for i in range(sides):
        j = (i + 1) % sides; bm.faces.new((lo[i], lo[j], mid[j], mid[i]))
        bm.faces.new((mid[i], mid[j], top)) if hot else bm.faces.new((mid[i], mid[j], top[j], top[i]))
    if not hot: bm.faces.new(top)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); rock_f = rock_colour(tone, 0)
    horn = lambda n, c: (7, 3, int(34 + 8 * n.z + 14 * (c - at).length / (tip - at).length))
    parts.append((bone, bm, horn if hot else rock_f, ROCK_FACE, True))
def both(f, bone, *a, **k):
    """The part on the right (-x) and mirrored on the left."""
    f(bone + "R" if bone in ("arm", "fore", "fist") else bone, *a, **k)
    mirror = lambda v: (-v[0], v[1], v[2]); pts = 1 if f is rock else 2
    turn = {"turn": (k["turn"][0], -k["turn"][1], -k["turn"][2])} if "turn" in k else {}
    f(bone + "L" if bone in ("arm", "fore", "fist") else bone, *[mirror(v) for v in a[:pts]], *a[pts:], **{**k, **turn})

# legs and hips stand still
both(lava, "hips", (-.42, .05, 1.2), (-.6, 0, .3), .27, .2)
both(rock, "hips", (-.64, -.08, .17), (.72, .92, .36), turn=(0, 0, 8), tone=15)
both(rock, "hips", (-.62, -.02, .56), (.6, .62, .42), turn=(5, 4, 20), tone=16)
both(rock, "hips", (-.52, -.02, 1.02), (.66, .68, .46), turn=(-8, 14, 0), tone=17)
rock("hips", (0, .05, 1.24), (.95, .74, .4), tone=15)
# belly and chest: a lava core behind separate plates
lava("waist", (0, .08, 1.35), (0, .05, 1.85), .46, .56, 10)
rock("waist", (0, -.36, 1.56), (.62, .36, .32), turn=(8, 0, 0), tone=16)
both(rock, "waist", (-.5, -.05, 1.55), (.4, .74, .36), turn=(0, 8, 0), tone=17)
rock("waist", (0, .42, 1.58), (.8, .42, .44), tone=15)
lava("chest", (-.45, .0, 2.22), (.45, .0, 2.22), .55, .55, 10)
both(rock, "chest", (-.47, -.42, 2.23), (.8, .56, .66), turn=(-10, 6, 10), n=24, tone=19)
both(rock, "chest", (-.86, .06, 2.2), (.5, .86, .62), turn=(0, 14, 0), tone=17)
rock("chest", (0, .46, 2.3), (1.5, .66, .92), turn=(-12, 0, 0), n=26, tone=16)
both(rock, "chest", (-.62, .05, 2.72), (.8, .8, .4), turn=(0, -16, 0), tone=20)
for x, y, z, tx, ty, tz, r in ((-.62, .5, 2.55, -.98, .98, 3.2, .17), (-.24, .6, 2.6, -.36, 1.12, 3.42, .2), (.22, .6, 2.6, .3, 1.14, 3.3, .19), (.62, .5, 2.55, .94, .96, 3.12, .17), (0, .7, 2.3, 0, 1.3, 2.78, .17)):
    prism("chest", (x, y, z), (tx, ty, tz), r)
# head: low between the shoulders
lava("head", (0, -.4, 2.62), (0, -.74, 2.68), .2, .22)
rock("head", (0, -.66, 2.88), (.62, .66, .34), turn=(8, 0, 0), n=22, tone=21)
both(rock, "head", (-.25, -.62, 2.66), (.2, .5, .32), tone=17)
rock("head", (0, -.97, 2.8), (.58, .18, .15), turn=(18, 0, 0), n=14, tone=22, warm=0)          # brow
rock("head", (0, -.98, 2.62), (.2, .16, .16), n=12, tone=18, warm=0)                              # snout
both(prism, "head", (-.26, -.6, 2.94), (-.62, -.86, 3.32), .1, hot=True)
rock("jaw", (0, -.76, 2.42), (.54, .56, .2), turn=(-6, 0, 0), n=18, tone=18)
both(prism, "jaw", (-.17, -.98, 2.46), (-.19, -1.02, 2.62), .045, sides=4, hot=True)
# arms: long, with fists like anvils
both(lava, "arm", (-1.12, 0, 2.45), (-1.38, .05, 1.75), .27, .2)
both(rock, "arm", (-1.24, .02, 2.62), (.8, .86, .6), turn=(0, -20, 0), n=24, tone=20)
both(rock, "arm", (-1.36, .03, 2.06), (.5, .54, .5), turn=(0, -12, 15), tone=17)
both(prism, "arm", (-1.3, .1, 2.8), (-1.68, .3, 3.2), .14)
both(lava, "fore", (-1.38, .05, 1.7), (-1.42, -.18, 1.0), .22, .2)
both(rock, "fore", (-1.42, -.08, 1.36), (.68, .7, .62), turn=(14, 4, 0), n=24, tone=18)
both(rock, "fist", (-1.42, -.26, .74), (.7, .74, .48), turn=(6, 0, 6), n=24, tone=19)
both(rock, "fist", (-1.42, -.36, .46), (.6, .56, .3), turn=(10, 0, -6), tone=17)
# loose shards that hover above its back
for b, s in (("shardA", .3), ("shardB", .36), ("shardC", .26)): rock(b, BONES[b][1], (s, s * .8, s * 1.3), turn=(20, 30, 10), n=12, tone=19)

# ---- model: one vertex per position and bone
class Labelled(Mesh):
    label = 0
    def vert(self, x, y, z):
        k = (round(x), round(y), round(z)); key = (k, self.label)
        if key not in self.index: self.index[key] = len(self.v); self.v.append(k); self.skins.append(self.label)
        return self.index[key]
mesh = Labelled(); mesh.skins = []; face_labels = []; preview = []
def eyes():
    for s in (-1, 1):
        mesh.label = LABEL["head"]; c = Vector((s * .15, -.995, 2.725))
        v = [c + Vector(d) for d in ((-.075, 0, .012 - s * .02), (0, -.035, -.045), (.075, 0, .012 + s * .02), (0, -.035, .035))]
        yield v
def add(vs, normal, colour, flat, face_label):
    i = [mesh.vert(p.x * 128, p.z * 128, p.y * 128) for p in vs]
    mesh.out = lambda c, n=normal: (n.x, n.z, n.y); before = len(mesh.f)
    mesh.tri(*i, hsl(*colour), flat=flat); face_labels.extend([face_label] * (len(mesh.f) - before))
    preview.append(([tuple(p) for p in vs], colour, face_label))
for bone, bm, colour, face_label, flat in parts:
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update(); mesh.label = LABEL[bone]
    for f in bm.faces: add([v.co.copy() for v in f.verts], f.normal, colour(f.normal, f.calc_center_median()), flat, face_label)
for v in eyes():
    for t in ((0, 1, 3), (1, 2, 3)): add([v[k] for k in t], Vector((0, -1, 0)), (9, 7, 92), True, LAVA_FACE)
os.makedirs(os.path.join(IDLE, "frames"), exist_ok=True)
model = native_codec.model(dict(vertices=[[x, -y, z] for x, y, z in mesh.v], faces=[(a, c, b) for a, b, c in mesh.f], colors=list(mesh.c),
    priority=4, vertex_skins=mesh.skins, face_skins=face_labels, render_types=[1 if f else 0 for f in mesh.flat]))
open(os.path.join(OUT, "model.bin"), "wb").write(model)

# ---- skeleton file: per bone an origin (absolute, no labels), a move and a turn; then the lava's light
FRAMEMAP, ORIGIN, MOVE, TURN, LIGHT = 30000, 0, 1, 2, 7
slots = [s for n in ORDER for s in ((ORIGIN, []), (MOVE, [LABEL[d] for d in below(n)]), (TURN, [LABEL[d] for d in below(n)]))] + [(LIGHT, [LAVA_FACE])]
open(os.path.join(IDLE, f"framemap-{FRAMEMAP}.dat"), "wb").write(bytes([len(slots), *[t for t, _ in slots], *[len(l) for _, l in slots], *[x for _, l in slots for x in l]]))
def smart(v): return bytes([v + 64]) if -64 <= v < 64 else (v + 49152).to_bytes(2, "big")
def frame(pose, light):
    values = []
    for n in ORDER:
        x, y, z = BONES[n][1]; values += [(round(x * 128), round(-z * 128), round(y * 128)), pose.get(n, {}).get("move", (0, 0, 0)), pose.get(n, {}).get("turn", (0, 0, 0))]
    values.append((0, 0, light)); values = [tuple(round(c) for c in v) for v in values]
    flags = [sum(1 << k for k in range(3) if v[k]) for v in values]
    return FRAMEMAP.to_bytes(2, "big") + bytes([len(values), *flags]) + b"".join(smart(c) for v in values for c in v if c)

# ---- the idle: 120 client ticks (4 game ticks) in 30 poses. One slow breath; the arms trail it.
def idle(t):
    s = lambda lag=0, k=1: math.sin(2 * math.pi * (k * t - lag))
    p = {"waist": {"turn": (1.6 * s(), 1.2 * s(.25), 0)}, "chest": {"turn": (2.4 * s(.06), 0, 1.0 * s(.3)), "move": (0, -4 * s(.1), 0)},
         "head": {"turn": (-3.4 * s(.12), 5 * s(.2), 0)}, "jaw": {"turn": (-4 - 4 * s(.35), 0, 0)}}
    for side, m in (("R", 1), ("L", -1)):
        lag = .16 if m == 1 else .22
        p["arm" + side] = {"turn": (-3 * s(lag), 0, m * (1.5 + 2.4 * s(lag)))}
        p["fore" + side] = {"turn": (-4 * s(lag + .1) - 2, 0, 0)}; p["fist" + side] = {"turn": (4 * s(lag + .2), 0, 0)}
    for i, n in enumerate(("shardA", "shardB", "shardC")):
        p[n] = {"move": (6 * s(i / 3 + .25), 14 * s(i / 3), 0), "turn": (8 * s(i / 3 + .1), 256 * t if i != 1 else -256 * t, 0)}
    return p, 6 * s(.1)
N, HOLD = 30, 4
frames = [frame(*idle(k / N)) for k in range(N)]
for k, b in enumerate(frames): open(os.path.join(IDLE, "frames", f"0-{k}.dat"), "wb").write(b)
u16 = lambda v: v.to_bytes(2, "big")
open(os.path.join(IDLE, "seq.dat"), "wb").write(b"\x01" + u16(N) + u16(HOLD) * N + b"".join(u16(k) for k in range(N)) + u16(0) * N + b"\x02" + u16(N) + b"\x00")
xs, ys, zs = zip(*mesh.v)
print(f"GOLEM {len(mesh.v)} vertices, {len(mesh.f)} faces, {len(model)} bytes; {max(xs)-min(xs)} wide, {max(zs)-min(zs)} deep, y {min(ys)}..{max(ys)}; {len(slots)} slots, {N} frames {sum(map(len, frames))} bytes")

if "--preview" in argv:
    import colorsys
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; mats = {}; idx = []
    for _, c, l in preview:
        if (c, l) not in mats:
            m = bpy.data.materials.new(str(c)); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
            rgb = [v ** 2.2 for v in colorsys.hls_to_rgb(c[0] / 64 + 1 / 128, c[2] / 128, c[1] / 8 + 1 / 16)]
            b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = 1
            if l == LAVA_FACE: b.inputs["Emission Color"].default_value = (*rgb, 1); b.inputs["Emission Strength"].default_value = .8
            mats[c, l] = (len(mats), m)
        idx.append(mats[c, l][0])
    me = bpy.data.meshes.new("g"); me.from_pydata([p for t, _, _ in preview for p in t], [], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(preview))])
    for _, m in mats.values(): me.materials.append(m)
    me.polygons.foreach_set("material_index", idx); sc.collection.objects.link(bpy.data.objects.new("g", me))
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 4; sun.rotation_euler = (.7, -.3, .3); sc.collection.objects.link(sun)
    sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; sc.world.node_tree.nodes["Background"].inputs[0].default_value = (.5, .5, .55, 1)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.type = "ORTHO"; cam.data.ortho_scale = 4.6; sc.collection.objects.link(cam); sc.camera = cam
    sc.render.engine = "CYCLES"; sc.cycles.samples = 12; sc.render.resolution_x = sc.render.resolution_y = 560; sc.view_settings.view_transform = "Standard"
    for name, yaw in (("front", 0), ("quarter", 40), ("side", 90), ("back", 205)):
        r = Euler((math.radians(72), 0, math.radians(yaw))); cam.rotation_euler = r; cam.location = Vector((0, 0, 1.75)) + r.to_matrix() @ Vector((0, 0, 12))
        sc.render.filepath = os.path.join(OUT, f"preview-{name}.png"); bpy.ops.render.render(write_still=True)
