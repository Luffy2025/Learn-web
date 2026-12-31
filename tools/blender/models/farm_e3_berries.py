"""The travel crops' cloudberries, bluebells and cape gooseberry, remade with their growing stages (the farm rework's
stage 3e3: docs/design/GARDEN_FARM_REWORK_PRD.md R9, GARDEN_FARM_REWORK_TASKS.md "Stage 3e"). A Model Script: see
docs/BLENDER.md. Real plants from the pet's trip places (not fantastical), remade from farm_crops_8.py's. Each crop
three models: the ripe one, its "leafy" look (young: leaves only, no flowers or produce) and its "bloom" look (growing:
its buds or flowers, never the ripe produce's colour). No soil of their own: the farm draws its shared mound under
them; the foot at the soil (z = 0). Made with crop_kit.py's helpers (as farm_g67_flowers.py's).

  crop_cloudberries           Snowcap Village's cloudberries (about 0.28 m, 0.33 m across): a low clump of round,
                              softly five-lobed, crinkled leaves on short stalks, and big amber-orange berries (bumpy
                              with drupelets, bigger than life, the brightest part) held up singly on upright stems
                              over them, each on a little green star of sepals.
                              (Not the raspberries: no tall brown canes, no red berries tucked among toothed leaves;
                              not the strawberries: no leaves in threes, no red berries lying on the mound. In
                              greyscale the berries are pale balls standing in a row over a low dark round clump.)
  crop_cloudberries_leafy     young: a small low clump of the round lobed leaves, about 0.12 m.
  crop_cloudberries_bloom     growing: the full clump with big white five-petal flowers held up singly on the stems
                              (a yellow-green middle), never amber.
  crop_bluebells              Bluebell Valley's bluebells (about 0.33 m, 0.44 m across): a clump of long glossy dark
                              strap leaves arching out, and stems bowing over at their tops, hung along one side with
                              big nodding violet-blue bells (their pale lips curled back: the brightest part).
                              (Not the lavender: no grey-green mound, no upright spikes; not the flax: no thin upright
                              stems with flat flowers looking up. In greyscale: a low dark fountain of straps with
                              hooked stems and drooping bells.)
  crop_bluebells_leafy        young: a tuft of the strap leaves, more upright and shorter, about 0.14 m.
  crop_bluebells_bloom        growing: the leaves and the bowing stems hung with tight slim green-tinged buds, no blue.
  crop_cape_gooseberry        Lantern Market's cape gooseberry (about 0.5 m, 0.45 m across): a soft bushy plant of
                              heart-shaped leaves on many stems from the foot (no trunk), papery straw-beige husks
                              with dark veins hanging round its outside, and three husks split open into stars on
                              their bright orange berries (bigger than life: the brightest part).
                              (Not the lantern tree: no trunk under a crown, no big golden glowing lanterns, the husks
                              smaller and papery on a leafy bush; not the tomatoes: no cane tripod, no red fruit in
                              trusses. In greyscale: a dark leafy dome, small pale veined husks round its rim.)
  crop_cape_gooseberry_leafy  young: a smaller bush of the heart-shaped leaves, about 0.3 m.
  crop_cape_gooseberry_bloom  growing: the full bush with small nodding yellow bell flowers (brown spots in their
                              throats) and small green husks, never orange or straw.

Materials (the game shares a material by name: each crop's three looks one material, the same name, settings and
picture, two-sided, its alpha clipped (MASK) as before):
  cloudberry_own         the cloudberries' leaves, berries, sepals, flowers and stems
  bluebell_own           the bluebells' leaves, bells, buds and stems
  cape_gooseberry_own    the cape gooseberry's leaves, husks (straw and green), berries, flowers and stems

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e3_berries
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()

# (the farm's one camera looks from 45 degrees round from the front: the way towards it)
FRONT = Vector((math.sin(math.radians(45)), -math.cos(math.radians(45)), 0))
BUDGET = 1200


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=0.95):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def strap(w):
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.5 * s)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.7


def rounded(w):
    """A petal still wide near its tip, so round_tip rounds it off."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * (0.08 + 0.84 * s)) ** 0.35


def lobed(w):
    """A round leaf: wide from near its foot almost to its tip."""
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.5


def heart(w):
    """A heart-shaped leaf: wide near its foot, tapering to a point."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.18 + s * 0.82)) ** 0.6 * (1.15 - 0.5 * s)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def finish(name, sh, mat):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=BUDGET, smooth_angle=60, keep_origin=True)


def compass(a):
    return Vector((math.cos(a), math.sin(a), 0))


# ---------------------------------------------------------------------------
# Painting

def paint_petal(img, x0, y0, w, h, foot, mid, tip, seed, veins=7, vein=None, vein_amt=0.12, vein_len=1.0,
                mid_at=0.45):
    """A petal or a bell (u across or round, v from its foot to its tip): foot to mid to tip colour, soft veins."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    t1 = smooth(0.0, mid_at, v)[..., None]
    t2 = smooth(mid_at, 1.0, v)[..., None]
    col = foot[None, None, :] * (1 - t1) + mid[None, None, :] * t1
    col = col * (1 - t2) + tip[None, None, :] * t2
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.95 + 0.08 * n[..., None])
    if veins:
        s = np.abs(np.sin((u - 0.5) * math.pi * veins * (1.2 - 0.4 * v)))
        vl = smooth(0.25, 0.0, s) * smooth(vein_len, vein_len * 0.2, v) * vein_amt
        vc = vein if vein is not None else foot
        col = col * (1 - vl[..., None]) + vc[None, None, :] * vl[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a berry's drupelets, a flower's middle): u round, v along."""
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
    s = smooth(size, size * 0.15, np.sqrt((u - at[0]) ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - 0.8 * s[..., None]) + spec[None, None, :] * (0.8 * s[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_husk(img, x0, y0, w, h, lo, hi, vein, seed, ribs=5):
    """A papery husk round a lathe of `ribs` sides (u round, v from its tip up to its stalk): `lo` at its tip to `hi`,
    a dark vein down each rib (each side's edge) and a fine net of veins between, paler patches like thin paper."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    t = smooth(0.0, 0.7, v)[..., None]
    col = lo[None, None, :] * (1 - t) + hi[None, None, :] * t
    col = col * (0.9 + 0.18 * n[..., None])
    f = u * ribs
    d = np.abs(f - np.round(f)) / ribs
    rib = smooth(0.016, 0.004, d) * 0.85
    net = smooth(0.12, 0.0, np.abs(np.sin((f * 2.0 + v * 3.0) * math.pi))) * 0.3
    net += smooth(0.12, 0.0, np.abs(np.sin((f * 2.0 - v * 3.0) * math.pi))) * 0.3
    vl = np.clip(rib + net * smooth(0.0, 0.15, d * ribs), 0, 0.85)
    col = col * (1 - vl[..., None]) + vein[None, None, :] * vl[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_spotted_bell(img, x0, y0, w, h, foot, mid, tip, spot, seed, spots=5):
    """A small bell flower (u round, v from its foot up to its mouth): greenish foot, yellow, a pale rim, a dark spot
    in its throat at each of its lobes."""
    paint_petal(img, x0, y0, w, h, foot, mid, tip, seed, veins=spots, vein=foot, vein_amt=0.2, vein_len=0.5,
                mid_at=0.35)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * spots
    v = (yy + 0.5) / h
    fu = u - np.floor(u) - 0.5
    s = smooth(0.2, 0.08, np.sqrt(fu ** 2 + ((v - 0.42) * 2.2) ** 2))
    img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - s[..., None]) + spot[None, None, :] * s[..., None]


# ---------------------------------------------------------------------------
# Cloudberries

CB_LEAF, CB_BERRY, CB_PETAL = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.375, 1.0, 0.5)
CB_MIDDLE, CB_SEPAL, CB_STEM = (0.5, 0.25, 0.75, 0.375), (0.75, 0.25, 1.0, 0.375), (0.5, 0.0, 1.0, 0.25)


def cloudberry_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the round lobed leaf (a quiet mid green, crinkled with veins, a narrow range); right, top to bottom: the
    # berry (amber-orange drupelets, gold highlights: the brightest), the petal (white), the flower's middle
    # (yellow-green) and the sepals (green), the stems (green, reddish at the foot)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A6830"), rgb("#5A8A40"), rgb("#2E5A28"), rgb("#4E7E3A"), 813,
               veins=6, vein_slope=1.1, rib=0.05, rim_w=0.05, vein_w=0.016, mottle=0.08, frill=5, cut=0.08)
    paint_dots(img, 256, 256, 256, 256, rgb("#F8AA34"), rgb("#FFEAB4"), rgb("#BE6418"), 814, per=7, rows=6, size=0.46)
    paint_petal(img, 256, 192, 256, 64, rgb("#E4E8D0"), rgb("#FAFAF0"), rgb("#FFFFFF"), 815, veins=5,
                vein=rgb("#D4D8C0"), vein_amt=0.3, vein_len=0.9)
    paint_dots(img, 256, 128, 128, 64, rgb("#B8C058"), rgb("#ECE89A"), rgb("#7A8A38"), 816, per=4, rows=2, size=0.42)
    paint_band(img, 384, 128, 128, 64, rgb("#45682E"), rgb("#6E9248"), 817, mottle=0.06, streaks=0.1)
    paint_band(img, 256, 0, 256, 128, rgb("#7A5A38"), rgb("#7EA052"), 818, mottle=0.06, streaks=0.1, power=0.6)
    return shaded_material("cloudberry_own", make_image("cloudberry_pic", img), clip=True)


def cloud_leaf(sh, rng, a, reach, rise, size, i):
    """A round, softly lobed leaf lying open on a short stalk from the foot, cupped a little, its edge crinkled."""
    D = compass(a)
    foot = Vector((0, 0, -0.008))
    at = foot + D * reach + UP * rise
    stalk(sh, [foot, foot.lerp(at, 0.5) + UP * 0.015, at], [0.0035, 0.003, 0.0028], 3, CB_STEM,
          lambda s: 0.75 + 0.2 * s)
    leaf(sh, a + rng.uniform(-0.35, 0.35), [(0.0, 0.0), (size * 0.5, size * 0.1), (size, -size * 0.02)],
         lobed(size * 1.05), 4, 3, CB_LEAF, shade_leaf(0.7, 0.95), cup=0.28, flare=0.08, ruffle=0.006, waves=2.5,
         round_tip=0.9, twist=rng.uniform(-0.25, 0.25), phase=i, base=tuple(at))


def cloudberries(stage="ripe"):
    """stage: "ripe" (crop_cloudberries), "leafy" (crop_cloudberries_leafy: young, a small low clump of leaves) or
    "bloom" (crop_cloudberries_bloom: growing, white five-petal flowers held up over the clump, no amber)."""
    k.empty_scene()
    rng = random.Random(811)
    mat = cloudberry_material()
    name = staged("crop_cloudberries", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    n = 6 if young else 8
    for i in range(n):
        a = TAU * i / n + 0.3 + rng.uniform(-0.2, 0.2)
        if young:
            cloud_leaf(sh, rng, a, rng.uniform(0.02, 0.04), rng.uniform(0.045, 0.075), rng.uniform(0.07, 0.085), i)
        else:
            cloud_leaf(sh, rng, a, rng.uniform(0.035, 0.07), rng.uniform(0.07, 0.115), rng.uniform(0.1, 0.12), i)
    if young:
        finish(name, sh, mat)
        return
    # the stems standing up through the leaves, each holding one berry (or flower) over them, the front ones lower
    spots = [(-0.6, 0.075, 0.2), (0.25, 0.085, 0.19), (1.2, 0.05, 0.225), (2.2, 0.075, 0.235), (3.3, 0.07, 0.24),
             (4.4, 0.06, 0.215)]
    if stage == "bloom":
        spots = [(-0.3, 0.07, 0.19), (1.3, 0.06, 0.215), (2.8, 0.075, 0.235), (4.3, 0.055, 0.21)]
    for j, (a, out, H) in enumerate(spots):
        a += rng.uniform(-0.15, 0.15)
        D = compass(a)
        top = D * out + UP * H
        stalk(sh, [Vector((0, 0, -0.005)), D * out * 0.4 + UP * H * 0.55, top], [0.003, 0.0028, 0.0025], 3, CB_STEM,
              lambda s: 0.78 + 0.2 * s)
        if stage == "ripe":
            # a big amber berry (bigger than life: about 5 cm), round and a little pointed, on a star of four sepals
            ball(sh, CB_BERRY, top + UP * 0.024, 0.026, sides=8, rows=5, squash=1.05, shade=lambda s: 0.72 + 0.28 * s,
                 wobble=lambda th, s: (1 - 0.12 * s ** 3, 0.0))
            for q in range(4):
                leaf(sh, a + q * TAU / 4 + 0.4, [(0.0, 0.0), (0.014, 0.003), (0.026, -0.006)], oval(0.014), 1, 2,
                     CB_SEPAL, lambda s, a_: 0.8, cup=0.3, round_tip=0.3, base=tuple(top + UP * 0.002))
        else:
            # a big white five-petal flower facing up and out, a yellow-green middle
            start = len(sh.bm.verts)
            for p in range(5):
                L = 0.036
                leaf(sh, p * TAU / 5 + j, [(0.0, 0.0), (L * 0.5, L * 0.12), (L, L * 0.1)], rounded(0.03), 2, 2,
                     CB_PETAL, lambda s, a_: 0.9 + 0.1 * s, cup=0.22, round_tip=1.0, phase=p, base=(0, 0, 0.0))
            lathe_grid(sh, [(0.009, -0.002), (0.008, 0.006), (0.0, 0.009)], 6, CB_MIDDLE, lambda s: 0.85 + 0.15 * s)
            moved(sh, start, top + UP * 0.003, UP + D * 0.35 + FRONT * 0.15)
    finish(name, sh, mat)


# ---------------------------------------------------------------------------
# Bluebells

BB_LEAF, BB_BELL, BB_BUD, BB_STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def bluebell_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the strap leaf (glossy dark green, a paler middle stripe, a narrow range); right, top to bottom: the bell
    # (from its top at the stem, deep violet-blue, to its mouth, bright periwinkle and a pale lip: the brightest), the
    # bud (green-tinged, a little grey-blue at its tip, never violet), the stems (green)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2C5A32"), rgb("#457A44"), rgb("#6E9C64"), rgb("#356A3A"), 823,
               veins=0, rib=0.09, rim_w=0.04, mottle=0.06)
    paint_petal(img, 256, 256, 256, 256, rgb("#3E40A6"), rgb("#6E7EE4"), rgb("#C4CCFC"), 824, veins=6,
                vein=rgb("#4448B0"), vein_amt=0.3, vein_len=0.75, mid_at=0.55)
    paint_band(img, 256, 128, 256, 128, rgb("#5A8A50"), rgb("#A6C2A4"), 825, mottle=0.05, streaks=0.2, power=0.9)
    paint_band(img, 256, 0, 256, 128, rgb("#4A7838"), rgb("#78A05A"), 826, mottle=0.05, streaks=0.12)
    return shaded_material("bluebell_own", make_image("bluebell_pic", img), clip=True)


def bluebells(stage="ripe"):
    """stage: "ripe" (crop_bluebells), "leafy" (crop_bluebells_leafy: young, a tuft of strap leaves) or "bloom"
    (crop_bluebells_bloom: growing, the bowing stems hung with tight green-tinged buds, no blue)."""
    k.empty_scene()
    rng = random.Random(821)
    mat = bluebell_material()
    name = staged("crop_bluebells", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    # the long glossy strap leaves arching out from the clump (young: shorter and more upright)
    n = 10 if young else 9
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.2, 0.2)
        if young:
            L = rng.uniform(0.14, 0.18)
            path = [(0.0, 0.0), (L * 0.12, L * 0.5), (L * 0.35, L * 0.8), (L * 0.6, L * 0.78)]
        else:
            L = rng.uniform(0.22, 0.27)
            path = [(0.0, 0.0), (L * 0.18, L * 0.45), (L * 0.5, L * 0.5), (L * 0.85, L * 0.22)]
        leaf(sh, a, path, strap(0.026 if not young else 0.022), 2, 4, BB_LEAF, shade_leaf(0.68, 0.95), cup=0.35,
             round_tip=0.4, twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, -0.004))
    if young:
        finish(name, sh, mat)
        return
    # the flower stems: rising from the clump, bowing over at their tops; the bells (or buds) nodding along their
    # outer side, the biggest lowest, the tip nodding
    for i in range(6):
        a = TAU * i / 6 + 0.5 + rng.uniform(-0.25, 0.25)
        D = compass(a)
        foot = D * 0.012
        H = rng.uniform(0.27, 0.32)
        pts = [foot, foot + UP * H * 0.55 + D * 0.015, foot + UP * H * 0.92 + D * 0.05, foot + UP * H + D * 0.1,
               foot + UP * (H - 0.035) + D * 0.15]
        stalk(sh, pts, [0.0032, 0.003, 0.0026, 0.0022, 0.0018], 3, BB_STEM, lambda s: 0.8 + 0.2 * s)
        for j, t in enumerate((0.52, 0.66, 0.8, 0.94)):
            seg = t * 4
            m = min(3, int(seg))
            p = pts[m].lerp(pts[m + 1], seg - m)
            s = 1.0 - 0.13 * j
            side = (-1) ** j * 0.35
            T = Vector((-D.y, D.x, 0))
            hang = p + D * 0.006 + T * side * 0.01 - UP * 0.004
            start = len(sh.bm.verts)
            if stage == "ripe":
                # a big nodding bell (bigger than life: about 3.5 cm), its six-lobed lip flaring back
                prof = [(0.003, 0.0), (0.0115 * s, 0.011 * s), (0.0125 * s, 0.026 * s), (0.021 * s, 0.036 * s)]
                lathe_grid(sh, prof, 6, BB_BELL, lambda q: 0.72 + 0.28 * q,
                           wobble=lambda th, q: (1 + 0.12 * math.cos(6 * th) * q ** 2, 0.003 * math.cos(6 * th) * q))
                moved(sh, start, hang, -UP + D * 0.45 + T * side)
            else:
                # a tight slim green-tinged bud, pointed, hanging from the stem
                prof = [(0.002, 0.0), (0.0065 * s, 0.008 * s), (0.007 * s, 0.018 * s), (0.0, 0.026 * s)]
                lathe_grid(sh, prof, 5, BB_BUD, lambda q: 0.75 + 0.25 * q)
                moved(sh, start, hang, -UP + D * 0.6 + T * side)
    finish(name, sh, mat)


# ---------------------------------------------------------------------------
# Cape gooseberry

CG_LEAF, CG_HUSK, CG_BERRY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.375, 0.75, 0.5)
CG_GREEN, CG_FLOWER, CG_STEM = (0.75, 0.375, 1.0, 0.5), (0.5, 0.25, 1.0, 0.375), (0.5, 0.0, 1.0, 0.25)


def cape_gooseberry_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the soft heart-shaped leaf (mid green, a narrow range); right, top to bottom: the papery husk (straw-beige,
    # darker veins, pale paper: the brightest with the berry), the berry (glossy orange) and the young husk (green,
    # veined), the bell flower (yellow, brown spots in its throat), the stems (green)
    paint_leaf(img, 0, 0, 256, 512, rgb("#36602E"), rgb("#557E40"), rgb("#6E9656"), rgb("#44703A"), 833,
               veins=5, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.08)
    paint_husk(img, 256, 256, 256, 256, rgb("#C08A4C"), rgb("#ECCE94"), rgb("#7A4C26"), 834)
    paint_shine(img, 256, 192, 128, 64, rgb("#E0700E"), rgb("#FFA42A"), rgb("#FFE6B0"), 835, at=(0.3, 0.7), size=0.22)
    paint_husk(img, 384, 192, 128, 64, rgb("#5E8E3E"), rgb("#A6C674"), rgb("#3E6A2A"), 836)
    paint_spotted_bell(img, 256, 128, 256, 64, rgb("#9CB048"), rgb("#F2D23A"), rgb("#FFEC8A"), rgb("#5A3A22"), 837)
    paint_band(img, 256, 0, 256, 128, rgb("#4E7434"), rgb("#7EA254"), 838, mottle=0.06, streaks=0.1)
    return shaded_material("cape_gooseberry_own", make_image("cape_gooseberry_pic", img), clip=True)


def husk(sh, top, axis, rect, s=1.0):
    """A closed lantern husk: five papery sides, pointed at its tip, widest two-thirds up, its stalk end at `top`,
    hanging along `axis` (from the stalk down to the tip)."""
    start = len(sh.bm.verts)
    L = 0.076 * s
    prof = [(0.0, 0.0), (0.015 * s, 0.012 * s), (0.029 * s, 0.032 * s), (0.033 * s, 0.05 * s), (0.023 * s, 0.067 * s),
            (0.002, L)]
    lathe_grid(sh, prof, 5, rect, lambda q: 0.72 + 0.28 * q)
    moved(sh, start, top + Vector(axis).normalized() * L, -Vector(axis))


def open_husk(sh, rng, at, face, a):
    """A husk split open into a star of five papery points curling back, a big orange berry in it (about 4.5 cm),
    facing `face`."""
    start = len(sh.bm.verts)
    ball(sh, CG_BERRY, Vector((0, 0, 0.013)), 0.027, sides=8, rows=5, shade=lambda q: 0.75 + 0.25 * q)
    for j in range(5):
        leaf(sh, a + j * TAU / 5 + rng.uniform(-0.1, 0.1), [(0.0, 0.0), (0.026, 0.0), (0.046, 0.014)], oval(0.036), 1, 2,
             CG_HUSK, lambda s, a_: 0.82 + 0.15 * s, cup=0.4, flare=0.25, round_tip=0.1, base=(0, 0, 0.0))
    moved(sh, start, at, face)


def bell_flower(sh, at, axis, s=1.0):
    """A small nodding bell flower: a short tube flaring to five shallow lobes, its mouth along `axis`."""
    start = len(sh.bm.verts)
    prof = [(0.003, 0.0), (0.009 * s, 0.008 * s), (0.016 * s, 0.017 * s), (0.023 * s, 0.02 * s)]
    lathe_grid(sh, prof, 5, CG_FLOWER, lambda q: 0.78 + 0.22 * q,
               wobble=lambda th, q: (1 + 0.1 * math.cos(5 * th) * q, 0.0))
    moved(sh, start, at, axis)


def cape_gooseberry(stage="ripe"):
    """stage: "ripe" (crop_cape_gooseberry), "leafy" (crop_cape_gooseberry_leafy: young, a smaller leafy bush) or
    "bloom" (crop_cape_gooseberry_bloom: growing, small yellow bell flowers and small green husks)."""
    k.empty_scene()
    rng = random.Random(831)
    mat = cape_gooseberry_material()
    name = staged("crop_cape_gooseberry", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    g = 0.62 if young else 1.0
    n_st = 5 if young else 6
    per = 4 if young else 5
    tips = []
    for i in range(n_st):
        a = TAU * i / n_st + 0.2 + rng.uniform(-0.25, 0.25)
        D = compass(a)
        foot = Vector((0, 0, -0.01))
        h = rng.uniform(0.37, 0.46) * g
        mid = foot + D * 0.06 * g + UP * h * 0.55
        tip = foot + D * rng.uniform(0.13, 0.17) * g + UP * h
        stalk(sh, [foot, mid, tip], [0.008, 0.006, 0.004], 4, CG_STEM, lambda s: 0.7 + 0.3 * s)
        tips.append((mid, tip, a, D))
        for j in range(per):
            t = 0.3 + 0.7 * j / (per - 1)
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            size = rng.uniform(0.105, 0.125) * (0.75 + 0.25 * g)
            leaf(sh, a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.3, 0.3),
                 [(0.0, 0.0), (size * 0.45, size * 0.1), (size, -size * 0.06)], heart(size * 0.8), 2, 3, CG_LEAF,
                 shade_leaf(0.68, 0.95), cup=0.2, flare=0.1, round_tip=0.4, twist=rng.uniform(-0.4, 0.4),
                 phase=i + j, base=tuple(at))
    if young:
        finish(name, sh, mat)
        return
    for i, (mid, tip, a, D) in enumerate(tips):
        # (one hanging from the stem's middle, out past the leaves; one more under the tips of every other stem)
        hangs = [(mid.lerp(tip, 0.4), D * 0.05 - UP * 0.01)]
        if i % 2 == 0:
            hangs.append((tip, D * 0.025 - UP * 0.005))
        for base, off in hangs:
            top = base + off
            stalk(sh, [base, top], [0.002, 0.0018], 3, CG_STEM, lambda s: 0.8)
            if stage == "ripe":
                husk(sh, top, -UP + D * 0.25, CG_HUSK, s=1.1)
            else:
                husk(sh, top, -UP + D * 0.25, CG_GREEN, s=0.55)
    if stage == "ripe":
        # three husks split open on their orange berries, out on the bush's rim towards the camera, facing up and out
        for a, r, z in ((-0.75, 0.18, 0.3), (0.05, 0.15, 0.42), (-1.65, 0.15, 0.4)):
            D = compass(a)
            at = D * r + UP * z
            stalk(sh, [D * r * 0.5 + UP * (z - 0.06), at], [0.002, 0.0018], 3, CG_STEM, lambda s: 0.8)
            open_husk(sh, rng, at, UP + D * 0.6, a)
    else:
        # small nodding yellow bell flowers, out on the rim, their mouths down and out
        for a, r, z in ((-0.9, 0.16, 0.34), (0.2, 0.15, 0.38), (-2.0, 0.14, 0.36), (1.6, 0.13, 0.4), (-0.3, 0.1, 0.44)):
            D = compass(a)
            at = D * r + UP * z
            stalk(sh, [D * r * 0.6 + UP * (z + 0.01), at], [0.0018, 0.0016], 3, CG_STEM, lambda s: 0.8)
            bell_flower(sh, at, -UP * 0.4 + D + FRONT * 0.2, s=0.8)
    finish(name, sh, mat)


for st in ("ripe", "leafy", "bloom"):
    cloudberries(st)
for st in ("ripe", "leafy", "bloom"):
    bluebells(st)
for st in ("ripe", "leafy", "bloom"):
    cape_gooseberry(st)
