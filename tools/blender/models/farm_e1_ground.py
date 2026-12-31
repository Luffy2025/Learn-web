"""The farm's two low special plants, the marigolds and the clover (the farm rework's stage 3e1: docs/design/
GARDEN_FARM_REWORK_PRD.md R9, GARDEN_FARM_REWORK_TASKS.md "T3e1.2"). A Model Script: see docs/BLENDER.md. Each crop in
its three looks and its between-crops look, remade from farm_crops_5.py's marigolds() and clover(). Special plants:
storybook magic in unreal colours and magical shapes from the start (the odd leaf), only ripe showing the produce.

  crop_marigolds         ripe: a low clump (about 0.32 m tall, 0.41 m across) of deep teal-blue fern-cut leaves with
                         pale aqua veins, their tips curled up in little hooks; nine big pompom blooms (red-orange at
                         their feet to gold), each crowned with five gold flame tongues curling in like a candle's, a
                         few gold sparks floating over them; the blooms glow softly at dusk (the glow picture, kept).
                         The bloom's gold is the brightest part. (Not the sunflowers: low, many round flame-crowned
                         pompoms, no big disc; not the tulips or the peonies: pompoms on a teal fern clump, no cups,
                         no pink; not the honey bush: teal fern leaves, orange-gold flames, no violet or honey; not the
                         marigold border: a decoration, not this.)
  crop_marigolds_leafy   young: a small low clump of the teal hooked fern leaves, about 0.13 m tall, nothing lit.
  crop_marigolds_bloom   growing: the full clump, a long twisted bud (jade to pale mint, spiral-striped, its tip
                         curled) on each of nine stems: no orange, nothing lit.
  crop_marigolds_bare    between crops: the full clump of leaves, each of the nine stems ending in a small closed dark
                         teal knot (no bloom, nothing lit).
  crop_clover            ripe: a low mound of clover (about 0.15 m tall at most, 0.49 m across): many trefoils, each
                         leaflet heart-shaped, emerald to aqua-mint with a silver heart mark and a lilac rim; four big
                         shining gold four-leaf clovers (four notched hearts, gaps between them, a pale-gold line up
                         each, a deeper gold edge) held up a little over the patch, tilted toward the camera (bigger
                         than life, the brightest part), and six white-and-rose star-tufted clover heads. Kept at most 0.15 m: World's
                         sparkles hang 0.17 m up (draw.js). (Not the cress: lilac-rimmed heart leaflets, gold lucky
                         leaves, star heads, no plain green leaves.)
  crop_clover_leafy      young: a small patch of the same trefoils, about 0.09 m tall.
  crop_clover_bloom      growing: the full patch, six small pointed pale green buds on stalks: no gold, no white.
  crop_clover_bare       between crops: the full patch of trefoils alone.

No soil (the farm draws one shared mound under every crop). One material per crop, its name, settings and picture the
same in all four looks (marigold_own: clip, its glow picture marigold_glow lit only on the bloom's petals, flames and
sparks; clover_own: clip). Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No
collision: walked over like the farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e1_ground
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, glow_gutter, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=0.95):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day (farm_crops_5.py's, the same strength)."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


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


# ---------------------------------------------------------------------------
# Marigolds

MARI_LEAF, MARI_PETAL, MARI_FLAME = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.375, 1.0, 0.5)
MARI_BUD, MARI_STEM = (0.5, 0.125, 1.0, 0.375), (0.5, 0.0, 1.0, 0.125)


def paint_petals(img, x0, y0, w, h, seed):
    """A marigold bloom's skin (u round, v up): rows of small scalloped petals, deep red-orange low to gold at the top,
    each with a darker edge, so the pompom reads ruffled from any side."""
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
    lo, hi = rgb("#D4400E"), rgb("#FFC234")
    t = (v ** 0.8)[..., None]
    col = lo[None, None, :] * (1 - t) + hi[None, None, :] * t
    col = col * (0.84 + 0.16 * fv[..., None]) * (0.95 + 0.08 * n[..., None])
    col = col * (1 - 0.3 * edge[..., None]) + rgb("#8A2608")[None, None, :] * (0.3 * edge[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_flame(img, glow, x0, y0, w, h, seed):
    """A flame tongue (u across, v from its foot to its tip): orange at its foot to gold to a pale yellow tip, a bright
    core up its middle; its glow strongest at the tip."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    t1 = smooth(0.0, 0.5, v)[..., None]
    t2 = smooth(0.45, 1.0, v)[..., None]
    col = rgb("#F06A12")[None, None, :] * (1 - t1) + rgb("#FFB424")[None, None, :] * t1
    col = col * (1 - t2) + rgb("#FFF0A0")[None, None, :] * t2
    core = smooth(0.5, 0.0, a)[..., None] * 0.35
    col = col * (1 - core) + rgb("#FFF6C8")[None, None, :] * core
    col = col * (0.96 + 0.06 * noise((h, w), seed, w * 0.4)[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    gl = (0.45 + 0.35 * v)[..., None]
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFA238")[None, None, :] * gl
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def marigold_material():
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # left: the fern-cut leaf (deep teal-blue, pale aqua veins: a narrow range, never orange); right, top to bottom:
    # the bloom's petals (red-orange to gold, lit), the flame tongue (orange to pale gold, lit), the twisted bud (jade
    # to pale mint, spiral stripes, unlit), the stems (dark teal, unlit)
    paint_leaf(img, 0, 0, 256, 512, rgb("#183C4E"), rgb("#33767E"), rgb("#8AD0C4"), rgb("#22566A"), 533,
               veins=9, vein_slope=1.0, rib=0.06, rim_w=0.04, vein_w=0.012, mottle=0.1, frill=14, cut=0.3)
    paint_petals(img, 256, 256, 256, 256, 534)
    glow[256:512, 256:512, :3] = rgb("#FF8A2A")[None, None, :] * 0.45
    paint_flame(img, glow, 256, 192, 256, 64, 537)
    h, w = 128, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = rgb("#2E6A5A")[None, None, :] * (1 - v[..., None] ** 0.9) + rgb("#B6E2C8")[None, None, :] * (v[..., None] ** 0.9)
    sp = smooth(0.3, 0.0, np.abs(np.sin((u * 5 - v * 1.8) * math.pi))) * 0.3
    col = col * (1 - sp[..., None]) + rgb("#245448")[None, None, :] * sp[..., None]
    img[64:192, 256:512, :3] = np.clip(col * (0.96 + 0.06 * noise((h, w), 535, w * 0.4)[..., None]), 0, 1)
    img[64:192, 256:512, 3] = 1.0
    paint_band(img, 256, 0, 256, 64, rgb("#1C4446"), rgb("#3A6E64"), 536, mottle=0.08, streaks=0.3)
    mat = shaded_material("marigold_own", make_image("marigold_pic", img), clip=True)
    glowing(mat, make_image("marigold_glow", glow_gutter(glow)), 0.3)
    return mat


def fern_leaf(sh, rng, at, az, size, i, j):
    """A fern-cut teal leaf reaching out from `at`, its tip curled up and back in a little hook."""
    path = [(0.0, 0.0), (size * 0.45, size * 0.22), (size * 0.82, size * 0.2), (size * 1.0, size * 0.32),
            (size * 0.93, size * 0.44)]
    leaf(sh, az, path, lambda s, w=size * 0.42: 0.004 + w * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.7
         * (1.0 - 0.45 * s ** 2), 2, 4, MARI_LEAF, shade_leaf(0.62, 0.96), cup=0.25, flare=0.1, round_tip=0.3,
         twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))


def flame_bloom(sh, rng, tip, r):
    """A big pompom bloom: a flared ring of outer petals, a ruffled dome, and five flame tongues rising from its
    shoulder and curling in over its top like a candle's."""
    lathe_grid(sh, [(r * 0.5, -0.002), (r * 1.25, r * 0.15), (r * 1.42, r * 0.34)], 10, MARI_PETAL,
               lambda s: 0.62 + 0.25 * s, at=tuple(tip),
               wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.2 * math.cos(10 * th + p) * s,
                                                            0.008 * math.sin(10 * th + p) * s))
    prof = [(0.0, -0.002), (r * 0.8, 0.004), (r, r * 0.5), (r * 0.84, r * 0.9), (r * 0.44, r * 1.12), (0.0, r * 1.18)]
    lathe_grid(sh, prof, 9, MARI_PETAL, lambda s: 0.72 + 0.28 * s, at=tuple(tip),
               wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.16 * math.cos(9 * th + p + s * 4),
                                                            0.006 * math.sin(7 * th + p)))
    turn = rng.uniform(0, TAU)
    for j in range(5):
        a = turn + TAU * j / 5 + rng.uniform(-0.15, 0.15)
        L = r * rng.uniform(0.95, 1.1)
        path = [(r * 0.7, r * 0.75), (r * 0.95, r * 1.25), (r * 0.75, r * 1.75), (r * 0.25, L * 2.15)]
        leaf(sh, a, path, lambda s, w=r * 0.75: 0.002 + w * math.sin(math.pi * min(1.0, 0.12 + 0.88 * s)) ** 0.7
             * (1.1 - 0.7 * s), 1, 3, MARI_FLAME, lambda s, a_: 0.85 + 0.15 * s, cup=0.35, round_tip=0.0,
             twist=0.5, base=tuple(tip))


def spark(sh, at, s):
    """A floating gold spark: two crossed little diamonds (lit)."""
    u0, v0, u1, v1 = MARI_FLAME
    uv = [((u0 + u1) / 2, v0 + (v1 - v0) * 0.55), (u1 - 0.02, v1 - 0.01), ((u0 + u1) / 2, v1 - 0.005),
          (u0 + 0.02, v1 - 0.01)]
    for axis in (Vector((1, 0, 0)), Vector((0, 1, 0))):
        vs = [sh.bm.verts.new(at + UP * -s), sh.bm.verts.new(at + axis * s * 0.45),
              sh.bm.verts.new(at + UP * s), sh.bm.verts.new(at - axis * s * 0.45)]
        f = sh.bm.faces.new(vs)
        for loop, c in zip(f.loops, uv):
            loop[sh.uv].uv = c
            loop[sh.col] = (1.0, 1.0, 1.0, 1.0)


def marigolds(stage="ripe"):
    """stage: "ripe" (crop_marigolds), "leafy" (young: a small low clump of the teal hooked leaves), "bloom" (growing:
    the full clump, a twisted jade bud on nine stems) or "bare" (between crops: the full clump, small dark knots)."""
    k.empty_scene()
    rng = random.Random(531)
    mat = marigold_material()
    name = staged("crop_marigolds", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    g = 0.5 if young else 1.0
    n = 10 if young else 13
    tips = []
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        centre = i % 3 == 0
        out = rng.uniform(0.0, 0.05) if centre else rng.uniform(0.11, 0.19)
        h = (rng.uniform(0.22, 0.245) if centre else rng.uniform(0.15, 0.205)) * g
        foot = D * 0.02 + Vector((0, 0, -0.01))
        mid = foot + D * out * 0.5 + UP * h * 0.5
        tip = foot + D * out * (0.7 if young else 1.0) + UP * h
        stalk(sh, [foot, mid, tip], [0.005, 0.004, 0.003], 4, MARI_STEM, lambda s: 0.7 + 0.3 * s)
        for j, t in enumerate((0.12, 0.34, 0.56, 0.76)):
            if j == 3 and (i % 2 or young):
                continue
            at = foot.lerp(mid, t / 0.5) if t < 0.5 else mid.lerp(tip, (t - 0.5) / 0.5)
            la = a + (j % 2 - 0.5) * 2.6 + rng.uniform(-0.4, 0.4)
            size = rng.uniform(0.13, 0.155) * (1.0 - 0.3 * t) * (0.72 if young else 1.0)
            fern_leaf(sh, rng, at, la, size, i, j)
        if i % 4 != 3:
            tips.append((tip, D))
    if young:
        finish(name, sh, mat, 2826)
        return
    for idx, (tip, D) in enumerate(tips):
        if stage == "ripe":
            flame_bloom(sh, rng, tip, rng.uniform(0.031, 0.036))
        elif stage == "bloom":
            # a long bud furled in a spiral, its tip curled over (jade to pale mint)
            start = len(sh.bm.verts)
            prof = [(0.006, 0.0), (0.013, 0.012), (0.016, 0.03), (0.012, 0.048), (0.006, 0.062), (0.0, 0.07)]
            lathe_grid(sh, prof, 6, MARI_BUD, lambda s: 0.74 + 0.26 * s,
                       wobble=lambda th, s, p=idx: (1 + 0.22 * math.cos(5 * th - 7 * s + p), 0.0))
            sh.bm.verts.ensure_lookup_table()
            for v in sh.bm.verts[start:]:
                z = v.co.z
                v.co.x += 0.25 * z * z / 0.07
            moved(sh, start, tip - UP * 0.003, D * 0.25 + UP)
        else:
            ball(sh, MARI_STEM, tip + Vector((0, 0, 0.006)), 0.009, sides=5, rows=3, squash=1.3,
                 shade=lambda s: 0.6 + 0.3 * s)
    if stage == "ripe":
        for j in range(8):
            a = TAU * j / 8 + rng.uniform(-0.3, 0.3)
            rr = rng.uniform(0.06, 0.15)
            spark(sh, Vector((rr * math.cos(a), rr * math.sin(a), rng.uniform(0.26, 0.31))), rng.uniform(0.008, 0.012))
    finish(name, sh, mat, 2826)


# ---------------------------------------------------------------------------
# The clover

CLO_LEAF, CLO_LUCKY, CLO_HEAD = (0.0, 0.5, 0.5, 1.0), (0.0, 0.0, 0.5, 0.5), (0.5, 0.5, 1.0, 1.0)
CLO_BUD, CLO_STEM = (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def clover_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the trefoil's leaflet (emerald to aqua-mint, a silver heart mark, a lilac rim: a narrow range) over the
    # lucky four-leaf's (shining gold to pale gold, a cream heart mark, a bright edge: the brightest); right, top to
    # bottom: the clover head's florets (white, rose at their feet), the bud (green to pale green), the stalks
    paint_leaf(img, 0, 256, 256, 256, rgb("#2A6A34"), rgb("#5CA84C"), rgb("#E8F4EC"), rgb("#9070DC"), 543,
               veins=3, vein_slope=0.6, rib=0.06, rim_w=0.12, vein_w=0.05, mottle=0.08)
    paint_lucky(img, 0, 0, 256, 256, 544)
    paint_dots(img, 256, 256, 256, 256, rgb("#FBF2F6"), rgb("#FFFFFF"), rgb("#E07AA8"), 545, per=9, rows=9, size=0.4)
    paint_band(img, 256, 128, 256, 128, rgb("#5E9A52"), rgb("#CFE6A6"), 547, mottle=0.05, streaks=0.15, power=0.8)
    paint_band(img, 256, 0, 256, 128, rgb("#3E7A4E"), rgb("#7AB27A"), 546, mottle=0.08, streaks=0.2)
    return shaded_material("clover_own", make_image("clover_pic", img), clip=True)


def paint_lucky(img, x0, y0, w, h, seed):
    """A lucky four-leaf's leaflet on a square (u across, v from its foot to its tip): a heart cut out of it (see-through
    round it), pointed at its foot, two round lobes with a deep notch between them at its tip; shining gold, a
    pale-gold line up its middle, a deeper gold edge."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    X = (xx + 0.5) / w - 0.5
    V = (yy + 0.5) / h
    ax = np.abs(X)
    lobe = 0.26 - np.sqrt((ax - 0.24) ** 2 + (V - 0.7) ** 2)
    k_ = 0.5 / 0.66
    tri = np.where((V >= 0.04) & (V <= 0.72), (k_ * (V - 0.04) - ax) / math.sqrt(1 + k_ * k_), -1.0)
    inside = np.maximum(lobe, tri)
    n = noise((h, w), seed, w * 0.4)
    t = smooth(0.1, 0.9, V)[..., None]
    col = rgb("#EAB232")[None, None, :] * (1 - t) + rgb("#FFE27A")[None, None, :] * t
    col = col * (0.95 + 0.08 * n[..., None])
    rim = smooth(0.035, 0.012, inside)[..., None]
    col = col * (1 - rim) + rgb("#B8740C")[None, None, :] * rim
    mid = smooth(0.022, 0.008, ax) * smooth(0.06, 0.14, V) * smooth(0.8, 0.66, V)
    col = col * (1 - 0.85 * mid[..., None]) + rgb("#FFF6C8")[None, None, :] * (0.85 * mid[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = np.clip(inside / 0.006 + 0.5, 0, 1)


def heart_leaflet(size):
    return lambda s, w=size * 1.05: 0.004 + w * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.45


def clover(stage="ripe"):
    """stage: "ripe" (crop_clover), "leafy" (young: a small patch of trefoils), "bloom" (growing: the full patch, small
    pale green buds) or "bare" (between crops: the full patch of trefoils alone). At most 0.15 m tall in every look."""
    k.empty_scene()
    rng = random.Random(541)
    mat = clover_material()
    name = staged("crop_clover", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    n = 11 if young else 30
    R = 0.1 if young else 0.21
    for i in range(n):
        r = R * math.sqrt(rng.uniform(0.0, 1.0))
        a = rng.uniform(0, TAU)
        base = Vector((r * math.cos(a), r * math.sin(a), -0.01))
        h = (0.045 + 0.055 * (1 - r / R)) * (0.7 if young else 1.0) + rng.uniform(-0.01, 0.01)
        top = base + Vector((math.cos(a), math.sin(a), 0)) * 0.015 + UP * h
        stalk(sh, [base, top], [0.003, 0.0025], 3, CLO_STEM, lambda s: 0.7 + 0.3 * s)
        turn = rng.uniform(0, TAU)
        for j in range(3):
            size = rng.uniform(0.04, 0.05) * (0.85 if young else 1.0)
            leaf(sh, turn + TAU * j / 3, [(0.0, 0.0), (size * 0.5, size * 0.1), (size, size * 0.02)],
                 heart_leaflet(size), 2, 3, CLO_LEAF, shade_leaf(0.62, 0.95), cup=0.22, flare=0.05, round_tip=1.2,
                 twist=rng.uniform(-0.2, 0.2), phase=i + j, base=tuple(top))
    if stage == "ripe":
        # four big gold four-leaf clovers held up a little over the patch, tilted toward the camera (the farm's view:
        # from the front-right, farm_sprites.py AZ 45): four hearts with clear gaps between them (the luck: the
        # brightest part)
        for i, (x, y, z) in enumerate(((0.07, -0.08, 0.108), (-0.1, -0.03, 0.1), (0.1, 0.07, 0.104),
                                       (-0.03, 0.09, 0.112))):
            top = Vector((x, y, z))
            stalk(sh, [Vector((x * 0.6, y * 0.6, -0.01)), Vector((x * 0.85, y * 0.85, z * 0.6)), top],
                  [0.0032, 0.003, 0.0028], 4, CLO_STEM, lambda s: 0.7 + 0.3 * s)
            start = len(sh.bm.verts)
            turn = rng.uniform(0, TAU)
            for j in range(4):
                size = 0.05
                leaf(sh, turn + TAU * j / 4, [(0.002, 0.0), (size * 0.5, size * 0.05), (size, size * 0.03)],
                     lambda s_, w=size: w, 2, 2, CLO_LUCKY, lambda s_, a_: 0.88 + 0.12 * s_, cup=0.12, round_tip=0.0,
                     phase=i + j)
            moved(sh, start, top, Vector((0.42 + x * 1.5, -0.42 + y * 1.5, 1.0)))
        # six round white-and-rose clover heads, tufted into little stars
        for i in range(6):
            a = TAU * i / 6 + rng.uniform(-0.3, 0.3)
            r = rng.uniform(0.03, 0.16)
            base = Vector((r * math.cos(a), r * math.sin(a), -0.01))
            top = base + Vector((0, 0, 0.105 + 0.01 * (1 - r / 0.16)))
            stalk(sh, [base, top], [0.003, 0.0025], 4, CLO_STEM, lambda s: 0.7 + 0.3 * s)
            ball(sh, CLO_HEAD, top + Vector((0, 0, 0.014)), 0.02, sides=8, rows=4, squash=1.05,
                 shade=lambda s: 0.78 + 0.22 * s,
                 wobble=lambda th, s, p=i: (1 + 0.22 * math.cos(8 * th + p) * math.sin(math.pi * s), 0.0))
    elif stage == "bloom":
        # six small pointed pale green buds on stalks (no gold, no white)
        for i in range(6):
            a = TAU * i / 6 + rng.uniform(-0.3, 0.3)
            r = rng.uniform(0.03, 0.16)
            base = Vector((r * math.cos(a), r * math.sin(a), -0.01))
            top = base + Vector((0, 0, 0.1 + 0.012 * (1 - r / 0.16)))
            stalk(sh, [base, top], [0.003, 0.0025], 4, CLO_STEM, lambda s: 0.7 + 0.3 * s)
            lathe_grid(sh, [(0.005, 0.0), (0.013, 0.009), (0.014, 0.021), (0.008, 0.032), (0.0, 0.039)], 6, CLO_BUD,
                       lambda s: 0.75 + 0.25 * s, at=tuple(top - UP * 0.002))
    finish(name, sh, mat, 2070)


for st in ("ripe", "leafy", "bloom", "bare"):
    marigolds(st)
for st in ("ripe", "leafy", "bloom", "bare"):
    clover(st)
