"""The Farm's special plants (docs/design/GARDEN_FARM_PRD.md, "The contract: stage S"): stage S2's honey bush (grapes
are farm_crops_2.py's). A Model Script: see docs/BLENDER.md. As models/farm_crops_4.py's: the plant only (no mound: the
farm's one shared mound goes under it), its foot at the soil (z = 0), one material of its own, crop_kit.py's helpers.
Storybook plants of Sunrise's own (docs/SUNRISE_NATURE_ART.md's painterly look; never another game's names or look).

Each plant's reference first (what makes it read as itself, beside its look-alikes):

  crop_honey_bush       a round leafy shrub (about 0.45 m tall, 0.5 m across: knee high, SIZES.md): many thin woody
                        stems fanning up from its foot, each with little narrow sage-green leaves in threes all along
                        it; ripe, every stem's tip a cluster of bright golden-yellow pea flowers, and under each
                        cluster two glossy amber honey drops that glow softly at dusk. (Not the blueberries: no berries,
                        a dome of thin stems with gold flowers; not the sunflowers or a golden crop: small yellow
                        flowers on a green bush, amber drops, never a gold tint.) Its bees are World's own (draw.js),
                        never part of the model.
  crop_honey_bush_bare  the same bush between its crops: its leaves, and at each stem's tip a few small closed green
                        buds (no flowers, no honey).

Materials (each name one model's): honey_bush_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_5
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


def narrow(w):
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.8


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


def paint_honey(img, glow, x0, y0, w, h, seed):
    """The honey drops: deep amber at the bottom to clear gold at the top, a bright highlight (and the glow picture: the
    honey's warm light, soft)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    lo, hi = rgb("#B4580C"), rgb("#FFC447")
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.08 * n[..., None])
    shine = smooth(0.16, 0.02, np.sqrt((u - 0.3) ** 2 * 4 + (v - 0.7) ** 2))
    col = col * (1 - shine[..., None]) + rgb("#FFF6D8")[None, None, :] * shine[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFB43C")[None, None, :] * (0.35 + 0.4 * v[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def honey_bush(ripe=True):
    """The honey bush: ripe, with its golden flowers and honey drops; ripe=False: the bush alone, buds at its tips."""
    k.empty_scene()
    rng = random.Random(521)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # (left: a narrow sage-green leaf; right, top: golden petals; then the honey; then the bark and the buds)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E5E36"), rgb("#7FA06A"), rgb("#C9DDB0"), rgb("#6E9058"), 523,
               veins=4, vein_slope=1.4, rib=0.07, rim_w=0.06, vein_w=0.014, mottle=0.1)
    paint_band(img, 256, 352, 256, 160, rgb("#E9A812"), rgb("#FFE36A"), 524, mottle=0.06, streaks=0.35, power=0.7)
    paint_honey(img, glow, 256, 192, 256, 160, 525)
    paint_band(img, 256, 96, 256, 96, rgb("#4E7A3A"), rgb("#8DB868"), 526, mottle=0.1, streaks=0.2)
    paint_band(img, 256, 0, 256, 96, rgb("#5A4230"), rgb("#8E6E50"), 527, mottle=0.1, streaks=0.3)
    mat = shaded_material("honey_bush_own", make_image("honey_bush_pic", img), clip=True)
    glowing(mat, make_image("honey_bush_glow", glow), 0.35)
    LEAF, PETAL, HONEY, BUD, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.6875, 1.0, 1.0), (0.5, 0.375, 1.0, 0.6875), (0.5, 0.1875, 1.0, 0.375), (0.5, 0.0, 1.0, 0.1875)
    sh = Sheet("crop_honey_bush" if ripe else "crop_honey_bush_bare")
    n_stems = 9
    tips = []

    def along(path, t):
        """A point a share t along a path of points (each part the same share)."""
        n = len(path) - 1
        i = min(n - 1, int(t * n))
        return path[i].lerp(path[i + 1], t * n - i)

    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        inner = i % 3 == 0  # (every third stands nearly upright in the middle: a dome, not a ring)
        out = 0.06 if inner else rng.uniform(0.16, 0.2)
        h = rng.uniform(0.42, 0.46) if inner else rng.uniform(0.32, 0.38)
        # (each stem arches out and up: foot, a bend, its shoulder, its tip turning upward)
        path = [D * 0.015 + Vector((0, 0, -0.01)), D * out * 0.45 + UP * h * 0.38, D * out * 0.85 + UP * h * 0.75, D * out + UP * h]
        stalk(sh, path, [0.007, 0.006, 0.004, 0.003], 5, BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((path[-1], a))
        # (narrow leaves in threes all along it, thicker toward the top: a full, round canopy)
        for j, t in enumerate((0.3, 0.42, 0.53, 0.63, 0.72, 0.81, 0.9)):
            at = along(path, t)
            la = a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.4, 0.4)
            for d in (-0.7, 0.0, 0.7):
                size = rng.uniform(0.08, 0.1) * (1.1 - 0.3 * abs(t - 0.65))
                rise = rng.uniform(0.1, 0.35)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.05))], narrow(size * 0.36), 2, 2, LEAF,
                     shade_leaf(0.55), cup=0.2, flare=0.1, round_tip=0.5, twist=rng.uniform(-0.5, 0.5), phase=i + j, base=tuple(at))
    for i, (tip, a) in enumerate(tips):
        if ripe:
            # (a cluster of five golden pea flowers, open cups looking out and up)
            for f in range(5):
                fa = a + f * TAU / 5 + i
                c = tip + Vector((0.024 * math.cos(fa), 0.024 * math.sin(fa), 0.008 * (f % 2) - 0.004))
                lathe_grid(sh, [(0.0, -0.005), (0.013, 0.005), (0.02, 0.019)], 5, PETAL, lambda s: 0.75 + 0.25 * s, at=tuple(c),
                           wobble=lambda th, s, p=fa: (1.0 + 0.25 * math.cos(3 * th + p) * s, 0.0))
            # (two glossy amber honey drops hanging under it)
            for b in range(2):
                ba = a + 1.3 + b * 2.4
                c = tip + Vector((0.02 * math.cos(ba), 0.02 * math.sin(ba), -0.032 - 0.012 * b))
                lathe_grid(sh, [(0.0, -0.017), (0.01, -0.009), (0.009, 0.002), (0.0, 0.011)], 5, HONEY, lambda s: 0.8 + 0.2 * s, at=tuple(c))
        else:
            # (between its crops: three small closed green buds at the tip)
            for f in range(3):
                fa = a + f * TAU / 3 + i
                c = tip + Vector((0.013 * math.cos(fa), 0.013 * math.sin(fa), 0.004 * f))
                lathe_grid(sh, [(0.0, -0.007), (0.007, -0.001), (0.005, 0.007), (0.0, 0.01)], 5, BUD, lambda s: 0.7 + 0.3 * s, at=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_honey_bush" if ripe else "crop_honey_bush_bare", opts, budget=3500, smooth_angle=60, keep_origin=True)


honey_bush()
honey_bush(ripe=False)
