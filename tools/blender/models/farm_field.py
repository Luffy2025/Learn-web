"""The Farm's field in 3D (docs/design/GARDEN_FARM_PRD.md, R3, stage 2b; the product owner's choice: a smaller field, plots
about 0.8 m, walkable paths), in the farm rework's Painterly Storybook look (docs/design/GARDEN_FARM_REWORK_PRD.md R7: the
benchmark the product owner approved, 30 December 2026). A Model Script: see docs/BLENDER.md. Makes:
  farm_field   four farm beds in a 2 x 2 block with 0.8 m paths between: each bed's frame two rounded planks a side in
               painted honey wood (grain, knots, worn lighter edges; the lower plank darker, each a little uneven), the
               chunky corner posts (0.1 m, their tops at 0.27 m: the caps and arches on sale stand on them), the soil
               tilled in soft rows under the rim (its top at 0.18 m) with low raised ridges of drier soil between the
               plots; 2 plots across and 3 deep (a plot 0.8 x 0.8 m), so the whole field is 4.32 x 5.92 m. The plots are
               the farm screen's, plot for plot (js/world/features/garden/grow.js: cellOf, spotOf). Its collision made by
               hand: each bed's frame a solid box; the paths walkable (0.8 m: the avatar needs 0.52).
  plot_cover   golden straw spread over one plot not yet bought: a soft painted pillow 0.74 x 0.74 m, a few cm thick, a
               few loose straws on top. No collision (walked over like a rug).
Origin: the middle of the foot, the ground at z = 0. Materials: farm_field_own (one painted picture: farm_kit's beds, shared
with the big bed), plot_straw_own.
Build them:  tools\\blender\\make-model.ps1 farm_field
"""

import math
import os
import random
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import Sheet, make_image, shaded_material  # noqa: E402
import farm_kit as fk  # noqa: E402

opts = k.args()

PLOT = 0.8          # a plot, square
PLANK = 0.08        # the frame's planks: thickness
RIM = 0.22          # the frame's height (two planks)
POST = 0.1          # the corner posts: square
POST_TOP = 0.27     # their tops (the caps and arches on sale stand on them)
SOIL_Z = 0.18       # the soil's top (4 cm under the rim): js/world/features/garden/grow.js FIELD.soil
PATH = 0.8          # between the beds
BED_X = 2 * PLOT + 2 * PLANK   # 1.76
BED_Y = 3 * PLOT + 2 * PLANK   # 2.56
CX = BED_X / 2 + PATH / 2      # 1.28: each bed's centre, left and right
CY = BED_Y / 2 + PATH / 2      # 1.68: back and front


def field():
    k.empty_scene()
    rng = random.Random(23)
    mat = shaded_material("farm_field_own", fk.field_picture())
    mat.use_backface_culling = True
    sh = Sheet("farm_field")
    for sx in (-1, 1):
        for sy in (-1, 1):
            fk.garden_bed(sh, sx * CX, sy * CY, BED_X, BED_Y, RIM, SOIL_Z, POST_TOP, rng, plank=PLANK, post=POST, plot=PLOT)
    sh.done(mat)
    # (its collision, by hand: each bed's frame a solid box, the paths between them clear: docs/COLLISION.md)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.collide_box((BED_X, BED_Y, RIM + 0.05), at=(sx * CX, sy * CY, 0))
    k.finish("farm_field", opts, budget=6000, smooth_angle=50, keep_origin=True)


STRAW = (0.0, 0.0, 1.0, 0.5)
STRAW_DARK = (0.0, 0.5, 1.0, 1.0)


def cover():
    k.empty_scene()
    rng = random.Random(5)
    img = np.zeros((128, 128, 4), np.float32)
    fk.paint_straw(img, 0, 0, 128, 64, "#E8C670", "#B8913E", "#FBE6A0", 31)
    fk.paint_straw(img, 0, 64, 128, 64, "#D2AA52", "#9C7830", "#EED088", 32)
    mat = shaded_material("plot_straw_own", make_image("plot_straw_pic", img))
    mat.use_backface_culling = True
    sh = Sheet("plot_cover")
    H = 0.05

    def pillow(x, y):
        fx, fy = min(1.0, abs(x) / 0.37), min(1.0, abs(y) / 0.37)
        # (its edge 8 mm up: over the bed's soft rows, which rise up to 6 mm)
        return 0.008 + H * (1 - fx ** 4) * (1 - fy ** 4) * (1 + 0.12 * math.sin(7 * x + 3 * y))

    fk.surface(sh, -0.37, -0.37, 0.37, 0.37, pillow, fk.inset(STRAW, 2, 128), nx=8, ny=8, shade=(1.08, 0.7))
    # (loose straws on top, every which way)
    for i in range(10):
        a = rng.uniform(0, math.pi)
        x, y = rng.uniform(-0.24, 0.24), rng.uniform(-0.24, 0.24)
        L = rng.uniform(0.16, 0.28)
        dx, dy = L / 2 * math.cos(a), L / 2 * math.sin(a)
        z = pillow(x, y) + 0.006
        fk.beam(sh, (x - dx, y - dy, z), (x + dx, y + dy, z + rng.uniform(-0.004, 0.004)), 0.014, 0.009, fk.inset(STRAW_DARK if i % 3 == 0 else STRAW, 2, 128),
                r=0.4, segs=1, shade=(1.1, 0.75), corner=2, seed=i)
    sh.done(mat)
    k.collide_none()  # (walked over like a rug)
    k.finish("plot_cover", opts, budget=800, smooth_angle=50, keep_origin=True)


field()
cover()
