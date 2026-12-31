"""The farm's grade 6 ground crops: tea, bamboo shoots and artichoke (the farm rework's stage 3d:
docs/design/GARDEN_FARM_REWORK_PRD.md R9, GARDEN_FARM_REWORK_TASKS.md "Stage 3d"). A Model Script: see docs/BLENDER.md.
Each crop in its three looks (R9: each stage its own silhouette, only ripe showing the produce's colour), remade from
farm_crops_10.py's tea, bamboo and artichoke:

  crop_tea               ripe: a neat clipped bush, wide and flat-topped (about 0.4 m), of small glossy dark leaves,
                         with big bright fresh-green tips (a bud and two leaves) standing all over its flat top, the
                         brightest part. (Not the blueberries or peppers: a flat table of dark leaves, the bright fringe.)
  crop_tea_leafy         young: a low open shrub, a few thin woody stems with small dark leaves, about 0.24 m.
  crop_tea_bloom         growing: a rounder unclipped bush with white flowers (yellow hearts) and round green buds on
                         its sides, no bright tips, about 0.36 m.
  crop_bamboo            ripe: four slim jointed green canes (about 0.5 m) at the back, airy fans of narrow leaves
                         hanging near their tops, and three fat pointed cream-yellow shoots standing at their feet
                         (bigger than life, the brightest part). (Not the sugar cane's gold canes, nor the ginger's
                         leafy canes and golden hand: bare jointed canes, tall cones on the soil.)
  crop_bamboo_leafy      young: a few dark sheathed shoot tips poking up, small leaf flags at their points, about 0.13 m.
  crop_bamboo_bloom      growing: the slim jointed canes and their leaf fans, no shoots, about 0.5 m.
  crop_artichoke         ripe: a fountain of silvery deep-cut leaves and three stout stems, each a big globe head of
                         green scales tipped purple (bigger than life, the brightest part), about 0.5 m.
                         (Not the cabbage or lettuce: the silver cut leaves, the heads held high on stems.)
  crop_artichoke_leafy   young: a low rosette of silvery fern-cut leaves, about 0.13 m.
  crop_artichoke_bloom   growing: the leaf fountain and one tall stem with a small tight green bud, no purple, about 0.47 m.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name and picture in all
three looks (tea_own, bamboo_own, artichoke_own: the game shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g67_ground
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
FRONT = Vector((0.0, -1.0, 0.0))  # (towards the farm's camera)


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=1.0):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.6


def lance(w):
    """A bamboo leaf: a short narrow foot, widest a third along, a long fine point."""
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, s ** 0.75)) ** 0.8


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def on_profile(prof, t):
    """The point a fraction t along a lathe profile ((r, z) points, by length) and its outward normal (nr, nz)."""
    segs = [math.hypot(prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]) for i in range(len(prof) - 1)]
    x = min(max(t, 0.0), 1.0) * sum(segs)
    for i, L in enumerate(segs):
        if x <= L or i == len(segs) - 1:
            f = x / L if L else 0.0
            (r0, z0), (r1, z1) = prof[i], prof[i + 1]
            dr, dz = (r1 - r0) / (L or 1), (z1 - z0) / (L or 1)
            return r0 + (r1 - r0) * f, z0 + (z1 - z0) * f, dz, -dr
        x -= L


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Painting

def paint_rings(img, x0, y0, w, h, lo, hi, ring, seed, rings=5, width=0.08, mottle=0.1, slant=0.12):
    """A ringed skin (a shoot's sheaths): lo to hi along it, soft darker rings round it (u round, v along)."""
    paint_band(img, x0, y0, w, h, lo, hi, seed, mottle=mottle, streaks=0.06)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    t = v * rings + slant * np.sin(u * TAU + seed)
    d = np.abs(t - np.round(t))
    r = smooth(width, width * 0.3, d) * smooth(0.02, 0.12, v) * smooth(0.98, 0.85, v)
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    img[y0:y0 + h, x0:x0 + w, :3] = blk * (1 - 0.7 * r[..., None]) + ring[None, None, :] * (0.7 * r[..., None])


def paint_flower(img, x0, y0, w, h, heart, petal, shade, seed):
    """A tea flower spun on a lathe (u round, v from its middle out): a yellow heart of stamens, white petals with a
    soft cream shade at their foot."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    f = smooth(0.3, 0.42, v)
    col = heart[None, None, :] * (1 - f[..., None]) + petal[None, None, :] * f[..., None]
    st = smooth(0.25, 0.0, np.abs(np.sin(u * math.pi * 14))) * smooth(0.12, 0.2, v) * smooth(0.38, 0.3, v)
    col = col * (1 - 0.4 * st[..., None]) + rgb("#B88A1E")[None, None, :] * (0.4 * st[..., None])
    sh = smooth(0.42, 0.6, v) * smooth(0.9, 0.6, v) * 0.25
    col = col * (1 - sh[..., None]) + shade[None, None, :] * sh[..., None]
    col = col * (0.97 + 0.05 * n[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_scales(img, x0, y0, w, h, base, body, tip, edge, seed, per=8, rows=6, tip_at=0.62, alpha=False):
    """Overlapping pointed scales (an artichoke head's bracts), u round, v up; each scale 1.6 rows long, its pointed
    tip lying over the foot of the scales above. alpha: one scale alone, cut out (a loose bract)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    n = noise((h, w), seed, w * 0.3)
    if alpha:
        u = (xx + 0.5) / w - 0.5
        t = (yy + 0.5) / h
        cands = [(u, t)]
    else:
        U = (xx + 0.5) / w * per
        V = (yy + 0.5) / h * rows
        r = np.floor(V)
        cands = []
        for back in (1, 0):  # (the scale from the row below lies on top: tested first)
            rr = r - back
            sh = (rr % 2) * 0.5
            fu = (U + sh) - np.floor(U + sh) - 0.5
            cands.append((fu, (V - rr) / 1.6))
    L = 1.0 if alpha else 1.0

    def half(t):
        return 0.5 * np.clip((1 - t) / 0.5, 0, 1) ** 0.75

    col = np.zeros((h, w, 3), np.float32)
    done = np.zeros((h, w), bool)
    a_out = np.zeros((h, w), np.float32)
    for fu, t in cands:
        hw = half(t) * L
        inside = (np.abs(fu) < hw) & (t >= 0) & (t <= 1) & ~done
        g = smooth(0.0, 0.55, t)
        c = base[None, None, :] * (1 - g[..., None]) + body[None, None, :] * g[..., None]
        p = smooth(tip_at - 0.1, tip_at + 0.25, t)
        c = c * (1 - p[..., None]) + tip[None, None, :] * p[..., None]
        e = smooth(0.7, 1.0, np.abs(fu) / np.maximum(hw, 1e-4))
        c = c * (1 - 0.65 * e[..., None]) + edge[None, None, :] * (0.65 * e[..., None])
        hl = smooth(0.25, 0.0, np.abs(fu + 0.12)) * smooth(0.2, 0.45, t) * smooth(0.75, 0.5, t) * 0.25
        c = c + hl[..., None] * 0.6
        col = np.where(inside[..., None], c, col)
        a_out = np.where(inside, 1.0, a_out)
        done |= inside
    col = np.where(done[..., None], col, edge[None, None, :])
    col = col * (0.94 + 0.1 * n[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = a_out if alpha else 1.0


def paint_tea():
    """Left: the mature leaf (glossy dark greens, a quiet range). Right: the bright fresh-green tip leaf (the brightest),
    the flower (white, a yellow heart), the round bud (green-white), the bush's dark inside, the woody stems."""
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#285A2C"), rgb("#427E3C"), rgb("#5E9650"), rgb("#306634"), 1053,
               veins=5, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.06)
    paint_leaf(img, 256, 0, 128, 256, rgb("#8CC444"), rgb("#C8EE78"), rgb("#E4F8B0"), rgb("#A2D458"), 1054,
               veins=3, vein_slope=0.9, rib=0.06, rim_w=0.05, vein_w=0.012, mottle=0.05)
    paint_flower(img, 384, 0, 128, 128, rgb("#F4C83A"), rgb("#FBF8EE"), rgb("#E2DCC0"), 1056)
    paint_band(img, 384, 128, 128, 128, rgb("#6E9450"), rgb("#DCE8C4"), 1057, mottle=0.05, power=0.8)
    paint_scales(img, 256, 256, 128, 256, rgb("#1A4222"), rgb("#356E34"), rgb("#3C7638"), rgb("#163A1E"), 1055,
                 per=14, rows=14, tip_at=0.9)
    paint_band(img, 384, 256, 128, 256, rgb("#3E3226"), rgb("#6A5A46"), 1058, mottle=0.08, streaks=0.3)
    return img


def paint_bamboo():
    """Left: the narrow bamboo leaf (mid greens, a quiet range). Right: the cane (green, fine streaks), the shoot
    (cream-yellow, ringed with its sheaths: the brightest), the young tip's sheath (dark speckled brown-green)."""
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A6E2E"), rgb("#6A9C46"), rgb("#88B464"), rgb("#467C34"), 1063,
               veins=0, rib=0.05, rim_w=0.03, mottle=0.05)
    paint_band(img, 256, 0, 128, 512, rgb("#4A7A2E"), rgb("#86B050"), 1064, mottle=0.05, streaks=0.18)
    paint_rings(img, 384, 256, 128, 256, rgb("#D8B060"), rgb("#FFF2B8"), rgb("#B88E48"), 1065, rings=5, width=0.07,
                slant=0.18)
    paint_band(img, 384, 0, 128, 256, rgb("#3E3C24"), rgb("#6E6A3C"), 1066, mottle=0.2, streaks=0.3)
    rng = np.random.default_rng(1067)
    yy, xx = np.mgrid[0:256, 0:128].astype(np.float32)
    for _ in range(40):  # (the sheath's dark speckles)
        cx, cy = rng.uniform(0, 128), rng.uniform(0, 256)
        d = smooth(5.0, 2.0, np.hypot(xx - cx, (yy - cy) * 0.6)) * 0.6
        img[0:256, 384:512, :3] = img[0:256, 384:512, :3] * (1 - d[..., None]) + rgb("#241E12") * d[..., None]
    return img


def paint_artichoke():
    """Left: the silvery fern-cut leaf (grey-greens, a quiet range, silver rims). Right: the head's scales (fresh green
    tipped purple: the brightest), a loose bract, the young bud's scales (duller green, no purple), the stout stem."""
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4A6654"), rgb("#6E8C78"), rgb("#9EB4A4"), rgb("#88A090"), 1073,
               veins=6, vein_slope=1.0, rib=0.08, rim_w=0.05, vein_w=0.014, mottle=0.06, frill=9, cut=0.66)
    paint_scales(img, 256, 256, 256, 256, rgb("#4E7A36"), rgb("#86B45A"), rgb("#6E4A86"), rgb("#2E4A22"), 1074,
                 per=9, rows=6, tip_at=0.7)
    paint_scales(img, 256, 128, 128, 128, rgb("#7EAE4E"), rgb("#C6E888"), rgb("#9A48B8"), rgb("#4A6A32"), 1075,
                 tip_at=0.44, alpha=True)
    paint_scales(img, 384, 128, 128, 128, rgb("#4E7438"), rgb("#86AA60"), rgb("#9CBC74"), rgb("#34502A"), 1076,
                 per=6, rows=5, tip_at=0.75)
    paint_band(img, 256, 0, 256, 128, rgb("#55745A"), rgb("#86A488"), 1077, mottle=0.05, streaks=0.25)
    return img


# ---------------------------------------------------------------------------
# Tea

def tea(stage="ripe"):
    """stage: "ripe" (crop_tea), "leafy" (crop_tea_leafy: young, a low open shrub) or "bloom" (crop_tea_bloom: growing,
    a rounder bush with white flowers, no bright tips)."""
    k.empty_scene()
    rng = random.Random(1051)
    mat = shaded_material("tea_own", make_image("tea_pic", paint_tea()), clip=True)
    LEAF, TIP, FLOWER, BUD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.5), (0.75, 0.0, 1.0, 0.25), (0.75, 0.25, 1.0, 0.5)
    CORE, WOOD = (0.5, 0.5, 0.75, 1.0), (0.75, 0.5, 1.0, 1.0)
    name = staged("crop_tea", stage)
    sh = Sheet(name)

    def tea_leaf(at, az, L, alpha, i, lo=0.55, hi=0.95):
        ca, sa = math.cos(alpha), math.sin(alpha)
        leaf(sh, az, [(0.0, 0.0), (L * 0.5 * ca, L * 0.5 * sa + L * 0.06), (L * ca, L * sa)], oval(L * 0.48), 2, 2, LEAF,
             shade_leaf(lo, hi), cup=0.25, flare=0.1, round_tip=0.5, twist=rng.uniform(-0.4, 0.4), phase=i,
             base=tuple(at))

    if stage == "leafy":
        # young: five thin woody stems splaying out of one foot, small dark leaves along their upper parts
        for i in range(5):
            a = TAU * i / 5 + 0.4 + rng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            H = (0.2, 0.15, 0.18, 0.13, 0.16)[i]
            tip = D * H * 0.55 + UP * H
            mid = D * H * 0.2 + UP * H * 0.55
            stalk(sh, [Vector((0, 0, -0.01)), mid, tip], [0.006, 0.0045, 0.003], 4, WOOD, lambda s: 0.7 + 0.3 * s)
            for j in range(7):
                t = 0.35 + 0.65 * j / 6
                at = (Vector((0, 0, -0.01)).lerp(mid, t * 2) if t < 0.5 else mid.lerp(tip, (t - 0.5) * 2))
                az = a + (1.2 if j % 2 else -1.2) + rng.uniform(-0.3, 0.3)
                tea_leaf(at, az, rng.uniform(0.05, 0.06), rng.uniform(0.15, 0.45), i * 7 + j)
            tea_leaf(tip, a, 0.05, 0.9, i, lo=0.6)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    if ripe:
        # (the clipped hedge: wide, its top cut flat)
        prof = [(0.03, 0.04), (0.17, 0.04), (0.222, 0.1), (0.232, 0.25), (0.226, 0.318), (0.19, 0.342), (0.0, 0.35)]
    else:
        # (unclipped: a rounder, narrower dome)
        prof = [(0.03, 0.05), (0.12, 0.06), (0.185, 0.14), (0.195, 0.23), (0.16, 0.3), (0.08, 0.335), (0.0, 0.34)]
    for a in (0.3, 2.4, 4.5):
        D = Vector((math.cos(a), math.sin(a), 0))
        stalk(sh, [Vector((0, 0, -0.01)), D * 0.05 + UP * 0.07], [0.01, 0.007], 4, WOOD, lambda s: 0.6 + 0.3 * s)
    lathe_grid(sh, prof, 12, CORE, lambda s: 0.7 + 0.3 * s)
    # (small dark leaves all over it: out and a little up on the sides, lying flat on the clipped top)
    nleaf = 110 if ripe else 80
    for i in range(nleaf):
        t = 0.08 + 0.92 * ((i + 0.5) / nleaf) ** 0.85
        r, z, nr, nz = on_profile(prof, t)
        th = i * 2.39996 + rng.uniform(-0.1, 0.1)
        D = Vector((math.cos(th), math.sin(th), 0))
        at = D * (r - 0.012) + UP * (z - 0.008)
        alpha = max(-0.5, min(0.5, math.asin(max(-1, min(1, nz))) * 0.5 + 0.1)) + rng.uniform(-0.1, 0.1)
        if ripe and nz > 0.8:
            alpha = rng.uniform(0.0, 0.12)
        tea_leaf(at, th + rng.uniform(-0.3, 0.3), rng.uniform(0.06, 0.07), alpha, i, lo=0.62 + 0.2 * max(0, nz))
    if ripe:
        # the bright fresh tips, bigger than life, standing all over the flat top: a rolled bud and two leaves
        for i in range(24):
            a = i * 2.39996
            r = 0.2 * math.sqrt((i + 0.6) / 24)
            at = Vector((r * math.cos(a), r * math.sin(a), 0.345 if r < 0.15 else 0.33))
            leaf(sh, a, [(0.0, 0.0), (0.006, 0.03), (0.012, 0.062)], strap(0.016), 1, 2, TIP, shade_leaf(0.8, 1.0),
                 cup=0.8, round_tip=0.0, base=tuple(at))
            for j in range(2):
                az = a + rng.uniform(0.6, 1.0) + j * math.pi
                L = rng.uniform(0.048, 0.056)
                leaf(sh, az, [(0.0, 0.0), (L * 0.45, L * 0.4), (L, L * 0.55)], oval(L * 0.55), 2, 2, TIP,
                     shade_leaf(0.78, 1.0), cup=0.3, flare=0.08, round_tip=0.5, twist=rng.uniform(-0.3, 0.3), phase=i + j,
                     base=tuple(at + UP * 0.005))
    else:
        # growing: white flowers with yellow hearts and round green buds dotted over the sides, facing out
        for i in range(12):
            t = 0.35 + 0.6 * ((i * 0.618) % 1.0)
            r, z, nr, nz = on_profile(prof, t)
            th = -math.pi / 2 + (i - 6) * 0.42 + rng.uniform(-0.15, 0.15)
            D = Vector((math.cos(th), math.sin(th), 0))
            at = D * (r + 0.02) + UP * (z + 0.01)
            start = len(sh.bm.verts)
            lathe_grid(sh, [(0.004, 0.0), (0.017, 0.006), (0.032, 0.006)], 10, FLOWER, lambda s: 0.85 + 0.15 * s,
                       wobble=lambda th_, s: (1 + 0.16 * math.cos(5 * th_) * s, 0.0))
            moved(sh, start, at, (D * nr + UP * (nz + 0.4)).normalized())
        for i in range(6):
            t = 0.3 + 0.65 * ((i * 0.382 + 0.2) % 1.0)
            r, z, nr, nz = on_profile(prof, t)
            th = -math.pi / 2 + (i - 2.5) * 0.8 + 0.2
            D = Vector((math.cos(th), math.sin(th), 0))
            c = D * (r + 0.015) + UP * (z + 0.008)
            q = 0.013
            lathe_grid(sh, [(0.0, -q), (q * 0.9, -q * 0.4), (q * 0.85, q * 0.4), (0.0, q * 1.1)], 5, BUD,
                       lambda s: 0.7 + 0.3 * s, at=tuple(c))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Bamboo shoots

def bamboo(stage="ripe"):
    """stage: "ripe" (crop_bamboo), "leafy" (crop_bamboo_leafy: young, a few dark shoot tips poking up) or "bloom"
    (crop_bamboo_bloom: growing, the slim jointed canes, no shoots)."""
    k.empty_scene()
    rng = random.Random(1061)
    mat = shaded_material("bamboo_own", make_image("bamboo_pic", paint_bamboo()), clip=True)
    LEAF, CANE, SHOOT, SHEATH = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 1.0), (0.75, 0.5, 1.0, 1.0), (0.75, 0.0, 1.0, 0.5)
    name = staged("crop_bamboo", stage)
    sh = Sheet(name)

    def shoot(x, y, H, r, rect, shade, wob=0.05):
        prof = [(r * 0.9, -0.01), (r, H * 0.14), (r * 0.93, H * 0.34), (r * 0.74, H * 0.56), (r * 0.45, H * 0.77),
                (r * 0.14, H * 0.94), (0.0, H)]
        lathe_grid(sh, prof, 9, rect, shade, at=(x, y, 0.0),
                   wobble=lambda th, s: (1 + wob * math.sin(th * 2 + s * 5), 0.0))

    def flags(top, a, L, n=2):
        for j in range(n):
            az = a + j * math.pi + rng.uniform(-0.3, 0.3)
            leaf(sh, az, [(0.0, 0.0), (L * 0.35, L * 0.5), (L, L * 0.6)], lance(L * 0.22), 2, 2, LEAF,
                 shade_leaf(0.6, 0.92), cup=0.3, round_tip=0.0, phase=j, base=tuple(top))

    if stage == "leafy":
        # young: four dark sheathed tips poking up out of the soil, a small leaf flag at each point
        for i, (x, y, H, r) in enumerate([(-0.04, 0.02, 0.11, 0.021), (0.05, 0.03, 0.08, 0.018), (0.0, -0.06, 0.09, 0.02),
                                          (-0.08, -0.05, 0.06, 0.016)]):
            shoot(x, y, H, r, SHEATH, lambda s: 0.6 + 0.4 * s, wob=0.04)
            flags(Vector((x, y, H * 0.92)), rng.uniform(0, TAU), 0.045 + H * 0.2)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    canes = [(-0.04, 0.06, 0.5), (0.04, 0.08, 0.47), (0.0, 0.13, 0.43), (-0.075, 0.12, 0.38)]
    if not ripe:
        canes = [(x, y - 0.04, h) for x, y, h in canes]
    for i, (x, y, h) in enumerate(canes):
        foot = Vector((x, y, -0.01))
        lean = Vector((x * 0.7, (y - 0.05) * 0.4, 0))
        N = 5
        pts, radii, nodes = [foot], [0.0115], []
        for kk in range(1, N + 1):
            z = h * kk / N
            pts.append(foot + lean * (z / h) + UP * z)
            radii.append(0.013 if kk < N else 0.006)
            nodes.append(len(pts) - 1)
            if kk < N:
                pts.append(foot + lean * ((z + 0.008) / h) + UP * (z + 0.008))
                radii.append(0.0105 - 0.0006 * kk)
        n = len(pts)
        node_s = {round(j / (n - 1), 4) for j in nodes[:-1]}
        stalk(sh, pts, radii, 5, CANE, lambda s: 0.55 if round(s, 4) in node_s else 0.72 + 0.28 * s)
        # (airy fans of narrow leaves hanging from twigs at the upper joints, and a little tuft at the top)
        for kk, t in enumerate((0.6, 0.8)):
            at = foot + lean * t + UP * (h * t)
            side = math.atan2(lean.y + 0.001, lean.x) + (1.3 if (kk + i) % 2 else -1.3) + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(side), math.sin(side), 0))
            end = at + D * 0.035 + UP * 0.03
            stalk(sh, [at, end], [0.003, 0.0022], 3, CANE, lambda s: 0.7)
            for j in range(4):
                az = side + (j - 1.5) * 0.55 + rng.uniform(-0.15, 0.15)
                L = rng.uniform(0.088, 0.1)
                leaf(sh, az, [(0.0, 0.0), (L * 0.4, L * 0.06), (L * 0.75, -L * 0.15), (L, -L * 0.4)], lance(0.022), 2, 3,
                     LEAF, shade_leaf(0.58, 0.95), cup=0.2, round_tip=0.0, twist=rng.uniform(-0.4, 0.4), phase=j,
                     base=tuple(end))
        top = pts[-1]
        for j in range(3):
            az = j * TAU / 3 + i
            L = 0.08
            leaf(sh, az, [(0.0, 0.0), (L * 0.4, L * 0.25), (L, L * 0.05)], lance(0.018), 2, 3, LEAF,
                 shade_leaf(0.6, 0.95), cup=0.2, round_tip=0.0, phase=j, base=tuple(top))
    if ripe:
        # the shoots: fat pointed cream-yellow cones standing on the soil at the canes' feet, bigger than life
        for x, y, H, r in ((0.0, -0.085, 0.2, 0.05), (-0.105, -0.05, 0.155, 0.042), (0.1, -0.06, 0.135, 0.04)):
            shoot(x, y, H, r, SHOOT, lambda s: 0.8 + 0.2 * s)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Artichoke

def artichoke(stage="ripe"):
    """stage: "ripe" (crop_artichoke), "leafy" (crop_artichoke_leafy: young, a low silvery rosette) or "bloom"
    (crop_artichoke_bloom: growing, one tall stem with a small tight green bud)."""
    k.empty_scene()
    rng = random.Random(1071)
    mat = shaded_material("artichoke_own", make_image("artichoke_pic", paint_artichoke()), clip=True)
    LEAF, HEAD, BRACT, BUD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5)
    STEM = (0.5, 0.0, 1.0, 0.25)
    name = staged("crop_artichoke", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    nl = 8 if young else 10
    for i in range(nl):
        a = TAU * i / nl + rng.uniform(-0.2, 0.2)
        if young:
            L = rng.uniform(0.15, 0.18)
            path = [(0.0, 0.0), (L * 0.35, L * 0.45), (L * 0.7, L * 0.5), (L, L * 0.3)]
        else:
            L = rng.uniform(0.23, 0.27)
            path = [(0.0, 0.0), (L * 0.3, L * 0.5), (L * 0.65, L * 0.45), (L, L * 0.05)]
        leaf(sh, a, path, lobed(L * 0.45), 4, 5, LEAF, shade_leaf(0.5, 0.88), cup=0.25, flare=0.12, ruffle=0.006,
             waves=3.0, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, 0.005))
    if young:
        finish(name, sh, mat, 2000)
        return

    def stem(foot, top, r):
        mid = foot.lerp(top, 0.5) + Vector((rng.uniform(-0.01, 0.01), rng.uniform(-0.01, 0.01), 0))
        stalk(sh, [foot, mid, top], [r, r * 0.9, r * 0.8], 6, STEM, lambda s: 0.65 + 0.35 * s)
        for j in range(2):  # (two small cut leaves up the stem)
            at = foot.lerp(top, 0.3 + 0.25 * j)
            Ls = 0.08 - 0.02 * j
            leaf(sh, rng.uniform(0, TAU), [(0.0, 0.0), (Ls * 0.4, Ls * 0.4), (Ls, Ls * 0.3)], lobed(Ls * 0.4), 2, 2, LEAF,
                 shade_leaf(0.6, 0.95), cup=0.3, round_tip=0.2, base=tuple(at))

    if stage == "bloom":
        # growing: one tall stem with a small tight green bud
        top = Vector((0.01, -0.01, 0.42))
        stem(Vector((0, 0, 0.0)), top, 0.011)
        q = 0.028
        lathe_grid(sh, [(0.0, -q * 0.9), (q * 0.7, -q * 0.7), (q, -q * 0.1), (q * 0.85, q * 0.6), (q * 0.4, q * 1.15),
                        (0.0, q * 1.35)], 8, BUD, lambda s: 0.75 + 0.25 * s, at=tuple(top + UP * q * 0.8))
        finish(name, sh, mat, 2000)
        return

    # ripe: three stout stems, each a big globe head of overlapping pointed bracts in rings, green tipped purple,
    # opening outward at the foot and closing over the top
    for i, (x, y, h, r) in enumerate(((0.0, -0.05, 0.39, 0.072), (-0.1, 0.05, 0.43, 0.062), (0.11, 0.03, 0.35, 0.062))):
        top = Vector((x, y, h))
        stem(Vector((x * 0.3, y * 0.3, 0.0)), top - UP * r * 0.6, 0.014)
        prof = [(0.0, -r * 0.7), (r * 0.6, -r * 0.5), (r * 0.78, 0.0), (r * 0.62, r * 0.55), (0.0, r * 0.95)]
        lathe_grid(sh, prof, 8, HEAD, lambda s: 0.6 + 0.4 * s, at=tuple(top))
        for ring, (zf, lean, Lf, rf) in enumerate(((-0.55, 0.95, 0.85, 0.55), (-0.2, 0.62, 0.85, 0.72),
                                                   (0.18, 0.38, 0.75, 0.66), (0.5, 0.18, 0.58, 0.42))):
            for j in range(7):
                az = TAU * (j + 0.5 * (ring % 2)) / 7 + i * 0.4
                L = r * Lf
                sl, cl = math.sin(lean), math.cos(lean)
                leaf(sh, az, [(0.0, 0.0), (L * 0.5 * sl, L * 0.5 * cl), (L * sl * 0.85, L * cl)],
                     lambda s, L=L: L * 0.95 * (1 - s) ** 0.5 + 0.002, 2, 2, BRACT,
                     lambda s, a, g=ring: (0.72 + 0.06 * g) + 0.22 * s, cup=0.45, round_tip=0.0, phase=j,
                     base=tuple(top + Vector((math.cos(az), math.sin(az), 0)) * r * rf + UP * r * zf))
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    tea(st)
for st in ("ripe", "leafy", "bloom"):
    bamboo(st)
for st in ("ripe", "leafy", "bloom"):
    artichoke(st)
