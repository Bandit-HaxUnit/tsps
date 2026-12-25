"""The Lamplighter of Lampholm: very old, in no hurry, with a long pole and a coat full of wicks."""
from holyfolk import *
@creature("lh_lamplighter", "The Lamplighter", "Lampholm", "Keepers", 0, MAN, "There is oil on their hands and star dust in their hair. They have been here longer than the lamps.", peaceful=True, options=["Talk-to"], attack="swing", idle="idle", scale=136, light=(26, 24))
def lamplighter():
    COAT, COAT2, LINING, SILK, HAIR, FLAME, FLAME2, IRON_ = (42, 4, 20), (42, 4, 30), (7, 4, 44), (8, 3, 78), (9, 0, 100), (7, 7, 84), (9, 5, 116), (42, 1, 18)
    c = clad(PALE_, COAT, robed=True, hair=HAIR, belt=(5, 4, 26), badge=False, wide=1.0, sleeve=COAT); robe(c, K(COAT), n=22, seed=11); panel(c, LINING, trim=(7, 5, 54)); shawl(c, COAT2); beard(c, HAIR, .26); crop(c, HAIR, .05, n=15)
    hat(c, [(0, .30), (.05, .28), (.085, .18), (.105, .08), (.12, .02), (.125, .0), (.27, -.035), (.265, -.05)], COAT2, (7, 5, 52))
    [c.hull([tuple(A(s * .10 + dx, -.215 - .01 * (k % 2), 1.02 - .11 * k + dz)) for dx, dz in ((0, .022), (.022, 0), (0, -.022), (-.022, 0))] + [tuple(A(s * .10, -.235, 1.02 - .11 * k))], (7, 6, 60), bone="torso") for s in (-1, 1) for k in range(3)]
    g = ends(c, PALE_); rod(c, g, -.72, 1.05, .015, (5, 3, 28)); t = g + A(0, 0, 1.05); c.tube([(tuple(t), .015), (tuple(t + A(0, -.05, .14)), .014), (tuple(t + A(0, -.20, .16)), .013)], 5, IRON_)
    o = t + A(0, -.20, .12); c.tube([(tuple(o), .02), (tuple(o + A(0, 0, -.04)), .09)], 6, IRON_); c.tube([(tuple(o + A(0, 0, -.26)), .085), (tuple(o + A(0, 0, -.30)), .05)], 6, IRON_); [c.tube([(tuple(o + A(S_(a) * .078, C_(a) * .078, -.04)), .008), (tuple(o + A(S_(a) * .078, C_(a) * .078, -.26)), .008)], 3, IRON_) for a in range(0, 360, 60)]
    c.tube([(tuple(o + A(0, 0, -.26)), .03), (tuple(o + A(0, 0, -.19)), .055), (tuple(o + A(0, 0, -.06)), 0)], 6, FLAME2); c.tube([(tuple(o + A(0, 0, -.255)), .068), (tuple(o + A(0, 0, -.05)), .068)], 6, FLAME, alpha=120); return c.finish(c.look, 740, .026)
