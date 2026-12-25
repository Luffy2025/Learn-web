"""The Farm's grade 4 crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5d": levels 41 to 55). A Model
Script: see docs/BLENDER.md. As models/farm_crops_2.py to _6.py: the ripe plant only (no mound: the farm's one shared
mound goes under it), its foot at the soil (z = 0), one material and one mesh of its own, crop_kit.py's helpers;
the young and growing crops are it smaller (the farm's SIZE). Storybook plants of Sunrise's own
(docs/SUNRISE_NATURE_ART.md's painterly look).

Each crop's reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size,
beside its look-alikes on the field):

  crop_rice       a clump of rice (about 0.55 m): many thin upright green stalks and long green blade leaves arching
                  out, their tips bowing under pale cream grain heads that hang out over the clump's edge (a fringe of
                  cream round a green clump, seen from above). Mostly green. (Not wheat (farm_crops_3.py): that's a
                  golden clump of upright ears; rice is green with cream heads hanging down.)
  crop_cotton     a cotton plant ready to pick (about 0.5 m): brown woody stems branching up, a few lobed leaves
                  yellowing and olive, and on top big round white puffs of cotton, each sitting in a brown star-shaped
                  husk. (Not the guard berries (farm_crops_6.py): those are a low dark-green dome dotted with small
                  pearl berries; cotton is taller, brown and white, its puffs three times a berry's size, few leaves.)
  crop_pineapple  a pineapple plant (about 0.45 m): a rosette of long spiky blue-green leaves fanning out from the
                  ground, and standing in the middle one golden pineapple (a fat oval, its skin a diamond pattern of
                  brown-edged eyes) with its own little crown of short spiky leaves. (Not the sugar cane: low, wide,
                  one golden fruit in the middle.)
  crop_avocado    a young avocado tree (about 0.7 m: no taller than the lantern tree; its crown at most 0.65 m
                  across): a slim brown trunk, a rounded crown of long glossy dark leaves, and avocados hanging on the
                  crown's outer side where they're seen: pear-shaped, near-black purple (a ripe Hass) with a bright
                  highlight. (Not the lantern tree (farm_crops_5.py): that's a pale trunk with glowing lanterns; not a
                  bare tree: the fruit shows from every side.)
  crop_eggplant   an eggplant plant (about 0.5 m): a bushy plant of large soft grey-green leaves, glossy deep purple
                  fruit (long teardrops) with green caps hanging out past the leaves' edge, a small violet flower.
                  (Not the peppers (farm_crops_3.py): big dark purple fruit, soft grey-green leaves.)
  crop_lavender   a lavender bush (about 0.45 m): a low rounded mound of grey-green needle leaves, and many thin
                  upright stems fanning out from it, each with a purple flower spike. (Not the tulips or lilies: a
                  bush of many thin purple spikes, no big flowers.)
  crop_leeks      two big leeks (about 0.55 m): each a long thick upright stem, white low down turning pale green,
                  about half its height, and on it a wide flat fan of broad dark blue-green leaves folding out in a V.
                  (Not the spring onions, garlic or onions: two, tall white stems, a flat fan of broad leaves.)
  crop_asparagus  a clump of asparagus (about 0.26 m): 8 green spears of different heights standing close, each with
                  a pointed purple-tinged tip and small scales up it. No fronds (they'd read as carrot tops). (Not the
                  cress or the shared sprout: a tall tight clump of round spears.)

Materials (each name one model's): rice_own, cotton_own, pineapple_own, avocado_own, eggplant_own, lavender_own,
leek_own, asparagus_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_7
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


def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def spike(w):
    """A long leaf tapering to a sharp point (the pineapple's, the leek's): widest near its foot."""
    return lambda s: 0.002 + (w - 0.002) * (1 - s) ** 0.8 * min(1.0, 0.35 + s * 4)


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (grains, eyes, florets): u round, v along."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(size + 0.08, size - 0.04, d)
    col = rim[None, None, :] * (1 - body[..., None]) + (base * (0.88 + 0.24 * n[..., None])) * body[..., None]
    hi = smooth(0.2, 0.03, np.sqrt((fu + 0.12) ** 2 + (fv - 0.14) ** 2)) * body
    col = col * (1 - 0.6 * hi[..., None]) + dot[None, None, :] * (0.6 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16):
    """A glossy skin (an avocado's, an eggplant's): dark below, lighter above, one bright highlight."""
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


def paint_diamonds(img, x0, y0, w, h, base, eye, edge, seed, per=8, rows=9):
    """A pineapple's skin: a diamond grid of golden eyes, each edged brown, a darker spot in each."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    a = (u + v)
    b = (u - v)
    fa = a - np.floor(a) - 0.5
    fb = b - np.floor(b) - 0.5
    d = np.maximum(np.abs(fa), np.abs(fb))
    n = noise((h, w), seed, w * 0.3)
    body = smooth(0.5, 0.36, d)
    col = edge[None, None, :] * (1 - body[..., None]) + (base * (0.9 + 0.2 * n[..., None])) * body[..., None]
    dot = smooth(0.12, 0.04, np.sqrt(fa ** 2 + fb ** 2))
    col = col * (1 - 0.7 * dot[..., None]) + eye[None, None, :] * (0.7 * dot[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def picture(name, regions):
    """A 512 × 512 picture: a leaf on the left half (regions[0]: paint_leaf's arguments), the right half's bands."""
    img = np.zeros((512, 512, 4), np.float32)
    leaf_args = regions[0]
    paint_leaf(img, 0, 0, 256, 512, *leaf_args[0], **leaf_args[1])
    for fn, args, kw in regions[1:]:
        fn(img, *args, **kw)
    return make_image(name, img)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def finish(name, sh, mat, budget=2000):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Rice

def rice():
    k.empty_scene()
    rng = random.Random(701)
    img = picture("rice_pic", [
        ((rgb("#3E7A2C"), rgb("#7DB04E"), rgb("#B8D88A"), rgb("#6A9E44"), 703), dict(veins=0, rib=0.04, rim_w=0.04, mottle=0.08)),
        (paint_dots, (256, 256, 256, 256, rgb("#E9DDAE"), rgb("#FFF8DC"), rgb("#B9A46A"), 704), dict(per=5, rows=12, size=0.4)),
        (paint_band, (256, 0, 256, 256, rgb("#4E8A32"), rgb("#8CBC5C"), 705), dict(mottle=0.06, streaks=0.15)),
    ])
    mat = shaded_material("rice_own", img, clip=True)
    LEAF, GRAIN, STALK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_rice")
    for i in range(14):
        a = TAU * i / 14 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.03 * math.sqrt(rng.uniform(0.1, 1)) + Vector((0, 0, -0.02))
        H = rng.uniform(0.46, 0.55)
        top = foot + UP * H + D * rng.uniform(0.05, 0.09)
        stalk(sh, [foot, foot.lerp(top, 0.55) + D * 0.01, top], [0.004, 0.0035, 0.0025], 3, STALK, lambda s: 0.75 + 0.25 * s)
        # (the grain head: bowing out and down over the clump's edge from the stalk's top, cream grains along it)
        head = [top, top + D * 0.045 + UP * 0.025, top + D * 0.09 - UP * 0.01, top + D * 0.115 - UP * 0.08]
        stalk(sh, head, [0.007, 0.011, 0.011, 0.005], 5, GRAIN, lambda s: 0.8 + 0.2 * s, cap_top=True)
        # (long green blade leaves arching out, two a stalk: the clump green from above)
        for j in range(2):
            L = rng.uniform(0.32, 0.4)
            la = a + (j - 0.5) * 1.3 + rng.uniform(-0.3, 0.3)
            leaf(sh, la, [(0.0, 0.0), (L * 0.12, L * 0.6), (L * 0.32, L * 0.88), (L * 0.55, L * 0.78)], strap(0.02), 1, 4, LEAF,
                 shade_leaf(0.65), cup=0.15, round_tip=0.2, twist=rng.uniform(-0.5, 0.5), phase=i + j, base=tuple(foot.lerp(top, 0.15 + 0.15 * j)))
    finish("crop_rice", sh, mat)


# ---------------------------------------------------------------------------
# Cotton

def cotton():
    k.empty_scene()
    rng = random.Random(711)
    img = picture("cotton_pic", [
        ((rgb("#6E7A2E"), rgb("#B4A844"), rgb("#D8CE88"), rgb("#8A8A3A"), 713), dict(veins=5, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.14, frill=5, cut=0.12)),
        (paint_band, (256, 256, 256, 256, rgb("#DCD8CE"), rgb("#FFFFFF"), 714), dict(mottle=0.08)),
        (paint_band, (256, 128, 256, 128, rgb("#5A3A22"), rgb("#8E6440"), 715), dict(mottle=0.1, streaks=0.2)),
        (paint_band, (256, 0, 256, 128, rgb("#4A3424"), rgb("#7A5A40"), 716), dict(mottle=0.1, streaks=0.3)),
    ])
    mat = shaded_material("cotton_own", img, clip=True)
    LEAF, PUFF, HUSK, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_cotton")
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.005, 0, 0.25)), Vector((0.0, 0.004, 0.44))], [0.016, 0.012, 0.007], 5, BARK, lambda s: 0.7 + 0.3 * s)
    ends = [(Vector((0.0, 0.004, 0.44)), 0.0, Vector((0, 0, 1)))]
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        low = i % 3 == 0
        z0 = rng.uniform(0.08, 0.14) if low else rng.uniform(0.16, 0.3)
        base = Vector((0, 0, z0))
        out = rng.uniform(0.15, 0.2) if low else rng.uniform(0.1, 0.16)
        top = base + D * out + UP * (rng.uniform(0.1, 0.16) if low else rng.uniform(0.14, 0.22))
        stalk(sh, [base, base + D * out * 0.5 + UP * 0.07, top], [0.008, 0.006, 0.004], 4, BARK, lambda s: 0.7 + 0.3 * s)
        ends.append((top, a, D))
        # (leaves, yellowing and olive, among the bolls)
        if i % 3 != 2:
            size = rng.uniform(0.09, 0.11)
            leaf(sh, a + rng.uniform(-0.6, 0.6), [(0.0, 0.0), (size * 0.5, size * 0.12), (size, -size * 0.04)], lobed(size * 0.85), 2, 3, LEAF,
                 shade_leaf(0.6), cup=0.2, flare=0.15, round_tip=0.5, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(base.lerp(top, 0.55)))
    for i, (end, a, D) in enumerate(ends):
        r = rng.uniform(0.036, 0.042)
        c = end + UP * (r * 0.55)
        # (the husk: five pointed brown sepals in a star under the puff)
        for j in range(5):
            ha = a + j * TAU / 5 + i
            leaf(sh, ha, [(0.0, 0.0), (r * 0.6, r * 0.2), (r * 1.15, r * 0.05)], spike(r * 0.7), 1, 2, HUSK,
                 lambda s, a_: 0.7 + 0.3 * s, cup=0.3, base=tuple(end + UP * 0.004))
        ball(sh, PUFF, c, r, sides=7, rows=4, squash=0.85, shade=lambda s: 0.82 + 0.18 * s,
             wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.12 * math.sin(4 * th + p) * math.sin(math.pi * s), 0.0))
    finish("crop_cotton", sh, mat)


# ---------------------------------------------------------------------------
# Pineapple

def pineapple():
    k.empty_scene()
    rng = random.Random(721)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E6E5A"), rgb("#7EA88E"), rgb("#B2CCB8"), rgb("#9A5A3A"), 723,
               veins=0, rib=0.06, rim_w=0.05, mottle=0.08)
    paint_diamonds(img, 256, 256, 256, 256, rgb("#E2A232"), rgb("#6A4418"), rgb("#9A6424"), 724, per=7, rows=8)
    paint_band(img, 256, 0, 256, 256, rgb("#4A7A5A"), rgb("#8AB496"), 725, mottle=0.06, streaks=0.1)
    mat = shaded_material("pineapple_own", make_image("pineapple_pic", img), clip=True)
    LEAF, SKIN, CROWN = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_pineapple")
    # (the rosette: long spiky leaves fanning out and arching over)
    for i in range(20):
        a = TAU * i / 20 + rng.uniform(-0.1, 0.1)
        L = rng.uniform(0.26, 0.32) if i % 2 else rng.uniform(0.2, 0.25)
        lift = rng.uniform(0.75, 1.0)
        leaf(sh, a, [(0.0, 0.0), (L * 0.25, L * lift), (L * 0.6, L * lift * 0.95), (L * 0.85, L * lift * 0.55)], spike(0.05), 1, 4, LEAF,
             shade_leaf(0.55), cup=0.35, round_tip=0.0, twist=rng.uniform(-0.2, 0.2), phase=i, base=(0, 0, 0.01))
    # (the fruit on its short stalk: a fat golden oval, its crown on top)
    stalk(sh, [Vector((0, 0, 0.0)), Vector((0, 0, 0.15))], [0.016, 0.014], 5, CROWN, lambda s: 0.7)
    base = Vector((0, 0, 0.145))
    prof = [(0.0, 0.0), (0.037, 0.008), (0.062, 0.037), (0.072, 0.08), (0.067, 0.125), (0.05, 0.156), (0.022, 0.172), (0.0, 0.175)]
    lathe_grid(sh, prof, 10, SKIN, lambda s: 0.7 + 0.3 * s, at=tuple(base))
    top = base + UP * 0.17
    for i in range(10):
        a = TAU * i / 10 + rng.uniform(-0.15, 0.15)
        L = rng.uniform(0.09, 0.12)
        leaf(sh, a, [(0.0, 0.0), (L * 0.2, L * 0.6), (L * 0.55, L * 0.95)], spike(0.024), 1, 2, LEAF,
             shade_leaf(0.7), cup=0.3, round_tip=0.0, base=tuple(top))
    finish("crop_pineapple", sh, mat)


# ---------------------------------------------------------------------------
# Avocado

def avocado():
    k.empty_scene()
    rng = random.Random(731)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E4424"), rgb("#3E7A3A"), rgb("#9CC08A"), rgb("#2E5E30"), 733,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.08)
    paint_shine(img, 256, 256, 256, 256, rgb("#2A1830"), rgb("#5E3C66"), rgb("#D8C8E0"), 734, at=(0.3, 0.68), size=0.18)
    paint_band(img, 256, 0, 256, 256, rgb("#4E3626"), rgb("#86664A"), 735, mottle=0.1, streaks=0.3)
    mat = shaded_material("avocado_own", make_image("avocado_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_avocado")
    crown = Vector((0, 0, 0.5))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.01, 0, 0.22)), Vector((-0.005, 0.005, 0.4)), crown], [0.022, 0.017, 0.013, 0.01], 6, BARK,
          lambda s: 0.65 + 0.35 * s)
    R = 0.2  # (the branches' reach: with the leaves out past them, the crown about 0.6 m across: within 0.65)
    tips = []
    for i in range(7):
        a = TAU * i / 7 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        start = crown + UP * rng.uniform(-0.06, 0.0)
        tip = crown + D * R * rng.uniform(0.85, 1.0) + UP * rng.uniform(0.0, 0.08)
        stalk(sh, [start, start.lerp(tip, 0.5) + UP * 0.03, tip], [0.008, 0.006, 0.004], 4, BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((tip, a, D))
        # (long glossy leaves all along the branch, fanning up, out and down: a full, rounded crown)
        for t in (0.35, 0.6, 0.82, 1.0):
            at = start.lerp(tip, t)
            for j in range(4):
                la = a + (j - 1.5) * 0.9 + rng.uniform(-0.25, 0.25)
                L = rng.uniform(0.09, 0.115)
                rise = rng.uniform(-0.35, 0.55) if t > 0.7 else rng.uniform(0.25, 0.75)
                leaf(sh, la, [(0.0, 0.0), (L * 0.5, L * (rise * 0.6 + 0.05)), (L, L * rise)], oval(0.045), 2, 2, LEAF,
                     shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
    # (a top tuft, so the crown is round from above)
    for j in range(7):
        la = TAU * j / 7
        L = 0.1
        leaf(sh, la, [(0.0, 0.0), (L * 0.4, L * 0.5), (L, L * 0.45)], oval(0.045), 2, 2, LEAF, shade_leaf(0.55), cup=0.25,
             round_tip=0.6, phase=j, base=tuple(crown + UP * 0.1))
    # (the avocados: pear-shaped, near-black purple with a highlight, hanging on the crown's outer side, low enough to be
    # seen under its rim and out past it: from every side)
    for i, (tip, a, D) in enumerate(tips):
        hang = crown + D * (R + 0.06) + UP * rng.uniform(-0.01, 0.05)
        prof = [(0.0, -0.075), (0.022, -0.07), (0.032, -0.052), (0.03, -0.03), (0.02, -0.012), (0.012, 0.0), (0.0, 0.004)]
        lathe_grid(sh, prof, 7, FRUIT, lambda s: 0.6 + 0.4 * s, at=tuple(hang))
        stalk(sh, [hang, hang.lerp(tip, 0.5) + UP * 0.01, tip], [0.003, 0.0025, 0.002], 3, BARK, lambda s: 0.8)
    finish("crop_avocado", sh, mat, budget=2400)


# ---------------------------------------------------------------------------
# Eggplant

def eggplant():
    k.empty_scene()
    rng = random.Random(741)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4E6A52"), rgb("#8AA48A"), rgb("#C4D2C0"), rgb("#6E8A6E"), 743,
               veins=6, vein_slope=1.0, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1, frill=3, cut=0.05)
    paint_shine(img, 256, 256, 256, 256, rgb("#24102E"), rgb("#5A2A6E"), rgb("#E2CCEA"), 744, at=(0.3, 0.6), size=0.14)
    paint_band(img, 256, 128, 256, 128, rgb("#3E6A2A"), rgb("#78A24A"), 745, mottle=0.08, streaks=0.1)
    paint_band(img, 256, 0, 256, 128, rgb("#8A6AB8"), rgb("#D2BEF0"), 746, mottle=0.06)
    mat = shaded_material("eggplant_own", make_image("eggplant_pic", img), clip=True)
    LEAF, FRUIT, CAP, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    sh = Sheet("crop_eggplant")
    tips = []
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = Vector((0, 0, -0.01))
        h = rng.uniform(0.36, 0.46)
        mid = foot + D * 0.05 + UP * h * 0.55
        tip = foot + D * rng.uniform(0.1, 0.14) + UP * h
        stalk(sh, [foot, mid, tip], [0.01, 0.008, 0.005], 5, CAP, lambda s: 0.65 + 0.35 * s)
        tips.append((mid, tip, a, D))
        # (big soft grey-green leaves)
        for j, t in enumerate((0.45, 0.7, 1.0)):
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            size = rng.uniform(0.12, 0.15)
            leaf(sh, a + (j % 2 - 0.5) * 2.2 + rng.uniform(-0.3, 0.3), [(0.0, 0.0), (size * 0.45, size * 0.12), (size, -size * 0.05)], oval(size * 0.6), 2, 4, LEAF,
                 shade_leaf(0.55), cup=0.2, flare=0.15, ruffle=0.004, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
    # (four eggplants hanging out past the leaves' edge, each with its green cap; a small violet flower)
    for i, (mid, tip, a, D) in enumerate(tips[:4]):
        top = foot + D * 0.2 + UP * rng.uniform(0.2, 0.26)
        hang = top - UP * 0.005
        prof = [(0.0, -0.13), (0.02, -0.126), (0.032, -0.1), (0.033, -0.06), (0.024, -0.025), (0.014, -0.006), (0.0, 0.0)]
        turn = lathe_tilted(sh, list(reversed([(r, -z) for r, z in prof])), 8, FRUIT, lambda s: 0.6 + 0.4 * (1 - s), hang, (-D.y, D.x, 0), math.pi - 0.35)
        # (its cap: four pointed green sepals over its shoulder)
        for j in range(4):
            leaf(sh, a + j * TAU / 4, [(0.0, 0.0), (0.016, -0.006), (0.03, -0.018)], spike(0.018), 1, 2, CAP,
                 lambda s, a_: 0.8, cup=0.3, base=tuple(hang + UP * 0.004))
        stalk(sh, [hang + UP * 0.004, hang.lerp(mid, 0.5) + UP * 0.03, mid], [0.005, 0.004, 0.003], 4, CAP, lambda s: 0.8)
    m, t_, a, D = tips[4]
    for j in range(5):
        leaf(sh, a + j * TAU / 5, [(0.0, 0.0), (0.012, 0.006), (0.022, 0.004)], oval(0.016), 1, 2, FLOWER,
             lambda s, a_: 0.9, cup=0.3, base=tuple(t_ + UP * 0.01))
    finish("crop_eggplant", sh, mat)


# ---------------------------------------------------------------------------
# Lavender

def lavender():
    k.empty_scene()
    rng = random.Random(751)
    img = picture("lavender_pic", [
        ((rgb("#5E7466"), rgb("#9EB0A2"), rgb("#C8D4CA"), rgb("#7E9284"), 753), dict(veins=0, rib=0.06, rim_w=0.04, mottle=0.08)),
        (paint_dots, (256, 256, 256, 256, rgb("#7E5AB8"), rgb("#C9B0F0"), rgb("#4A3080"), 754), dict(per=5, rows=10, size=0.4)),
        (paint_band, (256, 0, 256, 256, rgb("#6A8270"), rgb("#9EB4A2"), 755), dict(mottle=0.06, streaks=0.15)),
    ])
    mat = shaded_material("lavender_own", img, clip=True)
    LEAF, SPIKE, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_lavender")
    # (the low mound of grey-green needle leaves)
    for i in range(22):
        a = TAU * i / 22 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(0.1, 0.15)
        lift = rng.uniform(0.6, 1.1)
        leaf(sh, a, [(0.0, 0.0), (L * 0.4, L * lift), (L, L * lift * 0.9)], lambda s: 0.008 * (1 - 0.6 * s), 1, 2, LEAF,
             shade_leaf(0.6), cup=0.0, round_tip=0.0, base=(0.02 * math.cos(a * 3), 0.02 * math.sin(a * 3), 0.0))
    # (many thin stems fanning out of it, each with its purple spike)
    for i in range(26):
        a = rng.uniform(0, TAU)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * rng.uniform(0.0, 0.05) + UP * 0.06
        tilt = rng.uniform(0.25, 0.75)
        H = rng.uniform(0.27, 0.34)
        top = foot + UP * H * math.cos(tilt * 0.6) + D * H * math.sin(tilt * 0.8)
        stalk(sh, [foot, foot.lerp(top, 0.5) + D * 0.01, top], [0.0022, 0.002, 0.0018], 3, STEM, lambda s: 0.8 + 0.2 * s)
        axis = (top - foot).normalized()
        stalk(sh, [top, top + axis * 0.03, top + axis * 0.065], [0.008, 0.008, 0.003], 5, SPIKE, lambda s: 0.8 + 0.2 * s, cap_top=True)
    finish("crop_lavender", sh, mat)


# ---------------------------------------------------------------------------
# Leeks

def leeks():
    k.empty_scene()
    rng = random.Random(761)
    img = picture("leek_pic", [
        ((rgb("#2C5A4E"), rgb("#4E8274"), rgb("#9EC0B4"), rgb("#3E7062"), 763), dict(veins=0, rib=0.03, rim_w=0.04, mottle=0.06, frill=0)),
        (paint_band, (256, 0, 256, 512, rgb("#F4F1E4"), rgb("#B4D08A"), 764), dict(mottle=0.04, streaks=0.18, power=1.6)),
    ])
    mat = shaded_material("leek_own", img, clip=True)
    LEAF, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)
    sh = Sheet("crop_leeks")
    for n, (x, y, turn, H) in enumerate([(-0.055, -0.02, 0.4, 0.31), (0.06, 0.035, 1.9, 0.28)]):
        foot = Vector((x, y, -0.01))
        top = foot + UP * H
        # (the long thick stem: white low down, pale green up it)
        stalk(sh, [foot, foot + UP * H * 0.5, top], [0.029, 0.028, 0.024], 8, STEM, lambda s: 0.75 + 0.25 * s)
        # (the flat fan: broad leaves in one plane, folding out left and right in a V, each higher one a little longer)
        for j in range(6):
            side = 1 if j % 2 == 0 else -1
            a = turn + (0 if side > 0 else math.pi) + rng.uniform(-0.08, 0.08)
            L = 0.24 + 0.025 * j + rng.uniform(-0.01, 0.01)
            rise = 1.0 - 0.07 * j
            leaf(sh, a, [(0.0, 0.0), (L * 0.1, L * rise * 0.65), (L * 0.35, L * rise * 0.9), (L * 0.68, L * rise * 0.62)], strap(0.058), 2, 5, LEAF,
                 shade_leaf(0.55), cup=0.25, flare=0.05, round_tip=0.3, twist=rng.uniform(-0.2, 0.2), phase=n + j,
                 base=tuple(top - UP * (0.06 - 0.012 * j)))
    finish("crop_leeks", sh, mat)


# ---------------------------------------------------------------------------
# Asparagus

def asparagus():
    k.empty_scene()
    rng = random.Random(771)
    img = np.zeros((256, 512, 4), np.float32)
    # (one band up a spear: pale at the foot, green up it, purple-tinged at the tip; small scales painted on)
    paint_band(img, 0, 0, 512, 256, rgb("#C8D8A2"), rgb("#5E9A3A"), 773, mottle=0.06, streaks=0.1, power=0.7)
    yy, xx = np.mgrid[0:256, 0:512].astype(np.float32)
    v = (yy + 0.5) / 256
    u = (xx + 0.5) / 512
    tip = smooth(0.72, 0.95, v)
    img[..., :3] = img[..., :3] * (1 - 0.75 * tip[..., None]) + rgb("#7A3E7A")[None, None, :] * (0.75 * tip[..., None])
    sc = (np.abs(((u * 6 + v * 9) % 1) - 0.5) < 0.06) & (((v * 9) % 1) < 0.4) & (v > 0.25)
    img[sc, :3] *= 0.72
    mat = shaded_material("asparagus_own", make_image("asparagus_pic", img), clip=False)
    SPEAR = (0.0, 0.0, 1.0, 1.0)
    sh = Sheet("crop_asparagus")
    spots = [(0.0, 0.0), (0.03, 0.012), (-0.025, 0.022), (0.012, -0.03), (-0.03, -0.018), (0.034, -0.022), (-0.006, 0.038), (0.042, 0.03)]
    for i, (x, y) in enumerate(spots):
        H = [0.26, 0.2, 0.23, 0.17, 0.21, 0.14, 0.18, 0.12][i]
        foot = Vector((x * 1.3, y * 1.3, -0.02))
        lean = Vector((x, y, 0)) * rng.uniform(0.2, 0.5)
        top = foot + UP * H + lean
        r = rng.uniform(0.0125, 0.014)  # (thick spears: never a thin sprout at a plot's picture size)
        stalk(sh, [foot, foot.lerp(top, 0.5), top.lerp(foot, 0.1), top], [r, r * 0.95, r * 0.85, r * 0.2], 6, SPEAR,
              lambda s: 0.7 + 0.3 * s, cap_top=True)
    finish("crop_asparagus", sh, mat, budget=1200)


rice()
cotton()
pineapple()
avocado()
eggplant()
lavender()
leeks()
asparagus()
