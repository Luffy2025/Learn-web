"""The farm's garlic, sugar cane, wheat and rice, remade with their growing stages (the farm rework's stage 3b:
docs/design/GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one,
its "leafy" look (young: leaves and stems, no produce) and its "bloom" look (growing: its scapes, canes or green ears,
never the ripe produce's colour). Grades 3 and 4's crops have no soil of their own: the farm draws its shared mound
under them; the foot at the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_3.py's and farm_crops_7.py's,
which built these crops before).

  crop_garlic            three fat white garlic bulbs sitting high on the soil (bigger than life, the brightest part,
                         their cloves soft lobes, faint purple streaks), short flat blue-green leaves folded along their
                         middle, the outer ones yellowing; a fourth pulled up and lying at the front, its roots showing.
                         (Not the onions: white lobed bulbs, flat leaves.)
  crop_garlic_leafy      young: three small fans of thin flat blades.
  crop_garlic_bloom      growing: taller fans, each with a curled scape (one loop) and its pointed pale green bud.
  crop_sugar_cane        a clump of tall jointed canes turned gold (gold-banded: a dark ring at each joint, the
                         brightest part), long strap leaves arching out only at the top, dry leaves low down. (Not the
                         corn: no cobs or tassels; not the wheat: a few thick canes.)
  crop_sugar_cane_leafy  young: a low wide fountain of long broad blades from short green shoots.
  crop_sugar_cane_bloom  growing: the tall canes still green (pale waxy rings), leaves at their tops.
  crop_wheat             a clump of golden wheat: straw stalks, each with a plump golden ear (bigger than life, the
                         brightest part) and its bristles, nodding a little; dry leaves. (Not the rice: upright and
                         golden all over, no green clump, no drooping heads.)
  crop_wheat_leafy       young: one dense upright tuft of fine green blades.
  crop_wheat_bloom       growing: tall green stalks with slim green ears held straight up, green bristles.
  crop_rice              a green rice clump: drooping golden panicles (bigger than life, the brightest part) hanging
                         out over its edge, long blades arching. (Not the wheat: a green clump, the heads hang.)
  crop_rice_leafy        young: a tuft of blades standing in a patch of dark water on the mound.
  crop_rice_bloom        growing: a taller fountain of blades, slim pale green panicles arching up, still in its water.

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  garlic_own   the garlic's leaves, bulbs, roots, scapes and buds
  cane_own     the sugar cane's leaves, green and gold canes, dry leaves
  wheat_own    the wheat's leaves (green and dry), ears (golden and green), straw and stems
  rice_own     the rice's leaves, grains (golden and green), stalks, the paddy's water

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g34_grains
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, lathe_tilted, leaf, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def leaf_shade(lo, hi=0.9):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def blade(w):
    """A grass blade: narrow, tapering evenly to a fine tip."""
    return lambda s: 0.0015 + (w - 0.0015) * (1 - s) ** 0.8 * min(1.0, 0.6 + s * 4)


def done(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def spindle(sh, path, radii, sides, rect, shade):
    """A head of grain (an ear, a panicle, a bud) along a short path: a round body tapering to a closed tip."""
    stalk(sh, path, radii, sides, rect, shade, cap_top=True)


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (an ear's grains): u round, v along; each lit on its top."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2 * 0.7)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(size + 0.08, size - 0.04, d)
    col = rim[None, None, :] * (1 - body[..., None]) + (base * (0.9 + 0.2 * n[..., None])) * body[..., None]
    hi = smooth(0.22, 0.03, np.sqrt((fu + 0.1) ** 2 + (fv - 0.14) ** 2)) * body
    col = col * (1 - 0.6 * hi[..., None]) + dot[None, None, :] * (0.6 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Garlic

G_LEAF, G_LEAF_OLD = (0.0, 0.0, 0.25, 1.0), (0.25, 0.0, 0.5, 1.0)
G_BULB, G_SCAPE, G_BUD = (0.5, 0.375, 1.0, 1.0), (0.5, 0.1875, 0.75, 0.375), (0.75, 0.1875, 1.0, 0.375)
G_ROOT, G_NECK = (0.5, 0.0, 0.75, 0.1875), (0.75, 0.0, 1.0, 0.1875)


def garlic_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a flat blade (a quiet blue-green in a narrow range, a soft paler fold down its middle), and one yellowing
    # to straw at its tip (the ripe plant's outer leaves)
    paint_leaf(img, 0, 0, 128, 512, rgb("#3A6A4E"), rgb("#5E8C6C"), rgb("#7EA488"), rgb("#6A967A"), 313,
               veins=0, rib=0.09, rim_w=0.05, mottle=0.06)
    paint_leaf(img, 128, 0, 128, 512, rgb("#4A7452"), rgb("#B8A660"), rgb("#9CAA7A"), rgb("#8E9A62"), 317,
               veins=0, rib=0.09, rim_w=0.05, mottle=0.06)
    # right top: the bulb's papery skin (clean white, faint purple streaks low down; the plant's brightest part)
    paint_band(img, 256, 192, 256, 320, rgb("#C8A6C4"), rgb("#FFFDF8"), 314, mottle=0.03, streaks=0.22, power=0.45)
    # the scape (a smooth mid green) and its bud (pale green-cream, never the bulb's white)
    paint_band(img, 256, 96, 128, 96, rgb("#4E7E58"), rgb("#75A07A"), 318, mottle=0.05, streaks=0.1)
    paint_band(img, 384, 96, 128, 96, rgb("#8CAE7E"), rgb("#C4D6A8"), 319, mottle=0.05, streaks=0.15)
    # the roots (cream-tan) and the leaves' foot (a pale green-white neck)
    paint_band(img, 256, 0, 128, 96, rgb("#B8A888"), rgb("#E6DCC2"), 315, mottle=0.06, streaks=0.4)
    paint_band(img, 384, 0, 128, 96, rgb("#8EAE8A"), rgb("#B6CCAA"), 316, mottle=0.04, streaks=0.1)
    return shaded_material("garlic_own", make_image("garlic_pic", img), clip=True)


def garlic_fan(sh, rng, foot, a0, n, L_rng, lift, w, rect=G_LEAF, old=0, droop=0.0, phase=0):
    """A garlic plant's flat leaves: alternate sides of a fan (all in about one plane), folded along their middle,
    arching out; `old` of them (the outermost) yellowing at their tips."""
    for j in range(n):
        side = 1 if j % 2 == 0 else -1
        a = a0 + (0 if side > 0 else math.pi) + rng.uniform(-0.35, 0.35)
        L = rng.uniform(*L_rng) * (1.0 - 0.07 * (j // 2))
        lf = lift * (1 + 0.12 * (j // 2))
        d = droop * (1 if j < 2 else 0.5)
        path = [(0.0, 0.0), (L * 0.12, L * lf * 0.55), (L * 0.42, L * lf * 0.85), (L * 0.75, L * (lf * 0.7 - d)),
                (L, L * (lf * 0.4 - d * 1.6))]
        leaf(sh, a, path, strap(w), 2, 6, G_LEAF_OLD if j < old else rect, leaf_shade(0.62, 0.88), cup=0.5, flare=0.05,
             round_tip=0.25, twist=rng.uniform(-0.4, 0.4), phase=j + phase, base=tuple(foot + UP * (0.004 * j)))


def garlic(stage="ripe"):
    """stage: "ripe" (crop_garlic), "leafy" (young: three small fans of thin flat blades) or "bloom" (growing: taller
    fans, each with a curled scape and its bud)."""
    k.empty_scene()
    rng = random.Random(311)
    mat = garlic_material()
    name = staged("crop_garlic", stage)
    sh = Sheet(name)
    spots = [(-0.12, 0.055, 0.058), (0.125, 0.045, 0.055), (0.0, -0.08, 0.06)]
    for n, (x, y, r) in enumerate(spots):
        c = Vector((x, y, 0.0))
        a0 = rng.uniform(0, TAU)
        if stage == "ripe":
            # a fat white bulb sitting high (bigger than life: about 12 cm across), its cloves soft lobes
            base = c + Vector((0, 0, -0.004))
            prof = [(0.0, -0.004), (r * 0.6, 0.0), (r * 0.95, r * 0.4), (r, r * 0.72), (r * 0.82, r * 1.08), (r * 0.42, r * 1.38),
                    (r * 0.16, r * 1.58), (r * 0.12, r * 1.75)]
            p = rng.uniform(0, TAU)
            lathe_grid(sh, prof, 14, G_BULB, lambda s: 0.8 + 0.2 * math.sin(math.pi * min(1.0, s * 1.15)), at=tuple(base),
                       wobble=lambda th, s, p=p: (1 + 0.08 * abs(math.sin(3.5 * th + p)) * math.sin(math.pi * min(1, s * 1.2)), 0.0))
            neck = base + Vector((0, 0, r * 1.7))
            stalk(sh, [neck, neck + UP * 0.05], [0.008, 0.006], 5, G_NECK, lambda s: 0.85)
            # short leaves, the outer two yellowing and drooping (the bulbs show: never hidden under them)
            garlic_fan(sh, rng, neck + UP * 0.035, a0, 4, (0.17, 0.22), 0.75, 0.024, old=2, droop=0.12, phase=n)
        else:
            young = stage == "leafy"
            foot = c * 0.85
            # (the leaves' foot green and short: no pale neck showing, as a leek's or spring onion's would)
            neck_h = 0.015 if young else 0.03
            stalk(sh, [foot + Vector((0, 0, -0.01)), foot + UP * neck_h], [0.006 if young else 0.008, 0.005], 5, G_SCAPE,
                  lambda s: 0.75 + 0.1 * s)
            if young:
                garlic_fan(sh, rng, foot + UP * neck_h * 0.7, a0, 4, (0.13, 0.17), 0.8, 0.014, phase=n)
            else:
                garlic_fan(sh, rng, foot + UP * neck_h * 0.8, a0, 5, (0.18, 0.22), 0.85, 0.022, phase=n)
                # the scape: a stiff round stem up out of the fan, curling over in one loop, its pointed bud at the end
                # (the loop's plane faces the front, where the farm's camera looks from)
                th = math.atan2(0.55, 0.67) + rng.uniform(-0.3, 0.3) + (math.pi if n % 2 else 0.0)
                D = Vector((math.cos(th), math.sin(th), 0))
                top = foot + UP * rng.uniform(0.22, 0.25) + D * 0.01
                rc = 0.048
                C = top + D * rc
                path = [foot + UP * neck_h * 0.5, foot.lerp(top, 0.5) + UP * neck_h * 0.25, top]
                for i in range(1, 12):
                    ph = 1.75 * math.pi * i / 11
                    path.append(C + (-D * math.cos(ph) + UP * math.sin(ph)) * rc + D.cross(UP) * 0.004 * i)
                stalk(sh, path, [0.0045] * 3 + [0.004] * 10 + [0.0035], 5, G_SCAPE, lambda s: 0.8 + 0.15 * s)
                ph = 1.75 * math.pi
                t = (D * math.sin(ph) + UP * math.cos(ph)).normalized()
                t = (t + UP * 0.9).normalized()
                e = path[-1]
                spindle(sh, [e, e + t * 0.02, e + t * 0.045, e + t * 0.075, e + t * 0.105], [0.005, 0.013, 0.014, 0.008, 0.001],
                        6, G_BUD, lambda s: 0.8 + 0.2 * s)
    if stage == "ripe":
        # a fourth, pulled up and lying on the soil at the front: its bulb and roots
        o = Vector((0.08, -0.24, 0.04))
        r = 0.05
        D = Vector((1, 0.15, 0)).normalized()
        prof = [(0.0, -0.004), (r * 0.6, 0.0), (r * 0.95, r * 0.4), (r, r * 0.72), (r * 0.82, r * 1.08), (r * 0.42, r * 1.38),
                (r * 0.16, r * 1.58), (r * 0.1, r * 1.72)]
        lathe_tilted(sh, prof, 12, G_BULB, lambda s: 0.8 + 0.2 * math.sin(math.pi * min(1.0, s * 1.15)), o - D * r * 0.7,
                     (-D.y, D.x, 0), math.pi / 2 + 0.1)
        for j in range(6):
            a = -0.8 + 0.32 * j
            R = Vector((math.cos(a), math.sin(a), 0))
            b = o - D * r * 0.7
            stalk(sh, [b, b - D * 0.02 + R.cross(UP) * 0.01 - UP * 0.01, b - D * 0.045 + R.cross(UP) * 0.025 - UP * 0.03],
                  [0.0022, 0.0016, 0.001], 3, G_ROOT, lambda s: 0.85)
        # its stem and two leaves lying back over the soil
        tip = o + D * r * 1.0
        stalk(sh, [tip, tip + D * 0.06 + UP * 0.004], [0.007, 0.005], 5, G_NECK, lambda s: 0.85)
        for j, a in enumerate([0.35, -0.3]):
            ang = math.atan2(D.y, D.x) + a
            leaf(sh, ang, [(0.0, 0.0), (0.06, 0.012), (0.12, 0.004), (0.17, -0.03)], strap(0.022), 2, 4, G_LEAF_OLD,
                 leaf_shade(0.7, 0.88), cup=0.35, round_tip=0.25, twist=0.3, phase=j, base=tuple(tip + D * 0.05))
    done(name, sh, mat, 1600)


# ---------------------------------------------------------------------------
# Sugar cane

S_LEAF, S_GREEN, S_GOLD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.25, 0.75, 1.0), (0.75, 0.25, 1.0, 1.0)
S_DRY, S_SHOOT = (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)


def paint_cane(img, x0, y0, w, h, seed, low, high, ring, band, joints=6):
    """A cane's skin along it (v along, `joints` joints): each length shading low to high, a pale waxy ring at the
    joint and a dark band just above it (the gold cane's bands)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h * joints
    fv = v - np.floor(v)
    n = noise((h, w), seed, w * 0.4)
    col = low[None, None, :] * (1 - fv[..., None]) + high[None, None, :] * fv[..., None]
    col = col * (0.92 + 0.16 * n[..., None])
    s = 0.5 + 0.5 * np.sin((xx + 0.5) / w * TAU * 5 + seed)
    col = col * (1 - 0.06 * s[..., None])
    rg = smooth(0.05, 0.0, np.abs(fv - 0.03))
    dk = smooth(0.09, 0.04, np.abs(fv - 0.1))
    col = col * (1 - 0.8 * dk[..., None]) + band[None, None, :] * (0.8 * dk[..., None])
    col = col * (1 - 0.75 * rg[..., None]) + ring[None, None, :] * (0.75 * rg[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def cane_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a long strap leaf (a quiet mid green, a soft paler midrib)
    paint_leaf(img, 0, 0, 256, 512, rgb("#376A2E"), rgb("#5E8E42"), rgb("#86AE62"), rgb("#6E9A50"), 343,
               veins=0, rib=0.05, rim_w=0.04, mottle=0.08)
    # right: the growing cane (green, pale waxy rings) and the ripe one (gold, dark red-brown bands: the brightest)
    paint_cane(img, 256, 128, 128, 384, 344, rgb("#4E7A36"), rgb("#6E9446"), rgb("#B8C894"), rgb("#3A5A2A"))
    paint_cane(img, 384, 128, 128, 384, 346, rgb("#E8B040"), rgb("#FFD872"), rgb("#FFF2C4"), rgb("#8A4420"))
    # the dry leaves (tan) and a young shoot's sheath (a muted green)
    paint_band(img, 256, 0, 128, 128, rgb("#8A6E44"), rgb("#C8AE78"), 345, mottle=0.08, streaks=0.25)
    paint_band(img, 384, 0, 128, 128, rgb("#46703A"), rgb("#6A9450"), 347, mottle=0.06, streaks=0.2)
    return shaded_material("cane_own", make_image("cane_pic", img), clip=True)


def cane_leaves(sh, rng, at, a0, n, L_rng, w, lift=0.45, phase=0):
    for j in range(n):
        la = a0 + j * 2.4 + rng.uniform(-0.4, 0.4)
        L = rng.uniform(*L_rng)
        lf = lift * rng.uniform(0.85, 1.15)
        leaf(sh, la, [(0.0, 0.0), (L * 0.2, L * lf * 0.9), (L * 0.52, L * lf), (L * 0.82, L * lf * 0.45), (L, -L * 0.05)],
             strap(w), 2, 7, S_LEAF, leaf_shade(0.58, 0.86), cup=0.18, flare=0.1, ruffle=0.004, round_tip=0.2,
             twist=rng.uniform(-0.6, 0.6), phase=j + phase, base=tuple(at))


def sugar_cane(stage="ripe"):
    """stage: "ripe" (crop_sugar_cane: tall gold-banded canes), "leafy" (young: a low fountain of blades) or "bloom"
    (growing: the tall canes still green)."""
    k.empty_scene()
    rng = random.Random(341)
    mat = cane_material()
    name = staged("crop_sugar_cane", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # short green shoots, a fountain of long broad blades arching out and down from low down
        for n in range(5):
            a = TAU * n / 5 + rng.uniform(-0.25, 0.25)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * 0.04 + Vector((0, 0, -0.02))
            top = foot + UP * rng.uniform(0.1, 0.14) + D * 0.012
            stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.017, 0.016, 0.012], 6, S_SHOOT, lambda s: 0.7 + 0.25 * s)
            cane_leaves(sh, rng, top, a, 5, (0.3, 0.38), 0.05, lift=0.55, phase=n)
            # (one rolled leaf standing up out of the shoot)
            leaf(sh, a + 1.0, [(0.0, 0.0), (0.01, 0.08), (0.03, 0.15)], strap(0.03), 2, 3, S_LEAF, leaf_shade(0.62, 0.86),
                 cup=0.55, round_tip=0.3, twist=0.6, phase=n, base=tuple(top))
    else:
        ripe = stage == "ripe"
        rect = S_GOLD if ripe else S_GREEN
        for n in range(5):
            a = TAU * n / 5 + rng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * 0.05 + Vector((0, 0, -0.02))
            H = rng.uniform(0.84, 0.98) if ripe else rng.uniform(0.76, 0.9)
            lean = D * rng.uniform(0.03, 0.07)
            top = foot + UP * H + lean
            r0 = 0.022 if ripe else 0.018
            stalk(sh, [foot, foot.lerp(top, 0.25), foot.lerp(top, 0.5), foot.lerp(top, 0.75), top],
                  [r0, r0 * 0.97, r0 * 0.93, r0 * 0.85, r0 * 0.6], 7, rect, lambda s: 0.75 + 0.25 * s)
            # leaves at the top only (the canes show below them); ripe fewer, so the gold shows
            for j in range(4):  # (four in both: the growing look at most the ripe one's triangles)
                at = top.lerp(foot, 0.035 * j)
                cane_leaves(sh, rng, at, a + j * 2.4, 1, (0.24, 0.3), 0.042, lift=0.5, phase=j + n)
            # a dry leaf hanging low down (ripe: two)
            for j in range(2 if ripe else 1):
                at = foot.lerp(top, 0.22 + 0.2 * j)
                L = 0.24
                leaf(sh, a + 1.2 + 2.2 * j, [(0.0, 0.0), (L * 0.3, L * 0.12), (L * 0.7, -L * 0.12), (L, -L * 0.42)], strap(0.03),
                     2, 5, S_DRY, leaf_shade(0.72, 0.92), cup=0.1, flare=0.2, round_tip=0.2, twist=0.4, base=tuple(at))
    done(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Wheat

W_LEAF, W_DRY = (0.0, 0.0, 0.25, 1.0), (0.25, 0.0, 0.5, 1.0)
W_EAR, W_EAR_GREEN, W_STRAW, W_STEM = (0.5, 0.5, 0.75, 1.0), (0.75, 0.5, 1.0, 1.0), (0.5, 0.0, 0.75, 0.5), (0.75, 0.0, 1.0, 0.5)


def wheat_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a fine green blade (a quiet mid green) and a dry one (dull straw)
    paint_leaf(img, 0, 0, 128, 512, rgb("#41702E"), rgb("#6C9A48"), rgb("#86AE62"), rgb("#78A456"), 383,
               veins=0, rib=0.06, rim_w=0.05, mottle=0.07)
    paint_leaf(img, 128, 0, 128, 512, rgb("#9C8040"), rgb("#C8AC62"), rgb("#D8C080"), rgb("#B89A52"), 386,
               veins=0, rib=0.06, rim_w=0.05, mottle=0.07)
    # right top: the ripe ear's plump golden grains (the brightest part) and a growing ear's green ones
    paint_dots(img, 256, 256, 128, 256, rgb("#F0BE48"), rgb("#FFF0B0"), rgb("#A87420"), 384, per=4, rows=9, size=0.42)
    paint_dots(img, 384, 256, 128, 256, rgb("#5E8C40"), rgb("#8EB466"), rgb("#3E6228"), 387, per=4, rows=9, size=0.42)
    # right bottom: the golden straw (a little duller than the ears) and a green stem
    paint_band(img, 256, 0, 128, 256, rgb("#B8964C"), rgb("#E2C680"), 385, mottle=0.06, streaks=0.2)
    paint_band(img, 384, 0, 128, 256, rgb("#3E6A2C"), rgb("#64924A"), 388, mottle=0.06, streaks=0.15)
    return shaded_material("wheat_own", make_image("wheat_pic", img), clip=True)


def wheat(stage="ripe"):
    """stage: "ripe" (crop_wheat: golden ears), "leafy" (young: a dense green tuft) or "bloom" (growing: tall green
    ears held straight up)."""
    k.empty_scene()
    rng = random.Random(381)
    mat = wheat_material()
    name = staged("crop_wheat", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # one dense upright tuft of fine blades, the outer ones arching out a little
        for i in range(30):
            a = TAU * i / 30 * 2.618 + rng.uniform(-0.2, 0.2)
            out = 0.5 + 0.5 * (i % 3) / 2
            L = rng.uniform(0.17, 0.24) * (1.1 - 0.25 * out)
            d = rng.uniform(0.0, 0.025)
            foot = Vector((d * math.cos(a), d * math.sin(a), -0.01))
            leaf(sh, a, [(0.0, 0.0), (L * 0.08 * out, L * 0.45), (L * 0.25 * out, L * 0.8), (L * 0.5 * out, L * 0.9)],
                 blade(0.014), 1, 4, W_LEAF, leaf_shade(0.6, 0.86), cup=0.2, round_tip=0.0, twist=rng.uniform(-0.6, 0.6),
                 phase=i, base=tuple(foot))
    else:
        ripe = stage == "ripe"
        stems = 18 if ripe else 16
        for i in range(stems):
            a = rng.uniform(0, TAU)
            d = 0.06 * math.sqrt(rng.uniform(0, 1))
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * d + Vector((0, 0, -0.02))
            H = rng.uniform(0.52, 0.62) if ripe else rng.uniform(0.48, 0.58)
            lean = D * (rng.uniform(0.05, 0.11) if ripe else rng.uniform(0.02, 0.05))
            top = foot + UP * H + lean
            stalk(sh, [foot, foot.lerp(top, 0.6), top], [0.0035, 0.003, 0.0025], 3, W_STRAW if ripe else W_STEM,
                  lambda s: 0.8 + 0.2 * s)
            if ripe:
                # a plump golden ear (bigger than life), nodding a little out over the clump
                ear, p = [top], top
                for t in range(4):
                    b = 0.35 + 0.22 * t
                    p = p + (UP * math.cos(b) + D * math.sin(b)) * 0.024
                    ear.append(p)
                spindle(sh, ear, [0.006, 0.016, 0.018, 0.015, 0.004], 6, W_EAR, lambda s: 0.8 + 0.2 * s)
                aw_rect, aw_n, aw_len = W_STRAW, 3, 0.07
            else:
                # a slim green ear, held straight up
                ax = (UP * 0.97 + D * 0.12).normalized()
                ear = [top, top + ax * 0.025, top + ax * 0.055, top + ax * 0.08]
                spindle(sh, ear, [0.004, 0.0085, 0.008, 0.002], 6, W_EAR_GREEN, lambda s: 0.8 + 0.2 * s)
                aw_rect, aw_n, aw_len = W_STEM, 3, 0.06
            # its bristles (awns): fine and straight, fanning up from the ear's top half
            for j in range(aw_n):
                sa = a + (j - 1) * 1.1 + rng.uniform(-0.2, 0.2)
                b = ear[-2]
                leaf(sh, sa, [(0.0, 0.0), (aw_len * 0.12, aw_len * 0.5), (aw_len * 0.25, aw_len)], lambda s: 0.0028, 1, 2, aw_rect,
                     lambda s, a_: 0.92, cup=0.0, round_tip=0.0, base=tuple(b))
            # leaves along the stalks: green and lifted while growing, dry and drooping when ripe
            if ripe:
                if i % 3 == 0:
                    L = 0.18
                    leaf(sh, a + 1.0, [(0.0, 0.0), (L * 0.3, L * 0.35), (L * 0.7, L * 0.25), (L, -L * 0.05)], strap(0.016), 1, 4,
                         W_DRY, leaf_shade(0.72, 0.92), cup=0.1, round_tip=0.2, twist=0.5, base=tuple(foot.lerp(top, 0.25)))
            else:
                for j in range(2 if i % 2 == 0 else 1):
                    L = rng.uniform(0.15, 0.2)
                    leaf(sh, a + 1.0 + 2.6 * j, [(0.0, 0.0), (L * 0.25, L * 0.5), (L * 0.6, L * 0.6), (L, L * 0.35)], strap(0.017),
                         1, 4, W_LEAF, leaf_shade(0.6, 0.86), cup=0.15, round_tip=0.2, twist=0.5,
                         base=tuple(foot.lerp(top, 0.2 + 0.25 * j)))
    done(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Rice

R_LEAF, R_GRAIN, R_GRAIN_GREEN = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 0.75, 1.0), (0.75, 0.5, 1.0, 1.0)
R_STALK, R_WATER, R_STRAW = (0.5, 0.0, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.75, 0.0, 1.0, 0.25)
MOUND_R, MOUND_H = 0.17, 0.042  # (the shared mound's, garden_growing.py's farm_mound: the water lies on its top)


def paint_water(img, x0, y0, w, h, seed):
    """The paddy's water seen from above (u round, v out from the middle): dark and still, the sky's soft streaks in
    it, its edge an uneven muddy rim (see-through past it)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.35)
    col = rgb("#26363A")[None, None, :] * (1 - v[..., None] * 0.4) + rgb("#3E4E4A")[None, None, :] * (v[..., None] * 0.4)
    st = 0.5 + 0.5 * np.sin(u * TAU * 3 + 1.5 * np.sin(v * 5 + seed))
    col = col * (1 - 0.18 * st[..., None] * (1 - v[..., None])) + rgb("#5E7478")[None, None, :] * (0.18 * st[..., None] * (1 - v[..., None]))
    col = col * (0.92 + 0.16 * n[..., None])
    edge = 0.86 + 0.05 * np.sin(u * TAU * 7 + seed) + 0.08 * (n - 0.5)
    rim = smooth(edge - 0.07, edge - 0.01, v) * 0.7
    col = col * (1 - rim[..., None]) + rgb("#4A3C2C")[None, None, :] * rim[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = (v < edge).astype(np.float32)


def rice_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a long blade (a quiet mid green, a soft paler midrib)
    paint_leaf(img, 0, 0, 256, 512, rgb("#346A2A"), rgb("#5C8E40"), rgb("#7EAA5A"), rgb("#6A9A4C"), 703,
               veins=0, rib=0.04, rim_w=0.04, mottle=0.08)
    # right top: the ripe grains (golden, the brightest part) and the flowering ones (a pale green)
    paint_dots(img, 256, 256, 128, 256, rgb("#F2C24E"), rgb("#FFF0B4"), rgb("#A87C28"), 704, per=4, rows=12, size=0.42)
    paint_dots(img, 384, 256, 128, 256, rgb("#86A85A"), rgb("#B8D08C"), rgb("#58783A"), 706, per=4, rows=12, size=0.42)
    # right bottom: the green stalk; the water; the ripe stalks' yellowing green
    paint_band(img, 256, 0, 128, 256, rgb("#3E6E2C"), rgb("#6A9A48"), 705, mottle=0.06, streaks=0.15)
    paint_water(img, 384, 128, 128, 128, 707)
    paint_band(img, 384, 0, 128, 128, rgb("#6E8A3C"), rgb("#B0AE5C"), 708, mottle=0.06, streaks=0.15)
    return shaded_material("rice_own", make_image("rice_pic", img), clip=True)


def mound_top(x, y):
    """The shared mound's top under the plant (farm_kit.soft_mound(R 0.17, H 0.042, seed 11): garden_growing.py's
    farm_mound, which the game draws at its own size under a crop made without a mound), the same formula."""
    rng_ = random.Random(11)
    ph = [rng_.uniform(0, math.tau) for _ in range(3)]
    R0, H0 = 0.17, 0.042
    r = math.hypot(x, y)
    th = math.atan2(y, x)
    rr = R0 * (1 + 0.05 * math.sin(2 * th + ph[0]) + 0.04 * math.sin(3 * th + ph[1]))
    f = min(1.0, r / rr)
    h = H0 * (0.5 + 0.5 * math.cos(math.pi * f)) ** 1.3
    h *= 1 + 0.08 * math.sin(5 * th + ph[2]) * f * (1 - f) * 4
    return h - 0.004


def water(sh, R):
    """A patch of the paddy's water lying on the shared mound's top, 5 mm above its real shape (the stage review: a plain
    bell let the soil show through in places), a little uneven at its edge."""
    u0, v0, u1, v1 = R_WATER
    rings, sides = 5, 20
    pts, uvs, shades = [], [], []
    for j in range(1, rings + 1):
        row, ru, rs = [], [], []
        for i in range(sides + 1):
            a = -math.tau * (i % sides) / sides  # (clockwise: faces up)
            edge = 1 + 0.08 * math.sin(3 * a + 0.7) + 0.05 * math.sin(5 * a + 2.1)
            rr = R * edge * j / rings
            x, y = rr * math.cos(a), rr * math.sin(a)
            row.append(Vector((x, y, mound_top(x, y) + 0.005)))
            ru.append((u0 + (u1 - u0) * (0.5 + 0.5 * x / R), v0 + (v1 - v0) * (0.5 + 0.5 * y / R)))
            rs.append((1.0, 1.0, 1.0))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    ring = sh.grid(pts, uvs, shades)[0]
    centre = sh.bm.verts.new(Vector((0, 0, mound_top(0, 0) + 0.005)))
    for i in range(sides):
        f = sh.bm.faces.new([centre, ring[i + 1], ring[i]])
        for loop, uv in zip(f.loops, [((u0 + u1) / 2, (v0 + v1) / 2), uvs[0][i + 1], uvs[0][i]]):
            loop[sh.uv].uv = uv
            loop[sh.col] = (1.0, 1.0, 1.0, 1.0)


def rice(stage="ripe"):
    """stage: "ripe" (crop_rice: drooping golden panicles), "leafy" (young: a tuft in dark water) or "bloom"
    (growing: tall slim green panicles arching up, still in its water)."""
    k.empty_scene()
    rng = random.Random(701)
    mat = rice_material()
    name = staged("crop_rice", stage)
    sh = Sheet(name)
    if stage == "leafy":
        water(sh, 0.13)
        for i in range(16):
            a = TAU * i / 16 + rng.uniform(-0.2, 0.2)
            d = rng.uniform(0.0, 0.02)
            foot = Vector((d * math.cos(a), d * math.sin(a), -0.01))
            L = rng.uniform(0.2, 0.27)
            out = rng.uniform(0.6, 1.0)
            leaf(sh, a, [(0.0, 0.0), (L * 0.1 * out, L * 0.5), (L * 0.35 * out, L * 0.82), (L * 0.65 * out, L * 0.78)],
                 blade(0.016), 1, 4, R_LEAF, leaf_shade(0.6, 0.86), cup=0.2, round_tip=0.0, twist=rng.uniform(-0.5, 0.5),
                 phase=i, base=tuple(foot))
    else:
        ripe = stage == "ripe"
        if not ripe:
            water(sh, 0.13)
        for i in range(14 if ripe else 12):
            a = TAU * i / (14 if ripe else 12) + rng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            S = Vector((-D.y, D.x, 0))
            foot = D * 0.03 * math.sqrt(rng.uniform(0.1, 1)) + Vector((0, 0, -0.02))
            H = rng.uniform(0.42, 0.5) if ripe else rng.uniform(0.4, 0.48)
            top = foot + UP * H + D * (rng.uniform(0.05, 0.09) if ripe else rng.uniform(0.03, 0.06))
            stalk(sh, [foot, foot.lerp(top, 0.55) + D * 0.01, top], [0.004, 0.0035, 0.0028], 3, R_STRAW if ripe else R_STALK,
                  lambda s: 0.75 + 0.25 * s)
            if ripe:
                # the panicle: heavy, bowing out and hanging over the clump's edge (bigger than life), two side sprigs
                head = [top, top + D * 0.04 + UP * 0.03, top + D * 0.085 + UP * 0.02, top + D * 0.115 - UP * 0.035,
                        top + D * 0.125 - UP * 0.11]
                spindle(sh, head, [0.005, 0.011, 0.013, 0.012, 0.004], 5, R_GRAIN, lambda s: 0.82 + 0.18 * s)
                for j, sd in enumerate((1, -1)):
                    b = head[1]
                    off = S * sd * 0.035
                    sp = [b, b + D * 0.03 + off * 0.6 + UP * 0.01, b + D * 0.055 + off - UP * 0.03, b + D * 0.06 + off * 1.1 - UP * 0.075]
                    spindle(sh, sp, [0.004, 0.008, 0.008, 0.003], 4, R_GRAIN, lambda s: 0.8 + 0.2 * s)
            else:
                # a slim pale green panicle, arching up and only a little out
                head = [top, top + UP * 0.05 + D * 0.01, top + UP * 0.095 + D * 0.03, top + UP * 0.125 + D * 0.06]
                spindle(sh, head, [0.0035, 0.0075, 0.007, 0.002], 5, R_GRAIN_GREEN, lambda s: 0.82 + 0.18 * s)
                for j, sd in enumerate((1, -1)):
                    b = head[1]
                    off = S * sd * 0.022
                    sp = [b, b + UP * 0.03 + off * 0.6, b + UP * 0.055 + off + D * 0.012]
                    spindle(sh, sp, [0.003, 0.005, 0.0015], 4, R_GRAIN_GREEN, lambda s: 0.8 + 0.2 * s)
            # long green blades arching out (the clump green from above; growing: more of them, a taller fountain)
            for j in range(2):
                L = rng.uniform(0.32, 0.4) if ripe else rng.uniform(0.34, 0.42)
                la = a + (j - 0.5) * 1.3 + rng.uniform(-0.3, 0.3)
                lift = 0.88 if ripe else 0.95
                leaf(sh, la, [(0.0, 0.0), (L * 0.12, L * 0.6), (L * 0.32, L * lift), (L * 0.58, L * (lift - 0.12))], strap(0.02), 1, 4,
                     R_LEAF, leaf_shade(0.6, 0.86), cup=0.15, round_tip=0.2, twist=rng.uniform(-0.5, 0.5), phase=i + j,
                     base=tuple(foot.lerp(top, 0.12 + 0.15 * j)))
    done(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    garlic(st)
    sugar_cane(st)
    wheat(st)
    rice(st)
