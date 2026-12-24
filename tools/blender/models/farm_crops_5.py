"""The Farm's special plants (docs/design/GARDEN_FARM_PRD.md, "The contract: stage S"): stage S2's honey bush and stage
S3's marigolds, clover patch and lantern tree (grapes are farm_crops_2.py's). A Model Script: see docs/BLENDER.md. As models/farm_crops_4.py's: the plant only (no mound: the
farm's one shared mound goes under it), its foot at the soil (z = 0), one material of its own, crop_kit.py's helpers.
Storybook plants of Sunrise's own (docs/SUNRISE_NATURE_ART.md's painterly look; never another game's names or look).

Each plant's reference first (what makes it read as itself, beside its look-alikes):

  crop_honey_bush       a round leafy shrub (about 0.45 m tall, 0.5 m across: knee high, SIZES.md): many thin woody
                        stems fanning up from its foot, each with little narrow sage-green leaves in threes all along
                        it; ripe, every stem's tip a cluster of bright golden-yellow pea flowers, and under each
                        cluster two glossy amber honey drops that glow softly at dusk. (Not the blueberries: no berries,
                        a dome of thin stems with gold flowers; not the sunflowers or a golden crop: small yellow
                        flowers on a green bush, amber drops, never a gold tint.) Its bees are World's own (draw.js),
                        never part of the model.
  crop_honey_bush_bare  the same bush between its crops: its leaves, and at each stem's tip a few small closed green
                        buds (no flowers, no honey).
  crop_marigolds        a low clump (about 0.32 m tall, 0.42 m across): a dozen stems with ferny, finely cut dark green
                        leaves, each topped by a round ruffled pompom bloom, orange to gold, glowing a little at dusk.
                        (Not the sunflowers: low, many small round ruffled blooms, no big disc; not the honey bush: a low
                        clump of fern-cut leaves, orange pompoms, no amber drops.) Its _bare between crops: the leaves and
                        small green buds.
  crop_clover           a low mound of clover (about 0.17 m tall, 0.49 m across): many trefoils (three heart-shaped
                        leaflets, a pale chevron on each) on short stems, a few four-leaf ones with a faint gold edge,
                        round white-and-pink clover heads on taller stems. (Not the cress: big three-part leaves, round
                        pink heads.) Its sparkles are World's own (draw.js), never part of the model. Its _bare: the
                        leaves alone.
  crop_lantern_tree     a little tree (about 0.76 m tall, its crown 0.69 m across: one to a plot): a slim
                        trunk, five branches, a round crown of heart-shaped leaves, ten papery orange lantern fruits
                        hanging (each a five-ribbed husk), glowing softly (World makes them glow more at night). (Not the
                        dusk melon: a tree, orange paper lanterns hanging; not a golden crop: orange, never gold.) Its
                        _bare: the tree alone.

Materials (each name one model's): honey_bush_own, marigold_own, clover_own, lantern_tree_own.

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_crops_5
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


def narrow(w):
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.8


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


def paint_honey(img, glow, x0, y0, w, h, seed):
    """The honey drops: deep amber at the bottom to clear gold at the top, a bright highlight (and the glow picture: the
    honey's warm light, soft)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    lo, hi = rgb("#B4580C"), rgb("#FFC447")
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.08 * n[..., None])
    shine = smooth(0.16, 0.02, np.sqrt((u - 0.3) ** 2 * 4 + (v - 0.7) ** 2))
    col = col * (1 - shine[..., None]) + rgb("#FFF6D8")[None, None, :] * shine[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFB43C")[None, None, :] * (0.35 + 0.4 * v[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def honey_bush(ripe=True):
    """The honey bush: ripe, with its golden flowers and honey drops; ripe=False: the bush alone, buds at its tips."""
    k.empty_scene()
    rng = random.Random(521)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # (left: a narrow sage-green leaf; right, top: golden petals; then the honey; then the bark and the buds)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E5E36"), rgb("#7FA06A"), rgb("#C9DDB0"), rgb("#6E9058"), 523,
               veins=4, vein_slope=1.4, rib=0.07, rim_w=0.06, vein_w=0.014, mottle=0.1)
    paint_band(img, 256, 352, 256, 160, rgb("#E9A812"), rgb("#FFE36A"), 524, mottle=0.06, streaks=0.35, power=0.7)
    paint_honey(img, glow, 256, 192, 256, 160, 525)
    paint_band(img, 256, 96, 256, 96, rgb("#4E7A3A"), rgb("#8DB868"), 526, mottle=0.1, streaks=0.2)
    paint_band(img, 256, 0, 256, 96, rgb("#5A4230"), rgb("#8E6E50"), 527, mottle=0.1, streaks=0.3)
    mat = shaded_material("honey_bush_own", make_image("honey_bush_pic", img), clip=True)
    glowing(mat, make_image("honey_bush_glow", glow), 0.35)
    LEAF, PETAL, HONEY, BUD, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.6875, 1.0, 1.0), (0.5, 0.375, 1.0, 0.6875), (0.5, 0.1875, 1.0, 0.375), (0.5, 0.0, 1.0, 0.1875)
    sh = Sheet("crop_honey_bush" if ripe else "crop_honey_bush_bare")
    n_stems = 9
    tips = []

    def along(path, t):
        """A point a share t along a path of points (each part the same share)."""
        n = len(path) - 1
        i = min(n - 1, int(t * n))
        return path[i].lerp(path[i + 1], t * n - i)

    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        inner = i % 3 == 0  # (every third stands nearly upright in the middle: a dome, not a ring)
        out = 0.06 if inner else rng.uniform(0.16, 0.2)
        h = rng.uniform(0.42, 0.46) if inner else rng.uniform(0.32, 0.38)
        # (each stem arches out and up: foot, a bend, its shoulder, its tip turning upward)
        path = [D * 0.015 + Vector((0, 0, -0.01)), D * out * 0.45 + UP * h * 0.38, D * out * 0.85 + UP * h * 0.75, D * out + UP * h]
        stalk(sh, path, [0.007, 0.006, 0.004, 0.003], 5, BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((path[-1], a))
        # (narrow leaves in threes all along it, thicker toward the top: a full, round canopy)
        for j, t in enumerate((0.3, 0.42, 0.53, 0.63, 0.72, 0.81, 0.9)):
            at = along(path, t)
            la = a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.4, 0.4)
            for d in (-0.7, 0.0, 0.7):
                size = rng.uniform(0.08, 0.1) * (1.1 - 0.3 * abs(t - 0.65))
                rise = rng.uniform(0.1, 0.35)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.05))], narrow(size * 0.36), 2, 2, LEAF,
                     shade_leaf(0.55), cup=0.2, flare=0.1, round_tip=0.5, twist=rng.uniform(-0.5, 0.5), phase=i + j, base=tuple(at))
    for i, (tip, a) in enumerate(tips):
        if ripe:
            # (a cluster of five golden pea flowers, open cups looking out and up)
            for f in range(5):
                fa = a + f * TAU / 5 + i
                c = tip + Vector((0.024 * math.cos(fa), 0.024 * math.sin(fa), 0.008 * (f % 2) - 0.004))
                lathe_grid(sh, [(0.0, -0.005), (0.013, 0.005), (0.02, 0.019)], 5, PETAL, lambda s: 0.75 + 0.25 * s, at=tuple(c),
                           wobble=lambda th, s, p=fa: (1.0 + 0.25 * math.cos(3 * th + p) * s, 0.0))
            # (two glossy amber honey drops hanging under it)
            for b in range(2):
                ba = a + 1.3 + b * 2.4
                c = tip + Vector((0.02 * math.cos(ba), 0.02 * math.sin(ba), -0.032 - 0.012 * b))
                lathe_grid(sh, [(0.0, -0.017), (0.01, -0.009), (0.009, 0.002), (0.0, 0.011)], 5, HONEY, lambda s: 0.8 + 0.2 * s, at=tuple(c))
        else:
            # (between its crops: three small closed green buds at the tip)
            for f in range(3):
                fa = a + f * TAU / 3 + i
                c = tip + Vector((0.013 * math.cos(fa), 0.013 * math.sin(fa), 0.004 * f))
                lathe_grid(sh, [(0.0, -0.007), (0.007, -0.001), (0.005, 0.007), (0.0, 0.01)], 5, BUD, lambda s: 0.7 + 0.3 * s, at=tuple(c))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_honey_bush" if ripe else "crop_honey_bush_bare", opts, budget=3500, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def heartw(w):
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a clover head's florets): u round, v along."""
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


def glow_band(glow, x0, y0, w, h, colour, power):
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb(colour)[None, None, :] * power
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0



# ---------------------------------------------------------------------------
# Marigolds

def paint_petals(img, x0, y0, w, h, seed):
    """A marigold bloom's skin (u round, v up): rows of small scalloped petals, deep orange low to gold at the top, each
    with a darker edge, so the pompom reads ruffled from any side."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    rows, per = 7.0, 14.0
    rv = v * rows
    shift = (np.floor(rv) % 2) * 0.5
    fu = (u * per + shift) % 1.0 - 0.5
    fv = rv % 1.0
    edge = smooth(0.18, 0.0, np.abs(fv - (0.85 - 0.6 * fu ** 2)))
    n = noise((h, w), seed, w * 0.2)
    lo, hi = rgb("#C8380C"), rgb("#FFB21E")
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.82 + 0.18 * fv[..., None]) * (0.95 + 0.08 * n[..., None])
    col = col * (1 - 0.35 * edge[..., None]) + rgb("#7A1E06")[None, None, :] * (0.35 * edge[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0

def marigolds(ripe=True):
    k.empty_scene()
    rng = random.Random(531)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    paint_leaf(img, 0, 0, 256, 512, rgb("#2C4A22"), rgb("#4F7A36"), rgb("#9CC07A"), rgb("#3E6A2C"), 533,
               veins=9, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.12, frill=16, cut=0.22)
    paint_petals(img, 256, 256, 256, 256, 534)
    glow_band(glow, 256, 256, 256, 256, "#FF8A2A", 0.45)
    paint_band(img, 256, 96, 256, 160, rgb("#3E6A2C"), rgb("#7EA85A"), 535, mottle=0.1, streaks=0.2)
    paint_band(img, 256, 0, 256, 96, rgb("#40602E"), rgb("#6E9250"), 536, mottle=0.08, streaks=0.3)
    mat = shaded_material("marigold_own", make_image("marigold_pic", img), clip=True)
    glowing(mat, make_image("marigold_glow", glow), 0.3)
    LEAF, PETAL, BUD, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.5), (0.5, 0.0, 1.0, 0.1875)
    sh = Sheet("crop_marigolds" if ripe else "crop_marigolds_bare")
    for i in range(15):
        a = TAU * i / 15 + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        out = rng.uniform(0.08, 0.17) if i % 3 else rng.uniform(0.0, 0.06)
        h = rng.uniform(0.17, 0.24) if i % 3 else rng.uniform(0.25, 0.28)
        foot = D * 0.02 + Vector((0, 0, -0.01))
        mid = foot + D * out * 0.5 + UP * h * 0.5
        tip = foot + D * out + UP * h
        stalk(sh, [foot, mid, tip], [0.005, 0.004, 0.003], 4, STEM, lambda s: 0.7 + 0.3 * s)
        # (two or three ferny leaves along it, reaching out)
        for j, t in enumerate((0.15, 0.35, 0.55, 0.72)):
            if t > 0.6 and i % 2:
                continue
            at = foot.lerp(mid, t / 0.5) if t < 0.5 else mid.lerp(tip, (t - 0.5) / 0.5)
            la = a + (j % 2 - 0.5) * 2.6 + rng.uniform(-0.4, 0.4)
            size = rng.uniform(0.11, 0.14) * (1.0 - 0.3 * t)
            leaf(sh, la, [(0.0, 0.0), (size * 0.5, size * 0.25), (size, size * 0.15)], lambda s, w=size * 0.42: 0.004 + w * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.7,
                 2, 3, LEAF, shade_leaf(0.55), cup=0.25, flare=0.15, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
        if ripe:
            # (a round ruffled pompom: a dome of frilled petals)
            r = rng.uniform(0.024, 0.03)
            # (a flared ring of outer petals under it, then the ruffled dome)
            lathe_grid(sh, [(r * 0.5, -0.002), (r * 1.25, r * 0.15), (r * 1.4, r * 0.32)], 10, PETAL, lambda s: 0.62 + 0.25 * s, at=tuple(tip),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.2 * math.cos(10 * th + p) * s, 0.008 * math.sin(10 * th + p) * s))
            prof = [(0.0, -0.002), (r * 0.8, 0.004), (r, r * 0.5), (r * 0.82, r * 0.9), (r * 0.42, r * 1.12), (0.0, r * 1.18)]
            lathe_grid(sh, prof, 9, PETAL, lambda s: 0.72 + 0.28 * s, at=tuple(tip),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.16 * math.cos(9 * th + p + s * 4), 0.006 * math.sin(7 * th + p)))
        else:
            ball(sh, BUD, tip + Vector((0, 0, 0.008)), 0.011, sides=5, rows=3, squash=1.3)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_marigolds" if ripe else "crop_marigolds_bare", opts, budget=3500, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The clover patch

def clover(ripe=True):
    k.empty_scene()
    rng = random.Random(541)
    img = np.zeros((512, 512, 4), np.float32)
    # (left: a clover leaflet with its pale chevron (top), and a four-leaf one with a faint gold edge (bottom))
    paint_leaf(img, 0, 256, 256, 256, rgb("#2F6A2A"), rgb("#4E9440"), rgb("#CFE8B8"), rgb("#3A7A30"), 543,
               veins=3, vein_slope=0.6, rib=0.06, rim_w=0.05, vein_w=0.05, mottle=0.08)
    paint_leaf(img, 0, 0, 256, 256, rgb("#2F6A2A"), rgb("#4E9440"), rgb("#CFE8B8"), rgb("#E8C45A"), 544,
               veins=3, vein_slope=0.6, rib=0.06, rim_w=0.12, vein_w=0.05, mottle=0.08)
    paint_dots(img, 256, 256, 256, 256, rgb("#F4E6EE"), rgb("#FFFFFF"), rgb("#D88AAE"), 545, per=9, rows=9, size=0.4)
    paint_band(img, 256, 0, 256, 256, rgb("#5C8A44"), rgb("#9CC47A"), 546, mottle=0.08, streaks=0.2)
    mat = shaded_material("clover_own", make_image("clover_pic", img), clip=True)
    LEAF, LUCKY, HEAD, STEM = (0.0, 0.5, 0.5, 1.0), (0.0, 0.0, 0.5, 0.5), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)
    sh = Sheet("crop_clover" if ripe else "crop_clover_bare")
    n = 36
    for i in range(n):
        # (spread over a low mound: more toward the middle, taller there)
        r = 0.21 * math.sqrt(rng.uniform(0.0, 1.0))
        a = rng.uniform(0, TAU)
        base = Vector((r * math.cos(a), r * math.sin(a), -0.01))
        h = 0.05 + 0.06 * (1 - r / 0.21) + rng.uniform(-0.012, 0.012)
        lean = Vector((math.cos(a), math.sin(a), 0)) * 0.015
        top = base + lean + UP * h
        stalk(sh, [base, top], [0.003, 0.0025], 4, STEM, lambda s: 0.7 + 0.3 * s)
        four = i in (4, 17, 29)
        turn = rng.uniform(0, TAU)
        for j in range(4 if four else 3):
            la = turn + TAU * j / (4 if four else 3)
            size = rng.uniform(0.04, 0.05)
            leaf(sh, la, [(0.0, 0.0), (size * 0.5, size * 0.06), (size, -size * 0.04)], lambda s, w=size * 1.05: 0.004 + w * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.45,
                 2, 3, LUCKY if four else LEAF, shade_leaf(0.6), cup=0.2, flare=0.05, round_tip=1.2, twist=rng.uniform(-0.2, 0.2), phase=i + j, base=tuple(top))
    if ripe:
        # (round white-and-pink clover heads on taller stems)
        for i in range(9):
            r = 0.17 * math.sqrt(rng.uniform(0.05, 1.0))
            a = rng.uniform(0, TAU)
            base = Vector((r * math.cos(a), r * math.sin(a), -0.01))
            top = base + Vector((0, 0, 0.12 + 0.04 * (1 - r / 0.17)))
            stalk(sh, [base, top], [0.003, 0.0025], 4, STEM, lambda s: 0.7 + 0.3 * s)
            ball(sh, HEAD, top + Vector((0, 0, 0.012)), 0.017, sides=7, rows=4, squash=1.1)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_clover" if ripe else "crop_clover_bare", opts, budget=3500, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The lantern tree

def paint_husk(img, glow, x0, y0, w, h, seed):
    """A lantern fruit's papery husk: orange, darker toward its ribs (u round: five), fine veins between, a paler tip
    (and the glow picture: its warm light, low)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    rib = np.abs(np.sin(u * math.pi * 5))
    n = noise((h, w), seed, w * 0.15)
    veins = smooth(0.06, 0.0, np.abs(np.sin(u * math.pi * 25 + 2.0 * np.sin(v * 9))) * 0.5)
    lo, hi = rgb("#C8431A"), rgb("#FF9A3C")
    col = lo[None, None, :] * (1 - rib[..., None]) + hi[None, None, :] * rib[..., None]
    col = col * (0.93 + 0.09 * n[..., None]) * (1 - 0.18 * veins[..., None])
    col = col * (1 - 0.25 * v[..., None]) + rgb("#FFD7A0")[None, None, :] * (0.25 * v[..., None] ** 3)
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FF8C3A")[None, None, :] * (0.35 + 0.45 * rib[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def lantern_tree(ripe=True):
    k.empty_scene()
    rng = random.Random(551)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    paint_leaf(img, 0, 0, 256, 512, rgb("#244C24"), rgb("#4F8240"), rgb("#B8D69C"), rgb("#3A6A30"), 553,
               veins=6, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.1)
    paint_husk(img, glow, 256, 224, 256, 288, 554)
    paint_band(img, 256, 0, 256, 224, rgb("#4A3626"), rgb("#86664A"), 555, mottle=0.1, streaks=0.35)
    mat = shaded_material("lantern_tree_own", make_image("lantern_tree_pic", img), clip=True)
    glowing(mat, make_image("lantern_tree_glow", glow), 0.35)
    LEAF, HUSK, BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.4375, 1.0, 1.0), (0.5, 0.0, 1.0, 0.4375)
    sh = Sheet("crop_lantern_tree" if ripe else "crop_lantern_tree_bare")
    trunk = [Vector((0, 0, -0.01)), Vector((0.01, 0.0, 0.16)), Vector((0.0, 0.01, 0.32)), Vector((0.01, 0.0, 0.44))]
    stalk(sh, trunk, [0.03, 0.024, 0.02, 0.017], 6, BARK, lambda s: 0.7 + 0.3 * s)
    ends = []
    for i in range(5):
        a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = trunk[2].lerp(trunk[3], i / 5)
        mid = foot + D * 0.13 + UP * 0.13
        end = foot + D * rng.uniform(0.22, 0.26) + UP * rng.uniform(0.2, 0.3)
        stalk(sh, [foot, mid, end], [0.012, 0.008, 0.005], 5, BARK, lambda s: 0.7 + 0.3 * s)
        ends.append((foot, mid, end, a))
    # (the crown: heart-shaped leaves round each branch and over the top: round, at most 0.65 m across)
    for i, (foot, mid, end, a) in enumerate(ends):
        for j in range(22):
            t = rng.uniform(0.25, 1.0)
            at = foot.lerp(mid, t / 0.5) if t < 0.5 else mid.lerp(end, (t - 0.5) / 0.5)
            at = at + Vector((rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), rng.uniform(-0.02, 0.06)))
            la = rng.uniform(0, TAU)
            size = rng.uniform(0.09, 0.12)
            leaf(sh, la, [(0.0, 0.0), (size * 0.5, size * rng.uniform(0.0, 0.3)), (size, size * rng.uniform(-0.15, 0.15))], heartw(size * 0.8), 2, 2, LEAF,
                 shade_leaf(0.5), cup=0.2, flare=0.1, round_tip=0.7, twist=rng.uniform(-0.6, 0.6), phase=i * 7 + j, base=tuple(at))
    top = trunk[3] + UP * 0.2
    for j in range(14):
        la = TAU * j / 14
        at = top + Vector((0.08 * math.cos(la), 0.08 * math.sin(la), rng.uniform(-0.04, 0.05)))
        size = rng.uniform(0.09, 0.11)
        leaf(sh, la, [(0.0, 0.0), (size * 0.5, size * 0.3), (size, size * 0.15)], heartw(size * 0.8), 2, 2, LEAF,
             shade_leaf(0.55), cup=0.2, flare=0.1, round_tip=0.7, twist=rng.uniform(-0.4, 0.4), phase=40 + j, base=tuple(at))
    if ripe:
        # (ten papery lanterns hanging under the crown, each a five-ribbed husk on a short stalk)
        for i in range(10):
            foot, mid, end, a = ends[i % 5]
            t = 0.55 + 0.35 * (i // 5)
            at = mid.lerp(end, t) + Vector((0, 0, -0.02))
            hang = at + Vector((0, 0, -0.045))
            stalk(sh, [at, hang], [0.0025, 0.002], 4, BARK, lambda s: 0.8)
            L, R = 0.07, 0.027
            prof = [(0.0, -L), (R * 0.55, -L * 0.82), (R, -L * 0.5), (R * 0.85, -L * 0.2), (R * 0.4, -L * 0.04), (0.0, 0.0)]
            lathe_grid(sh, prof, 10, HUSK, lambda s: 0.75 + 0.25 * s, at=tuple(hang),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 - 0.16 * abs(math.sin(2.5 * th + p)), 0.0))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_lantern_tree" if ripe else "crop_lantern_tree_bare", opts, budget=3500, smooth_angle=60, keep_origin=True)


honey_bush()
honey_bush(ripe=False)
marigolds()
marigolds(ripe=False)
clover()
clover(ripe=False)
lantern_tree()
lantern_tree(ripe=False)
