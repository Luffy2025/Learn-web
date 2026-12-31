"""The farm's flowers, grades 3 and 4 (the farm rework's stage 3b: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3b"). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9: each
stage its own silhouette, only ripe showing the produce's colour), remade from farm_crops_3.py's lilies and
farm_crops_7.py's lavender and cotton:

  crop_lilies            ripe: three tall lily stems (about 0.68 m) with narrow leaves all the way up and a fountain of
                         strap leaves at their foot, five big open trumpets (six white petals blushed pink down the
                         middle, a deep pink throat, freckles, curling back; long orange-tipped stamens) facing up and
                         out, bigger than life and the brightest part; one long green bud. (Not the tulips: tall, open
                         white stars, not cups; not the roses: no bush.)
  crop_lilies_leafy      young: a fountain of strap leaves and three short leafy shoots, about 0.19 m tall.
  crop_lilies_bloom      growing: the tall stems with long green club-shaped buds at their tops, no petals, about 0.67 m.
  crop_lavender          ripe: a low rounded mound of grey-green needle leaves and many thin stems fanning out of it,
                         each with a fat light-violet flower spike (bigger than life, the brightest part), about 0.41 m.
  crop_lavender_leafy    young: the grey-green mound only, about 0.12 m tall.
  crop_lavender_bloom    growing: the mound with shorter thin stems, each a slim spike in green bud, no violet,
                         about 0.31 m.
  crop_cotton            ripe: a branching brown woody plant (about 0.53 m), a few lobed leaves (some turning red),
                         eleven big round four-lobed white bolls each in a brown star husk, the brightest part.
                         (Not the lilies: a branching bush, round puffs, not stars on tall stems.)
  crop_cotton_leafy      young: a small bush of lobed green leaves on a green stem, about 0.2 m tall.
  crop_cotton_bloom      growing: a fuller leafy bush with cream cup flowers (a maroon eye) and two small green bolls,
                         no white, about 0.44 m.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name and picture in all
three looks (lily_own, lavender_own, cotton_own: the game shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g34_flowers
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
GOLDEN = math.pi * (3 - math.sqrt(5))


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=1.0):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


def spike(w):
    """A long leaf tapering to a sharp point (a husk's sepal): widest near its foot."""
    return lambda s: 0.002 + (w - 0.002) * (1 - s) ** 0.8 * min(1.0, 0.35 + s * 4)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Painting

def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a lavender spike's florets): u round, v along."""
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


def paint_lily_petal(img, x0, y0, w, h, seed):
    """A lily's petal (u across, v from its foot to its tip): white, a deep pink throat, a pink blush down its middle
    fading out towards the tip, dark freckles near the foot, a soft paler rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    deep, blush, white, freck = rgb("#C42A5A"), rgb("#EE7CA0"), rgb("#FFF7F4"), rgb("#7A1838")
    p = np.maximum(smooth(0.32, 0.04, v), smooth(0.78, 0.2, a) * smooth(0.95, 0.35, v) * 0.9)
    tint = deep[None, None, :] * (1 - smooth(0.0, 0.4, v)[..., None]) + blush[None, None, :] * smooth(0.0, 0.4, v)[..., None]
    col = white[None, None, :] * (1 - p[..., None]) + tint * p[..., None]
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.96 + 0.06 * n[..., None])
    rng = np.random.default_rng(seed)
    for _ in range(55):
        cx, cy = rng.uniform(0.3, 0.7), rng.uniform(0.1, 0.45)
        f = smooth(0.028, 0.012, np.hypot(u - cx, (v - cy) * 2.0))
        col = col * (1 - f[..., None]) + freck[None, None, :] * f[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_cotton_petal(img, x0, y0, w, h, seed):
    """A cotton flower's petal (u across, v from its foot): soft cream, a maroon eye at its foot, faint veins."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    cream, pale, eye = rgb("#E6D69A"), rgb("#F6EDC4"), rgb("#8A2A3A")
    t = smooth(0.1, 0.9, v)
    col = cream[None, None, :] * (1 - t[..., None]) + pale[None, None, :] * t[..., None]
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.94 + 0.1 * n[..., None])
    vein = smooth(0.12, 0.0, np.abs(np.sin((u - 0.5) * math.pi * 7))) * 0.08
    col = col * (1 - vein[..., None])
    e = smooth(0.2, 0.1, v)
    col = col * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Lilies

def lily_flower(sh, at, face, PETAL, STEM, ANTHER, s=1.0):
    """An open trumpet built facing up at the origin, then turned to `face` at `at`: six petals rising, opening wide
    and curling back at their tips, three long stamens with orange anthers."""
    start = len(sh.bm.verts)
    for p in range(6):
        pa = TAU * p / 6
        L = 0.94 if p % 2 else 1.0
        wmax = (0.034 if p % 2 else 0.04) * s
        path = [(0.0, 0.0), (0.01 * s, 0.024 * s), (0.032 * s * L, 0.05 * s * L), (0.06 * s * L, 0.062 * s * L),
                (0.08 * s * L, 0.05 * s * L)]
        leaf(sh, pa, path, lambda t, w=wmax: 0.004 * s + w * math.sin(math.pi * min(1.0, 0.08 + t * 0.86)) ** 0.7,
             2, 5, PETAL, lambda t, a_: 0.74 + 0.26 * min(1.0, t * 1.5), cup=0.3, flare=0.3, round_tip=0.7, phase=p)
    for p in range(3):
        pa = TAU * p / 3 + 0.5
        D = Vector((math.cos(pa), math.sin(pa), 0))
        tip = D * 0.03 * s + UP * 0.075 * s
        stalk(sh, [UP * 0.004, D * 0.012 * s + UP * 0.048 * s, tip], [0.0017, 0.0015, 0.0012], 3, STEM, lambda t: 0.95)
        ball(sh, ANTHER, tip, 0.0055 * s, sides=4, rows=2, squash=1.5, shade=lambda t: 0.8 + 0.2 * t)
    moved(sh, start, at, face)


def lily_bud(sh, at, face, BUD, STEM, s=1.0):
    """A long green club-shaped bud on a short stalk, built at the origin, turned to `face`."""
    start = len(sh.bm.verts)
    lathe_grid(sh, [(0.004 * s, 0.0), (0.012 * s, 0.016 * s), (0.017 * s, 0.045 * s), (0.015 * s, 0.072 * s),
                    (0.008 * s, 0.092 * s), (0.0, 0.102 * s)], 6, BUD, lambda t: 0.72 + 0.28 * t)
    moved(sh, start, at, face)


def lilies(stage="ripe"):
    """stage: "ripe" (crop_lilies), "leafy" (crop_lilies_leafy: young, strap leaves) or "bloom" (crop_lilies_bloom:
    growing, tall stems with long green buds, no petals)."""
    k.empty_scene()
    rng = random.Random(321)
    img = np.zeros((512, 512, 4), np.float32)
    # left: the strap leaf (a quiet narrow range of greens); right, top to bottom: the petal, the bud (fresh green,
    # paler to its tip), the stems, the anthers (orange)
    paint_leaf(img, 0, 0, 256, 512, rgb("#376A30"), rgb("#5A9044"), rgb("#86B068"), rgb("#4A7C3A"), 323,
               veins=0, rib=0.06, rim_w=0.04, mottle=0.08)
    paint_lily_petal(img, 256, 192, 256, 320, 324)
    paint_band(img, 256, 112, 256, 80, rgb("#47722F"), rgb("#9EC274"), 327, mottle=0.05, streaks=0.15, power=0.8)
    paint_band(img, 256, 32, 256, 80, rgb("#3C6A2A"), rgb("#6C984A"), 325, mottle=0.05, streaks=0.1)
    paint_band(img, 256, 0, 256, 32, rgb("#A8440E"), rgb("#EE8A2C"), 326, mottle=0.05)
    mat = shaded_material("lily_own", make_image("lily_pic", img), clip=True)
    LEAF, PETAL, BUD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.21875, 1.0, 0.375)
    STEM, ANTHER = (0.5, 0.0625, 1.0, 0.21875), (0.5, 0.0, 1.0, 0.0625)

    name = staged("crop_lilies", stage)
    sh = Sheet(name)
    # a fountain of strap leaves at the foot (every look)
    nb = 9 if stage == "leafy" else 7
    for i in range(nb):
        a = TAU * i / nb + rng.uniform(-0.25, 0.25)
        L = rng.uniform(0.13, 0.16) if stage == "leafy" else rng.uniform(0.12, 0.15)
        leaf(sh, a, [(0.0, 0.0), (L * 0.25, L * 0.6), (L * 0.7, L * 0.68), (L, L * 0.45)], strap(0.026), 1, 4, LEAF,
             shade_leaf(0.62, 0.95), cup=0.3, flare=0.05, round_tip=0.3, twist=rng.uniform(-0.3, 0.3), phase=i,
             base=(0.012 * math.cos(a), 0.012 * math.sin(a), 0.0))
    if stage == "leafy":
        # young: three short shoots, narrow leaves clasping them all the way up
        for n, (x, y, H) in enumerate([(-0.03, 0.02, 0.18), (0.035, 0.01, 0.15), (0.0, -0.035, 0.13)]):
            foot = Vector((x, y, -0.01))
            top = foot + UP * H + Vector((x * 0.5, y * 0.5, 0))
            stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.006, 0.005, 0.003], 5, STEM, lambda s: 0.75 + 0.25 * s)
            for j in range(7):
                t = 0.25 + j * 0.11
                L = 0.075 - 0.006 * j
                leaf(sh, j * 2.4 + n, [(0.0, 0.0), (L * 0.3, L * 0.55), (L * 0.8, L * 0.6)], strap(0.02), 1, 3, LEAF,
                     shade_leaf(0.66, 0.97), cup=0.3, flare=0.08, round_tip=0.3, twist=rng.uniform(-0.3, 0.3), phase=j,
                     base=tuple(foot.lerp(top, t)))
        finish(name, sh, mat, 2000)
        return
    g = 1.0 if stage == "ripe" else 0.96
    stems = [(-0.035, 0.03, 0.6), (0.05, 0.015, 0.55), (-0.005, -0.045, 0.47)]
    tops = []
    for n, (x, y, H) in enumerate(stems):
        foot = Vector((x, y, -0.01))
        top = foot + UP * H * g + Vector((x * 0.6, y * 0.6, 0))
        tops.append(top)
        stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.0075, 0.0062, 0.0045], 5, STEM, lambda s: 0.75 + 0.25 * s)
        for j in range(8):
            t = 0.14 + j * 0.085
            L = 0.088 - 0.005 * j
            leaf(sh, j * 2.1 + n, [(0.0, 0.0), (L * 0.35, L * 0.42), (L, L * 0.32)], strap(0.021), 1, 3, LEAF,
                 shade_leaf(0.62, 0.97), cup=0.3, flare=0.1, round_tip=0.3, twist=rng.uniform(-0.3, 0.3), phase=j,
                 base=tuple(foot.lerp(top, t)))
    # the heads: each stem's top, and a side one on a short stalk on the two tall stems (towards the farm's slant)
    heads = [(tops[0], Vector((-0.35, -0.45, 0.82))), (tops[1], Vector((0.4, -0.4, 0.82))), (tops[2], Vector((0.05, -0.6, 0.8)))]
    for n, (az, t) in enumerate([(-2.1, 0.8), (-0.5, 0.76)]):
        x, y, H = stems[n]
        foot = Vector((x, y, -0.01))
        p0 = foot.lerp(tops[n], t)
        D = Vector((math.cos(az), math.sin(az), 0))
        p1 = p0 + D * 0.04 + UP * 0.035
        stalk(sh, [p0, p0.lerp(p1, 0.5) + UP * 0.008, p1], [0.0035, 0.003, 0.0028], 4, STEM, lambda s: 0.8 + 0.2 * s)
        heads.append((p1, D * 0.75 + UP * 0.6 + Vector((0, -0.25, 0))))
    if stage == "ripe":
        for at, face in heads:
            lily_flower(sh, at, face, PETAL, STEM, ANTHER, s=1.0)
        # one bud still closed, on the tallest stem's back
        p0 = Vector((-0.035, 0.03, -0.01)).lerp(tops[0], 0.9)
        p1 = p0 + Vector((0.02, 0.03, 0.03))
        stalk(sh, [p0, p1], [0.003, 0.0026], 4, STEM, lambda s: 0.85)
        lily_bud(sh, p1, Vector((0.25, 0.4, 1.0)), BUD, STEM, s=0.85)
    else:
        # growing: long green buds where the trumpets will be, standing up and leaning out
        for i, (at, face) in enumerate(heads):
            f = Vector(face)
            f.z += 0.5
            lily_bud(sh, at, f, BUD, STEM, s=rng.uniform(0.95, 1.05))
        for n in (0, 1):
            p0 = tops[n] + UP * -0.03
            az = 1.0 + n * 2.5
            p1 = p0 + Vector((math.cos(az) * 0.025, math.sin(az) * 0.025, 0.02))
            stalk(sh, [p0, p1], [0.003, 0.0026], 4, STEM, lambda s: 0.85)
            lily_bud(sh, p1, Vector((math.cos(az) * 0.5, math.sin(az) * 0.5, 1.0)), BUD, STEM, s=0.8)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Lavender

def lavender(stage="ripe"):
    """stage: "ripe" (crop_lavender), "leafy" (crop_lavender_leafy: young, the grey-green mound) or "bloom"
    (crop_lavender_bloom: growing, short slim spikes in green bud, no violet)."""
    k.empty_scene()
    rng = random.Random(751)
    img = np.zeros((512, 512, 4), np.float32)
    # left: the needle leaf (grey-green, kept a step darker than the spikes); right, top to bottom: the spike's
    # florets (light violet, the brightest), the bud's (grey-green), the stems
    paint_leaf(img, 0, 0, 256, 512, rgb("#4E6858"), rgb("#7A9484"), rgb("#A2B6A8"), rgb("#62806C"), 753,
               veins=0, rib=0.06, rim_w=0.04, mottle=0.08)
    paint_dots(img, 256, 256, 256, 256, rgb("#A27EE6"), rgb("#F0E6FF"), rgb("#6A48AA"), 754, per=5, rows=10, size=0.42)
    paint_dots(img, 256, 128, 256, 128, rgb("#62805E"), rgb("#9AB28C"), rgb("#425A42"), 756, per=5, rows=5, size=0.4)
    paint_band(img, 256, 0, 256, 128, rgb("#5A7262"), rgb("#86A08C"), 755, mottle=0.06, streaks=0.15)
    mat = shaded_material("lavender_own", make_image("lavender_pic", img), clip=True)
    LEAF, SPIKE, BUD, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)

    name = staged("crop_lavender", stage)
    sh = Sheet(name)
    # the mound of needle leaves, spread evenly over a dome (a Fibonacci spiral), arching out
    g = 0.9 if stage == "leafy" else 1.0
    n = 84 if stage == "leafy" else 66
    for i in range(n):
        z = 0.25 + 0.73 * (i + 0.5) / n
        e = math.asin(z)
        a = GOLDEN * i + rng.uniform(-0.15, 0.15)
        L = rng.uniform(0.06, 0.085) * g
        ce = math.cos(e)
        rr = 0.065 * g * (1 - z) ** 0.5  # (feet on a small dome: the outer ones low, the middle ones higher)
        foot = (rr * math.cos(a), rr * math.sin(a), 0.07 * g * (z - 0.25) ** 0.7)
        path = [(0.0, 0.0), (L * 0.5 * ce, L * 0.5 * z + 0.006 * g), (L * ce, L * z - L * 0.1 * ce)]
        f = 0.64 + 0.3 * z
        leaf(sh, a, path, lambda s, g=g: 0.013 * g * (1 - 0.6 * s), 1, 2, LEAF,
             lambda s, a_, f=f: f * (0.88 + 0.12 * s), cup=0.0, round_tip=0.0, twist=rng.uniform(-0.6, 0.6), base=foot)
    if stage != "leafy":
        ripe = stage == "ripe"
        N = 26 if ripe else 22
        if ripe:
            L, prof = 0.1, [(0.004, 0.0), (0.0125, 0.018), (0.013, 0.05), (0.009, 0.08), (0.0, 0.1)]
        else:
            L, prof = 0.07, [(0.003, 0.0), (0.0072, 0.012), (0.0078, 0.035), (0.005, 0.055), (0.0, 0.07)]
        for i in range(N):
            a = GOLDEN * i * 2.3 + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * rng.uniform(0.0, 0.035) + UP * 0.05
            tilt = 0.08 + 0.47 * ((i + 0.5) / N) ** 0.8 + rng.uniform(-0.05, 0.05)
            H = rng.uniform(0.25, 0.29) if ripe else rng.uniform(0.17, 0.21)
            top = foot + UP * H * math.cos(tilt) + D * H * math.sin(tilt)
            mid = foot.lerp(top, 0.5) + D * 0.008
            stalk(sh, [foot, mid, top], [0.0024, 0.0021, 0.0019], 3, STEM, lambda s: 0.8 + 0.2 * s)
            start = len(sh.bm.verts)
            lathe_grid(sh, prof, 5, SPIKE if ripe else BUD, (lambda s: 0.86 + 0.14 * s) if ripe else (lambda s: 0.75 + 0.2 * s))
            moved(sh, start, top - (top - mid).normalized() * 0.004, (top - mid).normalized())
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Cotton

def cotton_flower(sh, rng, at, face, PETAL, GREEN):
    """A cream cup flower built facing up at the origin, turned to `face`: three frilly green bracts, five petals
    overlapping in a cup."""
    start = len(sh.bm.verts)
    for j in range(3):
        leaf(sh, TAU * j / 3 + 0.4, [(0.0, 0.0), (0.012, 0.01), (0.024, 0.018)],
             lambda s: 0.004 + 0.02 * math.sin(math.pi * min(1.0, 0.1 + 0.9 * s)) ** 0.5, 1, 2, GREEN,
             lambda s, a_: 0.7 + 0.2 * s, cup=0.3, round_tip=0.3)
    for j in range(5):
        a = TAU * j / 5 + rng.uniform(-0.1, 0.1)
        leaf(sh, a, [(0.0, 0.0), (0.008, 0.014), (0.022, 0.032), (0.037, 0.042)],
             lambda s: 0.006 + 0.032 * math.sin(math.pi * min(1.0, 0.12 + s * 0.8)) ** 0.6, 2, 3, PETAL,
             lambda s, a_: 0.8 + 0.2 * s, cup=0.35, flare=0.15, round_tip=0.6, base=(0, 0, 0.004 + 0.001 * j))
    moved(sh, start, at, face)


def cotton(stage="ripe"):
    """stage: "ripe" (crop_cotton), "leafy" (crop_cotton_leafy: young, a small leafy bush) or "bloom"
    (crop_cotton_bloom: growing, a fuller bush with cream flowers and small green bolls, no white)."""
    k.empty_scene()
    rng = random.Random(711)
    img = np.zeros((512, 512, 4), np.float32)
    # left: the lobed leaf (mid greens, a narrow range); right, top to bottom: the boll (white), the flower's petal
    # (cream, a maroon eye), the husk (brown), the green boll and bracts, the bark (dark brown)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E6A2E"), rgb("#64903F"), rgb("#8EB06A"), rgb("#4E7C38"), 713,
               veins=5, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.12, frill=5, cut=0.12)
    paint_band(img, 256, 320, 256, 192, rgb("#DCD8CE"), rgb("#FFFFFF"), 714, mottle=0.08)
    paint_cotton_petal(img, 256, 192, 256, 128, 717)
    paint_band(img, 256, 128, 256, 64, rgb("#5A3A22"), rgb("#8E6440"), 715, mottle=0.1, streaks=0.2)
    paint_band(img, 256, 96, 256, 32, rgb("#4E7432"), rgb("#86AC58"), 718, mottle=0.08)
    paint_band(img, 256, 0, 256, 96, rgb("#4A3424"), rgb("#7A5A40"), 716, mottle=0.1, streaks=0.3)
    mat = shaded_material("cotton_own", make_image("cotton_pic", img), clip=True)
    LEAF, PUFF, PETAL = (0.0, 0.0, 0.5, 1.0), (0.5, 0.625, 1.0, 1.0), (0.5, 0.375, 1.0, 0.625)
    HUSK, GREEN, BARK = (0.5, 0.25, 1.0, 0.375), (0.5, 0.1875, 1.0, 0.25), (0.5, 0.0, 1.0, 0.1875)

    name = staged("crop_cotton", stage)
    sh = Sheet(name)

    def big_leaf(at, a, size, i, tint=(1, 1, 1), lift=0.12):
        leaf(sh, a, [(0.0, 0.0), (size * 0.5, size * lift), (size, size * (lift - 0.16))], lobed(size * 0.88), 2, 3, LEAF,
             shade_leaf(0.62, 0.95), cup=0.2, flare=0.15, round_tip=0.5, twist=rng.uniform(-0.4, 0.4), phase=i,
             base=tuple(at), tint=tint)

    if stage == "leafy":
        # young: a small bush of lobed leaves on a green stem
        top = Vector((0.0, 0.003, 0.15))
        stalk(sh, [Vector((0, 0, -0.01)), Vector((0.004, 0, 0.08)), top], [0.007, 0.0055, 0.004], 5, GREEN,
              lambda s: 0.7 + 0.3 * s)
        for i in range(5):
            a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            base = Vector((0, 0, 0.04 + 0.022 * i))
            tip = base + D * 0.035 + UP * 0.03
            stalk(sh, [base, tip], [0.003, 0.0022], 3, GREEN, lambda s: 0.75 + 0.2 * s)
            big_leaf(tip, a + rng.uniform(-0.3, 0.3), rng.uniform(0.075, 0.085), i, lift=0.3)
        for i in range(4):
            big_leaf(top, TAU * i / 4 + 0.6, 0.065, i + 5, lift=0.55)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    H = 0.42 if ripe else 0.36
    top = Vector((0.0, 0.004, H))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.005, 0, H * 0.55)), top], [0.016, 0.012, 0.007], 5, BARK,
          lambda s: 0.7 + 0.3 * s)
    ends = [(top, 0.0, Vector((0, 0, 1)))]
    nbr = 10 if ripe else 9
    for i in range(nbr):
        a = TAU * i / nbr + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        low = i % 3 == 0
        z0 = rng.uniform(0.08, 0.13) if low else rng.uniform(0.15, 0.28) * H / 0.42
        base = Vector((0, 0, z0))
        out = rng.uniform(0.13, 0.16) if low else rng.uniform(0.09, 0.14)
        tip = base + D * out + UP * ((rng.uniform(0.1, 0.15) if low else rng.uniform(0.13, 0.2)) * H / 0.42)
        stalk(sh, [base, base + D * out * 0.5 + UP * 0.06, tip], [0.008, 0.006, 0.004], 4, BARK, lambda s: 0.7 + 0.3 * s)
        ends.append((tip, a, D))
        if ripe:
            # a few leaves among the bolls, some turning red
            if i % 2 == 0:
                tint = (1.3, 0.78, 0.62) if i % 4 == 0 else (1, 1, 1)
                big_leaf(base.lerp(tip, 0.55), a + rng.uniform(-0.6, 0.6), rng.uniform(0.085, 0.1), i, tint=tint)
        else:
            # growing: a full leafy bush
            big_leaf(base.lerp(tip, 0.5), a + rng.uniform(-0.5, 0.5), rng.uniform(0.09, 0.105), i)
            big_leaf(base.lerp(tip, 0.85), a + rng.uniform(-0.9, 0.9), rng.uniform(0.08, 0.095), i + 20, lift=0.25)
    if ripe:
        for i, (end, a, D) in enumerate(ends):
            r = rng.uniform(0.042, 0.048)
            c = end + UP * (r * 0.5)
            # the husk: five pointed brown sepals in a star under the boll
            for j in range(5):
                leaf(sh, a + j * TAU / 5 + i, [(0.0, 0.0), (r * 0.6, r * 0.2), (r * 1.15, r * 0.02)], spike(r * 0.72), 1, 2,
                     HUSK, lambda s, a_: 0.7 + 0.3 * s, cup=0.3, base=tuple(end + UP * 0.004))
            # the boll: a round puff of four soft locks
            ball(sh, PUFF, c, r, sides=8, rows=5, squash=0.86, shade=lambda s: 0.84 + 0.16 * s,
                 wobble=lambda th, s, p=rng.uniform(0, 0.8): (1 + 0.13 * math.cos(4 * th + p) * math.sin(math.pi * s), 0.0))
    else:
        for i in range(3):
            big_leaf(top, TAU * i / 3 + 0.3, 0.075, i + 40, lift=0.45)
        # cream cup flowers on most branch tips, facing up and out; two small green bolls
        for i, (end, a, D) in enumerate(ends):
            if i in (4, 8):
                ball(sh, GREEN, end + UP * 0.012, 0.016, sides=6, rows=3, squash=1.15, shade=lambda s: 0.7 + 0.3 * s)
                continue
            cotton_flower(sh, rng, end + UP * 0.006, D * 0.55 + UP + Vector((0, -0.15, 0)), PETAL, GREEN)
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    lilies(st)
for st in ("ripe", "leafy", "bloom"):
    lavender(st)
for st in ("ripe", "leafy", "bloom"):
    cotton(st)
