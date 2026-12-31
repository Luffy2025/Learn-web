"""The Farm's travel crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6b", 6b2): one from each place your
pet travels to, its seeds only from trips. A Model Script: see docs/BLENDER.md. As models/farm_crops_7.py (now gone): the ripe
plant only (no mound: the farm's one shared mound goes under it), its foot at the soil (z = 0), one material and one
mesh of its own, crop_kit.py's helpers (and farm_crops_7.py's few painters, copied here: a model script can't be
imported); the young and growing crops are it smaller (the farm's SIZE). Real plants that suit their places, in
Sunrise's painterly look (docs/SUNRISE_NATURE_ART.md).

Each crop's reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size,
beside its look-alikes on the field):

  crop_sea_kale         Pebble Bay's sea kale (about 0.4 m): a low wide rosette of broad, wavy-edged blue-grey leaves
                        (the sea's frosty colour), and in its middle a dome of tiny white flowers on short stems.
                        (Not the cabbage or lettuce: blue-grey, open and wavy, a white flower dome on top, no head.)
  crop_cloudberries     Snowcap Village's cloudberries (about 0.25 m): a low clump of round, softly lobed leaves on
                        short stems, and amber-orange berries (bumpy, like a raspberry's) held up above them.
                        (Not the strawberries or raspberries: low, round lobed leaves, the berries amber, held up.)
  crop_bluebells        Bluebell Valley's bluebells (about 0.35 m): a clump of long glossy strap leaves arching out,
                        and arching stems hung along one side with nodding violet-blue bells.
                        (Not the lavender: no grey mound, no upright spikes; the bells hang from bowing stems.)
  crop_cape_gooseberry  Lantern Market's cape gooseberries (about 0.55 m): a soft bushy plant of heart-shaped leaves,
                        papery beige lantern husks hanging under them, one husk opened on an orange berry.
                        (Not the lantern tree: no trunk, no glow; small papery husks on a leafy bush.)
  crop_wasabi           Mossy Bridge's wasabi (about 0.3 m): round heart-shaped bright green leaves held up on long
                        thin stalks like little umbrellas, a knobbly green root at the foot.
                        (Not the lettuce or cress: round leaves lifted on long stalks, the root showing.)
  crop_flax             Windmill Hill's flax (about 0.5 m): many thin upright stems with fine narrow leaves, each
                        topped with small sky-blue five-petalled flowers.
                        (Not the wheat, rice or lavender: slender green stems, open sky-blue flowers.)
  crop_passion_fruit    Coral Cove's passion fruit (about 0.6 m): a vine climbing a small wooden frame (two posts and a
                        bar), three-lobed leaves, round purple fruits hanging, one white and purple flower.
                        (Not the grape vine: a small frame, few big round purple fruit, three-lobed leaves, the flower.)
  crop_prickly_pear     Starry Dunes' prickly pears (about 0.5 m): a cactus of flat oval green pads growing from each
                        other, dotted with pale spines, red-pink oval fruits on the top pads' edges.
                        (Nothing else on the farm is a cactus: flat pads, red fruit on their rims.)

Materials (each name one model's): sea_kale_own, cloudberry_own, bluebell_own, cape_gooseberry_own, wasabi_own,
flax_own, passion_fruit_own, prickly_pear_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_8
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


# ---------------------------------------------------------------------------
# Sea kale

def sea_kale():
    k.empty_scene()
    rng = random.Random(801)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#5E8486"), rgb("#9CBCBA"), rgb("#C8DCD8"), rgb("#7EA2A2"), 803,
               veins=6, vein_slope=0.9, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1, frill=6)
    paint_dots(img, 256, 256, 256, 256, rgb("#F4F2EA"), rgb("#FFFFFF"), rgb("#C8D0B8"), 804, per=8, rows=8, size=0.42)
    paint_band(img, 256, 0, 256, 256, rgb("#6E9078"), rgb("#9EB89E"), 805, mottle=0.06, streaks=0.1)
    mat = shaded_material("sea_kale_own", make_image("sea_kale_pic", img), clip=True)
    LEAF, FLOWER, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_sea_kale")
    # (the rosette: broad wavy blue-grey leaves lying open, low and wide)
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.15, 0.15)
        L = rng.uniform(0.2, 0.25)
        leaf(sh, a, [(0.0, 0.0), (L * 0.45, L * 0.32), (L, L * 0.12)], oval(L * 0.62), 3, 4, LEAF, shade_leaf(0.55),
             cup=0.25, flare=0.12, ruffle=0.012, waves=4.0, round_tip=0.7, twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, 0.01))
    # (the flower dome: short stems from the middle, each a round cluster of tiny white flowers)
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        r = 0.035 * (1 if i else 0)
        top = Vector((0, 0, 0.17)) + D * (r + rng.uniform(0.02, 0.06)) - UP * rng.uniform(0.0, 0.03) * (1 if i else 0)
        stalk(sh, [Vector((0, 0, 0.04)), top.lerp(Vector((0, 0, 0.04)), 0.5), top], [0.007, 0.006, 0.005], 4, STEM, lambda s: 0.8 + 0.2 * s)
        ball(sh, FLOWER, top + UP * 0.022, 0.042, sides=7, rows=4, squash=0.75, shade=lambda s: 0.8 + 0.2 * s,
             wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.1 * math.sin(5 * th + p) * math.sin(math.pi * s), 0.0))
    finish("crop_sea_kale", sh, mat)


# ---------------------------------------------------------------------------
# Cloudberries

def cloudberries():
    k.empty_scene()
    rng = random.Random(811)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E6E32"), rgb("#7CA850"), rgb("#B8D48A"), rgb("#5A8A3A"), 813,
               veins=5, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.1, frill=5, cut=0.08)
    paint_dots(img, 256, 256, 256, 256, rgb("#F0A030"), rgb("#FFE0A0"), rgb("#B86418"), 814, per=7, rows=7, size=0.44)
    paint_band(img, 256, 0, 256, 256, rgb("#5A7A34"), rgb("#8AAA5A"), 815, mottle=0.06, streaks=0.1)
    mat = shaded_material("cloudberry_own", make_image("cloudberry_pic", img), clip=True)
    LEAF, BERRY, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_cloudberries")
    # (round softly lobed leaves on short stems, a low clump)
    for i in range(8):
        a = TAU * i / 8 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = Vector((0, 0, -0.01))
        at = foot + D * rng.uniform(0.04, 0.08) + UP * rng.uniform(0.08, 0.13)
        stalk(sh, [foot, foot.lerp(at, 0.5) + UP * 0.02, at], [0.004, 0.0035, 0.003], 3, STEM, lambda s: 0.75 + 0.25 * s)
        size = rng.uniform(0.1, 0.12)
        leaf(sh, a + rng.uniform(-0.4, 0.4), [(0.0, 0.0), (size * 0.5, size * 0.1), (size, -size * 0.02)], lobed(size * 0.95), 3, 3, LEAF,
             shade_leaf(0.6), cup=0.25, flare=0.1, ruffle=0.006, round_tip=0.8, twist=rng.uniform(-0.3, 0.3), phase=i, base=tuple(at))
    # (the amber berries held up above the leaves on thin stems)
    for i in range(6):
        a = TAU * i / 6 + 0.4 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        top = D * rng.uniform(0.03, 0.09) + UP * rng.uniform(0.18, 0.23)
        stalk(sh, [Vector((0, 0, 0.0)), top.lerp(Vector((0, 0, 0)), 0.5) + D * 0.01, top], [0.003, 0.0028, 0.0025], 3, STEM, lambda s: 0.8)
        ball(sh, BERRY, top + UP * 0.016, 0.02, sides=8, rows=5, squash=1.05, shade=lambda s: 0.7 + 0.3 * s)
        for j in range(4):
            leaf(sh, a + j * TAU / 4, [(0.0, 0.0), (0.012, 0.002), (0.02, -0.006)], oval(0.012), 1, 2, STEM,
                 lambda s, a_: 0.8, cup=0.3, base=tuple(top))
    finish("crop_cloudberries", sh, mat)


# ---------------------------------------------------------------------------
# Bluebells

def bluebells():
    k.empty_scene()
    rng = random.Random(821)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A36"), rgb("#5E9A52"), rgb("#A8CC90"), rgb("#3E7A40"), 823,
               veins=0, rib=0.05, rim_w=0.04, mottle=0.06)
    paint_band(img, 256, 256, 256, 256, rgb("#4E5AB8"), rgb("#9AA4F0"), 824, mottle=0.06, power=0.8)
    paint_band(img, 256, 0, 256, 256, rgb("#4E7A3A"), rgb("#86AE62"), 825, mottle=0.06, streaks=0.1)
    mat = shaded_material("bluebell_own", make_image("bluebell_pic", img), clip=True)
    LEAF, BELL, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_bluebells")
    # (long glossy strap leaves arching out from the clump)
    for i in range(10):
        a = TAU * i / 10 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(0.2, 0.26)
        leaf(sh, a, [(0.0, 0.0), (L * 0.2, L * 0.55), (L * 0.55, L * 0.6), (L * 0.85, L * 0.3)], strap(0.024), 1, 4, LEAF,
             shade_leaf(0.6), cup=0.3, round_tip=0.4, twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, 0.0))
    # (arching stems, the bells nodding down along one side)
    for i in range(6):
        a = TAU * i / 6 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.015
        H = rng.uniform(0.28, 0.34)
        pts = [foot, foot + UP * H * 0.6 + D * 0.02, foot + UP * H + D * 0.07, foot + UP * (H - 0.03) + D * 0.12]
        stalk(sh, pts, [0.003, 0.0028, 0.0024, 0.002], 3, STEM, lambda s: 0.8 + 0.2 * s)
        for j, t in enumerate((0.6, 0.72, 0.84, 0.95)):
            seg = t * 3
            n = min(2, int(seg))
            p = pts[n].lerp(pts[n + 1], seg - n)
            hang = p + D * 0.012 - UP * 0.012
            prof = [(0.0, 0.0), (0.006, -0.004), (0.01, -0.014), (0.013, -0.026), (0.016, -0.03)]
            lathe_grid(sh, prof, 6, BELL, lambda s: 0.7 + 0.3 * (1 - s), at=tuple(hang))
    finish("crop_bluebells", sh, mat)


# ---------------------------------------------------------------------------
# Cape gooseberries

def cape_gooseberry():
    k.empty_scene()
    rng = random.Random(831)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E6A34"), rgb("#78A456"), rgb("#B4D08E"), rgb("#56843E"), 833,
               veins=5, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.1)
    paint_band(img, 256, 256, 256, 256, rgb("#C8A464"), rgb("#F2DCA8"), 834, mottle=0.1, streaks=0.35)
    paint_shine(img, 256, 128, 256, 128, rgb("#D86A10"), rgb("#FFA830"), rgb("#FFE8B0"), 835, at=(0.3, 0.7), size=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#5A7A3A"), rgb("#8AAE5E"), 836, mottle=0.06, streaks=0.1)
    mat = shaded_material("cape_gooseberry_own", make_image("cape_gooseberry_pic", img), clip=True)
    LEAF, HUSK, BERRY, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_cape_gooseberry")
    tips = []
    for i in range(6):
        a = TAU * i / 6 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = Vector((0, 0, -0.01))
        h = rng.uniform(0.38, 0.48)
        mid = foot + D * 0.06 + UP * h * 0.55
        tip = foot + D * rng.uniform(0.13, 0.17) + UP * h
        stalk(sh, [foot, mid, tip], [0.008, 0.006, 0.004], 4, STEM, lambda s: 0.7 + 0.3 * s)
        tips.append((mid, tip, a, D))
        for j, t in enumerate((0.3, 0.5, 0.65, 0.8, 1.0)):
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            size = rng.uniform(0.11, 0.13)
            leaf(sh, a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.3, 0.3), [(0.0, 0.0), (size * 0.45, size * 0.1), (size, -size * 0.06)], heart(size * 0.8), 2, 3, LEAF,
                 shade_leaf(0.55), cup=0.2, flare=0.1, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
    # (papery lantern husks hanging under the leaves (five-ribbed, pointed at the bottom), one opened on its orange berry)
    for i, (mid, tip, a, D) in enumerate(tips):
        hang = mid + D * 0.06 - UP * 0.03
        stalk(sh, [mid, hang + UP * 0.012], [0.002, 0.0018], 3, STEM, lambda s: 0.8)
        if i == 0:
            ball(sh, BERRY, hang - UP * 0.024, 0.024, sides=8, rows=5, shade=lambda s: 0.7 + 0.3 * s)
            for j in range(5):
                leaf(sh, a + j * TAU / 5, [(0.0, 0.0), (0.026, -0.006), (0.042, 0.008)], oval(0.03), 1, 2, HUSK,
                     lambda s, a_: 0.85, cup=0.4, flare=0.2, base=tuple(hang + UP * 0.006))
            continue
        prof = [(0.0, 0.016), (0.017, 0.005), (0.03, -0.016), (0.033, -0.035), (0.022, -0.054), (0.0, -0.068)]
        lathe_grid(sh, prof, 5, HUSK, lambda s: 0.7 + 0.3 * (1 - s), at=tuple(hang))
    finish("crop_cape_gooseberry", sh, mat)


# ---------------------------------------------------------------------------
# Wasabi

def wasabi():
    k.empty_scene()
    rng = random.Random(841)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E8A3A"), rgb("#7CC05A"), rgb("#B8E08E"), rgb("#4E9A44"), 843,
               veins=6, vein_slope=0.7, rib=0.04, rim_w=0.05, vein_w=0.012, mottle=0.08, frill=3)
    paint_dots(img, 256, 256, 256, 256, rgb("#8AAE62"), rgb("#C8DC9E"), rgb("#5E7E40"), 844, per=6, rows=6, size=0.4)
    paint_band(img, 256, 0, 256, 256, rgb("#6AAE4E"), rgb("#A8D47E"), 845, mottle=0.06, streaks=0.1)
    mat = shaded_material("wasabi_own", make_image("wasabi_pic", img), clip=True)
    LEAF, ROOT, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_wasabi")
    # (the knobbly green root at the foot, half showing)
    prof = [(0.0, -0.02), (0.022, -0.016), (0.03, 0.01), (0.028, 0.04), (0.02, 0.06), (0.0, 0.066)]
    lathe_grid(sh, prof, 8, ROOT, lambda s: 0.7 + 0.3 * s, at=(0, 0, 0),
               wobble=lambda th, s: (1 + 0.12 * math.sin(5 * th) * math.sin(math.pi * s), 0.0))
    # (round heart-shaped leaves held up on long thin stalks, like little umbrellas, facing up and out)
    for i in range(7):
        a = TAU * i / 7 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = Vector((0, 0, 0.05))
        H = rng.uniform(0.18, 0.25)
        top = foot + D * rng.uniform(0.07, 0.11) + UP * H
        stalk(sh, [foot, foot.lerp(top, 0.5) + UP * 0.03, top], [0.004, 0.0035, 0.003], 3, STEM, lambda s: 0.75 + 0.25 * s)
        size = rng.uniform(0.085, 0.1)
        leaf(sh, a, [(0.0, 0.0), (size * 0.5, size * 0.05), (size, -size * 0.06)], heart(size * 1.05), 3, 3, LEAF,
             shade_leaf(0.65), cup=0.35, flare=0.1, ruffle=0.004, round_tip=1.0, twist=rng.uniform(-0.2, 0.2), phase=i, base=tuple(top - D * 0.02))
    finish("crop_wasabi", sh, mat)


# ---------------------------------------------------------------------------
# Flax

def flax():
    k.empty_scene()
    rng = random.Random(851)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E6E46"), rgb("#7AA878"), rgb("#B4D0B0"), rgb("#5A8A5E"), 853,
               veins=0, rib=0.05, rim_w=0.03, mottle=0.06)
    paint_leaf(img, 256, 256, 256, 256, rgb("#5E86D8"), rgb("#A8C4F4"), rgb("#4A6AC0"), rgb("#7A9CE4"), 854,
               veins=5, vein_slope=0.4, rib=0.02, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_band(img, 256, 0, 256, 256, rgb("#5E8A4A"), rgb("#94B882"), 855, mottle=0.06, streaks=0.15)
    mat = shaded_material("flax_own", make_image("flax_pic", img), clip=True)
    LEAF, PETAL, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_flax")
    for i in range(24):
        a = rng.uniform(0, TAU)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * rng.uniform(0.0, 0.07) - UP * 0.01
        H = rng.uniform(0.38, 0.5)
        top = foot + UP * H + D * rng.uniform(0.03, 0.08)
        stalk(sh, [foot, foot.lerp(top, 0.5) + D * 0.008, top], [0.0035, 0.003, 0.0025], 3, STEM, lambda s: 0.8 + 0.2 * s)
        # (fine narrow leaves up the stem)
        for j, t in enumerate((0.3, 0.5, 0.7)):
            L = rng.uniform(0.04, 0.055)
            leaf(sh, a + j * 2.1, [(0.0, 0.0), (L * 0.5, L * 0.55), (L, L * 0.8)], lambda s: 0.005 * (1 - 0.6 * s), 1, 2, LEAF,
                 shade_leaf(0.7), cup=0.0, round_tip=0.0, base=tuple(foot.lerp(top, t)))
        # (a small sky-blue five-petalled flower facing up, on most stems)
        if i % 5 != 4:
            for p in range(5):
                leaf(sh, a + p * TAU / 5, [(0.0, 0.0), (0.016, 0.007), (0.03, 0.005)], oval(0.025), 1, 2, PETAL,
                     lambda s, a_: 0.85 + 0.15 * s, cup=0.25, round_tip=1.0, base=tuple(top + UP * 0.004))
    finish("crop_flax", sh, mat)


# ---------------------------------------------------------------------------
# Passion fruit

def passion_fruit():
    k.empty_scene()
    rng = random.Random(861)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5E2A"), rgb("#5E924A"), rgb("#A2C886"), rgb("#3E6E34"), 863,
               veins=5, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.08, cut=0.12, frill=3)
    paint_shine(img, 256, 256, 256, 256, rgb("#3A1A3E"), rgb("#7A3A7E"), rgb("#E8D0EA"), 864, at=(0.3, 0.65), size=0.18)
    paint_band(img, 256, 128, 256, 128, rgb("#8A6038"), rgb("#B88A58"), 865, mottle=0.1, streaks=0.35)
    paint_band(img, 256, 0, 256, 128, rgb("#F4F0F4"), rgb("#B07ACC"), 866, mottle=0.04, power=2.0)
    mat = shaded_material("passion_fruit_own", make_image("passion_fruit_pic", img), clip=True)
    LEAF, FRUIT, WOOD, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_passion_fruit")
    # (the small frame: two posts and a bar across the top)
    for x in (-0.15, 0.15):
        stalk(sh, [Vector((x, 0, -0.02)), Vector((x, 0, 0.58))], [0.011, 0.011], 5, WOOD, lambda s: 0.75 + 0.25 * s)
    stalk(sh, [Vector((-0.17, 0, 0.55)), Vector((0.17, 0, 0.55))], [0.009, 0.009], 5, WOOD, lambda s: 0.8)
    # (the vine climbing it: up each post and along the bar, three-lobed leaves along it)
    vine = [Vector((-0.04, 0.02, 0.0)), Vector((-0.14, 0.03, 0.2)), Vector((-0.15, 0.02, 0.42)), Vector((-0.08, 0.02, 0.56)),
            Vector((0.05, 0.02, 0.57)), Vector((0.14, 0.03, 0.46)), Vector((0.15, 0.02, 0.25))]
    stalk(sh, vine, [0.005] * len(vine), 4, LEAF, lambda s: 0.7)
    for i in range(1, len(vine)):
        for j in range(2):
            at = vine[i - 1].lerp(vine[i], 0.35 + 0.4 * j)
            a = rng.uniform(0, TAU)
            size = rng.uniform(0.075, 0.09)
            leaf(sh, a, [(0.0, 0.0), (size * 0.5, size * 0.05), (size, -size * 0.1)], lobed(size * 0.95), 3, 3, LEAF,
                 shade_leaf(0.55), cup=0.2, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
    # (round purple fruits hanging from the bar, on both sides of it so they're seen)
    for x, y, z in ((-0.06, -0.06, 0.45), (0.07, 0.06, 0.43), (0.0, -0.07, 0.38), (0.11, -0.05, 0.36)):
        top = Vector((x, y * 0.3, 0.55))
        hang = Vector((x, y, z))
        stalk(sh, [top, hang + UP * 0.03], [0.002, 0.0018], 3, LEAF, lambda s: 0.7)
        ball(sh, FRUIT, hang, 0.034, sides=9, rows=5, squash=1.1, shade=lambda s: 0.6 + 0.4 * s)
    # (one flower: white petals round a purple centre)
    fl = Vector((-0.12, -0.05, 0.3))
    for p in range(8):
        leaf(sh, p * TAU / 8, [(0.0, 0.0), (0.02, 0.004), (0.035, 0.0)], oval(0.018), 1, 2, FLOWER,
             lambda s, a_: 0.9, cup=0.15, round_tip=0.8, base=tuple(fl))
    finish("crop_passion_fruit", sh, mat, budget=2200)


# ---------------------------------------------------------------------------
# Prickly pears

def prickly_pear():
    k.empty_scene()
    rng = random.Random(871)
    img = np.zeros((512, 512, 4), np.float32)
    paint_spots(img, 0, 0, 256, 512, rgb("#4E8A4A"), rgb("#86B870"), rgb("#F4F0D8"), 873, per=5, rows=9, size=0.07)
    paint_shine(img, 256, 256, 256, 256, rgb("#B0283E"), rgb("#E8506A"), rgb("#FFD0D8"), 874, at=(0.3, 0.7), size=0.18)
    paint_band(img, 256, 0, 256, 256, rgb("#6E9A5A"), rgb("#A4C88A"), 875, mottle=0.06)
    mat = shaded_material("prickly_pear_own", make_image("prickly_pear_pic", img), clip=False)
    PAD, FRUIT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_prickly_pear")

    def pad(at, up, side, w, h):
        """A flat oval pad: a lathe squashed thin across `side`, standing on `at` along `up`."""
        up = up.normalized()
        side = side.normalized()
        thin = up.cross(side).normalized()
        prof = [(0.0, 0.0), (w * 0.55, h * 0.12), (w * 0.95, h * 0.4), (w, h * 0.6), (w * 0.8, h * 0.85), (w * 0.4, h * 0.98), (0.0, h)]
        sh.bm.verts.ensure_lookup_table()
        first = len(sh.bm.verts)
        lathe_grid(sh, prof, 10, PAD, lambda s: 0.7 + 0.3 * s, at=(0, 0, 0))
        # (the lathe stands on z; turned onto `up`, squashed to a pad's thickness across `thin`)
        sh.bm.verts.ensure_lookup_table()
        for n in range(first, len(sh.bm.verts)):
            v = sh.bm.verts[n].co.copy()
            sh.bm.verts[n].co = at + up * v.z + side * v.x + thin * (v.y * 0.22)
        return at + up * h

    tops = []
    base = pad(Vector((0, 0, -0.02)), UP, Vector((1, 0, 0)), 0.09, 0.24)
    tops.append((base, Vector((1, 0, 0))))
    for i, (ang, side_ang) in enumerate(((0.55, 0.3), (-0.5, 0.2), (0.15, 1.7))):
        up = Vector((math.sin(ang) * math.cos(side_ang * 0.2), math.sin(side_ang) * 0.3, math.cos(ang))).normalized()
        side = Vector((math.cos(side_ang), math.sin(side_ang), 0))
        start = Vector((0, 0, 0.18)) + side * (0.03 if i < 2 else 0)
        end = pad(start, up, side, 0.07, 0.2)
        tops.append((end, side))
    # (red-pink oval fruits on the top pads' rims)
    for end, side in tops[1:]:
        for d in (-0.035, 0.0, 0.035):
            at = end + side * d - UP * (0.012 if d else 0.0)
            ball(sh, FRUIT, at + UP * 0.02, 0.018, sides=7, rows=4, squash=1.3, shade=lambda s: 0.7 + 0.3 * s)
    finish("crop_prickly_pear", sh, mat)


sea_kale()
cloudberries()
bluebells()
cape_gooseberry()
wasabi()
flax()
passion_fruit()
prickly_pear()
