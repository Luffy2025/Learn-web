"""The farm's coffee, olives and cherry blossom, remade with their growing stages (the farm rework's stage 3d: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and branches, no flowers or fruit) and its "bloom" look (growing: its flowers or buds, never the ripe
colour). Three little trees, each told apart by its outline first, already as young: the coffee two stacked narrow tiers
on a thin stem (a waist between them), the olive a twisted twin trunk under a two-lobed spiky silvery crown, the cherry
blossom a low flat umbrella on a short dark trunk (never the plum blossom's upright V of twigs, the cherries' lollipop,
the mango's drooping umbrella, the peach's open vase, the avocado's rounded crown, the figs' or pomegranate's branches, sheet 2's
mandarins' or moon cake blossom's round leafy balls).
Grade 7's crops have no soil of their own: the farm draws its shared mound under them; the foot at the soil (z = 0).
Made with crop_kit.py's helpers (as farm_crops_11.py's, which built these crops before).

  crop_coffee                a coffee shrub (about 0.63 m, 0.4 m across): a thin stem carrying two stacked narrow
                             tiers (the lower wider, a waist of bare stem between), glossy dark leaves in pairs along
                             level branches round a dark leafy body, clusters of big glossy red coffee cherries (bigger
                             than life, the brightest part) along the branches, a few still green.
  crop_coffee_leafy          young: a thin stem with two small stacked tiers of leaf pairs (two tiers already).
  crop_coffee_bloom          growing: the two tiers, white star flowers in clusters along the branches (never red).
  crop_olives                a young olive tree (about 0.6 m, 0.48 m across): two trunks twisted round each other,
                             parting under a broad two-lobed crown of narrow silvery leaves sticking out (a spiky
                             outline), big dark purple olives with a bright shine (and a few green) round its rim.
  crop_olives_leafy          young: two thin twisted stems, two small loose sprays of silvery leaves (two lobes already).
  crop_olives_bloom          growing: the silvery tree with sprays of tiny cream flowers all over (never purple).
  crop_cherry_blossom        a little cherry tree in full blossom (about 0.51 m, 0.42 m across): a short dark trunk, its
                             branches spreading out level into a wide flat umbrella of pale-pink pompoms of blossom, a
                             few petals on the mound.
  crop_cherry_blossom_leafy  young: the same spreading umbrella of bare dark branches and twigs, smaller.
  crop_cherry_blossom_bloom  growing: the umbrella of branches with tight green-tinged buds in clusters (never pink).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  coffee_own          the coffee's leaves, leafy body, cherries (red and green), white flowers and bark
  olive_own           the olive's leaves, leafy body, olives (purple and green), cream flowers and bark
  cherry_blossom_own  the blossom, the green-tinged buds and the bark (no see-through parts, as before)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g67_trees_b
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
    """A narrow leaf (the olive's): nearly even along, a fine point."""
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.4 * (1.05 - 0.35 * s)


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


def around(c, R, z, a):
    return c + Vector((R * math.cos(a), R * math.sin(a), z))


# ---------------------------------------------------------------------------
# Painters

def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16, strength=0.8):
    """A glossy skin: dark below, lighter above, one bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    sh = smooth(size, size * 0.15, np.sqrt((u - at[0]) ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - strength * sh[..., None]) + spec[None, None, :] * (strength * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42, tip=None):
    """Round lumps packed close (blossom, buds): u round, v along; tip: a colour the top fades to."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    b = base[None, None, :] * (0.88 + 0.24 * n[..., None])
    if tip is not None:
        t = smooth(0.45, 1.0, (yy + 0.5) / h)[..., None]
        b = b * (1 - t) + tip[None, None, :] * t
    body = smooth(size + 0.08, size - 0.04, d)
    col = rim[None, None, :] * (1 - body[..., None]) + b * body[..., None]
    hi = smooth(0.2, 0.03, np.sqrt((fu + 0.12) ** 2 + (fv - 0.14) ** 2)) * body
    col = col * (1 - 0.6 * hi[..., None]) + dot[None, None, :] * (0.6 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_clump(img, x0, y0, w, h, dark, mid, light, seed):
    """A crown's leafy body: deep mottled colour with leaf-shaped lighter strokes (seen only between the leaves)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    n = noise((h, w), seed, w * 0.25)
    col = dark[None, None, :] * (1 - n[..., None]) + mid[None, None, :] * n[..., None]
    for _ in range(70):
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


def paint_flowers(img, x0, y0, w, h, spots, petal_out, petal_in, eye, seed, petals=5, sharp=0.55, inner=0.42):
    """Flowers on a see-through card: spots are (cx, cy, R, turn) in the cell's 0..1 square; sharp: the petals'
    narrowness (bigger: a star), inner: how far in between petals the edge dips."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.3)
    for cx, cy, R, turn in spots:
        dx = (xx + 0.5) / w - cx
        dy = (yy + 0.5) / h - cy
        r = np.sqrt(dx ** 2 + dy ** 2) / R
        th = np.arctan2(dy, dx) + turn
        edge = inner + (1 - inner) * np.abs(np.cos(petals / 2 * th)) ** sharp
        inside = r < edge
        t = np.clip(r / edge, 0, 1)
        c = petal_in[None, None, :] * (1 - t[..., None]) ** 1.5 + petal_out[None, None, :] * (1 - (1 - t[..., None]) ** 1.5)
        c = c * (0.94 + 0.1 * n[..., None])
        notch = smooth(0.25, 0.0, np.abs(np.cos(petals / 2 * th))) * smooth(0.2, 0.5, r)
        c = c * (1 - 0.15 * notch[..., None])
        e = smooth(0.2, 0.1, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


# ---------------------------------------------------------------------------
# Coffee: two stacked narrow tiers on a thin stem

F_LEAF, F_RED, F_GREEN = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
F_BARK, F_BODY, F_FLOWER, F_FLOWERS = (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25), (0.5, 0.25, 0.75, 0.5), \
    (0.75, 0.25, 1.0, 0.5)


def coffee_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a long glossy dark leaf (deep green in a narrow range, so the cherries are the brightest part)
    paint_leaf(img, 0, 0, 256, 512, rgb("#22482A"), rgb("#3A6A36"), rgb("#5E8A50"), rgb("#28522C"), 1103,
               veins=7, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_shine(img, 256, 256, 256, 128, rgb("#B01C22"), rgb("#F2402E"), rgb("#FFE6D8"), 1104, at=(0.35, 0.7), size=0.2)
    paint_shine(img, 256, 384, 256, 128, rgb("#6A9032"), rgb("#A6C456"), rgb("#ECF6C8"), 1105, at=(0.35, 0.7), size=0.2)
    paint_band(img, 256, 0, 128, 128, rgb("#5A4434"), rgb("#86684E"), 1106, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#142E18"), rgb("#1E4020"), rgb("#3A6232"), 1107)
    # (the blossom: one white star flower; a cluster of three)
    white = (rgb("#FCFCF6"), rgb("#EEF0E0"), rgb("#E6D890"))
    paint_flowers(img, 256, 128, 128, 128, [(0.5, 0.5, 0.48, 0.3)], *white, 1108, sharp=2.5, inner=0.2)
    paint_flowers(img, 384, 128, 128, 128, [(0.3, 0.64, 0.3, 0.1), (0.7, 0.62, 0.29, 0.9), (0.48, 0.28, 0.27, 0.5)],
                  *white, 1109, sharp=2.5, inner=0.2)
    return shaded_material("coffee_own", make_image("coffee_pic", img), clip=True)


def coffee_tier(sh, rng, stage, c, R, H, nb, a0, L, nodes):
    """One tier: a flat dark leafy body round the stem at c (radius R, half-height H), nb level branches out of it
    with glossy leaves in pairs; nodes: where along each branch its leaf pairs sit. Returns the nodes' places."""
    ball(sh, F_BODY, c, R * 0.66, sides=8, rows=4, squash=H / (R * 0.66), shade=lambda s: 0.62 + 0.38 * s)
    spots = []
    for i in range(nb):
        a = a0 + TAU * i / nb + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        base = c + UP * (H * rng.uniform(-0.35, 0.35))
        tip = base + D * (R * 0.92) - UP * (R * 0.12)
        stalk(sh, [base, base.lerp(tip, 0.5) + UP * 0.006, tip], [0.004, 0.003, 0.002], 3, F_BARK, lambda s: 0.75)
        for t in nodes:
            at = base.lerp(tip, t)
            for side in (-1, 1):
                leaf_at(sh, rng, F_LEAF, a + side * rng.uniform(0.85, 1.15), at, L * rng.uniform(0.9, 1.05),
                        rng.uniform(0.0, 0.25), L * 0.36, oval, 0.62, droop=0.16)
            spots.append((at, D))
        leaf_at(sh, rng, F_LEAF, a, tip, L * 0.9, 0.05, L * 0.34, oval, 0.66, droop=0.12)
    return spots


def coffee(stage="ripe"):
    """stage: "ripe" (crop_coffee), "leafy" (young: two small tiers of leaf pairs) or "bloom" (growing: white star
    flowers along the branches)."""
    k.empty_scene()
    rng = random.Random(1101)
    mat = coffee_material()
    name = staged("crop_coffee", stage)
    sh = Sheet(name)
    bark = lambda s: 0.7 + 0.3 * s  # noqa: E731

    if stage == "leafy":
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0.003, 0, 0.18)), Vector((0, 0, 0.36))], [0.008, 0.007, 0.005], 4,
              F_BARK, bark)
        coffee_tier(sh, rng, stage, Vector((0, 0, 0.15)), 0.1, 0.035, 6, 0.2, 0.07, (0.5,))
        coffee_tier(sh, rng, stage, Vector((0, 0, 0.29)), 0.07, 0.03, 5, 0.6, 0.06, (0.55,))
        for j in range(3):
            leaf_at(sh, rng, F_LEAF, TAU * j / 3, Vector((0, 0, 0.35)), 0.055, 1.1, 0.02, oval, 0.68)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.95
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.3 * sc)), Vector((0, 0, 0.56 * sc))], [0.013, 0.01, 0.006], 5,
          F_BARK, bark)
    lower = coffee_tier(sh, rng, stage, Vector((0, 0, 0.21 * sc)), 0.145 * sc, 0.07 * sc, 8, 0.1, 0.074 * sc,
                        (0.3, 0.6, 0.9))
    upper = coffee_tier(sh, rng, stage, Vector((0, 0, 0.45 * sc)), 0.1 * sc, 0.06 * sc, 6, 0.45, 0.066 * sc,
                        (0.4, 0.8))
    for j in range(3):
        leaf_at(sh, rng, F_LEAF, TAU * j / 3 + 0.3, Vector((0, 0, 0.55 * sc)), 0.07, 1.15, 0.026, oval, 0.68)
    if ripe:
        # clusters of big glossy coffee cherries tight on the branches by the leaf pairs, on their top and outer side
        spots = [s for i, s in enumerate(lower) if i % 3 == 1] + [s for i, s in enumerate(upper) if i % 2 == 1]
        for j, (at, D) in enumerate(spots):
            T = Vector((-D.y, D.x, 0))
            for b in range(3):
                off = D * 0.012 + T * (0.017 * (b - 1)) + UP * (0.012 if b != 1 else 0.026)
                rect = F_GREEN if (j * 3 + b) % 7 == 3 else F_RED
                ball(sh, rect, at + off, 0.019, sides=5, rows=3, squash=0.92, shade=lambda s: 0.62 + 0.38 * s)
    else:
        # white star flowers in little clusters at each leaf pair, facing out and up
        for j, (at, D) in enumerate(lower + upper):
            T = Vector((-D.y, D.x, 0))
            out = (D * 0.7 + UP * 0.75 + T * rng.uniform(-0.3, 0.3)).normalized()
            size = rng.uniform(0.066, 0.074)
            card(sh, F_FLOWERS if j % 2 else F_FLOWER, at + out * 0.012 + UP * 0.006, out, size, rng.uniform(0, TAU))
            card(sh, F_FLOWER if j % 2 else F_FLOWERS, at + UP * 0.012, (T + UP * 0.4).normalized(), size * 0.85,
                 rng.uniform(0, TAU))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Olives: a twisted twin trunk, a two-lobed spiky silvery crown

O_LEAF, O_PURPLE, O_GREEN = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
O_BARK, O_BODY, O_FLOWERS = (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5)


def olive_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a narrow silvery leaf (grey-green in a narrow range, never white)
    paint_leaf(img, 0, 0, 256, 512, rgb("#5C6E5C"), rgb("#8C9E88"), rgb("#A6B6A0"), rgb("#687A66"), 1183,
               veins=1, vein_slope=0.0, rib=0.08, rim_w=0.03, vein_w=0.015, mottle=0.06)
    paint_shine(img, 256, 256, 256, 128, rgb("#3A1C48"), rgb("#7E4A90"), rgb("#FAF0FF"), 1184, at=(0.35, 0.7),
                size=0.24, strength=0.9)
    paint_shine(img, 256, 384, 256, 128, rgb("#6E7E2C"), rgb("#A8B84A"), rgb("#F2F6CC"), 1185, at=(0.35, 0.7), size=0.2)
    paint_band(img, 256, 0, 256, 128, rgb("#5E5040"), rgb("#948470"), 1186, mottle=0.2, streaks=0.5)
    paint_clump(img, 256, 128, 128, 128, rgb("#3E4C3E"), rgb("#56665A"), rgb("#7C8C78"), 1187)
    # (sprays of tiny four-petal cream flowers)
    rs = np.random.default_rng(1188)
    spots = [(rs.uniform(0.18, 0.82), rs.uniform(0.18, 0.82), rs.uniform(0.11, 0.15), rs.uniform(0, 3)) for _ in range(9)]
    paint_flowers(img, 384, 128, 128, 128, spots, rgb("#F4ECC4"), rgb("#FFF8E0"), rgb("#D8C060"), 1189, petals=4,
                  sharp=0.6, inner=0.5)
    return shaded_material("olive_own", make_image("olive_pic", img), clip=True)


def olive_trunk(sh, rng, top, h, r0, turns=1.2):
    """Two strands winding round each other up to h, then parting: returns the two tops."""
    tops = []
    for ph, side in ((0.0, -1), (math.pi, 1)):
        pts = []
        n = 7
        for i in range(n + 1):
            t = i / n
            tw = r0 * 1.1 * (1 - 0.3 * t)
            x = math.cos(ph + t * TAU * turns) * tw + side * top * smooth(0.6, 1.0, t)
            y = math.sin(ph + t * TAU * turns) * tw
            pts.append(Vector((x, y, -0.02 + (h + 0.02) * t)))
        stalk(sh, pts, [r0 * (1 - 0.35 * i / n) for i in range(n + 1)], 5, O_BARK, lambda s: 0.6 + 0.4 * s)
        tops.append(pts[-1])
    return tops


def olive_lobe(sh, rng, c, R, n, L, w, lo):
    """A loose silvery crown lobe: a grey-green body, many short narrow leaves all over it, every way (a feathery
    outline)."""
    ball(sh, O_BODY, c, R * 0.76, sides=9, rows=5, squash=0.78, shade=lambda s: 0.6 + 0.4 * s,
         wobble=lambda th, s: (1 + 0.12 * math.sin(4 * th + c.x * 40) * math.sin(math.pi * s) ** 0.5
                               + 0.06 * math.sin(7 * th + 2 * s), 0.0))
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        rr = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + rng.uniform(-0.2, 0.2)
        at = c + Vector((rr * math.cos(a), rr * math.sin(a), z * 0.78)) * (R * rng.uniform(0.66, 0.86))
        el = math.asin(z) * 0.5 + rng.uniform(-0.2, 0.5)
        leaf_at(sh, rng, O_LEAF, a + rng.uniform(-0.7, 0.7), at, L * rng.uniform(0.85, 1.15), el, w, strap,
                lo + 0.08 * (z + 1) / 2, cup=0.25, droop=0.22)


def olives(stage="ripe"):
    """stage: "ripe" (crop_olives), "leafy" (young: two thin twisted stems, two small sprays) or "bloom" (growing:
    sprays of tiny cream flowers all over the silvery crown)."""
    k.empty_scene()
    rng = random.Random(1181)
    mat = olive_material()
    name = staged("crop_olives", stage)
    sh = Sheet(name)

    if stage == "leafy":
        tops = olive_trunk(sh, rng, 0.04, 0.22, 0.008, turns=1.0)
        for j, t in enumerate(tops):
            c = t + Vector((0.025 * (1 if j else -1), 0, 0.06 + 0.02 * j))
            stalk(sh, [t, c], [0.005, 0.003], 4, O_BARK, lambda s: 0.7)
            olive_lobe(sh, rng, c, 0.06, 32, 0.052, 0.016, 0.62)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.96
    tops = olive_trunk(sh, rng, 0.07 * sc, 0.3 * sc, 0.016, turns=1.25)
    lobes = []
    for j, (t, dx, dy, dz, R) in enumerate(zip(tops, (-0.088, 0.096), (0.036, -0.04), (0.13, 0.16), (0.11, 0.115))):
        c = Vector((dx, dy, 0)) * sc + Vector((0, 0, t.z + dz * sc))
        stalk(sh, [t, t.lerp(c, 0.5) + Vector((0, 0, 0.01)), c], [0.011, 0.008, 0.005], 4, O_BARK, lambda s: 0.7)
        olive_lobe(sh, rng, c, R * sc, 62, 0.062 * sc, 0.019, 0.6)
        lobes.append((c, R * sc))
    if ripe:
        # big dark olives (a bright shine on each), a few green, hanging round both lobes' rims, more at the front
        for j, (c, R) in enumerate(lobes):
            for i in range(7):
                a = -math.pi / 2 + (i - 3) * 0.66 + (0.3 if j else -0.3) + rng.uniform(-0.1, 0.1)
                at = around(c, R * 0.86, -R * 0.3 + 0.03 * math.sin(i * 1.9), a)
                rect = O_GREEN if i % 4 == 2 else O_PURPLE
                ball(sh, rect, at, 0.023, sides=6, rows=4, squash=1.3, shade=lambda s: 0.62 + 0.38 * s)
    else:
        # sprays of tiny cream flowers all over the crown, facing out
        for j, (c, R) in enumerate(lobes):
            for i in range(14):
                z = 0.9 - 1.5 * (i + 0.5) / 14
                rr = math.sqrt(max(0.0, 1 - z * z))
                a = i * 2.39996 + j
                D = Vector((rr * math.cos(a), rr * math.sin(a), z))
                card(sh, O_FLOWERS, c + D * R * 0.95, D, rng.uniform(0.06, 0.07), rng.uniform(0, TAU))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Cherry blossom: a low flat umbrella on a short dark trunk

B_BLOSSOM, B_BARK, B_BUD = (0.0, 0.0, 1.0, 0.5), (0.0, 0.5, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)


def blossom_material():
    img = np.zeros((512, 512, 4), np.float32)
    paint_dots(img, 0, 0, 512, 256, rgb("#F2B8CC"), rgb("#FFE4EE"), rgb("#E08AA8"), 1153, per=14, rows=8, size=0.42)
    paint_band(img, 0, 256, 256, 256, rgb("#3A2A26"), rgb("#5A443C"), 1154, mottle=0.1, streaks=0.35)
    # (the green part: tight green-tinged buds, a soft green with a cream top)
    paint_dots(img, 256, 256, 256, 256, rgb("#A2B878"), rgb("#E4ECC4"), rgb("#6E8A4C"), 1155, per=8, rows=8, size=0.4,
               tip=rgb("#DCD4B8"))
    return shaded_material("cherry_blossom_own", make_image("cherry_blossom_pic", img), clip=False)


def umbrella(sh, rng, sc, n=6, twigs=True):
    """The short trunk and its branches spreading out level, arching down at their tips: returns (spokes, twig tips)
    as lists of points along each."""
    bark = lambda s: 0.62 + 0.38 * s  # noqa: E731
    fork = Vector((0.01, 0.0, 0.24 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.006, 0.004, 0.12 * sc)), fork], [0.024 * sc, 0.02 * sc, 0.016 * sc], 6,
          B_BARK, bark)
    spokes, tips = [], []
    for i in range(n):
        a = TAU * i / n + 0.3 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        T = Vector((-D.y, D.x, 0))
        p1 = fork + (D * 0.07 + UP * 0.05) * sc
        p2 = fork + (D * 0.145 + UP * 0.065) * sc
        tip = fork + (D * 0.185 + UP * 0.03) * sc
        stalk(sh, [fork, p1, p2, tip], [0.011 * sc, 0.008 * sc, 0.006 * sc, 0.003 * sc], 4, B_BARK, bark)
        spokes.append((p1, p2, tip, D, T))
        if twigs:
            for t, side, up in ((0.5, 1, 0.025), (0.3, -1, 0.02)):
                at = p1.lerp(p2, t) if t > 0.4 else p2.lerp(tip, t)
                tw = at + (D * 0.045 + T * side * 0.055 + UP * up) * sc
                stalk(sh, [at, tw], [0.004 * sc, 0.002 * sc], 3, B_BARK, bark)
                tips.append((at, tw, D))
    return spokes, tips


def cherry_blossom(stage="ripe"):
    """stage: "ripe" (crop_cherry_blossom), "leafy" (young: the umbrella of bare dark branches) or "bloom" (growing:
    tight green-tinged buds in clusters along the branches)."""
    k.empty_scene()
    rng = random.Random(1151)
    mat = blossom_material()
    name = staged("crop_cherry_blossom", stage)
    sh = Sheet(name)

    if stage == "leafy":
        umbrella(sh, rng, 0.8, n=7)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.95
    spokes, tips = umbrella(sh, rng, sc)
    if ripe:
        # the umbrella of blossom: flat pompoms in a ring over the branches' outer half, a few over the middle
        c = Vector((0.01, 0, 0.0))
        for i in range(7):
            a = TAU * i / 7 + 0.5
            at = around(c, 0.118, 0.39 + 0.015 * math.sin(i * 2.3), a)
            ball(sh, B_BLOSSOM, at, rng.uniform(0.072, 0.08), sides=12, rows=6, squash=0.62,
                 shade=lambda s: 0.68 + 0.32 * s,
                 wobble=lambda th, s, p=i: (1.0 + 0.1 * math.cos(6 * th + p) * math.sin(math.pi * s), 0.0))
        for i in range(3):
            a = TAU * i / 3 + 0.2
            at = around(c, 0.05, 0.44, a)
            ball(sh, B_BLOSSOM, at, 0.075, sides=12, rows=6, squash=0.62, shade=lambda s: 0.72 + 0.28 * s,
                 wobble=lambda th, s, p=i: (1.0 + 0.1 * math.cos(6 * th + p) * math.sin(math.pi * s), 0.0))
        # (a few fallen petals on the mound)
        for i in range(6):
            a = rng.uniform(0, TAU)
            r = rng.uniform(0.08, 0.17)
            ball(sh, B_BLOSSOM, Vector((r * math.cos(a), r * math.sin(a), 0.03)), 0.012, sides=5, rows=2, squash=0.2,
                 shade=lambda s: 0.9)
    else:
        # tight green-tinged buds in little clusters all along the branches and twigs
        spots = []
        for p1, p2, tip, D, T in spokes:
            spots += [(p1.lerp(p2, t), D) for t in (0.2, 0.6, 1.0)] + [(p2.lerp(tip, t), D) for t in (0.5, 1.0)]
        spots += [(tw, D) for at, tw, D in tips]
        for j, (at, D) in enumerate(spots):
            ball(sh, B_BUD, at + UP * 0.01, rng.uniform(0.018, 0.021), sides=6, rows=3, squash=0.85,
                 shade=lambda s: 0.74 + 0.26 * s,
                 wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.16 * math.sin(3 * th + p) * math.sin(math.pi * s),
                                                             0.0))
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    coffee(st)
    olives(st)
    cherry_blossom(st)
