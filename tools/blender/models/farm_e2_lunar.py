"""Lunar New Year's two event plants, the mandarins and the plum blossom, remade with their growing stages (the farm
rework's stage 3e2: docs/design/GARDEN_FARM_REWORK_TASKS.md T3e2.1). A Model Script: see docs/BLENDER.md. Each crop
three models: the ripe one, its "leafy" look (young: leaves or bare twigs, no flowers or fruit) and its "bloom" look
(growing: its flowers or buds, never the ripe produce's colour). Event plants stay a little festive from the start:
the mandarin tree wears a red New Year ribbon tied round its trunk in every stage.

Each told apart by its outline first, already as young:
  - the mandarins a neat clipped ball (a potted New Year mandarin's) on a short bare trunk with the red bow, the ball
    studded evenly all over with big orange fruit: not the cherries' taller crown with red pairs hanging under it, the
    avocado's or pomelos' looser crowns with a few big fruit hanging low, the lychee's low wide dome sitting near the
    ground, the moon cake blossom's blue starry crown, the peaches' open vase or the lantern tree's spreading crown;
  - the plum blossom a tall upright V of bare, dark, zigzagging twigs ending in upright whips, blossom pressed along
    them: not the cherry blossom's low flat umbrella of pink puffs, nor the peaches' leafy open vase (the plum is bare,
    taller than wide, see-through between its twigs), nor any grade's leafy crown.
The foot at the soil (z = 0): the farm draws its shared mound under them. Made with crop_kit.py's helpers (as
farm_crops_event.py's, which built these crops before).

  crop_mandarins             a little mandarin tree (about 0.58 m, 0.38 m across): a short trunk with a red ribbon bow,
                             a round clipped crown of small glossy dark leaves over a dark leafy ball (never
                             see-through), big glossy orange mandarins all over it, a few with a leaf still on (the
                             brightest part).
  crop_mandarins_leafy       young: a small glossy sapling, its crown already a ball, the red bow on its stem.
  crop_mandarins_bloom       growing: the round crown sprinkled with small white scented flowers (never orange).
  crop_plum_blossom          a little plum tree (about 0.59 m, 0.45 m across): a short crooked trunk forking into three
                             dark limbs in an upright V, zigzag side twigs ending in upright whips, no leaves; pink and
                             white five-petalled blossom pressed along the twigs, deep pink buds at their tips (the
                             brightest part).
  crop_plum_blossom_leafy    young: a small crooked fork of bare twigs with tiny green leaf buds at their nodes.
  crop_plum_blossom_bloom    growing: the full V of twigs with tight green-tinged buds along them (never pink).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  mandarin_own       the mandarin's leaves, leafy ball, fruit, flowers, bark and ribbon
  plum_blossom_own   the plum's bark, blossom, buds and leaf buds

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e2_lunar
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


def loop_shape(w):
    """A ribbon bow's loop: wide and round at its end."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.1 + s * 0.8)) ** 0.5


def tail_shape(w):
    """A ribbon's tail: an even strip."""
    return lambda s: w * (1.0 - 0.15 * s)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (painted flowers, see-through outside them) at c, facing n."""
    n = Vector(n).normalized()
    a = (Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))).cross(n).normalized()
    b = n.cross(a)
    a, b = a * math.cos(spin) + b * math.sin(spin), b * math.cos(spin) - a * math.sin(spin)
    h = size / 2
    u0, v0, u1, v1 = rect
    pts = [[c - a * h - b * h, c + a * h - b * h], [c - a * h + b * h, c + a * h + b * h]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    g = (shade, shade, shade)
    sh.grid(pts, uvs, [[g, g], [g, g]])


def leaf_at(sh, rng, rect, a, at, L, el, w, shape, lo, nv=2, cup=0.26, droop=0.0):
    """A leaf from `at` towards azimuth a at elevation el (radians), its tip dropping by droop (of its length)."""
    ce, se = math.cos(el), math.sin(el)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ce, L * (0.5 * se + 0.04)), (L * ce, L * (se - droop))], shape(w), 2, nv, rect,
         leaf_shade(lo), cup=cup, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=rng.uniform(0, 6),
         base=tuple(at))


# ---------------------------------------------------------------------------
# Painters

def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16):
    """A glossy skin: dark below, lighter above, one bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    sh = smooth(size, size * 0.15, np.sqrt((u - at[0]) ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - 0.8 * sh[..., None]) + spec[None, None, :] * (0.8 * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_pitted(img, x0, y0, w, h, seed, per=14, rows=10, depth=0.1):
    """A citrus peel's fine pits pressed into a painted skin (u round, v along)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = smooth(0.22, 0.05, np.sqrt(fu ** 2 + fv ** 2)) * (0.7 + 0.6 * noise((h, w), seed, w * 0.2))
    img[y0:y0 + h, x0:x0 + w, :3] *= (1 - depth * d)[..., None]


def paint_clump(img, x0, y0, w, h, dark, mid, light, seed, strokes=70):
    """A crown's leafy body: deep mottled green with leaf-shaped lighter strokes (seen only between the leaves)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    n = noise((h, w), seed, w * 0.25)
    col = dark[None, None, :] * (1 - n[..., None]) + mid[None, None, :] * n[..., None]
    for _ in range(strokes):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        ang = rng.uniform(0, math.pi)
        L, W = rng.uniform(0.08, 0.14) * w, rng.uniform(0.025, 0.045) * w
        dx = (xx - cx + w / 2) % w - w / 2
        dy = yy - cy
        p = dx * math.cos(ang) + dy * math.sin(ang)
        q = -dx * math.sin(ang) + dy * math.cos(ang)
        m = smooth(1.0, 0.75, np.sqrt((p / L) ** 2 + (q / W) ** 2)) * rng.uniform(0.35, 0.7)
        col = col * (1 - m[..., None]) + light[None, None, :] * m[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_flowers(img, x0, y0, w, h, spots, petal_out, petal_in, eye, stamen, seed, petals=5, round_petals=0.55):
    """Five-petal flowers on a see-through card: spots are (cx, cy, R, turn) in the cell's 0..1 square."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.3)
    for cx, cy, R, turn in spots:
        dx = (xx + 0.5) / w - cx
        dy = (yy + 0.5) / h - cy
        r = np.sqrt(dx ** 2 + dy ** 2) / R
        th = np.arctan2(dy, dx) + turn
        edge = 0.5 + 0.5 * np.abs(np.cos(petals / 2 * th)) ** round_petals
        inside = r < edge
        t = np.clip(r / edge, 0, 1)
        c = petal_in[None, None, :] * (1 - t[..., None]) ** 1.5 + petal_out[None, None, :] * (1 - (1 - t[..., None]) ** 1.5)
        c = c * (0.95 + 0.08 * n[..., None])
        notch = smooth(0.25, 0.0, np.abs(np.cos(petals / 2 * th))) * smooth(0.2, 0.5, r)
        c = c * (1 - 0.14 * notch[..., None])
        e = smooth(0.2, 0.1, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        sa = np.cos(th * 11) * 0.5 + 0.5
        st = smooth(0.07, 0.0, np.abs(r - 0.32)) * smooth(0.55, 0.9, sa)
        c = c * (1 - st[..., None]) + stamen[None, None, :] * st[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


# ---------------------------------------------------------------------------
# Mandarins: a neat clipped ball on a short trunk, a red ribbon bow

MD_LEAF, MD_BARK, MD_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
MD_FLOWER, MD_FLOWERS = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5)
MD_FRUIT, MD_RIBBON = (0.5, 0.5, 1.0, 0.875), (0.5, 0.875, 1.0, 1.0)


def mandarin_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a small glossy leaf (deep green in a narrow range, a soft sheen near its tip)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E4C24"), rgb("#3C7238"), rgb("#4E7E46"), rgb("#2A5A2C"), 7103,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05)
    paint_band(img, 256, 0, 128, 128, rgb("#4E3A2C"), rgb("#76604A"), 7105, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#143416"), rgb("#224826"), rgb("#3C6A3A"), 7106, strokes=140)
    # (the flowers: small waxy white five-petal flowers, a yellow eye; a cluster of four, one of five)
    wf = (rgb("#F4F2E8"), rgb("#FFFFFF"), rgb("#D8D070"), rgb("#F2DA5A"))
    paint_flowers(img, 256, 128, 128, 128, [(0.3, 0.32, 0.2, 0.2), (0.7, 0.34, 0.19, 1.0), (0.32, 0.72, 0.18, 1.7),
                                             (0.72, 0.74, 0.19, 0.6)], *wf, 7107, round_petals=0.9)
    paint_flowers(img, 384, 128, 128, 128, [(0.5, 0.5, 0.2, 0.3), (0.2, 0.24, 0.16, 0.9), (0.8, 0.26, 0.16, 1.4),
                                             (0.22, 0.78, 0.16, 2.1), (0.78, 0.78, 0.16, 0.5)], *wf, 7108,
                  round_petals=0.9)
    # (the fruit: a bright glossy orange, finely pitted peel)
    paint_shine(img, 256, 256, 256, 192, rgb("#F47E14"), rgb("#FFB43C"), rgb("#FFF4D8"), 7104, at=(0.32, 0.66),
                size=0.2)
    paint_pitted(img, 256, 256, 256, 192, 7109)
    # (the ribbon: a festive red, a thin gold edge along both sides)
    paint_band(img, 256, 448, 256, 64, rgb("#B8141E"), rgb("#E8343A"), 7110, mottle=0.05)
    yy, xx = np.mgrid[0:64, 0:256].astype(np.float32)
    g = smooth(0.08, 0.02, np.minimum((xx + 0.5) / 256, 1 - (xx + 0.5) / 256))
    img[448:512, 256:512, :3] = img[448:512, 256:512, :3] * (1 - g[..., None]) + rgb("#F2C24A")[None, None, :] * g[..., None]
    return shaded_material("mandarin_own", make_image("mandarin_pic", img), clip=True)


def mandarins(stage="ripe"):
    """stage: "ripe" (crop_mandarins), "leafy" (young: a small round sapling) or "bloom" (growing: the round crown
    sprinkled with white flowers)."""
    k.empty_scene()
    rng = random.Random(7101)
    mat = mandarin_material()
    name = staged("crop_mandarins", stage)
    sh = Sheet(name)
    bark = lambda s: 0.66 + 0.34 * s  # noqa: E731
    leafy = stage == "leafy"
    sc = 0.58 if leafy else (1.0 if stage == "ripe" else 0.97)
    c = Vector((0, 0, 0.4 * sc))  # (the ball's middle)
    R = 0.145 * sc  # (the dark leafy ball's radius: leaves reach out past it to a clipped round outline)
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.006, 0.002, 0.14 * sc)), c],
          [0.019 * sc + 0.004, 0.015 * sc + 0.003, 0.011 * sc + 0.003], 6, MD_BARK, bark)
    # (the red New Year ribbon tied round the trunk, its bow and two tails at the front)
    zr = 0.13 * sc
    tr = 0.016 * sc + 0.004
    stalk(sh, [Vector((0.006, 0.002, zr - 0.012 * sc)), Vector((0.006, 0.002, zr + 0.012 * sc))], [tr, tr], 8,
          MD_RIBBON, lambda s: 0.9)
    knot = Vector((0.006, -tr - 0.002, zr))
    fwd = -math.pi / 2
    rib = lambda s, a: 0.82 + 0.18 * s  # noqa: E731
    for side in (-1, 1):
        a = fwd + side * 1.15
        L = 0.05 * sc + 0.01
        leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.3), (L, L * 0.12)], loop_shape(0.034 * sc + 0.008), 2, 2, MD_RIBBON,
             rib, cup=0.35, base=tuple(knot))
        L = 0.07 * sc + 0.012
        leaf(sh, fwd + side * 0.45, [(0.0, 0.0), (L * 0.25, -L * 0.5), (L * 0.35, -L)], tail_shape(0.016 * sc + 0.004),
             2, 2, MD_RIBBON, rib, cup=0.1, twist=side * 0.4, base=tuple(knot))
    # (the dark leafy ball, never see-through)
    ball(sh, MD_BODY, c, R, sides=9, rows=5, shade=lambda s: 0.6 + 0.4 * s,
         wobble=lambda th, s: (1 + 0.04 * math.sin(5 * th + 2 * s), 0.0))
    # small glossy leaves all over the ball, lying over it like shingles, tips out and down (a clipped, even round
    # outline)
    n = 36 if leafy else 72
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + rng.uniform(-0.1, 0.1)
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        at = c + D * R * rng.uniform(0.86, 0.98)
        L = rng.uniform(0.056, 0.066) * (0.62 if leafy else 1.0)
        el = math.asin(max(-1.0, min(1.0, z))) - 0.95
        leaf_at(sh, rng, MD_LEAF, a, at, L, el, 0.033 * (0.75 if leafy else 1), oval, 0.62 + 0.12 * max(0.0, z),
                droop=0.06)
    if stage == "ripe":
        # big glossy orange mandarins studded evenly all over the ball (more round its front and top), a few with a leaf
        for i in range(12):
            z = 0.7 - 1.3 * (i + 0.5) / 12
            r = math.sqrt(max(0.0, 1 - z * z))
            a = i * 2.39996 + 0.5
            D = Vector((r * math.cos(a), r * math.sin(a), z))
            at = c + D * (R * 1.12)
            ball(sh, MD_FRUIT, at, 0.036, sides=7, rows=4, squash=0.84, shade=lambda s: 0.74 + 0.26 * s)
            if i % 3 == 1:
                leaf_at(sh, rng, MD_LEAF, a + 0.6, at + UP * 0.028, 0.05, 0.25, 0.03, oval, 0.66, droop=0.05)
    elif stage == "bloom":
        # small white flowers sprinkled all over the crown, lying on its surface
        for i in range(30):
            z = 0.92 - 1.6 * (i + 0.5) / 30
            r = math.sqrt(max(0.0, 1 - z * z))
            a = i * 2.39996 + 0.9
            D = Vector((r * math.cos(a), r * math.sin(a), z))
            card(sh, MD_FLOWERS if i % 2 else MD_FLOWER, c + D * (R * 1.2), D, rng.uniform(0.05, 0.058),
                 rng.uniform(0, TAU))
    finish(name, sh, mat, 1264)


# ---------------------------------------------------------------------------
# Plum blossom: an upright V of bare dark zigzag twigs, blossom pressed along them

PB_BARK, PB_BUD, PB_LBUD = (0.0, 0.0, 0.5, 0.25), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
PB_PINK, PB_PINK2 = (0.0, 0.25, 0.25, 0.5), (0.25, 0.25, 0.5, 0.5)
PB_WHITE, PB_WHITE2 = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5)
PB_PBUD = (0.0, 0.5, 0.5, 0.75)


def plum_material():
    img = np.zeros((512, 512, 4), np.float32)
    # (the bark: dark plum-brown, streaked)
    paint_band(img, 0, 0, 256, 128, rgb("#2A1E1C"), rgb("#4A3630"), 7202, mottle=0.1, streaks=0.35)
    # (the growing buds: tight, green-tinged, a pale green-cream tip: never pink)
    paint_shine(img, 256, 0, 128, 128, rgb("#5E8A34"), rgb("#C2D88A"), rgb("#F0F4D8"), 7205, at=(0.4, 0.7), size=0.2)
    # (the young leaf buds: a tiny fresh-green leaf)
    paint_leaf(img, 384, 0, 128, 128, rgb("#5E9236"), rgb("#94C258"), rgb("#A2CA6A"), rgb("#6A9C40"), 7206,
               veins=3, vein_slope=0.8, rib=0.06, rim_w=0.05, vein_w=0.012, mottle=0.05)
    # (the blossom: five round petals, a deep rose eye, gold-tipped stamens; two pink clusters, two white)
    pk = (rgb("#F07CAA"), rgb("#FFD4E4"), rgb("#A8204A"), rgb("#FFE27A"))
    wt = (rgb("#FFF4F6"), rgb("#FFFFFF"), rgb("#C8506E"), rgb("#FFE27A"))
    s1 = [(0.32, 0.34, 0.24, 0.2), (0.7, 0.62, 0.25, 1.1), (0.28, 0.76, 0.17, 0.6)]
    s2 = [(0.5, 0.5, 0.27, 0.5), (0.2, 0.2, 0.15, 1.3), (0.8, 0.82, 0.15, 2.0)]
    paint_flowers(img, 0, 128, 128, 128, s1, *pk, 7203, round_petals=0.9)
    paint_flowers(img, 128, 128, 128, 128, s2, *pk, 7207, round_petals=0.9)
    paint_flowers(img, 256, 128, 128, 128, s2, *wt, 7204, round_petals=0.9)
    paint_flowers(img, 384, 128, 128, 128, s1, *wt, 7208, round_petals=0.9)
    # (the ripe's closed buds: a deep glossy pink)
    paint_shine(img, 0, 256, 256, 128, rgb("#C83C6C"), rgb("#F88AB0"), rgb("#FFE4EE"), 7209, at=(0.4, 0.7), size=0.2)
    return shaded_material("plum_blossom_own", make_image("plum_blossom_pic", img), clip=True)


def zigzag(start, d, L, segs, kink, rng):
    """A crooked twig from start along d: each segment turned to alternate sides (a plum's angular nodes)."""
    side = d.cross(UP)
    side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
    pts, p = [Vector(start)], Vector(start)
    for i in range(segs):
        sign = 1 if i % 2 == 0 else -1
        dd = (d + side * sign * kink + Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 0))).normalized()
        p = p + dd * (L / segs)
        pts.append(p)
    return pts


def along(pts, t):
    """The point t (0..1) of the way along a polyline, and its direction there."""
    x = t * (len(pts) - 1)
    i = min(int(x), len(pts) - 2)
    return pts[i].lerp(pts[i + 1], x - i), (pts[i + 1] - pts[i]).normalized()


def plum_blossom(stage="ripe"):
    """stage: "ripe" (crop_plum_blossom), "leafy" (young: a small fork of bare twigs, tiny leaf buds) or "bloom"
    (growing: the full V of twigs with tight green buds)."""
    k.empty_scene()
    rng = random.Random(7201)
    mat = plum_material()
    name = staged("crop_plum_blossom", stage)
    sh = Sheet(name)
    bark = lambda s: 0.62 + 0.38 * s  # noqa: E731
    leafy = stage == "leafy"
    sc = 0.6 if leafy else (1.0 if stage == "ripe" else 0.97)
    fork = Vector((0.008, 0.0, 0.12 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((-0.012, 0.006, 0.06 * sc)), fork],
          [0.022 * sc + 0.003, 0.019 * sc + 0.003, 0.016 * sc + 0.003], 6, PB_BARK, bark)
    twigs = []  # (polyline, how far along the blossom starts)
    nlimb = 3
    for i in range(nlimb):
        a = TAU * i / nlimb - math.pi / 2 + 0.35 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        lean = 0.5 + rng.uniform(-0.06, 0.06)
        d = (D * math.sin(lean) + UP * math.cos(lean)).normalized()
        L = (0.44 + rng.uniform(-0.03, 0.03)) * sc
        limb = zigzag(fork, d, L, 4, 0.32, rng)
        # (the limb's tip whips straight up)
        limb.append(limb[-1] + (UP * 0.07 + D * 0.01) * sc)
        stalk(sh, limb, [0.013 * sc + 0.002, 0.011 * sc + 0.002, 0.008 * sc + 0.0015, 0.006 * sc + 0.001,
                         0.004 * sc + 0.001, 0.002], 5, PB_BARK, bark)
        twigs.append((limb, 0.3))
        # side twigs from its nodes, more upright than the limb, to alternate sides, ending in upright whips
        T = Vector((-D.y, D.x, 0))
        nodes = (2,) if leafy else (1, 2, 3)
        for j in nodes:
            side = 1 if (i + j) % 2 else -1
            d2 = (UP * 1.0 + D * 0.45 + T * side * 0.7).normalized()
            L2 = (0.2 - 0.03 * j + rng.uniform(-0.02, 0.02)) * sc
            tw = zigzag(limb[j], d2, L2, 3, 0.4, rng)
            tw.append(tw[-1] + UP * 0.045 * sc)
            stalk(sh, tw, [0.006 * sc + 0.001, 0.0045 * sc + 0.001, 0.0035 * sc + 0.001, 0.0025, 0.0015], 4, PB_BARK,
                  bark)
            twigs.append((tw, 0.1))
    if leafy:
        # tiny fresh-green leaf buds at the twigs' nodes and tips, in pairs
        for tw, _ in twigs:
            for t in (0.4, 0.7, 1.0):
                at, dr = along(tw, t)
                base_a = math.atan2(dr.y, dr.x) if abs(dr.z) < 0.98 else rng.uniform(0, TAU)
                for side in (-1, 1):
                    leaf_at(sh, rng, PB_LBUD, base_a + side * 1.4 + rng.uniform(-0.3, 0.3), at, 0.028, 0.7, 0.015,
                            oval, 0.72, cup=0.35)
    elif stage == "bloom":
        # tight green-tinged buds pressed along the twigs (never pink)
        for tw, t0 in twigs:
            m = 6 if len(tw) > 5 else 3
            for q in range(m):
                t = t0 + (1 - t0) * (q + 0.5) / m
                at, dr = along(tw, t)
                off = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.3, 0.6)))
                off = (off - dr * off.dot(dr)).normalized()
                ball(sh, PB_BUD, at + off * 0.008, 0.012, sides=5, rows=3, squash=1.25,
                     shade=lambda s: 0.7 + 0.3 * s)
    else:
        # pink and white blossom pressed along the twigs (cards of two or three flowers, facing out), deep pink buds
        # at their tips
        cells = (PB_PINK, PB_WHITE, PB_PINK2, PB_WHITE2)
        nc = 0
        for tw, t0 in twigs:
            m = 12 if len(tw) > 5 else 7
            for q in range(m):
                t = t0 + (0.9 - t0) * (q + 0.5) / m
                at, dr = along(tw, t)
                off = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.2, 0.8)))
                off = (off - dr * off.dot(dr)).normalized()
                card(sh, cells[nc % 4], at + off * 0.012, (off + UP * 0.35).normalized(), rng.uniform(0.062, 0.072),
                     rng.uniform(0, TAU))
                if q % 2:
                    card(sh, cells[(nc + 1) % 4], at - off * 0.01, (UP * 0.35 - off).normalized(),
                         rng.uniform(0.055, 0.065), rng.uniform(0, TAU))
                nc += 1
            for t in (0.97, 0.62, 0.38):
                at, dr = along(tw, t)
                off = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), 0.3))
                off = (off - dr * off.dot(dr)).normalized()
                ball(sh, PB_PBUD, at + (dr * 0.006 if t > 0.9 else off * 0.01), 0.011, sides=5, rows=3, squash=1.2,
                     shade=lambda s: 0.72 + 0.28 * s)
    finish(name, sh, mat, 1500)


for st in ("ripe", "leafy", "bloom"):
    mandarins(st)
    plum_blossom(st)
