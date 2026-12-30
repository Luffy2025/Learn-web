"""The Farm's big bed and giant crops (docs/design/GARDEN_FARM_PRD.md stage 4e: the product owner's "Own big bed" and
"Giant crops"). A Model Script: see docs/BLENDER.md. Makes:

  farm_bigbed         the big bed: one raised timber bed 4 x 4 plots' size (3.36 m square), as the field's beds (honey
                      planks, chunky square corner posts, rich dark soil a few cm under the rim; the same materials, the
                      same definitions), a little higher (a raised bed: 0.3 m). Its collision made by hand: one box over
                      the whole bed, higher than a step, so nobody walks onto it (or through its giant): docs/COLLISION.md.
  crop_giant_pumpkin  a giant pumpkin (about 1.5 m across, 1 m tall) on the bed's soil: deep orange, sixteen deep ribs,
                      paler where it rests, a thick curled stalk, big lobed leaves round it and a vine. (Not the pumpkin:
                      ten times its size, its leaves as big as a child's arm span.)
  crop_giant_watermelon  a giant watermelon (about 2.3 m long, 1.1 m high) lying on the soil: light green with jagged
                      dark stripes along it, a curly stalk, its vine with deeply cut silver-green leaves. (Not the
                      watermelon: as long as a grown-up is tall.)
  crop_giant_sunflower  a giant sunflower (about 4 m tall): a thick hairy green stalk, big heart-shaped leaves up it, a
                      head about 1.2 m across (golden petals round a brown seed disc in spirals) nodding a little to the
                      front. (Not the sunflowers: one huge flower twice a grown-up's height.)
  pile_pumpkins, pile_watermelons, pile_sunflower_heads  a giant's harvest: a heap of its base crop's fruit on the bed
                      (about 1.4 m across), shown for a moment when the giant is harvested.

Origin: the middle of the foot, the ground (the bed: the ground; a giant or a pile: the bed's soil) at z = 0. Materials:
farm_wood, farm_wood_dark, farm_soil, farm_soil_ridge (the bed: the field's own); giant_pumpkin_own,
giant_watermelon_own, giant_sunflower_own, pile_pumpkins_own, pile_watermelons_own, pile_sunflower_heads_own.

Build them:  tools\\blender\\make-model.ps1 farm_giant
"""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, Sheet, lathe_grid, lathe_tilted, leaf, make_image, noise, paint_band, paint_leaf,  # noqa: E402
                      rgb, shaded_material, smooth, stalk)

opts = k.args()

PLOT = 0.8
PLANK = 0.08
RIM = 0.3           # (a raised bed: a little higher than the field's 0.22)
POST = 0.12
SOIL_Z = 0.26       # the soil's top (4 cm under the rim): grow.js BIGBED.soil
BED = 4 * PLOT + 2 * PLANK   # 3.36


def bigbed():
    k.empty_scene()
    rng = random.Random(61)
    wood = k.material("farm_wood", "#C99A5B", "wood", rough=0.8)
    dark = k.material("farm_wood_dark", "#A9793F", "wood", rough=0.85)
    soil = k.material("farm_soil", "#4E3322", "stone", rough=0.95)
    h = BED / 2
    # three planks a side, the top one lighter; long sides run the whole length, the others between them
    for level, mat in ((0, dark), (1, dark), (2, wood)):
        z = RIM / 6 + level * RIM / 3
        ph = RIM / 3 - 0.006
        k.box((BED, PLANK, ph), mat, at=(0, -h + PLANK / 2, z), bevel=0.012, segments=1)
        k.box((BED, PLANK, ph), mat, at=(0, h - PLANK / 2, z), bevel=0.012, segments=1)
        k.box((PLANK, BED - 2 * PLANK, ph), mat, at=(-h + PLANK / 2, 0, z), bevel=0.012, segments=1)
        k.box((PLANK, BED - 2 * PLANK, ph), mat, at=(h - PLANK / 2, 0, z), bevel=0.012, segments=1)
    # chunky corner posts, a little taller, each leaning a hair; a post halfway along each side too (a big bed's)
    for sx, sy in [(-1, -1), (-1, 1), (1, -1), (1, 1), (0, -1), (0, 1), (-1, 0), (1, 0)]:
        tilt = (rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), 0)
        x = sx * (h - POST / 2) if sx else 0
        y = sy * (h - POST / 2) if sy else 0
        k.box((POST, POST, RIM + 0.06), wood, at=(x, y, (RIM + 0.06) / 2), rot=tilt, bevel=0.018, segments=1)
    # the soil: a soft dark slab just under the rim, a few low ridges of drier soil across it
    k.box((BED - 2 * PLANK - 0.01, BED - 2 * PLANK - 0.01, SOIL_Z - 0.01), soil, at=(0, 0, (SOIL_Z - 0.01) / 2 + 0.01), bevel=0.02, segments=1)
    ridge = k.material("farm_soil_ridge", "#6E4A30", "stone", rough=0.95)
    for i in range(5):
        x = rng.uniform(-1.2, 1.2)
        y = rng.uniform(-1.2, 1.2)
        k.box((rng.uniform(0.3, 0.6), 0.05, 0.025), ridge, at=(x, y, SOIL_Z), rot=(0, 0, rng.uniform(0, math.pi)), bevel=0.01, segments=1)
    # (its collision, by hand: one box over the whole bed from the ground to head height: nobody walks or jumps onto it or its giant)
    k.collide_box((BED, BED, 1.7), at=(0, 0, 0))  # (to head height: a jump (about 0.9 m) never lands on it)
    k.finish("farm_bigbed", opts, budget=2000, smooth_angle=40, keep_origin=True)


# ---------------------------------------------------------------------------
# Giant pumpkin

RIBS = 16


def paint_pumpkin(img, x0, y0, w, h, seed):
    """A giant pumpkin's skin (u round, v from the soil to the top): deep orange, darker in each rib's groove, paler
    and creamy where it rests on the soil, a soft mottle and fine streaks along the ribs."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n1 = noise((h, w), seed, w * 0.08)
    n2 = noise((h, w), seed + 1, w * 0.02)
    hi, lo, base = rgb("#F39A2B"), rgb("#C8601A"), rgb("#E9C27A")
    groove = (1 - np.cos(TAU * RIBS * u)) / 2  # (1 in a groove)
    col = hi * (1 - 0.55 * groove[..., None]) + lo * (0.55 * groove[..., None])
    col = col * (0.9 + 0.14 * n1[..., None]) * (0.96 + 0.06 * n2[..., None])
    rest = smooth(0.22, 0.02, v)  # (paler where it rests)
    col = col * (1 - 0.6 * rest[..., None]) + base * (0.6 * rest[..., None])
    streak = 0.06 * np.sin(u * TAU * RIBS * 5 + n1 * 3)
    col = col * (1 + streak[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def lobed(w):
    return lambda s: 0.01 + (w - 0.01) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def giant_pumpkin():
    k.empty_scene()
    rng = random.Random(71)
    img = np.zeros((1024, 1024, 4), np.float32)
    paint_leaf(img, 0, 0, 512, 1024, rgb("#2F5E22"), rgb("#5E9438"), rgb("#B9D88C"), rgb("#4E8A30"), 73,
               veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.12, frill=7, cut=0.16)
    paint_pumpkin(img, 512, 384, 512, 640, 74)
    paint_band(img, 512, 128, 512, 256, rgb("#5A6A2A"), rgb("#8E9A4A"), 75, mottle=0.1, streaks=0.3)
    paint_band(img, 512, 0, 512, 128, rgb("#4C7A2C"), rgb("#7EAA4E"), 76, mottle=0.08, streaks=0.1)
    mat = shaded_material("giant_pumpkin_own", make_image("giant_pumpkin_pic", img), clip=True)
    LEAF, SKIN, STALK, VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)
    sh = Sheet("crop_giant_pumpkin")
    R, H = 0.74, 1.0
    # the body: a squat round lathe, sixteen deep ribs, a little lopsided (as a real giant, settled on the soil)
    prof = [(0.0, 0.0), (R * 0.55, 0.02), (R * 0.88, 0.1), (R, H * 0.36), (R * 0.95, H * 0.62), (R * 0.75, H * 0.86), (R * 0.38, H * 0.98), (R * 0.12, H * 0.96), (0.0, H * 0.9)]
    lean = rng.uniform(0, TAU)
    lathe_grid(sh, prof, 64, SKIN, lambda s: 0.62 + 0.38 * math.sin(math.pi * min(1.0, 0.15 + s * 0.9)) ** 0.6, at=(0, 0, 0),
               wobble=lambda th, s: ((1 - 0.09 * (1 - math.cos(RIBS * th)) / 2) * (1 + 0.05 * math.cos(th - lean)), 0.0))
    # the stalk: thick, ridged, curling over
    top = Vector((0.0, 0.0, H * 0.9))
    stalk(sh, [top, top + Vector((0.02, 0.0, 0.12)), top + Vector((0.09, 0.02, 0.2)), top + Vector((0.19, 0.03, 0.18)), top + Vector((0.24, 0.02, 0.12))],
          [0.075, 0.065, 0.055, 0.045, 0.04], 8, STALK, lambda s: 0.6 + 0.4 * s, cap_top=True)
    # the vine along the soil from its foot, and big lobed leaves round it
    vine = [Vector((R * 0.6, -0.2, 0.03)), Vector((R + 0.2, -0.5, 0.03)), Vector((R + 0.35, -0.95, 0.03)), Vector((R - 0.1, -1.25, 0.03))]
    stalk(sh, vine, [0.035, 0.03, 0.025, 0.02], 6, VINE, lambda s: 0.65 + 0.35 * s)
    spots = [(Vector((R + 0.15, 0.35, 0.03)), 0.4, 0.55), (Vector((-R - 0.1, 0.3, 0.03)), 2.7, 0.6), (Vector((-0.35, -R - 0.1, 0.03)), 4.4, 0.5),
             (vine[1], 5.6, 0.5), (vine[2], 0.2, 0.45), (vine[3], 3.6, 0.42), (Vector((0.4, R + 0.1, 0.03)), 1.6, 0.52)]
    for i, (at, a, size) in enumerate(spots):
        leaf(sh, a + rng.uniform(-0.2, 0.2), [(0.0, 0.0), (size * 0.15, size * 0.3), (size * 0.5, size * 0.42), (size * 0.85, size * 0.3), (size, size * 0.18)],
             lobed(size * 0.95), 5, 7, LEAF, shade_leaf(0.55), cup=0.3, flare=0.25, ruffle=0.01, round_tip=0.4,
             twist=rng.uniform(-0.35, 0.35), phase=i * 1.3, base=tuple(Vector(at)))
    # a curled tendril
    curl = [vine[1] + Vector((0.05 * math.cos(t * 6), 0.05 * math.sin(t * 6), 0.03 + 0.1 * t)) for t in [i / 10 for i in range(11)]]
    stalk(sh, curl, [0.006] * len(curl), 4, VINE, lambda s: 0.8)
    sh.done(mat)
    k.collide_none()  # (the big bed's collision keeps everyone off it)
    k.finish("crop_giant_pumpkin", opts, budget=6000, smooth_angle=55, keep_origin=True)

# ---------------------------------------------------------------------------
# Giant watermelon

def paint_rind(img, x0, y0, w, h, seed, stripes=9):
    """A watermelon's skin: light green with dark green jagged stripes running along it (u round, v along)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    wob = 0.03 * np.sin(v * 23 + seed) + 0.018 * np.sin(v * 51 + 2 * seed) + 0.03 * (n - 0.5)
    sv = np.abs(np.sin((u + wob) * math.pi * stripes))
    stripe = smooth(0.55, 0.35, sv)
    light, dark = rgb("#A6CF74"), rgb("#2C6326")
    col = light[None, None, :] * (1 - stripe[..., None]) + dark[None, None, :] * stripe[..., None]
    col = col * (0.92 + 0.16 * n[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def giant_watermelon():
    k.empty_scene()
    rng = random.Random(81)
    img = np.zeros((1024, 1024, 4), np.float32)
    paint_leaf(img, 0, 0, 512, 1024, rgb("#4E7F3E"), rgb("#86B26C"), rgb("#CFE3B8"), rgb("#9DC487"), 83,
               veins=6, vein_slope=1.0, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.12, frill=7, cut=0.3)
    paint_rind(img, 512, 384, 512, 640, 84, stripes=11)
    paint_band(img, 512, 128, 512, 256, rgb("#4D6E2C"), rgb("#7EA352"), 85, mottle=0.08, streaks=0.1)
    paint_band(img, 512, 0, 512, 128, rgb("#E9B820"), rgb("#FFE35A"), 86, mottle=0.05)
    mat = shaded_material("giant_watermelon_own", make_image("giant_watermelon_pic", img), clip=True)
    LEAF, RIND, VINE, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)
    sh = Sheet("crop_giant_watermelon")
    L, R = 2.3, 0.6
    prof = [(0.0, 0.0)] + [(R * math.sin(math.pi * t) ** 0.8, L * t) for t in (0.05, 0.14, 0.27, 0.4, 0.5, 0.6, 0.73, 0.86, 0.95)] + [(0.0, L)]
    centre = Vector((-L / 2, 0.0, R * 0.88))
    lathe_tilted(sh, prof, 40, RIND, lambda s: 0.7 + 0.3 * math.sin(math.pi * s) ** 0.5, centre, (0, 1, 0), math.pi / 2)
    end = centre + Vector((L, 0, 0.03))
    stalk(sh, [end - Vector((0.03, 0, 0)), end + Vector((0.08, 0.03, 0.08)), end + Vector((0.15, -0.02, 0.1))],
          [0.035, 0.028, 0.02], 6, VINE, lambda s: 0.8, cap_top=True)
    vine = [end + Vector((0.08, 0.0, -0.2)), Vector((L / 2 + 0.3, 0.45, 0.03)), Vector((L / 2 + 0.1, 0.95, 0.03)), Vector((0.2, 1.15, 0.03)), Vector((-0.6, 1.05, 0.03))]
    stalk(sh, vine, [0.03, 0.026, 0.022, 0.02, 0.016], 6, VINE, lambda s: 0.65 + 0.35 * s)
    for i, (at, a, size) in enumerate([(vine[1], 0.4, 0.75), (vine[2], 1.9, 0.7), (vine[3], 2.6, 0.7), (vine[4], 3.2, 0.62),
                                       (Vector((-0.2, -0.75, 0.03)), 4.4, 0.7), (Vector((0.6, -0.7, 0.03)), 5.4, 0.66), (Vector((-1.1, -0.4, 0.03)), 3.9, 0.62)]):
        leaf(sh, a + rng.uniform(-0.2, 0.2), [(0.0, 0.0), (size * 0.15, size * 0.3), (size * 0.5, size * 0.38), (size * 0.85, size * 0.25),
                     (size, size * 0.18)], lobed(size * 0.85), 5, 7, LEAF, shade_leaf(0.55), cup=0.3, flare=0.2,
             ruffle=0.01, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i * 1.7, base=tuple(Vector(at)))
    curl = [vine[2] + Vector((0.06 * math.cos(t * 6), 0.06 * math.sin(t * 6), 0.03 + 0.1 * t)) for t in [i / 10 for i in range(11)]]
    stalk(sh, curl, [0.007] * len(curl), 4, VINE, lambda s: 0.8)
    c = vine[3] + Vector((0, 0, 0.08))
    for p in range(5):
        leaf(sh, TAU * p / 5 + 0.3, [(0.0, 0.0), (0.03, 0.012), (0.06, 0.0)], lambda s: 0.01 + 0.03 * math.sin(math.pi * s), 1, 2,
             FLOWER, lambda s, a: 0.95, cup=0.15, round_tip=1.0, base=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_giant_watermelon", opts, budget=6000, smooth_angle=55, keep_origin=True)


# ---------------------------------------------------------------------------
# Giant sunflower

def paint_disc(img, x0, y0, w, h, seed):
    """A sunflower's seed disc (u round, v from its middle out): brown seeds in spirals, darker to its middle, a golden
    rim of tiny florets."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    spiral = np.abs(np.sin((u * 34 + v * 21) * math.pi)) * np.abs(np.sin((u * 21 - v * 13) * math.pi))
    dark, mid, rim = rgb("#3A2412"), rgb("#7A4A20"), rgb("#C98A2A")
    col = dark * (1 - v[..., None]) + mid * v[..., None]
    col = col * (0.8 + 0.4 * spiral[..., None]) * (0.92 + 0.12 * n[..., None])
    edge = smooth(0.8, 0.95, v)
    col = col * (1 - edge[..., None]) + rim * edge[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def heart(w):
    return lambda s: 0.01 + (w - 0.01) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)


def giant_sunflower():
    k.empty_scene()
    rng = random.Random(91)
    img = np.zeros((1024, 1024, 4), np.float32)
    paint_leaf(img, 0, 0, 512, 1024, rgb("#2F5A22"), rgb("#5E8E36"), rgb("#B7D48A"), rgb("#4E8030"), 93,
               veins=7, vein_slope=0.9, rib=0.06, rim_w=0.04, vein_w=0.012, mottle=0.12, frill=9, cut=0.05)
    paint_disc(img, 512, 512, 512, 512, 94)
    paint_band(img, 512, 256, 512, 256, rgb("#E9A913"), rgb("#FFD43A"), 95, mottle=0.06, streaks=0.25, power=0.7)
    paint_band(img, 512, 0, 512, 256, rgb("#3F6A26"), rgb("#76A048"), 96, mottle=0.1, streaks=0.2)
    mat = shaded_material("giant_sunflower_own", make_image("giant_sunflower_pic", img), clip=True)
    LEAF, DISC, PETAL, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_giant_sunflower")
    H = 3.6
    stem = [Vector((0.0, 0.0, -0.02)), Vector((0.03, 0.0, 1.0)), Vector((0.0, 0.02, 2.0)), Vector((0.05, 0.0, 3.0)), Vector((0.12, 0.0, H))]
    stalk(sh, stem, [0.11, 0.095, 0.08, 0.07, 0.06], 10, STEM, lambda s: 0.6 + 0.4 * s)
    for i in range(12):
        t = 0.12 + 0.07 * i
        at = stem[0].lerp(stem[-1], t)
        a = i * 2.4 + rng.uniform(-0.2, 0.2)
        size = 0.75 - 0.03 * i
        leaf(sh, a, [(0.0, 0.0), (size * 0.25, size * 0.18), (size * 0.6, size * 0.1), (size, -size * 0.15)], heart(size * 0.75),
             5, 6, LEAF, shade_leaf(0.55), cup=0.3, flare=0.2, ruffle=0.01, round_tip=0.5, twist=rng.uniform(-0.3, 0.3),
             phase=i * 1.1, base=tuple(at))
    sh.done(mat)
    # the head, made facing up, then nodding to the front (+y) on top of the stalk
    hd = Sheet("giant_sunflower_head")
    RD = 0.55
    lathe_grid(hd, [(0.0, 0.0), (RD * 0.6, 0.03), (RD, 0.07), (RD * 0.97, 0.12), (RD * 0.6, 0.15), (0.0, 0.16)], 36, DISC,
               lambda s: 0.7 + 0.3 * s, at=(0, 0, 0))
    for ring, (n, ln, w, up) in enumerate([(26, 0.42, 0.13, 0.04), (26, 0.36, 0.12, 0.08)]):
        for j in range(n):
            a = TAU * (j + 0.5 * ring) / n + rng.uniform(-0.04, 0.04)
            leaf(hd, a, [(RD * 0.9, 0.08 + 0.02 * ring), (RD + ln * 0.45, 0.08 + up * 0.6), (RD + ln, 0.08 + up)],
                 lambda s, w=w: 0.01 + w * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.7, 2, 3, PETAL,
                 lambda s, a_: 0.75 + 0.25 * s, cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.2, 0.2), base=(0, 0, 0))
    lathe_grid(hd, [(0.0, -0.08), (RD * 0.5, -0.06), (RD * 0.8, -0.02), (RD * 0.9, 0.02)], 18, STEM, lambda s: 0.6 + 0.3 * s, at=(0, 0, 0))
    hd.done(mat)
    head = bpy.data.objects["giant_sunflower_head"]
    nod = Matrix.Translation(Vector(stem[-1]) + Vector((0.0, 0.1, 0.12))) @ Matrix.Rotation(math.radians(62), 4, "X")
    head.data.transform(nod)
    k.collide_none()
    k.finish("crop_giant_sunflower", opts, budget=6000, smooth_angle=55, keep_origin=True)


# ---------------------------------------------------------------------------
# The harvest's piles: a heap of the base crop's fruit, shown for a moment

def pile(name, paint, make_one, seed, n=9):
    k.empty_scene()
    rng = random.Random(seed)
    img = np.zeros((512, 512, 4), np.float32)
    paint(img)
    mat = shaded_material(name + "_own", make_image(name + "_pic", img), clip=False)
    sh = Sheet(name)
    # a heap: a ring of fruit on the soil, a smaller ring on them, one or two on top
    spots = []
    for ring, (count, rad, z) in enumerate([(6, 0.5, 0.0), (3, 0.22, 0.16), (1, 0.0, 0.32)]):
        for i in range(count):
            a = TAU * i / count + ring * 0.5 + rng.uniform(-0.15, 0.15)
            spots.append((Vector((rad * math.cos(a), rad * math.sin(a), z)), rng.uniform(0, TAU)))
    for at, turn in spots[:n + 1]:
        make_one(sh, at, turn, rng)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=3000, smooth_angle=55, keep_origin=True)


def pumpkins_paint(img):
    paint_pumpkin(img, 0, 128, 512, 384, 101)
    paint_band(img, 0, 0, 512, 128, rgb("#5A6A2A"), rgb("#8E9A4A"), 102, mottle=0.1, streaks=0.3)


def one_pumpkin(sh, at, turn, rng):
    r = rng.uniform(0.16, 0.2)
    h = r * 1.3
    lathe_grid(sh, [(0.0, 0.0), (r * 0.8, 0.02), (r, h * 0.4), (r * 0.8, h * 0.85), (0.0, h * 0.8)], 24, (0.0, 0.25, 1.0, 1.0),
               lambda s: 0.65 + 0.35 * s, at=tuple(at), wobble=lambda th, s: (1 - 0.08 * (1 - math.cos(RIBS * th)) / 2, 0.0))
    top = at + Vector((0, 0, h * 0.82))
    stalk(sh, [top, top + Vector((0.01, 0, 0.05)), top + Vector((0.03, 0.01, 0.07))], [0.022, 0.018, 0.015], 5, (0.0, 0.0, 1.0, 0.25), lambda s: 0.8, cap_top=True)


def watermelons_paint(img):
    paint_rind(img, 0, 0, 512, 512, 111)


def one_watermelon(sh, at, turn, rng):
    L, R = rng.uniform(0.42, 0.5), rng.uniform(0.15, 0.18)
    prof = [(0.0, 0.0)] + [(R * math.sin(math.pi * t) ** 0.8, L * t) for t in (0.12, 0.3, 0.5, 0.7, 0.88)] + [(0.0, L)]
    c = at + Vector((-L / 2 * math.cos(turn), -L / 2 * math.sin(turn), R * 0.85))
    lathe_tilted(sh, prof, 14, (0.0, 0.0, 1.0, 1.0), lambda s: 0.7 + 0.3 * math.sin(math.pi * s) ** 0.5, c, (-math.sin(turn), math.cos(turn), 0), math.pi / 2)


def heads_paint(img):
    paint_disc(img, 0, 256, 512, 256, 121)
    paint_band(img, 0, 0, 512, 256, rgb("#E9A913"), rgb("#FFD43A"), 122, mottle=0.06, streaks=0.25, power=0.7)


def one_head(sh, at, turn, rng):
    r = 0.24
    lathe_grid(sh, [(0.0, 0.0), (r, 0.03), (r, 0.07), (0.0, 0.08)], 16, (0.0, 0.5, 1.0, 1.0), lambda s: 0.7 + 0.3 * s, at=tuple(at + Vector((0, 0, 0.02))))
    for j in range(18):
        a = TAU * j / 18 + turn
        leaf(sh, a, [(r * 0.85, 0.06), (r + 0.06, 0.07), (r + 0.13, 0.06)], lambda s: 0.012 + 0.085 * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.7, 1, 2,
             (0.0, 0.0, 1.0, 0.5), lambda s, a_: 0.8 + 0.2 * s, cup=0.2, round_tip=0.6, base=tuple(at))


bigbed()
giant_pumpkin()
giant_watermelon()
giant_sunflower()
pile("pile_pumpkins", pumpkins_paint, one_pumpkin, 131)
pile("pile_watermelons", watermelons_paint, one_watermelon, 132)
pile("pile_sunflower_heads", heads_paint, one_head, 133)
