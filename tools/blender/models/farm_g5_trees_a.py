"""The farm's peaches, cherries and mango, remade with their growing stages (the farm rework's stage 3c: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and branches, no flowers or fruit) and its "bloom" look (growing: its blossom, never the ripe
fruit's colour). Three little trees, each told apart by its outline first, already as young: the peach an open vase,
the cherry a round lollipop on a bare trunk, the mango a flat umbrella (and none the avocado's full rounded crown).
Grade 5's crops have no soil of their own: the farm draws its shared mound under them; the foot at the soil (z = 0).
Made with crop_kit.py's helpers (as farm_crops_9.py's, which built these crops before).

  crop_peaches          a young peach tree (about 0.72 m, 0.62 m across): a short trunk forking low into five branches
                        that spread up and out in an open vase (its middle open), long narrow light-green leaves near
                        the branch ends, and big round peaches (bigger than life, yellow-orange with a pink-red blush,
                        the brightest part) on the vase's outer side.
  crop_peaches_leafy    young: a whip forking into three thin branches in a small V (a vase already), a few narrow
                        leaves along each. No flowers, no fruit.
  crop_peaches_bloom    growing: the vase, its twigs bare but for little leaf tips, pink five-petal blossom all along
                        them (never the fruit's orange).
  crop_cherries         a young cherry tree (about 0.6 m, 0.36 m across): a tall bare trunk and a round lollipop crown
                        (a dark leafy body under oval mid-green leaves, never see-through), pairs of glossy red
                        cherries (bigger than life) hanging on long stalks round its rim.
  crop_cherries_leafy   young: a thin bare stem and a small round ball of leaves on top (a lollipop already).
  crop_cherries_bloom   growing: the lollipop, its leaves fewer and lighter, white blossom in puffy round clusters all
                        over the crown (never red).
  crop_mango            a young mango tree (about 0.7 m, 0.58 m across): a trunk under a broad flat umbrella crown
                        (a dark leafy body, long dark leaves drooping off its rim and lying on its top), bronze-pink
                        tufts of new leaves on top, big green-yellow mangoes with a red cheek hanging round the rim.
  crop_mango_leafy      young: a sapling with a flat parasol of long drooping leaves (an umbrella already) and a bronze
                        tuft standing in its middle.
  crop_mango_bloom      growing: the umbrella with upright cream blossom panicles standing on it like candles (never
                        the fruit's yellow-green or red).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  peach_own    the peach tree's leaves, fruit, blossom and bark
  cherry_own   the cherry tree's leaves, leafy body, fruit, blossom and bark
  mango_own    the mango tree's leaves, new leaves, leafy body, fruit, panicles and bark

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g5_trees_a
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


def lance(w):
    """A long narrow leaf: widest a third along, a long point."""
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.8 * (1.1 - 0.3 * s)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (a painted flower, see-through outside it) at c, facing n."""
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

def blush(img, x0, y0, w, h, lo, hi, cheek, spec, seed, at=(0.3, 0.68), size=0.42, strength=0.75, gloss=0.14):
    """A fruit's skin (u round it, v up): lo to hi, a cheek of colour on one side, one highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    c = smooth(size, size * 0.2, np.sqrt((u - 0.7) ** 2 + (v - 0.55) ** 2 * 0.6))
    col = col * (1 - strength * c[..., None]) + cheek[None, None, :] * (strength * c[..., None])
    sh = smooth(gloss, gloss * 0.15, np.sqrt((u - at[0]) ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - 0.8 * sh[..., None]) + spec[None, None, :] * (0.8 * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_packed(img, x0, y0, w, h, gap, flower, eye, seed, per=12, rows=6, size=0.46, tip=None):
    """A cluster's surface: small flowers packed close (a darker colour between them); tip: a colour its top fades to."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    fl = flower[None, None, :] * (0.93 + 0.12 * n[..., None])
    if tip is not None:
        t = smooth(0.4, 1.0, (yy + 0.5) / h)[..., None]
        fl = fl * (1 - t) + tip[None, None, :] * t
    body = smooth(size, size - 0.16, d)
    col = gap[None, None, :] * (1 - body[..., None]) + fl * body[..., None]
    e = smooth(0.11, 0.04, d)
    col = col * (1 - 0.6 * e[..., None]) + eye[None, None, :] * (0.6 * e[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_clump(img, x0, y0, w, h, dark, mid, light, seed):
    """A crown's leafy body: deep mottled green with leaf-shaped lighter strokes (seen only between the leaves)."""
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


def paint_flowers(img, x0, y0, w, h, spots, petal_out, petal_in, eye, stamen, seed, petals=5):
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
        edge = 0.42 + 0.58 * np.abs(np.cos(petals / 2 * th)) ** 0.55
        inside = r < edge
        t = np.clip(r / edge, 0, 1)
        c = petal_in[None, None, :] * (1 - t[..., None]) ** 1.5 + petal_out[None, None, :] * (1 - (1 - t[..., None]) ** 1.5)
        c = c * (0.94 + 0.1 * n[..., None])
        # (a darker line where each petal meets the next, a deep eye, a ring of stamens)
        notch = smooth(0.25, 0.0, np.abs(np.cos(petals / 2 * th))) * smooth(0.2, 0.5, r)
        c = c * (1 - 0.18 * notch[..., None])
        e = smooth(0.2, 0.12, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        sa = np.cos(th * 10) * 0.5 + 0.5
        st = smooth(0.06, 0.0, np.abs(r - 0.3)) * smooth(0.6, 0.9, sa)
        c = c * (1 - st[..., None]) + stamen[None, None, :] * st[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


# ---------------------------------------------------------------------------
# Peaches: an open vase

P_LEAF, P_FRUIT, P_BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25)
P_FLOWER, P_FLOWERS = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5)


def peach_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a long narrow leaf (a soft light green in a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4E8640"), rgb("#76A656"), rgb("#9EC27E"), rgb("#578E46"), 913,
               veins=6, vein_slope=0.8, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    blush(img, 256, 256, 256, 256, rgb("#F4A448"), rgb("#FFD682"), rgb("#E4505C"), rgb("#FFF2E4"), 914)
    # (the blossom: one open five-petal flower; a spray of three)
    pink = (rgb("#F8B8CE"), rgb("#E8789E"), rgb("#B8305E"), rgb("#F6D870"))
    paint_flowers(img, 256, 128, 128, 128, [(0.5, 0.5, 0.48, 0.3)], *pink, 916)
    paint_flowers(img, 384, 128, 128, 128, [(0.32, 0.66, 0.3, 0.1), (0.7, 0.62, 0.28, 0.9), (0.46, 0.27, 0.25, 0.5)],
                  *pink, 917)
    paint_band(img, 256, 0, 256, 128, rgb("#583C2C"), rgb("#86664E"), 915, mottle=0.1, streaks=0.3)
    return shaded_material("peach_own", make_image("peach_pic", img), clip=True)


def peaches(stage="ripe"):
    """stage: "ripe" (crop_peaches), "leafy" (young: a small V of three branches) or "bloom" (growing: the vase in pink
    blossom)."""
    k.empty_scene()
    rng = random.Random(911)
    mat = peach_material()
    name = staged("crop_peaches", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731

    if stage == "leafy":
        fork = Vector((0, 0, 0.13))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.07)), fork], [0.012, 0.01, 0.009], 5, P_BARK, bark)
        for i in range(3):
            a = TAU * i / 3 + 0.4 + rng.uniform(-0.15, 0.15)
            D = Vector((math.cos(a), math.sin(a), 0))
            mid = fork + D * 0.05 + UP * 0.1
            tip = fork + D * 0.15 + UP * 0.27
            stalk(sh, [fork, mid, tip], [0.007, 0.005, 0.003], 4, P_BARK, bark)
            for t, cnt in ((0.25, 3), (0.6, 4), (1.0, 5)):
                at = mid.lerp(tip, t)
                for j in range(cnt):
                    la = a + (j - (cnt - 1) / 2) * 0.8 + rng.uniform(-0.25, 0.25)
                    leaf_at(sh, rng, P_LEAF, la, at, rng.uniform(0.09, 0.11), rng.uniform(-0.1, 0.7), 0.024, lance,
                            0.62, droop=0.12)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.95
    fork = Vector((0, 0, 0.2 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.006, 0.0, 0.1 * sc)), fork], [0.022, 0.019, 0.016], 6, P_BARK, bark)
    for i in range(5):
        a = TAU * i / 5 + 0.2 + rng.uniform(-0.12, 0.12)
        D = Vector((math.cos(a), math.sin(a), 0))
        T = Vector((-D.y, D.x, 0))
        p1 = fork + (D * 0.06 + UP * 0.12) * sc
        p2 = fork + (D * 0.14 + UP * 0.3) * sc
        tip = fork + (D * 0.21 + UP * rng.uniform(0.44, 0.49)) * sc
        stalk(sh, [fork, p1, p2, tip], [0.013, 0.01, 0.007, 0.004], 5, P_BARK, bark)
        # (a side twig from the branch's middle, further out)
        tw0 = p1.lerp(p2, 0.6)
        side = 1 if i % 2 else -1
        twig = tw0 + (D * 0.1 + T * side * 0.06 + UP * 0.13) * sc
        stalk(sh, [tw0, twig], [0.006, 0.003], 4, P_BARK, bark)
        spine = [(p1, p2, 0.0), (p2, tip, 0.0)]
        if ripe:
            # long narrow leaves in clusters near the ends (the vase's middle left open)
            for at, cnt in ((p1.lerp(p2, 0.9), 3), (p2.lerp(tip, 0.45), 4), (p2.lerp(tip, 0.8), 4), (tip, 5), (twig, 5)):
                for j in range(cnt):
                    la = a + (j - (cnt - 1) / 2) * 0.85 + rng.uniform(-0.3, 0.3)
                    leaf_at(sh, rng, P_LEAF, la, at, rng.uniform(0.11, 0.13), rng.uniform(-0.3, 0.6), 0.026, lance,
                            0.6, droop=0.15)
            # (two big peaches on the branch's outer side, one by the twig)
            for at in (p2.lerp(tip, 0.55) + D * 0.04 - UP * 0.03, p2.lerp(tip, 0.1) + D * 0.04 - UP * 0.02):
                ball(sh, P_FRUIT, at, 0.044, sides=8, rows=4, squash=0.96, shade=lambda s: 0.66 + 0.34 * s,
                     wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.05 * math.cos(th + p), 0.0))
        else:
            # bare-ish twigs: a little tuft of young leaves at each tip, pink blossom all along them
            for at in (tip, twig):
                for j in range(3):
                    leaf_at(sh, rng, P_LEAF, a + (j - 1) * 0.9, at, 0.06, rng.uniform(0.3, 0.8), 0.018, lance, 0.66)
            spots = [p1.lerp(p2, t) for t in (0.3, 0.65, 1.0)] + [p2.lerp(tip, t) for t in (0.2, 0.4, 0.6, 0.8, 0.97)] + \
                    [tw0.lerp(twig, t) for t in (0.4, 0.75, 1.0)]
            for j, at in enumerate(spots):
                out = (D * 0.9 + UP * 0.6 + T * rng.uniform(-0.5, 0.5)).normalized()
                at = at + out * 0.012
                rect = P_FLOWERS if j % 2 else P_FLOWER
                size = rng.uniform(0.058, 0.068)
                card(sh, rect, at, out, size, rng.uniform(0, TAU))
                card(sh, P_FLOWER if j % 2 else P_FLOWERS, at + UP * 0.004, (T + UP * 0.3).normalized(), size * 0.9,
                     rng.uniform(0, TAU))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Cherries: a round lollipop on a bare trunk

C_LEAF, C_FRUIT, C_BARK, C_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
C_BLOSSOM, C_STEM = (0.5, 0.25, 1.0, 0.5), (0.08, 0.4, 0.12, 0.6)


def cherry_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: an oval leaf, finely toothed (a mid green a little deep, so the cherries are the brightest part)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3C6E32"), rgb("#5E9448"), rgb("#86B06A"), rgb("#467A3A"), 953,
               veins=6, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.06, frill=2)
    blush(img, 256, 256, 256, 256, rgb("#9C0E1C"), rgb("#EE2E3A"), rgb("#D8202E"), rgb("#FFE8E8"), 954,
          at=(0.3, 0.7), strength=0.0, gloss=0.2)
    # (white blossom packed in puffs, a pink eye, a pale green between)
    paint_packed(img, 256, 128, 256, 128, rgb("#AEBE98"), rgb("#FCF8F6"), rgb("#E496AA"), 956, per=10, rows=5)
    paint_band(img, 256, 0, 128, 128, rgb("#4E2E26"), rgb("#84564A"), 955, mottle=0.1, streaks=0.25)
    paint_clump(img, 384, 0, 128, 128, rgb("#24461F"), rgb("#36602E"), rgb("#5A8C48"), 957)
    return shaded_material("cherry_own", make_image("cherry_pic", img), clip=True)


def crown_leaves(sh, rng, rect, c, R, n, L, w, lo, flat=0.6):
    """Leaves all over a ball of radius R round c, pointing outward (tilted down a little): a round crown."""
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        rr = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + rng.uniform(-0.2, 0.2)
        at = c + Vector((rr * math.cos(a), rr * math.sin(a), z)) * R
        el = math.asin(z) * flat - 0.12
        leaf_at(sh, rng, rect, a, at, L * rng.uniform(0.9, 1.1), el, w, oval, lo + 0.08 * (z + 1) / 2, droop=0.08)


def cherries(stage="ripe"):
    """stage: "ripe" (crop_cherries), "leafy" (young: a small ball of leaves on a thin stem) or "bloom" (growing: the
    lollipop in puffs of white blossom)."""
    k.empty_scene()
    rng = random.Random(951)
    mat = cherry_material()
    name = staged("crop_cherries", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731
    body = lambda s: 0.7 + 0.3 * s  # noqa: E731

    if stage == "leafy":
        c = Vector((0, 0, 0.3))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.13)), c], [0.011, 0.009, 0.007], 5, C_BARK, bark)
        ball(sh, C_BODY, c, 0.05, sides=8, rows=5, shade=body)
        crown_leaves(sh, rng, C_LEAF, c, 0.052, 40, 0.048, 0.032, 0.6, flat=0.45)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.95
    c = Vector((0, 0, 0.46 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.005, 0.0, 0.2 * sc)), c], [0.019, 0.016, 0.013], 6, C_BARK, bark)
    R = 0.092 * sc
    ball(sh, C_BODY, c, R, sides=10, rows=6, shade=body)
    if ripe:
        crown_leaves(sh, rng, C_LEAF, c, R * 1.02, 84, 0.064, 0.04, 0.58, flat=0.45)
        # (pairs of big glossy cherries on long stalks, hanging out round the crown's rim)
        for i in range(8):
            a = TAU * i / 8 + 0.2 + rng.uniform(-0.1, 0.1)
            D = Vector((math.cos(a), math.sin(a), 0))
            T = Vector((-D.y, D.x, 0))
            top = c + D * (R * 1.1) - UP * (0.0 if i % 2 else 0.035)
            for side in (-1, 1):
                at = top + D * 0.045 + T * side * 0.022 - UP * 0.075
                stalk(sh, [top, at + UP * 0.024], [0.0025, 0.002], 3, C_STEM, lambda s: 0.8)
                ball(sh, C_FRUIT, at, 0.029, sides=7, rows=4, squash=0.92, shade=lambda s: 0.66 + 0.34 * s)
    else:
        # fewer, lighter young leaves, and puffy round clusters of white blossom all over the crown
        crown_leaves(sh, rng, C_LEAF, c, R * 1.02, 48, 0.056, 0.034, 0.68, flat=0.45)
        n = 15
        for i in range(n):
            z = 0.85 - 1.25 * (i + 0.5) / n
            rr = math.sqrt(max(0.0, 1 - z * z))
            a = i * 2.39996 + 0.5
            at = c + Vector((rr * math.cos(a), rr * math.sin(a), z)) * (R * 1.25)
            ball(sh, C_BLOSSOM, at, rng.uniform(0.036, 0.042), sides=7, rows=4, squash=0.85, shade=lambda s: 0.86 + 0.14 * s,
                 wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.14 * math.sin(3 * th + p) * math.sin(math.pi * s), 0.0))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Mango: a broad flat umbrella, bronze-pink tufts

M_LEAF, M_NEW, M_FRUIT = (0.0, 0.0, 0.5, 0.5), (0.0, 0.5, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
M_BARK, M_BODY, M_PANICLE = (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)


def mango_material():
    img = np.zeros((512, 512, 4), np.float32)
    # a long dark leaf (deep green in a narrow range); a bronze-pink new leaf
    paint_leaf(img, 0, 0, 256, 256, rgb("#2C5628"), rgb("#42723A"), rgb("#6E9A62"), rgb("#325E2E"), 983,
               veins=7, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    paint_leaf(img, 0, 256, 256, 256, rgb("#8C4C38"), rgb("#C2805E"), rgb("#E0AC8E"), rgb("#9A5A44"), 984,
               veins=7, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    blush(img, 256, 256, 256, 256, rgb("#72A434"), rgb("#D2DC50"), rgb("#E25A3A"), rgb("#FFF6D8"), 985,
          at=(0.35, 0.7), size=0.36, strength=0.6)
    # (the panicles: tiny cream flowers packed close, a warm eye, yellower towards the tip)
    paint_packed(img, 256, 128, 256, 128, rgb("#B8A66C"), rgb("#F4EAC6"), rgb("#D08A64"), 987, per=14, rows=7,
                 size=0.44, tip=rgb("#F8F0B8"))
    paint_band(img, 256, 0, 128, 128, rgb("#4A3426"), rgb("#7A5C44"), 986, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#1E3E1C"), rgb("#2E5428"), rgb("#4C7A40"), 988)
    return shaded_material("mango_own", make_image("mango_pic", img), clip=True)


def mango(stage="ripe"):
    """stage: "ripe" (crop_mango), "leafy" (young: a flat parasol of drooping leaves, a bronze tuft in its middle) or
    "bloom" (growing: the umbrella with upright cream panicles like candles)."""
    k.empty_scene()
    rng = random.Random(981)
    mat = mango_material()
    name = staged("crop_mango", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731

    if stage == "leafy":
        top = Vector((0.006, 0.0, 0.29))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.14)), top], [0.012, 0.01, 0.008], 5, M_BARK, bark)
        # (the parasol: a small flat leafy body, long leaves going out level from its rim, only their tips drooping,
        # more lying flat over its top: an umbrella already, never a palm's fountain)
        prof = [(0.0, 0.0), (0.05, 0.004), (0.075, 0.018), (0.065, 0.034), (0.0, 0.042)]
        lathe_grid(sh, prof, 8, M_BODY, lambda s: 0.62 + 0.38 * s, at=tuple(top - UP * 0.012))
        for j in range(12):
            a = TAU * j / 12 + rng.uniform(-0.12, 0.12)
            D = Vector((math.cos(a), math.sin(a), 0))
            leaf_at(sh, rng, M_LEAF, a, top + D * 0.06, rng.uniform(0.11, 0.12), 0.22, 0.036, lance, 0.6, nv=3,
                    droop=0.24)
        for j in range(8):
            a = TAU * j / 8 + 0.3 + rng.uniform(-0.12, 0.12)
            D = Vector((math.cos(a), math.sin(a), 0))
            leaf_at(sh, rng, M_LEAF, a, top + D * 0.02 + UP * 0.026, rng.uniform(0.1, 0.11), 0.05, 0.036, lance, 0.68,
                    droop=0.14)
        # (the bronze tuft of new leaves standing in its middle, limp at the tips)
        for j in range(5):
            leaf_at(sh, rng, M_NEW, TAU * j / 5, top + UP * 0.03, 0.09, 1.0, 0.032, lance, 0.76, nv=3, droop=0.2)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.95
    c = Vector((0, 0, 0.5 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.006, 0.0, 0.2 * sc)), c], [0.022, 0.018, 0.015], 6, M_BARK, bark)
    # (branches out nearly level under the crown)
    for i in range(5):
        a = TAU * i / 5 + 0.3
        D = Vector((math.cos(a), math.sin(a), 0))
        stalk(sh, [c - UP * 0.04, c + (D * 0.07 + UP * 0.0) * sc, c + (D * 0.15 + UP * 0.03) * sc], [0.01, 0.008, 0.006],
              4, M_BARK, bark)
    # the umbrella's leafy body: a broad flat dome (never see-through)
    prof = [(0.0, 0.0), (0.1, 0.004), (0.17, 0.018), (0.19, 0.042), (0.165, 0.068), (0.1, 0.088), (0.0, 0.095)]
    lathe_grid(sh, [(r * sc, z * sc) for r, z in prof], 12, M_BODY, lambda s: 0.62 + 0.38 * s, at=tuple(c),
               wobble=lambda th, s: (1 + 0.06 * math.sin(5 * th) * math.sin(math.pi * s), 0.0))
    # long dark leaves going out from the rim, their tips drooping (two rows), and lying out over the top
    for j in range(24):
        a = TAU * j / 24 + rng.uniform(-0.08, 0.08)
        D = Vector((math.cos(a), math.sin(a), 0))
        leaf_at(sh, rng, M_LEAF, a, c + (D * 0.17 + UP * 0.045) * sc, rng.uniform(0.13, 0.14) * sc, 0.14, 0.036, lance,
                0.6, nv=3, droop=0.3)
    for j in range(16):
        a = TAU * j / 16 + 0.2 + rng.uniform(-0.1, 0.1)
        D = Vector((math.cos(a), math.sin(a), 0))
        leaf_at(sh, rng, M_LEAF, a, c + (D * 0.16 + UP * 0.015) * sc, rng.uniform(0.11, 0.12) * sc, -0.08, 0.034, lance,
                0.55, nv=3, droop=0.3)
    for j in range(20):
        a = j * 2.39996
        r = 0.03 + 0.1 * math.sqrt((j + 0.5) / 20)
        D = Vector((math.cos(a), math.sin(a), 0))
        z = 0.095 - 1.5 * r * r
        leaf_at(sh, rng, M_LEAF, a, c + (D * r + UP * z) * sc, rng.uniform(0.11, 0.12) * sc, 0.02, 0.036, lance, 0.66,
                droop=0.1)
    # (bronze-pink tufts of new leaves standing up on top, bumps in the umbrella's outline)
    for t in range(5 if ripe else 2):
        a = TAU * t / 5 + 0.6
        D = Vector((math.cos(a), math.sin(a), 0))
        at = c + (D * 0.09 + UP * (0.095 - 1.5 * 0.0081)) * sc
        for j in range(5):
            leaf_at(sh, rng, M_NEW, a + (j - 2) * 0.8, at, 0.085 * sc, rng.uniform(0.75, 1.1), 0.032, lance, 0.78,
                    nv=3, droop=0.3)
    if ripe:
        # big green-yellow mangoes with a red cheek hanging in bunches out past the rim, below its leaves' tips
        for i in range(9):
            a = TAU * i / 9 + 0.1 + rng.uniform(-0.08, 0.08)
            D = Vector((math.cos(a), math.sin(a), 0))
            top = c + D * 0.18 + UP * 0.02
            at = top + D * 0.07 - UP * (0.1 + 0.025 * (i % 2))
            stalk(sh, [top, at + UP * 0.05], [0.0025, 0.002], 3, M_BARK, lambda s: 0.75)
            ball(sh, M_FRUIT, at, 0.041, sides=8, rows=5, squash=1.35, shade=lambda s: 0.66 + 0.34 * s,
                 wobble=lambda th, s, p=a: (1 + 0.08 * math.cos(th - p), 0.0))
    else:
        # upright cream panicles standing on the crown like candles
        prof = [(0.004, 0.0), (0.026, 0.014), (0.024, 0.042), (0.017, 0.074), (0.008, 0.1), (0.0, 0.118)]
        for i in range(10):
            a = i * 2.39996 + 0.3
            r = 0.04 + 0.12 * math.sqrt((i + 0.5) / 10)
            D = Vector((math.cos(a), math.sin(a), 0))
            at = c + (D * r + UP * (0.088 - 1.5 * r * r)) * sc
            h = rng.uniform(0.95, 1.15)
            lathe_grid(sh, [(pr, pz * h) for pr, pz in prof], 6, M_PANICLE, lambda s: 0.82 + 0.18 * s, at=tuple(at),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.15 * math.sin(3 * th + p + 9 * s), 0.0))
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    peaches(st)
    cherries(st)
    mango(st)
