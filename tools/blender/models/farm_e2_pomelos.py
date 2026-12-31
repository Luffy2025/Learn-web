"""Mid-Autumn's pomelos and moonlit pomelo, remade with their growing stages (the farm rework's stage 3e2: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and branches, no flowers or fruit) and its "bloom" look (growing: its flowers, never the ripe
produce's colour). Two little trees, each told apart by its outline first, already as young: the pomelo tree a cloud
of three leafy lobes on a forked trunk (one high in the middle, one low at each side), the moonlit pomelo a crescent
moon of silvery-blue leaves on a curving silver trunk, its hollow open to your right. Neither is sheet 2's mandarins'
round ball on a stick (many small orange balls) or moon cake blossom's round midnight-blue ball with a moon on top,
nor the lychee's low dome on the ground, the avocado's full round crown or the mango's wide umbrella. The moonlit
pomelo is the premium twin and stays fantastical from young (its odd silvery-blue leaves speckled with stars, its
crescent): its magic is in its colours and shapes (no glow picture, as before). No soil of their own: the farm draws
its shared mound under them; the foot at the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_event.py's,
which built these crops before).

  crop_pomelos                a pomelo tree (about 0.59 m, 0.42 m across): three round lobes of big glossy dark leaves
                              (a dark leafy body under them, never see-through) on a short trunk forking in three; huge
                              pale yellow-green pear-round pomelos hanging heavy under the side lobes and in front (the
                              brightest part).
  crop_pomelos_leafy          young: a glossy sapling, a short stem forking into three small tufts of big glossy leaves
                              (the three lobes already).
  crop_pomelos_bloom          growing: the three lobes dotted with white star flowers, yellow eyes (never yellow-green).
  crop_moonlit_pomelo         the moonlit pomelo tree (about 0.68 m, 0.48 m across): a curving silver trunk holding up a
                              fat crescent moon (0.25 m deep) of star-speckled silvery-blue leaves, thick at its left and thinning to
                              two horns at your right; four big moon-pale pomelos with soft craters hang off its horns and its
                              front and back (the brightest part); a small jade rabbit sits at its foot.
  crop_moonlit_pomelo_leafy   young: a thin curving silver stem with a small crescent of silvery-blue leaves (the
                              crescent and the odd colour already).
  crop_moonlit_pomelo_bloom   growing: the crescent with rose-violet six-petal star lilies, gold eyes, all over it
                              (never moon-pale).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  pomelo_own           the pomelo tree's leaves, leafy body, bark, flowers and fruit
  moonlit_pomelo_own   the moonlit pomelo's leaves, leafy body, silver bark, flowers, moons and jade rabbit

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e2_pomelos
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

# (the farm's one camera looks from 45 degrees round from the front: its screen's right and the way towards it)
SIDE = Vector((math.cos(math.radians(45)), math.sin(math.radians(45)), 0))
FRONT = Vector((math.sin(math.radians(45)), -math.cos(math.radians(45)), 0))


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def leaf_shade(lo, hi=0.92):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.7


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def pear(sh, rect, at, r, sides=8, shade=None):
    """A pear-round fruit hanging at `at` (its middle): wide and heavy below, a rounded shoulder above."""
    prof = [(0.0, -r * 0.95)] + [(r * math.sin(math.pi * t) ** 0.7 * (1.1 - 0.32 * t), -r * 0.95 + 2.15 * r * t)
                                 for t in (0.18, 0.4, 0.62, 0.82)] + [(0.0, r * 1.2)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.66 + 0.34 * s), at=tuple(at))


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (a painted flower cluster, see-through outside it) at c, facing n."""
    n = Vector(n).normalized()
    a = (Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))).cross(n).normalized()
    b = n.cross(a)
    a, b = a * math.cos(spin) + b * math.sin(spin), b * math.cos(spin) - a * math.sin(spin)
    h = size / 2
    u0, v0, u1, v1 = rect
    u0, v0, u1, v1 = u0 + 0.004, v0 + 0.004, u1 - 0.004, v1 - 0.004  # (inset: never the next cell's edge)
    pts = [[c - a * h - b * h, c + a * h - b * h], [c - a * h + b * h, c + a * h + b * h]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    g = (shade, shade, shade)
    sh.grid(pts, uvs, [[g, g], [g, g]])


def leaf_dir(sh, rng, rect, at, d, L, w, lo, cup=0.26, droop=0.1):
    """A leaf from `at` pointing along direction d (its tip dropping by droop of its length)."""
    d = Vector(d).normalized()
    a = math.atan2(d.y, d.x) if abs(d.x) + abs(d.y) > 1e-4 else rng.uniform(0, TAU)
    el = math.asin(max(-1.0, min(1.0, d.z)))
    ce, se = math.cos(el), math.sin(el)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ce, L * (0.5 * se + 0.04)), (L * ce, L * (se - droop))], oval(w), 2, 2, rect,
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


def gloss(img, x0, y0, w, h, sheen, strength=0.4):
    """A soft long sheen down one half of a painted leaf (a glossy leaf, still in its narrow range)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    m = smooth(0.14, 0.03, np.abs(u - 0.33)) * smooth(0.25, 0.5, v) * smooth(0.95, 0.75, v) * strength
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    img[y0:y0 + h, x0:x0 + w, :3] = blk * (1 - m[..., None]) + sheen[None, None, :] * m[..., None]


def paint_pores(img, x0, y0, w, h, pore, seed, n=260, r=(0.6, 1.4), strength=0.35):
    """Fine darker pores over a painted skin (a citrus peel)."""
    rr = random.Random(seed)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    for _ in range(n):
        cx, cy, rad = rr.uniform(0, w), rr.uniform(0, h), rr.uniform(*r)
        d = smooth(rad, rad * 0.3, np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2)) * strength
        blk = blk * (1 - d[..., None]) + pore[None, None, :] * d[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = blk


def paint_craters(img, x0, y0, w, h, rim, floor, seed, n=9, r=(0.06, 0.13)):
    """Soft round craters on a painted moon: a darker floor, a pale rim on its upper side."""
    rr = random.Random(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    for _ in range(n):
        cx, cy, rad = rr.uniform(0.05, 0.95), rr.uniform(0.15, 0.85), rr.uniform(*r)
        du = (u - cx + 0.5) % 1.0 - 0.5
        d = np.sqrt((du * 2.0) ** 2 + (v - cy) ** 2)
        f = smooth(rad, rad * 0.55, d) * 0.55
        blk = blk * (1 - f[..., None]) + floor[None, None, :] * f[..., None]
        e = smooth(0.025, 0.0, np.abs(d - rad)) * smooth(-0.2, 0.6, (v - cy) / rad) * 0.6
        blk = blk * (1 - e[..., None]) + rim[None, None, :] * e[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = blk


def stars(img, x0, y0, w, h, n, seed, colour="#FFFFFF", r=(0.8, 2.2)):
    """Tiny bright specks (stars) scattered over a block of the picture (its see-through parts stay so)."""
    rr = random.Random(seed)
    c = np.array(rgb(colour), np.float32)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(n):
        cx, cy, rad = rr.uniform(0, w), rr.uniform(0, h), rr.uniform(*r)
        d = smooth(rad, rad * 0.4, np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2))
        img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + c[None, None, :] * d[..., None]


def paint_stars(img, x0, y0, w, h, spots, petal_out, petal_in, eye, seed, petals=5, point=2.2):
    """Star flowers (pointed petals) on a see-through card: spots are (cx, cy, R, turn) in the cell's 0..1 square."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.3)
    for cx, cy, R, turn in spots:
        dx = (xx + 0.5) / w - cx
        dy = (yy + 0.5) / h - cy
        r = np.sqrt(dx ** 2 + dy ** 2) / R
        th = np.arctan2(dy, dx) + turn
        edge = 0.3 + 0.7 * np.abs(np.cos(petals / 2 * th)) ** point
        inside = r < edge
        t = np.clip(r / edge, 0, 1)
        c = petal_in[None, None, :] * (1 - t[..., None]) + petal_out[None, None, :] * t[..., None]
        c = c * (0.95 + 0.08 * n[..., None])
        mid = smooth(0.12, 0.0, np.abs(np.sin(petals / 2 * th))) * smooth(0.25, 0.6, r)  # (a fold down each petal)
        c = c * (1 - 0.12 * mid[..., None])
        e = smooth(0.26, 0.16, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_clump(img, x0, y0, w, h, dark, mid, light, seed, strokes=70):
    """A crown's leafy body: deep mottled colour with leaf-shaped lighter strokes (seen only between the leaves)."""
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


# ---------------------------------------------------------------------------
# Pomelos: a cloud of three leafy lobes on a forked trunk

PO_LEAF, PO_BARK, PO_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
PO_FLOWER, PO_FLOWERS, PO_FRUIT = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)


def pomelo_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a big glossy leaf (deep green in a narrow range, a soft sheen near its tip)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1C4A22"), rgb("#2E6634"), rgb("#4A7C46"), rgb("#24562A"), 7503,
               veins=6, vein_slope=0.85, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    gloss(img, 0, 0, 256, 512, rgb("#5E9460"))
    paint_band(img, 256, 0, 128, 128, rgb("#4E3828"), rgb("#7A5E48"), 7505, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#122C16"), rgb("#1E4222"), rgb("#36603A"), 7506)
    # (the flowers: white star flowers, thick pointed petals, a yellow eye; a cluster of three, one of four)
    wf = (rgb("#E8ECE4"), rgb("#FFFFFC"), rgb("#F0D040"))
    paint_stars(img, 256, 128, 128, 128, [(0.3, 0.34, 0.24, 0.2), (0.7, 0.36, 0.22, 1.0), (0.5, 0.7, 0.24, 0.5)],
                *wf, 7507)
    paint_stars(img, 384, 128, 128, 128, [(0.28, 0.28, 0.2, 0.3), (0.72, 0.3, 0.2, 0.9), (0.3, 0.72, 0.2, 1.4),
                                          (0.72, 0.72, 0.2, 0.1)], *wf, 7508)
    # (the fruit: a pale yellow-green peel, finely pored, one soft shine)
    paint_shine(img, 256, 256, 256, 256, rgb("#BCD04E"), rgb("#EEF29A"), rgb("#FFFFE6"), 7504, at=(0.3, 0.68),
                size=0.2)
    paint_pores(img, 256, 256, 256, 256, rgb("#9AAE3A"), 7509)
    return shaded_material("pomelo_own", make_image("pomelo_pic", img), clip=True)


def pomelos(stage="ripe"):
    """stage: "ripe" (crop_pomelos), "leafy" (young: a glossy sapling, three small tufts) or "bloom" (growing: the
    three lobes dotted with white star flowers)."""
    k.empty_scene()
    rng = random.Random(7501)
    mat = pomelo_material()
    name = staged("crop_pomelos", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731
    leafy = stage == "leafy"
    sc = 0.6 if leafy else (1.0 if stage == "ripe" else 0.96)
    # (the three lobes: one high in the middle, one low at each side of the screen, a little back from each other)
    lobes = [(Vector((0, 0, 0.45)) - FRONT * 0.015, 0.1),
             (Vector((0, 0, 0.27)) - SIDE * 0.14 + FRONT * 0.01, 0.08),
             (Vector((0, 0, 0.26)) + SIDE * 0.14 + FRONT * 0.01, 0.078)]
    lobes = [(c * sc, R * sc) for c, R in lobes]
    fork = Vector((0, 0, 0.17 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.08 * sc)), fork],
          [0.02 * sc + 0.005, 0.017 * sc + 0.004, 0.015 * sc + 0.003], 6, PO_BARK, bark)
    for c, R in lobes:
        mid = fork.lerp(c, 0.5) + UP * 0.02 * sc
        stalk(sh, [fork, mid, c], [0.011 * sc + 0.002, 0.008 * sc + 0.002, 0.005], 5, PO_BARK, bark)
    # each lobe: a dark leafy body (never see-through) under big glossy leaves pointing out all round
    for j, (c, R) in enumerate(lobes):
        ball(sh, PO_BODY, c, R * 0.72, sides=7, rows=4, squash=0.92, shade=lambda s: 0.6 + 0.4 * s)
        n = int((30 if j == 0 else 24) * (0.66 if leafy else 1.0))
        for i in range(n):
            z = 1 - 2 * (i + 0.5) / n * 0.92
            rr = math.sqrt(max(0.0, 1 - z * z))
            a = i * 2.39996 + j
            D = Vector((rr * math.cos(a), rr * math.sin(a), z))
            at = c + D * R * rng.uniform(0.45, 0.6)
            d = D + UP * 0.15
            L = rng.uniform(0.075, 0.088) * (0.62 if leafy else 1.0) * (1.0 if j == 0 else 0.92)
            leaf_dir(sh, rng, PO_LEAF, at, d, L, 0.05 * (0.65 if leafy else 1.0), 0.6 + 0.12 * max(0.0, z), droop=0.12)
    if stage == "ripe":
        # huge pale pomelos hanging heavy under the side lobes and one in front under the middle
        for c, R, off, r in ((lobes[1][0], lobes[1][1], -0.02, 0.058), (lobes[1][0], lobes[1][1], 0.045, 0.05),
                             (lobes[2][0], lobes[2][1], 0.02, 0.058), (lobes[2][0], lobes[2][1], -0.045, 0.05),
                             (lobes[0][0], lobes[0][1], 0.0, 0.056)):
            at = c + SIDE * off + FRONT * (R * 0.55) - UP * (R * 0.75 + r * 0.7)
            if c is lobes[0][0]:
                at = c + FRONT * (R * 0.85) - UP * (R * 0.95 + r * 0.6)
            stalk(sh, [at + UP * (r * 1.2 + 0.03), at + UP * r * 1.1], [0.004, 0.004], 4, PO_BARK, lambda s: 0.7)
            pear(sh, PO_FRUIT, at, r, sides=8, shade=lambda s: 0.66 + 0.34 * s)
    elif stage == "bloom":
        # white star flowers dotted over the lobes' outer side, more at the front and top
        m = 0
        for j, (c, R) in enumerate(lobes):
            n = 13 if j == 0 else 10
            for i in range(n):
                z = 0.85 - 1.3 * (i + 0.5) / n
                rr = math.sqrt(max(0.0, 1 - z * z))
                a = math.atan2(FRONT.y, FRONT.x) + (i * 2.39996 % TAU - math.pi) * 0.58
                D = Vector((rr * math.cos(a), rr * math.sin(a), z))
                at = c + D * (R + 0.03)
                card(sh, PO_FLOWERS if m % 2 else PO_FLOWER, at, D + UP * 0.3, rng.uniform(0.062, 0.07),
                     rng.uniform(0, TAU))
                m += 1
    finish(name, sh, mat, 1256)


# ---------------------------------------------------------------------------
# Moonlit pomelo: a crescent moon of silvery-blue leaves on a curving silver trunk

MP_LEAF, MP_BARK, MP_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
MP_FLOWER, MP_FLOWERS = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5)
MP_MOON, MP_JADE = (0.5, 0.5, 1.0, 0.875), (0.5, 0.875, 1.0, 1.0)


def moonlit_pomelo_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a silvery-blue leaf with a pale rim, speckled with stars (a narrow light-to-dark range, under the moons)
    paint_leaf(img, 0, 0, 256, 512, rgb("#6C80BE"), rgb("#9CB0E4"), rgb("#D0DCF6"), rgb("#C0D0F2"), 7703,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.06, vein_w=0.01, mottle=0.05)
    stars(img, 0, 0, 256, 512, 40, 7706)
    paint_band(img, 256, 0, 128, 128, rgb("#9298B4"), rgb("#D8DCEC"), 7705, mottle=0.08, streaks=0.35)
    paint_clump(img, 384, 0, 128, 128, rgb("#3A4A84"), rgb("#4C5E9E"), rgb("#7A8ECA"), 7708)
    stars(img, 384, 0, 128, 128, 14, 7709)
    # (the flowers: rose-violet six-petal star lilies, a gold eye; a cluster of three, one of four)
    fl = (rgb("#E07CCC"), rgb("#FFB4E8"), rgb("#FFD34E"))
    paint_stars(img, 256, 128, 128, 128, [(0.3, 0.34, 0.24, 0.2), (0.7, 0.36, 0.22, 1.0), (0.5, 0.7, 0.24, 0.5)],
                *fl, 7710, petals=6, point=1.6)
    paint_stars(img, 384, 128, 128, 128, [(0.28, 0.28, 0.2, 0.3), (0.72, 0.3, 0.2, 0.9), (0.3, 0.72, 0.2, 1.4),
                                          (0.72, 0.72, 0.2, 0.1)], *fl, 7711, petals=6, point=1.6)
    # (the moons: a pale moon-blue, never white, soft craters, a bright shine)
    paint_shine(img, 256, 256, 256, 192, rgb("#B4D6F6"), rgb("#E8F4FF"), rgb("#FFFFFF"), 7704, at=(0.35, 0.68),
                size=0.22)
    paint_craters(img, 256, 256, 256, 192, rgb("#F6FBFF"), rgb("#8EB8E6"), 7712)
    # (the jade rabbit)
    paint_shine(img, 256, 448, 256, 64, rgb("#2E9A6A"), rgb("#7AE0B0"), rgb("#E0FFF0"), 7707, at=(0.4, 0.5), size=0.3)
    return shaded_material("moonlit_pomelo_own", make_image("moonlit_pomelo_pic", img), clip=True)


def moonlit_pomelo(stage="ripe"):
    """stage: "ripe" (crop_moonlit_pomelo), "leafy" (young: a small crescent on a thin curving stem) or "bloom"
    (growing: the crescent with rose-violet star lilies all over it). The crescent is fat, as deep as it is thick at
    its back (each plot is turned its own way, so it must read as a leafy crescent from the side and behind too)."""
    k.empty_scene()
    rng = random.Random(7701)
    mat = moonlit_pomelo_material()
    name = staged("crop_moonlit_pomelo", stage)
    sh = Sheet(name)
    leafy = stage == "leafy"
    sc = 0.6 if leafy else (1.0 if stage == "ripe" else 0.96)
    C = Vector((0.0, 0.0, 0.39)) * sc  # (the crescent's middle)
    Rc = 0.16 * sc
    t0, t1 = math.radians(52), math.radians(308)  # (its two horns, at your right; its thick back at your left)

    def swing(t):
        """How far forward the spine bends at t: its horns curl towards the front (never flat: from the side it still
        curves like a crescent)."""
        return (0.08 * ((math.cos(t) + 1) / 1.62) ** 2 - 0.045) * sc

    def arc(t):
        """A point on the crescent's spine (t its angle round from your right) and its outward direction."""
        o = SIDE * math.cos(t) + UP * math.sin(t)
        return C + o * Rc + FRONT * swing(t), o

    def thick(t):
        """Its half-thickness in its own plane, and its half-depth (front to back), at t."""
        f = (t - t0) / (t1 - t0)
        a = (0.012 + 0.062 * math.sin(math.pi * f) ** 0.9) * sc
        return a, a * 1.1 + 0.008 * sc

    def surf(t, ph):
        """A point on the crescent's body (ph round its cross-section) and its outward direction."""
        p, o = arc(t)
        a, b = thick(t)
        return p + o * (a * math.cos(ph)) + FRONT * (b * math.sin(ph)), \
            (o * (math.cos(ph) / a) + FRONT * (math.sin(ph) / b)).normalized()

    # (the curving silver trunk, up to the crescent's lower back)
    top, _ = arc(math.radians(232))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.07 * sc)) + SIDE * 0.03 * sc,
               Vector((0, 0, 0.16 * sc)) - SIDE * 0.01 * sc, top + UP * 0.01 * sc],
          [0.019 * sc + 0.004, 0.016 * sc + 0.003, 0.014 * sc + 0.003, 0.012 * sc + 0.002], 6, MP_BARK,
          lambda s: 0.75 + 0.25 * s)
    # (the crescent's leafy body: a fat tube along its spine, oval across (deeper than thick), thin at its horns,
    # never see-through)
    u0, v0, u1, v1 = MP_BODY
    rows, sides = 12, 8
    pts, uvs, shades = [], [], []
    for j in range(rows):
        t = t0 + (t1 - t0) * j / (rows - 1)
        rp, ru, rc = [], [], []
        for i in range(sides + 1):
            ph = TAU * (i % sides) / sides
            q, nrm = surf(t, ph)
            p, _ = arc(t)
            rp.append(p + (q - p) * 0.82)
            ru.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * j / (rows - 1)))
            g = 0.62 + 0.3 * max(0.0, nrm.z) + 0.08 * max(0.0, nrm.dot(FRONT))
            rc.append((g, g, g))
        pts.append(rp)
        uvs.append(ru)
        shades.append(rc)
    sh.grid(pts, uvs, shades)
    # silvery-blue leaves sprouting all round the body (out, in, to the front and back, up and under)
    n = 72 if leafy else 126
    for i in range(n):
        f = (i + 0.5) / n
        t = t0 + (t1 - t0) * f
        q, nrm = surf(t, i * 2.39996)
        _, o = arc(t)
        a, _ = thick(t)
        L = (0.04 + a * 0.6) * rng.uniform(0.9, 1.1) * (0.85 if leafy else 1.0)
        leaf_dir(sh, rng, MP_LEAF, q - nrm * 0.006, nrm + o * 0.2 + UP * 0.1, L, 0.042 * (0.8 if leafy else 1.0),
                 0.66 + 0.1 * max(0.0, nrm.z), droop=0.06)
    if stage == "ripe":
        # four big moon-pale pomelos hanging clear of the leaves, so at least two show from every side: one out from
        # each horn's tip, one off its front face and one off its back face
        def face(t, way):
            p, _ = arc(t)
            _, b = thick(t)
            return p + FRONT * (way * b * 0.8), p + FRONT * (way * (b + 0.105)) - UP * 0.115
        moons = ((arc(t0 + 0.05)[0], arc(t0)[0] + SIDE * 0.05 - UP * 0.08, 0.056),
                 (arc(t1 - 0.05)[0], arc(t1)[0] + SIDE * 0.05 - UP * 0.085, 0.056),
                 face(math.radians(150), 1) + (0.06,),
                 face(math.radians(108), -1) + (0.06,))
        for hang, at, r in moons:
            stalk(sh, [hang, at + UP * r * 0.9], [0.003, 0.003], 4, MP_BARK, lambda s: 0.85)
            ball(sh, MP_MOON, at, r, sides=8, rows=5, shade=lambda s: 0.84 + 0.16 * s)
        # (a small jade rabbit sitting at its foot, in front of it, facing you)
        fx = Vector((0, 0, 0)) - SIDE * 0.13 + FRONT * 0.13
        face = FRONT * 0.012
        ball(sh, MP_JADE, fx + UP * 0.045, 0.045, sides=7, rows=4, squash=1.05, shade=lambda s: 0.75 + 0.25 * s)
        ball(sh, MP_JADE, fx + face + UP * 0.11, 0.033, sides=7, rows=4, shade=lambda s: 0.8 + 0.2 * s)
        for sx in (-1, 1):  # (two tall ears, spread a little)
            e0 = fx + face + UP * 0.13 + SIDE * sx * 0.013
            stalk(sh, [e0, e0 + UP * 0.06 + SIDE * sx * 0.015, e0 + UP * 0.09 + SIDE * sx * 0.02],
                  [0.01, 0.008, 0.003], 5, MP_JADE, lambda s: 0.85)
    elif stage == "bloom":
        # rose-violet star lilies all over the crescent, every side, turned a little up
        for i in range(36):
            f = (i + 0.5) / 36
            t = t0 + (t1 - t0) * (0.03 + 0.94 * f)
            q, nrm = surf(t, i * 2.39996 + 0.9)
            d = (nrm + UP * 0.45).normalized()
            card(sh, MP_FLOWERS if i % 3 else MP_FLOWER, q + nrm * 0.03, d, rng.uniform(0.064, 0.072),
                 rng.uniform(0, TAU))
    finish(name, sh, mat, 1652)


for st in ("ripe", "leafy", "bloom"):
    pomelos(st)
    moonlit_pomelo(st)
