"""The Farm's field in 3D (docs/design/GARDEN_FARM_PRD.md, R3, stage 2b; the product owner's choice: a smaller field, plots
about 0.8 m, walkable paths). A Model Script: see docs/BLENDER.md. Makes:

  farm_field   four farm beds in a 2 x 2 block with 0.8 m paths between: each bed a low timber frame (honey planks with
               softly rounded edges, chunky square corner posts a little taller, as the raised bed: cove_beds.py) round
               rich dark soil a few cm under its rim, 2 plots across and 3 deep (a plot 0.8 x 0.8 m), so the whole
               field is 4.32 x 5.92 m. The plots are the farm screen's, plot for plot (js/world/features/garden/
               grow.js: cellOf, spotOf). Its collision made by hand: each bed's frame a solid box; the paths walkable
               (0.8 m: the avatar needs 0.52).
  plot_cover   golden straw spread over one plot not yet bought: a soft layer 0.74 x 0.74 m, a few cm thick, with loose
               straws on top. No collision (walked over like a rug).

Origin: the middle of the foot, the ground at z = 0. Materials: farm_wood, farm_wood_dark, farm_soil, farm_soil_ridge (the field),
plot_straw (the straw).

Build them:  tools\\blender\\make-model.ps1 farm_field
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()

PLOT = 0.8          # a plot, square
PLANK = 0.08        # the frame's planks: thickness
RIM = 0.22          # the frame's height (two planks)
POST = 0.1          # the corner posts: square
SOIL_Z = 0.18       # the soil's top (4 cm under the rim): js/world/features/garden/grow.js FIELD.soil
PATH = 0.8          # between the beds
BED_X = 2 * PLOT + 2 * PLANK   # 1.76
BED_Y = 3 * PLOT + 2 * PLANK   # 2.56
CX = BED_X / 2 + PATH / 2      # 1.28: each bed's centre, left and right
CY = BED_Y / 2 + PATH / 2      # 1.68: back and front


def bed(cx, cy, wood, dark, soil, rng):
    """One farm bed: its frame, posts and soil, centred at (cx, cy)."""
    hx, hy = BED_X / 2, BED_Y / 2
    # two planks a side, the top one a little lighter; long sides run the whole length, short ones between them
    for level, mat in ((0, dark), (1, wood)):
        z = RIM / 4 + level * RIM / 2
        h = RIM / 2 - 0.006
        k.box((BED_X, PLANK, h), mat, at=(cx, cy - hy + PLANK / 2, z), bevel=0.012, segments=1)
        k.box((BED_X, PLANK, h), mat, at=(cx, cy + hy - PLANK / 2, z), bevel=0.012, segments=1)
        k.box((PLANK, BED_Y - 2 * PLANK, h), mat, at=(cx - hx + PLANK / 2, cy, z), bevel=0.012, segments=1)
        k.box((PLANK, BED_Y - 2 * PLANK, h), mat, at=(cx + hx - PLANK / 2, cy, z), bevel=0.012, segments=1)
    # chunky corner posts, a little taller, each leaning a hair
    for sx in (-1, 1):
        for sy in (-1, 1):
            tilt = (rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), 0)
            k.box((POST, POST, RIM + 0.05), wood, at=(cx + sx * (hx - POST / 2), cy + sy * (hy - POST / 2), (RIM + 0.05) / 2), rot=tilt, bevel=0.016, segments=1)
    # the soil: a soft dark slab just under the rim
    k.box((BED_X - 2 * PLANK - 0.01, BED_Y - 2 * PLANK - 0.01, SOIL_Z - 0.01), soil, at=(cx, cy, (SOIL_Z - 0.01) / 2 + 0.01), bevel=0.02, segments=1)  # (its top at SOIL_Z)
    # low ridges of lighter, drier soil between the plots: the 2 x 3 plots read at a glance
    ridge = k.material("farm_soil_ridge", "#6E4A30", "stone", rough=0.95)
    k.box((0.05, BED_Y - 2 * PLANK - 0.04, 0.03), ridge, at=(cx, cy, SOIL_Z), bevel=0.012, segments=1)
    for ry in (-PLOT / 2, PLOT / 2):
        k.box((BED_X - 2 * PLANK - 0.04, 0.05, 0.03), ridge, at=(cx, cy + ry, SOIL_Z), bevel=0.012, segments=1)


def field():
    k.empty_scene()
    rng = random.Random(23)
    wood = k.material("farm_wood", "#C99A5B", "wood", rough=0.8)
    dark = k.material("farm_wood_dark", "#A9793F", "wood", rough=0.85)
    soil = k.material("farm_soil", "#4E3322", "stone", rough=0.95)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bed(sx * CX, sy * CY, wood, dark, soil, rng)
    # (its collision, by hand: each bed's frame a solid box, the paths between them clear: docs/COLLISION.md)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.collide_box((BED_X, BED_Y, RIM + 0.05), at=(sx * CX, sy * CY, 0))
    k.finish("farm_field", opts, budget=3000, smooth_angle=40, keep_origin=True)


def cover():
    k.empty_scene()
    rng = random.Random(5)
    straw = k.material("plot_straw", "#E2C06E", "cloth", rough=0.9)
    straw_dark = k.material("plot_straw_dark", "#C9A24E", "cloth", rough=0.9)
    # a soft layer, a little higher in the middle
    k.box((0.74, 0.74, 0.035), straw_dark, at=(0, 0, 0.0175), bevel=0.015)
    k.box((0.66, 0.66, 0.02), straw, at=(0, 0, 0.04), bevel=0.01)
    # loose straws on top, every which way
    for _ in range(26):
        a = rng.uniform(0, math.pi)
        x, y = rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3)
        k.box((rng.uniform(0.16, 0.3), 0.012, 0.008), straw if rng.random() < 0.6 else straw_dark, at=(x, y, 0.052 + rng.uniform(0, 0.01)), rot=(0, 0, a))
    k.collide_none()  # (walked over like a rug)
    k.finish("plot_cover", opts, budget=800, smooth_angle=40, keep_origin=True)


field()
cover()
