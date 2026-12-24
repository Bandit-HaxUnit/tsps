"""People and people-like creatures: a body on a Biped build, dressed by options."""
from skin import *
from rigs import *
WHITE, BLACK = (0, 0, 112), (0, 0, 6)
def human(r, look, faces=1150, seed=1, wide=1.0, head=1.0, robe=False, skirt_to=.52, bulk=1.0, step=.034, melt=.028):
    """look: material -> colour. Materials: skin, top, legs, boots, hair (or None), and what extras add."""
    c = Creature(r.rig, seed, melt); k = r.k; w = wide; b = bulk; hx, hz = k["hips"], k["hip"]; sx, sz = k["shoulder"]; ex, ez = k["elbow"]; ax, az = k["hand"]; wz, nz, kz, le = k["waist"], k["neck"], k["knee"], k["lean"]
    top, legs = "top", "robe" if robe else "legs"
    c.vol("root", legs, ell((0, .01, hz + .02), (.165 * w, .12 * w, .12)))
    c.vol("torso", top, cone((0, .0, wz + .02), (0, -le * .4 + .005, sz - .10), .125 * w, .155 * w, (1.18, .82, 1))); c.vol("torso", top, cone((-sx + .07, -le * .6 + .01, sz - .015), (sx - .07, -le * .6 + .01, sz - .015), .078 * b, .078 * b))
    c.vol("torso", "skin", cone((0, -le * .7 + .01, sz), (0, -le, nz + .06), .062, .056)); H = lambda x, y, z: (x * head, -le + y * head, nz + z * head)
    c.vol("head", "skin", ell(H(0, .0, .175), (.105 * head, .118 * head, .125 * head))); c.vol("head", "skin", ell(H(0, -.045, .10), (.075 * head, .075 * head, .075 * head))); c.vol("head", "skin", cone(H(0, -.112, .165), H(0, -.142, .115), .013 * head, .022 * head))
    c.pair("head", "skin", lambda s: ell(H(s * .105, .012, .15), (.014 * head, .026 * head, .036 * head)))
    c.pair("armU*", top, lambda s: cone((s * sx, -le * .6 + .01, sz - .01), (s * ex, -le * .6 + .02, ez), .074 * b, .056 * b)); c.pair("armL*", "sleeve" if "sleeve" in look else top, lambda s: cone((s * ex, -le * .6 + .02, ez), (s * ax, -le * .6 - .03, az + .02), .055 * b, .043 * b))
    c.pair("hand*", "hands" if "hands" in look else "skin", lambda s: ell((s * (ax + .005), -le * .6 - .035, az - .055), (.034 * b, .048 * b, .065 * b))); c.pair("hand*", "hands" if "hands" in look else "skin", lambda s: cone((s * (ax - .02), -le * .6 - .06, az - .02), (s * (ax - .03), -le * .6 - .09, az - .07), .018, .014))
    if robe: c.vol("root", "robe", skirt(.03, hz + .06, (.27 * w, .25 * w), (.15 * w, .115 * w)))
    else:
        c.pair("legU*", "legs", lambda s: cone((s * hx, .0, hz), (s * hx * 1.1, -.01, kz), .088 * b, .062 * b)); c.pair("legL*", "legs", lambda s: cone((s * hx * 1.1, -.01, kz), (s * hx * 1.12, .015, .16), .062 * b, .046 * b))
        if skirt_to: c.vol("root", "top", skirt(skirt_to, wz + .04, (.195 * w, .155 * w), (.15 * w, .11 * w)))
    c.pair("legL*" if not robe else "root", "boots", lambda s: cone((s * hx * 1.12, .015, .30), (s * hx * 1.12, .02, .07), .066 * b, .054 * b)) if not robe else None
    c.pair("legL*" if not robe else "root", "boots", lambda s: cone((s * hx * 1.12, .03, .045), (s * hx * 1.25, -.11, .038), .05 * b, .042 * b, (1, 1, .85)))
    c.fine(ell(H(0, -.05, .14), (.12 * head, .14 * head, .15 * head))); c.H = H; c.head = head
    face(c, look); return c
def face(c, look, eyes=None, brow=True, mouth=True):
    H, k = c.H, c.head; s, l = look["skin"], look["skin"][2]; hair = look.get("hair")
    x, _, z = H(.043, 0, .177)
    c.mark((x, z), (.031 * k, .020 * k), (s[0], s[1], max(6, l - 26)), "skin"); c.mark((x, z - .001), (.024 * k, .0135 * k), eyes or (6, 1, 104), "skin"); c.mark((x - .004 * k, z - .001), (.0100 * k, .0135 * k), BLACK, "skin")
    if brow and hair: c.mark((x + .002, H(0, 0, .211)[2]), (.031 * k, .0075 * k), (hair[0], hair[1], max(4, hair[2] - 6)), "skin", -8, square=True)
    if mouth: c.paint(ell(H(0, -.112, .078), (.036 * k, .05 * k, .008 * k)), (s[0] if s[0] < 8 else 1, min(7, s[1] + 1), max(6, l - 24)), "skin")
    c.paint(both(ell(H(.06, -.09, .128), (.028 * k, .05 * k, .026 * k))), -5, "skin"); c.paint(ell(H(0, -.13, .15), (.016 * k, .03 * k, .05 * k)), 5, "skin")
def belt(c, r, colour, z=None, wide=.05, buckle=(7, 6, 52)):
    z = z or r.k["waist"] + .02; on = ("top", "legs", "robe"); arm = r.k["shoulder"][0] - .03
    inside = lambda f: within(f, lambda p: np.abs(p[:, 0]) - arm)
    c.paint(inside(lambda p: np.abs(p[:, 2] - z) - wide / 2), colour, on)
    if buckle: c.paint(within(box((0, -.3, z), (.07, .5, .055), soft=.004), lambda p: p[:, 1]), buckle, on)
def hair_cap(c, style="short"):
    H, k = c.H, c.head; c.vol("head", "hair", ell(H(0, .022, .205), (.116 * k, .118 * k, .118 * k)))
    if style != "bald": c.pair("head", "hair", lambda s: ell(H(s * .085, .04, .15), (.036 * k, .06 * k, .07 * k)))
    if style == "long": c.vol("head", "hair", cone(H(0, .07, .16), H(0, .10, -.02), .09 * k, .06 * k, (1.2, .8, 1)))
    if style == "bun": c.vol("head", "hair", ell(H(0, .13, .25), (.05 * k, .05 * k, .05 * k)))
def beard(c, long=.0):
    H, k = c.H, c.head; c.vol("head", "hair", ell(H(0, -.07, .06), (.075 * k, .062 * k, .055 * k)))
    if long: c.vol("head", "hair", cone(H(0, -.09, .05), H(0, -.10, .05 - long), .055 * k, .02 * k))
def cape(c, r, colour, wide=(.30, .44), length=.62, hem=None, faces=120, hang=.05):
    """A cloak on the back: narrow at the neck, wide at the hem."""
    top = r.k["neck"] - .07; y = .12; l = c.layer(.01); n = 5
    for i in range(n):
        t = i / (n - 1); u = min(1, (i + 1) / (n - 1)); w = lambda t: (wide[0] + (wide[1] - wide[0]) * t) / 2 - .02; z = lambda t: top - length * t; yy = lambda t: y + hang * t + .02 * math.sin(t * 3)
        if i < n - 1: l.vol("cape", "cloak", cone((-w(t), yy(t), z(t)), (w(t), yy(t), z(t)), .026, .026)); l.vol("cape", "cloak", box((0, (yy(t) + yy(u)) / 2, (z(t) + z(u)) / 2), (w(t) + w(u), .036, length / (n - 1) + .02), (math.degrees(math.atan2(yy(u) - yy(t), z(t) - z(u))), 0, 0), .012))
    l.paint(below(top - length * .55, .03, 6), -4); l.paint(bands(0, .11, .025), -4)
    if hem: l.paint(below(top - length + .05), hem)
    l.finish({"cloak": colour}, faces, .024)
def held(c, r, hand="handR"):
    """Where a grip goes, and shapes added from here on follow that hand."""
    c.bone = hand; x, y, z = r.at(hand); return A(x + (.005 if x > 0 else -.005), y - .035, z - .055)
def staff(c, g, colour, low=-.62, high=.72, r=.02, head=None):
    c.tube([(g + A(0, 0, low), r * .8), (g + A(.006, 0, low * .4), r), (g, r * 1.05), (g + A(-.008, 0, high * .5), r), (g + A(0, 0, high), r * 1.1)], 6, colour, flat=False)
def blade(c, g, length=.40, wide=.045, grip=(5, 4, 20), guard=(7, 5, 46), steel=(0, 0, 80), curve=.03):
    c.tube([(g + A(0, .10, 0), .024), (g + A(0, -.05, 0), .019)], 6, grip, flat=False); c.hull([g + A(x, y, z) for x in (-.014, .014) for y, z in ((-.06, .075), (-.06, -.075), (-.085, .06), (-.085, -.06))], guard, flat=False)
    dim = (steel[0], steel[1], steel[2] - 12); e = -.08 - length
    c.hull([g + A(*p) for p in ((-.008, -.08, wide * .7), (.008, -.08, wide * .7), (-.008, -.08, -wide * .7), (.008, -.08, -wide * .7), (0, -.08 - length * .55, wide + curve * .5), (0, -.08 - length * .6, -wide * .6 + curve * .4), (0, e, curve), (0, e + .09, -wide * .3 + curve * .3), (0, e + .09, wide + curve * .7))], lambda n, p: steel if n.x < 0 else dim, flat=False)
