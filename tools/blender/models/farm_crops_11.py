"""The Farm's grade 7 crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stages 7d and 7e"): levels 86 to 100. A Model
Script: see docs/BLENDER.md. As models/farm_crops_10.py (its helpers copied): the ripe plant only (the farm's one shared
mound goes under it), its foot at the soil (z = 0), one material and one mesh of its own; the trees each their own
outline with a dark leafy body under their leaves (never see-through), crowns at most 0.65 m across, fruit where the
farm's 42 degree slant sees it.

Each crop's reference first (what reads as itself from above at the farm's slant, beside its look-alikes):

  crop_coffee          Coffee (0.65 m): an upright shrub of long glossy dark leaves in pairs, red and green coffee
                       cherries in clusters along its branches' front. (Not the pomegranate, mandarins or tea.)
  crop_vanilla         Vanilla (0.6 m): a green vine climbing a wooden post, thick oval leaves, long dark green pods
                       hanging in bunches, a few pale yellow flowers. (Not the beans, kiwi, passion fruit or moonflowers.)
  crop_ginseng         Ginseng (0.35 m): low, a whorl of five-fingered leaves, a tight bunch of bright red berries on
                       top, a pale forked root at the mound's front. (Not the strawberries or wasabi.)
  crop_yam             Yam (0.45 m): a twining vine on a short wooden tripod, heart-shaped leaves, a big rough brown yam
                       at the mound's front. (Not the sweet potato, taro or potato: the tripod, the big tuber.)
  crop_cocoa           Cocoa (0.65 m): a small tree with long drooping leaves, big ribbed yellow-orange pods growing
                       straight from its trunk's front. (Not the papaya: pods on the trunk, a leafy crown.)
  crop_cherry_blossom  Cherry blossom (0.6 m): a little tree on a dark trunk, its crown dense pale-pink pompoms of
                       blossom, a few petals on the mound. (Not the plum blossom's bare twigs, nor the cherries.)
  crop_saffron         Saffron (0.25 m): a low clump of grassy leaves, lilac crocus cups each with red threads. (Not
                       the lavender's spikes.)
  crop_starfruit       Starfruit (0.6 m): a tree of small leaves, yellow five-ridged starfruit hanging at its front, one
                       cut to a star. (Not the mango, mandarins, macadamia or moon cake blossom.)
  crop_olives          Olives (0.6 m): a gnarled twisted trunk, a loose crown of narrow silvery-grey leaves, dark purple
                       and green olives along the branches. (Not the macadamia or avocado: silver-grey, gnarled.)
  crop_moonflowers     Moonflowers (0.6 m): a vine up a little three-cane frame, heart-shaped leaves, big white trumpet
                       flowers on its front. (Not the beans, peas or vanilla; not moon cake blossom's gold discs.)

Build them:  tools\\blender\\make-model.ps1 farm_crops_11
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


def core_crown(sh, rng, LEAF, CORE, c, R, n, L0, w, flat=0.85, inner=(0.4, 0.72), shade=0.45, width=None):
    """A crown: a dark body under n leaves on a sphere (flattened by `flat`), so it never shows through."""
    ball(sh, CORE, c, R * 0.72, sides=10, rows=6, squash=flat, shade=lambda s: 0.5 + 0.5 * s)
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z * flat))
        L = rng.uniform(L0, L0 * 1.18)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.3 * z)), (L, L * (0.05 + 0.4 * z))], width or oval(w), 2, 2, LEAF,
             shade_leaf(shade), cup=0.25, flare=0.1, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(*inner)))


def coffee():
    k.empty_scene()
    rng = random.Random(1101)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#14381A"), rgb("#2A5E2A"), rgb("#7AA86A"), rgb("#1C4420"), 1103,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_shine(img, 256, 256, 256, 128, rgb("#B02A22"), rgb("#E0503A"), rgb("#FFE0D0"), 1104, at=(0.35, 0.7), size=0.2)
    paint_shine(img, 256, 384, 256, 128, rgb("#5E8A2E"), rgb("#9CC050"), rgb("#E8F4C0"), 1105, at=(0.35, 0.7), size=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#5A4232"), rgb("#7E644E"), 1106, mottle=0.1, streaks=0.3)
    paint_band(img, 256, 128, 256, 128, rgb("#10301A"), rgb("#204A26"), 1107, mottle=0.2, streaks=0.1)
    mat = shaded_material("coffee_own", make_image("coffee_pic", img), clip=True)
    LEAF, RED, GREEN, BARK, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)
    sh = Sheet("crop_coffee")
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.25))], [0.016, 0.013], 5, BARK, lambda s: 0.7)
    # (an upright shrub: two stacked crowns, narrow and tall)
    for cz, R in ((0.28, 0.15), (0.48, 0.12)):
        core_crown(sh, rng, LEAF, CORE, Vector((0, 0, cz)), R, 50, 0.09, 0.03, flat=1.1)
    for i in range(10):
        a = -math.pi / 2 + (i % 5 - 2) * 0.4
        D = Vector((math.cos(a), math.sin(a), 0))
        z = 0.25 + 0.06 * (i // 5) + 0.08 * (i % 2)
        ball(sh, RED if i % 3 else GREEN, Vector((0, 0, z)) + D * 0.13, 0.018, sides=6, rows=4, shade=lambda s: 0.6 + 0.4 * s)
        ball(sh, RED, Vector((0, 0, z + 0.02)) + D * 0.12, 0.016, sides=6, rows=4, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_coffee", sh, mat, budget=2000)


def vanilla():
    k.empty_scene()
    rng = random.Random(1111)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A26"), rgb("#62A040"), rgb("#B4DA8C"), rgb("#3A7430"), 1113,
               veins=3, vein_slope=0.6, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_band(img, 256, 0, 256, 256, rgb("#7A5A36"), rgb("#A8865A"), 1114, mottle=0.2, streaks=0.4)
    paint_band(img, 256, 256, 256, 128, rgb("#2E4A1A"), rgb("#4E6A2A"), 1115, mottle=0.05, streaks=0.3)
    paint_shine(img, 256, 384, 256, 128, rgb("#E8D870"), rgb("#FFF6B8"), rgb("#FFFFF0"), 1116, at=(0.4, 0.6), size=0.3)
    mat = shaded_material("vanilla_own", make_image("vanilla_pic", img), clip=True)
    LEAF, POST, POD, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
    sh = Sheet("crop_vanilla")
    stalk(sh, [Vector((0, 0.03, -0.02)), Vector((0, 0.03, 0.58))], [0.02, 0.018], 6, POST, lambda s: 0.75 + 0.25 * s)
    # (the vine spiralling up the post, thick oval leaves along it)
    pts = [Vector((math.cos(t) * 0.03, 0.03 + math.sin(t) * 0.03, 0.02 + 0.52 * t / (TAU * 2.2))) for t in [i * TAU * 2.2 / 14 for i in range(15)]]
    stalk(sh, pts, [0.006] * len(pts), 4, LEAF, lambda s: 0.6)
    for i, p_ in enumerate(pts[1:]):
        for side in (0.0, 0.9):
            a = math.atan2(p_.y - 0.03, p_.x) + side
            L = rng.uniform(0.08, 0.1)
            leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.15), (L, L * 0.0)], oval(0.045), 2, 2, LEAF, shade_leaf(0.5),
                 cup=0.2, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.3, 0.3), phase=i, base=tuple(p_))
    # (bunches of long dark pods hanging at the front; a few pale flowers)
    for x, z in ((-0.06, 0.42), (0.05, 0.32), (-0.03, 0.22)):
        for j in range(4):
            top = Vector((x + (j - 1.5) * 0.012, -0.03, z))
            stalk(sh, [top, top - UP * 0.12 + Vector((0, -0.01, 0))], [0.006, 0.004], 4, POD, lambda s: 0.6 + 0.4 * s)
    for x, z in ((0.06, 0.48), (-0.07, 0.3)):
        ball(sh, FLOWER, Vector((x, -0.04, z)), 0.02, sides=6, rows=3, squash=0.7, shade=lambda s: 0.8 + 0.2 * s)
    finish("crop_vanilla", sh, mat, budget=2000)


def ginseng():
    k.empty_scene()
    rng = random.Random(1121)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2A6A2E"), rgb("#5A9A48"), rgb("#A8D48C"), rgb("#367436"), 1123,
               veins=4, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 256, rgb("#C8201E"), rgb("#F04A36"), rgb("#FFE4D8"), 1124, at=(0.35, 0.7), size=0.2)
    paint_band(img, 256, 0, 256, 256, rgb("#D8C49A"), rgb("#F2E4C2"), 1125, mottle=0.1, streaks=0.3)
    mat = shaded_material("ginseng_own", make_image("ginseng_pic", img), clip=True)
    LEAF, BERRY, ROOT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_ginseng")
    for s_ in range(3):
        a0 = TAU * s_ / 3 + 0.3
        D = Vector((math.cos(a0), math.sin(a0), 0))
        hub = D * 0.05 + UP * 0.2
        stalk(sh, [Vector((0, 0, 0.0)), hub], [0.005, 0.004], 4, LEAF, lambda s: 0.6)
        for j in range(5):
            a = a0 + (j - 2) * 0.55
            L = 0.09 if j == 2 else 0.075
            leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.1), (L, -L * 0.05)], oval(0.03), 2, 2, LEAF, shade_leaf(0.5),
                 cup=0.2, flare=0.1, round_tip=0.3, twist=rng.uniform(-0.2, 0.2), phase=j, base=tuple(hub))
    stalk(sh, [Vector((0, 0, 0.0)), Vector((0, 0, 0.3))], [0.004, 0.003], 4, LEAF, lambda s: 0.6)
    for i in range(9):
        a = i * 2.39996
        r = 0.022 * math.sqrt((i + 0.5) / 9)
        ball(sh, BERRY, Vector((r * math.cos(a), r * math.sin(a), 0.31 + 0.01 * (i % 2))), 0.012, sides=6, rows=4, shade=lambda s: 0.6 + 0.4 * s)
    # (the pale forked root at the front, half out of the mound)
    for dx in (-0.025, 0.02):
        stalk(sh, [Vector((0, -0.1, 0.03)), Vector((dx, -0.15, 0.0)), Vector((dx * 1.6, -0.18, -0.02))], [0.022, 0.014, 0.006], 6, ROOT, lambda s: 0.7 + 0.3 * s)
    finish("crop_ginseng", sh, mat, budget=2000)


def yam():
    k.empty_scene()
    rng = random.Random(1131)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A2A"), rgb("#64A044"), rgb("#B4DA8C"), rgb("#3A7432"), 1133,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.05)
    paint_band(img, 256, 0, 256, 256, rgb("#7A5A36"), rgb("#A8865A"), 1134, mottle=0.2, streaks=0.4)
    paint_spots(img, 256, 256, 256, 256, rgb("#6A4A30"), rgb("#8E6A48"), rgb("#4A3220"), 1135, per=10, rows=8, size=0.08)
    mat = shaded_material("yam_own", make_image("yam_pic", img), clip=True)
    LEAF, CANE, TUBER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_yam")
    top = Vector((0, 0.04, 0.44))
    feet = [Vector((math.cos(a) * 0.12, 0.04 + math.sin(a) * 0.12, -0.02)) for a in (math.pi / 2, math.pi / 2 + TAU / 3, math.pi / 2 + 2 * TAU / 3)]
    for f in feet:
        stalk(sh, [f, top], [0.008, 0.007], 4, CANE, lambda s: 0.75 + 0.25 * s)
    for f in feet:
        pts = [f.lerp(top, t) + Vector((math.cos(t * 12) * 0.012, math.sin(t * 12) * 0.012, 0)) for t in [i / 8 for i in range(9)]]
        stalk(sh, pts, [0.004] * len(pts), 4, LEAF, lambda s: 0.6)
        for i, p_ in enumerate(pts[1:-1]):
            if i % 2:
                continue
            a = math.atan2(p_.y - 0.04, p_.x) + rng.uniform(-0.4, 0.4)
            L = rng.uniform(0.08, 0.095)
            leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.12), (L, -L * 0.05)], heart(0.06), 3, 3, LEAF, shade_leaf(0.5),
                 cup=0.2, flare=0.1, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i, base=tuple(p_))
    # (the big rough yam at the front, half out of the mound)
    prof = [(0.0, -0.05), (0.04, -0.04), (0.055, 0.0), (0.045, 0.06), (0.03, 0.1), (0.0, 0.12)]
    lathe_grid(sh, prof, 9, TUBER, lambda s: 0.65 + 0.35 * s, at=(0.0, -0.12, 0.02),
               wobble=lambda th, s: (1.0 + 0.1 * math.cos(3 * th) * math.sin(math.pi * s), 0.0))
    finish("crop_yam", sh, mat, budget=2000)


def cocoa():
    k.empty_scene()
    rng = random.Random(1141)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E4E22"), rgb("#3E7A34"), rgb("#94C078"), rgb("#2A5A2A"), 1143,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.012, mottle=0.06)
    blush(img, 256, 256, 256, 256, rgb("#D89A2A"), rgb("#F4C84A"), rgb("#D0602A"), rgb("#FFF0C8"), 1144, at=(0.35, 0.65), size=0.3, strength=0.6)
    paint_band(img, 256, 0, 256, 128, rgb("#5A4232"), rgb("#7E644E"), 1145, mottle=0.1, streaks=0.3)
    paint_band(img, 256, 128, 256, 128, rgb("#163A1A"), rgb("#2A5228"), 1146, mottle=0.2, streaks=0.1)
    mat = shaded_material("cocoa_own", make_image("cocoa_pic", img), clip=True)
    LEAF, POD, BARK, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)
    sh = Sheet("crop_cocoa")
    c = Vector((0, 0, 0.47))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.026, 0.022, 0.017])
    core_crown(sh, rng, LEAF, CORE, c, 0.17, 70, 0.11, 0.034, flat=0.8, shade=0.45)
    # (the pods: big ribbed yellow-orange ovals growing straight from the trunk's front)
    for z, dx in ((0.14, -0.01), (0.24, 0.015), (0.33, -0.012)):
        at = Vector((dx, -0.045, z))
        ball(sh, POD, at, 0.035, sides=8, rows=5, squash=1.6, shade=lambda s: 0.6 + 0.4 * s,
             wobble=lambda th, s: (1.0 + 0.1 * math.cos(5 * th) * math.sin(math.pi * s), 0.0))
    finish("crop_cocoa", sh, mat, budget=2000)


def cherry_blossom():
    k.empty_scene()
    rng = random.Random(1151)
    img = np.zeros((512, 512, 4), np.float32)
    paint_dots(img, 0, 0, 512, 256, rgb("#F2B8CC"), rgb("#FFE4EE"), rgb("#E08AA8"), 1153, per=14, rows=8, size=0.42)
    paint_band(img, 0, 256, 512, 256, rgb("#3A2A26"), rgb("#5A443C"), 1154, mottle=0.1, streaks=0.35)
    mat = shaded_material("cherry_blossom_own", make_image("cherry_blossom_pic", img), clip=False)
    BLOSSOM, BARK = (0.0, 0.0, 1.0, 0.5), (0.0, 0.5, 1.0, 1.0)
    sh = Sheet("crop_cherry_blossom")
    c = Vector((0.0, 0.0, 0.42))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.022, 0.018, 0.014])
    # (the crown: dense pale-pink pompoms, overlapping, a few branches showing between them)
    for i in range(9):
        a = i * 2.39996
        r = 0.12 * math.sqrt((i + 0.5) / 9)
        at = c + Vector((r * math.cos(a), r * math.sin(a), 0.04 * math.cos(i)))
        stalk(sh, [c, at], [0.008, 0.005], 4, BARK, lambda s: 0.7)
        ball(sh, BLOSSOM, at + UP * 0.03, rng.uniform(0.07, 0.085), sides=10, rows=6, squash=0.85, shade=lambda s: 0.7 + 0.3 * s,
             wobble=lambda th, s, p=i: (1.0 + 0.1 * math.cos(6 * th + p) * math.sin(math.pi * s), 0.0))
    for i in range(6):
        a = rng.uniform(0, TAU)
        r = rng.uniform(0.08, 0.18)
        slab_at = Vector((r * math.cos(a), r * math.sin(a), 0.03))
        ball(sh, BLOSSOM, slab_at, 0.012, sides=5, rows=2, squash=0.2, shade=lambda s: 0.9)
    finish("crop_cherry_blossom", sh, mat, budget=2000)


def saffron():
    k.empty_scene()
    rng = random.Random(1161)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E6A2A"), rgb("#5E9A3E"), rgb("#A8D088"), rgb("#3A7432"), 1163,
               veins=1, vein_slope=0.0, rib=0.1, rim_w=0.03, vein_w=0.02, mottle=0.05)
    paint_shine(img, 256, 0, 256, 384, rgb("#8A62C8"), rgb("#C8A8F0"), rgb("#F4ECFF"), 1164, at=(0.45, 0.6), size=0.35)
    paint_band(img, 256, 384, 256, 128, rgb("#C8201A"), rgb("#F0402A"), 1165, mottle=0.05, streaks=0.2)
    mat = shaded_material("saffron_own", make_image("saffron_pic", img), clip=True)
    LEAF, PETAL, THREAD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
    sh = Sheet("crop_saffron")
    for i in range(14):
        a = TAU * i / 14 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(0.18, 0.24)
        leaf(sh, a, [(0.0, 0.0), (L * 0.3, L * 0.6), (L * 0.55, L * 0.75)], strap(0.012), 3, 1, LEAF, shade_leaf(0.5),
             cup=0.1, flare=0.0, round_tip=0.1, twist=rng.uniform(-0.2, 0.2), phase=i, base=(rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0.0))
    # (the crocus cups: six pointed petals each, three red threads out of the middle)
    for j, (x, y) in enumerate(((0.0, -0.05), (0.06, 0.02), (-0.06, 0.03), (0.02, 0.07))):
        fl = Vector((x, y, 0.12 + 0.02 * (j % 2)))
        stalk(sh, [Vector((x * 0.5, y * 0.5, 0.0)), fl], [0.004, 0.003], 4, LEAF, lambda s: 0.7)
        for p in range(6):
            a = TAU * p / 6 + j
            leaf(sh, a, [(0.0, 0.0), (0.02, 0.03), (0.03, 0.06)], oval(0.03), 2, 2, PETAL, shade_leaf(0.75),
                 cup=0.4, flare=0.0, round_tip=0.3, twist=0.0, phase=p, base=tuple(fl))
        for t in range(3):
            a = TAU * t / 3 + j
            stalk(sh, [fl + UP * 0.01, fl + Vector((math.cos(a) * 0.015, math.sin(a) * 0.015, 0.05))], [0.003, 0.002], 3, THREAD, lambda s: 0.9)
    finish("crop_saffron", sh, mat, budget=2000)


def starfruit():
    k.empty_scene()
    rng = random.Random(1171)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2A6026"), rgb("#4E8E3A"), rgb("#A0CC80"), rgb("#346A2E"), 1173,
               veins=4, vein_slope=0.9, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_shine(img, 256, 256, 256, 256, rgb("#D8B42A"), rgb("#F8E060"), rgb("#FFFAE0"), 1174, at=(0.35, 0.65), size=0.25)
    paint_band(img, 256, 0, 256, 128, rgb("#5A4232"), rgb("#7E644E"), 1175, mottle=0.1, streaks=0.3)
    paint_band(img, 256, 128, 256, 128, rgb("#1E4A20"), rgb("#346A30"), 1176, mottle=0.2, streaks=0.1)
    mat = shaded_material("starfruit_own", make_image("starfruit_pic", img), clip=True)
    LEAF, FRUIT, BARK, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)
    sh = Sheet("crop_starfruit")
    c = Vector((0, 0, 0.42))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.02, 0.016, 0.013])
    core_crown(sh, rng, LEAF, CORE, c, 0.18, 80, 0.07, 0.024, flat=0.75, shade=0.5)
    # (yellow five-ridged starfruit hanging at the front; one cut to a star)
    star = lambda th, s: (0.55 + 0.75 * max(0.0, math.cos(5 * th)) ** 1.5, 0.0)  # (five deep ridges: a star end-on)
    for i, a in enumerate((-math.pi / 2 - 0.6, -math.pi / 2 - 0.15, -math.pi / 2 + 0.35, -math.pi / 2 + 0.8)):
        D = Vector((math.cos(a), math.sin(a), 0))
        at = c + D * 0.16 - UP * (0.08 + 0.02 * (i % 2))
        stalk(sh, [c + D * 0.12 - UP * 0.02, at + UP * 0.04], [0.002, 0.002], 3, BARK, lambda s: 0.7)
        ball(sh, FRUIT, at, 0.03, sides=15, rows=5, squash=1.5, shade=lambda s: 0.6 + 0.4 * s, wobble=star)
    prof = [(0.0, -0.004), (0.03, -0.004), (0.03, 0.004), (0.0, 0.004)]
    lathe_grid(sh, prof, 15, FRUIT, lambda s: 0.95, at=(0.12, -0.12, 0.03), wobble=star)
    finish("crop_starfruit", sh, mat, budget=2000)


def olives():
    k.empty_scene()
    rng = random.Random(1181)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#6A7E6A"), rgb("#9CAE98"), rgb("#D8E2D2"), rgb("#7A8E78"), 1183,
               veins=1, vein_slope=0.0, rib=0.08, rim_w=0.03, vein_w=0.015, mottle=0.06)
    paint_shine(img, 256, 256, 256, 128, rgb("#3A2440"), rgb("#6A4A72"), rgb("#E8D8EE"), 1184, at=(0.35, 0.7), size=0.18)
    paint_shine(img, 256, 384, 256, 128, rgb("#6A7A2E"), rgb("#A0B048"), rgb("#F0F4C8"), 1185, at=(0.35, 0.7), size=0.18)
    paint_band(img, 256, 0, 256, 128, rgb("#6A5A48"), rgb("#9A8A72"), 1186, mottle=0.2, streaks=0.5)
    paint_band(img, 256, 128, 256, 128, rgb("#4E5E4E"), rgb("#6E7E6C"), 1187, mottle=0.2, streaks=0.1)
    mat = shaded_material("olive_own", make_image("olive_pic", img), clip=True)
    LEAF, PURPLE, GREEN, BARK, CORE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)
    sh = Sheet("crop_olives")
    # (a gnarled twisted trunk: two strands winding round each other, then a loose crown)
    for ph in (0.0, math.pi):
        pts = [Vector((math.cos(ph + t * 3) * 0.018 + 0.02 * t, math.sin(ph + t * 3) * 0.018, -0.02 + 0.4 * t)) for t in [i / 6 for i in range(7)]]
        stalk(sh, pts, [0.016, 0.015, 0.014, 0.013, 0.012, 0.011, 0.01], 5, BARK, lambda s: 0.6 + 0.4 * s)
    c = Vector((0.02, 0, 0.45))
    core_crown(sh, rng, LEAF, CORE, c, 0.17, 80, 0.08, 0.016, flat=0.7, inner=(0.5, 0.85), shade=0.6, width=strap(0.016))
    for i in range(12):
        a = -math.pi / 2 + (i - 5.5) * 0.25
        D = Vector((math.cos(a), math.sin(a), 0))
        ball(sh, PURPLE if i % 3 else GREEN, c + D * 0.16 + UP * (0.03 * math.sin(i * 1.7) - 0.03), 0.016, sides=6, rows=4, squash=1.3, shade=lambda s: 0.6 + 0.4 * s)
    finish("crop_olives", sh, mat, budget=2000)


def moonflowers():
    k.empty_scene()
    rng = random.Random(1191)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2A6026"), rgb("#5A9A40"), rgb("#ACD48C"), rgb("#366A2E"), 1193,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.05)
    paint_shine(img, 256, 256, 256, 256, rgb("#E8ECE2"), rgb("#FFFFFF"), rgb("#FFFFFF"), 1194, at=(0.5, 0.5), size=0.35)
    paint_band(img, 256, 0, 256, 256, rgb("#B89A6A"), rgb("#DCC294"), 1195, mottle=0.1, streaks=0.4)
    mat = shaded_material("moonflower_own", make_image("moonflower_pic", img), clip=True)
    LEAF, WHITE, CANE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_moonflowers")
    # (a little frame of three canes tied at the top, the vine twining up it)
    tops = Vector((0, 0.03, 0.56))
    feet = [Vector((math.cos(a) * 0.14, 0.03 + math.sin(a) * 0.14, -0.02)) for a in (-math.pi / 2, math.pi / 6, 5 * math.pi / 6)]
    for f in feet:
        stalk(sh, [f, tops], [0.006, 0.005], 4, CANE, lambda s: 0.8)
    for n_, f in enumerate(feet):
        pts = [f.lerp(tops, t) + Vector((math.cos(t * 10 + n_) * 0.014, math.sin(t * 10 + n_) * 0.014, 0)) for t in [i / 9 for i in range(10)]]
        stalk(sh, pts, [0.004] * len(pts), 4, LEAF, lambda s: 0.6)
        for i, p_ in enumerate(pts[1:-1]):
            if i % 2:
                continue
            a = math.atan2(p_.y - 0.03, p_.x) + rng.uniform(-0.4, 0.4)
            L = rng.uniform(0.08, 0.095)
            leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.1), (L, -L * 0.05)], heart(0.065), 3, 3, LEAF, shade_leaf(0.5),
                 cup=0.2, flare=0.1, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i, base=tuple(p_))
    # (big white trumpets open on the front, facing out)
    for i, (x, z) in enumerate(((-0.07, 0.42), (0.06, 0.34), (0.0, 0.24), (-0.05, 0.18), (0.08, 0.48))):
        at = Vector((x, -0.1, z))
        prof = [(0.0, 0.0), (0.012, 0.0), (0.02, 0.025), (0.05, 0.05), (0.052, 0.054)]
        lathe_grid(sh, prof, 10, WHITE, lambda s: 0.75 + 0.25 * s, at=tuple(at))
    finish("crop_moonflowers", sh, mat, budget=2000)


coffee()
vanilla()
ginseng()
yam()
cocoa()
cherry_blossom()
saffron()
starfruit()
olives()
moonflowers()
