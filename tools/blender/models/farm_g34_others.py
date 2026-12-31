"""The farm's avocado, leeks and asparagus, remade with their growing stages (the farm rework's stage 3b: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and stems, no produce) and its "bloom" look (growing: its blossoms or first shoots, never the ripe
produce's colour). Grade 4's crops have no soil of their own: the farm draws its shared mound under them; the foot at
the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_7.py's, which built these crops before).

  crop_avocado         a young avocado tree (about 0.68 m, its crown about 0.6 m across): a slim brown trunk, a full
                       rounded crown of broad glossy dark-green leaves, and big pear-shaped avocados (bigger than life,
                       dark green-purple with a bright gloss) hanging under the crown's rim, seen from every side. (Not
                       the lantern tree: a pale trunk with glowing lanterns.)
  crop_avocado_leafy   young: a sapling (about 0.42 m): a thin stem, a pair of leaves on it and a rosette of big leaves
                       at its top. No fruit.
  crop_avocado_bloom   growing: the tree a little smaller, its crown dotted on top with clusters of tiny pale
                       yellow-green blossoms (never the fruit's dark purple).
  crop_leeks           two big leeks (about 0.52 m): thick white shanks (bigger than life, the brightest part), pale
                       green where the leaves part, and on each a flat fan of broad dark blue-green leaves folding out
                       in a V, the tips drooping. (Not the spring onions or onions: their round thin blades, their bulbs.)
  crop_leeks_leafy     young: two small flat fans of thin blue-green blades (in one plane, a V: not the onions' tufts).
  crop_leeks_bloom     growing: two thicker fans, broader leaves, a short pale-green shank (no white yet).
  crop_asparagus       a fan of ten thick spears (about 0.26 m) leaning out from one crown, bright green, each with a
                       pointed purple tip and its small scales. No fronds (never the carrots' feathery tops).
  crop_asparagus_leafy young: a few stubby green tips just out of the soil.
  crop_asparagus_bloom growing: seven slimmer spears coming up green, their tips green too (no purple yet).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  avocado_own     the avocado's leaves, fruit, blossoms and bark
  leek_own        the leeks' leaves and shanks
  asparagus_own   the spears (not see-through, as before)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g34_others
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


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def leaf_shade(lo, hi=0.92):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.7


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.5 * s)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


# ---------------------------------------------------------------------------
# Avocado

A_LEAF, A_FRUIT, A_BLOSSOM, A_BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def paint_avocado(img, x0, y0, w, h, seed):
    """The avocado's skin (u round it, v up from its belly to its stalk end): a deep purple body turning dark green
    at the neck (a Hass turning), pebbly, with two glossy highlights (one towards the farm's camera)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    peb = noise((h, w), seed + 1, w * 0.04)
    body = rgb("#40304F")[None, None, :] * (1 - v[..., None]) + rgb("#66527C")[None, None, :] * v[..., None]
    neck = smooth(0.62, 0.92, v)[..., None]
    col = body * (1 - neck) + rgb("#46663A")[None, None, :] * neck
    col = col * (0.92 + 0.12 * n[..., None]) * (0.94 + 0.1 * peb[..., None])
    for cu, cv, size, k_ in ((0.86, 0.42, 0.2, 0.88), (0.36, 0.46, 0.13, 0.5)):
        du = np.minimum(np.abs(u - cu), 1 - np.abs(u - cu))
        sh = smooth(size, size * 0.15, np.sqrt(du ** 2 * 2.5 + (v - cv) ** 2))
        col = col * (1 - k_ * sh[..., None]) + rgb("#E8E0F0")[None, None, :] * (k_ * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_blossoms(img, x0, y0, w, h, seed):
    """A cluster's surface: tiny pale yellow-green flowers packed close, a darker green between them."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * 12
    v = (yy + 0.5) / h * 6
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(0.46, 0.3, d)
    col = rgb("#8E9E48")[None, None, :] * (1 - body[..., None]) + (rgb("#E2E494") * (0.92 + 0.14 * n[..., None])) * body[..., None]
    eye = smooth(0.12, 0.04, d)
    col = col * (1 - 0.5 * eye[..., None]) + rgb("#C8B850")[None, None, :] * (0.5 * eye[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def avocado_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a broad glossy leaf (a deep, quiet green in a narrow range; soft paler veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5A32"), rgb("#4A7C44"), rgb("#6E9A5E"), rgb("#3A6A3A"), 733,
               veins=5, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.07)
    paint_avocado(img, 256, 256, 256, 256, 734)
    paint_blossoms(img, 256, 128, 256, 128, 736)
    paint_band(img, 256, 0, 256, 128, rgb("#4E3626"), rgb("#86664A"), 735, mottle=0.1, streaks=0.3)
    return shaded_material("avocado_own", make_image("avocado_pic", img), clip=True)


def avo_leaf(sh, rng, a, at, L, rise, i, w=0.056, lo=0.62):
    leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * (rise * 0.6 + 0.05)), (L, L * rise)], oval(w), 2, 2, A_LEAF,
         leaf_shade(lo), cup=0.28, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(at))


def avocado(stage="ripe"):
    """stage: "ripe" (crop_avocado), "leafy" (young: a sapling with a rosette of big leaves) or "bloom" (growing: the
    tree with clusters of tiny pale blossoms on its crown)."""
    k.empty_scene()
    rng = random.Random(731)
    mat = avocado_material()
    name = staged("crop_avocado", stage)
    sh = Sheet(name)

    if stage == "leafy":
        top = Vector((0.01, 0.004, 0.3))
        path = [Vector((0, 0, -0.02)), Vector((0.004, 0.0, 0.11)), Vector((0.008, 0.002, 0.21)), top]
        stalk(sh, path, [0.013, 0.011, 0.009, 0.006], 5, A_BARK, lambda s: 0.7 + 0.3 * s)
        # a pair of leaves low on the stem
        for j, a in enumerate((0.7, 0.7 + math.pi)):
            avo_leaf(sh, rng, a, path[1].lerp(path[2], 0.4), 0.12, 0.25, j, w=0.06)
        # the rosette: big leaves fanning up and out from the top, three standing in the middle
        for j in range(9):
            a = TAU * j / 9 + rng.uniform(-0.2, 0.2)
            avo_leaf(sh, rng, a, top, rng.uniform(0.14, 0.16), rng.uniform(0.15, 0.4), j + 2, w=0.068)
        for j in range(3):
            a = TAU * j / 3 + 0.5
            avo_leaf(sh, rng, a, top + UP * 0.005, 0.11, 0.85, j + 10, w=0.055, lo=0.7)
        finish(name, sh, mat, 2400)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.93
    crown = Vector((0, 0, 0.42 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.01, 0, 0.18 * sc)), Vector((-0.005, 0.005, 0.32 * sc)), crown],
          [0.022, 0.017, 0.013, 0.01], 6, A_BARK, lambda s: 0.65 + 0.35 * s)
    R = 0.17 * sc
    tips = []
    for i in range(8):
        a = TAU * i / 8 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        start = crown + UP * rng.uniform(-0.05, 0.0)
        tip = crown + D * R * rng.uniform(0.85, 1.0) + UP * rng.uniform(0.03, 0.1) * sc
        stalk(sh, [start, start.lerp(tip, 0.5) + UP * 0.025, tip], [0.008, 0.006, 0.004], 4, A_BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((tip, a, D))
        # broad glossy leaves along the branch and a whorl at its tip: up, out and down (a full, rounded crown)
        for t, cnt in ((0.3, 3), (0.6, 4), (0.85, 4), (1.0, 6)):
            at = start.lerp(tip, t)
            for j in range(cnt):
                la = a + (j - (cnt - 1) / 2) * (1.1 if t == 1.0 else 1.0) + rng.uniform(-0.2, 0.2)
                L = rng.uniform(0.12, 0.14) * sc
                rise = rng.uniform(-0.75, 0.3) if t >= 0.85 else rng.uniform(-0.2, 0.7)
                avo_leaf(sh, rng, la, at, L, rise, i + j, w=0.066, lo=0.55 if rise < 0 else 0.62)
    # a top dome of leaves, so the crown is round from above
    for j in range(10):
        la = TAU * j / 10 + rng.uniform(-0.2, 0.2)
        avo_leaf(sh, rng, la, crown + UP * 0.1 * sc, 0.15 * sc, rng.uniform(0.0, 0.3), j, w=0.07, lo=0.68)
    for j in range(5):
        avo_leaf(sh, rng, TAU * j / 5 + 0.4, crown + UP * 0.14 * sc, 0.11 * sc, rng.uniform(0.45, 0.7), j, w=0.06, lo=0.7)

    if ripe:
        # the avocados: big (bigger than life), pear-shaped, hanging under the crown's rim from every side
        for i, (tip, a, D) in enumerate(tips[:7]):
            hang = crown + D * (R + 0.04) + UP * rng.uniform(-0.04, -0.01)
            L, Rf = 0.105, 0.043
            prof = [(0.0, -L), (Rf * 0.6, -L * 0.97), (Rf * 0.95, -L * 0.82), (Rf, -L * 0.64), (Rf * 0.82, -L * 0.42),
                    (Rf * 0.55, -L * 0.2), (Rf * 0.32, -L * 0.04), (0.0, 0.004)]
            lathe_grid(sh, prof, 8, A_FRUIT, lambda s: 0.66 + 0.34 * s, at=tuple(hang),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.04 * math.sin(2 * th + p), 0.0))
            stalk(sh, [hang, hang.lerp(tip, 0.5) + UP * 0.01, tip], [0.003, 0.0025, 0.002], 3, A_BARK, lambda s: 0.8)
    else:
        # the blossoms: lumpy clusters of tiny pale flowers sitting out on the crown's top and its outer tips
        spots = [tip + UP * 0.05 + D * 0.03 for tip, a, D in tips] + \
                [crown + UP * 0.2 * sc + Vector((math.cos(a), math.sin(a), 0)) * 0.07 for a in (0.3, 2.4, 4.4)]
        for i, c in enumerate(spots):
            r = rng.uniform(0.032, 0.038)
            ball(sh, A_BLOSSOM, c, r, sides=6, rows=4, squash=0.8, shade=lambda s: 0.8 + 0.2 * s,
                 wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.16 * math.sin(3 * th + p) * math.sin(math.pi * s), 0.0))
    finish(name, sh, mat, 2400)


# ---------------------------------------------------------------------------
# Leeks

L_LEAF, L_SHANK, L_SHANK_GREEN = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0), (0.5, 0.72, 1.0, 1.0)


def leek_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a broad flat leaf (a quiet dark blue-green in a narrow range, a soft paler fold down its middle)
    paint_leaf(img, 0, 0, 256, 512, rgb("#33665A"), rgb("#4F8676"), rgb("#74A492"), rgb("#3E7466"), 763,
               veins=0, rib=0.04, rim_w=0.04, mottle=0.06)
    # right: up the shank, a bright white turning pale green where the leaves part (the young use only the green)
    paint_band(img, 256, 0, 256, 512, rgb("#FBF9EE"), rgb("#A6C884"), 764, mottle=0.03, streaks=0.12, power=2.2)
    return shaded_material("leek_own", make_image("leek_pic", img), clip=True)


def leek_fan(sh, rng, base, turn, count, L0, dL, w, lo_rise, n):
    """A flat fan: leaves in one plane, alternate sides, folding out in a V, the low ones arching out furthest and
    drooping at their tips."""
    for j in range(count):
        side = 1 if j % 2 == 0 else -1
        a = turn + (0 if side > 0 else math.pi) + rng.uniform(-0.1, 0.1)
        L = L0 + dL * j + rng.uniform(-0.01, 0.01)
        up = lo_rise + (1 - lo_rise) * j / max(1, count - 1)
        leaf(sh, a, [(0.0, 0.0), (L * 0.06, L * 0.4 * (0.6 + up)), (L * (0.42 - 0.2 * up), L * (0.62 + 0.25 * up)),
                     (L * (0.8 - 0.3 * up), L * (0.5 + 0.3 * up)), (L * (0.98 - 0.35 * up), L * (0.25 + 0.4 * up))],
             strap(w), 2, 6, L_LEAF, leaf_shade(0.62), cup=0.16, flare=0.04, round_tip=0.3,
             twist=rng.uniform(-0.25, 0.25), phase=n + j, base=tuple(base + UP * 0.008 * j))


def leeks(stage="ripe"):
    """stage: "ripe" (crop_leeks), "leafy" (young: two small flat fans of thin blades) or "bloom" (growing: two thicker
    fans on short pale-green shanks)."""
    k.empty_scene()
    rng = random.Random(761)
    mat = leek_material()
    name = staged("crop_leeks", stage)
    sh = Sheet(name)
    # (the fans turned face-on to the farm's camera, which looks from the front right)
    for n, (x, y, turn, H) in enumerate([(-0.06, -0.04, 1.0, 1.0), (0.065, 0.045, 0.5, 0.9)]):
        foot = Vector((x, y, -0.01))
        if stage == "ripe":
            # the thick white shank (bigger than life), a slight swelling at its foot, pale green where the leaves part
            h = 0.24 * H
            r = 0.034
            stalk(sh, [foot, foot + UP * h * 0.08, foot + UP * h * 0.5, foot + UP * h * 0.85, foot + UP * h],
                  [r * 1.12, r * 1.1, r, r * 0.96, r * 0.9], 8, L_SHANK, lambda s: 0.8 + 0.2 * s)
            leek_fan(sh, rng, foot + UP * (h - 0.02), turn, 7, 0.25, 0.012, 0.082, 0.2, n)
        elif stage == "bloom":
            # a short shank, pale green (no white yet), and a thicker fan
            h = 0.09 * H
            r = 0.021
            stalk(sh, [foot, foot + UP * h * 0.5, foot + UP * h], [r * 1.05, r, r * 0.92], 7, L_SHANK_GREEN,
                  lambda s: 0.72 + 0.2 * s)
            leek_fan(sh, rng, foot + UP * (h - 0.015), turn, 6, 0.21, 0.012, 0.064, 0.25, n)
        else:
            # young: a few thin flat blades in a V straight from the soil
            leek_fan(sh, rng, foot + UP * 0.005, turn, 5, 0.13 * H, 0.012, 0.034, 0.5, n)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Asparagus

S_RIPE, S_YOUNG = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)


def paint_spear(img, x0, w, lo, hi, tip_col, seed, tip_k):
    """One band up a spear: pale at its foot, green up it, its tip tinted (tip_k), small scales painted on."""
    paint_band(img, x0, 0, w, 512, lo, hi, seed, mottle=0.05, streaks=0.08, power=0.6)
    yy, xx = np.mgrid[0:512, 0:w].astype(np.float32)
    v = (yy + 0.5) / 512
    u = (xx + 0.5) / w
    reg = img[:, x0:x0 + w, :3]
    tip = smooth(0.74, 0.9, v) * tip_k
    reg[...] = reg * (1 - tip[..., None]) + tip_col[None, None, :] * tip[..., None]
    # (the scales: small upward-pointing triangles, their edges a darker line: bracts, never a cactus's spines)
    cu = u * 5 + np.floor(v * 7) * 0.5
    fu = cu - np.floor(cu) - 0.5
    fv = (v * 7) % 1
    edge = np.abs(np.abs(fu) - (0.62 - fv) * 0.55)
    sc = (edge < 0.035) & (fv > 0.12) & (fv < 0.62) & (v > 0.22) & (v < 0.86)
    reg[sc] *= 0.78


def asparagus_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the ripe spear (bright green, its tip purple); right: a young one (a softer green, its tip green too)
    paint_spear(img, 0, 256, rgb("#D2DFA8"), rgb("#6EAE40"), rgb("#7E3E86"), 773, 0.85)
    paint_spear(img, 256, 256, rgb("#C4D49C"), rgb("#6A9A44"), rgb("#8CB45C"), 774, 0.6)
    img[..., 3] = 1.0
    return shaded_material("asparagus_own", make_image("asparagus_pic", img), clip=False)


def spear(sh, foot, top, r, rect, sides=8, young=False):
    """A round spear from its foot to its pointed tip: an even stem, a little swelling where its bud's scales close
    (young: a short tip just out of the soil, tapering from its foot to its point)."""
    if young:
        ts, rs = [0.0, 0.35, 0.7, 1.0], [r * 1.1, r, r * 0.72, r * 0.12]
    else:
        ts = [0.0, 0.25, 0.5, 0.72, 0.84, 0.93, 1.0]
        rs = [r * 1.05, r, r * 0.97, r * 0.95, r * 1.04, r * 0.78, r * 0.16]
    path = [foot.lerp(top, t) for t in ts]
    stalk(sh, path, rs, sides, rect, lambda s: 0.68 + 0.32 * s, cap_top=True)


def asparagus(stage="ripe"):
    """stage: "ripe" (crop_asparagus), "leafy" (young: a few stubby tips) or "bloom" (growing: slimmer green spears)."""
    k.empty_scene()
    rng = random.Random(771)
    mat = asparagus_material()
    name = staged("crop_asparagus", stage)
    sh = Sheet(name)
    if stage == "ripe":
        # a fan of thick spears leaning out from one crown, the tallest in the middle
        for i in range(10):
            a = TAU * i / 10 + rng.uniform(-0.2, 0.2) if i else 0.0
            D = Vector((math.cos(a), math.sin(a), 0))
            out = 0.0 if i == 0 else rng.uniform(0.016, 0.026)
            foot = D * out + Vector((0, 0, -0.02))
            H = 0.27 if i == 0 else rng.uniform(0.17, 0.24)
            top = foot + UP * H + D * (0.0 if i == 0 else rng.uniform(0.03, 0.045))
            spear(sh, foot, top, rng.uniform(0.0155, 0.0175), S_RIPE)
    elif stage == "bloom":
        for i in range(7):
            a = TAU * i / 7 + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * rng.uniform(0.02, 0.04) * (1 if i else 0) + Vector((0, 0, -0.02))
            H = 0.17 if i == 0 else rng.uniform(0.08, 0.15)
            top = foot + UP * H + D * rng.uniform(0.005, 0.015)
            spear(sh, foot, top, rng.uniform(0.011, 0.0125), S_YOUNG, sides=7)
    else:
        for i, (x, y, H) in enumerate([(0.0, 0.0, 0.065), (0.035, 0.015, 0.045), (-0.03, 0.022, 0.05),
                                       (0.012, -0.035, 0.04), (-0.025, -0.025, 0.035)]):
            foot = Vector((x, y, -0.015))
            spear(sh, foot, foot + UP * H + Vector((x, y, 0)) * 0.1, 0.0115, S_YOUNG, sides=6, young=True)
    finish(name, sh, mat, 1200)


for st in ("ripe", "leafy", "bloom"):
    avocado(st)
    leeks(st)
    asparagus(st)
