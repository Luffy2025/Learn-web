"""The Farm's grade 2 crops (docs/design/GARDEN_FARM_PRD.md stage 4b: levels 11 to 25). A Model Script: see
docs/BLENDER.md. Each is the ripe plant only: no mound (the farm draws one shared mound under every crop: the product
owner's "One shared mound"); its foot at the soil (z = 0); one material of its own; the young and growing crops are it
smaller (the farm's SIZE). Made as models/garden_growing.py's crops (crop_kit.py's helpers): every leaf a real curved
sheet, each material a painted picture times a vertex colour (soft shading).

Each crop's reference first (what makes it read as itself, seen from above at the farm's slant, beside its look-alikes):

  crop_corn         sweetcorn: two tall green stalks (about 1.15 m: a child looks up at it, as the sunflower), long
                    strap leaves arching out and drooping from the joints, alternate sides; a pale straw tassel of thin
                    spikes at the top; on each stalk an ear at the side, its green husk peeled back from a row of
                    golden-yellow kernels, a tuft of brown-gold silk at its tip. (Not a spring onion: broad flat leaves,
                    tall stalks, the yellow ear.)
  crop_watermelon   a big oblong watermelon lying on the soil (about 0.36 m long): light green with dark green jagged
                    stripes along it; a short curly stalk; its vine trailing out with deeply cut, lobed silver-green
                    leaves, a curly tendril and a small yellow flower. (Not the pumpkin: green, striped, long, no ribs;
                    not grade 3's melon: that's netted beige.)
  crop_grapes       grapes on a frame (about 1 m: two weathered posts and a crossbar, a wire between): a twisting brown
                    vine trunk up the middle, its arms along the crossbar; broad five-lobed leaves; four hanging bunches
                    of round deep purple grapes, cone-shaped, each on a short stem. Between its crops (it crops 4 times)
                    the plant stays standing: the farm draws crop_grapes_vine (the same frame, vine and leaves, no
                    bunches) full size until the next crop is ripe.

  crop_roses        a small rose bush (about 0.45 m): five woody stems, dark glossy serrated leaves in threes, four
                    deep red roses (a tight cup of petals in two rings round it) and a closed bud. (Not the tulips: a
                    bush, many petals, dark leaves.)
  crop_squash       a butternut squash (bell-shaped: a round end and a long neck, pale tan) lying on the soil, a
                    smaller one beside it, a trailing vine with big rounded speckled leaves. (Not the pumpkin: tan, long
                    necked; not the melon: smooth, no netting.)
  crop_onion        three golden-brown onions sitting half out of the soil, round and papery, their hollow green
                    leaves standing and flopping over, yellowing at the tips. (Not the spring onions: big round golden
                    bulbs, leaves flopped; not grade 3's garlic: white bulbs, flat leaves.)
  crop_blueberries  a small blueberry bush (about 0.4 m): thin red-brown stems, small oval leaves (a few turning
                    red), clusters of round dusky blue berries with a bloom. (Not the raspberries: a bush of small
                    round blue berries, not canes of red ones.)
  crop_beans        runner beans up a wigwam of three canes (about 1 m): vines twining up them, leaves in threes
                    (heart-shaped), long green pods hanging, small scarlet flowers. (Not the peas: taller, canes, long
                    flat pods, red flowers.)
  crop_peas         peas up twiggy pea sticks (about 0.75 m): pale blue-green rounded leaflets in pairs, curly
                    tendrils, fat green pods (one split open on its peas), small white flowers.

Materials (the game keeps "..._own" colours; each name one model's):
  corn_own          the corn's leaves, stalks, husks, kernels, silk and tassel
  watermelon_own    the watermelon's rind, stalk, vine, leaves, tendril and flower
  grape_own         the grapes' bunches, leaves, vine, frame posts and wire
  rose_own          the roses' petals, leaves and stems
  squash_own        the squash's skin, stalks, vine and leaves
  bulb_onion_own    the onions' bulbs and leaves
  blueberry_own     the blueberries' berries, leaves and stems
  bean_own          the beans' canes, vines, leaves, pods and flowers
  pea_own           the peas' sticks, vines, leaves, tendrils, pods, peas and flowers

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_crops_2
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, lathe_tilted, leaf, make_image, noise, paint_band,  # noqa: E402
                      paint_leaf, rgb, shaded_material, smooth, stalk)

opts = k.args()


def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


# ---------------------------------------------------------------------------
# Corn

def paint_kernels(img, x0, y0, w, h, seed):
    """Rows of plump golden kernels (u round the ear, v along it): each a rounded lump, lit on top, a darker seam."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rows, per = 14, 22
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    fu = u - np.floor(u) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 * 1.2 + fv ** 2)
    n = noise((h, w), seed, w * 0.4)
    base = rgb("#E8B12A") * (0.9 + 0.2 * n[..., None])
    lit = rgb("#FFE27A")
    seam = rgb("#9C6A12")
    body = smooth(0.5, 0.36, d)
    hi = smooth(0.28, 0.05, np.sqrt((fu + 0.12) ** 2 + (fv - 0.12) ** 2))
    col = seam[None, None, :] * (1 - body[..., None]) + base * body[..., None]
    col = col * (1 - 0.55 * hi[..., None]) + lit[None, None, :] * (0.55 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def corn():
    k.empty_scene()
    rng = random.Random(211)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a long strap leaf (mid green, a pale midrib, a paler rim; parallel lines, not a net of veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3F7D2F"), rgb("#6FAE48"), rgb("#B9DA8E"), rgb("#86BE5E"), 213,
               veins=0, rib=0.05, rim_w=0.04, mottle=0.08)
    # right: kernels, the husk, silk and tassel, the stalk
    paint_kernels(img, 256, 320, 256, 192, 215)
    paint_band(img, 256, 192, 256, 128, rgb("#8DB25A"), rgb("#D9E6A0"), 216, mottle=0.06, streaks=0.22, power=0.8)
    paint_band(img, 256, 128, 128, 64, rgb("#8A5A22"), rgb("#D8A54E"), 217, mottle=0.1, streaks=0.3)
    paint_band(img, 384, 128, 128, 64, rgb("#B39A55"), rgb("#EAD9A0"), 218, mottle=0.08, streaks=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#4C7E33"), rgb("#8DBA5E"), 219, mottle=0.06, streaks=0.12)
    mat = shaded_material("corn_own", make_image("corn_pic", img), clip=True)
    LEAF, KERNELS, HUSK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.625, 1.0, 1.0), (0.5, 0.375, 1.0, 0.625)
    SILK, TASSEL, STALK = (0.5, 0.25, 0.75, 0.375), (0.75, 0.25, 1.0, 0.375), (0.5, 0.0, 1.0, 0.25)

    sh = Sheet("crop_corn")

    def strap(w):
        return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)

    # (two stalks; each ear turned towards the front (-y), where the farm's camera looks from, one left, one right)
    for n, (fx, fy, H, a0, ea) in enumerate([(-0.06, 0.035, 0.94, 0.3, -2.1), (0.065, -0.04, 1.03, 1.9, -1.0)]):
        foot = Vector((fx, fy, -0.01))
        lean = Vector((rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0))
        path = [foot, foot + Vector((0, 0, H * 0.3)) + lean * 0.2, foot + Vector((0, 0, H * 0.62)) + lean * 0.55,
                foot + Vector((0, 0, H * 0.86)) + lean * 0.85, foot + Vector((0, 0, H)) + lean]
        stalk(sh, path, [0.016, 0.014, 0.012, 0.009, 0.006], 6, STALK, lambda s: 0.7 + 0.3 * s)

        def along(t):
            i = min(int(t * 4), 3)
            return path[i].lerp(path[i + 1], t * 4 - i)
        # the leaves: from the joints, alternate sides, arching out and drooping, the low ones longest
        for i in range(7):
            t = 0.14 + i * 0.1
            at = along(t)
            a = a0 + i * math.pi + rng.uniform(-0.35, 0.35)
            L = 0.38 - 0.03 * i
            leaf(sh, a, [(0.0, 0.0), (L * 0.22, L * 0.3), (L * 0.55, L * 0.36), (L * 0.85, L * 0.18), (L, -L * 0.02)],
                 strap(0.06 - 0.003 * i), 2, 7, LEAF, shade_leaf(0.55), cup=0.18, flare=0.1, ruffle=0.004,
                 round_tip=0.2, twist=rng.uniform(-0.6, 0.6), phase=i + n, base=tuple(at))
        # the tassel: thin straw spikes out of the top
        top = path[-1]
        for i in range(5):
            a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            ln = rng.uniform(0.09, 0.13)
            stalk(sh, [top, top + D * ln * 0.35 + UP * ln * 0.6, top + D * ln * 0.8 + UP * ln * 0.75],
                  [0.0035, 0.0028, 0.0015], 4, TASSEL, lambda s: 0.85 + 0.15 * s)
        stalk(sh, [top, top + UP * 0.12], [0.004, 0.0015], 4, TASSEL, lambda s: 0.9)
        # the ear: at the side, leaning out; its husk peeled back from the kernels; silk at its tip
        D = Vector((math.cos(ea), math.sin(ea), 0))
        side = Vector((-D.y, D.x, 0))
        base = along(0.5) + D * 0.012
        tilt = 0.55
        prof = [(0.014, 0.0), (0.03, 0.03), (0.034, 0.085), (0.031, 0.145), (0.022, 0.185), (0.007, 0.2)]
        lathe_tilted(sh, prof, 8, KERNELS, lambda s: 0.8 + 0.2 * math.sin(math.pi * s), base, tuple(side), tilt)
        axis = (D * math.sin(tilt) + UP * math.cos(tilt)).normalized()
        for j in range(3):
            ha = ea + TAU * j / 3 + 0.4
            leaf(sh, ha, [(0.0, 0.0), (0.022, 0.07), (0.034, 0.12), (0.07, 0.145)], lambda s: 0.036 * (1 - 0.6 * s) + 0.004, 2, 4,
                 HUSK, shade_leaf(0.7), cup=0.4, flare=0.3, round_tip=0.5, base=tuple(base + axis * 0.01))
        tip = base + axis * 0.2
        for j in range(4):
            a = TAU * j / 4 + rng.uniform(-0.3, 0.3)
            Dj = Vector((math.cos(a), math.sin(a), 0))
            stalk(sh, [tip, tip + axis * 0.03 + Dj * 0.012, tip + axis * 0.045 + Dj * 0.03 - UP * 0.01],
                  [0.0025, 0.002, 0.001], 3, SILK, lambda s: 0.9)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_corn", opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Watermelon

def paint_rind(img, x0, y0, w, h, seed):
    """A watermelon's skin: light green with dark green jagged stripes running along it (u round, v along)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    wob = 0.035 * np.sin(v * 23 + seed) + 0.02 * np.sin(v * 51 + 2 * seed) + 0.03 * (n - 0.5)
    s = np.abs(np.sin((u + wob) * math.pi * 9))
    stripe = smooth(0.55, 0.35, s)
    light, dark = rgb("#A6CF74"), rgb("#2C6326")
    col = light[None, None, :] * (1 - stripe[..., None]) + dark[None, None, :] * stripe[..., None]
    col = col * (0.92 + 0.16 * n[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def watermelon():
    k.empty_scene()
    rng = random.Random(223)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a deeply cut, lobed leaf (silver-green, pale veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4E7F3E"), rgb("#86B26C"), rgb("#CFE3B8"), rgb("#9DC487"), 225,
               veins=6, vein_slope=1.0, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.12, frill=7, cut=0.3)
    paint_rind(img, 256, 192, 256, 320, 226)
    paint_band(img, 256, 64, 256, 128, rgb("#4D6E2C"), rgb("#7EA352"), 227, mottle=0.08, streaks=0.1)
    paint_band(img, 256, 0, 256, 64, rgb("#E9B820"), rgb("#FFE35A"), 228, mottle=0.05)
    mat = shaded_material("watermelon_own", make_image("watermelon_pic", img), clip=True)
    LEAF, RIND, VINE, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)

    sh = Sheet("crop_watermelon")
    # the melon: an oblong lying on the soil along x, a little sunk in
    L, R = 0.36, 0.125
    prof = [(0.0, 0.0)] + [(R * math.sin(math.pi * t) ** 0.85, L * t) for t in (0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92)] + [(0.0, L)]
    centre = Vector((-L / 2, 0.01, R * 0.82))
    lathe_tilted(sh, prof, 16, RIND, lambda s: 0.72 + 0.28 * math.sin(math.pi * s) ** 0.5, centre, (0, 1, 0), math.pi / 2)
    # its stalk: short and curly at the end towards the vine
    end = centre + Vector((L, 0, 0.01))
    stalk(sh, [end - Vector((0.01, 0, 0)), end + Vector((0.025, 0.01, 0.025)), end + Vector((0.045, -0.005, 0.03))],
          [0.008, 0.006, 0.004], 5, VINE, lambda s: 0.8, cap_top=True)
    # the vine: trailing from the stalk end across the soil
    vine = [end + Vector((0.03, 0.0, -0.06)), Vector((0.25, 0.08, 0.02)), Vector((0.3, 0.2, 0.012)), Vector((0.2, 0.3, 0.008)),
            Vector((0.05, 0.3, 0.006))]
    stalk(sh, vine, [0.008, 0.007, 0.006, 0.005, 0.004], 5, VINE, lambda s: 0.65 + 0.35 * s)

    def lobed(w):
        return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.6

    for i, (at, a, size) in enumerate([(vine[1], 0.4, 0.17), (vine[2], 1.9, 0.16), (vine[3], 2.6, 0.15),
                                       (Vector((-0.05, -0.12, 0.01)), 4.4, 0.16), (Vector((0.12, -0.1, 0.01)), 5.4, 0.14)]):
        leaf(sh, a, [(0.0, 0.0), (size * 0.15, size * 0.3), (size * 0.5, size * 0.38), (size * 0.85, size * 0.25),
                     (size, size * 0.18)], lobed(size * 0.85), 4, 6, LEAF, shade_leaf(0.55), cup=0.3, flare=0.2,
             ruffle=0.004, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i * 1.7, base=tuple(Vector(at) + Vector((0, 0, 0.004))))
    curl = [vine[2] + Vector((0.018 * math.cos(t * 6), 0.018 * math.sin(t * 6), 0.012 + 0.03 * t)) for t in [i / 8 for i in range(9)]]
    stalk(sh, curl, [0.0022] * len(curl), 4, VINE, lambda s: 0.8)
    # a small yellow flower on the vine
    c = vine[3] + Vector((0, 0, 0.03))
    for p in range(5):
        leaf(sh, TAU * p / 5 + 0.3, [(0.0, 0.0), (0.01, 0.004), (0.02, 0.0)], lambda s: 0.004 + 0.011 * math.sin(math.pi * s), 1, 2,
             FLOWER, lambda s, a: 0.95, cup=0.15, round_tip=1.0, base=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_watermelon", opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Grapes on a frame

def paint_grapes(img, x0, y0, w, h, seed):
    """A bunch's skin: round deep purple grapes packed close, each lit on its upper side with a bloom (u round, v up)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    per, rows = 9, 10
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(0.52, 0.4, d)
    deep, grape, bloom = rgb("#24102F"), rgb("#5B2E7E"), rgb("#B7A3D6")
    col = deep[None, None, :] * (1 - body[..., None]) + (grape * (0.85 + 0.3 * n[..., None])) * body[..., None]
    hi = smooth(0.22, 0.04, np.sqrt((fu + 0.13) ** 2 + (fv - 0.15) ** 2)) * body
    col = col * (1 - 0.6 * hi[..., None]) + bloom[None, None, :] * (0.6 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def grapes(bunches=True):
    """The grapes on their frame; bunches=False: the vine between its crops (the product owner's "Vine stays, grapes
    regrow": the farm draws this, full size, until the next crop is ripe)."""
    k.empty_scene()
    rng = random.Random(233)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a broad five-lobed leaf (mid green, strong pale veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E7A30"), rgb("#74AD4C"), rgb("#C2DD9A"), rgb("#8FC064"), 235,
               veins=5, vein_slope=1.3, rib=0.07, rim_w=0.05, vein_w=0.02, mottle=0.1, frill=5, cut=0.24)
    paint_grapes(img, 256, 256, 256, 256, 236)
    # right middle: the frame's weathered posts; right bottom: the vine's bark and the wire
    paint_band(img, 256, 96, 256, 160, rgb("#8C7356"), rgb("#CDB490"), 237, mottle=0.08, streaks=0.18, power=0.6)
    paint_band(img, 256, 16, 256, 80, rgb("#4E3A28"), rgb("#8A6B4C"), 238, mottle=0.12, streaks=0.3)
    paint_band(img, 256, 0, 256, 16, rgb("#7E8388"), rgb("#B9BEC2"), 239, mottle=0.02)
    mat = shaded_material("grape_own", make_image("grape_pic", img), clip=True)
    LEAF, BUNCH = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    WOOD, BARK, WIRE = (0.5, 0.1875, 1.0, 0.5), (0.5, 0.03125, 1.0, 0.1875), (0.5, 0.0, 1.0, 0.03125)

    sh = Sheet("crop_grapes")
    H, X = 0.98, 0.27
    # the frame: two posts, a crossbar on top, a wire between them lower down
    for x in (-X, X):
        stalk(sh, [(x, 0.0, -0.02), (x, 0.0, H * 0.5), (x, 0.0, H + 0.02)], [0.018, 0.017, 0.016], 4, WOOD, lambda s: 0.75 + 0.25 * s, cap_top=True)
    stalk(sh, [(-X - 0.05, 0.0, H - 0.01), (0.0, 0.0, H - 0.005), (X + 0.05, 0.0, H - 0.01)], [0.014, 0.014, 0.014], 4, WOOD,
          lambda s: 0.9, cap_top=True)
    stalk(sh, [(-X, 0.0, H * 0.58), (X, 0.0, H * 0.58)], [0.003, 0.003], 3, WIRE, lambda s: 0.9)
    # the vine: a twisting trunk up the middle, its two arms along the crossbar
    trunk = [Vector((0.02, 0.02, -0.02)), Vector((-0.02, 0.0, 0.2)), Vector((0.025, -0.01, 0.42)), Vector((-0.015, 0.01, 0.65)),
             Vector((0.01, 0.0, H - 0.06))]
    stalk(sh, trunk, [0.024, 0.02, 0.017, 0.014, 0.012], 6, BARK, lambda s: 0.65 + 0.35 * s)
    for sgn in (-1, 1):
        arm = [trunk[-1], Vector((sgn * 0.12, 0.0, H - 0.035)), Vector((sgn * 0.24, 0.005, H - 0.03)), Vector((sgn * (X + 0.04), 0.0, H - 0.04))]
        stalk(sh, arm, [0.012, 0.01, 0.008, 0.006], 5, BARK, lambda s: 0.7 + 0.3 * s)

    def palm(w):
        return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.03 + s * 0.97)) ** 0.5

    # the leaves: along the arms and the top, facing out to the front and back, some drooping over the wire
    spots = [(-0.22, 0.95, 4.9), (-0.1, 1.0, 1.4), (0.05, 0.96, 4.6), (0.18, 1.0, 1.7), (0.27, 0.92, 4.3),
             (-0.27, 0.9, 1.9), (0.0, 0.85, 1.2), (-0.15, 0.78, 4.7), (0.14, 0.8, 1.5), (0.02, 0.62, 4.5), (-0.05, 0.45, 1.3)]
    for i, (x, z, a) in enumerate(spots):
        size = rng.uniform(0.12, 0.15)
        leaf(sh, a + rng.uniform(-0.25, 0.25), [(0.0, 0.0), (size * 0.2, size * 0.15), (size * 0.6, size * 0.05), (size, -size * 0.25)],
             palm(size * 1.0), 4, 5, LEAF, shade_leaf(0.55), cup=0.25, flare=0.25, ruffle=0.004, round_tip=0.35,
             twist=rng.uniform(-0.5, 0.5), phase=i * 1.3, base=(x, 0.0, z))
    # the bunches: cone-shaped, hanging from the arms on short stems, a few loose grapes at their tips
    for i, (x, y, z0, L) in enumerate([] if not bunches else [(-0.19, -0.04, 0.9, 0.17), (-0.06, 0.05, 0.92, 0.15), (0.08, -0.05, 0.91, 0.18), (0.21, 0.03, 0.89, 0.15)]):
        top = Vector((x, y, z0))
        stalk(sh, [Vector((x * 0.9, 0.0, H - 0.04)), top + Vector((0, 0, 0.02))], [0.004, 0.0035], 4, BARK, lambda s: 0.8)
        prof = [(0.0, 0.0), (0.012, 0.01)] + [(0.055 * (1 - t) ** 0.8 + 0.008, -L * t) for t in (0.1, 0.35, 0.6, 0.85)] + [(0.0, -L)]
        lathe_grid(sh, [(r, top.z + zz) for r, zz in prof][::-1], 10, BUNCH, lambda s: 0.7 + 0.3 * s, at=(x, y, 0),
                   wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.12 * math.sin(5 * th + p) * math.sin(math.pi * s), 0.0))
        for j in range(3):
            a = TAU * j / 3 + i
            g = top + Vector((0.025 * math.cos(a), 0.025 * math.sin(a), -L * (0.7 + 0.08 * j)))
            lathe_grid(sh, [(0.0, -0.013), (0.011, -0.008), (0.013, 0.0), (0.011, 0.008), (0.0, 0.013)], 6, BUNCH,
                       lambda s: 0.75 + 0.25 * s, at=tuple(g))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_grapes" if bunches else "crop_grapes_vine", opts, budget=3100, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Small shared shapes

def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None):
    """A small round fruit (a berry, a pea), r across (half), squashed or stretched upright."""
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at))


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


def heartw(w):
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)


def helix(foot, top, turns, r, n=10, phase=0.0):
    """Points twining round the line from foot to top (a vine up a cane)."""
    out = []
    for i in range(n + 1):
        t = i / n
        a = phase + TAU * turns * t
        out.append(foot.lerp(top, t) + Vector((r * math.cos(a), r * math.sin(a), 0)))
    return out


# ---------------------------------------------------------------------------
# Roses

def roses():
    k.empty_scene()
    rng = random.Random(241)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#244E22"), rgb("#3F7A32"), rgb("#86B46A"), rgb("#356A2C"), 243,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.12, frill=11, cut=0.06)
    paint_band(img, 256, 256, 256, 256, rgb("#8E0F24"), rgb("#E8344A"), 244, mottle=0.08, streaks=0.18, power=0.7)
    paint_band(img, 256, 96, 256, 160, rgb("#3D5E28"), rgb("#6E9442"), 245, mottle=0.06, streaks=0.1)
    paint_band(img, 256, 0, 256, 96, rgb("#4A3A22"), rgb("#7E6A42"), 246, mottle=0.08, streaks=0.2)
    mat = shaded_material("rose_own", make_image("rose_pic", img), clip=True)
    LEAF, PETAL, GREEN, WOOD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0, 1.0, 0.1875)

    sh = Sheet("crop_roses")
    tips = []
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.26, 0.34)
        out = rng.uniform(0.09, 0.15)
        foot = Vector((0, 0, -0.01))
        mid = foot + D * out * 0.45 + UP * h * 0.55
        tip = foot + D * out + UP * h
        stalk(sh, [foot, mid, tip], [0.008, 0.006, 0.004], 5, WOOD, lambda s: 0.7 + 0.3 * s)
        tips.append(tip)
        for t in (0.22, 0.42, 0.62, 0.8):
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            la = a + rng.choice((-1, 1)) * 1.1
            for j, d in enumerate((-0.5, 0.0, 0.5)):
                size = 0.062 if j == 1 else 0.05
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.4, size * 0.15), (size, size * 0.05)], oval(size * 0.62), 2, 3, LEAF,
                     shade_leaf(0.6), cup=0.25, flare=0.15, round_tip=0.6, twist=rng.uniform(-0.3, 0.3), phase=i + j, base=tuple(at))
    # four roses and a bud on the tips: a tight cup, then two rings of petals round it
    for i, tip in enumerate(tips):
        c = tip + Vector((0, 0, 0.005))
        if i == 4:
            ball(sh, PETAL, c + Vector((0, 0, 0.015)), 0.012, sides=6, rows=3, squash=1.6)
            for j in range(3):
                leaf(sh, TAU * j / 3, [(0.0, 0.0), (0.008, 0.012), (0.01, 0.026)], lambda s: 0.008 * (1 - s) + 0.002, 1, 2, GREEN,
                     lambda s, a_: 0.85, cup=0.4, base=tuple(c))
            continue
        lathe_grid(sh, [(0.007, 0.0), (0.019, 0.014), (0.023, 0.031), (0.014, 0.04), (0.0, 0.035)], 8, PETAL,
                   lambda s: 0.55 + 0.45 * s, at=tuple(c))
        for ring, (n, ln, w, up) in enumerate([(5, 0.036, 0.038, 0.034), (6, 0.048, 0.046, 0.022)]):
            for j in range(n):
                a = TAU * (j + 0.5 * ring) / n + rng.uniform(-0.1, 0.1)
                leaf(sh, a, [(0.0, 0.0), (ln * 0.4, up * 0.7), (ln * 0.8, up), (ln, up * 0.75)], lambda s, w=w: 0.006 + w * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.7,
                     2, 3, PETAL, lambda s, a_: 0.65 + 0.35 * s, cup=0.5, flare=0.25, round_tip=0.9, base=tuple(c + Vector((0, 0, 0.004 * ring))))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_roses", opts, budget=1800, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Squash (butternut)

def squash():
    k.empty_scene()
    rng = random.Random(251)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3C6B2C"), rgb("#6F9C48"), rgb("#C6DBA8"), rgb("#86B062"), 253,
               veins=5, vein_slope=1.2, rib=0.07, rim_w=0.05, vein_w=0.018, mottle=0.16, frill=4, cut=0.1)
    paint_band(img, 256, 192, 256, 320, rgb("#CF9F62"), rgb("#F2D49E"), 254, mottle=0.06, streaks=0.1, power=0.8)
    paint_band(img, 256, 0, 256, 192, rgb("#5E6A2E"), rgb("#8EA25A"), 255, mottle=0.08, streaks=0.12)
    mat = shaded_material("squash_own", make_image("squash_pic", img), clip=True)
    LEAF, SKIN, VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.0, 1.0, 0.375)

    sh = Sheet("crop_squash")
    prof = [(0.0, 0.0), (0.045, 0.008), (0.072, 0.04), (0.074, 0.085), (0.058, 0.13), (0.044, 0.17), (0.04, 0.22),
            (0.036, 0.255), (0.014, 0.275), (0.0, 0.278)]
    for scale_, at, ang, rot in [(1.0, Vector((-0.12, -0.02, 0.064)), math.pi / 2, 0.0), (0.7, Vector((0.05, 0.13, 0.045)), math.pi / 2, 0.0)]:
        p2 = [(r * scale_, z * scale_) for r, z in prof]
        lathe_tilted(sh, p2, 12, SKIN, lambda s: 0.7 + 0.3 * math.sin(math.pi * min(1.0, s * 1.3)) ** 0.5, at, (0, 1, 0), ang)
        end = at + Vector((0.278 * scale_, 0, 0.0))
        stalk(sh, [end, end + Vector((0.02, 0.005, 0.012)), end + Vector((0.035, 0.0, 0.01))], [0.009 * scale_, 0.008 * scale_, 0.007 * scale_],
              5, VINE, lambda s: 0.8, cap_top=True)
    vine = [Vector((0.17, -0.02, 0.01)), Vector((0.26, 0.06, 0.012)), Vector((0.24, 0.22, 0.01)), Vector((0.1, 0.28, 0.008)), Vector((-0.08, 0.24, 0.006))]
    stalk(sh, vine, [0.009, 0.008, 0.007, 0.006, 0.005], 5, VINE, lambda s: 0.65 + 0.35 * s)

    def round_lobed(w):
        return lambda s: 0.006 + (w - 0.006) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.5

    for i, (at, a, size) in enumerate([(vine[1], 5.6, 0.18), (vine[2], 0.6, 0.17), (vine[3], 1.5, 0.17), (vine[4], 2.6, 0.15),
                                       (Vector((-0.16, -0.13, 0.008)), 3.9, 0.16)]):
        leaf(sh, a, [(0.0, 0.0), (size * 0.15, size * 0.35), (size * 0.5, size * 0.42), (size * 0.85, size * 0.3), (size, size * 0.2)],
             round_lobed(size * 0.95), 4, 6, LEAF, shade_leaf(0.55), cup=0.3, flare=0.2, ruffle=0.005, round_tip=0.4,
             twist=rng.uniform(-0.4, 0.4), phase=i * 1.1, base=tuple(Vector(at) + Vector((0, 0, 0.004))))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_squash", opts, budget=1800, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Onions

def onion():
    k.empty_scene()
    rng = random.Random(261)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a hollow leaf's surface (deep green at its foot, yellowing towards its tip)
    paint_band(img, 0, 0, 256, 512, rgb("#3E7A34"), rgb("#B7C25A"), 263, mottle=0.06, streaks=0.12, power=1.6)
    # right: the bulb's papery skin (golden brown, fine streaks)
    paint_band(img, 256, 0, 256, 512, rgb("#9A5A22"), rgb("#E6B566"), 264, mottle=0.08, streaks=0.3, power=0.9)
    mat = shaded_material("bulb_onion_own", make_image("bulb_onion_pic", img), clip=False)
    LEAF, BULB = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)

    sh = Sheet("crop_onion")
    for n, (x, y, r) in enumerate([(-0.07, 0.03, 0.048), (0.07, 0.05, 0.044), (0.0, -0.075, 0.05)]):
        c = Vector((x, y, -0.012))
        prof = [(0.0, -0.005), (r * 0.6, 0.0), (r, r * 0.5), (r * 0.92, r * 1.0), (r * 0.45, r * 1.35), (r * 0.18, r * 1.6)]
        lathe_grid(sh, prof, 10, BULB, lambda s: 0.68 + 0.32 * math.sin(math.pi * min(1.0, s * 1.1)), at=tuple(c),
                   wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.04 * math.sin(3 * th + p), 0.0))
        neck = c + Vector((0, 0, r * 1.55))
        for j in range(5):
            a = TAU * j / 5 + rng.uniform(-0.3, 0.3) + n
            D = Vector((math.cos(a), math.sin(a), 0))
            h = rng.uniform(0.18, 0.3)
            flop = j % 2 == 0
            mid = neck + D * 0.03 + UP * h * (0.6 if flop else 0.55)
            tip = (mid + D * 0.16 - UP * 0.1) if flop else (neck + D * 0.06 + UP * h)
            stalk(sh, [neck, mid, tip], [0.006, 0.005, 0.002], 5, LEAF, lambda s: 0.7 + 0.3 * s)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_onion", opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Blueberries

def blueberries():
    k.empty_scene()
    rng = random.Random(271)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3D6E35"), rgb("#6E9C52"), rgb("#A8C98A"), rgb("#5F8F48"), 273,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.1)
    paint_band(img, 256, 256, 256, 256, rgb("#2C3A70"), rgb("#7487C2"), 274, mottle=0.14, power=1.3)
    paint_band(img, 256, 0, 256, 256, rgb("#5A2E22"), rgb("#9A5A3E"), 275, mottle=0.08, streaks=0.15)
    mat = shaded_material("blueberry_own", make_image("blueberry_pic", img), clip=True)
    LEAF, BERRY, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)

    sh = Sheet("crop_blueberries")
    for i in range(7):
        a = TAU * i / 7 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.24, 0.33)
        out = rng.uniform(0.08, 0.15)
        foot = Vector((0, 0, -0.01))
        mid = foot + D * out * 0.5 + UP * h * 0.6
        tip = foot + D * out + UP * h
        stalk(sh, [foot, mid, tip], [0.007, 0.005, 0.0025], 4, STEM, lambda s: 0.7 + 0.3 * s)
        for j, t in enumerate((0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.0)):
            at = foot.lerp(mid, t / 0.6) if t < 0.6 else mid.lerp(tip, (t - 0.6) / 0.4)
            red = (1.25, 0.75, 0.6) if (i + j) % 6 == 0 else (1, 1, 1)
            leaf(sh, a + (j % 2 - 0.5) * 2.2 + rng.uniform(-0.3, 0.3), [(0.0, 0.0), (0.022, 0.012), (0.05, 0.004)], oval(0.032), 2, 3, LEAF, shade_leaf(0.65),
                 cup=0.2, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at), tint=red)
        if i % 3 != 2:
            hang = mid.lerp(tip, 0.6)
            for b in range(5):
                ba = TAU * b / 5 + i
                ball(sh, BERRY, hang + Vector((0.013 * math.cos(ba), 0.013 * math.sin(ba), -0.012 - 0.006 * (b % 2))), 0.009, sides=5, rows=3)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_blueberries", opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Runner beans up a wigwam of canes

def beans():
    k.empty_scene()
    rng = random.Random(281)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A7230"), rgb("#6CA548"), rgb("#B0D488"), rgb("#7EB45A"), 283,
               veins=6, vein_slope=1.0, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1)
    paint_band(img, 256, 256, 256, 256, rgb("#86C24A"), rgb("#C8EA86"), 284, mottle=0.08, streaks=0.1)
    paint_band(img, 256, 96, 256, 160, rgb("#B49A62"), rgb("#E2CE98"), 285, mottle=0.05, streaks=0.2)
    paint_band(img, 256, 32, 256, 64, rgb("#C4161C"), rgb("#FF4A3A"), 286, mottle=0.05)
    paint_band(img, 256, 0, 256, 32, rgb("#3E6A2A"), rgb("#6E9A44"), 287, mottle=0.05)
    mat = shaded_material("bean_own", make_image("bean_pic", img), clip=True)
    LEAF, POD, CANE, FLOWER, VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0625, 1.0, 0.1875), (0.5, 0.0, 1.0, 0.0625)

    sh = Sheet("crop_beans")
    top = Vector((0, 0, 1.0))
    feet = [Vector((0.2 * math.cos(a), 0.2 * math.sin(a), -0.02)) for a in (0.5, 0.5 + TAU / 3, 0.5 + 2 * TAU / 3)]
    for f in feet:
        stalk(sh, [f, f.lerp(top, 0.5), top + (top - f) * 0.08], [0.008, 0.007, 0.006], 4, CANE, lambda s: 0.8 + 0.2 * s, cap_top=True)
    for n, f in enumerate(feet):
        pts = helix(f + Vector((0, 0, 0.02)), f.lerp(top, 0.92), 2.2, 0.012, n=12, phase=n)
        stalk(sh, pts, [0.005] * len(pts), 4, VINE, lambda s: 0.8)
        for j, t in enumerate((0.14, 0.27, 0.4, 0.53, 0.66, 0.79, 0.92)):
            at = f.lerp(top, t * 0.92)
            out = (Vector((at.x, at.y, 0))).normalized() if Vector((at.x, at.y, 0)).length > 1e-3 else Vector((1, 0, 0))
            a = math.atan2(out.y, out.x) + rng.uniform(-0.7, 0.7)
            for d in (-0.55, 0.0, 0.55):
                size = 0.09 if d == 0 else 0.075
                leaf(sh, a + d, [(0.0, 0.0), (size * 0.3, size * 0.05), (size, -size * 0.2)], heartw(size * 0.8), 2, 3, LEAF,
                     shade_leaf(0.6), cup=0.2, flare=0.15, round_tip=0.5, twist=rng.uniform(-0.3, 0.3), phase=j + d, base=tuple(at))
        out0 = Vector((f.x, f.y, 0)).normalized() * 0.03
        for j, t in enumerate((0.35, 0.5, 0.63, 0.76)):
            at = f.lerp(top, t) + out0 + Vector((rng.uniform(-0.015, 0.015), rng.uniform(-0.015, 0.015), 0))
            bend = out0 * 0.4 + Vector((rng.uniform(-0.01, 0.01), rng.uniform(-0.01, 0.01), 0))
            stalk(sh, [at, at + bend - UP * 0.09, at + bend * 2.2 - UP * 0.19], [0.008, 0.0085, 0.004], 5, POD, lambda s: 0.75 + 0.25 * s)
        for t in (0.58, 0.84):
            fl = f.lerp(top, t) + out0 * 1.2
            for j in range(4):
                leaf(sh, TAU * j / 4 + n, [(0.0, 0.0), (0.012, 0.008), (0.022, 0.004)], lambda s: 0.005 + 0.012 * math.sin(math.pi * s), 1, 2,
                     FLOWER, lambda s, a_: 0.95, cup=0.3, round_tip=1.0, base=tuple(fl))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_beans", opts, budget=2400, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Peas up twiggy sticks

def peas():
    k.empty_scene()
    rng = random.Random(291)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#5E8E5A"), rgb("#9CC496"), rgb("#D2E6CC"), rgb("#A9CDA2"), 293,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.06, vein_w=0.012, mottle=0.08)
    paint_band(img, 256, 256, 256, 256, rgb("#6E9E40"), rgb("#B4D870"), 294, mottle=0.08, power=0.8)
    paint_band(img, 256, 96, 256, 160, rgb("#6A5236"), rgb("#9C8058"), 295, mottle=0.1, streaks=0.25)
    paint_band(img, 256, 32, 256, 64, rgb("#EDEDE6"), rgb("#FFFFFF"), 296, mottle=0.03)
    paint_band(img, 256, 0, 256, 32, rgb("#6E9A4E"), rgb("#9CC07A"), 297, mottle=0.05)
    mat = shaded_material("pea_own", make_image("pea_pic", img), clip=True)
    LEAF, POD, STICK, FLOWER, VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0625, 1.0, 0.1875), (0.5, 0.0, 1.0, 0.0625)

    sh = Sheet("crop_peas")
    # the pea sticks: three twiggy branches pushed into the soil, a few side twigs
    for n, (x, y, h) in enumerate([(-0.1, 0.05, 0.78), (0.1, 0.06, 0.74), (0.0, -0.1, 0.8)]):
        f = Vector((x, y, -0.02))
        t = f + Vector((rng.uniform(-0.04, 0.04), rng.uniform(-0.04, 0.04), h))
        stalk(sh, [f, f.lerp(t, 0.5) + Vector((0.01, 0, 0)), t], [0.005, 0.0035, 0.0015], 4, STICK, lambda s: 0.8)
        for j, tt in enumerate((0.45, 0.65, 0.82)):
            at = f.lerp(t, tt)
            a = rng.uniform(0, TAU)
            stalk(sh, [at, at + Vector((0.07 * math.cos(a), 0.07 * math.sin(a), 0.06))], [0.003, 0.0012], 3, STICK, lambda s: 0.8)
        # its vine: climbing up beside it, leaflets in pairs, curly tendrils
        pts = helix(f + Vector((0.015, 0, 0.02)), t - Vector((0, 0, 0.05)), 1.4, 0.02, n=10, phase=n)
        stalk(sh, pts, [0.004] * len(pts), 4, VINE, lambda s: 0.85)
        for j in range(1, 11):
            at = pts[j]
            a = rng.uniform(0, TAU)
            for d in (-1, 1):
                leaf(sh, a + d * 1.2, [(0.0, 0.0), (0.03, 0.014), (0.058, 0.0)], oval(0.042), 2, 3, LEAF, shade_leaf(0.65),
                     cup=0.25, round_tip=0.8, twist=rng.uniform(-0.3, 0.3), phase=j, base=tuple(at))
            if j % 4 == 1:
                curl = [at + Vector((0.012 * math.cos(q * 5 + a), 0.012 * math.sin(q * 5 + a), 0.02 + 0.03 * q)) for q in [i / 6 for i in range(7)]]
                stalk(sh, curl, [0.0015] * len(curl), 3, VINE, lambda s: 0.85)
        # two fat pods hanging; a white flower
        for j, tt in enumerate((0.42, 0.68)):
            at = pts[int(tt * 10)] + Vector((0.02, 0.0, 0.0))
            pod = [(0.0, 0.0), (0.012, -0.015), (0.016, -0.05), (0.015, -0.09), (0.007, -0.115), (0.0, -0.12)]
            lathe_grid(sh, pod, 6, POD, lambda s: 0.7 + 0.3 * s, at=tuple(at))
        fl = pts[8] + Vector((0, 0.015, 0.01))
        for d in (-1, 1):
            leaf(sh, d * 1.3 + n, [(0.0, 0.0), (0.008, 0.008), (0.012, 0.014)], lambda s: 0.004 + 0.01 * math.sin(math.pi * s), 1, 2,
                 FLOWER, lambda s, a_: 0.95, cup=0.4, round_tip=1.0, base=tuple(fl))
    # one pod split open, lying on the soil at the front, its peas showing
    o = Vector((0.02, -0.2, 0.012))
    for d in (-1, 1):
        leaf(sh, 0.0, [(-0.05, 0.0), (0.0, 0.004), (0.05, 0.0)], lambda s: 0.002 + 0.016 * math.sin(math.pi * s), 2, 4, POD,
             shade_leaf(0.7), cup=0.6, base=tuple(o + Vector((0, d * 0.008, 0))), twist=d * 0.8)
    for j in range(4):
        ball(sh, POD, o + Vector((-0.033 + 0.022 * j, 0, 0.004)), 0.008, sides=5, rows=3)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_peas", opts, budget=2400, smooth_angle=60, keep_origin=True)


corn()
watermelon()
grapes()
grapes(bunches=False)
roses()
squash()
onion()
blueberries()
beans()
peas()
