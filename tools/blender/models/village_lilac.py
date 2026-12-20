"""The Residential Village's houses and its well (the Explore world,
docs/design/EXPLORE_WORLD_PRD.md, stage 5), like the picture: cream and white
plaster under lavender and purple roofs. A Model Script: see docs/BLENDER.md.
Makes:

  lilac_cottage  village_houses.py's little cottage (a storey and a half, two
                 dormers, a chimney), white plaster, a lavender roof, a pink
                 door, built 1.6 x bigger: its door 1.9 m (docs/SIZES.md: doors
                 1.9-2.4, taller than the avatar; the old cottage's is 1.2 m),
                 9.4 m wide, 9.2 m to its chimney.
  lilac_house    the same house, cream plaster, a deep purple roof, a sage door,
                 its dormers further apart.
  village_well   the village green's well: a round stone wall, two posts, a
                 little purple roof, a bucket on its rope (kit.well).

Build them:  tools\\blender\\make-model.ps1 village_lilac
"""

import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as bk  # noqa: E402

opts = k.args()
S = 1.6  # (built at the old cottage's numbers, then made this much bigger: doors the avatar fits through)


def grow(s):
    """Make everything in the scene s times bigger, round the middle of the ground."""
    for o in bpy.data.objects:
        o.location = o.location * s
        o.scale = o.scale * s
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def chimney(b, x0, x1, y0, y1, z0, top):
    b.walls(x0, x1, y0, y1, z0, top, b.stone, 0.6)
    k.box((x1 - x0 + 0.14, y1 - y0 + 0.14, 0.12), b.stone, at=((x0 + x1) / 2, (y0 + y1) / 2, top + 0.06), bevel=0.02, segments=1)
    k.cylinder(0.08, 0.2, k.material("pot_clay", "#B5653F", "ceramic"), at=((x0 + x1) / 2, (y0 + y1) / 2, top + 0.22), sides=10)


def corners(b, x0, x1, y0, y1, z0, z1, size=0.11):
    """Oak posts at the four corners."""
    for x in (x0, x1):
        for y in (y0, y1):
            k.box((size, size, z1 - z0), b.timber, at=(x, y, (z0 + z1) / 2))


def pots(b, xs, y, rng):
    clay = k.material("pot_clay", "#B5653F", "ceramic")
    for x in xs:
        k.cylinder(0.16, 0.26, clay, at=(x, y, 0.13), sides=10, radius_top=0.2)
        k.sphere(0.2, b.flowers[rng.randrange(3)], at=(x, y, 0.36), segments=8, rings=5, squash=0.7)


def cottage(name, seed, plaster, tiles, door, ridge, shutters, dormers, tag):
    k.empty_scene()
    b = bk.Builder(seed, plaster=plaster, tiles=tiles, shutters=shutters, tag=tag, door=door, ridge=ridge)
    X0, X1, Y0, Y1, BASE, F, RISE = -2.4, 2.4, -1.7, 1.7, 0.3, 2.5, 2.2
    b.base(X0, X1, Y0, Y1, BASE)
    b.walls(X0, X1, Y0, Y1, BASE, F)
    b.gable_roof(X0, X1, Y0, Y1, F, RISE, along="x", over_end=0.35, over_eave=0.35)
    corners(b, X0, X1, Y0, Y1, BASE, F - 0.14)
    for y in (Y0, Y1):  # (a beam under the eaves, stopped short of the roof)
        b.beam((X0, y + (0.03 if y > 0 else -0.03), F - 0.2), (X1, y + (0.03 if y > 0 else -0.03), F - 0.2), 0.1)
    for cx in dormers:
        b.front_dormer(cx, 1.0, Y0, Y1, F, RISE, F + 1.3)
    b.door(0, Y0, BASE, w=0.78, h=1.2)
    k.box((1.1, 0.5, 0.15), b.stone, at=(0, Y0 - 0.35, 0.075), bevel=0.03, segments=2)
    for x in (-1.45, 1.45):
        b.window(x, Y0, 1.45, (0, -1), w=0.62)
        b.window(x, Y1, 1.45, (0, 1), w=0.6, box=False)
    b.window(X0, 0, 1.45, (-1, 0), w=0.6)
    b.window(X1, 0, 1.45, (1, 0), w=0.6)
    b.round_window(X0 - 0.02, 0, F + 1.0, (-1, 0), r=0.2)
    chimney(b, X1 + 0.02, X1 + 0.6, 0.15, 0.85, 0, F + RISE + 0.75)
    pots(b, (-0.85, 0.85), Y0 - 0.3, b.rng)
    b.done()
    grow(S)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=15000, smooth_angle=30)


def village_well():
    k.empty_scene()
    b = bk.Builder(77, tiles=(0.45, 0.34, 0.66), tag="castle", ridge="#5E4A8A")  # (the castle's purple tiles: one material)
    rope = k.material("rope", "#C9B48A", "cloth")
    # (a round stone wall 0.9 m high, 2.2 m across, water inside)
    b.tower(0, 0, 1.1, 0, 0.9, sides=14, tile=0.6)
    k.cylinder(1.2, 0.14, k.material("castle_stone", "#D9D3C7", "stone"), at=(0, 0, 0.97), sides=14)
    k.cylinder(0.9, 0.05, k.material("well_water", "#5E8FA8", "glass", rough=0.2), at=(0, 0, 0.6), sides=14)
    for x in (-1.0, 1.0):
        k.box((0.16, 0.16, 2.3), b.oak, at=(x, 0, 1.15 + 0.9 - 0.9))
    k.cylinder(0.08, 2.1, b.oak_dark, at=(0, 0, 2.0), rot=(0, 1.5708, 0), sides=8)  # (the winding pole)
    k.cylinder(0.012, 0.9, rope, at=(0, 0, 1.55), sides=4)
    k.cylinder(0.17, 0.26, b.oak, at=(0, 0, 1.0), sides=10, radius_top=0.2)  # (the bucket)
    b.gable_roof(-1.25, 1.25, -0.8, 0.8, 2.3, 0.8, along="x", over_end=0.15, over_eave=0.2, wall=False)
    b.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("village_well", opts, budget=3000, keep_origin=True)


cottage("lilac_cottage", 141, (0.97, 0.96, 0.93), (0.66, 0.58, 0.84), "#E59AB3", "#6E5A9A", "#A99ADE", (-1.25, 1.25), "lilac")
cottage("lilac_house", 142, (0.97, 0.92, 0.83), (0.50, 0.38, 0.70), "#8FB59A", "#5E4A8A", "#C9B7EE", (-1.6, 1.6), "lilac2")
village_well()
