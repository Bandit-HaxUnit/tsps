"""The guests of Mascarelle, each made twice: as they dance, and as they stand in the grey minute when the music stops."""
from catalogue import creature
from folk import *
from beasts import *
from townsfolk import MAN, person, tunic, apron, crop, beard, hat, head_at, ends, rod, FAIR, WARM, BROWN, DEEP, LEA
from saltfolk import mantle, bun
from yulefolk import soul
PORC, GILT, OLDG, RED, DRED, WINE, TEAL, DTEAL, IVORY, NIGHT, BLACK, WALNUT, ROUGE, BRASS, BONE = (8, 0, 96), (7, 6, 48), (6, 5, 34), (0, 5, 27), (0, 5, 16), (62, 4, 18), (31, 4, 28), (31, 4, 15), (8, 1, 82), (42, 2, 12), (0, 0, 7), (4, 3, 20), (0, 5, 46), (7, 5, 44), (8, 1, 70)
K = lambda col, d=6: worn(col, d)
def drain(col): h, s, l = col; return (9, 0, max(6, min(84, int(l * .66) + 4))) if s >= 3 and 4 <= h <= 12 else (h, max(0, s - 3), max(4, int(l * .86)))
def drained(c):
    c.parts = [(b, bm, (lambda f: (lambda n, p: drain(f(n, p))))(col) if callable(col) else drain(col), *rest) for b, bm, col, *rest in c.parts]
    if hasattr(c, "skin"): v, f, col, l = c.skin; c.skin = (v, f, [drain(q) for q in col], l)
    return c
def whole(c, bone="root", at=(0, 0, .72)): c.vol(bone, "x", ell(at, (.05, .05, .05))); return c.finish(dict(x=(5, 2, 10)), 40, .03)
def guest(key, name, examine, build=MAN, options=("Talk-to",), scale=128, light=(18, 26), family="Guests", idle="idle", still="It has not blinked. None of them have.", twin=True):
    def note(make):
        for grey in (False, True) if twin else (False,): creature("m_" + key + ("_still" if grey else ""), name, "Mascarelle", family, 0, build, still if grey else examine, attack="swing", light=light, scale=scale, peaceful=True, options=list(options), idle="still" if grey else idle)((lambda: drained(make())) if grey else make)
        return make
    return note

# ---------------------------------------------------------------- masks, worn on a head at `at`
def face(c, bone, at, s=1.0, col=PORC, mood=0, half=False, trim=GILT, eyes=BLACK, lips=ROUGE, rays=0, ray=.5, split=None, raycol=None):
    """at: the middle of the face, a little in front of the skin; it looks along -y. half: only over the eyes. split: the other half's colour."""
    o = A(*at); q = lambda x, y, z: tuple(o + A(x, y, z) * s); paint = (lambda n, p: tone(split if p.x > o[0] else col, round(grain(p, 1.3) * 3))) if split else (lambda n, p: tone(col, round(grain(p, 1.3) * 4))); low = -.015 if half else -.125
    for k in range(rays): a = 360 * k / rays; l = ray * (1 if k % 2 else .72); c.hull([q(S_(a + e) * .085, y, C_(a + e) * .105) for e in (-10, 10) for y in (.015, .04)] + [q(S_(a) * (.085 + l * .3), .035, C_(a) * (.105 + l * .3))], K(raycol or trim, 6), bone=bone)
    rim = [(S_(a) * .092, max(low, C_(a) * .118)) for a in range(0, 360, 24)]; inner = [(S_(a) * .070, max(low, C_(a) * .092)) for a in range(0, 360, 30)]
    c.hull([q(x, .045, z) for x, z in rim] + [q(x, -.012, z) for x, z in inner] + ([] if half else [q(0, -.028, -.055)]), paint, bone=bone, flat=False); c.hull([q(-.013, -.010, .022), q(.013, -.010, .022), q(0, -.052, -.022), q(-.018, -.012, -.026), q(.018, -.012, -.026)], paint, bone=bone, flat=False)
    for e in (-1, 1): c.hull([q(e * .037 + a, y, .030 + b + e * a * .25) for a, b in ((-.022, 0), (0, .013), (.022, 0), (0, -.012)) for y in (0, -.020)], eyes, bone=bone, flat=False); c.hull([q(e * .037 + a, -.017, .057 + b) for a, b in ((-.028, -.004), (.028, .006 * e), (0, .012), (0, .003))] + [q(e * .037, 0, .055)], K(trim), bone=bone)
    if half: c.hull([q(e * .09, y, low + z) for e in (-1, 1) for y, z in ((.03, -.006), (.03, .008))] + [q(e * .05, -.018, low + z) for e in (-1, 1) for z in (-.006, .008)], K(trim), bone=bone)
    else:
        m = mood * .010; pts = [(-.030, m), (0, -m), (.030, m)]; [c.hull([q(x, y, -.078 + z + d) for x, z in (u, v) for d in (-.0065, .0065) for y in (.0, -.0245)], lips, bone=bone) for u, v in zip(pts, pts[1:])]
        if mood < 0: c.hull([q(.037 + a, -.022, b) for a, b in ((-.005, .010), (.005, .010), (0, -.045))] + [q(.037, 0, -.01)], TEAL, bone=bone)
def visage(c, style="volto", **k):
    """A mask on a person of the MAN build."""
    b = c.big; face(c, "head", tuple(c.H(0, -.128 if style == "half" else -.118, .150)), (1.22 if style == "half" else 1.16) * b, half=style == "half", **k)
def coif(c, col, long=.0, n=12):
    """Hair swept back from a mask: nothing hangs in front of the face."""
    h = c.H(0, .012, .185); dome(c, "head", tuple(h), (.124 * c.big, .138 * c.big, .112 * c.big), K(col), (0, 0, 0), -.05, 10); g = c.H(0, .015, .205); lock_ring(c, "head", tuple(g), .110 * c.big, .124 * c.big, n, .14 + long, .066, [col, tone(col, 6), tone(col, -5)], start=78, arc=204, lift=.10, rows=2 if long > .05 else 1, drop=.05)
def beak(c, bone, at, s=1.0, col=BONE, strap=(5, 3, 14), lens=(0, 5, 26), drop=.09, long=.40):
    """The doctor's mask."""
    o = A(*at); q = lambda x, y, z: tuple(o + A(x, y, z) * s); c.hull([q(S_(a) * .098, y, C_(a) * .125) for a in range(0, 360, 30) for y in (.06,)] + [q(S_(a) * .080, -.015, C_(a) * .100) for a in range(0, 360, 36)], K(col, 5), bone=bone, flat=False)
    c.tube([(q(0, .0, -.01), .072 * s), (q(0, -.10, -.018), .056 * s), (q(0, -long * .55, -.05), .034 * s), (q(0, -long, -.05 - drop), 0)], 8, K(col, 6), bone=bone, flat=False); [c.tube([(q(e * .044, -.004, .040), .030 * s), (q(e * .050, -.036, .044), .027 * s)], 8, BRASS, bone=bone, flat=False) and c.ball(q(e * .050, -.034, .044), .021 * s, lens, 1, bone=bone) for e in (-1, 1)]; [c.tube([(q(0, -.10 - .09 * j, -.018 - .026 * j), (.058 - .013 * j) * s), (q(0, -.112 - .09 * j, -.020 - .026 * j), (.058 - .013 * j) * s)], 8, strap, bone=bone) for j in range(2)]
def tricorn(c, col, trim=GILT, plume=None, z=.215):
    h = hat(c, [(0, .10), (.085, .095), (.112, .03), (.118, .0)], col, K(trim)); cy = h[1]; pts = [(S_(a) * r, cy - C_(a) * r * 1.05, h[2] + u) for a, r, u in ((0, .25, .035), (32, .15, .11), (60, .17, .13), (90, .16, .115), (120, .235, .045), (150, .15, .12), (180, .13, .14), (210, .15, .12), (240, .235, .045), (270, .16, .115), (300, .17, .13), (328, .15, .11))]
    for a, b in zip(pts, pts[1:] + pts[:1]): c.hull([a, b, tuple(A(*a) + A(0, 0, .014)), tuple(A(*b) + A(0, 0, .014))] + [(p[0] * .45, cy + (p[1] - cy) * .45, h[2] + d) for p in (a, b) for d in (-.005, .012)], K(col), bone="head"); c.tube([(a, .010), (b, .010)], 4, K(trim), bone="head", flat=False)
    if plume: feathers(c, "head", (.11, cy + .02, h[2] + .06), plume)
def feathers(c, bone, at, cols, n=5, long=.34, side=1): [lock(c, bone, at, (side, -.2, .2), long * (1 - .10 * k), .085, tone(cols[k % len(cols)], 3 * (k % 2)), fall=(side * (.15 + .22 * k), .25 + .1 * k, 1 - .22 * k), back=True, bow=1.4) for k in range(n)]
def ruff(c, col=IVORY, r=.20, z=1.235):
    """A collar of starched folds."""
    n = 26; rows = [[(S_(a) * q * (1 + .03 * (k % 2)), -.045 - C_(a) * q * .95, z + (.032 if k % 2 else -.012) + up) for k, a in enumerate(np.linspace(0, 360, n + 1))] for q, up in ((.075, .02), (r * .75, .0), (r, .012))]; lofted(c, rows, K(col, 4), "torso", lambda p: (0, 0, 1)); lofted(c, [[(x, y, zz - .012) for x, y, zz in q] for q in rows], tone(col, -20), "torso", lambda p: (0, 0, -1))
def gown(c, col, trim, wide=.38, panel=None, seed=4, low=.03, lace=IVORY):
    """A wide court dress: hoops under the skirt, a split front, gold on the hem."""
    skirts(c, "root", (.90, .150, .115, 0), (low, wide, wide * .84, .02), lambda n, p: K(trim)(n, p) if p.z < low + .07 else K(col)(n, p), arc=(16, 344), n=26, rows=6, folds=11, deep=.055, hem=.012, seed=seed, lining=tone(col, -12), tear=0); skirts(c, "root", (.89, .145, .110, 0), (low, wide * .94, wide * .80, .01), K(panel or lace), arc=(-26, 26), n=7, rows=4, folds=9, deep=.04, hem=.01, seed=seed + 1, tear=0)
    [ribbon(c, "root", [((s * S_(16) * (.150 + (wide - .150) * t), -C_(16) * (.115 + (wide * .84 - .115) * t) - .012, .90 - (.90 - low) * t), (s * .3, -1, 0)) for t in np.linspace(.02, 1, 6)], .035, .010, K(trim)) for s in (1, -1)]
def bodice(c, col, trim, wide=.94):
    drape(c, "torso", finer([(1.12, .150 * wide, .125 * wide, 0, -.03), (1.02, .190 * wide, .160 * wide, 0, -.03), (.94, .155 * wide, .130 * wide, 0, -.015), (.87, .165 * wide, .135 * wide, 0, 0)]), K(col), n=16, folds=4, deep=.012, hem=0, seed=3); [c.ball((0, -.198 + .012 * abs(i - 1), 1.05 - .055 * i), .013, trim, 1, bone="torso") for i in range(4)]; hoop(c, "torso", .885, .172 * wide, .142 * wide, .030, K(trim))
def puffs(c, col, trim):
    for s, n in ((1, "L"), (-1, "R")): a = A(*MAN.at("armU" + n)); c.rock(tuple(a + A(s * .02, 0, -.03)), (.17, .17, .19), K(col), n=12, bone="armU" + n); e = A(*MAN.at("armL" + n)); lock_ring(c, "armL" + n, tuple(e + A(0, 0, -.02)), .05, .055, 8, .13, .06, [IVORY, tone(IVORY, -10)], lift=.35); hoop(c, "armU" + n, a[2] - .115, .062, .062, .022, K(trim), cx=a[0] + s * .035, cy=0)
def updo(c, col, tall=.16, trim=GILT):
    coif(c, col, .0, 13); h = c.H(0, .02, .25); [c.rock((h[0], h[1] + .015 * k, h[2] + tall * k / 3), (.19 - .035 * k, .20 - .035 * k, .13), K(col), n=11, bone="head") for k in range(3)]; [c.tube([(c.H(s * .10, .03, .13), .022), (c.H(s * .115, .02, .03), .020), (c.H(s * .10, .0, -.05), .012)], 6, K(col), bone="head", flat=False) for s in (-1, 1)]; [c.ball(c.H(S_(a) * .10, .02 - C_(a) * .11, .27), .014, trim, 1, bone="head") for a in range(-60, 61, 30)]
def lady(skin, dress, trim, hair, mask, panel=None, wide=.38, seed=4, hat_=None, **kw):
    c = soul(skin, dress, hair=hair, robed=True, wide=.90, chest=.92, thin=.86, sleeve=skin); gown(c, dress, trim, wide, panel, seed); bodice(c, dress, trim); puffs(c, dress, trim); updo(c, hair, trim=trim); visage(c, **mask); return c
def lord(skin, coat_, trim, hair, mask, waist=IVORY, hose=(8, 1, 60), hat_=None, **kw):
    c = soul(skin, coat_, legs=hose, hair=hair, boots=BLACK, wide=1.0, chest=1.02); tunic(c, K(waist), long=.70, wide=.98, belt=None, trim=trim); skirts(c, "root", (.93, .18, .150, 0), (.44, .27, .25, .03), K(coat_), arc=(34, 326), n=20, rows=3, folds=6, deep=.05, hem=.015, seed=5, lining=tone(coat_, -10), tear=0, out=.018); drape(c, "torso", finer([(1.22, .150, .120, 0, -.03), (1.13, .205, .150, 0, -.02), (1.02, .222, .175, 0, -.02), (.90, .200, .165, 0, 0)]), K(coat_), arc=(24, 336), n=16, folds=4, deep=.015, hem=0, lining=tone(coat_, -10)); [c.ball((s * .10, -.205, z), .014, trim, 1, bone="torso") for s in (1, -1) for z in (1.10, 1.02, .94)]
    lock_ring(c, "torso", (0, -.09, 1.225), .055, .06, 7, .15, .06, [IVORY, tone(IVORY, -9)], start=-60, arc=120, lift=.25); [lock_ring(c, "handL" if s > 0 else "handR", (s * MAN.k["hand"][0], -.02, MAN.k["hand"][1] + .02), .045, .05, 7, .08, .05, [IVORY, tone(IVORY, -9)], lift=.3) for s in (1, -1)]; coif(c, hair, .03, 12); visage(c, **mask); hat_ and tricorn(c, hat_, trim, kw.get("plume")); return c
def bow(c, s, skin): fingers(c, MAN, "L", skin, grip=False); fingers(c, MAN, "R", skin, grip=False)

# ---------------------------------------------------------------- the ones with names
@guest("perla", "Nonna Perla", "She has the oldest boat on the lagoon and the only bare face in the city.", still="She has stopped with the rest. But her eyes are on you, and they are sorry.")
def perla():
    c = soul((6, 3, 52), (31, 2, 24), hair=(9, 0, 84), robed=True, wide=1.06, chest=.96); robe(c, K((31, 2, 18)), wide=(.31, .29), n=22, seed=3); tunic(c, K((31, 2, 24)), long=.62, wide=1.04, belt=(5, 3, 18)); mantle(c, K(NIGHT), .46, .31, tone(NIGHT, -4), arc=(56, 304), seed=5); crop(c, (9, 0, 84), .02, n=12); h = c.H(0, .012, .205); dome(c, "head", tuple(h), (.130, .148, .112), K(DRED), (0, 0, 0), -.1, 10); drape(c, "head", [(1.42, .118, .135, 0, .012), (1.28, .135, .15, 0, .02), (1.16, .17, .17, 0, .03)], K(DRED), arc=(62, 298), n=12, folds=5, deep=.04, hem=.03, seed=6, lining=tone(DRED, -8))
    [c.tube([(c.H(s * .108, .01, .10), .006), (c.H(s * .112, .005, .055), .020), (c.H(s * .108, .01, .02), .004)], 6, GILT, bone="head") for s in (-1, 1)]; g = ends(c, (6, 3, 52)); rod(c, g, -.60, 1.10, .017, WALNUT); c.hull([g + A(x, y, z) for x in (-.012, .012) for y, z in ((-.06, -.62), (.06, -.62), (-.045, -.30), (.045, -.30))], K(WALNUT)); return c.finish(c.look, 800, .026)
@guest("isaura", "Contessa Isaura", "Ivory silk, and an ivory face with a painted smile. She arrived first and has complained since.", scale=132)
def isaura():
    c = lady((7, 2, 66), IVORY, GILT, (9, 0, 90), dict(col=PORC, mood=1), panel=(7, 4, 58), wide=.42, seed=7); ruff(c, r=.21); face_y = c.H(0, 0, .30); feathers(c, "head", tuple(A(*c.H(.05, .05, .33))), [IVORY, (7, 3, 70)], 5, .36); fingers(c, MAN, "L", IVORY, grip=True); fingers(c, MAN, "R", (7, 2, 66), grip=False); g = held(c, MAN, "handL")   # one long glove, on the left hand
    c.tube([(tuple(A(*MAN.at("armLL"))), .050), (tuple(A(*MAN.at("handL"))), .046)], 7, K(IVORY), bone="armLL", flat=False); [c.hull([g + A(S_(a) * r, -.03 - .004 * k, .04 + C_(a) * r) for a in (a0, a0 + 15) for r in (.05, .24)] + [g + A(S_(a0 + 7) * .24, -.045, .04 + C_(a0 + 7) * .24)], [IVORY, GILT][k % 2], flat=False) for k, a0 in enumerate(range(-68, 60, 16))]
    lily(c, "torso", (-.10, -.19, 1.09), .10); return c.finish(c.look, 780, .026)
def lily(c, bone, at, s, col=(8, 0, 100)): p = A(*at); [lock(c, bone, tuple(p), (0, -1, .3), s, s * .5, tone(col, -7 * (k % 2)), fall=(S_(60 * k), -.4, C_(60 * k)), back=True) for k in range(6)]; c.tube([(tuple(p + A(0, -.01, 0)), .008), (tuple(p + A(0, -s * .55, .02)), .014)], 5, (7, 6, 60), bone=bone)
def rose(c, bone, at, s, col=(0, 0, 9)): p = A(*at); [c.ball(tuple(p + A(S_(a) * s * .35, -.01, C_(a) * s * .35)), s * .36, tone(col, 4 * (k % 2)), 1, bone=bone) for k, a in enumerate(range(0, 360, 72))]; c.ball(tuple(p + A(0, -.025, 0)), s * .33, tone(col, 6), 1, bone=bone); [lock(c, bone, tuple(p), (0, -1, 0), s * .9, s * .5, (20, 3, 16), fall=(e, 0, -.6), back=True) for e in (-1, 1)]
@guest("bellino", "Bellino", "Diamonds from hat to heel, and bells that have not made a sound all night.")
def bellino():
    dia = lambda n, p: K([RED, GILT, TEAL, BLACK][(int(math.floor((math.atan2(p.x, -p.y) * 1.6 + p.z * 5.5))) + 2 * int(math.floor((math.atan2(p.x, -p.y) * 1.6 - p.z * 5.5)))) % 4], 4)(n, p)
    c = soul((5, 3, 50), RED, legs=(0, 5, 24), hair=(4, 3, 14), boots=BLACK, wide=.94, thin=.94); tunic(c, dia, long=.62, wide=.96, belt=(0, 0, 10), folds=8); skirts(c, "root", (.70, .19, .17, 0), (.56, .27, .25, .01), dia, n=20, rows=2, folds=10, deep=.10, hem=.05, seed=9, lining=BLACK); ruff(c, r=.23); visage(c, "half", col=BLACK, trim=GILT, eyes=(8, 0, 80)); coif(c, (4, 3, 14), .0, 11)
    for s, col in ((1, RED), (-1, TEAL)): h = A(*c.H(s * .05, .0, .24)); c.tube([(tuple(h), .095), (tuple(h + A(s * .12, 0, .12)), .070), (tuple(h + A(s * .26, .0, .10)), .040), (tuple(h + A(s * .33, 0, -.02)), .015)], 8, K(col), bone="head", flat=False); c.ball(tuple(h + A(s * .335, 0, -.045)), .032, GILT, 1, bone="head")
    for s, n in ((1, "L"), (-1, "R")): a, e, w = (A(*MAN.at(b + n)) for b in ("armU", "armL", "hand")); c.tube([(tuple(a + A(0, 0, .02)), .078), (tuple(e), .066)], 7, dia, bone="armU" + n, flat=False); c.tube([(tuple(e), .066), (tuple(w + A(0, 0, .03)), .056)], 7, dia, bone="armL" + n, flat=False)
    fingers(c, MAN, "L", IVORY, grip=False); fingers(c, MAN, "R", (5, 3, 50), grip=True); g = held(c, MAN); rod(c, g, -.12, .34, .012, GILT); face(c, None, tuple(g + A(0, -.03, .46)), 1.0, col=PORC, mood=-1); rose(c, "torso", (.10, -.20, 1.10), .075); return c.finish(c.look, 780, .026)
@guest("orsello", "Cardinal Orsello", "He has blessed the wine nine thousand times tonight.", scale=134)
def orsello():
    c = soul((6, 2, 60), RED, hair=(9, 0, 60), robed=True, wide=1.18, chest=1.14); robe(c, K((0, 6, 24)), wide=(.34, .31), n=24, seed=3); tunic(c, K((0, 6, 26)), long=0, wide=1.16, belt=OLDG); mantle(c, K((0, 6, 20)), .10, .34, tone(DRED, -4), arc=(50, 310), seed=8); collar(c, K((0, 6, 28)), DRED, low=1.00, wide=.33); [skirts(c, "root", (.90, .17, .14, 0), (.30, .28, .26, .01), K(IVORY), arc=(a, a + 26), out=.04, n=4, rows=3, lining=OLDG, end=.32, tear=0) for a in (-13,)]
    visage(c, "half", col=GILT, trim=(0, 6, 22)); h = c.H(0, .010, .215); lathe(c, "head", tuple(h), [(0, .085), (.095, .080), (.118, .02), (.27, .012), (.275, .0), (.11, -.01)], 16, K((0, 6, 24)), lining=DRED); [c.tube([(tuple(A(*h) + A(s * .20, -.04, 0)), .008), (tuple(A(*h) + A(s * .17, -.12, -.30)), .008), (tuple(A(*h) + A(s * .17, -.13, -.36)), .026), (tuple(A(*h) + A(s * .17, -.13, -.46)), .030)], 5, (0, 6, 26), bone="head") for s in (-1, 1)]
    q = A(0, -.225, .98); c.tube([(tuple(q + A(0, 0, .10)), .012), (tuple(q + A(0, 0, -.08)), .012)], 4, GILT, bone="torso"); c.tube([(tuple(q + A(-.05, 0, .04)), .012), (tuple(q + A(.05, 0, .04)), .012)], 4, GILT, bone="torso"); sleeves(c, MAN, K((0, 6, 24)), 1.1, OLDG, hem=.02, tear=.05); fingers(c, MAN, "L", (6, 2, 60), grip=False); fingers(c, MAN, "R", IVORY, grip=True); g = held(c, MAN); lathe(c, None, g + A(0, -.04, .02), [(.055, .17), (.065, .15), (.05, .06), (.015, .03), (.015, -.05), (.05, -.08)], 9, GILT, lining=(0, 6, 14)); lily(c, "torso", (.12, -.21, 1.10), .10); return c.finish(c.look, 780, .026)
@guest("falena", "Madame Falena", "A moth's wings, a moth's face, and she never stands far from a candle.")
def falena():
    c = lady((5, 2, 58), (6, 2, 24), (6, 3, 44), (5, 2, 10), dict(style="half", col=(7, 2, 52), trim=(5, 3, 22)), panel=(6, 2, 40), wide=.36, seed=9)
    for s in (1, -1):
        for (x0, z0), (x1, z1), (x2, z2), (x3, z3), col in (((.03, 1.20), (.62, 1.62), (.78, 1.20), (.34, .92), (6, 2, 38)), ((.03, 1.02), (.50, .98), (.56, .48), (.16, .56), (6, 3, 30))): p = [(s * x, .16 + .10 * x, z) for x, z in ((x0, z0), (x1, z1), (x2, z2), (x3, z3))]; c.hull([(x, y + d, z) for x, y, z in p for d in (0, .012)], K(col, 9), bone="cape", flat=False); m = A(*p[0]) * .25 + A(*p[1]) * .25 + A(*p[2]) * .35 + A(*p[3]) * .15; [c.hull([tuple(m + A(S_(a) * r, d, C_(a) * r)) for a in range(0, 360, 45) for d in (-.014 - e, .026 + e)], q, bone="cape") for r, q, e in ((.085, (7, 5, 48), 0), (.045, BLACK, .008))]
        c.tube([(c.H(s * .03, -.09, .24), .010), (c.H(s * .10, -.15, .34), .012), (c.H(s * .20, -.16, .36), 0)], 4, (6, 3, 40), bone="head", flat=False); [lock(c, "head", c.H(s * (.06 + .035 * k), -.12 - .01 * k, .29 + .02 * k), (0, -1, 0), .08, .02, (7, 3, 56), fall=(s * .3, 0, 1), back=True) for k in range(4)]
    lock_ring(c, "torso", (0, -.03, 1.20), .15, .13, 16, .12, .06, [(7, 1, 66), (7, 2, 48)], rows=2, drop=.03, grow=.02, lift=.35); fingers(c, MAN, "L", (5, 2, 58), grip=False); fingers(c, MAN, "R", (6, 2, 20), grip=True); g = held(c, MAN); candle(c, None, g + A(0, -.03, .02), .16, .022); rose(c, "torso", (-.10, -.20, 1.05), .075); return c.finish(c.look, 780, .026)
@guest("ottone", "Maestro Ottone", "He has not stopped playing, because nobody has told him he may.", still="His bow has stopped in the air. A tear is going up his face.")
def ottone():
    c = lord((6, 3, 58), NIGHT, OLDG, (9, 0, 72), dict(style="half", col=PORC, trim=BLACK), waist=(0, 4, 20), hose=(0, 0, 14)); [lock(c, "head", c.H(S_(a) * .11, .02 - C_(a) * .11, .20), (S_(a), -C_(a), .3), .24, .07, tone((9, 0, 72), 6 * (k % 2)), fall=(S_(a), -C_(a) * .6, .1), back=True) for k, a in enumerate(range(60, 301, 20))]; fingers(c, MAN, "L", (6, 3, 58), grip=True); fingers(c, MAN, "R", (6, 3, 58), grip=True); g = held(c, MAN, "handL"); wood = K((3, 5, 24)); [c.rock(tuple(g + A(0, -.10, z)), (w, .07, h), wood, n=12) for z, w, h in ((-.10, .20, .18), (.05, .16, .15))]; c.tube([(g + A(0, -.09, .1), .016), (g + A(0, -.09, .34), .012)], 5, BLACK); c.ball(tuple(g + A(0, -.09, .36)), .022, wood, 1); [c.tube([(g + A(x, -.14, -.15), .003), (g + A(x, -.11, .32), .003)], 3, IVORY) for x in (-.012, .012)]; h = held(c, MAN); c.tube([(h + A(0, .02, -.04), .008), (h + A(.0, -.02, .60), .006)], 4, WALNUT); c.tube([(h + A(0, -.03, -.03), .004), (h + A(.0, -.04, .58), .004)], 3, IVORY); return c.finish(c.look, 780, .026)
@guest("ginevra", "Ginevra Morosin", "Mask maker. She looks at your face the way a tailor looks at cloth.", options=("Talk-to", None, "Trade"))
def ginevra():
    c = soul((5, 3, 48), (31, 3, 24), hair=(3, 4, 16), robed=True, wide=.98); robe(c, K((31, 3, 16)), wide=(.30, .28), n=22, seed=5); tunic(c, K((31, 3, 24)), long=.60, wide=.98, belt=LEA, trim=OLDG); apron(c, (6, 2, 44), .26, 1.04); updo(c, (3, 4, 16), .08); [face(c, "root", (x, -.235 - .01 * (k % 2), z), .62, col=q, mood=m) for k, (x, z, q, m) in enumerate(((-.14, .72, PORC, 1), (.10, .66, GILT, 0), (-.02, .48, (0, 5, 26), -1)))]; fingers(c, MAN, "R", (5, 3, 48), grip=True); fingers(c, MAN, "L", (5, 3, 48), grip=True); g = held(c, MAN, "handL"); face(c, None, tuple(g + A(0, -.09, .08)), 1.05, col=PORC, lips=(8, 0, 90), trim=(8, 0, 90)); h = held(c, MAN); c.tube([(h + A(0, .02, -.03), .010), (h + A(0, -.13, .08), .007), (h + A(0, -.17, .11), .012), (h + A(0, -.22, .15), 0)], 5, WALNUT); return c.finish(c.look, 800, .026)
@guest("agnese", "Sister Agnese", "She nurses people who cannot die. There are a great many of them.", still="She is praying. Her lips are the only thing in the city that moves.")
def agnese():
    c = soul((6, 2, 58), (9, 0, 22), hair=(9, 0, 30), robed=True, wide=.98); robe(c, K((9, 0, 16)), n=22, seed=6); tunic(c, K((9, 0, 20)), long=0, wide=.98, belt=(7, 2, 40)); apron(c, (8, 1, 78), .24, 1.0); drape(c, "head", [(1.56, .03, .05, 0, .02), (1.525, .106, .135, 0, .0), (1.40, .135, .158, 0, .005), (1.22, .19, .19, 0, .02), (1.04, .27, .22, 0, .03)], K((9, 0, 15)), arc=(44, 316), n=16, folds=6, deep=.03, hem=.02, seed=7, lining=(8, 1, 74)); dome(c, "head", tuple(c.H(0, .012, .195)), (.130, .150, .118), K((9, 0, 15)), (0, 0, 0), -.1, 10); hoop(c, "head", c.H(0, 0, .215)[2], .128, .148, .040, (8, 1, 86)); fingers(c, MAN, "R", (6, 2, 58), grip=True); fingers(c, MAN, "L", (6, 2, 58), grip=False); g = held(c, MAN); c.tube([(g + A(S_(a) * .045, -.03, -.05 + C_(a) * .045), .008) for a in range(0, 361, 45)], 4, BRASS); [c.tube([(g + A(x, -.035, -.09), .008), (g + A(x * 1.8, -.035, -.24), .008), (g + A(x * 1.8 + .03, -.035, -.24), .010)], 4, (9, 0, 34)) for x in (-.02, .012, .03)]; q = A(0, -.215, 1.00); c.tube([(tuple(q + A(0, 0, .07)), .011), (tuple(q + A(0, 0, -.06)), .011)], 4, BRASS, bone="torso"); c.tube([(tuple(q + A(-.04, 0, .03)), .011), (tuple(q + A(.04, 0, .03)), .011)], 4, BRASS, bone="torso"); return c.finish(c.look, 760, .026)

# ---------------------------------------------------------------- the ones without
@guest("guest_red", "Guest", "They raise a glass that is always half full.")
def guest_red(): c = lord(FAIR, RED, GILT, (5, 3, 20), dict(col=PORC, mood=1), hat_=DRED, plume=[RED, IVORY]); g = ends(c, IVORY); glass(c, g); return c.finish(c.look, 760, .028)
def glass(c, g): lathe(c, None, g + A(0, -.03, .02), [(.045, .16), (.038, .09), (.008, .06), (.008, -.02), (.035, -.04)], 7, (35, 1, 76), lining=(0, 6, 22))
@guest("guest_teal", "Guest", "Behind the mask somebody is counting under their breath.")
def guest_teal(): c = lady(WARM, TEAL, GILT, (3, 5, 24), dict(col=(7, 5, 50), trim=DTEAL, mood=0), panel=(31, 2, 60), seed=11); feathers(c, "head", c.H(.06, .04, .33), [TEAL, GILT], 5, .32); bow(c, 1, WARM); return c.finish(c.look, 760, .028)
@guest("guest_bauta", "Guest", "The mask is made so that you can drink with it on. Nobody has seen them drink.")
def guest_bauta(): c = lord(BROWN, (0, 0, 13), OLDG, (4, 3, 12), dict(col=(8, 0, 88), trim=(8, 0, 70), mood=0, lips=(8, 0, 60)), waist=WINE, hat_=(0, 0, 10)); mantle(c, K((0, 0, 11)), .14, .32, (0, 5, 14), arc=(40, 320), seed=6); bow(c, 1, BLACK); return c.finish(c.look, 760, .028)
@guest("guest_cat", "Guest", "They laugh at something. It is the same laugh every time.")
def guest_cat():
    c = lady(DEEP, WINE, GILT, (4, 2, 8), dict(style="half", col=BLACK, trim=GILT, eyes=(12, 5, 60)), panel=(0, 4, 34), seed=13); [c.hull([c.H(s * .03, -.09, .23), c.H(s * .10, -.07, .22), c.H(s * .06, -.05, .24), c.H(s * .085, -.075, .33)], BLACK, bone="head") for s in (-1, 1)]; bow(c, 1, DEEP); return c.finish(c.look, 760, .028)
@guest("gondolier", "Gondolier", "He will take you anywhere in the city, and nowhere else.", options=("Talk-to", None, "Travel"))
def gondolier():
    strip = lambda n, p: K(IVORY if int(p.z * 17) % 2 else RED, 3)(n, p); c = soul(WARM, IVORY, legs=(0, 0, 13), hair=(4, 3, 14), boots=BLACK); tunic(c, strip, long=.72, wide=1.0, belt=(0, 5, 24)); crop(c, (4, 3, 14), .0, top=False); h = c.H(0, .01, .205); lathe(c, "head", tuple(h), [(0, .085), (.095, .080), (.112, .012), (.215, .004), (.215, -.006), (.10, -.01)], 15, K((8, 4, 54))); hoop(c, "head", h[2] + .03, .112, .112, .035, RED, cy=h[1]); visage(c, "half", col=(8, 1, 80), trim=BLACK); g = ends(c, WARM); rod(c, g, -.62, 1.25, .017, WALNUT); c.hull([g + A(x, y, z) for x in (-.012, .012) for y, z in ((-.07, -.66), (.07, -.66), (-.05, -.30), (.05, -.30))], K(WALNUT)); return c.finish(c.look, 740, .028)
@guest("death", "The Last Guest", "They were invited like everybody else.", scale=150, light=(8, 24), family="Death", twin=False)
def death_(): return last_guest()
def last_guest():
    c = soul((9, 0, 70), (0, 0, 8), hair=(0, 0, 4), robed=True, wide=.94, thin=.84); robe(c, K((31, 1, 8)), wide=(.34, .32), n=26, seed=4, hem=.07); tunic(c, K((31, 1, 9)), long=0, wide=.94, belt=(31, 1, 14)); collar(c, K((31, 1, 10)), (0, 0, 4), wide=.30, low=1.0); cowl(c, K((31, 1, 9)), (0, 0, 3), front=34, big=1.14); face(c, "head", tuple(c.H(0, -.108, .148)), 1.0, col=(8, 0, 104), trim=(8, 0, 96), lips=(8, 0, 80), eyes=(0, 0, 2)); sleeves(c, MAN, K((31, 1, 9)), 1.35, (0, 0, 4), hem=.05); fingers(c, MAN, "L", (8, 0, 82), grip=False, long=1.25); fingers(c, MAN, "R", (8, 0, 82), grip=False, long=1.25); lily(c, "torso", (.09, -.20, 1.08), .10); return c.finish(c.look, 760, .026)

# ---------------------------------------------------------------- couples on the floor
class Couple(Build):
    """Two people in each other's arms. They turn on the spot, and they turn as they go."""
    def __init__(self, name): super().__init__(name, {"root": (None, (0, 0, .02)), "a": ("root", (0, -.27, .80)), "b": ("root", (0, .27, .80)), "headA": ("a", (0, -.28, 1.26)), "headB": ("b", (0, .28, 1.26)), "hands": ("root", (.42, 0, 1.12)), "hemA": ("root", (0, -.27, .85)), "hemB": ("root", (0, .27, .85))})
    def anims(self):
        def waltz(t): a = T * t; up = abs(S(1.5 * a)); lean = {"a": turn(0, 0, 3 * S(3 * a)), "b": turn(0, 0, 3 * S(3 * a)), "headA": turn(0, 10 * S(a)), "headB": turn(0, -10 * S(a + .6)), "hands": move(0, -4 * up), "hemA": turn(4 * S(3 * a), 0, 4 * C(3 * a)), "hemB": turn(-4 * S(3 * a), 0, -4 * C(3 * a))}; return {"root": tm((0, 256 * t, 0), (0, -4 * up, 0)), **lean}
        look = {"headA": turn(0, 128, 6), "headB": turn(0, 0, -7), "a": turn(0, 0, 1)}     # his head has gone right round
        w = loop(150, 5, waltz); fall = once(30, 5, (0, {}), (1, {"root": move(0, 6)})); return dict(idle=w, walk=w, dance=w, still=loop(96, 96, lambda t: look), block=fall, death=fall, swing=fall)
WALTZ = rig("couple", Couple)
def couple(lady_, lord_, seed=1):
    """lady_: dress, trim, hair, mask; lord_: coat, trim, hair, mask."""
    c = Creature(WALTZ.rig, seed, .02); (dress, trim, hair, m1), (coat_, trim2, hair2, m2) = lady_, lord_; ya, yb = .27, -.27
    skirts_ = lambda bone, y, rows, col, f, sd, lin: drape(c, bone, [(z, rx, ry, 0, y) for z, rx, ry in rows], col, n=22, folds=f, deep=.06, hem=.015, seed=sd, lining=lin, tear=0)
    skirts_("hemB", ya, [(.90, .13, .11), (.72, .21, .18), (.45, .31, .25), (.20, .37, .29), (.03, .40, .31)], lambda n, p: K(trim)(n, p) if p.z < .11 else K(dress)(n, p), 11, seed, tone(dress, -12)); skirts_("hemA", yb, [(.92, .17, .13), (.75, .21, .17), (.50, .24, .20), (.42, .25, .21)], K(coat_), 6, seed + 2, tone(coat_, -10))
    for s in (1, -1): c.tube([((s * .085, yb, .80), .075), ((s * .09, yb - .01, .42), .055), ((s * .09, yb, .10), .042)], 7, K((8, 1, 62)), bone="hemA", flat=False); c.hull([(s * .09 + x, yb + y, z) for x in (-.045, .045) for y in (-.05, .12) for z in (.0, .09)], BLACK, bone="hemA")
    for y, d, bone, hb, col, tr, hr, w in ((ya, -1, "b", "headB", dress, trim, hair, .88), (yb, 1, "a", "headA", coat_, trim2, hair2, 1.04)):
        lathe(c, bone, (0, y, .84), [(.0, .42), (.07, .42), (.17 * w, .36), (.19 * w, .24), (.155 * w, .10), (.17 * w, .0)], 11, K(col), squash=(1, .74)); hoop(c, bone, .875, .165 * w, .125 * w, .035, K(tr), cy=y); c.tube([((0, y, 1.22), .055), ((0, y, 1.36), .050)], 7, (6, 2, 62), bone=hb, flat=False); c.ball((0, y, 1.45), .118, (6, 2, 62), 2, (1, 1.05, 1.15), flat=False, bone=hb)
        dome(c, hb, (0, y - .02 * d, 1.475), (.128, .140, .125), K(hr), (0, 0, 0), -.2, 10); bone == "b" and [c.rock((0, y + .03, 1.60 + .06 * k), (.18 - .04 * k, .18 - .04 * k, .11), K(hr), n=10, bone=hb) for k in range(3)]
        # arms: one round the other's back, one held out to the side
        c.tube([((.18 * w, y, 1.17), .058), ((.34, y * .75, 1.05), .050), ((.42, y * .12, 1.13), .036)], 7, K(col), bone="hands", flat=False); c.tube([((-.18 * w, y, 1.17), .058), ((-.29, y * .3, 1.10), .050), ((-.15, -y * .70, 1.12), .036)], 7, K(col), bone=bone, flat=False)
    c.ball((.43, 0, 1.14), .045, IVORY, 1, flat=False, bone="hands"); face(c, "headB", (0, ya - .105, 1.455), 1.02, **m1)      # they look at each other
    keep = len(c.parts); face(c, "headA", (0, -yb - .105, 1.455), 1.02, **m2)
    for part in c.parts[keep:]:
        for v in part[1].verts: v.co = Vector((-v.co.x, -v.co.y, v.co.z))
    return whole(c)
for k_, (l_, g_, e_) in enumerate((((IVORY, GILT, (9, 0, 88), dict(col=PORC, mood=1, rays=10, ray=.35)), (RED, GILT, (4, 3, 14), dict(col=PORC, mood=0)), "One, two, three. One, two, three. One hundred years."), ((RED, GILT, (3, 5, 20), dict(col=GILT, trim=DRED)), ((0, 0, 12), OLDG, (9, 0, 84), dict(col=PORC, mood=-1)), "They have not let go of each other. You are not sure they could."), ((TEAL, GILT, (5, 2, 10), dict(col=PORC, mood=0, trim=TEAL)), (OLDG, IVORY, (9, 0, 80), dict(col=BLACK, trim=GILT, lips=GILT, eyes=BONE)), "Her shoes wore through long ago. She has not mentioned it."), ((WINE, GILT, (7, 4, 44), dict(col=(8, 1, 80), mood=-1)), (DTEAL, GILT, (3, 4, 16), dict(col=GILT, trim=DTEAL, mood=1)), "They dance beautifully. There is dust on their shoulders."))): guest(f"couple{k_}", "Dancing couple", e_, build=WALTZ, options=(None,), idle="dance", family="Dancers", still="Both of them are looking at you.")(lambda l=l_, g=g_, k=k_: couple(l, g, 20 + k))
