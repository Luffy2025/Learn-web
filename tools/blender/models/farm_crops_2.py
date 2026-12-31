"""(The farm rework, stage 3a2: this script builds only the grapes now (crop_grapes, crop_grapes_vine: a special plant, remade
in stage 3e); corn, roses, watermelon, squash, onion, blueberries, beans and peas moved, with their stage looks, to
farm_g2_bulbs.py, farm_g2_vines.py, farm_g2_bushes.py and farm_g2_climbers.py. Their old notes below are kept for the
record.)

The Farm's grade 2 crops (docs/design/GARDEN_FARM_PRD.md stage 4b: levels 11 to 25). A Model Script: see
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


grapes()
grapes(bunches=False)
