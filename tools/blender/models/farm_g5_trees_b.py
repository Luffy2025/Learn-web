"""The farm's pomegranate, figs and kiwi, remade with their growing stages (the farm rework's stage 3c: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: stems and leaves, no produce) and its "bloom" look (growing: its flowers or first green fruit, never the
ripe produce's colour). Grade 5's crops have no soil of their own: the farm draws its shared mound under them; the foot
at the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_9.py's, which built these crops before). Each young
look is already its grown outline, so every stage reads as its crop at a plot's picture size, beside the farm's other
little trees (the peach's open vase, the cherry's lollipop, the mango's umbrella, the avocado's round crown):

  crop_pomegranate        a many-stemmed shrub (about 0.6 m, no single trunk): six stems fanning up from the foot into a
                          dense vase of small glossy dark leaves, and five big red pomegranates (bigger than life, the
                          brightest part) on its outer side, each with its pointed crown.
  crop_pomegranate_leafy  young: the same fan, smaller (about 0.4 m): five thin stems and their small dark leaves.
  crop_pomegranate_bloom  growing: the full shrub dotted with orange trumpet flowers at its tips (no red fruit).
  crop_figs               low and wide (about 0.5 m tall, 0.65 m across): a short pale trunk forking into four branches
                          reaching out nearly level, big five-lobed leaves in clusters at their ends, plump purple figs
                          (their necks green, a pale shine) hanging on the outer side.
  crop_figs_leafy         young: a stubby trunk with three short branches, a few big lobed leaves (already low and wide).
  crop_figs_bloom         growing: the tree a little smaller, small pale-green figs at its branch tips.
  crop_kiwi               a vine on one post with a T-bar (about 0.6 m; not the passion fruit's two posts): the vine
                          twining up the post and out along the bar, round leaves over it (a flat-topped canopy), a row of
                          big fuzzy brown kiwis hanging at its front and one cut in half, its green face to the camera.
  crop_kiwi_leafy         young: the bare post and bar, a young vine twining halfway up the post with a few round leaves.
  crop_kiwi_bloom         growing: the vine along the bar, creamy cup flowers with golden middles hanging at its front.

Materials (the game keeps "..._own" colours; the same names and one picture in every stage, so they never clash):
  pomegranate_own   the pomegranate's leaves, fruit, crowns, flowers and bark
  fig_own           the fig's leaves, purple and green figs and bark
  kiwi_own          the kiwi's leaves, fruit, cut face, flowers, vine and post

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g5_trees_b
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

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


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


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


def spray(sh, rng, rect, at, toward, n, L, w, rise=(0.1, 0.5), lo=0.6, spread=1.0, cup=0.25, nu=2, nv=2):
    """A spray of n leaves at `at`, fanning round `toward` (an angle)."""
    for j in range(n):
        la = toward + (j - (n - 1) / 2) * spread + rng.uniform(-0.25, 0.25)
        Lj = L * rng.uniform(0.85, 1.1)
        r = rng.uniform(*rise)
        leaf(sh, la, [(0.0, 0.0), (Lj * 0.5, Lj * (r * 0.6 + 0.04)), (Lj, Lj * r)], oval(w), nu, nv, rect, leaf_shade(lo),
             cup=cup, flare=0.1, round_tip=0.6, twist=rng.uniform(-0.4, 0.4), phase=j, base=tuple(at))


def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16, k_=0.8):
    """A glossy skin: dark below, lighter above, one bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    for cu in (at[0], (at[0] + 0.5) % 1.0):
        du = np.minimum(np.abs(u - cu), 1 - np.abs(u - cu))
        sh = smooth(size, size * 0.15, np.sqrt(du ** 2 * 3 + (v - at[1]) ** 2))
        col = col * (1 - k_ * sh[..., None]) + spec[None, None, :] * (k_ * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Pomegranate: a many-stemmed shrub

P_LEAF, P_FRUIT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
P_BARK, P_CROWN, P_FLOWER = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def pomegranate_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a small glossy leaf (a deep, quiet green in a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#244E28"), rgb("#3E7034"), rgb("#5E8C4E"), rgb("#2C5A2E"), 923,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.07)
    # the fruit: a bright leathery red, a soft shine on two sides
    paint_shine(img, 256, 256, 256, 256, rgb("#B82428"), rgb("#EE4E40"), rgb("#FFE2D4"), 924, at=(0.3, 0.62), size=0.17)
    paint_band(img, 256, 128, 128, 128, rgb("#4E3828"), rgb("#7E6048"), 925, mottle=0.1, streaks=0.3)
    paint_band(img, 384, 128, 128, 128, rgb("#8A2A24"), rgb("#C8503C"), 927, mottle=0.08, streaks=0.2)
    # the trumpet flowers: a deep orange tube opening to a bright orange rim (never the fruit's red)
    paint_band(img, 256, 0, 256, 128, rgb("#D25A1C"), rgb("#FF9A3C"), 926, mottle=0.05, streaks=0.15)
    return shaded_material("pomegranate_own", make_image("pomegranate_pic", img), clip=True)


def pom_crown(sh, at, r, axis):
    """The pomegranate's crown: a short tube of pointed sepals standing out of its blossom end."""
    start = len(sh.bm.verts)
    prof = [(r * 0.3, -r * 0.12), (r * 0.25, r * 0.26), (r * 0.4, r * 0.62)]
    lathe_grid(sh, prof, 10, P_CROWN, lambda s: 0.7 + 0.25 * s,
               wobble=lambda th, s: (1.0, s * r * (0.2 if round(th / (TAU / 10)) % 2 == 0 else -0.16)))
    moved(sh, start, at, axis)


def trumpet(sh, at, axis, size):
    """An orange trumpet flower: a fleshy tube flaring to a scalloped rim, facing `axis`."""
    start = len(sh.bm.verts)
    prof = [(size * 0.2, 0.0), (size * 0.32, size * 0.5), (size * 0.42, size * 0.85), (size * 0.75, size * 1.05)]
    lathe_grid(sh, prof, 6, P_FLOWER, lambda s: 0.82 + 0.18 * s,
               wobble=lambda th, s: (1.0 + (0.18 * math.cos(6 * th) if s > 0.9 else 0.0), 0.0))
    moved(sh, start, at, axis)


def pomegranate(stage="ripe"):
    """stage: "ripe" (crop_pomegranate), "leafy" (young: a smaller fan of thin stems and leaves) or "bloom" (growing:
    the shrub with orange trumpet flowers)."""
    k.empty_scene()
    rng = random.Random(921)
    mat = pomegranate_material()
    name = staged("crop_pomegranate", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    sc = 0.95 if stage == "bloom" else 1.0
    tall_k, out_k = (0.55, 0.8) if young else (1.0, 1.0)
    n_stems = 5 if young else 6
    cam = Vector((0.55, -0.67, 0)).normalized()
    tips = []
    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.2, 0.2) + 0.3
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * 0.02 + Vector((0, 0, -0.02))
        tall = (rng.uniform(0.5, 0.58) if i % 2 == 0 else rng.uniform(0.42, 0.48)) * tall_k
        tip = foot + D * rng.uniform(0.17, 0.21) * sc * out_k + UP * tall * sc
        mid = foot + D * 0.045 * sc * out_k + UP * tall * 0.45 * sc
        stalk(sh, [foot, mid, tip], [0.012 if not young else 0.009, 0.008 if not young else 0.006, 0.004], 5, P_BARK,
              lambda s: 0.7 + 0.3 * s)
        tips.append((tip, a, D, foot, mid))
        # small glossy leaves in sprays up the stem's upper part (the stems' feet stay bare: a shrub of stems)
        ts = (0.4, 0.6, 0.8, 1.0) if young else (0.3, 0.42, 0.54, 0.66, 0.78, 0.9, 1.0)
        for t in ts:
            at = (mid.lerp(tip, (t - 0.45) / 0.55) if t > 0.45 else foot.lerp(mid, t / 0.45))
            spray(sh, rng, P_LEAF, at, a + rng.uniform(-0.9, 0.9), 6 if young else 7, 0.075 if young else 0.085,
                  0.028, rise=(-0.2, 0.6), lo=0.55, spread=0.9, nu=1)
        # a tuft standing at the tip
        spray(sh, rng, P_LEAF, tip, a, 4, 0.075, 0.024, rise=(0.6, 1.1), lo=0.62, spread=1.2, nu=1)

    if stage == "ripe":
        # five big red pomegranates on the shrub's outer side (the side the farm's camera sees first), their crowns
        # turned out and up
        front = sorted(tips, key=lambda t_: -t_[2].dot(cam))[:5]
        for i, (tip, a, D, foot, mid) in enumerate(front):
            at = mid.lerp(tip, 0.5 + 0.12 * (i % 2)) + D * 0.085 + UP * rng.uniform(-0.03, 0.0)
            r = 0.058
            ball(sh, P_FRUIT, at, r, sides=8, rows=5, squash=0.92, shade=lambda s: 0.74 + 0.26 * s,
                 wobble=lambda th, s: (1 + 0.04 * math.sin(5 * th), 0.0))
            axis = (UP * 0.85 + D * 0.45 + cam * 0.15).normalized()
            pom_crown(sh, at + axis * r * 0.82, r, axis)
    elif stage == "bloom":
        # orange trumpet flowers out at the tips and along the outer sprays
        for tip, a, D, foot, mid in tips:
            for t in (1.0, 0.72):
                at = mid.lerp(tip, t) + D * (0.05 if t < 1 else 0.03) + UP * (0.02 if t == 1.0 else 0.0)
                axis = (D * 0.8 + UP * (0.6 if t == 1.0 else 0.2) + Vector((0.3, -0.3, 0))).normalized()
                trumpet(sh, at, axis, 0.042)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Figs: low and wide, big lobed leaves

F_LEAF, F_FIG = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
F_GREEN, F_BARK = (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def fig_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: one lobe of the big fig leaf (a quiet mid green, paler veins, never bright)
    paint_leaf(img, 0, 0, 256, 512, rgb("#335E2C"), rgb("#4E8040"), rgb("#729E5C"), rgb("#3C6A34"), 933,
               veins=5, vein_slope=0.7, rib=0.06, rim_w=0.04, vein_w=0.014, mottle=0.06)
    # the ripe fig (v up from its belly to its stalk end): a plump purple, its neck turning green, a pale shine
    paint_shine(img, 256, 256, 256, 256, rgb("#7C3C92"), rgb("#B07CC4"), rgb("#F8ECFA"), 934, at=(0.3, 0.42), size=0.2)
    yy = (np.arange(256, dtype=np.float32) + 0.5) / 256
    neck = smooth(0.6, 0.86, yy)[:, None, None]
    reg = img[256:512, 256:512, :3]
    reg[...] = reg * (1 - neck) + rgb("#6E8A48")[None, None, :] * neck
    # the young figs: small, pale green
    paint_shine(img, 256, 128, 256, 128, rgb("#A8BC5A"), rgb("#D4E08A"), rgb("#F6F8DC"), 936, at=(0.3, 0.5), size=0.16,
                k_=0.6)
    # the smooth pale grey-brown bark
    paint_band(img, 256, 0, 256, 128, rgb("#6E6254"), rgb("#9A8C7A"), 935, mottle=0.08, streaks=0.2)
    return shaded_material("fig_own", make_image("fig_pic", img), clip=True)


FIG_LOBES = ((0.0, 1.0, 0.72, 3), (0.55, 0.84, 0.64, 2), (-0.55, 0.84, 0.64, 2), (1.1, 0.6, 0.56, 2), (-1.1, 0.6, 0.56, 2))


def fig_leaf(sh, rng, at, a, L, rise, lo, phase):
    """A big fig leaf: five rounded lobes fanning from its stalk end (the middle one longest)."""
    tw = rng.uniform(-0.2, 0.2)
    for j, (off, lf, wf, nv) in enumerate(FIG_LOBES):
        Ll = L * lf
        r = rise - 0.1 * abs(off)
        leaf(sh, a + off, [(0.0, 0.0), (Ll * 0.5, Ll * (r * 0.6 + 0.05)), (Ll, Ll * r)], oval(Ll * wf), 2, nv, F_LEAF,
             leaf_shade(lo), cup=0.08, flare=0.05, round_tip=0.95, twist=tw, phase=phase + j, base=tuple(at))


def fig_fruit(sh, at, L, R, rect, sides=7):
    """A pear-shaped fig hanging from its stalk end (at the top)."""
    prof = [(0.0, -L), (R * 0.75, -L * 0.96), (R, -L * 0.78), (R * 0.9, -L * 0.55), (R * 0.58, -L * 0.33),
            (R * 0.3, -L * 0.15), (R * 0.12, -L * 0.03), (0.0, 0.0)]
    lathe_grid(sh, prof, sides, rect, lambda s: 0.72 + 0.28 * s, at=tuple(at))


def figs(stage="ripe"):
    """stage: "ripe" (crop_figs), "leafy" (young: a stubby trunk, three short branches, a few big leaves) or "bloom"
    (growing: small green figs)."""
    k.empty_scene()
    rng = random.Random(931)
    mat = fig_material()
    name = staged("crop_figs", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    sc = 0.7 if young else (0.94 if stage == "bloom" else 1.0)
    fork = Vector((0.0, 0.0, 0.14 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.006, 0.0, 0.07 * sc)), fork], [0.026 * sc, 0.022 * sc, 0.019 * sc], 6,
          F_BARK, lambda s: 0.65 + 0.35 * s)
    nb = 3 if young else 4
    for i in range(nb):
        a = TAU * i / nb + rng.uniform(-0.2, 0.2) + 0.4
        D = Vector((math.cos(a), math.sin(a), 0))
        tip = fork + D * rng.uniform(0.19, 0.22) * sc + UP * rng.uniform(0.2, 0.26) * sc
        mid = fork + D * 0.11 * sc + UP * 0.04 * sc
        stalk(sh, [fork, mid, tip], [0.014 * sc, 0.011 * sc, 0.007 * sc], 5, F_BARK, lambda s: 0.7 + 0.3 * s)
        # big lobed leaves at the branch's end, out and up (a wide, low, open crown with gaps between its clusters)
        cnt = 3 if young else 4
        for j in range(cnt):
            la = a + (j - (cnt - 1) / 2) * 1.0 + rng.uniform(-0.2, 0.2)
            L = rng.uniform(0.13, 0.15) * (0.92 if young else 1.0)
            rise = rng.uniform(0.15, 0.5) if j % 2 == 0 else rng.uniform(-0.15, 0.2)
            fig_leaf(sh, rng, tip, la, L, rise, 0.6, i * 7 + j)
        if not young:
            # and one along the branch
            fig_leaf(sh, rng, mid.lerp(tip, 0.5), a + rng.choice((-1.3, 1.3)), 0.12, 0.25, 0.55, i * 7 + 5)
        if stage == "ripe":
            # plump purple figs hanging on the branch's outer side, past the leaves (big enough to see)
            side = Vector((-D.y, D.x, 0))
            for at in (tip + D * 0.085 - UP * 0.005, tip + D * 0.05 + side * 0.07 - UP * 0.03):
                fig_fruit(sh, at, 0.1, 0.052, F_FIG)
        elif stage == "bloom":
            side = Vector((-D.y, D.x, 0))
            for at in (tip + D * 0.08 - UP * 0.005, tip + D * 0.05 + side * 0.065 - UP * 0.025):
                fig_fruit(sh, at, 0.062, 0.036, F_GREEN, sides=6)
    if young:
        # a tuft of new leaves standing in the middle
        for j in range(2):
            fig_leaf(sh, rng, fork + UP * 0.01, TAU * j / 2 + 1.0, 0.1, 0.9, 0.62, 40 + j)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Kiwi fruit: one post and a T-bar

K_LEAF, K_FRUIT, K_CUT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
K_WOOD, K_VINE = (0.5, 0.0, 0.75, 0.5), (0.75, 0.0, 1.0, 0.25)
K_GOLD, K_PETAL = (0.75, 0.25, 1.0, 0.3), (0.75, 0.3, 1.0, 0.5)


def paint_cut(img, x0, y0, w, h, seed):
    """The cut face (u round it, v out from its middle): a cream core, a ring of black seeds, bright green flesh with
    soft rays, a thin brown skin at its rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    flesh = rgb("#7CC23A")[None, None, :] * (1 - v[..., None]) + rgb("#A6D850")[None, None, :] * v[..., None]
    ray = 0.5 + 0.5 * np.cos(u * TAU * 16)
    flesh = flesh * (0.95 + 0.08 * ray[..., None] * smooth(0.4, 0.6, v)[..., None]) * (0.96 + 0.06 * n[..., None])
    core = smooth(0.26, 0.18, v)[..., None]
    col = flesh * (1 - core) + rgb("#F2F0C8")[None, None, :] * core
    seeds = (np.abs(((u * 18) % 1) - 0.5) < 0.22) & (v > 0.27) & (v < 0.42)
    col[seeds] = rgb("#1A1612")
    rim = smooth(0.9, 0.97, v)[..., None]
    col = col * (1 - rim) + rgb("#8A6440")[None, None, :] * rim
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_fuzz(img, x0, y0, w, h, seed):
    """The kiwi's fuzzy brown skin: a warm brown, lighter towards its shoulder, fine hairs speckled over it."""
    paint_band(img, x0, y0, w, h, rgb("#86603A"), rgb("#B89066"), seed, mottle=0.12, power=0.8)
    rng = np.random.default_rng(seed)
    sp = rng.random((h, w)).astype(np.float32)
    reg = img[y0:y0 + h, x0:x0 + w, :3]
    reg[sp > 0.93] *= 1.12
    reg[sp < 0.07] *= 0.86
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    for cu in (0.3, 0.8):
        du = np.minimum(np.abs(u - cu), 1 - np.abs(u - cu))
        g = smooth(0.2, 0.04, np.sqrt(du ** 2 * 3 + (v - 0.62) ** 2))
        reg[...] = reg * (1 - 0.35 * g[..., None]) + rgb("#E8D2B0")[None, None, :] * (0.35 * g[..., None])
    np.clip(reg, 0, 1, out=reg)


def kiwi_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a round leaf (a quiet deep green, paler veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5C2C"), rgb("#4C823E"), rgb("#76A262"), rgb("#386A34"), 943,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.08)
    paint_fuzz(img, 256, 256, 256, 128, 944)
    paint_cut(img, 256, 384, 256, 128, 946)
    paint_band(img, 256, 0, 128, 256, rgb("#6E5236"), rgb("#9C7C58"), 945, mottle=0.1, streaks=0.4)
    paint_band(img, 384, 0, 128, 128, rgb("#5A3E2A"), rgb("#7E5A3C"), 947, mottle=0.1, streaks=0.2)
    paint_band(img, 384, 128, 128, 26, rgb("#E0B030"), rgb("#F6D458"), 948, mottle=0.06)
    # the petals: cream from a faint yellow foot to a near-white rim
    paint_band(img, 384, 154, 128, 102, rgb("#E2CC8C"), rgb("#F2E4B4"), 949, mottle=0.04, streaks=0.1)
    return shaded_material("kiwi_own", make_image("kiwi_pic", img), clip=True)


def helix(foot, top, turns, r, n=10, phase=0.0):
    return [foot.lerp(top, i / n) + Vector((math.cos(phase + TAU * turns * i / n), math.sin(phase + TAU * turns * i / n),
                                            0)) * r for i in range(n + 1)]


def round_leaf(sh, rng, at, a, L, rise, lo, phase, nu=3):
    leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * (rise + 0.1)), (L, L * rise)], oval(L * 0.82), nu, 3, K_LEAF, leaf_shade(lo),
         cup=0.2, flare=0.1, round_tip=0.85, twist=rng.uniform(-0.3, 0.3), phase=phase, base=tuple(at))


def cup_flower(sh, rng, at, facing, L):
    """A creamy cup flower: five rounded petals rising round a golden middle, facing `facing`."""
    start = len(sh.bm.verts)
    a0 = rng.uniform(0, TAU)
    for j in range(5):
        leaf(sh, a0 + TAU * j / 5, [(0.0, 0.0), (L * 0.45, L * 0.3), (L * 0.85, L * 0.72)], oval(L * 1.15), 1, 3, K_PETAL,
             lambda s, a_: 0.8 + 0.15 * s, cup=0.3, round_tip=0.9)
    lathe_grid(sh, [(0.0, 0.0), (L * 0.42, 0.008), (0.0, L * 0.4)], 5, K_GOLD, lambda s: 0.95)
    moved(sh, start, at, facing)


def cut_half(sh, at, facing, a, c):
    """A kiwi cut in half: its brown back and its flat green face (towards `facing`)."""
    start = len(sh.bm.verts)
    prof = [(0.0, -c), (a * 0.6, -c * 0.82), (a * 0.92, -c * 0.42), (a, 0.0)]
    lathe_grid(sh, prof, 10, K_FRUIT, lambda s: 0.72 + 0.28 * s)
    lathe_grid(sh, [(0.0, 0.002), (a * 0.4, 0.002), (a * 0.75, 0.002), (a, 0.002)], 10, K_CUT, lambda s: 0.98)
    moved(sh, start, at, facing)


def kiwi(stage="ripe"):
    """stage: "ripe" (crop_kiwi), "leafy" (young: a vine twining halfway up the bare post) or "bloom" (growing: the
    vine along the bar with creamy cup flowers)."""
    k.empty_scene()
    rng = random.Random(941)
    mat = kiwi_material()
    name = staged("crop_kiwi", stage)
    sh = Sheet(name)
    H, BAR, HALF = 0.57, 0.54, 0.185
    # one post and a T-bar across its top, the bar along x (seen side-on from the farm's camera at the front)
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, H))], [0.014, 0.012], 6, K_WOOD, lambda s: 0.72 + 0.28 * s,
          cap_top=True)
    stalk(sh, [Vector((-HALF, 0, BAR)), Vector((HALF, 0, BAR))], [0.011, 0.011], 5, K_WOOD, lambda s: 0.82)
    if stage == "leafy":
        # a young vine twining halfway up the post, a few round leaves and one shoot reaching up
        vine = helix(Vector((0.0, 0.0, -0.01)), Vector((0.0, 0.0, 0.36)), 1.6, 0.02, n=10, phase=-0.8)
        stalk(sh, vine, [0.006] * len(vine), 4, K_VINE, lambda s: 0.75)
        for j, z in enumerate((0.06, 0.13, 0.2, 0.26, 0.32, 0.37)):
            a = -0.9 + j * 2.3 + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(a), math.sin(a), 0))
            round_leaf(sh, rng, Vector((0, 0, z)) + D * 0.02, a, 0.085 + 0.006 * j, rng.uniform(0.0, 0.35), 0.6, j)
        round_leaf(sh, rng, Vector((0.0, 0.0, 0.4)), -0.6, 0.06, 0.9, 0.66, 9)
        for j, z in enumerate((0.1, 0.23)):
            a = 0.6 + j * 2.6
            round_leaf(sh, rng, Vector((math.cos(a), math.sin(a), 0)) * 0.02 + Vector((0, 0, z)), a, 0.09, 0.2, 0.6, 12 + j)
        finish(name, sh, mat, 2000)
        return

    # the vine twining up the post and out both ways along the bar
    vine = helix(Vector((0.0, 0.0, -0.01)), Vector((0.0, 0.0, BAR)), 2.5, 0.019, n=12, phase=-0.8)
    stalk(sh, vine, [0.006] * len(vine), 4, K_VINE, lambda s: 0.75)
    for side in (1, -1):
        run = [Vector((side * (HALF - 0.01) * i / 8, 0.016 * math.cos(TAU * 2 * i / 8),
                       BAR + 0.016 * math.sin(TAU * 2 * i / 8))) for i in range(9)]
        stalk(sh, run, [0.005] * len(run), 4, K_VINE, lambda s: 0.75)
    # round leaves over the bar (a flat-topped canopy, its leaves tipping out to both sides and the ends)
    for x in (-0.17, -0.11, -0.055, 0.0, 0.055, 0.11, 0.17):
        for s_ in (1, -1):
            a = math.atan2(s_ * 0.85, rng.uniform(-0.5, 0.5) + (0.3 if abs(x) > 0.15 else 0.0) * math.copysign(1, x))
            L = rng.uniform(0.09, 0.105)
            round_leaf(sh, rng, Vector((x, 0.0, BAR + 0.012)), a, L, rng.uniform(-0.15, 0.15), 0.56, int(x * 100) + s_)
    for x in (-0.1, 0.03, 0.15):
        round_leaf(sh, rng, Vector((x, 0.0, BAR + 0.02)), rng.uniform(0, TAU), 0.08, 0.6, 0.66, int(x * 50))
    # a few leaves down the post
    for j, z in enumerate((0.16, 0.3, 0.42)):
        a = 2.4 + j * 2.1
        round_leaf(sh, rng, Vector((math.cos(a), math.sin(a), 0)) * 0.02 + Vector((0, 0, z)), a, 0.075, 0.2, 0.58, 20 + j)

    if stage == "ripe":
        # big fuzzy brown kiwis hanging in a row at the bar's front; one cut in half, its face to the camera
        for i, x in enumerate((-0.15, -0.09, -0.03, 0.03, 0.09, 0.15)):
            at = Vector((x, -0.05, BAR - 0.085 - 0.012 * (i % 2)))
            stalk(sh, [Vector((x, -0.01, BAR - 0.005)), at + UP * 0.038], [0.0025, 0.002], 3, K_VINE, lambda s: 0.7)
            if i == 3:
                # the cut half hangs in the row, a little lower and in front, its green face to the camera
                at = Vector((x + 0.01, -0.085, BAR - 0.14))
                stalk(sh, [Vector((x, -0.05, BAR - 0.05)), at + Vector((0, 0.02, 0.04))], [0.0025, 0.002], 3, K_VINE,
                      lambda s: 0.7)
                cut_half(sh, at, (0.55, -0.72, 0.42), 0.042, 0.05)
                continue
            ball(sh, K_FRUIT, at, 0.033, sides=8, rows=5, squash=1.28, shade=lambda s: 0.68 + 0.32 * s)
    elif stage == "bloom":
        # creamy cup flowers hanging at the bar's front, turned out to the camera
        for i, x in enumerate((-0.16, -0.105, -0.05, 0.005, 0.06, 0.115, 0.165)):
            at = Vector((x, -0.06, BAR - 0.055 - 0.02 * (i % 2)))
            stalk(sh, [Vector((x, -0.01, BAR - 0.005)), at + Vector((0, 0.01, 0.01))], [0.002, 0.0018], 3, K_VINE,
                  lambda s: 0.7)
            cup_flower(sh, rng, at, (0.4, -0.8, 0.3 + 0.1 * (i % 2)), 0.034)
        for x in (-0.12, 0.02, 0.13):
            cup_flower(sh, rng, Vector((x, -0.06, BAR + 0.03)), (0.3, -0.6, 0.75), 0.03)
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    pomegranate(st)
    figs(st)
    kiwi(st)
