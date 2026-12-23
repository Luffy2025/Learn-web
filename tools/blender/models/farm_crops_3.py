"""The Farm's grade 3 crops (docs/design/GARDEN_FARM_PRD.md stage 4b: levels 26 to 40). A Model Script: see
docs/BLENDER.md. As models/farm_crops_2.py's: the ripe plant only (no mound: the farm's one shared mound goes under it),
its foot at the soil (z = 0), one material of its own, crop_kit.py's helpers.

Each crop's reference first (what makes it read as itself, beside its look-alikes):

  crop_garlic        three garlic plants: plump white bulbs (cloves showing as soft lobes, faint purple streaks) half
                     out of the soil, flat blue-green strap leaves folded along their middle. (Not the onions: white,
                     lobed bulbs, flat leaves; not the spring onions: big bulbs, arching flat leaves.)
  crop_lilies        three tall lily stems (about 0.6 m): narrow leaves all the way up, big trumpet flowers of six
                     pink-and-white petals curling back, freckled, long orange-tipped stamens; a closed bud. (Not the
                     tulips: tall, trumpets with curled-back petals; not the roses: no bush.)
  crop_melon         a round cantaloupe (about 0.26 m across) lying on the soil: beige-tan skin under a raised
                     grey-green net; its vine with rounded lobed leaves, a tendril, a yellow flower. (Not the watermelon:
                     round, netted beige, no stripes; not the pumpkin: no ribs, not orange.)
  crop_sugar_cane    a clump of five tall canes (to about 1.25 m): jointed stalks, purple-green with pale rings at
                     each joint, long narrow leaves arching out at the top, a dry brown one low down. (Not the corn: a
                     clump of jointed canes, no ears or tassels.)
  crop_peppers       a bushy pepper plant (about 0.42 m): glossy dark oval leaves, five bell peppers hanging (red,
                     yellow and green), each with its green cap.
  crop_raspberries   four arching raspberry canes (about 0.7 m): leaves of three serrated leaflets, clusters of red
                     raspberries (bumpy, cone-shaped). (Not the blueberries: canes, red bumpy berries; not the
                     strawberries: tall canes.)
  crop_cucumber      cucumbers up an A-frame of two canes (about 0.7 m): a twining vine, big rough lobed leaves, yellow
                     flowers, four long dark green cucumbers hanging, pale-striped and bumpy. (Not the watermelon: long,
                     hanging; not the squash: dark green, slim.)
  crop_wheat         a clump of golden wheat (about 0.72 m): thin straw stalks, each with a plump ear and its bristles,
                     a few dry leaves. (Not the corn or sugar cane: golden, many thin stalks.)
  crop_sweet_potato  a low spreading vine (about 0.6 m across): heart-shaped leaves (some purple-tinged) on trailing
                     runners, three long red-purple sweet potatoes showing at the soil. (Not the potato: long purple
                     tubers, a low vine, no flowers.)

Materials (each name one model's): garlic_own, lily_own, melon_own, cane_own, pepper_own, raspberry_own,
cucumber_own, wheat_own, sweet_potato_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_crops_3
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


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def heartw(w):
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)


def helix(foot, top, turns, r, n=10, phase=0.0):
    out = []
    for i in range(n + 1):
        t = i / n
        a = phase + TAU * turns * t
        out.append(foot.lerp(top, t) + Vector((r * math.cos(a), r * math.sin(a), 0)))
    return out


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a raspberry's drupelets, a wheat ear's grains): u round, v along."""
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


def picture(name, regions):
    """A 512 × 512 picture: a leaf on the left half (regions[0]: paint_leaf's arguments), the right half's bands."""
    img = np.zeros((512, 512, 4), np.float32)
    leaf_args = regions[0]
    paint_leaf(img, 0, 0, 256, 512, *leaf_args[0], **leaf_args[1])
    for fn, args, kw in regions[1:]:
        fn(img, *args, **kw)
    return make_image(name, img)


# ---------------------------------------------------------------------------
# Garlic

def garlic():
    k.empty_scene()
    rng = random.Random(311)
    img = picture("garlic_pic", [
        ((rgb("#4F7E5E"), rgb("#8FB89A"), rgb("#C8DCC8"), rgb("#7FA88A"), 313), dict(veins=0, rib=0.09, rim_w=0.04, mottle=0.06)),
        (paint_band, (256, 128, 256, 384, rgb("#C6A4C2"), rgb("#FBF8F1"), 314), dict(mottle=0.04, streaks=0.3, power=0.5)),
        (paint_band, (256, 0, 256, 128, rgb("#D8CDB8"), rgb("#F2ECDC"), 315), dict(mottle=0.06, streaks=0.4)),
    ])
    mat = shaded_material("garlic_own", img, clip=True)
    LEAF, BULB, ROOT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.25, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_garlic")
    for n, (x, y, r) in enumerate([(-0.07, 0.04, 0.042), (0.075, 0.03, 0.04), (0.0, -0.07, 0.044)]):
        c = Vector((x, y, -0.008))
        prof = [(0.0, -0.004), (r * 0.7, 0.0), (r, r * 0.55), (r * 0.85, r * 1.05), (r * 0.35, r * 1.35), (r * 0.15, r * 1.55)]
        lathe_grid(sh, prof, 12, BULB, lambda s: 0.72 + 0.28 * math.sin(math.pi * min(1.0, s * 1.1)), at=tuple(c),
                   wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.09 * abs(math.sin(3 * th + p)) * math.sin(math.pi * s), 0.0))
        neck = c + Vector((0, 0, r * 1.5))
        stalk(sh, [neck, neck + Vector((0, 0, 0.06))], [0.009, 0.007], 5, LEAF, lambda s: 0.8)
        for j in range(5):
            a = TAU * j / 5 + n + rng.uniform(-0.3, 0.3)
            L = rng.uniform(0.2, 0.28)
            leaf(sh, a, [(0.0, 0.0), (L * 0.15, L * 0.45), (L * 0.5, L * 0.62), (L * 0.85, L * 0.45), (L, L * 0.25)], strap(0.028),
                 2, 6, LEAF, shade_leaf(0.6), cup=0.45, flare=0.05, round_tip=0.2, twist=rng.uniform(-0.4, 0.4), phase=j,
                 base=tuple(neck + Vector((0, 0, 0.04))))
    # a fourth, pulled up and lying on the soil at the front: its bulb and roots
    o = Vector((0.06, -0.17, 0.03))
    lathe_tilted(sh, [(0.0, -0.035), (0.03, -0.03), (0.04, 0.0), (0.03, 0.03), (0.012, 0.05), (0.0, 0.06)], 10, BULB,
                 lambda s: 0.75 + 0.25 * s, o, (1, 0, 0), math.pi / 2)
    for j in range(5):
        a = -0.6 + 0.3 * j
        stalk(sh, [o + Vector((0, 0.03, 0)), o + Vector((0.03 * math.sin(a), 0.06, -0.015)), o + Vector((0.05 * math.sin(a), 0.085, -0.025))],
              [0.002, 0.0015, 0.001], 3, ROOT, lambda s: 0.85)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_garlic", opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Lilies

def paint_petal_spots(img, x0, y0, w, h, seed):
    """A lily's petal: white at the tip, pink towards the middle, dark freckles near its foot."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    pink, white, freck = rgb("#E2577F"), rgb("#FFF4F6"), rgb("#7A1838")
    t = smooth(0.15, 0.85, v)
    col = pink[None, None, :] * (1 - t[..., None]) + white[None, None, :] * t[..., None]
    rng = np.random.default_rng(seed)
    for _ in range(70):
        cx, cy = rng.uniform(0.25, 0.75), rng.uniform(0.08, 0.5)
        d = np.hypot((u - cx) * 1.0, (v - cy) * 2.0)
        f = smooth(0.025, 0.012, d)
        col = col * (1 - f[..., None]) + freck[None, None, :] * f[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def lilies():
    k.empty_scene()
    rng = random.Random(321)
    img = picture("lily_pic", [
        ((rgb("#2F6A2E"), rgb("#5C9A44"), rgb("#9CC77A"), rgb("#4E8A3A"), 323), dict(veins=0, rib=0.06, rim_w=0.04, mottle=0.08)),
        (paint_petal_spots, (256, 192, 256, 320, 324), {}),
        (paint_band, (256, 64, 256, 128, rgb("#3F6E2A"), rgb("#7AA552"), 325), dict(mottle=0.05, streaks=0.1)),
        (paint_band, (256, 0, 256, 64, rgb("#C25A12"), rgb("#F39A2E"), 326), dict(mottle=0.05)),
    ])
    mat = shaded_material("lily_own", img, clip=True)
    LEAF, PETAL, STEM, ANTHER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)
    sh = Sheet("crop_lilies")
    for n, (x, y, H) in enumerate([(-0.05, 0.03, 0.62), (0.06, 0.02, 0.56), (0.0, -0.06, 0.5)]):
        foot = Vector((x, y, -0.01))
        lean = Vector((x * 0.6, y * 0.6, 0))
        top = foot + UP * H + lean
        stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.007, 0.006, 0.004], 5, STEM, lambda s: 0.75 + 0.25 * s)
        for j in range(9):
            t = 0.12 + j * 0.085
            at = foot.lerp(top, t)
            a = j * 2.1 + n
            L = 0.09 - 0.004 * j
            leaf(sh, a, [(0.0, 0.0), (L * 0.35, L * 0.4), (L, L * 0.35)], strap(0.02), 1, 4, LEAF, shade_leaf(0.6),
                 cup=0.3, flare=0.1, round_tip=0.3, twist=rng.uniform(-0.3, 0.3), phase=j, base=tuple(at))
        # its trumpets: at the top facing out and a little down; the shortest stem a closed bud
        heads = [top] if n == 2 else [top, foot.lerp(top, 0.82)]
        for hi, c in enumerate(heads):
            face_a = n * 2.0 + hi * 2.6 + 0.6
            if n == 2:
                ball(sh, PETAL, c + Vector((0, 0, 0.04)), 0.016, sides=6, rows=4, squash=2.6)
                continue
            F = Vector((math.cos(face_a), math.sin(face_a), -0.35)).normalized()
            for p in range(6):
                pa = face_a + TAU * p / 6
                D = Vector((math.cos(pa), math.sin(pa), 0))
                # (each petal: out along the trumpet, its tip curling back)
                pts_out = (D * 0.25 + F).normalized()
                leaf(sh, pa, [(0.0, 0.0), (0.03, 0.01 + F.z * 0.02), (0.06, 0.03 + F.z * 0.03), (0.075, 0.045 + F.z * 0.02)],
                     lambda s: 0.006 + 0.03 * math.sin(math.pi * min(1.0, 0.1 + s * 0.85)) ** 0.7, 2, 4, PETAL,
                     lambda s, a_: 0.7 + 0.3 * s, cup=0.35, flare=0.5, round_tip=0.8, base=tuple(c + pts_out * 0.005))
            for p in range(3):
                pa = face_a + (p - 1) * 0.35
                tip = c + Vector((math.cos(pa) * 0.06, math.sin(pa) * 0.06, 0.025))
                stalk(sh, [c, c.lerp(tip, 0.6) + Vector((0, 0, 0.012)), tip], [0.0015, 0.0013, 0.001], 3, STEM, lambda s: 0.9)
                ball(sh, ANTHER, tip, 0.0045, sides=4, rows=2, squash=1.6)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_lilies", opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Melon (cantaloupe)

def paint_net(img, x0, y0, w, h, seed):
    """A cantaloupe's skin: beige-tan under a raised grey-green net."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    n1 = noise((h, w), seed, w * 0.12)
    n2 = noise((h, w), seed + 1, w * 0.09)
    line = np.minimum(np.abs(np.sin(n1 * 26)), np.abs(np.sin(n2 * 23)))
    net = smooth(0.25, 0.08, line)
    skin, netc = rgb("#C9A766"), rgb("#E6DCC4")
    under = rgb("#8E9A62")
    col = skin[None, None, :] * (0.9 + 0.2 * n1[..., None])
    col = col * (1 - 0.4 * smooth(0.5, 0.2, line)[..., None]) + under[None, None, :] * (0.4 * smooth(0.5, 0.2, line)[..., None])
    col = col * (1 - net[..., None]) + netc[None, None, :] * net[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def melon():
    k.empty_scene()
    rng = random.Random(331)
    img = picture("melon_pic", [
        ((rgb("#3F7030"), rgb("#73A24E"), rgb("#BFD8A0"), rgb("#86B062"), 333), dict(veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.1, frill=5, cut=0.12)),
        (paint_net, (256, 192, 256, 320, 334), {}),
        (paint_band, (256, 64, 256, 128, rgb("#55702E"), rgb("#86A656"), 335), dict(mottle=0.08, streaks=0.1)),
        (paint_band, (256, 0, 256, 64, rgb("#E5B21E"), rgb("#FFE15A"), 336), dict(mottle=0.05)),
    ])
    mat = shaded_material("melon_own", img, clip=True)
    LEAF, SKIN, VINE, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)
    sh = Sheet("crop_melon")
    R = 0.13
    ball(sh, SKIN, Vector((-0.03, 0.0, R * 0.92)), R, sides=16, rows=8, squash=0.95,
         shade=lambda s: 0.7 + 0.3 * math.sin(math.pi * min(1.0, s * 1.15)) ** 0.5)
    top = Vector((-0.03, 0.0, R * 1.85))
    stalk(sh, [top, top + Vector((0.02, 0.01, 0.02)), top + Vector((0.04, 0.0, 0.025))], [0.007, 0.005, 0.004], 5, VINE, lambda s: 0.8, cap_top=True)
    vine = [Vector((0.08, 0.02, 0.012)), Vector((0.2, 0.07, 0.012)), Vector((0.26, 0.2, 0.01)), Vector((0.14, 0.29, 0.008)), Vector((-0.05, 0.25, 0.006))]
    stalk(sh, vine, [0.008, 0.007, 0.006, 0.005, 0.004], 5, VINE, lambda s: 0.65 + 0.35 * s)
    for i, (at, a, size) in enumerate([(vine[1], 5.8, 0.15), (vine[2], 0.7, 0.15), (vine[3], 1.6, 0.14), (vine[4], 2.6, 0.13),
                                       (Vector((-0.15, -0.14, 0.008)), 3.9, 0.14)]):
        leaf(sh, a, [(0.0, 0.0), (size * 0.15, size * 0.32), (size * 0.5, size * 0.4), (size * 0.85, size * 0.28), (size, size * 0.2)],
             lobed(size * 0.9), 4, 6, LEAF, shade_leaf(0.55), cup=0.3, flare=0.2, ruffle=0.004, round_tip=0.4,
             twist=rng.uniform(-0.4, 0.4), phase=i * 1.4, base=tuple(Vector(at) + Vector((0, 0, 0.004))))
    curl = [vine[2] + Vector((0.016 * math.cos(t * 6), 0.016 * math.sin(t * 6), 0.012 + 0.028 * t)) for t in [i / 8 for i in range(9)]]
    stalk(sh, curl, [0.002] * len(curl), 4, VINE, lambda s: 0.8)
    c = vine[3] + Vector((0, 0, 0.028))
    for p in range(5):
        leaf(sh, TAU * p / 5, [(0.0, 0.0), (0.01, 0.004), (0.018, 0.0)], lambda s: 0.004 + 0.01 * math.sin(math.pi * s), 1, 2,
             FLOWER, lambda s, a: 0.95, cup=0.15, round_tip=1.0, base=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_melon", opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Sugar cane

def paint_cane(img, x0, y0, w, h, seed):
    """A cane's skin along it: purple-green, a pale waxy ring and a darker band at each joint (v along, 6 joints)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h * 6
    fv = v - np.floor(v)
    n = noise((h, w), seed, w * 0.3)
    base = rgb("#7A5A78") * (1 - fv[..., None] * 0.25) + rgb("#7E9A52") * (fv[..., None] * 0.25)
    col = base * (0.9 + 0.2 * n[..., None])
    ring = smooth(0.06, 0.0, np.abs(fv - 0.04))
    dark = smooth(0.12, 0.06, np.abs(fv - 0.12))
    col = col * (1 - 0.7 * ring[..., None]) + rgb("#E8E2C8")[None, None, :] * (0.7 * ring[..., None])
    col = col * (1 - 0.35 * dark[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def sugar_cane():
    k.empty_scene()
    rng = random.Random(341)
    img = picture("cane_pic", [
        ((rgb("#3E7A32"), rgb("#7CB250"), rgb("#C6E09C"), rgb("#8EC064"), 343), dict(veins=0, rib=0.04, rim_w=0.04, mottle=0.08)),
        (paint_cane, (256, 128, 256, 384, 344), {}),
        (paint_band, (256, 0, 256, 128, rgb("#8A6E44"), rgb("#CDB27C"), 345), dict(mottle=0.08, streaks=0.25)),
    ])
    mat = shaded_material("cane_own", img, clip=True)
    LEAF, CANE, DRY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.25, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_sugar_cane")
    for n in range(5):
        a = TAU * n / 5 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.045 + Vector((0, 0, -0.02))
        H = rng.uniform(0.85, 1.05)
        lean = D * rng.uniform(0.04, 0.09)
        top = foot + UP * H + lean
        stalk(sh, [foot, foot.lerp(top, 0.35), foot.lerp(top, 0.7), top], [0.017, 0.016, 0.014, 0.01], 6, CANE, lambda s: 0.7 + 0.3 * s)
        for j in range(5):
            la = a + j * 2.4 + rng.uniform(-0.4, 0.4)
            L = rng.uniform(0.24, 0.31)
            at = top.lerp(foot, 0.04 * j)
            leaf(sh, la, [(0.0, 0.0), (L * 0.2, L * 0.4), (L * 0.55, L * 0.45), (L * 0.85, L * 0.2), (L, 0.0)], strap(0.04),
                 2, 7, LEAF, shade_leaf(0.55), cup=0.15, flare=0.1, ruffle=0.004, round_tip=0.2, twist=rng.uniform(-0.6, 0.6),
                 phase=j + n, base=tuple(at))
        at = foot.lerp(top, 0.3)
        L = 0.24
        leaf(sh, a + 1.2, [(0.0, 0.0), (L * 0.3, L * 0.1), (L * 0.7, -L * 0.15), (L, -L * 0.4)], strap(0.03), 2, 5, DRY,
             shade_leaf(0.7), cup=0.1, flare=0.2, round_tip=0.2, twist=0.4, base=tuple(at))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_sugar_cane", opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Peppers

def peppers():
    k.empty_scene()
    rng = random.Random(351)
    img = picture("pepper_pic", [
        ((rgb("#245A22"), rgb("#3F8A32"), rgb("#86BC6A"), rgb("#3A7A2E"), 353), dict(veins=6, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.08)),
        (paint_band, (256, 384, 256, 128, rgb("#A80E12"), rgb("#F23A2A"), 354), dict(mottle=0.05, streaks=0.06, power=0.8)),
        (paint_band, (256, 256, 256, 128, rgb("#E2A00E"), rgb("#FFD940"), 355), dict(mottle=0.05, streaks=0.06, power=0.8)),
        (paint_band, (256, 128, 256, 128, rgb("#2E7A1E"), rgb("#6EBE3E"), 356), dict(mottle=0.05, streaks=0.06, power=0.8)),
        (paint_band, (256, 0, 256, 128, rgb("#3E6A2A"), rgb("#6E9A44"), 357), dict(mottle=0.05, streaks=0.1)),
    ])
    mat = shaded_material("pepper_own", img, clip=True)
    LEAF, RED, YELLOW, GREEN, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.75, 1.0, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_peppers")
    tips = []
    for i in range(6):
        a = TAU * i / 6 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.28, 0.38)
        out = rng.uniform(0.08, 0.14)
        foot = Vector((0, 0, -0.01))
        mid = foot + D * out * 0.4 + UP * h * 0.55
        tip = foot + D * out + UP * h
        stalk(sh, [foot, mid, tip], [0.009, 0.007, 0.004], 5, STEM, lambda s: 0.7 + 0.3 * s)
        tips.append((mid, tip, a))
        for j, t in enumerate((0.4, 0.55, 0.7, 0.85, 1.0)):
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            leaf(sh, a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.3, 0.3), [(0.0, 0.0), (0.03, 0.015), (0.07, 0.0)], oval(0.042), 2, 4, LEAF,
                 shade_leaf(0.6), cup=0.25, flare=0.15, round_tip=0.5, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
    # five bell peppers hanging under the leaves: red, yellow and green, each with its green cap
    for i, ((mid, tip, a), rect) in enumerate(zip(tips[:5], (RED, YELLOW, RED, GREEN, YELLOW))):
        hang = mid.lerp(tip, 0.5) + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, -0.02))
        prof = [(0.0, -0.075), (0.02, -0.072), (0.032, -0.055), (0.036, -0.03), (0.034, -0.008), (0.018, 0.0), (0.0, 0.004)]
        lathe_grid(sh, prof, 10, rect, lambda s: 0.62 + 0.38 * s, at=tuple(hang),
                   wobble=lambda th, s, p=rng.uniform(0, TAU): (1 - 0.1 * abs(math.sin(1.5 * th + p)) ** 2, 0.0))
        stalk(sh, [hang + Vector((0, 0, 0.002)), hang + Vector((0, 0, 0.02)), mid.lerp(tip, 0.5)], [0.006, 0.004, 0.003], 4, STEM, lambda s: 0.8)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_peppers", opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Raspberries

def raspberries():
    k.empty_scene()
    rng = random.Random(361)
    img = picture("raspberry_pic", [
        ((rgb("#3A6E30"), rgb("#6C9E4A"), rgb("#B4D294"), rgb("#9DC082"), 363), dict(veins=7, vein_slope=1.1, rib=0.05, rim_w=0.06, vein_w=0.012, mottle=0.1, frill=13, cut=0.06)),
        (paint_dots, (256, 256, 256, 256, rgb("#C8142E"), rgb("#FF8A8A"), rgb("#6A0818"), 364), dict(per=8, rows=9)),
        (paint_band, (256, 0, 256, 256, rgb("#6A4A2E"), rgb("#9E7A52"), 365), dict(mottle=0.08, streaks=0.2)),
    ])
    mat = shaded_material("raspberry_own", img, clip=True)
    LEAF, BERRY, CANE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_raspberries")
    for i in range(4):
        a = TAU * i / 4 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.55, 0.7)
        foot = D * 0.03 + Vector((0, 0, -0.01))
        mid = foot + D * 0.06 + UP * h * 0.7
        tip = foot + D * 0.2 + UP * h * 0.85
        cane = [foot, mid, tip]
        stalk(sh, cane, [0.008, 0.006, 0.003], 5, CANE, lambda s: 0.7 + 0.3 * s)
        for j, t in enumerate((0.32, 0.5, 0.66, 0.8, 0.95)):
            at = foot.lerp(mid, t / 0.7) if t < 0.7 else mid.lerp(tip, (t - 0.7) / 0.3)
            la = a + (j % 2 - 0.5) * 2.2
            for d in (-0.55, 0.0, 0.55):
                size = 0.08 if d == 0 else 0.065
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.4, size * 0.12), (size, -size * 0.05)], oval(size * 0.6), 2, 3, LEAF,
                     shade_leaf(0.6), cup=0.25, flare=0.15, round_tip=0.5, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
            if j in (1, 3):
                for b in range(3):
                    ba = la + 1.2 + b * 0.9
                    c = at + Vector((0.025 * math.cos(ba), 0.025 * math.sin(ba), -0.025 - 0.008 * b))
                    lathe_grid(sh, [(0.0, -0.016), (0.008, -0.013), (0.012, -0.005), (0.012, 0.003), (0.007, 0.008), (0.0, 0.009)], 6, BERRY,
                               lambda s: 0.7 + 0.3 * s, at=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_raspberries", opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Cucumbers up an A-frame

def cucumber():
    k.empty_scene()
    rng = random.Random(371)
    img = picture("cucumber_pic", [
        ((rgb("#386A2A"), rgb("#689A44"), rgb("#B0CE90"), rgb("#7AAA56"), 373), dict(veins=5, vein_slope=1.2, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.12, frill=5, cut=0.13)),
        (paint_band, (256, 256, 256, 256, rgb("#1F4A18"), rgb("#4E8A30"), 374), dict(mottle=0.16, streaks=0.35, power=1.2)),
        (paint_band, (256, 96, 256, 160, rgb("#B49A62"), rgb("#E2CE98"), 375), dict(mottle=0.05, streaks=0.2)),
        (paint_band, (256, 32, 256, 64, rgb("#E5B21E"), rgb("#FFE15A"), 376), dict(mottle=0.05)),
        (paint_band, (256, 0, 256, 32, rgb("#4A7A30"), rgb("#7AA852"), 377), dict(mottle=0.05)),
    ])
    mat = shaded_material("cucumber_own", img, clip=True)
    LEAF, CUKE, CANE, FLOWER, VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0625, 1.0, 0.1875), (0.5, 0.0, 1.0, 0.0625)
    sh = Sheet("crop_cucumber")
    H = 0.72
    # the A-frame: two pairs of canes crossing at the top, a cane along the top
    for y in (-0.09, 0.09):
        for x in (-0.16, 0.16):
            stalk(sh, [(x, y, -0.02), (0.0, y, H)], [0.007, 0.006], 4, CANE, lambda s: 0.85)
    stalk(sh, [(0.0, -0.13, H - 0.01), (0.0, 0.13, H - 0.01)], [0.006, 0.006], 4, CANE, lambda s: 0.85)
    for n, x in enumerate((-0.15, 0.15)):
        f = Vector((x, 0.0, 0.0))
        pts = helix(f, Vector((x * 0.1, 0.0, H - 0.04)), 1.3, 0.04, n=10, phase=n * 2)
        stalk(sh, pts, [0.005] * len(pts), 4, VINE, lambda s: 0.8)
        for j in range(1, 10):
            at = pts[j]
            a = rng.uniform(0, TAU) if j % 2 else (-math.pi / 2 + rng.uniform(-0.6, 0.6))
            size = rng.uniform(0.09, 0.12)
            leaf(sh, a, [(0.0, 0.0), (size * 0.2, size * 0.25), (size * 0.6, size * 0.25), (size, size * 0.05)], lobed(size * 0.9), 3, 5,
                 LEAF, shade_leaf(0.55), cup=0.3, flare=0.2, ruffle=0.004, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=j, base=tuple(at))
        for j, t in enumerate((3, 6)):
            at = pts[t] + Vector((0, -0.04, 0.0))
            L = 0.16
            prof = [(0.0, 0.0), (0.012, -0.01), (0.019, -0.04), (0.02, -0.09), (0.018, -0.13), (0.011, -L + 0.005), (0.0, -L)]
            lathe_grid(sh, prof, 8, CUKE, lambda s: 0.62 + 0.38 * s, at=tuple(at),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.06 * math.sin(7 * th + p) * math.sin(math.pi * s), 0.0))
            stalk(sh, [at, pts[t]], [0.003, 0.003], 3, VINE, lambda s: 0.8)
        fl = pts[8] + Vector((0, -0.03, 0.01))
        for p in range(5):
            leaf(sh, TAU * p / 5, [(0.0, 0.0), (0.01, 0.004), (0.018, 0.0)], lambda s: 0.004 + 0.01 * math.sin(math.pi * s), 1, 2,
                 FLOWER, lambda s, a_: 0.95, cup=0.15, round_tip=1.0, base=tuple(fl))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_cucumber", opts, budget=2400, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Wheat

def wheat():
    k.empty_scene()
    rng = random.Random(381)
    img = picture("wheat_pic", [
        ((rgb("#A88A44"), rgb("#D8BC6A"), rgb("#EAD9A0"), rgb("#C9AE62"), 383), dict(veins=0, rib=0.05, rim_w=0.04, mottle=0.08)),
        (paint_dots, (256, 256, 256, 256, rgb("#D6A846"), rgb("#FFE7A0"), rgb("#8A6420"), 384), dict(per=6, rows=10, size=0.4)),
        (paint_band, (256, 0, 256, 256, rgb("#B8964E"), rgb("#EED98E"), 385), dict(mottle=0.06, streaks=0.2)),
    ])
    mat = shaded_material("wheat_own", img, clip=True)
    LEAF, EAR, STRAW = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_wheat")
    for i in range(18):
        a = rng.uniform(0, TAU)
        d = 0.06 * math.sqrt(rng.uniform(0, 1))
        foot = Vector((d * math.cos(a), d * math.sin(a), -0.02))
        H = rng.uniform(0.55, 0.68)
        lean = Vector((math.cos(a), math.sin(a), 0)) * rng.uniform(0.04, 0.1)
        top = foot + UP * H + lean
        bend = top + lean * 0.3 + Vector((0, 0, 0.02))
        stalk(sh, [foot, foot.lerp(top, 0.6), top], [0.0035, 0.003, 0.0025], 3, STRAW, lambda s: 0.8 + 0.2 * s)
        axis = (bend - top).normalized()
        ear = [top, top + axis * 0.03, top + axis * 0.07 - Vector((0, 0, 0.005))]
        stalk(sh, ear, [0.009, 0.011, 0.004], 6, EAR, lambda s: 0.75 + 0.25 * s, cap_top=True)
        for j in range(2):
            sa = a + (j - 0.5) * 1.4
            leaf(sh, sa, [(0.0, 0.0), (0.02, 0.04), (0.035, 0.08)], lambda s: 0.002, 1, 2, STRAW, lambda s, a_: 0.9,
                 cup=0.0, base=tuple(ear[1]))
        if i % 3 == 0:
            L = 0.18
            leaf(sh, a + 1.0, [(0.0, 0.0), (L * 0.3, L * 0.4), (L * 0.7, L * 0.35), (L, L * 0.05)], strap(0.016), 1, 4, LEAF,
                 shade_leaf(0.7), cup=0.1, round_tip=0.2, twist=0.5, base=tuple(foot.lerp(top, 0.25)))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_wheat", opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Sweet potato

def sweet_potato():
    k.empty_scene()
    rng = random.Random(391)
    img = picture("sweet_potato_pic", [
        ((rgb("#3C6E32"), rgb("#6E9E4A"), rgb("#B8D294"), rgb("#7E9A52"), 393), dict(veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1)),
        (paint_band, (256, 256, 256, 256, rgb("#7A2A3A"), rgb("#C2606A"), 394), dict(mottle=0.12, streaks=0.18, power=0.9)),
        (paint_band, (256, 0, 256, 256, rgb("#5A4A2E"), rgb("#7E6A3E"), 395), dict(mottle=0.08, streaks=0.1)),
    ])
    mat = shaded_material("sweet_potato_own", img, clip=True)
    LEAF, TUBER, RUNNER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_sweet_potato")
    # three long sweet potatoes, lying half out of the soil round the middle
    for i, (a, L, r) in enumerate([(0.5, 0.13, 0.026), (2.6, 0.12, 0.024), (4.4, 0.14, 0.027)]):
        D = Vector((math.cos(a), math.sin(a), 0))
        at = D * 0.02 + Vector((0, 0, r * 0.35))
        prof = [(0.0, 0.0), (r * 0.6, L * 0.08), (r, L * 0.35), (r * 0.95, L * 0.6), (r * 0.6, L * 0.85), (0.0, L)]
        lathe_tilted(sh, prof, 8, TUBER, lambda s: 0.7 + 0.3 * math.sin(math.pi * s) ** 0.5, at, (-D.y, D.x, 0), math.pi / 2 - 0.1)
    # the runners: trailing out across the soil, heart-shaped leaves along them, some purple-tinged
    for n in range(5):
        a = TAU * n / 5 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        S_ = Vector((-D.y, D.x, 0))
        run = [Vector((0, 0, 0.02)), D * 0.09 + S_ * 0.03 + Vector((0, 0, 0.022)), D * 0.17 - S_ * 0.02 + Vector((0, 0, 0.016)),
               D * 0.24 + S_ * 0.03 + Vector((0, 0, 0.01))]
        stalk(sh, run, [0.005, 0.0045, 0.004, 0.003], 4, RUNNER, lambda s: 0.75)
        for j, at in enumerate([run[0].lerp(run[1], 0.6)] + run[1:]):
            size = rng.uniform(0.095, 0.115)
            tint = (1.15, 0.8, 1.05) if (n + j) % 3 == 0 else (1, 1, 1)
            leaf(sh, a + rng.uniform(-1.4, 1.4), [(0.0, 0.0), (size * 0.25, size * 0.35), (size * 0.65, size * 0.32), (size, size * 0.12)],
                 heartw(size * 0.85), 2, 4, LEAF, shade_leaf(0.55), cup=0.25, flare=0.2, round_tip=0.5,
                 twist=rng.uniform(-0.4, 0.4), phase=n + j, base=tuple(at), tint=tint)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_sweet_potato", opts, budget=1600, smooth_angle=60, keep_origin=True)


garlic()
lilies()
melon()
sugar_cane()
peppers()
raspberries()
cucumber()
wheat()
sweet_potato()
