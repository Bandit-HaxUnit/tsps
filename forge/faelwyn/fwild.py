"""What was put down in the pass, and dug up again: the grave with nobody in it."""
from ftown import *
@piece("emptygrave", size=(1, 2), clip=0, low=False, label="Empty grave", examine="Somebody dug this with a sword, in a hurry, in the snow. Somebody else opened it, on their knees, with their hands.", actions=["Look-into"])
def emptygrave():
    c = new(577); g = c.rng; c.hull([(x, y, z) for x, y in ((-.34, -.78), (.34, -.78), (.38, .74), (-.36, .78)) for z in (.0, .03)], (6, 2, 10))
    for k in range(26):
        a = 360 * k / 26; x, y = S_(a) * .42, C_(a) * .86; r = g.uniform(.09, .17); c.rock((x, y, .05), (2 * r, 2.2 * r, .24 + .2 * g.random()), W([(6, 2, 24), (7, 1, 34), (6, 2, 18)][k % 3]), n=8)
    c.hull([(-.24, .50, .05), (.20, .56, .05), (.26, -.30, .05), (-.20, -.62, .05), (0, .1, .12), (-.10, -.3, .10)], W((23, 3, 18))); c.hull([(x, y, z) for x, y, z in ((-.13, .30, .10), (0, .42, .11), (.13, .30, .10), (0, .18, .11), (0, .30, .16))], (39, 1, 110)); c.tube([((0, .02, .10), .018), ((.03, -.55, .10), .013)], 5, (39, 1, 70))
    c.tube([((-.30, .92, 0), .035), ((-.27, .90, .62), .030)], 5, W((8, 1, 60))); c.tube([((-.46, .91, .40), .022), ((-.08, .90, .43), .022)], 5, W((8, 1, 60))); return c
