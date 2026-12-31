"""The farm's bushes, grades 3 and 4 (the farm rework's stage 3b: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3b"). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9: each
stage its own silhouette, only ripe showing the produce's colour), remade from farm_crops_3.py's peppers and raspberries
and farm_crops_7.py's eggplant:

  crop_peppers            ripe: a rounded bush of glossy dark oval leaves on thick green stems, five big glossy bell
                          peppers hanging round its middle (three red, two yellow, each with its green cap), bigger than
                          life and the brightest part, about 0.4 m tall. (Not the tomatoes: no frame, big lobed bells,
                          red and yellow.)
  crop_peppers_leafy      young: a small upright bush of the same leaves, about 0.2 m tall.
  crop_peppers_bloom      growing: the bush with white star flowers nodding round it and three small glossy green
                          peppers, no red or yellow, about 0.38 m tall.
  crop_raspberries        ripe: a fan of five tall arching canes, leaves of three serrated leaflets all the way up, clusters
                          of big bumpy red berries hanging along the arches, the brightest part, about 0.58 m tall. (Not
                          the blueberries: tall arching canes, red bumpy thimbles; not the strawberries: tall.)
  crop_raspberries_leafy  young: four short upright leafy canes, about 0.3 m tall.
  crop_raspberries_bloom  growing: the arching canes with clusters of white five-petal flowers and small green berries,
                          no red, about 0.56 m tall.
  crop_eggplant           ripe: a wide bush of big soft wavy grey-green leaves, four big glossy purple eggplants (long
                          teardrops, a bright shine) hanging out past its edge on green caps, about 0.47 m tall. (Not
                          the peppers: wide, broad pale leaves, long purple fruit.)
  crop_eggplant_leafy     young: a small plant of a few of the same big leaves, about 0.22 m tall.
  crop_eggplant_bloom     growing: the bush with nodding lilac star flowers and three small pale cream-green fruit, no
                          purple fruit, about 0.45 m tall.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name and picture in all
three looks (pepper_own, raspberry_own, eggplant_own: the game shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g34_bushes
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

def paint_spray(img, x0, y0, w, h, leaflets, base, tip, vein, rim, twig, seed, teeth=0, tooth=0.13, mottle=0.08):
    """A spray of leaflets on a thin twig, painted into a rectangle (u across, the twig up the middle; v along, 0 at its
    foot), see-through between them (farm_g2_bushes.py's). leaflets: (foot x, foot y, angle from the twig (radians, +
    to the right), length, width) in pixels. teeth: that many teeth (or soft waves) along each side, tooth deep."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.5)
    top = max(fy for _, fy, _, _, _ in leaflets) + 4
    tw = smooth(5.0, 2.5, np.abs(xx - w / 2)) * (yy < top)
    col = col * (1 - tw[..., None]) + twig[None, None, :] * tw[..., None]
    alpha = np.maximum(alpha, tw)
    for fx, fy, ang, ln, wd in leaflets:
        dx, dy = math.sin(ang), math.cos(ang)
        lx = (xx - fx) * dx + (yy - fy) * dy
        ly = -(xx - fx) * dy + (yy - fy) * dx
        t = lx / ln
        hw = wd / 2 * np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1)) ** 0.85
        if teeth:
            hw = hw * (1 - tooth * np.abs(np.sin(t * math.pi * teeth)))
        inside = (np.abs(ly) < hw) & (t > 0) & (t < 1)
        e = np.clip(np.abs(ly) / np.maximum(hw, 1e-3), 0, 1)
        c = base[None, None, :] * (1 - t[..., None]) + tip[None, None, :] * np.clip(t, 0, 1)[..., None]
        c = c * (1 - mottle + 2 * mottle * n[..., None])
        c = c * (1.0 - 0.1 * e[..., None] * (ly > 0)[..., None])
        r = smooth(0.72, 0.95, e)
        c = c * (1 - r[..., None]) + rim[None, None, :] * r[..., None]
        m = smooth(0.09, 0.03, e) * (t < 0.92)
        c = c * (1 - 0.7 * m[..., None]) + vein[None, None, :] * (0.7 * m[..., None])
        sv = np.abs(np.sin((lx - np.abs(ly) * 0.9) / ln * math.pi * 4))
        s = smooth(0.12, 0.03, sv) * smooth(0.1, 0.25, e) * smooth(0.85, 0.6, e) * 0.35
        c = c * (1 - s[..., None]) + vein[None, None, :] * s[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_gloss(img, x0, y0, w, h, lo, hi, spec, seed, at=0.66, streaks=(0.08, 0.41, 0.74), width=0.045, length=0.2,
                power=0.8, strength=0.85):
    """A glossy skin (a pepper's, an eggplant's: u round it, v from its foot to its top): shaded lo to hi, with a long
    bright highlight three times round it (seen from any side)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    t = smooth(0.0, 1.0, v) ** power
    col = lo[None, None, :] * (1 - t[..., None]) + hi[None, None, :] * t[..., None]
    n = noise((h, w), seed, w * 0.3)
    col = col * (0.94 + 0.12 * n[..., None])
    g = np.zeros_like(u)
    for c in streaks:
        du = np.abs(((u - c + 0.5) % 1.0) - 0.5)
        g = np.maximum(g, smooth(width, width * 0.25, du) * smooth(length, length * 0.25, np.abs(v - at)))
    col = col * (1 - strength * g[..., None]) + spec[None, None, :] * (strength * g[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=8, rows=9, size=0.42, crown=None):
    """Round lumps packed close (a raspberry's drupelets: u round, v along), a shine on each; crown: a colour its top
    fades to (where it sat on its stalk)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    vv = (yy + 0.5) / h
    v = vv * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(size + 0.08, size - 0.04, d)
    col = rim[None, None, :] * (1 - body[..., None]) + (base * (0.9 + 0.2 * n[..., None])) * body[..., None]
    hi = smooth(0.22, 0.03, np.sqrt((fu + 0.12) ** 2 + (fv - 0.14) ** 2)) * body
    col = col * (1 - 0.7 * hi[..., None]) + dot[None, None, :] * (0.7 * hi[..., None])
    if crown is not None:
        c = smooth(0.85, 0.97, vv)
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


def bush(sh, rng, C, R, n, SPRAY, length, width, lo, hi, el=(-0.35, 1.2), droop=0.12, nv=2):
    """A rounded bush: n leaf sprays from inside an ellipsoid (centre C, radii R) out through its surface, spread
    evenly over it (a Fibonacci spiral between the elevations el), arching and drooping at their tips; each spray's
    shade from lo (low, inside) to hi (the top), a narrow range."""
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
                (L * math.cos(ee), L * math.sin(ee) - L * droop)]
        f = lo + (hi - lo) * (0.5 + 0.5 * z)
        wd = width * rng.uniform(0.9, 1.1)
        leaf(sh, a + rng.uniform(-0.25, 0.25), path, lambda s, wd=wd: wd * (0.75 + 0.25 * math.sin(math.pi * min(1.0, 0.2 + s))),
             2, nv, SPRAY, lambda s, a_, f=f: f * (0.9 + 0.1 * s) * (1 - 0.06 * a_), cup=0.25, flare=0.1, round_tip=0.0,
             twist=rng.uniform(-0.5, 0.5), phase=i, base=tuple(base))


def stems(sh, rng, n, C, out, radii, rect, foot=Vector((0, 0, -0.01)), lift=0.02):
    """n stems from the foot up into the bush's middle, fanning a little."""
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        tip = C + D * out + UP * lift
        stalk(sh, [foot, foot.lerp(tip, 0.5) + D * out * 0.15, tip], radii, 5, rect, lambda s: 0.62 + 0.3 * s)


def star(sh, rng, at, facing, rect, petals=5, length=0.02, width=0.012, shade=0.92, cup=0.35, lift=0.004, centre=None):
    """A small star flower (petals flat round a middle, curving up a little) facing `facing`, at `at`."""
    start = len(sh.bm.verts)
    a0 = rng.uniform(0, TAU)
    for j in range(petals):
        leaf(sh, a0 + TAU * j / petals, [(0.0, 0.0), (length * 0.5, lift * 0.5), (length, lift)],
             lambda s, w=width: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.6,
             1, 2, rect, lambda s, a_, g=shade: g * (0.88 + 0.12 * s), cup=cup, round_tip=0.6)
    if centre is not None:
        lathe_grid(sh, [(0.0, 0.0), (length * 0.28, 0.002), (0.0, length * 0.3)], 4, centre, lambda s: 0.9)
    moved(sh, start, at, facing)


# ---------------------------------------------------------------------------
# Peppers

def peppers(stage="ripe"):
    """stage: "ripe" (crop_peppers), "leafy" (crop_peppers_leafy: young, a small bush) or "bloom" (crop_peppers_bloom:
    growing, white flowers and small green peppers, no red or yellow)."""
    k.empty_scene()
    rng = random.Random(351)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a glossy dark oval leaf on its stalk (a narrow range of deep greens, a paler midrib)
    paint_spray(img, 0, 0, 256, 512, [(128, 70, 0.0, 430, 200)],
                rgb("#336A2C"), rgb("#4A8A3A"), rgb("#7CAE5C"), rgb("#3E7832"), rgb("#467432"), 353)
    # right, top to bottom: the red skin, the yellow skin (glossy, a long shine), the young pepper (glossy fresh green),
    # the stems and caps (green), the flower (white, cream at its foot)
    paint_gloss(img, 256, 384, 256, 128, rgb("#B8141A"), rgb("#FF4A36"), rgb("#FFD2C0"), 354)
    paint_gloss(img, 256, 256, 256, 128, rgb("#E0960A"), rgb("#FFDC3A"), rgb("#FFF8D8"), 355)
    paint_gloss(img, 256, 160, 256, 96, rgb("#4E8A2A"), rgb("#8CC250"), rgb("#E0F2C0"), 356, strength=0.7)
    paint_band(img, 256, 64, 256, 96, rgb("#335E24"), rgb("#5E8C3A"), 357, mottle=0.06, streaks=0.12)
    paint_band(img, 256, 0, 256, 64, rgb("#D8D4B8"), rgb("#FFFFF4"), 358, mottle=0.03, power=0.6)
    mat = shaded_material("pepper_own", make_image("pepper_pic", img), clip=True)
    LEAF = (0.0, 0.0, 0.5, 1.0)
    RED, YELLOW, YOUNG = (0.5, 0.75, 1.0, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.3125, 1.0, 0.5)
    STEM, FLOWER = (0.5, 0.125, 1.0, 0.3125), (0.5, 0.0, 1.0, 0.125)

    def pepper(top, D, rect, sc, tilt=0.12):
        """A bell pepper hanging from `top`: four soft lobes, a lobed foot, its green cap and a short curved stalk."""
        start = len(sh.bm.verts)
        L, r = 0.1 * sc, 0.044 * sc
        prof = [(0.0, -L * 0.93), (r * 0.5, -L), (r * 0.85, -L * 0.88), (r, -L * 0.62), (r * 0.98, -L * 0.34),
                (r * 0.86, -L * 0.1), (r * 0.45, 0.0), (0.0, L * 0.02)]
        p = rng.uniform(0, TAU)
        lathe_grid(sh, prof, 10, rect, lambda s: 0.6 + 0.4 * s,
                   wobble=lambda th, s, p=p: (1 + 0.09 * math.cos(4 * th + p), -0.008 * sc * math.cos(4 * th + p) * max(0.0, 1 - s * 3)))
        for j in range(5):
            leaf(sh, p + TAU * j / 5, [(0.0, 0.0), (r * 0.35, 0.001), (r * 0.6, -0.006 * sc)], lambda s: 0.014 * sc * (1 - s) + 0.002,
                 1, 1, STEM, lambda s, a_: 0.8, cup=0.2, round_tip=0.0, base=(0, 0, L * 0.015))
        stalk(sh, [(0, 0, 0.0), (0, 0, 0.018 * sc), (0.008, 0, 0.032 * sc)], [0.0055 * sc, 0.0045 * sc, 0.0035 * sc], 4, STEM,
              lambda s: 0.75)
        moved(sh, start, top, Vector((D.x * tilt, D.y * tilt, 1.0)))

    name = staged("crop_peppers", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # young: a small upright bush of the same leaves on three short stems
        C = Vector((0, 0, 0.105))
        stems(sh, rng, 3, C, 0.02, [0.006, 0.005, 0.0035], STEM)
        bush(sh, rng, C, (0.05, 0.05, 0.06), 20, LEAF, 0.075, 0.042, 0.6, 0.84, el=(-0.2, 1.35))
    else:
        g = 1.0 if stage == "ripe" else 0.96
        C = Vector((0, 0, 0.245 * g))
        R = (0.085 * g, 0.085 * g, 0.125 * g)
        stems(sh, rng, 5, C, 0.05 * g, [0.011, 0.008, 0.005], STEM)
        bush(sh, rng, C, R, 56, LEAF, 0.095 * g, 0.054 * g, 0.6, 0.86, el=(-0.15, 1.35))
        if stage == "ripe":
            # five big glossy bells (9 cm: bigger than life) hanging round the bush's middle: three red, two yellow
            for i, rect in enumerate((RED, YELLOW, RED, YELLOW, RED)):
                a = TAU * i / 5 + 0.3 + rng.uniform(-0.15, 0.15)
                D = Vector((math.cos(a), math.sin(a), 0))
                top = C + D * (0.108 + 0.006 * (i % 2)) + UP * (-0.005 - 0.03 * (i % 2))
                pepper(top, D, rect, rng.uniform(0.98, 1.06), tilt=0.22)
        else:
            # growing: white star flowers nodding round the bush and three small glossy green peppers
            for i in range(9):
                a = TAU * i / 9 + 0.6 + rng.uniform(-0.15, 0.15)
                e = (0.55, 0.1, 0.9, 0.3, 0.65, 0.0, 0.4, 0.75, 0.2)[i]
                d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
                at = C + Vector((d.x * R[0], d.y * R[1], d.z * R[2])) * 1.25
                star(sh, rng, at, d + Vector((0, 0, -0.2)), FLOWER, length=0.028, width=0.02, lift=0.007, centre=YOUNG)
            for i in range(3):
                a = TAU * i / 3 + 1.1
                D = Vector((math.cos(a), math.sin(a), 0))
                pepper(C + D * 0.1 - UP * 0.015, D, YOUNG, 0.6, tilt=0.25)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Raspberries

def raspberries(stage="ripe"):
    """stage: "ripe" (crop_raspberries), "leafy" (crop_raspberries_leafy: young, short upright canes) or "bloom"
    (crop_raspberries_bloom: growing, white flowers and small green berries, no red)."""
    k.empty_scene()
    rng = random.Random(361)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: the leaf (three serrated leaflets on a short stalk; a quiet mid green, paler beneath its veins)
    paint_spray(img, 0, 0, 256, 512, [(128, 150, -0.95, 150, 100), (128, 150, 0.95, 150, 100), (128, 170, 0.0, 330, 150)],
                rgb("#2E5628"), rgb("#43723A"), rgb("#6E9A56"), rgb("#3A6632"), rgb("#56622E"), 363, teeth=9, tooth=0.16)
    # right, top to bottom: the ripe berry (bright red drupelets, pink shines), the green berry (pale green drupelets),
    # the flower (white petals, cream at their foot), the canes (red-brown)
    paint_dots(img, 256, 352, 256, 160, rgb("#FF4656"), rgb("#FFC4C4"), rgb("#A01428"), 364, per=7, rows=6,
               crown=rgb("#B0182A"))
    paint_dots(img, 256, 192, 256, 160, rgb("#9CC060"), rgb("#E4F4C0"), rgb("#5E7A34"), 366, per=7, rows=6)
    paint_band(img, 256, 96, 256, 96, rgb("#D8D2B0"), rgb("#FFFFF4"), 367, mottle=0.03, power=0.6)
    paint_band(img, 256, 0, 256, 96, rgb("#5A3A26"), rgb("#9A6A46"), 365, mottle=0.08, streaks=0.2)
    mat = shaded_material("raspberry_own", make_image("raspberry_pic", img), clip=True)
    SPRAY = (0.0, 0.0, 0.5, 1.0)
    BERRY, GREEN = (0.5, 0.6875, 1.0, 1.0), (0.5, 0.375, 1.0, 0.6875)
    FLOWER, CANE = (0.5, 0.1875, 1.0, 0.375), (0.5, 0.0, 1.0, 0.1875)

    def berry(at, sc, rect):
        """A hanging thimble of drupelets (its top at `at`): 3.8 cm long, bigger than life."""
        L, r = 0.038 * sc, 0.019 * sc
        lathe_grid(sh, [(0.0, -L), (r * 0.7, -L * 0.9), (r, -L * 0.55), (r * 0.9, -L * 0.15), (0.0, 0.0)], 5, rect,
                   lambda s: 0.66 + 0.34 * s, at=tuple(at))

    def cane(a, h, reach, nodes, lean=0.0):
        """One cane from near the foot, rising and arching out along azimuth a; its leaves alternate up it, pointing
        out. Returns its nodes (point, outward direction) for the fruit."""
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.025 + Vector((0, 0, -0.01))
        p1 = foot + D * reach * 0.2 + UP * h * 0.55
        p2 = foot + D * reach * 0.62 + UP * h * 0.95
        p3 = foot + D * reach + UP * h * (0.82 - lean)
        path = [foot, p1, p2, p3]
        stalk(sh, path, [0.008, 0.0065, 0.005, 0.003], 5, CANE, lambda s: 0.66 + 0.3 * s)
        out = []
        for j in range(nodes):
            t = 0.28 + 0.72 * j / max(1, nodes - 1)
            seg = t * 3
            i0 = min(2, int(seg))
            at = path[i0].lerp(path[i0 + 1], seg - i0)
            side = 1 if j % 2 else -1
            la = a + side * rng.uniform(0.9, 1.3)
            size = (0.11 if j < nodes - 1 else 0.095) * (0.9 + 0.2 * rng.random())
            leaf(sh, la, [(0.0, 0.0), (size * 0.5, size * 0.12), (size, -size * 0.08)],
                 lambda s, w=size * 0.92: w * (0.8 + 0.2 * math.sin(math.pi * min(1.0, 0.2 + s))), 2, 2, SPRAY,
                 lambda s, a_, f=0.62 + 0.24 * t: f * (0.9 + 0.1 * s) * (1 - 0.06 * a_), cup=0.22, flare=0.12,
                 round_tip=0.0, twist=rng.uniform(-0.4, 0.4), phase=j, base=tuple(at))
            out.append((at, D, la))
        return out

    name = staged("crop_raspberries", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # young: four short upright leafy canes
        for i in range(4):
            cane(TAU * i / 4 + rng.uniform(-0.3, 0.3), rng.uniform(0.25, 0.3), 0.06, 5, lean=-0.18)
    else:
        g = 1.0 if stage == "ripe" else 0.97
        spots = []
        for i in range(5):
            nodes = cane(TAU * i / 5 + rng.uniform(-0.25, 0.25), rng.uniform(0.55, 0.62) * g, 0.16 * g, 8)
            spots += [nodes[3], nodes[5], nodes[6]]
        for i, (at, D, la) in enumerate(spots):
            c = at + D * 0.02 + Vector((0, 0, -0.01))
            if stage == "ripe":
                # a hanging cluster of two or three big red berries
                for b in range(3 if i % 3 != 2 else 2):
                    ba = la + b * TAU / 3
                    off = Vector((0.017 * math.cos(ba), 0.017 * math.sin(ba), -0.012 * b))
                    berry(c + off, rng.uniform(0.92, 1.05), BERRY)
            elif i % 3 != 1:
                # two white flowers facing out and a small green berry
                for b in range(3):
                    ba = la + b * TAU / 3 + 0.5
                    o = c + Vector((0.024 * math.cos(ba), 0.024 * math.sin(ba), 0.004))
                    star(sh, rng, o, Vector((math.cos(ba), math.sin(ba), 0.7)), FLOWER, length=0.024, width=0.019,
                         lift=0.005, centre=GREEN)
                berry(c + Vector((0, 0, -0.01)), 0.6, GREEN)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2000, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Eggplant

def eggplant(stage="ripe"):
    """stage: "ripe" (crop_eggplant), "leafy" (crop_eggplant_leafy: young, a few big leaves) or "bloom"
    (crop_eggplant_bloom: growing, lilac flowers and small pale fruit, no purple fruit)."""
    k.empty_scene()
    rng = random.Random(741)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a big soft leaf, its edge in gentle waves (a quiet grey-green, a pale midrib)
    paint_spray(img, 0, 0, 256, 512, [(128, 50, 0.0, 450, 236)],
                rgb("#44604A"), rgb("#5E7C60"), rgb("#8EA88C"), rgb("#547256"), rgb("#4A663C"), 743, teeth=4, tooth=0.12)
    # right, top to bottom: the purple skin (glossy, a long bright shine), the young fruit (pale cream-green), the
    # stems and caps (green), the flower (lilac, paler to its tip)
    paint_gloss(img, 256, 256, 256, 256, rgb("#40185A"), rgb("#9A52CA"), rgb("#F8ECFF"), 744, at=0.55, length=0.3,
                width=0.05, power=0.9, strength=0.9)
    paint_gloss(img, 256, 128, 256, 128, rgb("#B8C890"), rgb("#EEF0CC"), rgb("#FFFFF4"), 745, strength=0.6)
    paint_band(img, 256, 48, 256, 80, rgb("#3A5E2A"), rgb("#6E9248"), 746, mottle=0.08, streaks=0.1)
    paint_band(img, 256, 0, 256, 48, rgb("#9474C8"), rgb("#D8C6F4"), 747, mottle=0.05, power=0.7)
    mat = shaded_material("eggplant_own", make_image("eggplant_pic", img), clip=True)
    LEAF, FRUIT, PALE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5)
    CAP, FLOWER = (0.5, 0.09375, 1.0, 0.25), (0.5, 0.0, 1.0, 0.09375)

    def fruit(top, D, rect, L, r, tilt):
        """A long glossy teardrop hanging from `top` (its fat end down, tilted out by `tilt`), on a green cap."""
        start = len(sh.bm.verts)
        prof = [(0.0, -L), (r * 0.55, -L * 0.985), (r * 0.88, -L * 0.92), (r, -L * 0.78), (r * 0.94, -L * 0.58),
                (r * 0.76, -L * 0.38), (r * 0.55, -L * 0.2), (r * 0.42, -L * 0.06), (0.0, 0.0)]
        lathe_grid(sh, prof, 8, rect, lambda s: 0.62 + 0.38 * s)
        for j in range(5):
            leaf(sh, TAU * j / 5 + 0.3, [(0.0, 0.0), (r * 0.45, -0.002), (r * 0.8, -L * 0.14)],
                 lambda s, w=r * 0.75: 0.002 + (w - 0.002) * (1 - s) ** 0.8 * min(1.0, 0.4 + s * 4), 1, 2, CAP,
                 lambda s, a_: 0.78, cup=0.3, round_tip=0.0, base=(0, 0, 0.002))
        stalk(sh, [(0, 0, 0.0), (0, 0, 0.02), (-0.01, 0, 0.04)], [0.006, 0.005, 0.004], 4, CAP, lambda s: 0.75)
        s_, c_ = math.sin(tilt), math.cos(tilt)
        moved(sh, start, top, Vector((-D.x * s_, -D.y * s_, c_)))

    name = staged("crop_eggplant", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # young: a few of the same big leaves on a short stem
        C = Vector((0, 0, 0.1))
        stems(sh, rng, 2, C, 0.015, [0.007, 0.006, 0.004], CAP)
        bush(sh, rng, C, (0.04, 0.04, 0.04), 9, LEAF, 0.13, 0.11, 0.62, 0.84, el=(-0.2, 0.9), droop=0.22, nv=3)
    else:
        g = 1.0 if stage == "ripe" else 0.96
        C = Vector((0, 0, 0.26 * g))
        R = (0.11 * g, 0.11 * g, 0.13 * g)
        stems(sh, rng, 5, C, 0.05 * g, [0.012, 0.009, 0.006], CAP)
        bush(sh, rng, C, R, 30, LEAF, 0.165 * g, 0.12 * g, 0.6, 0.84, el=(-0.25, 1.25), droop=0.18, nv=3)
        if stage == "ripe":
            # four big glossy purple eggplants (17 cm: bigger than life) hanging out past the leaves' edge
            for i in range(4):
                a = TAU * i / 4 + 0.4 + rng.uniform(-0.2, 0.2)
                D = Vector((math.cos(a), math.sin(a), 0))
                top = C + D * 0.15 + UP * rng.uniform(-0.01, 0.02)
                fruit(top, D, FRUIT, 0.17 * rng.uniform(0.95, 1.05), 0.044, 0.5)
        else:
            # growing: nodding lilac star flowers round the bush and three small pale fruit
            for i in range(5):  # (five: the growing look at most the ripe one's triangles)
                a = TAU * i / 5 + 0.2 + rng.uniform(-0.2, 0.2)
                e = (0.5, 0.15, 0.75, 0.3, 0.6)[i]
                d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
                at = C + Vector((d.x * R[0], d.y * R[1], d.z * R[2])) * 1.2
                star(sh, rng, at, d + Vector((0, 0, -0.25)), FLOWER, length=0.034, width=0.024, lift=0.009, centre=PALE)
            for i in range(3):
                a = TAU * i / 3 + 1.3
                D = Vector((math.cos(a), math.sin(a), 0))
                fruit(C + D * 0.13, D, PALE, 0.065, 0.02, 0.4)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2000, smooth_angle=60, keep_origin=True)


for crop in (peppers, raspberries, eggplant):
    crop()
    crop("leafy")
    crop("bloom")
