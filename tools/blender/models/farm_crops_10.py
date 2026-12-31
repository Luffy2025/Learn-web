"""The Farm's grade 6 crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stages 7d and 7e"): levels 71 to 85. A Model
Script: see docs/BLENDER.md. As models/farm_crops_9.py (now gone: its crops are farm_g5_*.py's; its helpers copied: a model script can't be imported): the ripe
plant only (the farm's one shared mound goes under it), its foot at the soil (z = 0), one material and one mesh of its
own; the trees each their own outline, crowns at most 0.65 m across, fruit where the farm's 42 degree slant sees it.

Each crop's reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size,
beside its look-alikes on the field):

  crop_coconut     Coconut (0.75 m: tall by nature, capped): a curved, ringed palm trunk, long feathery fronds arching
                   out of its top, a cluster of round green coconuts at the crown's front. (Not the papaya's straight
                   trunk and split leaves, nor the dragon fruit tree.)
  crop_peonies     Peonies (0.45 m): a round bush of deep-cut leaves with huge ruffled pink and cream flowers, a few
                   round buds. (Not the roses: bigger, rounder, ruffled flowers, no canes.)
  crop_papaya      Papaya (0.7 m): a straight slim pale trunk, a few huge deeply split leaves on long stalks at its top, a
                   ring of green-orange papayas round the trunk's top. (Not the coconut, the figs' lobes or taro.)
  crop_macadamia   Macadamia (0.6 m): a dense tree of long holly-edged dark leaves, round green husked nuts in hanging
                   strings at its front, one split showing the brown nut. (Not the mandarins' orange balls.)
  crop_lychee      Lychee (0.6 m): a broad flat dome of glossy pointed leaves, bunches of bumpy rose-red lychees hanging
                   at its front, one peeled white. (Not the cherries' pairs on a lollipop, nor the pomegranate.)
  crop_tea         Tea (0.4 m): a clipped, flat-topped bush of small glossy dark leaves, bright pale new tips across its
                   top. (Not the other bushes: flat-topped, the pale tips.)
  crop_bamboo      Bamboo shoots (0.5 m): a few tall thin jointed green canes with narrow leaf sprays near their tops,
                   fat brown-sheathed shoots coming up at the front. (Not the asparagus or sugar cane.)
  crop_artichoke   Artichoke (0.5 m): a fountain of big silvery jagged leaves, green globe heads on stout stems, one
                   opening purple. (Not the cabbage: the silver jagged leaves, the globes on stems.)
  crop_lotus       Lotus (0.45 m): a small round glazed blue water bowl, big round green pads on the water and over the
                   rim, one pink lotus flower and a seed pod on tall stems. (Not the lilies or orchids: the bowl, pads.)

Build them:  tools\\blender\\make-model.ps1 farm_crops_10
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
# Coconut: a curved ringed trunk, arching fronds, green nuts at the front

def coconut():
    k.empty_scene()
    rng = random.Random(1001)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A2A"), rgb("#5E9A3E"), rgb("#B4D888"), rgb("#3A7230"), 1003,
               veins=14, vein_slope=1.6, rib=0.05, rim_w=0.03, vein_w=0.012, mottle=0.06)
    paint_band(img, 256, 0, 256, 256, rgb("#6E5A40"), rgb("#A08A68"), 1004, mottle=0.1, streaks=0.6)
    paint_shine(img, 256, 256, 256, 256, rgb("#4E8A2E"), rgb("#8CBC4A"), rgb("#E8F4C8"), 1005, at=(0.35, 0.7), size=0.16)
    mat = shaded_material("coconut_own", make_image("coconut_pic", img), clip=True)
    FROND, BARK, NUT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_coconut")
    top = Vector((0.05, 0.03, 0.6))
    pts = [Vector((0, 0, -0.02)), Vector((0.03, 0.01, 0.2)), Vector((0.05, 0.02, 0.42)), top]
    stalk(sh, pts, [0.03, 0.026, 0.022, 0.02], 7, BARK, lambda s: 0.65 + 0.35 * s)
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.15, 0.15)
        L = rng.uniform(0.3, 0.34)
        leaf(sh, a, [(0.0, 0.0), (L * 0.4, L * 0.16), (L * 0.75, -L * 0.1), (L, -L * 0.42)], strap(0.07), 5, 2, FROND, shade_leaf(0.5),
             cup=0.35, flare=0.1, round_tip=0.1, twist=rng.uniform(-0.2, 0.2), phase=i, base=tuple(top + UP * 0.02))
    for i in range(5):
        a = -math.pi / 2 + (i - 2) * 0.45
        D = Vector((math.cos(a), math.sin(a), 0))
        ball(sh, NUT, top + D * 0.05 - UP * (0.03 + 0.02 * (i % 2)), 0.04, sides=8, rows=5, squash=1.1, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_coconut", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Peonies: a round bush of deep-cut leaves, huge ruffled flowers

def peonies():
    k.empty_scene()
    rng = random.Random(1011)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5E2A"), rgb("#5A8A40"), rgb("#A8C888"), rgb("#3A6A32"), 1013,
               veins=4, vein_slope=0.9, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_shine(img, 256, 0, 256, 256, rgb("#E46A92"), rgb("#FFC4D6"), rgb("#FFF0F4"), 1014, at=(0.45, 0.6), size=0.35)
    paint_shine(img, 256, 256, 256, 256, rgb("#F0D8C8"), rgb("#FFF6EC"), rgb("#FFFFFF"), 1015, at=(0.45, 0.6), size=0.35)
    mat = shaded_material("peony_own", make_image("peony_pic", img), clip=True)
    LEAF, PINK, CREAM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_peonies")
    for i in range(10):
        a = TAU * i / 10 + rng.uniform(-0.2, 0.2)
        leaf_spray(sh, rng, LEAF, Vector((0, 0, 0.06 + 0.12 * (i % 3) / 2)), a, 3, 0.13, 0.05, rise=(0.05, 0.4), shade=0.5, spread=0.6)
    # (the flowers: big ruffled rounds, petal layers round a lifted middle; pink and cream)
    for i, (x, y, z, col) in enumerate(((0.0, -0.05, 0.36, PINK), (0.1, 0.04, 0.33, CREAM), (-0.1, 0.05, 0.32, PINK), (0.04, 0.1, 0.38, PINK))):
        at = Vector((x, y, z))
        stalk(sh, [Vector((x * 0.3, y * 0.3, 0.02)), at - UP * 0.03], [0.006, 0.005], 4, LEAF, lambda s: 0.6)
        ball(sh, col, at, 0.065, sides=10, rows=5, squash=0.7, shade=lambda s: 0.7 + 0.3 * s,
             wobble=lambda th, s, p=i: (1.0 + 0.12 * math.cos(7 * th + p) * math.sin(math.pi * s), 0.0))
        ball(sh, col, at + UP * 0.03, 0.035, sides=8, rows=4, squash=0.8, shade=lambda s: 0.8 + 0.2 * s)
    for x, y in ((-0.06, -0.1), (0.12, -0.04)):
        ball(sh, LEAF, Vector((x, y, 0.3)), 0.022, sides=6, rows=4, shade=lambda s: 0.7 + 0.3 * s)
    finish("crop_peonies", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Papaya: a straight slim pale trunk, huge split leaves, a ring of fruit at its top

def papaya():
    k.empty_scene()
    rng = random.Random(1021)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A26"), rgb("#62A040"), rgb("#B8DC90"), rgb("#3A7430"), 1023,
               veins=7, vein_slope=1.2, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.06)
    paint_band(img, 256, 0, 256, 256, rgb("#A89A7A"), rgb("#D2C6A4"), 1024, mottle=0.1, streaks=0.3)
    blush(img, 256, 256, 256, 256, rgb("#6E9A2E"), rgb("#B8C844"), rgb("#F09030"), rgb("#FFF6D8"), 1025, at=(0.35, 0.65), size=0.3, strength=0.7)
    mat = shaded_material("papaya_own", make_image("papaya_pic", img), clip=True)
    LEAF, BARK, FRUIT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_papaya")
    top = Vector((0, 0, 0.56))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.3)), top], [0.024, 0.02, 0.017], 7, BARK, lambda s: 0.7 + 0.3 * s)
    for i in range(7):
        a = TAU * i / 7 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        end = top + D * 0.14 + UP * rng.uniform(0.04, 0.1)
        stalk(sh, [top, end], [0.006, 0.004], 4, BARK, lambda s: 0.8)
        L = rng.uniform(0.14, 0.17)
        leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.05), (L, -L * 0.2)], lobed(L * 0.9), 4, 4, LEAF, shade_leaf(0.5),
             cup=0.2, flare=0.1, ruffle=0.006, waves=3.0, round_tip=0.3, twist=rng.uniform(-0.2, 0.2), phase=i, base=tuple(end))
    for i in range(6):
        a = TAU * i / 6 - math.pi / 2 + 0.3
        D = Vector((math.cos(a), math.sin(a), 0))
        ball(sh, FRUIT, top + D * 0.035 - UP * (0.06 + 0.03 * (i % 2)), 0.032, sides=8, rows=5, squash=1.45, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_papaya", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Macadamia: a dense tree of dark holly-edged leaves, strings of green nuts

def macadamia():
    k.empty_scene()
    rng = random.Random(1031)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#16381C"), rgb("#2E5A2E"), rgb("#7AA06E"), rgb("#1E4422"), 1033,
               veins=5, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 128, rgb("#5E8A36"), rgb("#9CC060"), rgb("#E4F2C0"), 1034, at=(0.35, 0.7), size=0.18)
    paint_band(img, 256, 384, 256, 128, rgb("#122E16"), rgb("#244A26"), 1037, mottle=0.2, streaks=0.1)
    paint_band(img, 256, 0, 256, 128, rgb("#5A4232"), rgb("#7E644E"), 1035, mottle=0.1, streaks=0.3)
    paint_shine(img, 256, 128, 256, 128, rgb("#7A4E2A"), rgb("#B07A46"), rgb("#F0D2A8"), 1036, at=(0.4, 0.6), size=0.2)
    mat = shaded_material("macadamia_own", make_image("macadamia_pic", img), clip=True)
    LEAF, NUT, BARK, SHELL, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5), (0.5, 0.75, 1.0, 1.0)
    sh = Sheet("crop_macadamia")
    c = Vector((0, 0, 0.4))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.02, 0.016, 0.013])
    R = 0.17
    ball(sh, CORE, c, R * 0.7, sides=10, rows=6, squash=0.85, shade=lambda s: 0.5 + 0.5 * s)  # (a dark leafy body: never see-through)
    for i in range(100):
        z = 1 - 2 * (i + 0.5) / 100
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z * 0.85))
        L = rng.uniform(0.085, 0.1)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.3 * z)), (L, L * (0.05 + 0.4 * z))], strap(0.026), 3, 2, LEAF,
             shade_leaf(0.45), cup=0.2, flare=0.1, ruffle=0.004, waves=4.0, round_tip=0.3, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.45, 0.75)))
    # (strings of round green nuts hanging at the front; one split, the brown nut showing)
    for j, a in enumerate((-math.pi / 2 - 0.6, -math.pi / 2, -math.pi / 2 + 0.6)):
        D = Vector((math.cos(a), math.sin(a), 0))
        hang = c + D * R * 0.95 - UP * 0.02
        stalk(sh, [hang, hang - UP * 0.1], [0.002, 0.002], 3, BARK, lambda s: 0.7)
        for k_ in range(3):
            at = hang - UP * (0.03 + 0.035 * k_) + D * 0.015
            if j == 1 and k_ == 2:
                ball(sh, SHELL, at, 0.02, sides=8, rows=5, shade=lambda s: 0.7 + 0.3 * s)
                continue
            ball(sh, NUT, at, 0.022, sides=8, rows=5, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_macadamia", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Lychee: a broad flat dome, bunches of bumpy red fruit, one peeled

def lychee():
    k.empty_scene()
    rng = random.Random(1041)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E4E22"), rgb("#3E7A36"), rgb("#94C078"), rgb("#2A5A2A"), 1043,
               veins=5, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_dots(img, 256, 256, 256, 128, rgb("#B8283E"), rgb("#E85A6A"), rgb("#7A1424"), 1044, per=8, rows=8, size=0.38)
    paint_band(img, 256, 384, 256, 128, rgb("#1A421E"), rgb("#2E5E2E"), 1047, mottle=0.2, streaks=0.1)
    paint_shine(img, 256, 128, 256, 128, rgb("#E8E2D2"), rgb("#FFFFF6"), rgb("#FFFFFF"), 1045, at=(0.4, 0.6), size=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#5A4232"), rgb("#7E644E"), 1046, mottle=0.1, streaks=0.3)
    mat = shaded_material("lychee_own", make_image("lychee_pic", img), clip=True)
    LEAF, FRUIT, PEEL, BARK, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25), (0.5, 0.75, 1.0, 1.0)
    sh = Sheet("crop_lychee")
    c = Vector((0, 0, 0.42))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.02, 0.016, 0.013])
    R = 0.21
    ball(sh, CORE, c + UP * 0.02, R * 0.72, sides=12, rows=5, squash=0.45, shade=lambda s: 0.5 + 0.5 * s)  # (the dome's dark body)
    for i in range(100):
        z = 1 - (i + 0.5) / 100  # (the dome's top half only: broad and flat)
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z * 0.5))
        L = rng.uniform(0.08, 0.095)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.25 * z)), (L, L * (0.0 + 0.35 * z))], oval(0.032), 2, 2, LEAF,
             shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.5, 0.8)))
    for j, a in enumerate((-math.pi / 2 - 0.7, -math.pi / 2, -math.pi / 2 + 0.7, 0.3)):
        D = Vector((math.cos(a), math.sin(a), 0))
        hang = c + D * R * 0.9
        for k_ in range(4):
            at = hang + Vector((rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), -0.04 - 0.02 * (k_ % 2)))
            ball(sh, PEEL if (j == 1 and k_ == 0) else FRUIT, at, 0.022, sides=7, rows=4, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_lychee", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Tea: a clipped flat-topped bush, pale new tips on top

def tea():
    k.empty_scene()
    rng = random.Random(1051)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#16401E"), rgb("#2E6A2E"), rgb("#82B070"), rgb("#1E4A24"), 1053,
               veins=4, vein_slope=0.9, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_leaf(img, 256, 0, 256, 256, rgb("#7AB040"), rgb("#B8E070"), rgb("#E8F8C0"), rgb("#8AC048"), 1054,
               veins=4, vein_slope=0.9, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_band(img, 256, 256, 256, 256, rgb("#12341A"), rgb("#22502A"), 1055, mottle=0.25, streaks=0.1)
    mat = shaded_material("tea_own", make_image("tea_pic", img), clip=True)
    LEAF, TIP, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_tea")
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.12))], [0.016, 0.014], 5, CORE, lambda s: 0.5)
    # (the clipped bush's body: a flat-topped dark dome, leaves all over it)
    prof = [(0.0, 0.08), (0.17, 0.08), (0.21, 0.16), (0.2, 0.3), (0.15, 0.35), (0.0, 0.355)]
    lathe_grid(sh, prof, 14, CORE, lambda s: 0.5 + 0.5 * s, at=(0, 0, 0.0))
    # (a flattened dome of small leaves: wide, its top flat at 0.36 m)
    for i in range(120):
        z = 1 - (i + 0.5) / 120
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), 0))
        at = Vector((0, 0, 0.1)) + D * 0.2 + UP * (0.25 * z)
        L = rng.uniform(0.055, 0.065)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * 0.2), (L, L * 0.15)], oval(0.026), 2, 2, LEAF,
             shade_leaf(0.45), cup=0.25, flare=0.1, round_tip=0.5, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(at))
    for i in range(16):
        a = i * 2.39996
        r = 0.16 * math.sqrt((i + 0.5) / 16)
        at = Vector((r * math.cos(a), r * math.sin(a), 0.35))
        leaf_spray(sh, rng, TIP, at, rng.uniform(0, TAU), 2, 0.045, 0.02, rise=(0.4, 0.8), shade=0.8, spread=1.2)
    finish("crop_tea", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Bamboo shoots: thin jointed canes, leaf sprays, fat sheathed shoots at the front

def bamboo():
    k.empty_scene()
    rng = random.Random(1061)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E7A2E"), rgb("#76AE48"), rgb("#C0E090"), rgb("#4E8A36"), 1063,
               veins=3, vein_slope=0.4, rib=0.06, rim_w=0.03, vein_w=0.012, mottle=0.05)
    paint_band(img, 256, 0, 256, 256, rgb("#5E8A30"), rgb("#9CC456"), 1064, mottle=0.05, streaks=0.2)
    paint_band(img, 256, 256, 256, 256, rgb("#6A4A2C"), rgb("#B08A5A"), 1065, mottle=0.2, streaks=0.5)
    mat = shaded_material("bamboo_own", make_image("bamboo_pic", img), clip=True)
    LEAF, CANE, SHEATH = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_bamboo")
    for i, (x, y, h) in enumerate(((-0.05, 0.05, 0.5), (0.04, 0.07, 0.46), (0.0, 0.11, 0.42), (-0.09, 0.12, 0.38))):
        base = Vector((x, y, -0.02))
        lean = Vector((x * 0.6, y * 0.3, 0))
        # (a jointed cane: short segments, a little ring at each joint)
        pts = [base + lean * (z / h) + UP * z for z in (0.0, h * 0.25, h * 0.5, h * 0.75, h)]
        stalk(sh, pts, [0.012, 0.011, 0.011, 0.01, 0.008], 5, CANE, lambda s: 0.7 + 0.3 * s)
        for z in (h * 0.25, h * 0.5, h * 0.75):
            ball(sh, CANE, base + lean * (z / h) + UP * z, 0.014, sides=6, rows=2, squash=0.3, shade=lambda s: 0.6)
        for t in (0.75, 1.0):
            leaf_spray(sh, rng, LEAF, base + lean * t + UP * (h * t), rng.uniform(0, TAU), 3, 0.1, 0.016, rise=(-0.2, 0.3), shade=0.55, spread=0.8)
    # (the shoots: fat brown-sheathed cones coming up at the front)
    for x, y, hh in ((-0.08, -0.1, 0.13), (0.05, -0.12, 0.1), (0.12, -0.04, 0.08)):
        prof = [(0.0, 0.0), (0.035, 0.0), (0.032, hh * 0.4), (0.018, hh * 0.8), (0.0, hh)]
        lathe_grid(sh, prof, 8, SHEATH, lambda s: 0.6 + 0.4 * s, at=(x, y, -0.01))
    finish("crop_bamboo", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Artichoke: a fountain of silvery jagged leaves, green globes on stems, one opening purple

def artichoke():
    k.empty_scene()
    rng = random.Random(1071)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#5A7A62"), rgb("#8EAE96"), rgb("#D0E2D4"), rgb("#6A8A72"), 1073,
               veins=6, vein_slope=1.0, rib=0.07, rim_w=0.04, vein_w=0.014, mottle=0.08, frill=1)
    paint_dots(img, 256, 256, 256, 256, rgb("#4E7A3A"), rgb("#8EB46A"), rgb("#2E5226"), 1074, per=8, rows=9, size=0.45)
    paint_band(img, 256, 128, 256, 128, rgb("#7A3A9E"), rgb("#B468D8"), 1075, mottle=0.1, streaks=0.5)
    paint_band(img, 256, 0, 256, 128, rgb("#5A7A4A"), rgb("#7E9E6A"), 1076, mottle=0.05, streaks=0.2)
    mat = shaded_material("artichoke_own", make_image("artichoke_pic", img), clip=True)
    LEAF, GLOBE, THISTLE, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_artichoke")
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(0.22, 0.26)
        leaf(sh, a, [(0.0, 0.0), (L * 0.45, L * 0.45), (L, L * 0.05)], lobed(0.07), 4, 3, LEAF, shade_leaf(0.55),
             cup=0.3, flare=0.1, ruffle=0.008, waves=4.0, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, 0.03))
    for i, (x, y, h, purple) in enumerate(((0.0, -0.03, 0.46, False), (-0.09, 0.05, 0.38, False), (0.1, 0.04, 0.4, True))):
        top = Vector((x, y, h))
        stalk(sh, [Vector((x * 0.3, y * 0.3, 0.02)), top - UP * 0.04], [0.012, 0.01], 5, STEM, lambda s: 0.7 + 0.3 * s)
        ball(sh, GLOBE, top, 0.045, sides=9, rows=5, squash=1.05, shade=lambda s: 0.6 + 0.4 * s,
             wobble=lambda th, s, p=i: (1.0 + 0.08 * math.cos(9 * th + p) * math.sin(math.pi * s), 0.0))
        if purple:
            prof = [(0.0, 0.0), (0.03, 0.0), (0.04, 0.03), (0.0, 0.035)]
            lathe_grid(sh, prof, 9, THISTLE, lambda s: 0.8 + 0.2 * s, at=(x, y, h + 0.03))
    finish("crop_artichoke", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Lotus: a glazed water bowl, round pads, a pink flower and a seed pod

def lotus():
    k.empty_scene()
    rng = random.Random(1081)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 256, rgb("#2E6A2E"), rgb("#5A9A44"), rgb("#A8D48A"), rgb("#3A7434"), 1083,
               veins=12, vein_slope=0.0, rib=0.03, rim_w=0.03, vein_w=0.01, mottle=0.05)
    paint_shine(img, 0, 256, 256, 256, rgb("#E86A9A"), rgb("#FFC8DC"), rgb("#FFF4F8"), 1084, at=(0.5, 0.7), size=0.3)
    paint_shine(img, 256, 0, 256, 256, rgb("#2A5E8A"), rgb("#5A9AC8"), rgb("#E8F4FF"), 1085, at=(0.3, 0.7), size=0.2)
    paint_band(img, 256, 256, 256, 128, rgb("#3A6A8A"), rgb("#6EA0C0"), 1086, mottle=0.05, streaks=0.1)
    paint_dots(img, 256, 384, 256, 128, rgb("#7AA048"), rgb("#B4D070"), rgb("#4E6A2A"), 1087, per=6, rows=3, size=0.3)
    mat = shaded_material("lotus_own", make_image("lotus_pic", img), clip=True)
    PAD, PETAL, BOWL, WATER, POD = (0.0, 0.0, 0.5, 0.5), (0.0, 0.5, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
    sh = Sheet("crop_lotus")
    # (the bowl: a low round glazed bowl standing on the mound, water near its rim)
    prof = [(0.0, 0.0), (0.12, 0.0), (0.17, 0.05), (0.18, 0.11), (0.165, 0.11), (0.155, 0.06), (0.0, 0.06)]
    lathe_grid(sh, prof, 16, BOWL, lambda s: 0.6 + 0.4 * s, at=(0, 0, 0.0))
    lathe_grid(sh, [(0.0, 0.0), (0.158, 0.0), (0.0, 0.0005)], 16, WATER, lambda s: 0.95, at=(0, 0, 0.095))
    # (round pads flat on the water and one over the rim)
    for i, (x, y, r, z) in enumerate(((-0.06, 0.05, 0.1, 0.1), (0.07, 0.04, 0.09, 0.1), (-0.03, -0.08, 0.08, 0.1), (0.17, -0.06, 0.09, 0.12), (-0.16, -0.02, 0.08, 0.13))):
        a = rng.uniform(0, TAU)
        leaf(sh, a, [(0.0, 0.0), (r * 0.5, 0.004), (r, 0.0)], lambda s, rr=r: 0.003 + rr * math.sin(math.pi * min(1.0, 0.02 + s * 0.98)) ** 0.5, 3, 3, PAD,
             shade_leaf(0.7), cup=0.05, flare=0.0, round_tip=1.0, twist=0.0, phase=i, base=(x - math.cos(a) * r * 0.5, y - math.sin(a) * r * 0.5, z))
    # (the flower: pointed pink petals in a cup on a tall stem; a green seed pod beside it)
    fl = Vector((0.02, 0.0, 0.42))
    stalk(sh, [Vector((0.02, 0.0, 0.09)), fl - UP * 0.02], [0.005, 0.004], 4, PAD, lambda s: 0.6)
    for ring, (n, L, rise) in enumerate(((7, 0.07, 0.75), (5, 0.06, 1.0))):
        for j in range(n):
            a = TAU * j / n + ring * 0.4
            leaf(sh, a, [(0.0, 0.0), (L * 0.4, L * rise * 0.5), (L * 0.6, L * rise)], oval(0.035), 2, 2, PETAL, shade_leaf(0.75),
                 cup=0.4, flare=0.0, round_tip=0.1, twist=0.0, phase=j, base=tuple(fl))
    pod = Vector((-0.07, 0.02, 0.36))
    stalk(sh, [Vector((-0.06, 0.02, 0.09)), pod - UP * 0.02], [0.004, 0.004], 4, PAD, lambda s: 0.6)
    prof = [(0.0, -0.02), (0.015, -0.02), (0.03, 0.01), (0.0, 0.012)]
    lathe_grid(sh, prof, 8, POD, lambda s: 0.7 + 0.3 * s, at=tuple(pod))
    finish("crop_lotus", sh, mat, budget=2000)


coconut()
peonies()
papaya()
macadamia()
lychee()
tea()
bamboo()
artichoke()
lotus()
