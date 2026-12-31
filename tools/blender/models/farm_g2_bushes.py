"""The farm's bushes, grade 2 (the farm rework's stage 3a2: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3a2"). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9: each
stage its own silhouette, only ripe showing the produce's colour), remade from farm_crops_2.py's roses and blueberries:

  crop_roses              ripe: a rounded rose bush of dark serrated leaves (each a spray of five leaflets), five big
                          open roses on top (a tight middle, three rings of petals opening wider), rich pink-red, bigger
                          than life and the brightest part, about 0.35 m tall. (Not the tulips: a bush, not cups on bare
                          stems; layered blooms.)
  crop_roses_leafy        young: a small low bush of the same leaves on four short stems, about 0.2 m tall.
  crop_roses_bloom        growing: the bush with six fat closed green buds on short stalks above it, their sepals
                          curling back, no rose colour, about 0.37 m tall.
  crop_blueberries        ripe: a round leafy bush on red-brown stems, heavy with clusters of big dusty-blue berries
                          (a paler powdery bloom, a dark crown), bigger than life and the brightest part, about 0.32 m.
  crop_blueberries_leafy  young: a small bush of the same leaves on five thin red stems, about 0.19 m tall.
  crop_blueberries_bloom  growing: the bush with clusters of little white bell flowers and small pale green berries,
                          no blue, about 0.31 m tall.

No soil (the farm draws one shared mound under every grade 2 crop). One material per crop, the same name and picture
in all three looks (rose_own, blueberry_own: the game shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g2_bushes
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band, rgb, shaded_material,  # noqa: E402
                      smooth, stalk)

opts = k.args()


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


# ---------------------------------------------------------------------------
# Painting

def paint_spray(img, x0, y0, w, h, leaflets, base, tip, vein, rim, twig, seed, teeth=0, mottle=0.08):
    """A spray of leaflets on a thin twig, painted into a rectangle (u across, the twig up the middle; v along, 0 at its
    foot), see-through between them. leaflets: (foot x, foot y, angle from the twig (radians, + to the right), length,
    width) in pixels of the rectangle. teeth: a serrated edge (that many teeth along each side)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.5)
    # the twig
    tw = smooth(5.0, 2.5, np.abs(xx - w / 2)) * (yy < h * 0.9)
    col = col * (1 - tw[..., None]) + twig[None, None, :] * tw[..., None]
    alpha = np.maximum(alpha, tw)
    for fx, fy, ang, ln, wd in leaflets:
        dx, dy = math.sin(ang), math.cos(ang)
        lx = (xx - fx) * dx + (yy - fy) * dy  # along the leaflet
        ly = -(xx - fx) * dy + (yy - fy) * dx  # across it
        t = lx / ln
        hw = wd / 2 * np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1)) ** 0.85
        if teeth:
            hw = hw * (1 - 0.13 * np.abs(np.sin(t * math.pi * teeth)))
        inside = (np.abs(ly) < hw) & (t > 0) & (t < 1)
        e = np.clip(np.abs(ly) / np.maximum(hw, 1e-3), 0, 1)
        c = base[None, None, :] * (1 - t[..., None]) + tip[None, None, :] * np.clip(t, 0, 1)[..., None]
        c = c * (1 - mottle + 2 * mottle * n[..., None])
        c = c * (1.0 - 0.1 * e[..., None] * (ly > 0)[..., None])  # (one half a touch darker: the leaflet's fold)
        r = smooth(0.72, 0.95, e)
        c = c * (1 - r[..., None]) + rim[None, None, :] * r[..., None]
        m = smooth(0.09, 0.03, e) * (t < 0.92)
        c = c * (1 - 0.7 * m[..., None]) + vein[None, None, :] * (0.7 * m[..., None])
        sv = np.abs(np.sin((lx - np.abs(ly) * 0.9) / ln * math.pi * 4))  # side veins
        s = smooth(0.12, 0.03, sv) * smooth(0.1, 0.25, e) * smooth(0.85, 0.6, e) * 0.35
        c = c * (1 - s[..., None]) + vein[None, None, :] * s[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_petal(img, x0, y0, w, h, foot, mid, rim, seed):
    """A broad rose petal (u across, v from its foot to its rounded top): a deep foot, its colour, a paler rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    hw = 0.5 * np.sqrt(np.clip(1 - ((v - 0.6) / 0.6) ** 2, 0, 1)) ** 0.7
    hw = np.where(v > 0.6, 0.5 * np.sqrt(np.clip(1 - ((v - 0.6) / 0.42) ** 2, 0, 1)), hw)
    hw = hw * (1 - 0.12 * smooth(0.06, 0.0, np.abs(u - 0.5)) * smooth(0.8, 1.0, v))  # (a small notch in its top)
    a = np.abs(u - 0.5) / np.maximum(hw, 1e-3)
    inside = a < 1
    t = smooth(0.0, 0.75, v)
    col = foot[None, None, :] * (1 - t[..., None]) + mid[None, None, :] * t[..., None]
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.92 + 0.16 * n[..., None])
    vein = 0.5 + 0.5 * np.sin(u * TAU * 7 + v * 2)
    col = col * (1 - 0.06 * vein[..., None] * (1 - v[..., None]))
    edge = np.maximum(smooth(0.7, 1.0, a), smooth(0.8, 1.0, v / (0.6 + 0.42 * np.sqrt(np.clip(1 - (2 * a) ** 2 / 4, 0, 1)))))
    r = smooth(0.45, 1.0, v) * edge
    col = col * (1 - 0.7 * r[..., None]) + rim[None, None, :] * (0.7 * r[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = inside.astype(np.float32)


def paint_berry(img, x0, y0, w, h, lo, hi, bloom, crown, seed):
    """A berry's skin (u round it, v from its foot to its top): shaded lo to hi, a powdery paler bloom in soft patches,
    a dark star of a crown at the top."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    t = smooth(0.0, 0.85, v)
    col = lo[None, None, :] * (1 - t[..., None]) + hi[None, None, :] * t[..., None]
    n = noise((h, w), seed, w * 0.25)
    b = smooth(0.45, 0.8, n) * 0.55
    col = col * (1 - b[..., None]) + bloom[None, None, :] * b[..., None]
    c = smooth(0.84, 0.95, v)
    col = col * (1 - c[..., None]) + crown[None, None, :] * c[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Shared building

def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def bush(sh, rng, C, R, n, SPRAY, length, width, lo, hi, el=(-0.35, 1.2), tint=None):
    """A rounded bush: n leaf sprays from inside an ellipsoid (centre C, radii R) out through its surface, spread
    evenly over it (a Fibonacci spiral, between the elevations el), arching and drooping at their tips; each sprays'
    shade from lo (low, inside) to hi (the top) (a narrow range)."""
    golden = math.pi * (3 - math.sqrt(5))
    s0, s1 = math.sin(el[0]), math.sin(el[1])
    for i in range(n):
        z = s0 + (s1 - s0) * (i + 0.5) / n
        e = math.asin(z)
        a = golden * i + rng.uniform(-0.2, 0.2)
        d = Vector((math.cos(a) * math.cos(e) * R[0], math.sin(a) * math.cos(e) * R[1], math.sin(e) * R[2]))
        base = C + d * rng.uniform(0.35, 0.5)
        L = length * rng.uniform(0.85, 1.1)
        ee = e * 0.75 + 0.15
        path = [(0.0, 0.0), (L * 0.5 * math.cos(ee), L * 0.5 * math.sin(ee) + L * 0.06),
                (L * math.cos(ee), L * math.sin(ee) - L * 0.12)]
        f = lo + (hi - lo) * (0.5 + 0.5 * z)
        wd = width * rng.uniform(0.9, 1.1)
        leaf(sh, a + rng.uniform(-0.25, 0.25), path, lambda s, wd=wd: wd * (0.75 + 0.25 * math.sin(math.pi * min(1.0, 0.2 + s))),
             2, 2, SPRAY, lambda s, a_, f=f: f * (0.9 + 0.1 * s) * (1 - 0.06 * a_), cup=0.25, flare=0.1, round_tip=0.0,
             twist=rng.uniform(-0.5, 0.5), phase=i, base=tuple(base), tint=(tint(i) if tint else (1, 1, 1)))


# ---------------------------------------------------------------------------
# Roses

def roses(stage="ripe"):
    """stage: "ripe" (crop_roses), "leafy" (crop_roses_leafy: young, a small loose bush, no buds) or "bloom"
    (crop_roses_bloom: growing, the bush with fat closed green buds, no rose colour)."""
    k.empty_scene()
    rng = random.Random(241)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: the leaf spray (five dark glossy serrated leaflets, a paler midrib; a quiet narrow range of greens)
    paint_spray(img, 0, 0, 256, 512, [(128, 90, -1.0, 128, 86), (128, 90, 1.0, 128, 86), (128, 220, -0.85, 126, 84),
                                      (128, 220, 0.85, 126, 84), (128, 300, 0.0, 200, 110)],
                rgb("#376630"), rgb("#55883E"), rgb("#7AA45A"), rgb("#467836"), rgb("#56622E"), 243, teeth=7)
    # right, top to bottom: a petal (deep crimson foot, rich pink-red, a pale pink rim), the rose's middle (deeper),
    # the bud (fresh green, paler to its tip), the stems (woody green-brown)
    paint_petal(img, 256, 256, 256, 256, rgb("#A5143A"), rgb("#EE3D60"), rgb("#FF9AB0"), 244)
    paint_band(img, 256, 160, 256, 96, rgb("#7E0C26"), rgb("#E0365A"), 245, mottle=0.08, streaks=0.2, power=0.8)
    paint_band(img, 256, 64, 256, 96, rgb("#4A7230"), rgb("#9CC266"), 246, mottle=0.06, streaks=0.12, power=0.9)
    paint_band(img, 256, 0, 256, 64, rgb("#4A3C22"), rgb("#7C6A40"), 247, mottle=0.08, streaks=0.2)
    mat = shaded_material("rose_own", make_image("rose_pic", img), clip=True)
    SPRAY, PETAL = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    MIDDLE, BUD, WOOD = (0.5, 0.3125, 1.0, 0.5), (0.5, 0.125, 1.0, 0.3125), (0.5, 0.0, 1.0, 0.125)

    name = staged("crop_roses", stage)
    sh = Sheet(name)
    foot = Vector((0, 0, -0.01))
    if stage == "leafy":
        # young: a small low bush of the same sprays on four short stems
        C = Vector((0, 0, 0.1))
        for i in range(4):
            a = TAU * i / 4 + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(a), math.sin(a), 0))
            tip = C + D * 0.03
            stalk(sh, [foot, foot.lerp(tip, 0.5) + D * 0.006, tip], [0.005, 0.004, 0.003], 4, WOOD, lambda s: 0.65 + 0.3 * s)
        bush(sh, rng, C, (0.06, 0.06, 0.055), 24, SPRAY, 0.088, 0.047, 0.64, 0.86, el=(-0.3, 1.3))
    else:
        g = 1.0 if stage == "ripe" else 0.95
        C = Vector((0, 0, 0.165 * g))
        R = (0.125 * g, 0.125 * g, 0.12 * g)
        # woody stems from the foot up into the bush
        for i in range(5):
            a = TAU * i / 5 + rng.uniform(-0.25, 0.25)
            D = Vector((math.cos(a), math.sin(a), 0))
            tip = C + D * 0.07 * g + UP * 0.02
            stalk(sh, [foot, foot.lerp(tip, 0.5) + D * 0.01, tip], [0.008, 0.006, 0.004], 5, WOOD, lambda s: 0.65 + 0.3 * s)
        bush(sh, rng, C, R, 66, SPRAY, 0.12 * g, 0.064 * g, 0.62, 0.86)
        top = [(0.0, 0.0, 1.0)] + [(math.cos(TAU * i / 4 + 0.5), math.sin(TAU * i / 4 + 0.5), 0.75) for i in range(4)]
        if stage == "ripe":
            # five big open roses on top (about 0.12 m across, bigger than life), tilted out: a tight middle, then three
            # rings of petals, each wider and more open than the last
            for i, (dx, dy, el) in enumerate(top):
                up = Vector((dx * 0.5, dy * 0.5 - (0.15 if i == 0 else 0), 1.0))
                at = C + Vector((dx * R[0] * 0.62, dy * R[1] * 0.62, R[2] * el + 0.005))
                start = len(sh.bm.verts)
                sc = rng.uniform(0.92, 1.05)
                lathe_grid(sh, [(0.008 * sc, 0.0), (0.017 * sc, 0.012 * sc), (0.019 * sc, 0.026 * sc), (0.011 * sc, 0.035 * sc),
                                (0.0, 0.03 * sc)], 6, MIDDLE, lambda s: 0.55 + 0.35 * s)
                for ring, (cnt, path, wd, sub, sh0) in enumerate([
                        (4, [(0.0, 0.0), (0.012, 0.018), (0.018, 0.036)], 0.04, 2, 0.62),
                        (5, [(0.0, 0.0), (0.02, 0.016), (0.034, 0.03), (0.04, 0.033)], 0.05, 3, 0.7),
                        (6, [(0.0, 0.0), (0.028, 0.01), (0.048, 0.02), (0.058, 0.016)], 0.056, 3, 0.8)]):
                    for j in range(cnt):
                        a = TAU * (j + 0.37 * ring) / cnt + rng.uniform(-0.12, 0.12)
                        p = [(r * sc, z * sc) for r, z in path]
                        leaf(sh, a, p, lambda s, wd=wd * sc: wd * (0.55 + 0.45 * math.sin(math.pi * min(1.0, 0.1 + s * 0.8))),
                             2, sub, PETAL, lambda s, a_, b=sh0: b + (1 - b) * s * 0.9 + 0.05, cup=0.45 - 0.08 * ring,
                             flare=0.1 + 0.12 * ring, round_tip=0.0, base=(0, 0, 0.002 * (2 - ring)))
                moved(sh, start, at, up)
        else:
            # growing: six fat closed green buds on short stalks above the bush, sepals curling back
            for i, (dx, dy, el) in enumerate(top + [(math.cos(2.8), math.sin(2.8) - 0.3, 0.45)]):
                up = Vector((dx * 0.45, dy * 0.45, 1.0))
                at = C + Vector((dx * R[0] * 0.6, dy * R[1] * 0.6, R[2] * el - 0.01))
                start = len(sh.bm.verts)
                stalk(sh, [(0, 0, -0.03), (0, 0, 0.0), (0, 0, 0.032)], [0.004, 0.0035, 0.003], 4, BUD, lambda s: 0.65 + 0.2 * s)
                b = rng.uniform(0.92, 1.06)
                lathe_grid(sh, [(0.004 * b, 0.0), (0.014 * b, 0.01 * b), (0.018 * b, 0.025 * b), (0.014 * b, 0.041 * b),
                                (0.006 * b, 0.054 * b), (0.0, 0.062 * b)], 6, BUD, lambda s: 0.7 + 0.3 * s, at=(0, 0, 0.03))
                for j in range(5):
                    a = TAU * j / 5 + rng.uniform(-0.15, 0.15)
                    leaf(sh, a, [(0.0, 0.0), (0.012, 0.012), (0.022, 0.006), (0.026, -0.006)], lambda s: 0.012 * (1 - s) + 0.002,
                         1, 2, BUD, lambda s, a_: 0.62 + 0.1 * s, cup=0.3, round_tip=0.0, base=(0, 0, 0.032))
                moved(sh, start, at, up)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1800, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Blueberries

def blueberries(stage="ripe"):
    """stage: "ripe" (crop_blueberries), "leafy" (crop_blueberries_leafy: young, a small bush) or "bloom"
    (crop_blueberries_bloom: growing, white bell flowers and small pale green berries, no blue)."""
    k.empty_scene()
    rng = random.Random(271)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: the leaf spray (small smooth oval leaves alternating up a red twig; a quiet blue-green)
    paint_spray(img, 0, 0, 256, 512, [(128, 60, -0.85, 122, 74), (128, 140, 0.85, 124, 76), (128, 220, -0.8, 122, 74),
                                      (128, 300, 0.75, 118, 72), (128, 370, -0.6, 108, 66), (128, 390, 0.0, 118, 72)],
                rgb("#46764A"), rgb("#68985A"), rgb("#90B47C"), rgb("#5E8A54"), rgb("#7A3A28"), 273)
    # right, top to bottom: the ripe berry (dusty blue, a powdery bloom, a dark crown), the unripe berry (pale green, a
    # brown crown), the bell flower (white, cream at its foot), the stems (red-brown)
    paint_berry(img, 256, 352, 256, 160, rgb("#4A5EA6"), rgb("#8CA2E4"), rgb("#C6D2F2"), rgb("#232850"), 274)
    paint_berry(img, 256, 192, 256, 160, rgb("#7FA05C"), rgb("#C2DA96"), rgb("#D8E8B8"), rgb("#6A5A38"), 276)
    paint_band(img, 256, 96, 256, 96, rgb("#CFC2A6"), rgb("#F4EEE0"), 277, mottle=0.04, streaks=0.1, power=0.7)
    paint_band(img, 256, 0, 256, 96, rgb("#5A2C20"), rgb("#9A5A3E"), 275, mottle=0.08, streaks=0.15)
    mat = shaded_material("blueberry_own", make_image("blueberry_pic", img), clip=True)
    SPRAY = (0.0, 0.0, 0.5, 1.0)
    BERRY, GREEN = (0.5, 0.6875, 1.0, 1.0), (0.5, 0.375, 1.0, 0.6875)
    BELL, STEM = (0.5, 0.1875, 1.0, 0.375), (0.5, 0.0, 1.0, 0.1875)

    def ball(at, r, rect, sides=6, rows=3, shade=0.7):
        prof = [(0.0, -r)] + [(r * math.sin(math.pi * t), -r * math.cos(math.pi * t)) for t in
                              [i / rows for i in range(1, rows)]] + [(0.0, r)]
        lathe_grid(sh, prof, sides, rect, lambda s: shade + (1 - shade) * s, at=tuple(at))

    name = staged("crop_blueberries", stage)
    sh = Sheet(name)
    foot = Vector((0, 0, -0.01))
    red = lambda i: (1.22, 0.8, 0.66) if i % 9 == 4 else (1, 1, 1)  # (a few leaves turning red)  # noqa: E731
    if stage == "leafy":
        # young: a small bush of the same sprays on five thin red stems
        C = Vector((0, 0, 0.095))
        for i in range(5):
            a = TAU * i / 5 + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(a), math.sin(a), 0))
            tip = C + D * 0.03
            stalk(sh, [foot, foot.lerp(tip, 0.5) + D * 0.008, tip], [0.004, 0.0032, 0.002], 4, STEM, lambda s: 0.65 + 0.3 * s)
        bush(sh, rng, C, (0.05, 0.05, 0.055), 24, SPRAY, 0.078, 0.042, 0.64, 0.86, el=(-0.35, 1.3), tint=red)
    else:
        g = 1.0 if stage == "ripe" else 0.96
        C = Vector((0, 0, 0.175 * g))
        R = (0.105 * g, 0.105 * g, 0.125 * g)
        for i in range(6):
            a = TAU * i / 6 + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(a), math.sin(a), 0))
            tip = C + D * 0.06 * g
            stalk(sh, [foot, foot.lerp(tip, 0.5) + D * 0.012, tip], [0.0065, 0.005, 0.003], 4, STEM, lambda s: 0.65 + 0.3 * s)
        bush(sh, rng, C, R, 58, SPRAY, 0.105 * g, 0.056 * g, 0.6, 0.84, el=(-0.45, 1.25), tint=red)
        # clusters round the bush's surface, a little more at the front (the farm's slant sees it)
        spots = [(-1.2, 0.35), (-0.4, 0.05), (0.4, 0.4), (1.2, 0.0), (2.0, 0.5), (2.8, 0.1), (3.7, 0.45), (4.6, 0.05), (5.4, 0.3)]
        for i, (a, e) in enumerate(spots):
            d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
            c = C + Vector((d.x * R[0], d.y * R[1], d.z * R[2])) * 0.95
            if stage == "ripe":
                # big dusty-blue berries (2.8 cm across: bigger than life), four or five in a hanging bunch
                n = 5 if i % 2 == 0 else 4
                for b in range(n):
                    ba = TAU * b / n + i
                    off = Vector((0.016 * math.cos(ba), 0.016 * math.sin(ba), -0.008 * (b % 2))) if b else Vector((0, 0, -0.022))
                    ball(c + off + d * 0.008, 0.016 * rng.uniform(0.9, 1.05), BERRY, shade=0.66)
            else:
                # little white bells hanging (2 cm long: bigger than life) and two small pale green berries
                if i == 8:
                    continue
                for b in range(2):
                    ba = TAU * b / 2 + i
                    o = c + Vector((0.012 * math.cos(ba), 0.012 * math.sin(ba), 0.0)) + d * 0.008
                    lathe_grid(sh, [(0.0, 0.0), (0.0075, -0.003), (0.0085, -0.013), (0.0105, -0.02)], 6, BELL,
                               lambda s: 0.95 - 0.12 * s, at=tuple(o))
                for b in range(2):
                    ba = TAU * b / 2 + i + 0.9
                    ball(c + Vector((0.01 * math.cos(ba), 0.01 * math.sin(ba), -0.02)), 0.0085, GREEN, sides=5, shade=0.68)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1600, smooth_angle=60, keep_origin=True)


roses()
roses("leafy")
roses("bloom")
blueberries()
blueberries("leafy")
blueberries("bloom")
