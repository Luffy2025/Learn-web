"""The farm's climbing crops, remade with their growing stages (the farm rework's stage 3a2: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: the support with a young vine low on it, no produce) and its "bloom" look (growing: the vine up the support
with its flowers, never the ripe produce's colour). Replaces farm_crops_2.py's beans() and peas() (same names, materials
and sizes). No soil: grade 2's crops stand on the game's shared mound; the foot at the soil (z = 0).

Told apart at the farm window's size (about 30 px), in greyscale too: the tomato tripod is a green cone; the beans a tall
upright frame (two poles and a crossbar: a flat-topped green wall) with long bright pods hanging in bunches; the peas a
shorter fan of twiggy pea sticks spreading out at the top (a rounded green crown) with plump bright pods. The frame and
the fan face the farm's camera (turned 45 degrees: its front-right corner nearest you).

  crop_beans          runner beans up a frame of two hazel poles and a crossbar (about 1.05 m) with two strings between:
                      four vines twining up to the bar, big heart-shaped leaves in threes (an olive-to-meadow green), and
                      bunches of long bright yellow-green pods hanging on its front (bigger than life, the brightest part).
  crop_beans_leafy    the bare frame and strings, four young vines low on them with small leaves in threes.
  crop_beans_bloom    the vines two thirds up the frame, short sprays of scarlet flowers sticking out, no pods.
  crop_peas           peas up a fan of twiggy pea sticks (about 0.78 m) spreading out at the top: blue-green rounded
                      leaflets in pairs, curly tendrils, plump bright green pods hanging round its outside (bigger than
                      life, the brightest part).
  crop_peas_leafy     the bare sticks, young pea shoots low on them with small leaflets and curly tendrils.
  crop_peas_bloom     the vines two thirds up the sticks, white pea flowers blushed pink and a few flat pale pods.

Materials (the game keeps "..._own" colours; the same names and pictures in every stage):
  bean_own   the beans' poles, strings, vines, leaves, pods and flowers (one painted picture: bean_pic)
  pea_own    the peas' sticks, vines, leaves, tendrils, pods and flowers (one painted picture: pea_pic)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like flowers
(docs/COLLISION.md), as before.

Build them:  tools\\blender\\make-model.ps1 farm_g2_climbers
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import TAU, UP, Sheet, leaf, make_image, paint_band, paint_leaf, rgb, shaded_material, smooth, stalk  # noqa: E402

opts = k.args()

# (the farm's camera looks from the front right, 45 degrees round: the frame and the fan run across its view (the
# beans' frame turned 30 degrees, so its box stays its size))
F = N = None
AZ_F = AZ_N = 0.0


def facing(deg):
    """Turn the support `deg` degrees round from the x axis: F along it (the camera's left to right), N out of its front."""
    global F, N, AZ_F, AZ_N
    a = math.radians(deg)
    F = Vector((math.cos(a), math.sin(a), 0))
    N = Vector((math.sin(a), -math.cos(a), 0))
    AZ_F, AZ_N = a, a - math.pi / 2


def round_pods(img, x0, y0, w, h):
    """Shade a pod's band round it (u): a darker side and a lighter seam, so a pod reads round, not a flat blade."""
    u = (np.arange(w, dtype=np.float32) + 0.5) / w
    f = 0.8 + 0.2 * np.cos(TAU * (u - 0.3))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(img[y0:y0 + h, x0:x0 + w, :3] * f[None, :, None], 0, 1)


def P(u, v, z):
    """A point u along the support, v out of its front, z up."""
    return F * u + N * v + UP * z


def shade_leaf(lo):
    return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def helix(foot, top, turns, r, n=10, phase=0.0):
    """Points twining round the line from foot to top (a vine up a pole or a string)."""
    out = []
    for i in range(n + 1):
        t = i / n
        a = phase + TAU * turns * t
        out.append(foot.lerp(top, t) + Vector((r * math.cos(a), r * math.sin(a), 0)))
    return out


def cut_out(img, x0, y0, w, h, width):
    """A leaf's outline cut into its painted rectangle (see-through outside it): width(v) its full width (0 to 1) at v."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    img[y0:y0 + h, x0:x0 + w, 3] = np.clip((width(v) - a) / 0.03, 0, 1)


def curl(sh, at, a, rect, size=0.025, up=0.05, sides=3, n=6):
    """A curly tendril (a pea's, a young bean's tip) rising from `at`."""
    pts = [at + Vector((size * q * math.cos(q * 9 + a), size * q * math.sin(q * 9 + a), up * q)) for q in [i / n for i in range(n + 1)]]
    stalk(sh, pts, [0.0022] * len(pts), sides, rect, lambda s: 0.9)


# ===========================================================================
# Runner beans up a frame

BEAN_H = 1.0      # the crossbar
BEAN_POLE = 0.22  # the poles' half-spread (along the frame)
BEAN_VINES = [-0.205, -0.07, 0.07, 0.205]


def paint_bean():
    """bean_pic: the heart-shaped leaflet (left half), then up the right half: the vine, the flowers' scarlet, the poles'
    hazel wood, the strings' twine, the pods' bright yellow-green."""
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # (a narrow light-to-dark range: olive to meadow green, nothing over-bright: the pods are the brightest thing)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3F6A2C"), rgb("#6C9A44"), rgb("#8DB35E"), rgb("#5F8C3A"), 283,
               veins=5, vein_slope=1.0, rib=0.06, rim_w=0.04, vein_w=0.013, mottle=0.1)
    cut_out(img, 0, 0, 256, 512, lambda v: np.sin(np.pi * np.clip(v * 0.97 + 0.03, 0, 1) ** 0.85) ** 0.55 * (1.18 - 0.45 * v))
    paint_band(img, 256, 0, 256, 32, rgb("#3E6628"), rgb("#628E3C"), 287, mottle=0.05)          # vine
    paint_band(img, 256, 32, 256, 64, rgb("#C0281E"), rgb("#FF5A3C"), 286, mottle=0.05)          # flowers
    paint_band(img, 256, 96, 256, 112, rgb("#6E5234"), rgb("#9C7A50"), 285, mottle=0.08, streaks=0.25)  # poles
    paint_band(img, 256, 208, 256, 32, rgb("#B49A6A"), rgb("#D8C490"), 288, mottle=0.04)         # twine
    paint_band(img, 256, 240, 256, 272, rgb("#C8DC48"), rgb("#F6F890"), 284, mottle=0.06, streaks=0.08)  # pods
    round_pods(img, 256, 240, 256, 272)
    return img


def beans(stage="ripe"):
    """stage: "ripe" (crop_beans), "leafy" or "bloom"."""
    k.empty_scene()
    facing(30)
    rng = random.Random(281)
    mat = shaded_material("bean_own", make_image("bean_pic", paint_bean()), clip=True)
    LEAF, VINE, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.0625), (0.5, 0.0625, 1.0, 0.1875)
    WOOD, TWINE, POD = (0.5, 0.1875, 1.0, 0.40625), (0.5, 0.40625, 1.0, 0.46875), (0.5, 0.47, 1.0, 1.0)
    name = "crop_beans" if stage == "ripe" else "crop_beans_" + stage
    sh = Sheet(name)

    # the frame: two poles leaning in a touch, a crossbar lashed across their tops, two strings down from it
    for sgn in (-1, 1):
        stalk(sh, [P(sgn * BEAN_POLE, 0, -0.02), P(sgn * (BEAN_POLE - 0.006), 0, 0.55), P(sgn * (BEAN_POLE - 0.012), 0, BEAN_H + 0.06)],
              [0.012, 0.011, 0.0095], 5, WOOD, lambda s: 0.8 + 0.2 * s, cap_top=True)
    stalk(sh, [P(-BEAN_POLE - 0.045, -0.014, BEAN_H), P(0, -0.014, BEAN_H + 0.006), P(BEAN_POLE + 0.045, -0.014, BEAN_H)],
          [0.009, 0.0095, 0.009], 4, WOOD, lambda s: 0.95)
    for u in BEAN_VINES[1:3]:
        stalk(sh, [P(u, 0, -0.01), P(u, -0.006, BEAN_H)], [0.0035, 0.0035], 3, TWINE, lambda s: 0.9)

    reach = {"leafy": 0.27, "bloom": 0.68, "ripe": 0.98}[stage]
    top = BEAN_H * reach
    young = stage == "leafy"
    tips = []
    for n, u in enumerate(BEAN_VINES):
        foot, head = P(u, 0, 0.0), P(u, 0, top)
        pts = helix(foot, head, 2.2 * reach + 0.4, 0.014, n=max(4, int(8 * reach) + 1), phase=n * 1.7)
        stalk(sh, pts, [0.006 - 0.002 * i / (len(pts) - 1) for i in range(len(pts))], 3, VINE, lambda s: 0.85)
        tips.append(pts[-1])
        out_f = 1 if u > 0 else -1
        z, j = 0.08 + 0.02 * (n % 2), 0
        step = 0.07 if not young else 0.075
        while z < top - 0.015:
            at = P(u, 0, z)
            side = 1 if (j + n) % 2 == 0 else -1
            # (out to the left and the right in turn, tilted to the front or the back: the vines' leaves meet between
            # them, a flat-topped wall of leaves seen from above; the outer vines' lean out past the poles)
            lr = side if abs(u) < 0.15 else (out_f if j % 3 else -out_f)
            az = AZ_F + (0 if lr > 0 else math.pi) + (0.7 if (j // 2 + n) % 2 else -0.7) * rng.uniform(0.7, 1.1)
            frac = z / BEAN_H
            size = 0.065 if young else (0.112 - 0.02 * frac)
            if abs(u) > 0.15 and lr == out_f:   # (past the poles: smaller and turned to the front or back, keeping its box)
                size *= 0.75
                az += (0.5 if (j // 2 + n) % 2 else -0.5) * lr
            dark = 0.86 + 0.14 * min(1.0, frac * 1.4)   # (lower leaves a touch darker: depth, not a brighter top)
            for d in (-0.62, 0.0, 0.62):
                s_ = size if d == 0 else size * 0.86
                leaf(sh, az + d, [(0.0, 0.0), (s_ * 0.35, s_ * 0.1), (s_, -s_ * 0.18)], lambda s, w=s_: w * 0.95, 2, 2, LEAF,
                     shade_leaf(0.62), cup=0.2, round_tip=0.0, twist=rng.uniform(-0.25, 0.25), base=tuple(at + UP * 0.005),
                     tint=(dark, dark, dark))
            z += step * rng.uniform(0.9, 1.1)
            j += 1
        # its growing tip: a small curl above the last leaves (young and growing); the ripe vines reach the bar
        if stage != "ripe":
            curl(sh, pts[-1], n, VINE, size=0.02, up=0.06)

    if stage == "ripe":
        # the vines over the top of the bar: a few leaves along it, so the top reads as a flat green edge
        for u in (-0.21, -0.07, 0.07, 0.21):
            at = P(u, 0, BEAN_H + 0.01)
            for side in (1, -1):
                az = AZ_N + (0 if side > 0 else math.pi) + rng.uniform(-0.5, 0.5)
                for d in (-0.62, 0.0, 0.62):
                    s_ = 0.085 if d == 0 else 0.073
                    leaf(sh, az + d, [(0.0, 0.0), (s_ * 0.35, s_ * 0.06), (s_, -s_ * 0.3)], lambda s, w=s_: w * 0.95, 2, 2, LEAF,
                         shade_leaf(0.62), cup=0.2, round_tip=0.0, twist=rng.uniform(-0.25, 0.25), base=tuple(at))
        # the pods: bunches of long bright pods hanging on the front (and a few on the back), bigger than life
        bunches = [(-0.205, 0.36), (-0.205, 0.74), (-0.07, 0.55), (-0.07, 0.92), (0.07, 0.38), (0.07, 0.75),
                   (0.205, 0.58), (0.205, 0.94)]
        for bi, (u, z) in enumerate(bunches):
            back = bi in (2, 6)
            v0 = -0.045 if back else 0.05
            for m in range(3):
                du = (m - 1) * 0.036 + rng.uniform(-0.005, 0.005)
                L = rng.uniform(0.26, 0.3) * (0.85 if m != 1 else 1.0)
                at = P(u + du, v0, z + (0.0 if m == 1 else -0.015))
                bend = F * rng.uniform(-0.02, 0.02) + N * (0.018 if not back else -0.018)
                path = [at, at - UP * L * 0.3 + bend * 0.4, at - UP * L * 0.68 + bend, at - UP * L + bend * 1.3]
                stalk(sh, path, [0.005, 0.015, 0.014, 0.003], 4, POD, lambda s: 1.0 - 0.12 * s)

    if stage == "bloom":
        # short sprays of scarlet flowers sticking out of the front (and the back), bigger than life; no pods yet
        sprays = [(-0.205, 0.3), (-0.205, 0.56), (-0.07, 0.43), (-0.07, 0.2), (0.07, 0.29), (0.07, 0.57), (0.205, 0.45),
                  (0.205, 0.22)]
        for si, (u, z) in enumerate(sprays):
            side = -1 if si in (3, 7) else 1
            base = P(u, 0, z)
            tip = base + N * side * 0.1 + UP * 0.05
            stalk(sh, [base, base.lerp(tip, 0.5) + UP * 0.01, tip], [0.003, 0.003, 0.0025], 3, VINE, lambda s: 0.85)
            for q in range(4):
                fl = base.lerp(tip, 0.35 + 0.65 * q / 3) + F * (0.018 if q % 2 else -0.018)
                for p_ in range(3):
                    leaf(sh, AZ_N + (0 if side > 0 else math.pi) + TAU * p_ / 3 + q, [(0.0, 0.0), (0.017, 0.013), (0.034, 0.016)],
                         lambda s: 0.008 + 0.028 * math.sin(math.pi * min(1.0, s * 0.9 + 0.1)), 1, 1, FLOWER,
                         lambda s, a_: 0.92 + 0.08 * s, cup=0.3, round_tip=0.0, base=tuple(fl))

    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2400, smooth_angle=60, keep_origin=True)


# ===========================================================================
# Peas up a fan of twiggy sticks

PEA_STICKS = [(-0.05, 0.015, -0.19, 0.74), (-0.018, -0.02, -0.065, 0.79), (0.018, 0.02, 0.065, 0.78), (0.05, -0.015, 0.19, 0.73)]
# (each: its foot along the fan, out of its front, its top along the fan, its height)


def paint_pea():
    """pea_pic: the rounded leaflet (left half), then up the right half: the vine and tendrils, the flowers (white, blushed
    pink at their top), the sticks' grey-brown twig, the flat young pods' pale green, the ripe pods' bright green."""
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # (blue-green, a narrow range, nothing over-bright: the pods are the brightest thing)
    paint_leaf(img, 0, 0, 256, 512, rgb("#486E52"), rgb("#76A07E"), rgb("#93B696"), rgb("#628A6A"), 293,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.08)
    cut_out(img, 0, 0, 256, 512, lambda v: np.sin(np.pi * np.clip(v * 0.94 + 0.04, 0, 1)) ** 0.6)
    paint_band(img, 256, 0, 256, 32, rgb("#557E44"), rgb("#7EA860"), 297, mottle=0.05)          # vine, tendrils
    paint_band(img, 256, 32, 256, 64, rgb("#F4F2EC"), rgb("#F2B6CC"), 296, mottle=0.03, power=1.6)  # flowers
    paint_band(img, 256, 96, 256, 128, rgb("#5E4A36"), rgb("#8A7258"), 295, mottle=0.1, streaks=0.25)  # sticks
    paint_band(img, 256, 224, 256, 48, rgb("#A8BE88"), rgb("#C4D4A4"), 298, mottle=0.04)         # flat young pods
    paint_band(img, 256, 272, 256, 240, rgb("#5CB038"), rgb("#A6E25E"), 294, mottle=0.07, power=0.8)  # pods
    round_pods(img, 256, 272, 256, 240)
    return img


def peas(stage="ripe"):
    """stage: "ripe" (crop_peas), "leafy" or "bloom"."""
    k.empty_scene()
    facing(45)
    rng = random.Random(291)
    mat = shaded_material("pea_own", make_image("pea_pic", paint_pea()), clip=True)
    LEAF, VINE, FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.0625), (0.5, 0.0625, 1.0, 0.1875)
    STICK, FLAT, POD = (0.5, 0.1875, 1.0, 0.4375), (0.5, 0.4375, 1.0, 0.53125), (0.5, 0.53125, 1.0, 1.0)
    name = "crop_peas" if stage == "ripe" else "crop_peas_" + stage
    sh = Sheet(name)

    # the pea sticks: four twiggy branches pushed in close together, fanning out to the top, each forking twice
    sticks = []
    for n, (fu, fv, tu, h) in enumerate(PEA_STICKS):
        f = P(fu, fv, -0.02)
        t = P(tu, fv * 0.5 + rng.uniform(-0.01, 0.01), h)
        mid = f.lerp(t, 0.5) + F * (0.012 if tu > 0 else -0.012)
        stalk(sh, [f, mid, t], [0.0065, 0.0045, 0.002], 4, STICK, lambda s: 0.85)
        for tt, ln in ((0.48, 0.1), (0.72, 0.09)):
            at = f.lerp(t, tt)
            out = F * (1 if (tu > 0) == (tt < 0.6) or abs(tu) > 0.1 else -1) * (1 if tu > 0 else -1)
            out = F * math.copysign(1, tu) if abs(tu) > 0.1 else out
            stalk(sh, [at, at + out * ln * 0.7 + N * rng.uniform(-0.03, 0.03) + UP * ln * 0.75], [0.0028, 0.0012], 3, STICK, lambda s: 0.85)
        sticks.append((f, t))

    reach = {"leafy": 0.3, "bloom": 0.7, "ripe": 0.97}[stage]
    young = stage == "leafy"
    nodes = []
    for n, (f, t) in enumerate(sticks):
        head = f.lerp(t, reach - 0.04)
        pts = helix(f + UP * 0.02 + N * 0.012, head, 1.6 * reach + 0.3, 0.018, n=max(4, int(10 * reach) + 1), phase=n * 2.1)
        stalk(sh, pts, [0.0045 - 0.0015 * i / (len(pts) - 1) for i in range(len(pts))], 3, VINE, lambda s: 0.85)
        out_f = math.copysign(1, PEA_STICKS[n][2])
        z0, j = 0.06 + 0.015 * n, 0
        step = 0.058 if not young else 0.05
        L = (t - f).length
        s_ = z0 / L
        while s_ < reach - 0.05:
            at = f.lerp(t, s_) + N * 0.01
            frac = s_
            az0 = rng.uniform(0, TAU)
            if abs(PEA_STICKS[n][2]) > 0.1:   # (the outer sticks' leaves lean out: a rounded crown wider than the foot)
                az0 = AZ_F + (0 if out_f > 0 else math.pi) + rng.uniform(-1.2, 1.2)
            size = 0.045 if young else 0.06 - 0.008 * frac
            dark = 0.86 + 0.14 * min(1.0, frac * 1.4)
            for d in (-1.15, 1.15):
                leaf(sh, az0 + d, [(0.0, 0.0), (size * 0.5, size * 0.22), (size, size * 0.05)], lambda s, w=size: w * 0.8, 2, 2, LEAF,
                     shade_leaf(0.66), cup=0.25, round_tip=0.0, twist=rng.uniform(-0.3, 0.3), base=tuple(at), tint=(dark, dark, dark))
            nodes.append((at, az0, s_, n))
            s_ += step / L * rng.uniform(0.9, 1.1)
            j += 1
        # curly tendrils at the top of each shoot (and one partway, gripping a twig)
        curl(sh, pts[-1], n * 1.3, VINE, size=0.022, up=0.055)
        if not young:
            mid = pts[len(pts) // 2]
            curl(sh, mid, n * 2.1 + 1, VINE, size=0.018, up=0.04)

    if stage == "ripe":
        # an extra leafy crown round the top, so the fan reads as one rounded green mass
        for n, (f, t) in enumerate(sticks):
            for q in range(2):
                at = f.lerp(t, 0.86 + 0.08 * q) + N * rng.uniform(-0.02, 0.02)
                az0 = AZ_F + (0 if t.dot(F) > 0 else math.pi) + rng.uniform(-1.4, 1.4)
                for d in (-1.15, 1.15):
                    leaf(sh, az0 + d, [(0.0, 0.0), (0.028, 0.016), (0.055, 0.008)], lambda s: 0.044, 2, 2, LEAF, shade_leaf(0.66),
                         cup=0.25, round_tip=0.0, twist=rng.uniform(-0.3, 0.3), base=tuple(at))
        # the pods: plump bright pods hanging round the fan's outside (more on its front), bigger than life, bumpy with
        # the peas inside
        spots = [(0, 0.38, 1), (0, 0.66, 1), (1, 0.5, 1), (1, 0.8, -1), (2, 0.44, 1), (2, 0.72, 1), (3, 0.36, -1),
                 (3, 0.6, 1), (3, 0.82, 1), (1, 0.3, -1)]
        for n, s_, side in spots:
            f, t = sticks[n]
            at = f.lerp(t, s_) + N * side * 0.045 + F * rng.uniform(-0.015, 0.015)
            lean = F * rng.uniform(-0.035, 0.035) + N * side * 0.02
            L = rng.uniform(0.14, 0.16)
            path = [at + (lean * (q / 6) ** 1.4) - UP * L * q / 6 for q in range(7)]
            r = [0.005, 0.024, 0.019, 0.025, 0.019, 0.021, 0.003]
            stalk(sh, path, r, 5, POD, lambda s: 1.0 - 0.1 * s)

    if stage == "bloom":
        # white pea flowers blushed pink, held out on short stalks, and a few flat pale young pods
        picks = [nd for i, nd in enumerate(nodes) if i % 3 == 1 and nd[2] > 0.25][:9]
        for i, (at, az0, s_, n) in enumerate(picks):
            side = 1 if i % 3 else -1
            fl = at + N * side * 0.04 + UP * 0.03
            stalk(sh, [at, fl], [0.0025, 0.002], 3, VINE, lambda s: 0.85)
            face = AZ_N + (0 if side > 0 else math.pi)
            # its standard petal standing up, two wings either side
            leaf(sh, face, [(0.0, 0.0), (0.005, 0.023), (0.003, 0.046)], lambda s: 0.013 + 0.038 * math.sin(math.pi * min(1.0, s * 0.85 + 0.15)),
                 2, 1, FLOWER, lambda s, a_: 0.92 + 0.08 * s, cup=0.35, round_tip=0.0, base=tuple(fl))
            for d in (-0.9, 0.9):
                leaf(sh, face + d, [(0.0, 0.0), (0.016, 0.005), (0.031, -0.002)], lambda s: 0.01 + 0.023 * math.sin(math.pi * s), 1, 1,
                     FLOWER, lambda s, a_: 0.9, cup=0.4, round_tip=0.0, base=tuple(fl))
        for n, s_ in ((0, 0.4), (2, 0.36), (3, 0.5)):
            f, t = sticks[n]
            at = f.lerp(t, s_) + N * 0.035
            leaf(sh, AZ_N, [(0.0, 0.0), (0.006, -0.035), (0.012, -0.07)], lambda s: 0.004 + 0.016 * math.sin(math.pi * s), 1, 2, FLAT,
                 lambda s, a_: 0.9, cup=0.1, round_tip=0.0, base=tuple(at))

    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2400, smooth_angle=60, keep_origin=True)


for st in ("ripe", "leafy", "bloom"):
    beans(st)
for st in ("ripe", "leafy", "bloom"):
    peas(st)
