"""More village houses (Build: buildings), in the same storybook style as
village_house.py, each its own shape and colours. A Model Script: see
docs/BLENDER.md. Makes:

  village_cottage    a little cottage, a storey and a half: white plaster, a blue-grey
                     slate roof with two dormers, a blue door
  village_townhouse  a tall, narrow townhouse, three storeys, each jutting out over
                     the one below: pink plaster, a brown roof, mustard shutters
  village_bakery     a long, low bakery: butter-yellow plaster, a big shop window under
                     a striped awning, a hanging bread sign, a bench, two dormers
  village_tower_house a house with a round stone tower and a pointed slate roof,
                     lavender shutters

Each has its own material names for what differs (building_kit's `tag`):
the game shares materials by name between models in the same folder.

Build them:  tools\\blender\\make-model.ps1 village_houses
"""

import math
import os
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as bk  # noqa: E402

opts = k.args()


def chimney(b, x0, x1, y0, y1, z0, top):
    b.walls(x0, x1, y0, y1, z0, top, b.stone, 0.6)
    k.box((x1 - x0 + 0.14, y1 - y0 + 0.14, 0.12), b.stone, at=((x0 + x1) / 2, (y0 + y1) / 2, top + 0.06), bevel=0.02, segments=1)
    k.cylinder(0.08, 0.2, k.material("pot_clay", "#B5653F", "ceramic"), at=((x0 + x1) / 2, (y0 + y1) / 2, top + 0.22), sides=10)


def corners(b, x0, x1, y0, y1, z0, z1, size=0.11):
    """Oak posts at the four corners."""
    for x in (x0, x1):
        for y in (y0, y1):
            b.beam((x + (0.02 if x > 0 else -0.02), y + (0.02 if y > 0 else -0.02), z0), (x + (0.02 if x > 0 else -0.02), y + (0.02 if y > 0 else -0.02), z1), size)


def hood(b, cx, y0, z, w=1.04):
    """A little gabled hood over a door, on two brackets."""
    b.gable_roof(cx - w / 2, cx + w / 2, y0 - 0.5, y0, z, 0.32, along="y", over_end=0.08, over_eave=0.1, thick=0.08, ends=(True, False), wall=False, bargeboards=False)
    for sx in (-1, 1):
        b.beam((cx + sx * (w / 2 - 0.06), y0 - 0.03, z - 0.45), (cx + sx * (w / 2 - 0.06), y0 - 0.45, z - 0.05), 0.07, b.oak)


def pots(b, xs, y, rng):
    clay = k.material("pot_terracotta", "#C8714A", "ceramic", rough=0.7)
    for x in xs:
        k.lathe([(0, 0), (0.13, 0), (0.17, 0.26), (0.19, 0.28), (0.19, 0.31), (0, 0.31)], clay, at=(x, y, 0), sides=12)
        for j in range(6):
            a = j / 6 * 2 * math.pi
            k.sphere(0.07, b.flowers[3] if j % 2 else b.flowers[j // 2 % 3], at=(x + math.cos(a) * 0.08, y + math.sin(a) * 0.08, 0.36), segments=8, rings=6)


# --- a little cottage ------------------------------------------------------------------------
k.empty_scene()
b = bk.Builder(41, plaster=(0.97, 0.96, 0.93), tiles=(0.52, 0.57, 0.66), shutters="#93B58F", tag="cottage", door="#5E8FB8", ridge="#59606B")
X0, X1, Y0, Y1, BASE, F, RISE = -2.4, 2.4, -1.7, 1.7, 0.3, 2.5, 2.2
b.base(X0, X1, Y0, Y1, BASE)
b.walls(X0, X1, Y0, Y1, BASE, F)
b.gable_roof(X0, X1, Y0, Y1, F, RISE, along="x", over_end=0.35, over_eave=0.35)
corners(b, X0, X1, Y0, Y1, BASE, F - 0.14)
for y in (Y0, Y1):  # (a beam under the eaves, stopped short of the roof)
    b.beam((X0, y + (0.03 if y > 0 else -0.03), F - 0.2), (X1, y + (0.03 if y > 0 else -0.03), F - 0.2), 0.1)
for cx in (-1.25, 1.25):
    b.front_dormer(cx, 1.0, Y0, Y1, F, RISE, F + 1.3)
b.door(0, Y0, BASE, w=0.78, h=1.2)  # (no hood: the low eaves keep the rain off)
k.box((1.1, 0.5, 0.15), b.stone, at=(0, Y0 - 0.35, 0.075), bevel=0.03, segments=2)
for x in (-1.45, 1.45):
    b.window(x, Y0, 1.45, (0, -1), w=0.62)
    b.window(x, Y1, 1.45, (0, 1), w=0.6, box=False)
b.window(X0, 0, 1.45, (-1, 0), w=0.6)
b.round_window(X0 - 0.02, 0, F + 1.0, (-1, 0), r=0.2)
b.round_window(X1 + 0.02, -0.6, F + 0.9, (1, 0), r=0.18)
chimney(b, X1 + 0.02, X1 + 0.6, 0.15, 0.85, 0, F + RISE + 0.75)
pots(b, (-0.85, 0.85), Y0 - 0.3, b.rng)
b.done()
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("village_cottage", opts, budget=15000, smooth_angle=30)

# --- a tall townhouse ------------------------------------------------------------------------
k.empty_scene()
b = bk.Builder(42, plaster=(0.96, 0.85, 0.8), tiles=(0.66, 0.4, 0.31), shutters="#D9A441", tag="town", door="#4F7F5C", ridge="#7A4A36")
X0, X1, Y1, BASE = -1.8, 1.8, 1.6, 0.35
floors = [(-1.6, BASE, 2.4), (-1.8, 2.4, 4.25), (-2.0, 4.25, 6.0)]  # (each floor's front, bottom, top)
RISE = 2.4
b.base(X0, X1, -1.6, Y1, BASE)
for n, (yf, z0, z1) in enumerate(floors):
    b.walls(X0, X1, yf, Y1, z0, z1)
    if n:  # (under the jutting floor, and brackets)
        prev = floors[n - 1][0]
        b.face([(X0, prev, z0), (X1, prev, z0), (X1, yf, z0), (X0, yf, z0)], b.oak_dark, 1.0)
        for x in (X0, -0.6, 0.6, X1):
            b.beam((x, prev - 0.02, z0 - 0.35), (x, yf + 0.04, z0 - 0.02), 0.08)
    b.timber_wall(X0, X1, yf, z0, z1, posts=3, braces=[(0, "x"), (2, "x")] if n == 2 else [])
    b.side_timber(X0, yf, Y1, z0, z1, posts=2, out=-1)
    b.side_timber(X1, yf, Y1, z0, z1, posts=2, out=1)
YF = floors[-1][0]
b.gable_roof(X0, X1, YF, Y1, 6.0, RISE, along="y", over_end=0.3, over_eave=0.3)
zc = 6.0 + 0.8
half = (X1 - X0) / 2 * (1 - 0.8 / RISE)
b.beam((-half, YF - 0.03, zc), (half, YF - 0.03, zc), 0.09)
for sx in (-1, 1):
    b.beam((sx * 0.55, YF - 0.03, zc), (sx * 0.2, YF - 0.03, zc + 0.95), 0.08)
b.round_window(0, YF - 0.02, 6.0 + 0.4, (0, -1), r=0.2)
b.door(0, -1.6, BASE, w=0.75, h=1.2, lantern_side=-1)
hood(b, 0, -1.6, 2.0, w=0.98)
k.box((1.0, 0.45, 0.15), b.stone, at=(0, -1.6 - 0.3, 0.075), bevel=0.03, segments=2)
for x in (-1.2, 1.2):
    b.window(x, -1.6, 1.45, (0, -1), w=0.5)
for x in (-1.2, 0, 1.2):
    b.window(x, -1.8, 3.35, (0, -1), w=0.5, h=0.8, box=x != 0)
b.window(0, -2.0, 5.15, (0, -1), w=0.5, h=0.75)
for z in (3.35, 5.15):
    b.window(X0, 0.3, z, (-1, 0), w=0.5, h=0.75, box=False)
    b.window(X1, -0.3, z, (1, 0), w=0.5, h=0.75, box=False)
    b.window(0, Y1, z, (0, 1), w=0.5, h=0.75, box=False, shutters=False)
chimney(b, X1 + 0.02, X1 + 0.55, 0.4, 1.0, 0, 6.0 + RISE + 0.6)
b.done()
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("village_townhouse", opts, budget=15000, smooth_angle=30)

# --- a bakery --------------------------------------------------------------------------------
k.empty_scene()
b = bk.Builder(43, plaster=(0.97, 0.91, 0.72), tiles=(0.74, 0.37, 0.28), shutters="#8DB59A", tag="bakery", door="#B5523B", ridge="#8E4434")
X0, X1, Y0, Y1, BASE, F, RISE = -3.0, 3.0, -1.7, 1.7, 0.3, 2.7, 1.8
b.base(X0, X1, Y0, Y1, BASE)
b.walls(X0, X1, Y0, Y1, BASE, F)
b.gable_roof(X0, X1, Y0, Y1, F, RISE, along="x", over_end=0.35, over_eave=0.4)
corners(b, X0, X1, Y0, Y1, BASE, F - 0.16)
for y in (Y0, Y1):
    b.beam((X0, y + (0.03 if y > 0 else -0.03), F - 0.22), (X1, y + (0.03 if y > 0 else -0.03), F - 0.22), 0.1)
for cx in (-1.3, 1.5):
    b.front_dormer(cx, 0.95, Y0, Y1, F, RISE, F + 1.2)
b.door(-2.0, Y0, BASE, w=0.8, h=1.25, lantern_side=-1)
k.box((1.1, 0.5, 0.15), b.stone, at=(-2.0, Y0 - 0.35, 0.075), bevel=0.03, segments=2)
# the shop window, and the striped awning over it
SX = 0.5
b.window(SX, Y0, 1.45, (0, -1), w=2.1, h=1.15, shutters=False)
c = k.Canvas(256)
c.fill((0.97, 0.93, 0.85))
for i in range(4):
    x = (i + 0.25) * 64
    c.stroke(x + 16, -10, x + 16, 266, 32, 32, (0.78, 0.25, 0.22), soft=1.5)
stripes = k.picture_material("awning_bakery", c.image("awning_bakery"), cutout=False, rough=0.9)
AW = 2.5
zt, zo, yo = 2.45, 2.05, Y0 - 0.85
b.face([(SX - AW / 2, yo, zo), (SX + AW / 2, yo, zo), (SX + AW / 2, Y0, zt), (SX - AW / 2, Y0, zt)], stripes, 1.0)
b.face([(SX - AW / 2, yo, zo - 0.2), (SX + AW / 2, yo, zo - 0.2), (SX + AW / 2, yo, zo), (SX - AW / 2, yo, zo)], stripes, 1.0)
for sx in (-1, 1):
    b.face([(SX + sx * AW / 2, Y0, zt), (SX + sx * AW / 2, yo, zo), (SX + sx * AW / 2, yo, zo - 0.2)][:: -sx], stripes, 1.0)
# the hanging sign: an iron arm, a board, a loaf on it
iron = k.material("iron", "#4A4540", "metal", rough=0.6, metal=0.4)
k.box((0.05, 0.75, 0.05), iron, at=(-2.85, Y0 - 0.38, 2.3), segments=1)
k.box((0.06, 0.5, 0.42), b.oak, at=(-2.85, Y0 - 0.48, 1.96), bevel=0.015, segments=1)
loaf = k.material("loaf", "#C98A4B", "painted", rough=0.8)
for sx in (-1, 1):
    k.sphere(0.13, loaf, at=(-2.85 + sx * 0.04, Y0 - 0.48, 1.96), segments=10, rings=6, scale=(0.35, 1.3, 0.7))
# a bench under the window, flowers, a few windows round the sides
for dx in (-0.55, 0.55):
    k.box((0.08, 0.32, 0.42), b.oak_dark, at=(2.2 + dx, Y0 - 0.32, 0.21), bevel=0.01, segments=1)
k.box((1.4, 0.36, 0.07), b.oak, at=(2.2, Y0 - 0.32, 0.45), bevel=0.015, segments=1)
k.box((1.4, 0.06, 0.3), b.oak, at=(2.2, Y0 - 0.1, 0.7), bevel=0.015, segments=1)
b.window(2.3, Y0, 1.55, (0, -1), w=0.5)
b.window(X1, 0, 1.45, (1, 0), w=0.55)
b.window(X0, 0, 1.45, (-1, 0), w=0.55)
b.round_window(X0 - 0.02, 0, F + 0.8, (-1, 0), r=0.2)
for x in (-1.6, 1.6):
    b.window(x, Y1, 1.45, (0, 1), w=0.55, box=False)
chimney(b, 1.8, 2.4, 0.35, 0.95, F + 0.6, F + RISE + 0.85)
pots(b, (-1.2,), Y0 - 0.3, b.rng)
b.done()
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("village_bakery", opts, budget=15000, smooth_angle=30)

# --- a house with a round tower ----------------------------------------------------------------
k.empty_scene()
b = bk.Builder(44, plaster=(0.95, 0.93, 0.88), tiles=(0.5, 0.55, 0.64), shutters="#A99ADE", tag="tower", door="#7E5A3C", ridge="#5E6672")
X0, X1, Y0, Y1, BASE, F1, F2, RISE = -1.6, 2.6, -1.7, 1.7, 0.3, 2.4, 4.1, 1.9
b.base(X0, X1, Y0, Y1, BASE)
b.walls(X0, X1, Y0, Y1, BASE, F2)
b.gable_roof(X0, X1, Y0, Y1, F2, RISE, along="x", over_end=0.35, over_eave=0.35)
b.timber_wall(X0, X1, Y0, BASE, F1, posts=3)
b.timber_wall(X0, X1, Y0, F1, F2 - 0.16, posts=3, braces=[(2, "x")])
b.side_timber(X1, Y0, Y1, BASE, F1, posts=2, out=1)
b.side_timber(X1, Y0, Y1, F1, F2 - 0.14, posts=2, out=1)
b.front_dormer(0.55, 0.9, Y0, Y1, F2, RISE, F2 + 1.2)
b.door(0.5, Y0, BASE, w=0.8, h=1.2)
hood(b, 0.5, Y0, 2.02)
k.box((1.1, 0.5, 0.15), b.stone, at=(0.5, Y0 - 0.35, 0.075), bevel=0.03, segments=2)
b.window(1.9, Y0, 1.45, (0, -1), w=0.5)
for x in (0.5, 1.9):
    b.window(x, Y0, 3.25, (0, -1), w=0.5, h=0.75, box=x > 1)
b.window(X1, 0, 1.45, (1, 0), w=0.55)
b.window(X1, 0, 3.25, (1, 0), w=0.5, h=0.75, box=False)
b.round_window(X1 + 0.02, 0, F2 + 0.75, (1, 0), r=0.2)
for x in (-0.6, 1.4):
    b.window(x, Y1, 1.45, (0, 1), w=0.55, box=False)
# the tower: round, stone, at the front left corner, taller than the house
TX, TY, TR, TTOP = -1.6, -1.15, 1.15, 7.0
flat = b.tower(TX, TY, TR, 0, TTOP)
b.cone_roof(TX, TY, TR, TTOP, 2.7)
k.cylinder(TR + 0.12, 0.16, b.oak, at=(TX, TY, TTOP - 0.1), sides=12)  # (a wooden band under its roof)
for z, w in ((2.0, 0.45), (4.4, 0.45)):
    b.window(TX, TY - flat, z, (0, -1), w=w, h=0.75, shutters=False, box=z < 3)
b.round_window(TX, TY - flat - 0.02, 6.2, (0, -1), r=0.2)
b.window(TX - flat, TY, 4.4, (-1, 0), w=0.42, h=0.7, shutters=False, box=False)
chimney(b, X1 + 0.02, X1 + 0.58, 0.45, 1.05, 0, F2 + RISE + 0.7)
pots(b, (-0.15, 1.15), Y0 - 0.3, b.rng)
b.done()
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("village_tower_house", opts, budget=15000, smooth_angle=30)
