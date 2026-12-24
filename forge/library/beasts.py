"""Four-legged bodies on a Quad build and two-legged bird bodies on a Bird build."""
from skin import *
from rigs import *
from people import WHITE, BLACK
def beast(r, look, faces=1150, seed=1, chest=(.20, .30, .23), belly=(.19, .34, .20), rump=(.18, .22, .21), neck=(.13, .11), skull=(.10, .13, .10), snout=(.065, .055, .20), snout_drop=.05, leg=(.085, .055, .042), hoof=.05, paws=False, ears=(.035, .02, .08), ear_turn=(0, 60, 0), tail=(.03, .02), brush=0, step=.034, melt=.04):
    """Sizes are radii in tiles. Materials: coat, muzzle, legs (or coat), hoof, and what extras add."""
    c = Creature(r.rig, seed, melt); P = lambda n: np.array(r.at(n)); legs = "legs" if "legs" in look else "coat"
    fy, fz = P("foreUL")[1:]; by, bz = P("hindUL")[1:]; z = P("root")[2]; n, h, j = P("neck"), P("head"), P("jaw")
    c.vol("chest", "coat", ell((0, fy + .02, z - .04), chest)); c.vol("root", "coat", ell((0, (fy + by) / 2, z - .06), belly)); c.vol("rump", "coat", ell((0, by - .03, z - .02), rump))
    c.vol("neck", "coat", cone(n + A(0, .06, -.03), h + A(0, .05, -.01), neck[0], neck[1], (.85, 1, 1.1)))
    c.vol("head", "coat", ell(h + A(0, -.02, .01), skull)); tip = j + A(0, -snout[2] * .62, -snout_drop)
    c.vol("head", "coat", cone(h + A(0, -.05, -.01), tip + A(0, .05, .03), skull[0] * .85, snout[0] * 1.05)); c.vol("head", "muzzle", cone(tip + A(0, .04, .015), tip, snout[0], snout[0] * .92, (1, 1, .85)))
    c.vol("jaw", "muzzle", cone(j + A(0, .04, -.05), tip + A(0, .02, -.045), snout[1] * .9, snout[1] * .8, (1, 1, .55)))
    for up, lo, y, off in (("foreU*", "foreL*", fy, 0), ("hindU*", "hindL*", by, 1)):
        k = P(lo.replace("*", "L")); x = P(up.replace("*", "L"))[0]; top = P(up.replace("*", "L"))[2]
        c.pair(up, "coat", lambda s: cone((s * x, y + .01 - .03 * off, top), (s * x, k[1] - .02 * off, k[2]), leg[0] * (1.25 if off else 1), leg[1], (.8, 1, 1))); foot = k[1] - .01 - .03 * off
        c.pair(lo, legs, lambda s: cone((s * x, k[1], k[2]), (s * x, foot, hoof), leg[1], leg[2]))
        c.pair(lo, "hoof", lambda s: ell((s * x, foot - .035, hoof * .62), (leg[2] * 1.25, leg[2] * 1.75, hoof * .7)) if paws else cone((s * x, foot - .008, hoof), (s * x, foot - .02, .012), leg[2] * 1.12, leg[2] * 1.4))
    e = P("earL")
    if ears: c.pair("ear*", "coat", lambda s: ell((s * (e[0] + ears[2] * .55 * (ear_turn[1] > 20)), e[1], e[2] + ears[2] * (.6 if ear_turn[1] <= 20 else -.05)), ears, (ear_turn[0], s * ear_turn[1], 0)))
    t, t2 = P("tail"), P("tail2")
    if tail: c.vol("tail", "coat", cone(t + A(0, -.04, 0), t2, tail[0] * 1.15, tail[0])); end = t2 + (t2 - t) * A(1, .6, 1.2); c.vol("tail2", "brush" if brush else "coat", cone(t2, end, tail[0] if not brush else tail[0] * 1.1, tail[1] if not brush else brush))
    c.h, c.tip, c.skull, c.snout, c.j = h, tip, A(*skull), snout, j
    c.fine(ell((h + tip) / 2, A(skull[0] * 1.3, abs(h[1] - tip[1]) / 2 + .14, skull[2] * 1.6))); return c
def beast_face(c, eye=(-.35, .30), size=.022, iris=(7, 5, 40), rim=-22, nostrils=(0, 0, 14), mouth=(0, 3, 14), inner=None, turn=14, on="coat", pupil=(.42, .75)):
    """eye: where on the side of the head, in skull radii from its middle (front, up)."""
    h, s = c.h, c.skull; c.eye((h[1] + eye[0] * s[1], h[2] + eye[1] * s[2]), size, iris, rim, on, True, turn, pupil); t = c.tip; w = c.snout[0]
    if nostrils: c.mark((w * .48, t[2] + w * .25), (w * .25, w * .22), nostrils, "muzzle", 30)
    if mouth: c.paint(within(box(t + A(0, 0, -w * .5), (.5, .44, .017), soft=.002), before(t[1] + .10)), mouth, ("muzzle", "coat"))
    if inner: e = np.array(c.rig.bones["earL"][1]); c.mark((e[0], e[2] + inner[1]), inner[2], inner[0], on, deep=.03)
def fowl(r, look, faces=900, seed=1, body=(.13, .19, .135), breast=(.11, .11, .12), neck=(.062, .05), skull=(.055, .062, .058), beak=(.028, .09), wing=(.032, .15, .085), tail=(.10, .035, .12), tail_turn=(-40, 0, 0), leg=(.045, .013), foot=.05, step=.022, melt=.012):
    c = Creature(r.rig, seed, melt); P = lambda n: np.array(r.at(n)); z = P("root")[2]; n, h, j = P("neck"), P("head"), P("jaw")
    c.vol("root", "coat", ell((0, .02, z), body, (-8, 0, 0))); c.vol("root", "breast" if "breast" in look else "coat", ell((0, n[1] + .02, z + .0), breast)); c.vol("neck", "coat", cone(n + A(0, .03, -.03), h + A(0, .01, -.01), neck[0] * 1.35, neck[1])); c.vol("head", "coat", ell(h, skull))
    c.vol("head", "beak", cone(j + A(0, .02, .012), j + A(0, -beak[1], -.004), beak[0], .006, (1, 1, .8))); c.vol("jaw", "beak", cone(j + A(0, .02, -.014), j + A(0, -beak[1] * .72, -.018), beak[0] * .8, .005, (1, 1, .55)))
    w = P("wingL"); g = c.layer(.02); c.wings = g; g.pair("wing*", "wing" if "wing" in look else "coat", lambda s: ell((s * (w[0] + .015), w[1] + wing[1] * .55, w[2] - wing[2] * .45), wing, (-12, 0, s * 4))); g.pair("tip*", "wing" if "wing" in look else "coat", lambda s: ell((s * (w[0] + .012), w[1] + wing[1] * 1.35, w[2] - wing[2] * .55), (wing[0] * .8, wing[1] * .65, wing[2] * .6), (-14, 0, -s * 4)))
    t = P("tail"); m = rotation(tail_turn); c.vol("tail", "tail" if "tail" in look else "coat", ell(t + m @ A(0, .0, tail[2] * .7), tail, tail_turn))
    k, u = P("legLL"), P("legUL"); c.pair("legU*", "coat", lambda s: cone((s * u[0], u[1], u[2]), (s * k[0], k[1], k[2]), leg[0], leg[1] * 1.25)); c.pair("legL*", "leg", lambda s: cone((s * k[0], k[1], k[2]), (s * k[0], k[1] - .012, .02), leg[1], leg[1] * .85, (1, 1, 1)))
    for a in (-.5, 0, .5): c.pair("legL*", "leg", lambda s, a=a: cone((s * k[0], k[1] - .012, .016), (s * k[0] + math.sin(a) * foot * 1.5, k[1] - .012 - math.cos(a) * foot * 1.5, .010), leg[1] * .75, .006))
    m = "wing" if "wing" in look else "coat"; g.paint(both(bands(2, .045, .010, wave=.004)), -12, m); g.paint(below(w[2] - wing[2] * .95), -8, m)
    c.h, c.j, c.skull = h, j, A(*skull); c.fine(ell(h, A(*skull) * 1.7)); return c
def fowl_face(c, eye=(9, 6, 50), size=.016, ring=None):
    at = c.h + A(c.skull[0], -c.skull[1] * .32, c.skull[2] * .22)
    if ring: c.paint(both(ell(at, (.05, size * 1.9, size * 1.8))), ring, "coat")
    c.paint(both(ell(at, (.05, size, size))), eye, "coat"); c.paint(both(ell(at, (.05, size * .5, size * .55))), BLACK, "coat")
def tufts(c, bone, spots, length, wide, colour, lean=(0, .02, 0), onto=False):
    """Hanging locks of hair: spots on the skin, each a small three-sided point."""
    for k, p in enumerate(spots):
        p = A(*p); l = length * (.8 + .4 * ((k * 7) % 5) / 4); p = c.front(p[0], p[2]) + A(0, .012, 0) if onto else p; out = A(p[0], 0, 0) / max(.05, abs(p[0])) * .25
        c.tube([(p + A(0, 0, .02), wide), (p + out * l * .5 + A(0, 0, -l * .5) + A(*lean) * .5, wide * .75), (p + out * l * .4 + A(0, 0, -l) + A(*lean), 0)], 4, colour if not isinstance(colour, list) else colour[k % len(colour)], bone=bone, flat=False)
