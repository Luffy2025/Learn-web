"""The Farm's travel berries (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6t"): the travel food, grown from the
travelling merchant's seed (one each visit); a trip takes a berry for each 2 hours away. A Model Script: see
docs/BLENDER.md. As models/farm_crops_8.py: the ripe plant only (no mound: the farm's one shared mound goes under it),
its foot at the soil (z = 0), one material and one mesh of its own, crop_kit.py's helpers (farm_crops_8.py's few
painters copied here: a model script can't be imported); the young and growing bush is it smaller (the farm's SIZE).

Its reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size, beside its
look-alikes on the field):

  crop_travel_berry     a small round leafy bush (about 0.4 m): a few short woody stems from its foot, glossy oval
                        leaves all round, and clusters of round glossy magenta berries hanging at the stems' ends, a
                        bright highlight on each. (Not the cloudberries: amber berries held up above low lobed leaves;
                        not the guard berries: these are magenta, in hanging bunches, on a rounder leafier bush.)

Materials: travel_berry_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build it:  tools\\blender\\make-model.ps1 travel_berry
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


# ----- farm_crops_7.py's painters and shapes, copied (that script is gone since the farm rework's stage 3b: its crops are farm_g34_*.py's) -----
def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def heart(w):
    """A heart-shaped leaf: wide near its foot, tapering to a point."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.18 + s * 0.82)) ** 0.6 * (1.15 - 0.5 * s)


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (florets, drupelets): u round, v along."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(size + 0.08, size - 0.04, d)
    col = rim[None, None, :] * (1 - body[..., None]) + (base * (0.88 + 0.24 * n[..., None])) * body[..., None]
    hi = smooth(0.2, 0.03, np.sqrt((fu + 0.12) ** 2 + (fv - 0.14) ** 2)) * body
    col = col * (1 - 0.6 * hi[..., None]) + dot[None, None, :] * (0.6 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16):
    """A glossy skin: dark below, lighter above, one bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    sh = smooth(size, size * 0.15, np.sqrt((u - at[0]) ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - 0.8 * sh[..., None]) + spec[None, None, :] * (0.8 * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_spots(img, x0, y0, w, h, base, hi, spot, seed, per=6, rows=8, size=0.06):
    """A smooth skin with small pale dots (a cactus pad's spines): u round, v along."""
    paint_band(img, x0, y0, w, h, base, hi, seed, mottle=0.08, streaks=0.05)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = smooth(size, size * 0.3, np.sqrt(fu ** 2 + fv ** 2))
    img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + spot[None, None, :] * d[..., None]


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def finish(name, sh, mat, budget=2000):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=70, keep_origin=True)  # (70: the six-sided berries shade round)


# ---------------------------------------------------------------------------
# Travel berries

def travel_berry():
    k.empty_scene()
    rng = random.Random(901)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2F5E2C"), rgb("#5E9446"), rgb("#9CC274"), rgb("#447A36"), 903,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.04, vein_w=0.012, mottle=0.08)
    paint_shine(img, 256, 256, 256, 256, rgb("#7A1250"), rgb("#E0408E"), rgb("#FFE0F0"), 904, at=(0.32, 0.68), size=0.2)
    paint_band(img, 256, 0, 256, 256, rgb("#5A3E2A"), rgb("#8A6A48"), 905, mottle=0.08, streaks=0.2)
    mat = shaded_material("travel_berry_own", make_image("travel_berry_pic", img), clip=True)
    LEAF, BERRY, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_travel_berry")
    tips = []
    # (a few short woody stems from the foot, leaning out, each forking once)
    for i in range(4):
        a = TAU * i / 4 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = Vector((0, 0, -0.01))
        mid = foot + D * rng.uniform(0.04, 0.06) + UP * rng.uniform(0.11, 0.14)
        stalk(sh, [foot, foot.lerp(mid, 0.5) + UP * 0.01, mid], [0.012, 0.01, 0.008], 4, STEM, lambda s: 0.7 + 0.3 * s)
        for j, turn in enumerate((-0.6, 0.6)):
            b = a + turn + rng.uniform(-0.15, 0.15)
            E = Vector((math.cos(b), math.sin(b), 0))
            tip = mid + E * rng.uniform(0.08, 0.1) + UP * rng.uniform(0.05, 0.1)
            stalk(sh, [mid, mid.lerp(tip, 0.5) + UP * 0.015, tip], [0.007, 0.006, 0.004], 3, STEM, lambda s: 0.75 + 0.25 * s)
            tips.append((tip, b))
    # (glossy oval leaves all round the stems: a round leafy bush)
    for n in range(40):
        tip, b = tips[n % len(tips)]
        a = b + rng.uniform(-1.6, 1.6)
        at = tip.lerp(Vector((0, 0, 0.13)), rng.uniform(0.1, 0.7)) + UP * rng.uniform(-0.03, 0.0)  # (never above a stem's end)
        size = rng.uniform(0.09, 0.115)
        leaf(sh, a, [(0.0, 0.0), (size * 0.5, size * 0.12), (size, -size * 0.05)], oval(size * 0.48), 2, 3, LEAF,
             shade_leaf(0.55), cup=0.2, flare=0.08, ruffle=0.004, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=n, base=tuple(at))
    # (the berries: a hanging bunch of glossy magenta berries at each stem's end)
    for tip, b in tips:
        E = Vector((math.cos(b), math.sin(b), 0))
        hang = tip + E * 0.02 - UP * 0.015
        stalk(sh, [tip, hang], [0.003, 0.0025], 3, STEM, lambda s: 0.8)
        for m in range(3):
            c = b + TAU * m / 3 + rng.uniform(-0.3, 0.3)
            F = Vector((math.cos(c), math.sin(c), 0))
            at = hang + F * 0.015 - UP * (0.012 + 0.012 * (m % 2))
            ball(sh, BERRY, at, 0.021, sides=6, rows=3, squash=1.0, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_travel_berry", sh, mat, budget=1500)


travel_berry()
