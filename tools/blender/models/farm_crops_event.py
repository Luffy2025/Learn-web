"""The Farm's event crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c"): Lunar New Year's two, planted only
while it's on. A Model Script: see docs/BLENDER.md. As models/farm_crops_9.py (now gone: its crops are farm_g5_*.py's; its helpers copied: a model script can't be
imported): the ripe plant only, its foot at the soil (z = 0), the farm's shared mound under it, one material and one mesh.

Each crop's reference first (what makes it read as itself from above at the farm's slant, at a plot's picture size):

  crop_mandarins     Mandarins (about 0.6 m): a little tree, a round crown of small glossy dark-green leaves, bright orange
                     mandarins all round its outer side, a few with a leaf still on. (Not the cherries' red pairs, the
                     peaches' blush or the mango's umbrella: round, dark glossy, orange balls.)
  crop_plum_blossom  Plum blossom (about 0.5 m): a little tree of dark crooked twigs, no leaves, covered in five-petalled
                     pink and white blossom along the twigs. (Not the peaches or cherries: bare dark twigs, all blossom.)
  crop_dragon_fruit  Stage 7c2a, the premium side: the Lunar dragon fruit tree (about 0.6 m; redesigned 29 December 2026:
                     "fantasy is the key for these limited and special seeds"): a twisted plum-dark trunk, crimson-to-
                     purple three-sided stems arching out and drooping with curled-up tips, glowing pink fruit with gold
                     scales, a gold dragon coiling up the trunk, a pearl on top. (Nothing like a real plant: red and
                     purple, gold, the dragon.)
  crop_moon_cake_blossom  Stage 7c2a: moon cake blossom (about 0.55 m; redesigned the same day: it "looks way too
                     normal"): a slim silver trunk, a round crown of midnight-blue leaves speckled with stars, golden
                     moon-cake blooms (flat discs, a pressed pattern) all over it, a pale full moon on top. (A night
                     sky as a tree: never green.)

  crop_pomelos       Stage 7g2, Mid-Autumn: pomelos (about 0.62 m): a loose crown of big glossy dark leaves, a few huge pale
                     yellow-green pomelos hanging round its lower front. (Not the mandarins' many small orange balls.)
  crop_osmanthus     Stage 7g2: osmanthus (about 0.55 m): a dense round little tree of narrow dark leaves, clusters of tiny
                     golden-orange flowers all over it. (Not the plum blossom's bare twigs: tiny gold flowers.)

Build them:  tools\\blender\\make-model.ps1 farm_crops_event
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()


# ----- farm_crops_7.py's painters and shapes, copied (that script is gone since the farm rework's stage 3b: its crops are farm_g34_*.py's) -----
def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def heart(w):
    """A heart-shaped leaf: wide near its foot, tapering to a point."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.18 + s * 0.82)) ** 0.6 * (1.15 - 0.5 * s)


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (florets, drupelets): u round, v along."""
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


def paint_spots(img, x0, y0, w, h, base, hi, spot, seed, per=6, rows=8, size=0.06):
    """A smooth skin with small pale dots (a cactus pad's spines): u round, v along."""
    paint_band(img, x0, y0, w, h, base, hi, seed, mottle=0.08, streaks=0.05)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = smooth(size, size * 0.3, np.sqrt(fu ** 2 + fv ** 2))
    img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + spot[None, None, :] * d[..., None]


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def finish(name, sh, mat, budget=2000):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)



def arrow(w):
    """An arrowhead leaf: widest a third along, two lobes at its foot, a long point."""
    return lambda s: 0.004 + (w - 0.004) * (math.sin(math.pi * min(1.0, 0.25 + s * 0.75)) ** 0.5) * (1.25 - 0.6 * s)


def blush(img, x0, y0, w, h, lo, hi, cheek, spec, seed, at=(0.3, 0.68), size=0.42, strength=0.75):
    """A fruit's skin: lo to hi, a cheek of colour on one side (its size and strength), one highlight (peaches, mangoes)."""
    paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=at, size=0.14)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    c = smooth(size, size * 0.2, np.sqrt((u - 0.7) ** 2 + (v - 0.55) ** 2 * 0.6))
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    img[y0:y0 + h, x0:x0 + w, :3] = blk * (1 - strength * c[..., None]) + cheek[None, None, :] * (strength * c[..., None])


def tree(sh, rng, rect, foot, top, radii):
    """A trunk from foot to top, a little bent."""
    mid = foot.lerp(top, 0.5) + Vector((rng.uniform(-0.01, 0.01), rng.uniform(-0.01, 0.01), 0))
    stalk(sh, [foot, mid, top], radii, 6, rect, lambda s: 0.65 + 0.35 * s)


def leaf_spray(sh, rng, rect, at, toward, n, L, w, rise=(0.1, 0.5), shade=0.5, spread=1.0, cup=0.25):
    """A spray of n leaves at `at`, fanning round `toward` (an angle)."""
    for j in range(n):
        la = toward + (j - (n - 1) / 2) * spread + rng.uniform(-0.25, 0.25)
        Lj = L * rng.uniform(0.85, 1.1)
        r = rng.uniform(*rise)
        leaf(sh, la, [(0.0, 0.0), (Lj * 0.5, Lj * (r * 0.6 + 0.04)), (Lj, Lj * r)], oval(w), 2, 2, rect, shade_leaf(shade),
             cup=cup, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=j, base=tuple(at))




# ---------------------------------------------------------------------------
# Mandarins: a round crown of glossy dark leaves, orange fruit all round its outer side

def mandarins():
    k.empty_scene()
    rng = random.Random(7101)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1E5A26"), rgb("#4E8E3E"), rgb("#9CCB78"), rgb("#2E6A30"), 7103,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 256, rgb("#D8661A"), rgb("#FFA43A"), rgb("#FFE8C8"), 7104, at=(0.3, 0.7), size=0.2)
    paint_band(img, 256, 0, 256, 256, rgb("#5A4232"), rgb("#7E644E"), 7105, mottle=0.1, streaks=0.3)
    mat = shaded_material("mandarin_own", make_image("mandarin_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_mandarins")
    c = Vector((0, 0, 0.42))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.018, 0.015, 0.012])
    R = 0.16
    for i in range(84):
        z = 1 - 2 * (i + 0.5) / 84
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        at = c + D * R * 0.75
        L = rng.uniform(0.06, 0.075)
        out = math.atan2(D.y, D.x)
        leaf(sh, out, [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.034), 2, 2, LEAF,
             shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(at))
    for j in range(8):
        L = rng.uniform(0.07, 0.085)
        leaf(sh, TAU * j / 8 + rng.uniform(-0.2, 0.2), [(0.0, 0.0), (L * 0.5, L * 0.08), (L, L * 0.02)], oval(0.04), 2, 2, LEAF,
             shade_leaf(0.55), cup=0.25, round_tip=0.6, twist=rng.uniform(-0.3, 0.3), phase=j, base=tuple(c + UP * (R * 0.85)))
    # (the mandarins: round, a little flat, all round the crown's outer side and its top, larger than life to read)
    for i in range(12):
        z = 0.55 - 1.1 * (i + 0.5) / 12
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + 0.4
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        ball(sh, FRUIT, c + D * (R * 1.02), 0.032, sides=7, rows=4, squash=0.85, shade=lambda s: 0.62 + 0.38 * s)
    finish("crop_mandarins", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Plum blossom: dark crooked twigs, no leaves, pink and white blossom along them

def plum_blossom():
    k.empty_scene()
    rng = random.Random(7201)
    img = np.zeros((512, 512, 4), np.float32)
    paint_band(img, 0, 0, 512, 256, rgb("#3A2A26"), rgb("#5A443C"), 7202, mottle=0.1, streaks=0.35)
    paint_shine(img, 0, 256, 256, 256, rgb("#E46A9A"), rgb("#FFC4DA"), rgb("#FFF4F8"), 7203, at=(0.4, 0.6), size=0.3)
    paint_shine(img, 256, 256, 256, 256, rgb("#F2E6EA"), rgb("#FFFFFF"), rgb("#FFF8E0"), 7204, at=(0.4, 0.6), size=0.3)
    mat = shaded_material("plum_blossom_own", make_image("plum_blossom_pic", img), clip=True)
    BARK, PINK, WHITE = (0.0, 0.0, 1.0, 0.5), (0.0, 0.5, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    sh = Sheet("crop_plum_blossom")
    trunk_top = Vector((0.01, 0.0, 0.2))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((-0.01, 0.005, 0.1)), trunk_top], [0.02, 0.017, 0.014], 6, BARK, lambda s: 0.6 + 0.4 * s)
    # (five crooked twigs up and out, each in two bends, blossom along each)
    for b in range(6):
        a = TAU * b / 6 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        p1 = trunk_top + D * 0.08 + UP * rng.uniform(0.08, 0.12)
        p2 = p1 + D * 0.08 + Vector((-D.y, D.x, 0)) * rng.uniform(-0.05, 0.05) + UP * rng.uniform(0.08, 0.14)
        p3 = p2 + D * 0.06 + UP * rng.uniform(0.04, 0.08)
        stalk(sh, [trunk_top, p1, p2, p3], [0.011, 0.008, 0.006, 0.004], 5, BARK, lambda s: 0.6 + 0.4 * s)
        for t in range(9):
            q = (t + 1) / 9
            at = (p1.lerp(p2, q * 2) if q < 0.5 else p2.lerp(p3, (q - 0.5) * 2)) + Vector((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), rng.uniform(-0.01, 0.02)))
            ball(sh, PINK if (b + t) % 3 else WHITE, at, 0.022, sides=6, rows=3, squash=0.6, shade=lambda s: 0.75 + 0.25 * s)
    finish("crop_plum_blossom", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Stage 7c2a: the premium side's plants

def stars(img, x0, y0, w, h, n, seed, colour="#FFF6D0", r=(0.8, 2.2)):
    """Tiny bright specks (stars) scattered over a block of the picture."""
    rr = random.Random(seed)
    c = np.array(rgb(colour), np.float32)
    for _ in range(n):
        cx, cy, rad = rr.uniform(0, w), rr.uniform(0, h), rr.uniform(*r)
        ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
        d = smooth(rad, rad * 0.4, np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2))
        img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + c[None, None, :] * d[..., None]


def dragon_fruit():
    """The Lunar dragon fruit tree (the product owner, 29 December 2026: themed and fantastical, red and purple): a
    twisted plum-dark trunk, crimson-to-purple arching stems, glowing pink fruit with gold scales, a gold dragon coiling
    up the trunk to a pearl on top."""
    k.empty_scene()
    rng = random.Random(7301)
    img = np.zeros((512, 512, 4), np.float32)
    paint_band(img, 0, 0, 256, 128, rgb("#6A1456"), rgb("#E23C7E"), 7302, mottle=0.14, streaks=0.45)
    paint_leaf(img, 0, 128, 256, 128, rgb("#5A1070"), rgb("#FF3A5A"), rgb("#FFB0C8"), rgb("#7A1A60"), 7306,
               veins=4, vein_slope=0.8, rib=0.06, rim_w=0.05, vein_w=0.012, mottle=0.06, frill=1)
    paint_band(img, 256, 0, 256, 256, rgb("#2E1230"), rgb("#5A2A58"), 7303, mottle=0.12, streaks=0.4)
    paint_spots(img, 256, 256, 256, 256, rgb("#FF2E78"), rgb("#FFA6D2"), rgb("#FFD84A"), 7304, per=5, rows=6, size=0.1)
    paint_dots(img, 0, 256, 256, 256, rgb("#E8AE2C"), rgb("#FFE48A"), rgb("#B8261C"), 7305, per=6, rows=6, size=0.28)
    mat = shaded_material("dragon_fruit_own", make_image("dragon_fruit_pic", img), clip=True)
    STEM, LEAF, TRUNK, FRUIT, GOLD = (0.0, 0.0, 0.5, 0.25), (0.0, 0.25, 0.5, 0.5), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0), (0.0, 0.5, 0.5, 1.0)
    sh = Sheet("crop_dragon_fruit")
    # (a twisted trunk: three bends)
    top = Vector((0, 0, 0.4))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.025, -0.01, 0.12)), Vector((-0.02, 0.015, 0.26)), top], [0.03, 0.026, 0.022, 0.02], 6, TRUNK, lambda s: 0.6 + 0.4 * s)
    # (the stems: crimson to purple, three-sided, arching out and drooping, their tips curling up; a fruit on most)
    for b in range(7):
        a = TAU * b / 7 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        p1 = top + D * 0.06 + UP * rng.uniform(0.06, 0.09)
        p2 = p1 + D * 0.11 + UP * rng.uniform(0.0, 0.03)
        p3 = p2 + D * 0.07 - UP * rng.uniform(0.07, 0.11)
        p4 = p3 + D * 0.03 + UP * 0.03
        stalk(sh, [top, p1, p2, p3, p4], [0.03, 0.028, 0.024, 0.017, 0.006], 3, STEM, lambda s: 0.55 + 0.45 * s)
        # (flame-shaped crimson and purple leaves along each stem, curling out and up)
        for at, n in ((p1, 2), (p2, 3)):
            leaf_spray(sh, rng, LEAF, at, a, n, 0.085, 0.032, rise=(0.25, 0.6), shade=0.55, spread=0.8, cup=0.3)
        if b % 3 != 2:
            ball(sh, FRUIT, p3 - UP * 0.035, 0.04, sides=7, rows=4, squash=1.2, shade=lambda s: 0.7 + 0.3 * s)
    # (the gold dragon coiling up the trunk, its head turned out, two horns; a gold pearl held high over the stems)
    pts = [Vector((math.cos(q * TAU * 1.6 - 1.2) * 0.058, math.sin(q * TAU * 1.6 - 1.2) * 0.058, 0.03 + 0.32 * q)) for q in [i / 15 for i in range(16)]]
    stalk(sh, pts, [0.01 + 0.014 * (i / 15) for i in range(16)], 6, GOLD, lambda s: 0.7 + 0.3 * s)
    head = pts[-1] + Vector((pts[-1].x, pts[-1].y, 0)).normalized() * 0.05 + UP * 0.03
    stalk(sh, [pts[-1], head], [0.022, 0.024], 6, GOLD, lambda s: 0.7 + 0.3 * s)
    ball(sh, GOLD, head, 0.048, sides=8, rows=4, squash=0.9, shade=lambda s: 0.75 + 0.25 * s)
    for sx in (-1, 1):
        side = Vector((-pts[-1].y, pts[-1].x, 0)).normalized() * sx
        stalk(sh, [head + side * 0.012 + UP * 0.015, head + side * 0.024 + UP * 0.045, head + side * 0.02 + UP * 0.06], [0.006, 0.004, 0.001], 4, STEM, lambda s: 0.8)
    ball(sh, GOLD, top + UP * 0.17, 0.034, sides=8, rows=4, shade=lambda s: 0.9 + 0.1 * s)  # (the gold pearl)
    finish("crop_dragon_fruit", sh, mat, budget=2000)


def moon_cake_blossom():
    """Moon cake blossom (the product owner, 29 December 2026: fantastical, never an ordinary tree): a slim silver trunk,
    a round crown of midnight-blue leaves speckled with stars, golden moon-cake blooms (flat discs with their pressed
    pattern) glowing all over it, and a pale full moon on top (Mid-Autumn's)."""
    k.empty_scene()
    rng = random.Random(7401)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1A2266"), rgb("#3A4CB0"), rgb("#8E9CF2"), rgb("#28308A"), 7402,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    stars(img, 0, 0, 256, 512, 70, 7405)
    paint_dots(img, 256, 256, 256, 256, rgb("#F0AE34"), rgb("#FFE89A"), rgb("#B8701A"), 7403, per=6, rows=6, size=0.32)
    paint_band(img, 256, 0, 256, 128, rgb("#A8A0CC"), rgb("#F0ECFF"), 7404, mottle=0.08, streaks=0.3)
    paint_spots(img, 256, 128, 256, 128, rgb("#F2DA8A"), rgb("#FFF8D8"), rgb("#D8BE72"), 7406, per=5, rows=4, size=0.11)
    mat = shaded_material("moon_cake_blossom_own", make_image("moon_cake_blossom_pic", img), clip=True)
    LEAF, BLOOM, BARK, MOON = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)
    sh = Sheet("crop_moon_cake_blossom")
    c = Vector((0, 0, 0.35))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.02, 0.0, 0.12)), Vector((-0.015, 0.01, 0.24)), c], [0.016, 0.014, 0.012, 0.01], 6, BARK, lambda s: 0.7 + 0.3 * s)
    R = 0.15
    for i in range(80):
        z = 1 - 2 * (i + 0.5) / 80
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.07, 0.085)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.04), 2, 2, LEAF,
             shade_leaf(0.55), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.3, 0.7)))
    # (the blooms: golden moon cakes facing out and up all over the crown, bigger than before)
    for i in range(12):
        z = 0.75 - 1.2 * (i + 0.5) / 12
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + 0.7
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        ball(sh, BLOOM, c + D * (R * 1.05), 0.042, sides=8, rows=3, squash=0.45, shade=lambda s: 0.8 + 0.2 * s)
    # (a pale full moon on a slim stem over the crown: Mid-Autumn's)
    m0 = c + UP * 0.25
    stalk(sh, [c + UP * 0.12, m0 - UP * 0.05], [0.006, 0.005], 4, BARK, lambda s: 0.8)
    ball(sh, MOON, m0, 0.058, sides=12, rows=6, shade=lambda s: 0.92 + 0.08 * s)  # (a pale full moon, soft craters)
    finish("crop_moon_cake_blossom", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Stage 7g2: Mid-Autumn's two crops (looking like themselves: their premium twins are the fantastical ones)

def pomelos():
    """Pomelos (about 0.62 m): a little tree, a loose crown of big glossy dark leaves, a few huge pale yellow-green
    pomelos hanging round its lower front, pear-round. (Not the mandarins' many small orange balls.)"""
    k.empty_scene()
    rng = random.Random(7501)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1A5226"), rgb("#3E8A3A"), rgb("#9CCB78"), rgb("#25622E"), 7503,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 256, rgb("#B8CC4E"), rgb("#EEF08E"), rgb("#FFFFE0"), 7504, at=(0.3, 0.7), size=0.22)
    paint_band(img, 256, 0, 256, 256, rgb("#5A4232"), rgb("#7E644E"), 7505, mottle=0.1, streaks=0.3)
    mat = shaded_material("pomelo_own", make_image("pomelo_pic", img), clip=True)
    LEAF, FRUIT, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_pomelos")
    c = Vector((0, 0, 0.45))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.02, 0.017, 0.014])
    R = 0.17
    # (a full crown: leaves from its middle to its edge, so it never reads as a see-through ring (the full review))
    for i in range(100):
        z = 1 - 2 * (i + 0.5) / 100
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.085, 0.1)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.05), 2, 2, LEAF,
             shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.35, 0.75)))
    # (the pomelos: few and big, hanging round the crown's lower front and sides, pear-round)
    for i in range(6):
        a = -math.pi / 2 + (i - 2.5) * 0.75 + rng.uniform(-0.1, 0.1)
        D = Vector((math.cos(a), math.sin(a), 0))
        at = c + D * (R * 0.95) - UP * rng.uniform(0.05, 0.12)
        stalk(sh, [at + UP * 0.07, at + UP * 0.045], [0.004, 0.004], 4, BARK, lambda s: 0.7)
        ball(sh, FRUIT, at, 0.052, sides=8, rows=5, squash=1.12, shade=lambda s: 0.62 + 0.38 * s)
    finish("crop_pomelos", sh, mat, budget=2000)


def osmanthus():
    """Osmanthus (about 0.55 m): a dense round little tree of narrow dark glossy leaves, clusters of tiny golden-orange
    flowers tucked all over it. (Not the plum blossom's bare twigs, nor the mandarins' fruit: tiny gold flowers.)"""
    k.empty_scene()
    rng = random.Random(7601)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#16442A"), rgb("#2E6A3A"), rgb("#7EAE74"), rgb("#1E5230"), 7603,
               veins=3, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 256, rgb("#E89A1E"), rgb("#FFD45A"), rgb("#FFF4C0"), 7604, at=(0.4, 0.6), size=0.3)
    paint_band(img, 256, 0, 256, 256, rgb("#4E3A2C"), rgb("#6E5444"), 7605, mottle=0.1, streaks=0.3)
    mat = shaded_material("osmanthus_own", make_image("osmanthus_pic", img), clip=True)
    LEAF, FLOWER, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_osmanthus")
    c = Vector((0, 0, 0.36))
    tree(sh, rng, BARK, Vector((0, 0, -0.02)), c, [0.016, 0.013, 0.011])
    R = 0.15
    for i in range(100):
        z = 1 - 2 * (i + 0.5) / 100
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.06, 0.072)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.03), 2, 2, LEAF,
             shade_leaf(0.5), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.4, 0.75)))
    # (the flowers: little golden clusters of four, all over the crown's outer side)
    for i in range(15):
        z = 0.8 - 1.5 * (i + 0.5) / 15
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + 0.3
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        base = c + D * (R * 1.0)
        for j in range(3):
            off = Vector((rng.uniform(-0.012, 0.012), rng.uniform(-0.012, 0.012), rng.uniform(-0.008, 0.012)))
            ball(sh, FLOWER, base + off, 0.013, sides=4, rows=3, shade=lambda s: 0.8 + 0.2 * s)
    finish("crop_osmanthus", sh, mat, budget=2000)


# ---------------------------------------------------------------------------
# Stage 7g3: Mid-Autumn's premium plants (the product owner: "fantasy is the key for these limited and special seeds")

def moonlit_pomelo():
    """The Moonlit pomelo tree (the pomelos' twin, about 0.65 m): a silver tree with pale silvery-blue leaves, hung with
    glowing pale-blue pomelos like little full moons, a small jade rabbit sitting at its foot. (Never green: a night
    tree.)"""
    k.empty_scene()
    rng = random.Random(7701)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#6A7EB8"), rgb("#A8C0F0"), rgb("#E8F0FF"), rgb("#7C90C8"), 7703,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    stars(img, 0, 0, 256, 512, 40, 7706, colour="#FFFFFF")
    paint_spots(img, 256, 256, 256, 256, rgb("#6FB0F0"), rgb("#BFE4FF"), rgb("#4E8ED8"), 7704, per=5, rows=5, size=0.12)  # (a clear moon-blue, never white)
    paint_band(img, 256, 0, 256, 128, rgb("#A8AEC4"), rgb("#E8EAF4"), 7705, mottle=0.08, streaks=0.35)
    paint_shine(img, 256, 128, 256, 128, rgb("#2E9A6A"), rgb("#7AE0B0"), rgb("#E0FFF0"), 7707, at=(0.4, 0.5), size=0.3)
    mat = shaded_material("moonlit_pomelo_own", make_image("moonlit_pomelo_pic", img), clip=True)
    LEAF, MOON, BARK, JADE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.5)
    sh = Sheet("crop_moonlit_pomelo")
    c = Vector((0, 0, 0.45))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.025, 0.0, 0.15)), Vector((-0.02, 0.01, 0.3)), c], [0.022, 0.019, 0.016, 0.013], 6, BARK, lambda s: 0.75 + 0.25 * s)
    R = 0.17
    # (a full crown: leaves from its middle to its edge, so it never reads as a see-through ring (the full review))
    for i in range(100):
        z = 1 - 2 * (i + 0.5) / 100
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.085, 0.1)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.05), 2, 2, LEAF,
             shade_leaf(0.7), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.35, 0.75)))
    # (the moons: glowing pale-blue pomelos hanging round its lower front)
    for i in range(6):
        a = -math.pi / 2 + (i - 2.5) * 0.75 + rng.uniform(-0.1, 0.1)
        D = Vector((math.cos(a), math.sin(a), 0))
        at = c + D * (R * 0.95) - UP * rng.uniform(0.05, 0.12)
        stalk(sh, [at + UP * 0.07, at + UP * 0.045], [0.004, 0.004], 4, BARK, lambda s: 0.85)
        ball(sh, MOON, at, 0.054, sides=10, rows=6, shade=lambda s: 0.8 + 0.2 * s)
    # (a small jade rabbit sitting at its foot, facing you)
    fx, fy = -0.14, -0.16
    ball(sh, JADE, Vector((fx, fy, 0.05)), 0.052, sides=8, rows=5, squash=1.05, shade=lambda s: 0.75 + 0.25 * s)
    ball(sh, JADE, Vector((fx, fy - 0.02, 0.125)), 0.038, sides=8, rows=5, shade=lambda s: 0.8 + 0.2 * s)
    for sx in (-1, 1):  # (two tall ears, spread a little)
        stalk(sh, [Vector((fx + sx * 0.015, fy - 0.015, 0.15)), Vector((fx + sx * 0.03, fy - 0.01, 0.215)), Vector((fx + sx * 0.035, fy - 0.005, 0.25))], [0.011, 0.009, 0.003], 5, JADE, lambda s: 0.85)
    finish("crop_moonlit_pomelo", sh, mat, budget=2000)


def moon_palace_osmanthus():
    """The Moon palace osmanthus (the osmanthus' twin, about 0.7 m): a silver-white tree, a dense crown of pale leaves
    glowing with golden osmanthus, and over it a little moon palace floating on a cloud: a round pale moon behind a tiny
    red-and-gold roofed hall. (Never green: the moon's own tree.)"""
    k.empty_scene()
    rng = random.Random(7801)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#B8B4D8"), rgb("#E8E6F8"), rgb("#FFFFFF"), rgb("#C8C4E4"), 7803,
               veins=3, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05, frill=1)
    paint_shine(img, 256, 256, 256, 256, rgb("#F2B02A"), rgb("#FFE47A"), rgb("#FFF8D8"), 7804, at=(0.4, 0.6), size=0.3)
    paint_band(img, 256, 0, 256, 128, rgb("#D8D4E8"), rgb("#FAF8FF"), 7805, mottle=0.08, streaks=0.3)
    paint_band(img, 256, 128, 256, 64, rgb("#B83A2E"), rgb("#E0584A"), 7806, mottle=0.06, streaks=0.2)
    paint_shine(img, 256, 192, 256, 64, rgb("#F6E8B8"), rgb("#FFFCEC"), rgb("#FFFFFF"), 7807, at=(0.4, 0.5), size=0.3)
    mat = shaded_material("moon_palace_osmanthus_own", make_image("moon_palace_osmanthus_pic", img), clip=True)
    LEAF, GOLD, BARK, RED, MOON = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.375), (0.5, 0.375, 1.0, 0.5)
    sh = Sheet("crop_moon_palace_osmanthus")
    c = Vector((0, 0, 0.34))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.018, 0.0, 0.12)), Vector((-0.012, 0.01, 0.24)), c], [0.016, 0.014, 0.012, 0.01], 6, BARK, lambda s: 0.8 + 0.2 * s)
    R = 0.14
    for i in range(70):
        z = 1 - 2 * (i + 0.5) / 70
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.06, 0.072)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))], oval(0.03), 2, 2, LEAF,
             shade_leaf(0.75), cup=0.25, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.4, 0.75)))
    for i in range(14):
        z = 0.8 - 1.5 * (i + 0.5) / 14
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + 0.3
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        for j in range(3):
            off = Vector((rng.uniform(-0.012, 0.012), rng.uniform(-0.012, 0.012), rng.uniform(-0.008, 0.012)))
            ball(sh, GOLD, c + D * R + off, 0.015, sides=4, rows=3, shade=lambda s: 0.9 + 0.1 * s)
    # (the moon palace floating over it: a cloud, a round pale moon behind, a tiny hall with a red-and-gold roof)
    p0 = c + UP * 0.25
    stalk(sh, [c + UP * 0.12, p0 - UP * 0.03], [0.004, 0.003], 4, BARK, lambda s: 0.9)
    ball(sh, BARK, p0, 0.05, sides=8, rows=4, squash=0.35, shade=lambda s: 0.85 + 0.15 * s)
    ball(sh, MOON, p0 + Vector((0, 0.06, 0.09)), 0.07, sides=12, rows=6, shade=lambda s: 0.92 + 0.08 * s)
    # (the hall, bigger to read at plot size (the full review): white walls, two tiers of wide red roof, gold ridges, a gold top)
    hall = p0 + Vector((0, -0.04, 0.0))
    ball(sh, BARK, hall + UP * 0.045, 0.05, sides=4, rows=2, squash=0.8, shade=lambda s: 0.95)
    ball(sh, RED, hall + UP * 0.088, 0.078, sides=4, rows=2, squash=0.32, shade=lambda s: 0.9)
    ball(sh, GOLD, hall + UP * 0.1, 0.06, sides=4, rows=2, squash=0.12, shade=lambda s: 0.95)
    ball(sh, BARK, hall + UP * 0.118, 0.03, sides=4, rows=2, squash=0.8, shade=lambda s: 0.95)
    ball(sh, RED, hall + UP * 0.142, 0.052, sides=4, rows=2, squash=0.34, shade=lambda s: 0.9)
    ball(sh, GOLD, hall + UP * 0.172, 0.016, sides=4, rows=2, shade=lambda s: 0.95)
    finish("crop_moon_palace_osmanthus", sh, mat, budget=2000)


mandarins()
plum_blossom()
moonlit_pomelo()
moon_palace_osmanthus()
pomelos()
osmanthus()
dragon_fruit()
moon_cake_blossom()
