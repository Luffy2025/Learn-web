"""The honey bush (docs/design/GARDEN_FARM_REWORK_PRD.md: stage 2a's benchmark, approved 30 December 2026), remade as a
storybook special plant. A Model Script: see docs/BLENDER.md. It was farm_crops_5.py's honey_bush().

  crop_honey_bush   a round soft dome of plump indigo-violet leaves with golden veins and pale lilac rims (about
                    0.45 m tall, 0.5 m across: knee high, SIZES.md), on dark plum stems. Out of its top, three curled
                    golden tendrils each holding a big glowing honey drop in a six-petalled gold cup; round its edge,
                    the outer stems bow down and hang little six-sided honeycomb lanterns with a drop of honey under
                    each; a few gold motes float round it. The gold is the brightest part and glows softly at dusk.
                    (Special seeds look fantasy: unreal colours, magical shapes; still a honey bush: honey, gold, combs.
                    Its bees are World's own, draw.js, never part of the model.)

Material (its own, as before): honey_bush_own. Origin: the middle of the foot, the soil's level at z = 0. No collision.

  crop_honey_bush_bare   the same bush between its crops: the same leaves, violet buds instead of the honey.

Build them:  tools\\blender\\make-model.ps1 farm_honey_bush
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


def plump(w):
    """A round storybook leaf: a short stalk, then a wide soft oval, round at its end."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.08 + s * 0.92)) ** 0.55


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
    """The honey: deep amber at the bottom to clear gold at the top, a bright highlight; its glow warm and soft."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    lo, hi = rgb("#D06A08"), rgb("#FFD24A")
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.08 * n[..., None])
    shine = smooth(0.18, 0.02, np.sqrt(((u * 6) % 1 - 0.3) ** 2 * 4 + (v - 0.72) ** 2))
    col = col * (1 - shine[..., None]) + rgb("#FFF8DC")[None, None, :] * shine[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFB43C")[None, None, :] * (0.5 + 0.4 * v[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_comb(img, glow, x0, y0, w, h, seed):
    """Honeycomb: gold six-sided cells with darker amber walls (u round the lantern, v up it)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cell = w / 12.0
    # (a hex grid: offset every other row)
    gy = yy / (cell * 0.87)
    row = np.floor(gy)
    gx = xx / cell + 0.5 * (row % 2)
    fx = gx - np.floor(gx) - 0.5
    fy = gy - row - 0.5
    d = np.maximum(np.abs(fx) * 1.0, np.abs(fx) * 0.5 + np.abs(fy) * 0.87)
    wall = smooth(0.34, 0.44, d)
    n = noise((h, w), seed, w * 0.15)
    inner = rgb("#FFC93A")[None, None, :] * (0.9 + 0.15 * n[..., None]) * (1.05 - 0.35 * d[..., None])
    col = inner * (1 - wall[..., None]) + rgb("#9A4E0A")[None, None, :] * wall[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFA830")[None, None, :] * (0.55 * (1 - wall[..., None]))
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at))


def honey_bush(ripe=True):
    """ripe: the bush with its honey; ripe=False: the same bush (the same leaves, exactly) with small closed buds."""
    k.empty_scene()
    rng = random.Random(521)
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # (left: a plump indigo-violet leaf, golden veins, a pale lilac rim; right, top down: gold petals, the honey,
    #  the honeycomb, the plum bark)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E2466"), rgb("#5A4AA8"), rgb("#F2C850"), rgb("#B9A0F0"), 523,
               veins=4, vein_slope=1.1, rib=0.06, rim_w=0.08, vein_w=0.02, mottle=0.1)
    paint_band(img, 256, 384, 256, 128, rgb("#F0A818"), rgb("#FFEC8A"), 524, mottle=0.05, streaks=0.3, power=0.7)
    glow[384:512, 256:512, :3] = rgb("#FFC040")[None, None, :] * 0.35
    paint_honey(img, glow, 256, 256, 256, 128, 525)
    paint_comb(img, glow, 256, 144, 256, 112, 526)
    paint_band(img, 256, 96, 256, 48, rgb("#4A3A8A"), rgb("#C8A850"), 528, mottle=0.08, streaks=0.2)  # (the buds: violet, gold-tipped)
    paint_band(img, 256, 0, 256, 96, rgb("#3A1E34"), rgb("#6E3E5E"), 527, mottle=0.1, streaks=0.3)
    mat = shaded_material("honey_bush_own", make_image("honey_bush_pic", img), clip=True)
    glowing(mat, make_image("honey_bush_glow", glow), 0.5)
    LEAF, PETAL, HONEY, COMB, BUD, BARK = ((0.0, 0.0, 0.5, 1.0), (0.5, 0.75, 1.0, 1.0), (0.5, 0.5, 1.0, 0.75),
                                           (0.5, 0.28125, 1.0, 0.5), (0.5, 0.1875, 1.0, 0.28125), (0.5, 0.0, 1.0, 0.1875))
    name = "crop_honey_bush" if ripe else "crop_honey_bush_bare"
    sh = Sheet(name)
    tips = []

    def along(path, t):
        n = len(path) - 1
        i = min(n - 1, int(t * n))
        return path[i].lerp(path[i + 1], t * n - i)

    n_stems = 9
    hangs = []
    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        inner = i % 3 == 0
        out = 0.06 if inner else rng.uniform(0.15, 0.17)
        h = rng.uniform(0.36, 0.38) if inner else rng.uniform(0.29, 0.32)
        # (the outer stems bow over at their ends: a soft dome, lanterns hanging off its edge)
        path = [D * 0.015 + Vector((0, 0, -0.01)), D * out * 0.45 + UP * h * 0.45, D * out * 0.85 + UP * h * 0.85,
                D * out * 1.12 + UP * h * (1.0 if inner else 0.86)]
        stalk(sh, path, [0.008, 0.007, 0.005, 0.004], 5, BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((path[-1], a))
        if not inner:
            hangs.append((path[-1], a))
        # (plump leaves in threes along it, bigger toward the top: a full round canopy)
        for j, t in enumerate((0.35, 0.5, 0.64, 0.77, 0.9)):
            at = along(path, t)
            la = a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.4, 0.4)
            for d in (-0.75, 0.0, 0.75):
                size = rng.uniform(0.085, 0.1) * (1.05 - 0.25 * abs(t - 0.7))
                rise = rng.uniform(0.35, 0.65) if inner or t < 0.8 else rng.uniform(0.05, 0.25)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.08))], plump(size * 0.62),
                     2, 3, LEAF, shade_leaf(0.5), cup=0.3, flare=0.15, round_tip=0.9, twist=rng.uniform(-0.4, 0.4),
                     phase=i + j, base=tuple(at))

    if not ripe:
        # (between its crops: three small closed buds at each stem's tip, violet tipped with gold; no honey)
        for i, (tip, a) in enumerate(tips):
            for f in range(3):
                fa = a + f * TAU / 3 + i
                c = tip + Vector((0.013 * math.cos(fa), 0.013 * math.sin(fa), 0.004 * f))
                lathe_grid(sh, [(0.0, -0.007), (0.008, -0.001), (0.006, 0.008), (0.0, 0.012)], 5, BUD,
                           lambda s: 0.7 + 0.3 * s, at=tuple(c))
        sh.done(mat)
        k.collide_none()
        k.finish(name, opts, budget=3500, smooth_angle=60, keep_origin=True)
        return

    # (out of the top: three curled golden tendrils, each holding a big honey drop in a gold cup)
    for i in range(3):
        a = TAU * i / 3 + 0.4
        D = Vector((math.cos(a), math.sin(a), 0))
        S = Vector((-math.sin(a), math.cos(a), 0))
        foot = D * 0.03 + UP * 0.33
        top = D * 0.08 + UP * 0.44
        pts = [foot, D * 0.045 + UP * 0.38, D * 0.075 + UP * 0.415, top]
        stalk(sh, pts, [0.006, 0.005, 0.0045, 0.004], 5, PETAL, lambda s: 0.75 + 0.25 * s)
        # (a little curl off its side: a spiral of gold)
        c0 = D * 0.065 + UP * 0.405
        curl = [c0 + S * (0.022 * t) * math.cos(t * 9) + UP * (0.022 * t) * math.sin(t * 9) + D * 0.015 * t
                for t in (0.0, 0.25, 0.5, 0.75, 1.0)]
        stalk(sh, curl, [0.0035, 0.003, 0.0025, 0.002, 0.0015], 4, PETAL, lambda s: 0.85)
        # (the gold cup: six petals flaring out, then the glowing drop sitting in it, pointed up like a flame)
        lathe_grid(sh, [(0.0, -0.006), (0.02, 0.004), (0.036, 0.022)], 6, PETAL, lambda s: 0.7 + 0.3 * s,
                   at=tuple(top), wobble=lambda th, s: (1.0 + 0.35 * abs(math.cos(3 * th)) * s - 0.2 * s, 0.006 * s * math.cos(6 * th)))
        lathe_grid(sh, [(0.0, 0.0), (0.029, 0.013), (0.034, 0.033), (0.022, 0.056), (0.007, 0.072), (0.0, 0.078)], 8, HONEY,
                   lambda s: 0.85 + 0.15 * s, at=tuple(top))

    # (round its edge: little six-sided honeycomb lanterns hanging off the bowed stems, a honey drop under each)
    for i, (tip, a) in enumerate(hangs):
        hang = tip + Vector((0, 0, -0.035))
        stalk(sh, [tip, hang], [0.0025, 0.002], 4, BARK, lambda s: 0.8)
        L, R = 0.056, 0.027
        prof = [(0.004, -L), (R * 0.7, -L * 0.88), (R, -L * 0.6), (R, -L * 0.3), (R * 0.7, -L * 0.08), (0.004, 0.0)]
        lathe_grid(sh, prof, 6, COMB, lambda s: 0.75 + 0.25 * s, at=tuple(hang), cap_bottom=True, cap_top=True)
        lathe_grid(sh, [(0.0, -0.02), (0.008, -0.012), (0.007, -0.002), (0.0, 0.004)], 5, HONEY, lambda s: 0.8 + 0.2 * s,
                   at=tuple(hang + Vector((0, 0, -L - 0.004))))

    # (a few gold motes floating round it: small glowing specks of honey-light)
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.3, 0.3)
        r = rng.uniform(0.2, 0.27)
        z = rng.uniform(0.2, 0.46)
        ball(sh, PETAL, (r * math.cos(a), r * math.sin(a), z), rng.uniform(0.006, 0.009), sides=4, rows=2,
             shade=lambda s: 1.0)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_honey_bush", opts, budget=3500, smooth_angle=60, keep_origin=True)


honey_bush()
honey_bush(ripe=False)
