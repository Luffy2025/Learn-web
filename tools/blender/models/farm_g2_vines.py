"""The farm's grade 2 vine crops, remade with their growing stages (the farm rework's stage 3a2: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: a short vine and leaves, no fruit) and its "bloom" look (growing: its flowers and a small young fruit, never
the ripe fruit's colour). Made as 3a1's pumpkin (farm_g1_fruit.py) but with no mound: grade 2's crops stand on the
farm's one shared mound (the farm's onMound), their foot at the soil (z = 0). One material a crop, the same name and
the same picture in every stage (the game shares a material by its name).

Each crop's reference first (what makes it read as itself at the farm window's size, about 30 px, beside its
look-alikes; in grey too):

  crop_watermelon        a big fat oval watermelon lying on the soil (bigger than life: about 0.37 m long), light lime
                         with bold, jagged dark green stripes along it (the stripes read even in grey), a short curly
                         stalk; its vine curling round it with deeply cut leaves held up behind and beside it, a
                         tendril. (Not the pumpkin: oval, striped, smooth; not the squash: one fat striped oval, not
                         pale long bells.)
  crop_watermelon_leafy  a short young vine: four small deeply cut leaves held up, a curly tip.
  crop_watermelon_bloom  the vine grown out with its cut leaves, small flat yellow flowers on it and one small pale
                         fruit, faintly striped (no bold contrast yet).
  crop_squash            two big butternut squashes lying in a V (bell-shaped: a round bulb and a long neck), a warm
                         butter-yellow, smooth and glossy (the brightest thing on the plot), among big rounded leaves.
                         (Not the pumpkin: long, smooth, no ribs; not the watermelon: pale, no stripes, two of them.)
  crop_squash_leafy      a few big young rounded leaves held up on their stalks.
  crop_squash_bloom      the leaves grown out, three big yellow trumpet flowers standing up and two small GREEN young
                         squashes (pale-striped, never yellow).

Materials (the game keeps "..._own" colours; the same names and pictures as farm_crops_2.py's, in every stage):
  watermelon_own   the watermelon's rind (ripe and young), stalk, vine, leaves, tendril and flowers
  squash_own       the squash's skin (ripe and young), stalks, vine, leaves and flowers

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g2_vines
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band,  # noqa: E402
                      paint_leaf, rgb, shaded_material, smooth, stalk)

opts = k.args()


def stage_name(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def shine(img, x0, y0, w, h, spots, col):
    """Soft painted shines (cu, cv, radius in pixels, strength) on a region: it reads as round and glossy."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    reg = img[y0:y0 + h, x0:x0 + w, :3]
    for cu, cv, r, a in spots:
        d = np.hypot((xx - cu * w) / 1.6, yy - cv * h) / r
        m = np.clip(1 - d, 0, 1) ** 1.5 * a
        reg[:] = reg * (1 - m[..., None]) + col[None, None, :] * m[..., None]


def lying(sh, prof, sides, rect, centre, az, lo=0.66, tilt=0.0):
    """A fruit lying on its side: (radius, along) points spun round a level axis at azimuth `az` (tipped up by `tilt` at
    its far end), from `centre` (its first point). The picture's rect: u round it (u = 0.25 is its top), v along it.
    Shaded lighter on top, darker on its belly and towards its ends (soft, round). Returns its far end."""
    A = Vector((math.cos(az) * math.cos(tilt), math.sin(az) * math.cos(tilt), math.sin(tilt)))
    B = UP.cross(A).normalized()
    C = A.cross(B).normalized()
    u0, v0, u1, v1 = rect
    L = prof[-1][1]
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(prof):
        s = z / L
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            d = B * math.cos(th) + C * math.sin(th)
            row_p.append(centre + A * z + d * r)
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
            up = d.z
            g = (lo + (1 - lo) * (0.55 + 0.45 * up)) * (0.86 + 0.14 * math.sin(math.pi * min(1.0, max(0.0, s))) ** 0.5)
            row_c.append((g, g, g))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sh.grid(pts, uvs, shades)
    if prof[-1][0] > 0:
        sh.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    if prof[0][0] > 0:
        sh.cap(rows[0][:-1], uvs[0][:-1], shades[0][:-1], flip=True)
    return centre + A * L


def umbrella(sh, rect, at, az, size, rng, phase, width=0.9, lift=0.5, lo=0.62, cup=0.3):
    """A big leaf held up on its stalk like a little umbrella, its blade tipped out (3a1's pumpkin leaf)."""
    def w(s):
        return 0.006 + (size * width - 0.006) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55
    path = [(0.0, 0.0), (size * 0.1, size * 0.8 * lift), (size * 0.42, size * lift), (size * 0.8, size * 0.8 * lift),
            (size, size * 0.6 * lift)]
    leaf(sh, az, path, w, 4, 6, rect, lambda s_, a_: (lo + (1 - lo) * min(1.0, s_ / 0.5)) * (1 - 0.07 * a_), cup=cup,
         flare=0.2, ruffle=0.005, round_tip=0.4, twist=rng.uniform(-0.35, 0.35), phase=phase, base=tuple(at))


def curl(sh, rect, at, turns=5, r=0.02, rise=0.03):
    """A curly tendril standing up off the vine."""
    pts = [at + Vector((r * math.cos(t * turns), r * math.sin(t * turns), 0.012 + rise * t)) for t in [i / 8 for i in range(9)]]
    stalk(sh, pts, [0.0025] * len(pts), 4, rect, lambda s_: 0.8)


def vine_line(sh, rect, pts, r0, r1):
    n = len(pts)
    stalk(sh, pts, [r0 + (r1 - r0) * i / (n - 1) for i in range(n)], 5, rect, lambda s_: 0.65 + 0.35 * s_)


# ---------------------------------------------------------------------------
# The watermelon

M_LEAF, M_RIND = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
M_YOUNG, M_FLOWER, M_VINE = (0.504, 0.26, 0.746, 0.49), (0.754, 0.26, 0.996, 0.49), (0.505, 0.01, 0.995, 0.24)


def paint_rind(img, x0, y0, w, h, seed, light, dark, stripes=8, width=0.5, top=None):
    """A watermelon's skin: light with jagged darker stripes running along it (u round, v along). top: a soft shine
    along its top (u = 0.25)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    wob = (0.16 * np.sin(v * 17 + seed) + 0.07 * np.sin(v * 41 + 2 * seed)) / stripes + 0.03 * (n - 0.5)
    s = np.abs(np.sin((u + wob) * math.pi * stripes))
    stripe = smooth(width + 0.08, width - 0.08, s)
    col = light[None, None, :] * (1 - stripe[..., None]) + dark[None, None, :] * stripe[..., None]
    col = col * (0.93 + 0.14 * n[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    if top is not None:
        shine(img, x0, y0, w, h, [(0.25, 0.42, w * 0.14, 0.32), (0.25, 0.4, w * 0.05, 0.35)], top)


def watermelon_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a deeply cut, lobed leaf (a deep, slightly grey green; a narrow light-to-dark range, never bright)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A6431"), rgb("#557E42"), rgb("#88A874"), rgb("#668F51"), 225,
               veins=6, vein_slope=1.0, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.1, frill=7, cut=0.32)
    # right top: the ripe rind, bright lime with bold jagged dark green stripes and a shine along its top
    paint_rind(img, 256, 256, 256, 256, 226, rgb("#B2DC6E"), rgb("#1E481D"), stripes=7, width=0.72, top=rgb("#E8FAC4"))
    # the young rind: pale green, its stripes only a little darker (no bold contrast yet)
    paint_rind(img, 256, 128, 128, 128, 229, rgb("#86A862"), rgb("#6A8E4C"), stripes=6, width=0.45)
    # the flowers: deeper yellow at the foot of each petal, bright at its tip
    paint_band(img, 384, 128, 128, 128, rgb("#E2A21E"), rgb("#FFE04A"), 228, mottle=0.04, streaks=0.06, power=0.7)
    # the vine, stalks and tendrils (green-brown)
    paint_band(img, 256, 0, 256, 128, rgb("#4D6A2C"), rgb("#7A9C4E"), 227, mottle=0.08, streaks=0.1)
    return shaded_material("watermelon_own", make_image("watermelon_pic", img), clip=True)


def melon_profile(L, R, rows=11, power=0.62):
    return [(0.0, 0.0)] + [(R * math.sin(math.pi * t) ** power, L * t) for t in [i / rows for i in range(1, rows)]] + [(0.0, L)]


def small_flower(sh, at, size):
    """A watermelon flower: five rounded yellow petals, open flat, looking up."""
    L = 0.024 * size
    for p in range(5):
        leaf(sh, TAU * p / 5 + 0.3, [(0.0, 0.0), (L * 0.5, L * 0.15), (L, L * 0.1)],
             lambda s: L * (0.2 + 0.75 * math.sin(math.pi * min(1.0, 0.12 + s))), 1, 2, M_FLOWER,
             lambda s, a: 0.82 + 0.18 * s, cup=0.15, round_tip=1.0, base=tuple(at))


def watermelon(stage="ripe"):
    """stage: "ripe" (crop_watermelon), "leafy" (young: a short vine, a few young cut leaves) or "bloom" (growing: the
    vine grown out, small yellow flowers, one small pale fruit)."""
    k.empty_scene()
    rng = random.Random(223)
    mat = watermelon_material()
    name = stage_name("crop_watermelon", stage)
    sh = Sheet(name)

    if stage == "ripe":
        # the melon: big, fat and oval, lying across the plot, a little sunk in; its stripes bold
        L, R = 0.37, 0.142
        az = 0.12
        A = Vector((math.cos(az), math.sin(az), 0))
        start = Vector((-0.02, -0.06, R * 0.75)) - A * L / 2
        end = lying(sh, melon_profile(L, R), 20, M_RIND, start, az, lo=0.62)
        stalk(sh, [end - A * 0.01, end + A * 0.02 + Vector((0, 0.0, 0.025)), end + A * 0.04 + Vector((0.0, -0.01, 0.03))],
              [0.009, 0.007, 0.005], 5, M_VINE, lambda s: 0.8, cap_top=True)
        # the vine: out of the stalk end, curling round behind the melon
        vine = [end + A * 0.01 + Vector((0, 0, -0.1)), Vector((0.18, 0.12, 0.012)), Vector((0.07, 0.235, 0.01)),
                Vector((-0.1, 0.225, 0.008)), Vector((-0.2, 0.07, 0.006))]
        vine_line(sh, M_VINE, vine, 0.009, 0.005)
        # deeply cut leaves held up behind and beside it (they frame the melon, never hide it)
        for i, (at, a, size) in enumerate([(vine[1], 0.6, 0.15), (vine[2], 1.4, 0.16), (vine[3], 1.9, 0.16),
                                           (vine[4], 2.8, 0.14), (Vector((-0.2, -0.1, 0.006)), 4.1, 0.12)]):
            umbrella(sh, M_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.7, width=0.85, lift=0.6)
        curl(sh, M_VINE, vine[2])
        curl(sh, M_VINE, vine[4] + Vector((0.0, -0.02, 0)), turns=4, r=0.015)
    elif stage == "bloom":
        # the vine grown out round the middle, its cut leaves, three small yellow flowers held up on it, and the young
        # fruit: small, pale, faintly striped (never the ripe one's bold lime and dark green)
        vine = [Vector((0.0, 0.0, 0.004)), Vector((0.12, 0.1, 0.01)), Vector((0.02, 0.22, 0.01)), Vector((-0.14, 0.17, 0.008)),
                Vector((-0.2, 0.02, 0.006))]
        vine_line(sh, M_VINE, vine, 0.008, 0.005)
        for i, (at, a, size) in enumerate([(vine[0], 5.4, 0.15), (vine[1], 0.6, 0.15), (vine[2], 1.5, 0.15),
                                           (vine[3], 2.3, 0.14), (vine[4], 3.4, 0.13), (vine[0], 4.0, 0.13)]):
            umbrella(sh, M_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.7, width=0.85, lift=0.55)
        for at, h in ((Vector((0.16, -0.07, 0.0)), 0.13), (Vector((-0.06, 0.12, 0.0)), 0.14), (Vector((-0.17, -0.1, 0.0)), 0.12)):
            foot = at * 0.6
            top = at + Vector((0, 0, h))
            stalk(sh, [foot, (foot + top) / 2 + Vector((0, 0, 0.02)), top], [0.004, 0.0035, 0.003], 4, M_VINE, lambda s: 0.8)
            small_flower(sh, top, 1.7)
        L, R = 0.12, 0.05
        az = -0.4
        A = Vector((math.cos(az), math.sin(az), 0))
        start = Vector((0.03, -0.12, R * 0.85)) - A * L / 2
        end = lying(sh, melon_profile(L, R, rows=7), 12, M_YOUNG, start, az, lo=0.7)
        stalk(sh, [end - A * 0.005, end + A * 0.02 + Vector((0, 0, 0.012)), vine[0] + Vector((0.02, -0.03, 0.01))],
              [0.005, 0.004, 0.004], 4, M_VINE, lambda s: 0.8)
        curl(sh, M_VINE, vine[3])
    else:
        # young: a short vine creeping out of the middle, four young cut leaves held up, a curly tip
        vine = [Vector((0.07, -0.05, 0.0)), Vector((0.0, 0.0, 0.008)), Vector((-0.07, 0.03, 0.008)), Vector((-0.13, 0.08, 0.008)),
                Vector((-0.15, 0.15, 0.01))]
        vine_line(sh, M_VINE, vine, 0.007, 0.0045)
        for i, (at, a, size) in enumerate([(vine[0], 5.4, 0.1), (vine[0], 0.3, 0.09), (vine[1], 4.2, 0.1), (vine[2], 1.4, 0.1),
                                           (vine[3], 3.6, 0.09), (vine[4], 1.9, 0.06)]):
            umbrella(sh, M_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.3, width=0.8, lift=0.5)
        curl(sh, M_VINE, vine[4], turns=4, r=0.014, rise=0.02)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The squash (butternut)

Q_LEAF, Q_SKIN = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
Q_GREEN, Q_FLOWER, Q_VINE = (0.504, 0.26, 0.746, 0.49), (0.754, 0.26, 0.996, 0.49), (0.505, 0.01, 0.995, 0.24)


def squash_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a big rounded, softly lobed leaf, faintly silver-speckled (a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#386630"), rgb("#557F40"), rgb("#8AAE70"), rgb("#689452"), 253,
               veins=5, vein_slope=1.2, rib=0.07, rim_w=0.05, vein_w=0.018, mottle=0.14, frill=4, cut=0.1)
    # right top: the ripe skin, a warm butter-yellow (deeper at the stalk end), smooth, a shine along its top
    paint_band(img, 256, 256, 256, 256, rgb("#F7CB5A"), rgb("#E9A93A"), 254, mottle=0.05, streaks=0.05, power=1.2)
    shine(img, 256, 256, 256, 256, [(0.25, 0.3, 34.0, 0.45), (0.25, 0.32, 12.0, 0.4), (0.25, 0.75, 22.0, 0.35)],
          rgb("#FFF1C4"))
    # the young skin: mid green with pale stripes along it (never yellow)
    yy, xx = np.mgrid[0:128, 0:128].astype(np.float32)
    u, v = (xx + 0.5) / 128, (yy + 0.5) / 128
    col = rgb("#4C7A2C")[None, None, :] * (1 - v[..., None]) + rgb("#6C9440")[None, None, :] * v[..., None]
    stripe = smooth(0.12, 0.04, np.abs((u * 10) % 1.0 - 0.5))
    col = col * (1 - 0.5 * stripe[..., None]) + rgb("#B4CC82")[None, None, :] * (0.5 * stripe[..., None])
    img[128:256, 256:384, :3] = col
    img[128:256, 256:384, 3] = 1.0
    # the flowers: deep golden in the throat to a bright yellow rim
    paint_band(img, 384, 128, 128, 128, rgb("#E0861A"), rgb("#FFD83C"), 256, mottle=0.04, streaks=0.08, power=0.7)
    # the vine and stalks (green-brown)
    paint_band(img, 256, 0, 256, 128, rgb("#5E6A2E"), rgb("#8EA25A"), 255, mottle=0.08, streaks=0.12)
    return shaded_material("squash_own", make_image("squash_pic", img), clip=True)


# a butternut's profile (radius, along), from the round bulb's end to the neck's end
BUTTERNUT = [(0.0, 0.0), (0.045, 0.006), (0.07, 0.025), (0.08, 0.055), (0.076, 0.09), (0.06, 0.125), (0.047, 0.16),
             (0.043, 0.2), (0.043, 0.24), (0.038, 0.27), (0.022, 0.29), (0.0, 0.295)]


def butternut(sh, rect, at, az, scale, lo=0.68, sides=14, rows=None):
    prof = [(r * scale, z * scale) for r, z in (rows or BUTTERNUT)]
    A = Vector((math.cos(az), math.sin(az), 0))
    start = Vector(at) + Vector((0, 0, 0.064 * scale)) - A * prof[-1][1] / 2
    end = lying(sh, prof, sides, rect, start, az, lo=lo, tilt=0.06)
    stalk(sh, [end - A * 0.008 * scale, end + A * 0.018 * scale + Vector((0, 0, 0.01 * scale)),
               end + A * 0.03 * scale + Vector((0, 0, 0.006 * scale))],
          [0.01 * scale, 0.009 * scale, 0.008 * scale], 5, Q_VINE, lambda s: 0.75, cap_top=True)
    return end


def trumpet(sh, at, size, p):
    """A big squash flower standing up: a yellow trumpet opening into a five-pointed star (3a1's pumpkin flower)."""
    prof = [(0.004, 0.0), (0.01, 0.022), (0.02, 0.042), (0.046, 0.054)]
    lathe_grid(sh, [(a * size, b * size) for a, b in prof], 10, Q_FLOWER, lambda s: 0.78 + 0.22 * s, at=tuple(at),
               wobble=lambda th, s: (1 + 0.24 * s ** 3 * math.cos(5 * th + p), 0.008 * size * s ** 3 * math.cos(5 * th + p)))


def squash(stage="ripe"):
    """stage: "ripe" (crop_squash), "leafy" (young: a few big young leaves) or "bloom" (growing: big yellow trumpet
    flowers and two small green squashes)."""
    k.empty_scene()
    rng = random.Random(251)
    mat = squash_material()
    name = stage_name("crop_squash", stage)
    sh = Sheet(name)
    lift = 0.38  # the leaves held low (the plant stays low, as today's)

    if stage == "ripe":
        # two big butternuts lying in a V, the brightest thing on the plot (bigger than life: about 0.33 m long)
        butternut(sh, Q_SKIN, Vector((0.0, -0.11, 0.0)), 0.08, 1.12)
        butternut(sh, Q_SKIN, Vector((0.03, 0.08, 0.0)), -0.2, 0.9)
        vine = [Vector((0.2, 0.0, 0.008)), Vector((0.22, 0.17, 0.012)), Vector((0.07, 0.22, 0.01)), Vector((-0.1, 0.2, 0.008)),
                Vector((-0.2, 0.08, 0.006))]
        vine_line(sh, Q_VINE, vine, 0.009, 0.005)
        for i, (at, a, size) in enumerate([(vine[1], 0.5, 0.17), (vine[2], 1.4, 0.18), (vine[3], 1.9, 0.17), (vine[4], 2.9, 0.16),
                                           (Vector((-0.2, -0.13, 0.006)), 3.8, 0.13)]):
            umbrella(sh, Q_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.1, width=1.0, lift=lift)
        curl(sh, Q_VINE, vine[2], turns=4, r=0.016, rise=0.025)
    elif stage == "bloom":
        # the leaves grown out round the middle, three big trumpet flowers standing up, two small green young squashes
        vine = [Vector((0.0, 0.0, 0.004)), Vector((0.14, 0.1, 0.01)), Vector((0.02, 0.24, 0.01)), Vector((-0.16, 0.16, 0.008)),
                Vector((-0.22, 0.0, 0.006))]
        vine_line(sh, Q_VINE, vine, 0.009, 0.005)
        for i, (at, a, size) in enumerate([(vine[0], 5.5, 0.17), (vine[1], 0.5, 0.17), (vine[2], 1.5, 0.17), (vine[3], 2.4, 0.16),
                                           (vine[4], 3.4, 0.15)]):
            umbrella(sh, Q_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.1, width=1.0, lift=lift)
        for (x, y, hgt, size) in ((0.12, -0.08, 0.13, 1.25), (-0.12, -0.06, 0.12, 1.2), (-0.02, 0.15, 0.14, 1.2)):
            foot = Vector((x * 0.4, y * 0.4, 0.0))
            top = Vector((x, y, hgt))
            stalk(sh, [foot, (foot + top) / 2 + Vector((0, 0, 0.02)), top], [0.005, 0.0045, 0.004], 3, Q_VINE, lambda s: 0.75 + 0.25 * s)  # (3 sides: at most the ripe one's triangles)
            trumpet(sh, top - Vector((0, 0, 0.004)), size, rng.uniform(0, TAU))
        butternut(sh, Q_GREEN, Vector((0.04, -0.17, 0.0)), -0.15, 0.45, lo=0.72, sides=10)
        butternut(sh, Q_GREEN, Vector((0.2, 0.06, 0.0)), 1.2, 0.4, lo=0.72, sides=10)
    else:
        # young: four big young rounded leaves held up from the middle, a small new one opening, a short runner
        vine = [Vector((0.0, 0.0, 0.0)), Vector((0.06, 0.05, 0.008)), Vector((0.1, 0.12, 0.01))]
        vine_line(sh, Q_VINE, vine, 0.008, 0.005)
        for i, (at, a, size) in enumerate([(vine[0], 5.5, 0.15), (vine[0], 3.6, 0.14), (vine[0], 2.1, 0.14),
                                           (vine[1], 0.4, 0.13), (vine[2], 1.3, 0.08)]):
            umbrella(sh, Q_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.3, width=1.0, lift=0.85)
        curl(sh, Q_VINE, vine[2], turns=4, r=0.012, rise=0.02)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1800, smooth_angle=60, keep_origin=True)


for stage in ("ripe", "leafy", "bloom"):
    watermelon(stage)
    squash(stage)
