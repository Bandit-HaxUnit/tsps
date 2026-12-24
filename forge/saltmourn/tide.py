"""blender -b -P tide.py -- <toolkit>: the sea that comes and goes. One sheet of water for each map square (out/tide.json names
them), and three animations: it rises and laps, it laps, it falls and stays down. `layout.cjs --tide` writes what this reads."""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, "..")]
import kit
from kit import Rig, hsl, native_codec, write, u16
OUT = os.path.join(HERE, "out"); plan = json.load(open(os.path.join(OUT, "tide.json"))); UNIT = 8     # one step of terrain height
RISE = (plan["sea"] - plan["low"]) * UNIT; RIG = Rig(30710, {"sea": (None, (0, 0, 0))}); WIDE, LONG, TEXTURE, SKIN = 4, 8, plan["texture"], (33, 2, 40)
def sheet(sq):
    """64 by 64 tiles of water round the middle of tile (at): cells as wide as the texture is drawn. The client repeats a model's texture along one side only."""
    ax, ay = sq["at"]; up = -(sq.get("sea", plan["sea"]) - sq["ground"]) * UNIT; vs, fs, cols, tex, alpha, tri, coord, index = [], [], [], [], [], [], [], {}
    def v(x, y, z=0):
        k = (round((x - ax - .5) * 128), up + z, round((y - ay - .5) * 128))
        if k not in index: index[k] = len(vs); vs.append(list(k))
        return index[k]
    def face(a, b, c, col, t, al, m):
        fs.append((a, b, c)); cols.append(hsl(*col)); tex.append(t); alpha.append(al); coord.append(m)
    X0, Y0, X1, Y1 = sq.get("over", (0, 0, 64, 64))
    for x in range(X0, X1, WIDE):
        for y in range(Y0, Y1, LONG):
            a, b, c, d = v(x, y), v(x + WIDE, y), v(x + WIDE, y + LONG), v(x, y + LONG); tri.append((a, b, v(x, y + WIDE))); m = len(tri) - 1
            face(a, b, c, SKIN, TEXTURE, plan["alpha"], m); face(a, c, d, SKIN, TEXTURE, plan["alpha"], m)
    for (x0, y0), (x1, y1), w in sq.get("foam", []):          # a pale line where the water meets the land
        l = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = -(y1 - y0) / l * w, (x1 - x0) / l * w; a, b, c, d = v(x0, y0, -3), v(x1, y1, -3), v(x1 + nx, y1 + ny, -3), v(x0 + nx, y0 + ny, -3); face(a, b, c, (32, 1, 100), -1, 110, -1); face(a, c, d, (32, 1, 100), -1, 110, -1)
    g = dict(vertices=vs, faces=fs, colors=cols, priority=4, vertex_skins=[1] * len(vs), face_textures=tex, texture_coords=coord, texture_types=[0] * len(tri), texture_triangles=tri, alpha=alpha, render_types=[1] * len(fs))
    return native_codec.model(g)
for sq in [*plan["squares"], plan["church"]]: b = sheet(sq); write(os.path.join(OUT, "tide", f"{sq['name']}.bin"), b); print(sq["name"], len(b), "bytes")
lap = lambda t: 3.2 * math.sin(2 * math.pi * t)
def seq(name, downs, holds, back):
    """downs: how far under the high mark each frame is. back: how many frames the end goes back by (the rest repeats)."""
    folder = os.path.join(OUT, "anim", "saltmourn_" + name); n = len(downs)
    for k, d in enumerate(downs): write(os.path.join(folder, "frames", f"0-{k}.dat"), RIG.frame({"sea": {"move": (0, round(d), 0)}}))
    write(os.path.join(folder, f"framemap-{RIG.id}.dat"), RIG.data()); write(os.path.join(folder, "seq.dat"), b"\x01" + u16(n) + b"".join(u16(h) for h in holds) + b"".join(u16(k) for k in range(n)) + u16(0) * n + b"\x02" + u16(back) + b"\x05\x06\x00")
LAPS = 24; HOLD = 5; STEPS = round(plan["moves"] * 30 / HOLD); smooth = lambda t: t * t * (3 - 2 * t)
seq("tide_high", [lap(k / LAPS) for k in range(LAPS)], [9] * LAPS, LAPS)
seq("tide_rise", [RISE * (1 - smooth(k / STEPS)) for k in range(STEPS)] + [lap(k / LAPS) for k in range(LAPS)], [HOLD] * STEPS + [9] * LAPS, LAPS)
seq("tide_fall", [RISE * smooth((k + 1) / STEPS) for k in range(STEPS)], [HOLD] * STEPS, 1)
print("tide", RISE, "units in", STEPS, "steps")

# the church, when Osric calls the water in: up in three seconds, down in three
DEPTH = plan["church"]["deep"] * UNIT; N = 18
seq("flood_high", [lap(k / LAPS) for k in range(LAPS)], [6] * LAPS, LAPS)
seq("flood_rise", [DEPTH * (1 - smooth(k / N)) for k in range(N)] + [lap(k / LAPS) for k in range(LAPS)], [HOLD] * N + [6] * LAPS, LAPS)
seq("flood_fall", [DEPTH * smooth((k + 1) / N) for k in range(N)], [HOLD] * N, 1)
