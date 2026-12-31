"""The Farm's precious crops (docs/design/GARDEN_FARM_PRD.md stage 4d: bought with golden beans). A Model Script: see
docs/BLENDER.md. As models/farm_crops_3.py's (now gone): the ripe plant only (no mound: the farm's one shared mound goes under it),
its foot at the soil (z = 0), one material of its own, crop_kit.py's helpers. Storybook crops of Sunrise's own
(docs/SUNRISE_NATURE_ART.md's painterly look; never another game's names or look).

Each crop's reference first (what makes it read as itself, beside its look-alikes):

  crop_dusk_melon    a round pale melon (about 0.3 m across) lying on the soil: cream-lilac skin with silver
                     crescent-moon marks that glow softly at dusk and night (their own glow picture, low), a short
                     curled stalk; its vine with blue-green lobed leaves (pale veins), a curled tendril, a small pale
                     flower. (Not the melon: pale lilac with crescents, no net; not the watermelon: no stripes, not
                     green; not a golden crop: never gold.)
  crop_glass_roses   a rose bush (about 0.36 m) like the roses' but storybook: its five roses' petals painted like
                     glass (pale aqua to lilac, bright white highlights and a darker outline: opaque, never see-through:
                     phones and the farm's pictures), silvery blue-green leaves and stems. (Not the roses: pale glassy
                     petals, never red.)
  crop_wishing_berries  a vine on a little willow arch (about 0.75 m): blue-green leaves, clusters of silver-white
                     star-shaped berries (five points) with a star shimmer and a soft glow at night. (Not the grapes:
                     silver-white stars on an arch; never gold (gold means a golden crop).) Its vine alone,
                     crop_wishing_berries_vine, is drawn between its crops (3 crops).

Materials (each name one model's): dusk_melon_own, glass_rose_own, wishing_berry_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_4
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


def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


# ---------------------------------------------------------------------------
# Dusk melon

def crescents(w, h, seed, n_round=5, rows=3):
    """Where the crescent-moon marks are on the skin (u round, v top to bottom): 0 to 1, soft edged."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    rng = random.Random(seed)
    mark = np.zeros((h, w), np.float32)
    for row in range(rows):
        for i in range(n_round):
            cu = (i + 0.5 * (row % 2) + rng.uniform(-0.12, 0.12)) / n_round
            cv = 0.25 + 0.25 * row + rng.uniform(-0.04, 0.04)
            r = rng.uniform(0.045, 0.06)
            # (u wraps round the melon; v is about twice as long on the picture's half: kept round on the skin)
            du = ((u - cu + 0.5) % 1.0 - 0.5) * 1.0
            dv = (v - cv) * 0.55
            d1 = np.sqrt(du ** 2 + dv ** 2)
            off = r * 0.45
            a = rng.uniform(0, TAU)
            d2 = np.sqrt((du - off * math.cos(a)) ** 2 + (dv - off * math.sin(a)) ** 2)
            moon = smooth(r + 0.006, r - 0.004, d1) * smooth(r * 0.82 - 0.004, r * 0.82 + 0.006, d2)
            mark = np.maximum(mark, moon)
    return mark


def paint_dusk_skin(img, glow, x0, y0, w, h, seed):
    """Cream-lilac skin, a soft mottle, darker towards the soil; silver crescents with a lilac rim (and the glow picture:
    the crescents only)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    n1 = noise((h, w), seed, w * 0.1)
    n2 = noise((h, w), seed + 1, w * 0.035)
    skin_hi, skin_lo = rgb("#D9CCEC"), rgb("#9483BF")
    col = skin_hi * (1 - 0.6 * v[..., None]) + skin_lo * (0.6 * v[..., None])
    col = col * (0.9 + 0.14 * n1[..., None]) * (0.96 + 0.07 * n2[..., None])
    mark = crescents(w, h, seed + 2)
    rim = smooth(0.0, 0.5, mark) * smooth(1.0, 0.6, mark)
    silver, lilac = rgb("#F4F6FF"), rgb("#6F5FA8")
    col = col * (1 - 0.5 * rim[..., None]) + lilac[None, None, :] * (0.5 * rim[..., None])
    col = col * (1 - mark[..., None]) + silver[None, None, :] * mark[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = (rgb("#DCE4FF")[None, None, :] * mark[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def dusk_melon():
    k.empty_scene()
    rng = random.Random(441)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    paint_leaf(img, 0, 0, 256, 512, rgb("#244E4E"), rgb("#4F8A80"), rgb("#CFE6DE"), rgb("#5E9A8E"), 443,
               veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.018, mottle=0.1, frill=5, cut=0.12)
    paint_dusk_skin(img, glow, 256, 192, 256, 320, 444)
    paint_band(img, 256, 64, 256, 128, rgb("#3D6660"), rgb("#79A89C"), 445, mottle=0.08, streaks=0.1)
    paint_band(img, 256, 0, 256, 64, rgb("#E9E2FF"), rgb("#FFFFFF"), 446, mottle=0.05)
    mat = shaded_material("dusk_melon_own", make_image("dusk_melon_pic", img), clip=True)
    glowing(mat, make_image("dusk_melon_glow", glow), 0.6)
    LEAF, SKIN, VINE, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)
    sh = Sheet("crop_dusk_melon")
    R = 0.15
    ball(sh, SKIN, Vector((-0.02, 0.0, R * 0.9)), R, sides=18, rows=9, squash=0.92,
         shade=lambda s: 0.72 + 0.28 * math.sin(math.pi * min(1.0, s * 1.15)) ** 0.5)
    top = Vector((-0.02, 0.0, R * 1.78))
    curl = [top + Vector((0.012 * math.cos(t * 7), 0.012 * math.sin(t * 7), 0.01 + 0.035 * t)) for t in [i / 7 for i in range(8)]]
    stalk(sh, curl, [0.008, 0.007, 0.006, 0.005, 0.005, 0.004, 0.004, 0.003], 5, VINE, lambda s: 0.8, cap_top=True)
    vine = [Vector((0.1, 0.03, 0.012)), Vector((0.22, 0.09, 0.012)), Vector((0.27, 0.22, 0.01)), Vector((0.15, 0.31, 0.008)), Vector((-0.06, 0.28, 0.006))]
    stalk(sh, vine, [0.008, 0.007, 0.006, 0.005, 0.004], 5, VINE, lambda s: 0.65 + 0.35 * s)
    for i, (at, a, size) in enumerate([(vine[1], 5.8, 0.16), (vine[2], 0.7, 0.16), (vine[3], 1.6, 0.15), (vine[4], 2.6, 0.14),
                                       (Vector((-0.17, -0.15, 0.008)), 3.9, 0.15)]):
        leaf(sh, a, [(0.0, 0.0), (size * 0.15, size * 0.32), (size * 0.5, size * 0.4), (size * 0.85, size * 0.28), (size, size * 0.2)],
             lobed(size * 0.9), 4, 6, LEAF, shade_leaf(0.55), cup=0.3, flare=0.2, ruffle=0.004, round_tip=0.4,
             twist=rng.uniform(-0.4, 0.4), phase=i * 1.4, base=tuple(Vector(at) + Vector((0, 0, 0.004))))
    tendril = [vine[2] + Vector((0.018 * math.cos(t * 6), 0.018 * math.sin(t * 6), 0.012 + 0.03 * t)) for t in [i / 8 for i in range(9)]]
    stalk(sh, tendril, [0.002] * len(tendril), 4, VINE, lambda s: 0.8)
    c = vine[3] + Vector((0, 0, 0.03))
    for p in range(5):
        leaf(sh, TAU * p / 5, [(0.0, 0.0), (0.011, 0.004), (0.02, 0.0)], lambda s: 0.004 + 0.011 * math.sin(math.pi * s), 1, 2,
             FLOWER, lambda s, a: 0.95, cup=0.15, round_tip=1.0, base=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_dusk_melon", opts, budget=1800, smooth_angle=60, keep_origin=True)

def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


# ---------------------------------------------------------------------------
# Glass roses

def paint_glass(img, x0, y0, w, h, seed):
    """Petals painted like glass (u across, v from the petal's foot to its rim): deep lilac at the foot to pale aqua,
    bright white streaks of light, a darker outline at the rim (opaque)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.08)
    foot, mid, rim = rgb("#8C7CC8"), rgb("#BFE6EC"), rgb("#4E5C9A")
    col = foot * (1 - v[..., None]) + mid * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    streak = smooth(0.06, 0.0, np.abs(((u * 3.0 + v * 0.8 + 0.15 * n) % 1.0) - 0.5) - 0.38) * smooth(0.2, 0.5, v) * smooth(1.0, 0.75, v)
    col = col * (1 - 0.8 * streak[..., None]) + np.ones(3)[None, None, :] * (0.8 * streak[..., None])
    edge = smooth(0.88, 0.97, v)
    col = col * (1 - 0.75 * edge[..., None]) + rim[None, None, :] * (0.75 * edge[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def glass_roses():
    k.empty_scene()
    rng = random.Random(451)
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#21474C"), rgb("#4C8486"), rgb("#B6D8D8"), rgb("#3E7476"), 453,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.1, frill=11, cut=0.06)
    paint_glass(img, 256, 256, 256, 256, 454)
    paint_band(img, 256, 96, 256, 160, rgb("#3A6466"), rgb("#7FA8A6"), 455, mottle=0.06, streaks=0.1)
    paint_band(img, 256, 0, 256, 96, rgb("#4C5A5C"), rgb("#8E9C9A"), 456, mottle=0.08, streaks=0.2)
    mat = shaded_material("glass_rose_own", make_image("glass_rose_pic", img), clip=True)
    LEAF, PETAL, GREEN, WOOD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0, 1.0, 0.1875)
    sh = Sheet("crop_glass_roses")
    tips = []
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.28, 0.36)
        out = rng.uniform(0.09, 0.15)
        foot = Vector((0, 0, -0.01))
        mid = foot + D * out * 0.45 + UP * h * 0.55
        tip = foot + D * out + UP * h
        stalk(sh, [foot, mid, tip], [0.008, 0.006, 0.004], 5, WOOD, lambda s: 0.7 + 0.3 * s)
        tips.append(tip)
        for t in (0.22, 0.42, 0.62, 0.8):
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            la = a + rng.choice((-1, 1)) * 1.1
            for j, d in enumerate((-0.5, 0.0, 0.5)):
                size = 0.062 if j == 1 else 0.05
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.4, size * 0.15), (size, size * 0.05)], oval(size * 0.62), 2, 3, LEAF,
                     shade_leaf(0.6), cup=0.25, flare=0.15, round_tip=0.6, twist=rng.uniform(-0.3, 0.3), phase=i + j, base=tuple(at))
    # five glass roses: a tight cup, then two rings of petals round it (a little bigger than the roses': the treasure)
    for i, tip in enumerate(tips):
        c = tip + Vector((0, 0, 0.005))
        lathe_grid(sh, [(0.008, 0.0), (0.021, 0.015), (0.026, 0.034), (0.016, 0.044), (0.0, 0.039)], 8, PETAL,
                   lambda s: 0.6 + 0.4 * s, at=tuple(c))
        for ring, (n, ln, w, up) in enumerate([(5, 0.04, 0.042, 0.037), (6, 0.054, 0.05, 0.024)]):
            for j in range(n):
                a = TAU * (j + 0.5 * ring) / n + rng.uniform(-0.1, 0.1)
                leaf(sh, a, [(0.0, 0.0), (ln * 0.4, up * 0.7), (ln * 0.8, up), (ln, up * 0.75)], lambda s, w=w: 0.006 + w * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.7,
                     2, 3, PETAL, lambda s, a_: 0.7 + 0.3 * s, cup=0.5, flare=0.25, round_tip=0.9, base=tuple(c + Vector((0, 0, 0.004 * ring))))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_glass_roses", opts, budget=1900, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Wishing berries

def paint_stars(img, glow, x0, y0, w, h, seed):
    """The berries' skin: silver-white with a soft lilac shade and little four-pointed glints (and the glow picture:
    the glints and a faint sheen)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.1)
    hi, lo = rgb("#FFFFFF"), rgb("#C6C2E2")
    col = hi * (1 - 0.6 * v[..., None]) + lo * (0.6 * v[..., None])
    col = col * (0.95 + 0.06 * n[..., None])
    rng = random.Random(seed)
    glint = np.zeros((h, w), np.float32)
    for _ in range(26):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(5, 11)
        dx, dy = np.abs(xx - cx), np.abs(yy - cy)
        glint = np.maximum(glint, smooth(r, 0.0, dx * 3 + dy) * smooth(r, 0.0, dy * 3 + dx) * 0 + np.maximum(smooth(1.6, 0.0, dy) * smooth(r, 0.0, dx), smooth(1.6, 0.0, dx) * smooth(r, 0.0, dy)))
    col = col * (1 - glint[..., None]) + rgb("#FFFDF0")[None, None, :] * glint[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#E8ECFF")[None, None, :] * (0.25 + 0.75 * glint[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def wishing_berries(berries=True):
    """The vine on its willow arch with its star berries; berries=False: the vine alone, between its crops."""
    k.empty_scene()
    rng = random.Random(461)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    paint_leaf(img, 0, 0, 256, 512, rgb("#23504A"), rgb("#55907E"), rgb("#C3E2D6"), rgb("#4A8472"), 463,
               veins=5, vein_slope=1.2, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.1, frill=6, cut=0.14)
    paint_stars(img, glow, 256, 256, 256, 256, 464)
    paint_band(img, 256, 96, 256, 160, rgb("#9C8A68"), rgb("#D8C8A2"), 465, mottle=0.08, streaks=0.25, power=0.6)
    paint_band(img, 256, 0, 256, 96, rgb("#4C4234"), rgb("#86745A"), 466, mottle=0.1, streaks=0.3)
    mat = shaded_material("wishing_berry_own", make_image("wishing_berry_pic", img), clip=True)
    glowing(mat, make_image("wishing_berry_glow", glow), 0.5)
    LEAF, BERRY, WILLOW, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0, 1.0, 0.1875)
    sh = Sheet("crop_wishing_berries" if berries else "crop_wishing_berries_vine")
    H, X = 0.72, 0.24
    # the willow arch: two bent rods, crossing at the top
    for sgn in (-1, 1):
        arch = [Vector((sgn * X, 0.0, -0.02)), Vector((sgn * X * 1.02, 0.0, H * 0.5)), Vector((sgn * X * 0.75, 0.0, H * 0.88)), Vector((0.0, 0.0, H)), Vector((-sgn * X * 0.35, 0.0, H * 0.96))]
        stalk(sh, arch, [0.011, 0.01, 0.009, 0.008, 0.006], 5, WILLOW, lambda s: 0.75 + 0.25 * s)
    # the vine twining up one side and over the top
    vine = [Vector((X * 0.9, 0.03, -0.02)), Vector((X * 1.08, 0.02, 0.18)), Vector((X * 1.02, 0.0, 0.4)), Vector((X * 0.8, -0.01, 0.62)),
            Vector((X * 0.2, 0.01, H - 0.01)), Vector((-X * 0.5, 0.0, H * 0.9)), Vector((-X * 0.95, 0.01, 0.5))]
    stalk(sh, vine, [0.014, 0.012, 0.01, 0.009, 0.008, 0.007, 0.006], 6, BARK, lambda s: 0.65 + 0.35 * s)

    def palm(w):
        return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.03 + s * 0.97)) ** 0.5

    spots = [(vine[1], 1.2), (vine[2], 4.6), (vine[2], 1.4), (vine[3], 4.8), (vine[4], 1.6), (vine[4], 4.4), (vine[5], 1.3), (vine[5], 4.7), (vine[6], 1.5), (vine[6], 4.5)]
    for i, (at, a) in enumerate(spots):
        size = rng.uniform(0.1, 0.13)
        leaf(sh, a + rng.uniform(-0.25, 0.25), [(0.0, 0.0), (size * 0.2, size * 0.12), (size * 0.6, size * 0.04), (size, -size * 0.2)],
             palm(size * 0.9), 4, 5, LEAF, shade_leaf(0.55), cup=0.25, flare=0.2, ruffle=0.003, round_tip=0.35,
             twist=rng.uniform(-0.5, 0.5), phase=i * 1.3, base=tuple(at))
    # the berries: clusters of five-pointed stars hanging from the vine on short stems
    if berries:
        mids = [vine[2].lerp(vine[3], 0.5), vine[3], vine[3].lerp(vine[4], 0.5), vine[4], vine[5], vine[5].lerp(vine[6], 0.5)]
        for i, at in enumerate(mids):
            top = Vector(at) + Vector((0.0, (0.04 if i % 2 else -0.04), -0.02))
            stalk(sh, [Vector(at), top], [0.003, 0.0025], 4, BARK, lambda s: 0.8)
            for j in range(5):
                a = TAU * j / 5 + i
                g = top + Vector((0.036 * math.cos(a), 0.036 * math.sin(a), -0.03 - 0.018 * (j % 3)))
                r = 0.027
                # (a five-pointed star, plump: its points out round its middle, its faces to the front and back)
                lathe_grid(sh, [(0.0, -r * 0.45), (r, 0.0), (0.0, r * 0.45)], 10, BERRY, lambda s: 0.82 + 0.18 * s, at=tuple(g),
                           wobble=lambda th, s, p=rng.uniform(0, TAU): (0.5 + 0.5 * math.cos(5 * th + p), 0.0))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_wishing_berries" if berries else "crop_wishing_berries_vine", opts, budget=3200, smooth_angle=60, keep_origin=True)


dusk_melon()
glass_roses()
wishing_berries()
wishing_berries(berries=False)
