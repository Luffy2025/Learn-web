"""The Farm's event crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c"): Lunar New Year's two, planted only
while it's on. A Model Script: see docs/BLENDER.md. As models/farm_crops_9.py (its helpers copied: a model script can't be
imported): the ripe plant only, its foot at the soil (z = 0), the farm's shared mound under it, one material and one mesh.

Each crop's reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size):

  crop_mandarins     Mandarins (about 0.6 m): a little tree, a round crown of small glossy dark-green leaves, bright orange
                     mandarins all round its outer side, a few with a leaf still on. (Not the cherries' red pairs, the
                     peaches' blush or the mango's umbrella: round, dark glossy, orange balls.)
  crop_plum_blossom  Plum blossom (about 0.5 m): a little tree of dark crooked twigs, no leaves, covered in five-petalled
                     pink and white blossom along the twigs. (Not the peaches or cherries: bare dark twigs, all blossom.)
  crop_dragon_fruit  Stage 7c2a, the premium side: the dragon fruit tree (about 0.6 m): a wooden post, the cactus's thick
                     three-sided green stems arching out of its top and drooping, bright magenta fruit with green-tipped
                     scales at their ends, and a little red-and-gold paper dragon curling up the post. (Not the
                     mandarins' round crown: arching green stems, pink fruit, the dragon.)
  crop_moon_cake_blossom  Stage 7c2a: moon cake blossom (about 0.55 m): a little round tree of glossy green leaves with
                     round golden-brown blooms like moon cakes (flat discs, a pressed pattern of dots) all over it.
                     (Not the plum blossom's bare twigs: leaves, gold discs.)

Build them:  tools\\blender\\make-model.ps1 farm_crops_event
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


# ----- farm_crops_7.py's painters and shapes, copied -----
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
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)



def arrow(w):
    """An arrowhead leaf: widest a third along, two lobes at its foot, a long point."""
    return lambda s: 0.004 + (w - 0.004) * (math.sin(math.pi * min(1.0, 0.25 + s * 0.75)) ** 0.5) * (1.25 - 0.6 * s)


def blush(img, x0, y0, w, h, lo, hi, cheek, spec, seed, at=(0.3, 0.68), size=0.42, strength=0.75):
    """A fruit's skin: lo to hi, a cheek of colour on one side (its size and strength), one highlight (peaches, mangoes)."""
    paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=at, size=0.14)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    c = smooth(size, size * 0.2, np.sqrt((u - 0.7) ** 2 + (v - 0.55) ** 2 * 0.6))
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    img[y0:y0 + h, x0:x0 + w, :3] = blk * (1 - strength * c[..., None]) + cheek[None, None, :] * (strength * c[..., None])


def tree(sh, rng, rect, foot, top, radii):
    """A trunk from foot to top, a little bent."""
    mid = foot.lerp(top, 0.5) + Vector((rng.uniform(-0.01, 0.01), rng.uniform(-0.01, 0.01), 0))
    stalk(sh, [foot, mid, top], radii, 6, rect, lambda s: 0.65 + 0.35 * s)


def leaf_spray(sh, rng, rect, at, toward, n, L, w, rise=(0.1, 0.5), shade=0.5, spread=1.0, cup=0.25):
    """A spray of n leaves at `at`, fanning round `toward` (an angle)."""
    for j in range(n):
        la = toward + (j - (n - 1) / 2) * spread + rng.uniform(-0.25, 0.25)
        Lj = L * rng.uniform(0.85, 1.1)
        r = rng.uniform(*rise)
        leaf(sh, la, [(0.0, 0.0), (Lj * 0.5, Lj * (r * 0.6 + 0.04)), (Lj, Lj * r)], oval(w), 2, 2, rect, shade_leaf(shade),
             cup=cup, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=j, base=tuple(at))




# ---------------------------------------------------------------------------
# Mandarins: a round crown of glossy dark leaves, orange fruit all round its outer side

def mandarins():
    k.empty_scene()
    rng = random.Random(7101)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E5A26"), rgb("#4E8E3E"), rgb("#9CCB78"), rgb("#2E6A30"), 7103,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 256, rgb("#D8661A"), rgb("#FFA43A"), rgb("#FFE8C8"), 7104, at=(0.3, 0.7), size=0.2)
    paint_band(img, 256, 0, 256, 256, rgb("#5A4232"), rgb("#7E644E"), 7105, mottle=0.1, streaks=0.3)
    mat = shaded_material("mandarin_own", make_image("mandarin_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_mandarins")
    c = Vector((0, 0, 0.42))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.018, 0.015, 0.012])
    R = 0.16
    for i in range(84):
        z = 1 - 2 * (i + 0.5) / 84
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        at = c + D * R * 0.75
        L = rng.uniform(0.06, 0.075)
        out = math.atan2(D.y, D.x)
        leaf(sh, out, [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.034), 2, 2, LEAF,
             shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(at))
    for j in range(8):
        L = rng.uniform(0.07, 0.085)
        leaf(sh, TAU * j / 8 + rng.uniform(-0.2, 0.2), [(0.0, 0.0), (L * 0.5, L * 0.08), (L, L * 0.02)], oval(0.04), 2, 2, LEAF,
             shade_leaf(0.55), cup=0.25, round_tip=0.6, twist=rng.uniform(-0.3, 0.3), phase=j, base=tuple(c + UP * (R * 0.85)))
    # (the mandarins: round, a little flat, all round the crown's outer side and its top, larger than life to read)
    for i in range(12):
        z = 0.55 - 1.1 * (i + 0.5) / 12
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + 0.4
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        ball(sh, FRUIT, c + D * (R * 1.02), 0.032, sides=7, rows=4, squash=0.85, shade=lambda s: 0.62 + 0.38 * s)
    finish("crop_mandarins", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Plum blossom: dark crooked twigs, no leaves, pink and white blossom along them

def plum_blossom():
    k.empty_scene()
    rng = random.Random(7201)
    img = np.zeros((512, 512, 4), np.float32)
    paint_band(img, 0, 0, 512, 256, rgb("#3A2A26"), rgb("#5A443C"), 7202, mottle=0.1, streaks=0.35)
    paint_shine(img, 0, 256, 256, 256, rgb("#E46A9A"), rgb("#FFC4DA"), rgb("#FFF4F8"), 7203, at=(0.4, 0.6), size=0.3)
    paint_shine(img, 256, 256, 256, 256, rgb("#F2E6EA"), rgb("#FFFFFF"), rgb("#FFF8E0"), 7204, at=(0.4, 0.6), size=0.3)
    mat = shaded_material("plum_blossom_own", make_image("plum_blossom_pic", img), clip=True)
    BARK, PINK, WHITE = (0.0, 0.0, 1.0, 0.5), (0.0, 0.5, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_plum_blossom")
    trunk_top = Vector((0.01, 0.0, 0.2))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((-0.01, 0.005, 0.1)), trunk_top], [0.02, 0.017, 0.014], 6, BARK, lambda s: 0.6 + 0.4 * s)
    # (five crooked twigs up and out, each in two bends, blossom along each)
    for b in range(6):
        a = TAU * b / 6 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        p1 = trunk_top + D * 0.08 + UP * rng.uniform(0.08, 0.12)
        p2 = p1 + D * 0.08 + Vector((-D.y, D.x, 0)) * rng.uniform(-0.05, 0.05) + UP * rng.uniform(0.08, 0.14)
        p3 = p2 + D * 0.06 + UP * rng.uniform(0.04, 0.08)
        stalk(sh, [trunk_top, p1, p2, p3], [0.011, 0.008, 0.006, 0.004], 5, BARK, lambda s: 0.6 + 0.4 * s)
        for t in range(9):
            q = (t + 1) / 9
            at = (p1.lerp(p2, q * 2) if q < 0.5 else p2.lerp(p3, (q - 0.5) * 2)) + Vector((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), rng.uniform(-0.01, 0.02)))
            ball(sh, PINK if (b + t) % 3 else WHITE, at, 0.022, sides=6, rows=3, squash=0.6, shade=lambda s: 0.75 + 0.25 * s)
    finish("crop_plum_blossom", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Stage 7c2a: the premium side's plants

def dragon_fruit():
    k.empty_scene()
    rng = random.Random(7301)
    img = np.zeros((512, 512, 4), np.float32)
    paint_band(img, 0, 0, 256, 256, rgb("#3E8A3A"), rgb("#7CC25C"), 7302, mottle=0.12, streaks=0.4)
    paint_band(img, 256, 0, 256, 256, rgb("#7A5636"), rgb("#A47C52"), 7303, mottle=0.1, streaks=0.35)
    paint_spots(img, 256, 256, 256, 256, rgb("#D81E6E"), rgb("#FF6AA8"), rgb("#8ED04A"), 7304, per=5, rows=6, size=0.09)
    paint_dots(img, 0, 256, 256, 256, rgb("#C8241C"), rgb("#F2C040"), rgb("#8A1410"), 7305, per=6, rows=6, size=0.3)
    mat = shaded_material("dragon_fruit_own", make_image("dragon_fruit_pic", img), clip=True)
    STEM, POST, FRUIT, DRAGON = (0.0, 0.0, 0.5, 0.5), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0), (0.0, 0.5, 0.5, 1.0)
    sh = Sheet("crop_dragon_fruit")
    top = Vector((0, 0, 0.4))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.2)), top], [0.024, 0.022, 0.02], 6, POST, lambda s: 0.65 + 0.35 * s)
    # (the stems: three-sided, arching out of the post's top and drooping; a fruit at each end)
    for b in range(6):
        a = TAU * b / 6 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        p1 = top + D * 0.06 + UP * rng.uniform(0.05, 0.08)
        p2 = p1 + D * 0.1 + UP * rng.uniform(0.0, 0.03)
        p3 = p2 + D * 0.07 - UP * rng.uniform(0.08, 0.13)
        stalk(sh, [top, p1, p2, p3], [0.02, 0.019, 0.016, 0.012], 3, STEM, lambda s: 0.6 + 0.4 * s)
        if b % 3 != 2:
            ball(sh, FRUIT, p3 - UP * 0.03, 0.036, sides=7, rows=4, squash=1.2, shade=lambda s: 0.62 + 0.38 * s)
    # (the paper dragon: one red body with gold scales coiling up the post, thickest at its neck, its head a gold round
    # with two little horns)
    pts = [Vector((math.cos(q * TAU * 1.5) * 0.042, math.sin(q * TAU * 1.5) * 0.042, 0.04 + 0.22 * q)) for q in [i / 13 for i in range(14)]]
    stalk(sh, pts, [0.006 + 0.008 * (i / 13) for i in range(14)], 6, DRAGON, lambda s: 0.7 + 0.3 * s)
    head = pts[-1] + Vector((pts[-1].x, pts[-1].y, 0)).normalized() * 0.035 + UP * 0.02
    stalk(sh, [pts[-1], head], [0.014, 0.016], 6, DRAGON, lambda s: 0.7 + 0.3 * s)
    ball(sh, DRAGON, head, 0.032, sides=8, rows=4, squash=0.9, shade=lambda s: 0.75 + 0.25 * s)
    for sx in (-1, 1):
        side = Vector((-pts[-1].y, pts[-1].x, 0)).normalized() * sx
        stalk(sh, [head + side * 0.012 + UP * 0.012, head + side * 0.02 + UP * 0.035], [0.005, 0.002], 4, POST, lambda s: 0.8)
    finish("crop_dragon_fruit", sh, mat, budget=2000)


def moon_cake_blossom():
    k.empty_scene()
    rng = random.Random(7401)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2A6A2E"), rgb("#5A9E44"), rgb("#A6D480"), rgb("#346E34"), 7402,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_dots(img, 256, 256, 256, 256, rgb("#C8862A"), rgb("#F0C86A"), rgb("#9A5E1C"), 7403, per=6, rows=6, size=0.32)
    paint_band(img, 256, 0, 256, 256, rgb("#4A3426"), rgb("#6E5240"), 7404, mottle=0.1, streaks=0.3)
    mat = shaded_material("moon_cake_blossom_own", make_image("moon_cake_blossom_pic", img), clip=True)
    LEAF, BLOOM, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_moon_cake_blossom")
    c = Vector((0, 0, 0.37))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.017, 0.014, 0.011])
    R = 0.15
    for i in range(88):
        z = 1 - 2 * (i + 0.5) / 88
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.07, 0.085)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.04), 2, 2, LEAF,
             shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.3, 0.7)))
    # (the blooms: flat round discs like moon cakes, facing out and up all over the crown)
    for i in range(11):
        z = 0.75 - 1.2 * (i + 0.5) / 11
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + 0.7
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        ball(sh, BLOOM, c + D * (R * 1.05), 0.036, sides=8, rows=3, squash=0.45, shade=lambda s: 0.7 + 0.3 * s)
    finish("crop_moon_cake_blossom", sh, mat, budget=2000)


mandarins()
plum_blossom()
dragon_fruit()
moon_cake_blossom()
