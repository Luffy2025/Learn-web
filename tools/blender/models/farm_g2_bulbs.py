"""The farm's corn and onions, remade with their growing stages (the farm rework's stage 3a2: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and stems, no produce) and its "bloom" look (growing: its tassels or swelling, never the ripe
produce's colour). Grade 2's crops have no soil of their own: the farm draws its shared mound under them; the foot at
the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_2.py's, which built these crops before).

  crop_corn            two tall corn stalks (about 1.15 m), long strap leaves arching out; on them three big golden
                       cobs (bigger than life, the brightest part) peeping from their peeled-back husks, a tuft of silk
                       at each tip; a muted straw tassel on top. (Not the sunflower: no head, strap leaves, the cobs.)
  crop_corn_leafy      young: one short stalk, a fountain of broad blades arching out from its foot, a rolled whorl
                       at its top.
  crop_corn_bloom      growing: the tall stalks with big branching tassels on top and small slim green cobs (husk
                       wrapped, a pale silk tuft; never gold).
  crop_onion           three fat golden-brown onions sitting high on the soil (bigger than life, the brightest part),
                       their tops mostly fallen over, yellowing at the tips. (Not the spring onions: those are tall
                       upright blades with small white bulbs.)
  crop_onion_leafy     young: three small tufts of thin blades.
  crop_onion_bloom     growing: taller blades fanning out, each plant's foot just a small pale green-white swelling
                       (no golden colour).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  corn_own          the corn's leaves, stalks, husks, kernels, the young cobs, silk and tassels
  bulb_onion_own    the onions' bulbs, the young swellings and the leaves

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g2_bulbs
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


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def leaf_shade(lo, hi=0.9):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


# ---------------------------------------------------------------------------
# Corn

C_LEAF = (0.0, 0.0, 0.5, 1.0)
C_KERNELS, C_HUSK, C_YOUNG = (0.5, 0.625, 1.0, 1.0), (0.5, 0.375, 0.75, 0.625), (0.75, 0.375, 1.0, 0.625)
C_SILK, C_SILK_YOUNG, C_TASSEL = (0.5, 0.25, 0.625, 0.375), (0.625, 0.25, 0.75, 0.375), (0.75, 0.25, 1.0, 0.375)
C_STALK = (0.5, 0.0, 1.0, 0.25)


def paint_kernels(img, x0, y0, w, h, seed):
    """Rows of plump golden kernels (u round the cob, v along it): each a rounded lump, lit on top, a darker seam;
    bright (the cob is the brightest part of the plant)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rows, per = 12, 18
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    fu = u - np.floor(u) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 * 1.2 + fv ** 2)
    n = noise((h, w), seed, w * 0.4)
    base = rgb("#FFC82E") * (0.94 + 0.12 * n[..., None])
    lit = rgb("#FFF0A0")
    seam = rgb("#C88A1C")
    body = smooth(0.52, 0.34, d)
    hi = smooth(0.3, 0.05, np.sqrt((fu + 0.12) ** 2 + (fv - 0.12) ** 2))
    col = seam[None, None, :] * (1 - body[..., None]) + base * body[..., None]
    col = col * (1 - 0.6 * hi[..., None]) + lit[None, None, :] * (0.6 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def corn_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a long strap leaf (a quiet mid green in a narrow range, a soft paler midrib and rim; no net of veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3C742F"), rgb("#5B9142"), rgb("#7FAE5E"), rgb("#6A9C4C"), 213,
               veins=0, rib=0.05, rim_w=0.04, mottle=0.08)
    # right, top to bottom: the kernels; the ripe husk (pale green-straw) and a young cob's wrapped husk (mid green,
    # streaked); the silks (ripe brown-gold, young pale cream-green) and the tassel (a muted straw); the stalk
    paint_kernels(img, 256, 320, 256, 192, 215)
    paint_band(img, 256, 192, 128, 128, rgb("#7FA04E"), rgb("#C4D48A"), 216, mottle=0.06, streaks=0.22, power=0.8)
    paint_band(img, 384, 192, 128, 128, rgb("#4E8236"), rgb("#7FAE58"), 220, mottle=0.06, streaks=0.25, power=0.9)
    paint_band(img, 256, 128, 64, 64, rgb("#7A4E1E"), rgb("#C08A40"), 217, mottle=0.1, streaks=0.3)
    paint_band(img, 320, 128, 64, 64, rgb("#9FB07A"), rgb("#D8D6A8"), 221, mottle=0.06, streaks=0.2)
    paint_band(img, 384, 128, 128, 64, rgb("#8E8650"), rgb("#C6B880"), 218, mottle=0.08, streaks=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#46762F"), rgb("#78A453"), 219, mottle=0.06, streaks=0.12)
    return shaded_material("corn_own", make_image("corn_pic", img), clip=True)


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def corn_leaves(sh, rng, along, a0, n, count=7, t0=0.12, dt=0.1, L0=0.38, dL=0.03, w0=0.064):
    """The strap leaves: from the joints, alternate sides, arching out and drooping, the low ones longest."""
    for i in range(count):
        at = along(t0 + i * dt)
        a = a0 + i * math.pi + rng.uniform(-0.35, 0.35)
        L = L0 - dL * i
        leaf(sh, a, [(0.0, 0.0), (L * 0.22, L * 0.3), (L * 0.55, L * 0.36), (L * 0.85, L * 0.18), (L, -L * 0.02)],
             strap(w0 - 0.003 * i), 2, 7, C_LEAF, leaf_shade(0.6, 0.86), cup=0.18, flare=0.1, ruffle=0.004,
             round_tip=0.2, twist=rng.uniform(-0.6, 0.6), phase=i + n, base=tuple(at))


def tassel(sh, rng, top, spikes, ln, up):
    """Thin spikes out of the stalk's top, and the middle one straight up."""
    for i in range(spikes):
        a = TAU * i / spikes + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        L = ln * rng.uniform(0.8, 1.1)
        stalk(sh, [top, top + D * L * 0.3 + UP * L * up, top + D * L * 0.8 + UP * L * (up + 0.1)],
              [0.0045, 0.0035, 0.0018], 4, C_TASSEL, lambda s: 0.85 + 0.15 * s)
    stalk(sh, [top, top + UP * ln * 1.1], [0.005, 0.002], 4, C_TASSEL, lambda s: 0.9)


def cob(sh, rng, at, ea, ripe):
    """A cob at the stalk's side, leaning out towards ea. Ripe: big and golden (bigger than life), its husk peeled
    back from its foot, a brown-gold silk tuft. Young: small, slim, wrapped in its green husk, a pale silk tuft."""
    D = Vector((math.cos(ea), math.sin(ea), 0))
    side = Vector((-D.y, D.x, 0))
    if ripe:
        base, tilt, L, R = at + D * 0.014, 0.6, 0.28, 0.05
        prof = [(R * 0.4, 0.0), (R * 0.86, L * 0.12), (R, L * 0.4), (R * 0.92, L * 0.72), (R * 0.62, L * 0.92), (R * 0.15, L)]
        lathe_tilted(sh, prof, 9, C_KERNELS, lambda s: 0.86 + 0.14 * math.sin(math.pi * s), base, tuple(side), tilt)
    else:
        base, tilt, L, R = at + D * 0.01, 0.42, 0.17, 0.026
        prof = [(R * 0.6, 0.0), (R, L * 0.25), (R * 0.95, L * 0.6), (R * 0.55, L * 0.88), (R * 0.12, L)]
        lathe_tilted(sh, prof, 6, C_YOUNG, lambda s: 0.7 + 0.25 * s, base, tuple(side), tilt)
    axis = (D * math.sin(tilt) + UP * math.cos(tilt)).normalized()
    if ripe:
        # three husk leaves peeled back from the foot, flaring out round the gold
        for j in range(3):
            ha = ea + TAU * j / 3 + 0.5
            Lh = 0.12
            leaf(sh, ha, [(0.0, 0.0), (0.03, Lh * 0.45), (0.05, Lh * 0.8), (0.085, Lh)],
                 lambda s: 0.05 * (1 - 0.6 * s) + 0.005, 2, 4, C_HUSK, leaf_shade(0.7, 0.9), cup=0.4, flare=0.35,
                 round_tip=0.5, base=tuple(base + axis * 0.006))
    else:
        # two husk tips hugging it
        for j in range(2):
            ha = ea + math.pi * j + math.pi / 2
            leaf(sh, ha, [(0.0, 0.0), (0.012, L * 0.4), (0.014, L * 0.7)], lambda s: 0.03 * (1 - 0.7 * s) + 0.003, 1, 3,
                 C_YOUNG, leaf_shade(0.65, 0.85), cup=0.5, round_tip=0.5, base=tuple(base + axis * 0.004))
    tip = base + axis * L
    rect, n_silk, ln = (C_SILK, 5, 0.05) if ripe else (C_SILK_YOUNG, 4, 0.04)
    for j in range(n_silk):
        a = TAU * j / n_silk + rng.uniform(-0.3, 0.3)
        Dj = Vector((math.cos(a), math.sin(a), 0))
        stalk(sh, [tip - axis * 0.005, tip + axis * ln * 0.6 + Dj * ln * 0.25, tip + axis * ln * 0.9 + Dj * ln * 0.6 - UP * 0.012],
              [0.003, 0.0024, 0.0012], 3, rect, lambda s: 0.9)


def corn(stage="ripe"):
    """stage: "ripe" (crop_corn), "leafy" (young: one short stalk of broad blades) or "bloom" (growing: the tall stalks
    with tassels and small green cobs)."""
    k.empty_scene()
    rng = random.Random(211)
    mat = corn_material()
    name = staged("crop_corn", stage)
    sh = Sheet(name)

    if stage == "leafy":
        # young: a short thick stalk, broad blades arching out from low down (alternate sides, the low ones longest,
        # drooping), the newest two rolled and standing up in the middle
        path = [Vector((0, 0, -0.01)), Vector((0.004, 0.0, 0.08)), Vector((0.008, 0.003, 0.16)), Vector((0.01, 0.004, 0.22))]
        stalk(sh, path, [0.018, 0.016, 0.013, 0.01], 6, C_STALK, lambda s: 0.7 + 0.3 * s)

        def along(t):
            i = min(int(t * 3), 2)
            return path[i].lerp(path[i + 1], t * 3 - i)
        for i, (t, L, w, lift, droop) in enumerate([(0.05, 0.36, 0.085, 0.3, 0.12), (0.2, 0.36, 0.085, 0.34, 0.08),
                                                    (0.38, 0.33, 0.08, 0.42, 0.04), (0.55, 0.3, 0.075, 0.5, 0.0),
                                                    (0.75, 0.26, 0.07, 0.62, -0.06)]):
            a = 0.5 + i * (math.pi + 0.45) + rng.uniform(-0.2, 0.2)
            leaf(sh, a, [(0.0, 0.0), (L * 0.2, L * lift), (L * 0.55, L * (lift + 0.08)), (L * 0.85, L * (lift - 0.05)),
                         (L, L * (lift - 0.15 - droop))],
                 strap(w), 2, 7, C_LEAF, leaf_shade(0.6, 0.86), cup=0.22, flare=0.08, ruffle=0.004, round_tip=0.25,
                 twist=rng.uniform(-0.5, 0.5), phase=i, base=tuple(along(t)))
        top = path[-1]
        for j, (a, L) in enumerate([(2.2, 0.17), (5.4, 0.14)]):
            leaf(sh, a, [(0.0, 0.0), (L * 0.06, L * 0.5), (L * 0.18, L * 0.85), (L * 0.32, L)], strap(0.05), 2, 4, C_LEAF,
                 leaf_shade(0.62, 0.86), cup=0.55, round_tip=0.3, twist=0.6 * (1 - 2 * j), phase=j, base=tuple(top))
    else:
        ripe = stage == "ripe"
        # two stalks; their cobs turned towards the front (-y), where the farm's camera looks from
        stalks = [(-0.06, 0.035, 0.96, 0.3, [(0.42, -2.0)] if ripe else [(0.5, -2.1)]),
                  (0.065, -0.04, 1.02, 1.9, [(0.36, -0.9), (0.58, -0.2)] if ripe else [(0.5, -1.0)])]
        for n, (fx, fy, H, a0, cobs) in enumerate(stalks):
            foot = Vector((fx, fy, -0.01))
            lean = Vector((rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0))
            path = [foot, foot + Vector((0, 0, H * 0.3)) + lean * 0.2, foot + Vector((0, 0, H * 0.62)) + lean * 0.55,
                    foot + Vector((0, 0, H * 0.86)) + lean * 0.85, foot + Vector((0, 0, H)) + lean]
            stalk(sh, path, [0.018, 0.016, 0.013, 0.01, 0.007], 6, C_STALK, lambda s: 0.7 + 0.3 * s)

            def along(t, path=path):
                i = min(int(t * 4), 3)
                return path[i].lerp(path[i + 1], t * 4 - i)
            corn_leaves(sh, rng, along, a0, n)
            if ripe:
                tassel(sh, rng, path[-1], 5, 0.11, 0.6)
            else:
                # growing: the tassel big and branching, the plant's crown
                tassel(sh, rng, path[-1], 8, 0.17, 0.75)
            for t, ea in cobs:
                cob(sh, rng, along(t), ea, ripe)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Onions

O_LEAF, O_GREEN = (0.0, 0.0, 0.5, 1.0), (0.0, 0.0, 0.5, 0.62)
O_BULB, O_SWELL = (0.5, 0.375, 1.0, 1.0), (0.5, 0.0, 1.0, 0.375)


def onion_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a hollow leaf (deep green at its foot, a quiet mid green, yellowing only at the very tip: the ripe
    # plant's fallen tops use all of it, the young ones only the green)
    paint_band(img, 0, 0, 256, 320, rgb("#326E2E"), rgb("#5C9442"), 263, mottle=0.06, streaks=0.12, power=0.9)
    paint_band(img, 0, 320, 256, 192, rgb("#5C9442"), rgb("#A6A452"), 265, mottle=0.06, streaks=0.12, power=1.2)
    # right top: the bulb's papery skin (golden brown, warm and bright, fine streaks, a lighter shoulder)
    paint_band(img, 256, 192, 256, 320, rgb("#9C6424"), rgb("#F4CC6E"), 264, mottle=0.06, streaks=0.1, power=0.7)
    # right bottom: a young plant's swelling (pale green-white at its foot, greener up its neck)
    paint_band(img, 256, 0, 256, 192, rgb("#B9D29A"), rgb("#6E9E52"), 266, mottle=0.04, streaks=0.08, power=1.1)
    return shaded_material("bulb_onion_own", make_image("bulb_onion_pic", img), clip=False)


def tube(sh, foot, c1, c2, r0, rect, n=5):
    """A hollow onion leaf: a smooth curve (a quadratic Bézier) from its foot, tapering to its tip."""
    ts = [i / (n - 1) for i in range(n)]
    path = [foot * (1 - t) ** 2 + c1 * 2 * t * (1 - t) + c2 * t * t for t in ts]
    radii = [r0 - (r0 - 0.0018) * t ** 1.4 for t in ts]
    stalk(sh, path, radii, 5, rect, lambda s: 0.66 + 0.26 * min(1.0, s * 1.5), cap_top=True)


def onion(stage="ripe"):
    """stage: "ripe" (crop_onion), "leafy" (young: three small tufts of thin blades) or "bloom" (growing: taller blades,
    a small pale swelling at each foot)."""
    k.empty_scene()
    rng = random.Random(261)
    mat = onion_material()
    name = staged("crop_onion", stage)
    sh = Sheet(name)
    spots = [(-0.092, 0.04, 0.066), (0.092, 0.055, 0.062), (0.0, -0.115, 0.07)]
    for n, (x, y, r) in enumerate(spots):
        c = Vector((x, y, 0.0))
        p = rng.uniform(0, TAU)
        if stage == "ripe":
            # a fat golden onion sitting high on the soil (bigger than life: about 13 cm across), a little squat
            prof = [(0.0, -0.006), (r * 0.55, 0.0), (r * 0.92, r * 0.32), (r, r * 0.68), (r * 0.82, r * 1.05), (r * 0.42, r * 1.32),
                    (r * 0.15, r * 1.55), (r * 0.1, r * 1.8)]
            lathe_grid(sh, prof, 11, O_BULB, lambda s: 0.8 + 0.2 * math.sin(math.pi * min(1.0, s * 1.15)), at=tuple(c),
                       wobble=lambda th, s, p=p: (1 + 0.03 * math.sin(2 * th + p), 0.0))
            neck = c + Vector((0, 0, r * 1.75))
            # its tops: most fallen over and lying out over the soil, one or two still half up
            # (fallen to the sides and the back, never over the bulbs' front, where the farm's camera looks from)
            for j, a in enumerate([0.05 * TAU, 0.27 * TAU, 0.47 * TAU, 0.66 * TAU, 0.86 * TAU]):
                a += rng.uniform(-0.25, 0.25)
                D = Vector((math.cos(a), math.sin(a), 0))
                if j < 3:
                    h = rng.uniform(0.07, 0.11)
                    out = rng.uniform(0.15, 0.2)
                    c1 = neck + D * out * 0.25 + UP * h
                    c2 = Vector((neck.x, neck.y, 0.012)) + D * out
                    tube(sh, neck, c1, c2, 0.0075, O_LEAF, n=6)
                else:
                    h = rng.uniform(0.19, 0.24)
                    tube(sh, neck, neck + D * 0.015 + UP * h, neck + D * 0.07 + UP * h * 0.9, 0.007, O_LEAF, n=5)
        else:
            young = stage == "leafy"
            foot = c * 0.75
            if not young:
                # the swelling: small and pale, just starting at the leaves' foot (no golden skin)
                rs = 0.024
                lathe_grid(sh, [(0.0, -0.004), (rs * 0.8, 0.0), (rs, rs * 0.6), (rs * 0.6, rs * 1.3), (rs * 0.3, rs * 1.9)], 7,
                           O_SWELL, lambda s: 0.78 + 0.14 * s, at=tuple(foot))
            leaves, h_rng, out_rng, r0 = (3, (0.11, 0.15), (0.04, 0.07), 0.0045) if young else (5, (0.24, 0.3), (0.07, 0.12), 0.006)
            base = foot + UP * (0.0 if young else 0.03)
            for j in range(leaves):
                a = TAU * j / leaves + rng.uniform(-0.3, 0.3) + n * 1.1
                D = Vector((math.cos(a), math.sin(a), 0))
                h = rng.uniform(*h_rng) * (1.0 if j else 1.1)
                out = rng.uniform(*out_rng)
                if not young and j == 1:
                    # one leaf arching over, its tip hanging out (a tall fan, not the spring onion's straight blades)
                    tube(sh, base, base + UP * h * 0.95 + D * out * 0.3, base + UP * h * 0.5 + D * (out + 0.1), r0, O_GREEN, n=6)
                else:
                    tube(sh, base, base + UP * h * 0.6, base + UP * h + D * out, r0, O_GREEN)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1600, smooth_angle=60, keep_origin=True)


for st in ("ripe", "leafy", "bloom"):
    corn(st)
    onion(st)
