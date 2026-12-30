"""The Farm's stage 7a (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7a"): three trophies for Build, earned by
the stars claimed from the farm's achievements (things earned by play: decision 0012, `farm_achievement`): bronze at 10
stars, silver at 30, gold at 48. A Model Script: see docs/BLENDER.md. Sunrise's own soft storybook shapes
(docs/SUNRISE_NATURE_ART.md: the farm's painterly colours), in proportion to the avatar (about 1.6 m: docs/SIZES.md),
each a prop's budget (docs/ASSET_GUIDELINES.md: 500 to 3,000 triangles, 2 to 4 materials, the field's own wood and
stone shared). No far version: small props within the budget (section 9's rule 5), as the merchant's things.

Each model's reference first (what makes it read as itself; the three must read apart by their outline, never by
colour alone: a short post and a stubby cup; a tall plinth and a lidded urn with a sprout; a stepped plinth and a wide
cup bursting with wheat):

  trophy_bronze   About 0.9 m: a short square wooden post with a little plaque, a small bronze cup on it: a round
                  foot, a short stem, a bowl flaring to its rim, two loop handles.
  trophy_silver   About 1.2 m: a grey stone plinth (a base, a column, a cap), a silver urn with a domed lid, two tall
                  handles from its shoulder, a green sprout (a stem and two leaves) growing from the lid's knob.
  trophy_gold     About 1.5 m (below the avatar's head): a stone plinth in two steps and a column, a red ribbon rosette
                  on its front (two tails hanging), a big wide gold cup with ear handles, a sheaf of wheat bursting up
                  out of it, the ears fanning out.

Materials: farm_wood, farm_stone (the merchant's things' own), each trophy's own metal (bronze, silver, gold: "metal", kept a painted metal, a quarter shiny, so it reads solid at a picture's size),
the silver's sprout (trophy_leaf), the gold's wheat (trophy_wheat) and ribbon (trophy_ribbon, the farm's red).

Origin: the middle of the foot, the ground at z = 0; the front faces -y. Collision: built in (docs/COLLISION.md): a box
round each plinth and its cup, what you'd bump into.

Build them:  tools\\blender\\make-model.ps1 farm_trophies
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import farm_kit as fk  # noqa: E402

opts = k.args()


def cup(profile, metal, z0, sides=24):
    """A cup spun from its side profile (radius, height above z0): up the outside, back down the inside."""
    k.lathe([(r, z0 + h) for r, h in profile], metal, sides=sides, name="cup")


def handles(metal, top, bottom, out, radius, n=11):
    """Two smooth loop handles, one each side (x mirrored): from the cup's wall at `top` (radius, height) out by `out`
    and round to its wall at `bottom`, a half-round loop."""
    (r0, z0), (r1, z1) = top, bottom
    pts = []
    for i in range(n):
        t = math.pi * i / (n - 1)
        w = r0 + (r1 - r0) * (1 - math.cos(t)) / 2
        pts.append((w + out * math.sin(t), 0, z0 + (z1 - z0) * (1 - math.cos(t)) / 2))
    for sx in (-1, 1):
        k.tube([(sx * x, y, z) for x, y, z in pts], [radius] * n, metal, sides=8, up=(0, 1, 0), name="handle")  # (the loop's in the x-z plane: y is square to it all the way round, so it never twists)


def bronze():
    k.empty_scene()
    wood = k.material("farm_wood", "#C99A5B", "wood", rough=0.8)
    metal = k.material("trophy_bronze", "#B8783F", "metal", rough=0.55, metal=0.25)
    # (a short square wooden post, a top plate, a little bronze plaque on its front)
    k.box((0.2, 0.2, 0.55), wood, at=(0, 0, 0.275), bevel=0.015, segments=1)
    k.box((0.27, 0.27, 0.04), wood, at=(0, 0, 0.57), bevel=0.01, segments=1)
    k.box((0.12, 0.012, 0.07), metal, at=(0, -0.104, 0.42), bevel=0.004, segments=1)
    # (the cup: a round foot, a short stem, a bowl flaring to its rim; two loop handles)
    z0 = 0.59
    cup([(0.0, 0.0), (0.085, 0.0), (0.085, 0.025), (0.03, 0.05), (0.028, 0.1), (0.06, 0.12), (0.1, 0.19), (0.12, 0.3),
         (0.108, 0.3), (0.088, 0.2), (0.05, 0.15), (0.0, 0.14)], metal, z0)
    handles(metal, (0.11, z0 + 0.27), (0.07, z0 + 0.15), 0.07, 0.013)
    k.collide_box((0.28, 0.28, 0.9))
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("trophy_bronze", opts, budget=3000)


def silver():
    k.empty_scene()
    stone = k.material("farm_stone", "#B4AA9A", "stone", rough=0.9)
    metal = k.material("trophy_silver", "#C9CED6", "metal", rough=0.5, metal=0.25)
    leaf = k.material("trophy_leaf", "#6FA65A", "leaves", rough=0.85)
    # (a stone plinth: a base, a column, a cap)
    k.box((0.38, 0.38, 0.08), stone, at=(0, 0, 0.04), bevel=0.015, segments=1)
    k.box((0.28, 0.28, 0.54), stone, at=(0, 0, 0.35), bevel=0.012, segments=1)
    k.box((0.35, 0.35, 0.06), stone, at=(0, 0, 0.65), bevel=0.012, segments=1)
    # (the urn: a foot, a stem, a round body, a shoulder and neck; a domed lid with a knob)
    z0 = 0.68
    cup([(0.0, 0.0), (0.1, 0.0), (0.1, 0.03), (0.04, 0.06), (0.04, 0.1), (0.11, 0.16), (0.145, 0.24), (0.13, 0.32),
         (0.09, 0.36), (0.09, 0.37), (0.0, 0.37)], metal, z0)
    k.lathe([(0.0, z0 + 0.37), (0.105, z0 + 0.37), (0.1, z0 + 0.4), (0.07, z0 + 0.44), (0.03, z0 + 0.46), (0.0, z0 + 0.465)], metal, sides=20, name="lid")
    k.sphere(0.03, metal, at=(0, 0, z0 + 0.48), segments=10, rings=6)
    # (two tall handles from the shoulder down to the body's widest)
    handles(metal, (0.11, z0 + 0.33), (0.12, z0 + 0.17), 0.09, 0.014)
    # (a green sprout from the knob: a stem and two leaves, opening to each side)
    top = z0 + 0.5
    k.tube([(0, 0, top), (0.005, 0, top + 0.05), (0, 0, top + 0.09)], [0.008, 0.007, 0.006], leaf, sides=5, name="stem")
    for sx in (-1, 1):
        k.sphere(0.045, leaf, at=(sx * 0.04, 0, top + 0.1), segments=10, rings=5, scale=(1.0, 0.45, 0.35), rot=(0, -sx * 0.5, 0))
    k.collide_box((0.4, 0.4, 1.2))
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("trophy_silver", opts, budget=3000)


def gold():
    k.empty_scene()
    stone = k.material("farm_stone", "#B4AA9A", "stone", rough=0.9)
    metal = k.material("trophy_gold", "#E2B33C", "metal", rough=0.5, metal=0.25)
    wheat = k.material("trophy_wheat", "#E8C873", "painted", rough=0.85)
    red = k.material("trophy_ribbon", "#C0503C", "painted", rough=0.8)  # (the farm rework, stage 2d: its own name, so the painted pass keeps it a red ribbon, never roof tiles)
    # (a stone plinth in two steps and a column with a cap)
    k.box((0.62, 0.62, 0.14), stone, at=(0, 0, 0.07), bevel=0.02, segments=1)
    k.box((0.48, 0.48, 0.14), stone, at=(0, 0, 0.21), bevel=0.02, segments=1)
    k.box((0.34, 0.34, 0.4), stone, at=(0, 0, 0.48), bevel=0.015, segments=1)
    k.box((0.4, 0.4, 0.06), stone, at=(0, 0, 0.71), bevel=0.015, segments=1)
    # (a red ribbon rosette on the column's front: a pleated round, a gold middle, two tails hanging)
    fy = -0.175
    k.cylinder(0.085, 0.02, red, at=(0, fy, 0.55), rot=(math.pi / 2, 0, 0), sides=12)
    k.torus(0.075, 0.012, red, at=(0, fy - 0.012, 0.55), rot=(math.pi / 2, 0, 0), sides=12, ring_sides=4)
    k.cylinder(0.04, 0.03, metal, at=(0, fy - 0.012, 0.55), rot=(math.pi / 2, 0, 0), sides=10)
    for sx in (-1, 1):
        k.box((0.04, 0.008, 0.14), red, at=(sx * 0.035, fy - 0.006, 0.44), rot=(0, sx * 0.25, 0), bevel=0.0, segments=1)
    # (the big wide cup: a foot, a stem with a knot, a deep bowl to a wide rim; ear handles)
    z0 = 0.74
    cup([(0.0, 0.0), (0.14, 0.0), (0.14, 0.03), (0.05, 0.07), (0.05, 0.11), (0.07, 0.13), (0.05, 0.15), (0.09, 0.18),
         (0.17, 0.27), (0.22, 0.4), (0.205, 0.4), (0.16, 0.29), (0.07, 0.2), (0.0, 0.19)], metal, z0, sides=24)
    handles(metal, (0.21, z0 + 0.37), (0.1, z0 + 0.19), 0.1, 0.018)
    # (the sheaf of wheat: a bundle of stalks up out of the cup, tied with a red ribbon just above the rim, then fanning
    # out, each with a plump ear of grains nodding outward)
    base = z0 + 0.3
    waist = z0 + 0.47
    stalks = 13
    for i in range(stalks):
        a = i * 2.39996
        r = 0.012 + 0.03 * ((i * 0.618) % 1)
        out = 0.1 + 0.11 * ((i * 0.37) % 1)
        x0, y0 = r * math.cos(a), r * math.sin(a)
        tz = waist + 0.2 + 0.07 * ((i * 0.53) % 1)
        tip = (x0 + out * math.cos(a), y0 + out * math.sin(a), tz)
        k.tube([(x0 * 1.6, y0 * 1.6, base), (x0, y0, waist), (x0 + out * 0.45 * math.cos(a), y0 + out * 0.45 * math.sin(a), waist + 0.11), tip], [0.008, 0.007, 0.007, 0.006], wheat, sides=4, name="stalk")
        # (the ear: three grains in a row along the stalk's line, the lowest the biggest)
        ux, uy, uz = out * math.cos(a) * 0.55, out * math.sin(a) * 0.55, 0.09
        ul = math.sqrt(ux * ux + uy * uy + uz * uz)
        ux, uy, uz = ux / ul, uy / ul, uz / ul
        for j, size in enumerate((0.019, 0.017, 0.014)):
            d = 0.012 + j * 0.026
            k.sphere(size, wheat, at=(tip[0] + ux * d, tip[1] + uy * d, tip[2] + uz * d), segments=5, rings=4, scale=(1.0, 1.0, 1.4))
    k.torus(0.05, 0.016, red, at=(0, 0, waist), sides=12, ring_sides=4)
    k.collide_box((0.64, 0.64, 0.3))
    k.collide_box((0.5, 0.5, 1.5))
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("trophy_gold", opts, budget=3000)


bronze()
silver()
gold()
