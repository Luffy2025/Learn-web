"""The Farm's grade 5 crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6d"): levels 56 to 70. A Model
Script: see docs/BLENDER.md. As models/farm_crops_7.py (now gone) and _8.py: the ripe plant only (no mound: the farm's one shared
mound goes under it), its foot at the soil (z = 0), one material and one mesh of its own, crop_kit.py's helpers (and
farm_crops_7.py's few painters, copied here: a model script can't be imported); the young and growing crops are it
smaller (the farm's SIZE). Five are young fruit trees, so each has its own outline (the stage's review): peach an open
vase, cherries a round lollipop, pomegranate a many-stemmed shrub, fig low and wide, mango an umbrella; crowns at most
0.65 m across; fruit on the crown's outer side, never under it (hidden at the farm's 42 degree slant), drawn larger than
life where a real one would be under 2 px at a plot's picture size.

Each crop's reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size,
beside its look-alikes on the field):

  crop_ginger       Ginger (about 0.55 m): a few separate reed-like canes, narrow leaves in ladder rows down each, and a
                    pale knobbly tan rhizome above the mound's surface at the front.
                    (Not the sugar cane, corn, rice or flax: few canes, ladder leaves, the rhizome.)
  crop_peaches      Peaches (about 0.7 m): an open vase of thin branches, long narrow light-green leaves, round peaches
                    with a pink-red blush on yellow-orange. (Not the avocado: open, light, blush-pink fruit.)
  crop_pomegranate  Pomegranate (about 0.6 m): a shrub of several stems (no single trunk), small glossy dark leaves, big
                    red pomegranates with a large crown, a few red-orange flowers. (Red fruit with crowns.)
  crop_figs         Figs (about 0.55 m): a low, wide, open tree, few branches, a few huge bright-green lobed leaves,
                    violet-green pear-shaped figs. (Not the avocado's near-black fruit: the big lobed leaves.)
  crop_kiwi         Kiwi fruit (about 0.6 m): a vine on one post with a T-bar (not the passion fruit's two posts), round
                    leaves along the bar, big brown fuzzy kiwis in a row along it, one cut in half (green flesh, a ring
                    of black seeds). (Not the passion fruit, beans or peas.)
  crop_cherries     Cherries (about 0.6 m): a round lollipop crown of mid-green leaves on a bare trunk, big bright red
                    cherries in pairs round its rim. (Not the pomegranate: one trunk, a round crown, paired fruit.)
  crop_orchids      Orchids (about 0.4 m): a few broad flat leaves at the base, two arching sprays of magenta-pink moth
                    orchid flowers. (Not the tulips, lilies, roses, cotton or bluebells: arching sprays, magenta.)
  crop_taro         Taro (about 0.5 m): three or four very big arrowhead-shaped leaves, drooping, on tall purple-black
                    stalks. (Not wasabi's small round leaves, nor the cabbage or lettuce: huge arrowheads on stalks.)
  crop_mango        Mango (about 0.75 m): a broad umbrella crown of long dark leaves with bronze-pink tufts of new
                    leaves, big green-yellow mangoes with a red cheek in bunches round its rim.
                    (Not the avocado, the lantern tree or the peaches: the umbrella, the bronze tufts, the fruit.)

Materials (each name one model's): ginger_own, peach_own, pomegranate_own, fig_own, kiwi_own, cherry_own, orchid_own,
taro_own, mango_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_9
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
# Ginger

def ginger():
    k.empty_scene()
    rng = random.Random(901)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A2E"), rgb("#6AA84A"), rgb("#B4D890"), rgb("#3E7A34"), 903,
               veins=4, vein_slope=0.6, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    paint_band(img, 256, 256, 256, 256, rgb("#C8A070"), rgb("#EAD2A4"), 904, mottle=0.18, streaks=0.2)
    paint_band(img, 256, 0, 256, 256, rgb("#5E8A3A"), rgb("#9CC070"), 905, mottle=0.06, streaks=0.3)
    mat = shaded_material("ginger_own", make_image("ginger_pic", img), clip=True)
    LEAF, ROOT, CANE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_ginger")
    # (a few canes, apart: each its ladder of narrow leaves, alternate sides, angled up and out)
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.05
        h = rng.uniform(0.44, 0.55)
        tip = foot + D * 0.05 + UP * h
        stalk(sh, [foot, foot.lerp(tip, 0.5), tip], [0.007, 0.006, 0.004], 5, CANE, lambda s: 0.75 + 0.25 * s)
        side = a + math.pi / 2
        for j in range(6):
            t = 0.3 + 0.12 * j
            at = foot.lerp(tip, min(1.0, t))
            la = side + (math.pi if j % 2 else 0) + rng.uniform(-0.2, 0.2)
            L = 0.14 - 0.012 * j
            leaf(sh, la, [(0.0, 0.0), (L * 0.5, L * 0.12), (L, L * 0.02)], strap(0.022), 3, 2, LEAF, shade_leaf(0.55),
                 cup=0.3, flare=0.05, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i + j, base=tuple(at))
    # (the rhizome: pale knobbly fingers above the mound's surface, at the front (toward the camera's -y))
    for i, (x, y, r) in enumerate(((0.0, -0.1, 0.034), (0.05, -0.12, 0.028), (-0.05, -0.12, 0.028), (0.02, -0.16, 0.022), (-0.03, -0.16, 0.02))):
        ball(sh, ROOT, Vector((x, y, 0.035)), r, sides=7, rows=4, squash=0.75, shade=lambda s: 0.7 + 0.3 * s,
             wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.14 * math.sin(3 * th + p) * math.sin(math.pi * s), 0.0))
    finish("crop_ginger", sh, mat)


# ---------------------------------------------------------------------------
# Peaches: an open vase

def peaches():
    k.empty_scene()
    rng = random.Random(911)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4A8A3A"), rgb("#8CC860"), rgb("#D2EAA0"), rgb("#5E9A44"), 913,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    blush(img, 256, 256, 256, 256, rgb("#F0A040"), rgb("#FFD27A"), rgb("#E04A50"), rgb("#FFF0E0"), 914)
    paint_band(img, 256, 0, 256, 256, rgb("#5A3E2E"), rgb("#8A6A52"), 915, mottle=0.1, streaks=0.3)
    mat = shaded_material("peach_own", make_image("peach_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_peaches")
    fork = Vector((0, 0, 0.26))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), fork, [0.02, 0.016, 0.013])
    # (five branches up and out in a vase, showing: their leaves near the ends, the middle open)
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        tip = fork + D * 0.22 + UP * rng.uniform(0.36, 0.42)
        stalk(sh, [fork, fork + D * 0.08 + UP * 0.16, tip], [0.01, 0.007, 0.004], 5, BARK, lambda s: 0.7 + 0.3 * s)
        for t in (0.45, 0.62, 0.8, 1.0):
            leaf_spray(sh, rng, LEAF, fork.lerp(tip, t), a + rng.uniform(-0.4, 0.4), 5, 0.11, 0.024, rise=(-0.2, 0.55), shade=0.55, spread=0.75)
        # (two peaches on the branch's outer side)
        for t in (0.72, 0.9):
            at = fork.lerp(tip, t) + D * 0.05 - UP * 0.02
            ball(sh, FRUIT, at, 0.042, sides=9, rows=5, squash=0.95, shade=lambda s: 0.62 + 0.38 * s)
    finish("crop_peaches", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Pomegranate: a many-stemmed shrub

def pomegranate():
    k.empty_scene()
    rng = random.Random(921)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E4A22"), rgb("#3E7A34"), rgb("#8CB878"), rgb("#28562A"), 923,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.08)
    paint_shine(img, 256, 256, 256, 256, rgb("#8A1A1E"), rgb("#D8403A"), rgb("#FFD8C8"), 924, at=(0.3, 0.66), size=0.15)
    paint_band(img, 256, 128, 256, 128, rgb("#4E3828"), rgb("#7E6048"), 925, mottle=0.1, streaks=0.3)
    paint_band(img, 256, 0, 256, 128, rgb("#E0501E"), rgb("#FF8A3A"), 926, mottle=0.05)
    mat = shaded_material("pomegranate_own", make_image("pomegranate_pic", img), clip=True)
    LEAF, FRUIT, BARK, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_pomegranate")
    # (four stems from the ground, no single trunk, dense small dark leaves up each)
    tips = []
    for i in range(4):
        a = TAU * i / 4 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.03 + Vector((0, 0, -0.02))
        tip = foot + D * 0.17 + UP * rng.uniform(0.5, 0.58)
        stalk(sh, [foot, foot + D * 0.04 + UP * 0.25, tip], [0.011, 0.008, 0.004], 5, BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((tip, a, D))
        for t in (0.35, 0.5, 0.65, 0.8, 0.92, 1.0):
            leaf_spray(sh, rng, LEAF, foot.lerp(tip, t), a + rng.uniform(-0.8, 0.8), 6, 0.075, 0.024, rise=(-0.1, 0.6), shade=0.5, spread=1.0)
    # (big red fruit with a large crown, on the outside of the shrub; a few red-orange flowers)
    for i, (tip, a, D) in enumerate(tips):
        at = tip.lerp(Vector((0, 0, tip.z)), 0.1) + D * 0.07 - UP * 0.1
        ball(sh, FRUIT, at, 0.042, sides=9, rows=5, squash=0.95, shade=lambda s: 0.6 + 0.4 * s)
        crown = at + UP * 0.04
        for p in range(6):
            leaf(sh, p * TAU / 6, [(0.0, 0.0), (0.01, 0.014), (0.02, 0.024)], oval(0.01), 1, 2, FRUIT,
                 lambda s, a_: 0.55, cup=0.1, round_tip=0.2, base=tuple(crown))
        if i % 2 == 0:
            fl = tip + D * 0.03 - UP * 0.02
            for p in range(5):
                leaf(sh, p * TAU / 5, [(0.0, 0.0), (0.012, 0.006), (0.022, 0.0)], oval(0.012), 1, 2, FLOWER,
                     lambda s, a_: 0.95, cup=0.2, round_tip=0.8, base=tuple(fl))
    finish("crop_pomegranate", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Figs: low and wide, huge lobed leaves

def figs():
    k.empty_scene()
    rng = random.Random(931)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E8A2E"), rgb("#7CC24A"), rgb("#C8E890"), rgb("#4E9A38"), 933,
               veins=5, vein_slope=0.7, rib=0.06, rim_w=0.04, vein_w=0.014, mottle=0.06, cut=0.2, frill=3)
    paint_shine(img, 256, 256, 256, 256, rgb("#6A2E7E"), rgb("#9A7AA8"), rgb("#F0E8F4"), 934, at=(0.3, 0.7), size=0.16)
    paint_band(img, 256, 0, 256, 256, rgb("#6E6052"), rgb("#9A8A78"), 935, mottle=0.08, streaks=0.2)
    mat = shaded_material("fig_own", make_image("fig_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_figs")
    fork = Vector((0, 0, 0.22))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), fork, [0.024, 0.02, 0.017])
    # (three branches out nearly level, a few huge lobed leaves at their ends, figs along them)
    for i in range(3):
        a = TAU * i / 3 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        tip = fork + D * 0.17 + UP * rng.uniform(0.2, 0.26)
        stalk(sh, [fork, fork + D * 0.1 + UP * 0.06, tip], [0.013, 0.01, 0.007], 5, BARK, lambda s: 0.7 + 0.3 * s)
        for j in range(5):
            la = a + (j - 2) * 0.75 + rng.uniform(-0.2, 0.2)
            L = rng.uniform(0.15, 0.18)
            r = rng.uniform(0.05, 0.4)
            leaf(sh, la, [(0.0, 0.0), (L * 0.5, L * r * 0.7), (L, L * r * 0.3)], lobed(L * 0.9), 4, 3, LEAF, shade_leaf(0.55),
                 cup=0.15, flare=0.05, ruffle=0.01, waves=3.0, round_tip=0.6, twist=rng.uniform(-0.2, 0.2), phase=i + j, base=tuple(tip))
        # (the figs past the leaves, on the branch's outer side and at its tip: big enough to see)
        for k_, at in enumerate((tip + D * 0.07 - UP * 0.03, tip + D * 0.04 + Vector((-D.y, D.x, 0)) * 0.06 - UP * 0.05)):
            prof = [(0.0, -0.07), (0.03, -0.066), (0.046, -0.044), (0.04, -0.016), (0.022, 0.006), (0.009, 0.018), (0.0, 0.021)]
            lathe_grid(sh, prof, 7, FRUIT, lambda s: 0.6 + 0.4 * s, at=tuple(at))
    finish("crop_figs", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Kiwi fruit: one post and a T-bar

def kiwi():
    k.empty_scene()
    rng = random.Random(941)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A2A"), rgb("#64A048"), rgb("#B4D890"), rgb("#3E7A34"), 943,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.08)
    paint_band(img, 256, 256, 256, 128, rgb("#7A5A36"), rgb("#A8865A"), 944, mottle=0.25, streaks=0.1)
    # (the cut half: bright green flesh speckled with black seeds)
    paint_spots(img, 256, 384, 256, 128, rgb("#7AC040"), rgb("#B8E070"), rgb("#141414"), 946, per=14, rows=5, size=0.09)
    paint_band(img, 256, 0, 256, 256, rgb("#7A5A3A"), rgb("#A8825A"), 945, mottle=0.1, streaks=0.4)
    mat = shaded_material("kiwi_own", make_image("kiwi_pic", img), clip=True)
    LEAF, FRUIT, CUT, WOOD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_kiwi")
    # (one post and a T-bar across its top, the bar along x (seen side-on from the camera at -y))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.56))], [0.013, 0.012], 6, WOOD, lambda s: 0.75 + 0.25 * s)
    stalk(sh, [Vector((-0.2, 0, 0.53)), Vector((0.2, 0, 0.53))], [0.01, 0.01], 5, WOOD, lambda s: 0.8)
    # (the vine up the post and out along the bar, round leaves on top of it)
    vine = [Vector((0.02, 0.02, 0.0)), Vector((0.02, 0.02, 0.3)), Vector((0.0, 0.02, 0.56)), Vector((-0.18, 0.02, 0.56))]
    stalk(sh, vine, [0.005] * len(vine), 4, LEAF, lambda s: 0.7)
    for x in (-0.18, -0.11, -0.04, 0.04, 0.11, 0.18):
        for side in (1, -1):
            a = math.atan2(side * 0.8, rng.uniform(-0.6, 0.6))
            L = rng.uniform(0.085, 0.1)
            leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.12), (L, L * 0.02)], oval(L * 0.75), 3, 3, LEAF, shade_leaf(0.55),
                 cup=0.2, flare=0.1, round_tip=0.85, twist=rng.uniform(-0.3, 0.3), phase=int(x * 100), base=(x, 0, 0.555))
    for z in (0.15, 0.32, 0.45):
        leaf_spray(sh, rng, LEAF, Vector((0.02, 0.02, z)), rng.uniform(0, TAU), 2, 0.08, 0.034, rise=(0.0, 0.4), spread=2.5)
    # (big brown kiwis in a row along the bar's front side; one cut in half, its face to the front)
    for i, x in enumerate((-0.15, -0.075, 0.0, 0.075, 0.15)):
        at = Vector((x, -0.045, 0.47 - 0.01 * (i % 2)))
        stalk(sh, [Vector((x, -0.01, 0.53)), at + UP * 0.03], [0.002, 0.0018], 3, WOOD, lambda s: 0.7)
        if i == 3:
            # (the half: a flat lens facing -y, the cut face's green flesh)
            prof = [(0.0, -0.01), (0.03, -0.008), (0.036, 0.0), (0.03, 0.006), (0.0, 0.008)]
            lathe_grid(sh, prof, 10, CUT, lambda s: 0.9 + 0.1 * s, at=(x, -0.06, 0.47))
            sh.bm.verts.ensure_lookup_table()
            continue
        ball(sh, FRUIT, at, 0.032, sides=8, rows=5, squash=1.25, shade=lambda s: 0.62 + 0.38 * s)
    finish("crop_kiwi", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Cherries: a round lollipop on a bare trunk

def cherries():
    k.empty_scene()
    rng = random.Random(951)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A7A30"), rgb("#74B454"), rgb("#C2E096"), rgb("#4A8A3A"), 953,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.06, frill=2)
    paint_shine(img, 256, 256, 256, 256, rgb("#A0101E"), rgb("#F0303A"), rgb("#FFE0E0"), 954, at=(0.3, 0.7), size=0.18)
    paint_band(img, 256, 0, 256, 256, rgb("#5A3A2E"), rgb("#8A6250"), 955, mottle=0.1, streaks=0.3)
    mat = shaded_material("cherry_own", make_image("cherry_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_cherries")
    c = Vector((0, 0, 0.44))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.017, 0.014, 0.011])
    # (the round crown: leaves all over a ball about 0.24 m across round c)
    R = 0.14
    for i in range(56):
        z = 1 - 2 * (i + 0.5) / 56
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        at = c + D * R * 0.75
        L = rng.uniform(0.075, 0.09)
        out = math.atan2(D.y, D.x)
        leaf(sh, out, [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.04), 2, 2, LEAF,
             shade_leaf(0.55), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(at))
    # (the crown's top filled: leaves lying across it, so it's round from above, never a ring)
    for j in range(8):
        L = rng.uniform(0.08, 0.1)
        leaf(sh, TAU * j / 8 + rng.uniform(-0.2, 0.2), [(0.0, 0.0), (L * 0.5, L * 0.08), (L, L * 0.02)], oval(0.045), 2, 2, LEAF,
             shade_leaf(0.6), cup=0.25, round_tip=0.6, twist=rng.uniform(-0.3, 0.3), phase=j, base=tuple(c + UP * (R * 0.85)))
    # (pairs of big red cherries on stems round the crown's rim, hanging out past it)
    for i in range(7):
        a = TAU * i / 7 + 0.3
        D = Vector((math.cos(a), math.sin(a), 0))
        top = c + D * (R * 0.85) - UP * 0.01
        for side in (-1, 1):
            at = top + D * 0.03 + Vector((-D.y, D.x, 0)) * side * 0.018 - UP * 0.06
            stalk(sh, [top, at + UP * 0.02], [0.002, 0.0015], 3, LEAF, lambda s: 0.6)
            ball(sh, FRUIT, at, 0.022, sides=7, rows=4, squash=0.95, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_cherries", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Orchids: arching sprays of magenta flowers

def orchids():
    k.empty_scene()
    rng = random.Random(961)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5E2A"), rgb("#5E9446"), rgb("#9CC47A"), rgb("#3A6E32"), 963,
               veins=3, vein_slope=0.3, rib=0.04, rim_w=0.04, vein_w=0.008, mottle=0.05)
    paint_band(img, 256, 256, 256, 256, rgb("#C02A8A"), rgb("#F070C0"), 964, mottle=0.05, power=0.8)
    paint_band(img, 256, 0, 256, 256, rgb("#3E6A2E"), rgb("#6E9A48"), 965, mottle=0.05, streaks=0.2)
    mat = shaded_material("orchid_own", make_image("orchid_pic", img), clip=True)
    LEAF, PETAL, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_orchids")
    # (broad flat base leaves lying out)
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(0.15, 0.18)
        leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.18), (L, L * 0.02)], oval(0.06), 3, 3, LEAF, shade_leaf(0.55),
             cup=0.2, flare=0.1, round_tip=0.8, twist=rng.uniform(-0.2, 0.2), phase=i, base=(0, 0, 0.02))
    # (two arching sprays, each five or six flat flowers along its end)
    for s, a in enumerate((0.4, 0.4 + math.pi * 0.9)):
        D = Vector((math.cos(a), math.sin(a), 0))
        path = [Vector((0, 0, 0.02)), D * 0.04 + UP * 0.28, D * 0.12 + UP * 0.38, D * 0.2 + UP * 0.34, D * 0.24 + UP * 0.26]
        stalk(sh, path, [0.005, 0.004, 0.0035, 0.003, 0.0025], 4, STEM, lambda s_: 0.7 + 0.3 * s_)
        for f in range(6):
            t = 0.45 + 0.1 * f
            i0 = min(int(t * (len(path) - 1)), len(path) - 2)
            fr = t * (len(path) - 1) - i0
            at = path[i0].lerp(path[i0 + 1], fr) - UP * 0.02
            face = a + rng.uniform(-0.3, 0.3)
            for p in range(5):
                pa = face + (p - 2) * 1.2
                L = 0.05 if p in (1, 3) else 0.038
                leaf(sh, pa, [(0.0, 0.0), (L * 0.5, -L * 0.15), (L, -L * 0.35)], oval(L * 0.55), 1, 2, PETAL,
                     lambda s_, a_: 0.9 + 0.1 * s_, cup=0.15, round_tip=0.9, phase=f + p, base=tuple(at))
    finish("crop_orchids", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Taro: huge arrowhead leaves on tall purple-black stalks

def taro():
    k.empty_scene()
    rng = random.Random(971)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E4A26"), rgb("#3E7A3E"), rgb("#8AB88A"), rgb("#2A5A30"), 973,
               veins=7, vein_slope=1.1, rib=0.06, rim_w=0.04, vein_w=0.014, mottle=0.06)
    paint_band(img, 256, 0, 256, 512, rgb("#2A1A2E"), rgb("#5A3A5E"), 974, mottle=0.06, streaks=0.3)
    mat = shaded_material("taro_own", make_image("taro_pic", img), clip=True)
    LEAF, STALK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)
    sh = Sheet("crop_taro")
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.2, 0.2) + 0.4
        D = Vector((math.cos(a), math.sin(a), 0))
        top = D * rng.uniform(0.08, 0.12) + UP * rng.uniform(0.36, 0.44)
        stalk(sh, [Vector((0, 0, -0.01)), D * 0.03 + UP * 0.2, top], [0.012, 0.009, 0.006], 5, STALK, lambda s: 0.7 + 0.3 * s)
        L = rng.uniform(0.22, 0.26)
        # (the leaf from the stalk's top, out and drooping: its two lobes back toward the stalk)
        leaf(sh, a, [(0.0, 0.0), (L * 0.4, -L * 0.08), (L, -L * 0.45)], arrow(L * 0.62), 4, 4, LEAF, shade_leaf(0.5),
             cup=0.3, flare=0.05, ruffle=0.006, waves=2.0, round_tip=0.2, twist=rng.uniform(-0.2, 0.2), phase=i, base=tuple(top - D * 0.04))
    finish("crop_taro", sh, mat, budget=1800)


# ---------------------------------------------------------------------------
# Mango: a broad umbrella, bronze-pink tufts

def mango():
    k.empty_scene()
    rng = random.Random(981)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 256, rgb("#1A4220"), rgb("#346E30"), rgb("#86B47A"), rgb("#244E26"), 983,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    paint_leaf(img, 0, 256, 256, 256, rgb("#8A4A3A"), rgb("#C8806A"), rgb("#E8B8A0"), rgb("#9A5A48"), 984,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    blush(img, 256, 256, 256, 256, rgb("#6EA032"), rgb("#C8D84A"), rgb("#E0583A"), rgb("#FFF6D8"), 985, at=(0.35, 0.7), size=0.18, strength=0.55)
    paint_band(img, 256, 0, 256, 256, rgb("#4E3828"), rgb("#7E6048"), 986, mottle=0.1, streaks=0.3)
    mat = shaded_material("mango_own", make_image("mango_pic", img), clip=True)
    LEAF, NEW, FRUIT, BARK = (0.0, 0.0, 0.5, 0.5), (0.0, 0.5, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_mango")
    c = Vector((0, 0, 0.5))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.02, 0.016, 0.013])
    # (the umbrella: branches out nearly level, long dark leaves drooping off them: wide and flat-topped)
    tips = []
    for i in range(7):
        a = TAU * i / 7 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        tip = c + D * 0.19 + UP * rng.uniform(0.06, 0.1)
        stalk(sh, [c, c + D * 0.1 + UP * 0.07, tip], [0.009, 0.006, 0.004], 4, BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((tip, a, D))
        for t in (0.35, 0.6, 0.8, 1.0):
            leaf_spray(sh, rng, LEAF, c.lerp(tip, t) + UP * 0.02, a + rng.uniform(-0.3, 0.3), 4, 0.12, 0.028, rise=(-0.5, 0.1), shade=0.45, spread=0.7)
        # (a bronze-pink tuft of new leaves on top, seen from above)
        if i % 2 == 0:
            leaf_spray(sh, rng, NEW, c.lerp(tip, 0.55) + UP * 0.06, a, 4, 0.1, 0.026, rise=(0.25, 0.6), shade=0.75, spread=0.9)
    # (big green-yellow mangoes with a red cheek, hanging in bunches round the rim)
    for i, (tip, a, D) in enumerate(tips):
        for j in range(1 if i % 2 else 2):
            at = tip + D * 0.05 + Vector((-D.y, D.x, 0)) * (j - 0.5 if i % 2 == 0 else 0) * 0.06 - UP * (0.05 + 0.02 * j)
            stalk(sh, [tip, at + UP * 0.045], [0.002, 0.0018], 3, BARK, lambda s: 0.7)
            ball(sh, FRUIT, at, 0.04, sides=8, rows=5, squash=1.35, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_mango", sh, mat, budget=2000)


ginger()
peaches()
pomegranate()
figs()
kiwi()
cherries()
orchids()
taro()
mango()
