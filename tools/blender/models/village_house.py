"""A village house (Build: buildings, village.house). A Model Script: see
docs/BLENDER.md and docs/SUNRISE_NATURE_ART.md (section 14).

A storybook village house, two storeys: a tall, steep front gable;
half-timbering (dark oak) over cream plaster; the upper floor jutting out
over the front; a lower wing on the right with its own roof; terracotta
tiles; a stone base and a tall stone chimney; a round-topped door under a
little gabled hood with a lantern; windows with shutters and flower boxes,
a round window high in the gable.

Sizes in metres (a tile each): about 7 wide with the wing, 8 tall.

Build it:  tools\\blender\\make-model.ps1 village_house
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as bk  # noqa: E402

opts = k.args()
k.empty_scene()
b = bk.Builder(31, plaster=(0.96, 0.91, 0.8), tiles=(0.8, 0.43, 0.32), shutters="#7FA6B8")

X0, X1 = -2.1, 2.1        # the main house
Y0, Y1 = -1.8, 1.8
JY = -2.0                 # the upper floor's front (jutting out)
BASE, F1, F2 = 0.35, 2.45, 4.2
RISE = 2.7
WX1, WY0, WY1, WTOP, WRISE = 4.5, -1.3, 1.3, 2.55, 1.1   # the wing

# --- base and walls --------------------------------------------------------------------
b.base(X0, X1, Y0, Y1, BASE)
b.base(X1, WX1, WY0, WY1, BASE)
b.walls(X0, X1, Y0, Y1, BASE, F1)
b.walls(X0, X1, JY, Y1, F1, F2)
b.face([(X0, Y0, F1), (X1, Y0, F1), (X1, JY, F1), (X0, JY, F1)], b.oak_dark, 1.0)  # (under the jutting floor)
b.walls(X1, WX1, WY0, WY1, BASE, WTOP, skip=("left",))

# --- roofs: the main one (ridge front to back, the gable facing front), the wing's -------
b.gable_roof(X0, X1, JY, Y1, F2, RISE, along="y", over_end=0.3, over_eave=0.35)
b.gable_roof(X1, WX1, WY0, WY1, WTOP, WRISE, along="x", over_end=0.3, over_eave=0.3, ends=(False, True))

# --- half-timbering -------------------------------------------------------------------------
T = b.timber
b.timber_wall(X0, X1, Y0, BASE, F1, posts=4, braces=[(0, "/"), (3, "\\")])
b.timber_wall(X0, X1, JY, F1, F2, posts=4, braces=[(0, "x"), (3, "x")])
for x in (X0, X0 / 2, 0, X1 / 2, X1):  # (brackets under the jutting floor)
    b.beam((x, Y0 - 0.02, F1 - 0.4), (x, JY + 0.04, F1 - 0.02), 0.08)
# the front gable: a collar beam, short posts, braces up to the round window
GY = JY - 0.03
zc = F2 + 0.75
half = (X1 - X0) / 2 * (1 - 0.75 / RISE)
b.beam((-half, GY, zc), (half, GY, zc), 0.09)
for sx in (-1, 1):
    b.beam((sx * 0.75, GY, F2), (sx * 0.75, GY, zc), 0.08)
    b.beam((sx * 1.75, GY, F2 + 0.05), (sx * 1.1, GY, zc - 0.05), 0.08)
    b.beam((sx * 0.75, GY, zc), (sx * 0.3, GY, zc + 0.9), 0.08)
for x, ys, out in ((X0, (Y0, Y1), -1), (X1, (WY1 + 0.35, Y1), 1)):
    b.side_timber(x, ys[0], ys[1], BASE, F1, posts=3 if x == X0 else 1, out=out)
# (under the eaves: stopped short of the roof, or it pokes through)
b.side_timber(X0, JY, Y1, F1, F2 - 0.14, posts=3, out=-1)
b.side_timber(X1, JY, Y1, F1, F2 - 0.14, posts=3, out=1)
b.timber_wall(X0, X1, Y1, BASE, F1, posts=4, out=1)
# the wing: posts at its corners, a beam along the top
b.timber_wall(X1, WX1, WY0, BASE, WTOP - 0.14, posts=2, braces=[], out=-1)
b.side_timber(WX1, WY0, WY1, BASE, WTOP, posts=2, out=1)

# --- a dormer on the main roof's right slope, over the wing -----------------------------------
slope = RISE / ((X1 - X0) / 2)
DFX, DY0, DY1, DTOP = 1.5, 0.35, 1.25, 5.8
dz = F2 + (X1 - DFX) * slope - 0.05      # (where its front meets the roof)
b.walls(0.2, DFX, DY0, DY1, dz - 0.6, DTOP, skip=("left",))
b.gable_roof(0.2, DFX, DY0, DY1, DTOP, 0.42, along="x", over_end=0.12, over_eave=0.12, thick=0.08, ends=(False, True), ridge_from=X1 - (DTOP + 0.46 - F2) / slope + 0.4, ridge_r=0.05)
b.window(DFX, (DY0 + DY1) / 2, (dz + DTOP) / 2 + 0.05, (1, 0), w=0.5, h=0.55, box=False, shutters=False)

# --- the chimney (stone, up the left side, past the ridge) ----------------------------------
cx0, cx1, cy0, cy1 = X0 - 0.62, X0 - 0.02, 0.35, 1.15
top = F2 + RISE + 0.9
b.walls(cx0, cx1, cy0, cy1, 0, top, b.stone, 0.6)
k.box((cx1 - cx0 + 0.14, cy1 - cy0 + 0.14, 0.12), b.stone, at=((cx0 + cx1) / 2, (cy0 + cy1) / 2, top + 0.06), bevel=0.02, segments=1)
pot = k.material("pot_clay", "#B5653F", "ceramic")
for dy in (-0.15, 0.17):
    k.cylinder(0.08, 0.2, pot, at=((cx0 + cx1) / 2, (cy0 + cy1) / 2 + dy, top + 0.22), sides=10)

# --- the door, under a little gabled hood on brackets ----------------------------------------
DX = -0.52
b.door(DX, Y0, BASE, w=0.8, h=1.15, lantern_side=-1)
b.gable_roof(DX - 0.52, DX + 0.52, Y0 - 0.5, Y0, 2.05, 0.32, along="y", over_end=0.08, over_eave=0.1, thick=0.08, ends=(True, False), wall=False, bargeboards=False)
for sx in (-1, 1):
    b.beam((DX + sx * 0.46, Y0 - 0.03, 1.6), (DX + sx * 0.46, Y0 - 0.45, 2.0), 0.07, b.oak)
k.box((1.2, 0.55, 0.16), b.stone, at=(DX, Y0 - 0.38, 0.08), bevel=0.03, segments=2)

# --- windows -------------------------------------------------------------------------------
b.window(0.52, Y0, 1.45, (0, -1), w=0.5)  # (narrow enough that its shutters miss the posts)
for x in (-1.05, 1.05):
    b.window(x * 0.5, JY, 3.3, (0, -1), w=0.5, h=0.8, box=x > 0)
b.round_window(0, JY - 0.02, F2 + 1.35, (0, -1), r=0.24)
b.window(X0 - 0.0, -0.75, 1.45, (-1, 0), w=0.6)
b.window(X0, -0.9, 3.3, (-1, 0), w=0.55, h=0.75, box=False)
b.window(X0, 0.9, 3.3, (-1, 0), w=0.55, h=0.75, box=False)
b.window(X1, 0.0, 3.3, (1, 0), w=0.55, h=0.75, box=False)
for x in (2.8, 3.8):
    b.window(x, WY0, 1.45, (0, -1), w=0.5)
b.window(WX1, 0, 1.45, (1, 0), w=0.62)
b.round_window(WX1 + 0.02, 0, WTOP + 0.5, (1, 0), r=0.17)
for x in (-1.05, 1.05):
    b.window(x, Y1, 1.45, (0, 1), w=0.6, box=False)
    b.window(x, Y1, 3.3, (0, 1), w=0.55, h=0.75, box=False, shutters=False)
b.window(3.3, WY1, 1.45, (0, 1), w=0.6, box=False)

# --- a few flowers in pots by the door -------------------------------------------------------
clay = k.material("pot_terracotta", "#C8714A", "ceramic", rough=0.7)
for x, s in ((DX - 0.85, 1.0), (DX + 0.8, 0.8)):
    k.lathe([(0, 0), (0.13 * s, 0), (0.17 * s, 0.26 * s), (0.19 * s, 0.28 * s), (0.19 * s, 0.31 * s), (0, 0.31 * s)], clay, at=(x, Y0 - 0.32, 0), sides=12)
    for j in range(6):
        import math  # noqa: E402

        a = j / 6 * 2 * math.pi
        k.sphere(0.07 * s, b.flowers[3] if j % 2 else b.flowers[j // 2 % 3], at=(x + math.cos(a) * 0.08 * s, Y0 - 0.32 + math.sin(a) * 0.08 * s, 0.36 * s), segments=8, rings=6)

b.done()
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("village_house", opts, budget=15000, smooth_angle=30)
