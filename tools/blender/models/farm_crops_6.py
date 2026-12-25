"""The Farm's guard berries (docs/design/GARDEN_FARM_PRD.md, "The contract: stage P"). A Model Script: see
docs/BLENDER.md. As models/farm_crops_5.py's: the plant only (no mound: the farm's one shared mound goes under it), its foot
at the soil (z = 0), one material of its own, crop_kit.py's helpers. A storybook plant of Sunrise's own
(docs/SUNRISE_NATURE_ART.md's painterly look; never another game's name or look).

Its reference first (what makes it read as itself, beside its look-alikes):

  crop_guard_berry       a low, rounded, dense bush (about 0.33 m tall, 0.5 m across: knee high, SIZES.md): short woody
                         stems in a close dome, each with glossy, dark evergreen oval leaves in pairs (a clear pale
                         midrib, a bright shine on each), and ripe, clusters of round silver-white berries (pearl white
                         with a cool silver shine and a faint blue shadow) tucked among the leaves at every stem's end.
                         (Not the blueberries (farm_crops_2.py): those are dusky blue berries on a twiggy, lighter-leaved
                         bush; these are pearl-white, the leaves near black-green and glossy. Not the wishing berries:
                         those hang from a climbing vine; this is a bush on the ground. Not the honey bush: thin fanning
                         stems with gold flowers and amber drops; this is dense, dark and white-berried.)
  crop_guard_berry_bare  the same bush between its crops: its leaves, and at each stem's end a few small pale-green
                         buds (no berries).

Materials (each name one model's): guard_berry_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_6
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()


def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def oval(w):
    """An oval leaf's half-width along it: round, widest just past the middle."""
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.7


def paint_berries(img, x0, y0, w, h, seed):
    """The berries: pearl white with a cool silver shine, a faint blue-grey shadow underneath, a bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    lo, hi = rgb("#9AA8BC"), rgb("#F4F6FA")
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.95 + 0.06 * n[..., None])
    shine = smooth(0.2, 0.03, np.sqrt((u - 0.32) ** 2 * 4 + (v - 0.72) ** 2))
    col = col * (1 - shine[..., None]) + rgb("#FFFFFF")[None, None, :] * shine[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def berry(sh, rect, at, r):
    """A round berry: a small lathed ball, its foot just under `at`."""
    rows = 3
    prof = [(0.0, -r)] + [(r * math.sin(math.pi * t), -r * math.cos(math.pi * t)) for t in [i / rows for i in range(1, rows)]] + [(0.0, r)]
    lathe_grid(sh, prof, 6, rect, lambda s: 0.72 + 0.28 * s, at=tuple(at))


def guard_berry(ripe=True):
    """The guard berry bush: ripe, with its silver-white berries; ripe=False: the bush alone, buds at its stems' ends."""
    k.empty_scene()
    rng = random.Random(611)
    img = np.zeros((512, 512, 4), np.float32)
    # (left: a glossy dark oval leaf; right, top: the berries; then the buds; then the bark)
    paint_leaf(img, 0, 0, 256, 512, rgb("#16261C"), rgb("#2F5236"), rgb("#B9CDB4"), rgb("#4C7552"), 613,
               veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.012, mottle=0.06)
    paint_berries(img, 256, 256, 256, 256, 614)
    paint_band(img, 256, 128, 256, 128, rgb("#7E9E5E"), rgb("#BCD39A"), 615, mottle=0.1, streaks=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#4A3A2C"), rgb("#7A604A"), 616, mottle=0.1, streaks=0.3)
    mat = shaded_material("guard_berry_own", make_image("guard_berry_pic", img), clip=True)
    LEAF, BERRY, BUD, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_guard_berry" if ripe else "crop_guard_berry_bare")
    n_stems = 11
    ends = []

    def along(path, t):
        """A point a share t along a path of points (each part the same share)."""
        n = len(path) - 1
        i = min(n - 1, int(t * n))
        return path[i].lerp(path[i + 1], t * n - i)

    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        inner = i % 3 == 0  # (every third nearly upright in the middle: a close dome)
        out = 0.06 if inner else rng.uniform(0.19, 0.23)
        h = rng.uniform(0.29, 0.32) if inner else rng.uniform(0.16, 0.21)
        # (each stem leans well out low down, then turns up: a wide, low dome, not an upright twiggy bush)
        path = [D * 0.012 + Vector((0, 0, -0.01)), D * out * 0.6 + UP * h * 0.35, D * out * 0.92 + UP * h * 0.75, D * out + UP * h]
        stalk(sh, path, [0.006, 0.005, 0.004, 0.003], 4, BARK, lambda s: 0.7 + 0.3 * s)
        ends.append((path[-1], a, D))
        # (glossy oval leaves in pairs, close together: a dense, dark dome)
        for j, t in enumerate((0.25, 0.38, 0.5, 0.62, 0.73, 0.84, 0.95)):
            at = along(path, t)
            la = a + (j % 2 - 0.5) * 2.2 + rng.uniform(-0.35, 0.35)
            for d in (-0.85, 0.85):
                size = rng.uniform(0.085, 0.1) * (1.05 - 0.25 * abs(t - 0.6))
                rise = rng.uniform(0.05, 0.3)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.1))], oval(size * 0.46), 2, 2, LEAF,
                     shade_leaf(0.5), cup=0.3, flare=0.02, round_tip=1.0, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
    for i, (end, a, D) in enumerate(ends):
        if ripe:
            # (a cluster of six to eight round berries tucked at the stem's end, a little out and down among the leaves)
            for b in range(5 + i % 3):
                ba = a + b * TAU / 7 + i
                ring = 0.018 + 0.012 * (b % 2)
                c = end + D * 0.012 + Vector((ring * math.cos(ba), ring * math.sin(ba), 0.004 - 0.008 * (b % 3)))
                berry(sh, BERRY, c, rng.uniform(0.012, 0.015))
        else:
            # (between its crops: three small pale-green buds)
            for b in range(3):
                ba = a + b * TAU / 3 + i
                c = end + Vector((0.011 * math.cos(ba), 0.011 * math.sin(ba), 0.003 * b))
                berry(sh, BUD, c, 0.005)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_guard_berry" if ripe else "crop_guard_berry_bare", opts, budget=3500, smooth_angle=60, keep_origin=True)


guard_berry()
guard_berry(ripe=False)
