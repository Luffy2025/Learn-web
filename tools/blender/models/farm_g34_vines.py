"""The farm's grade 3 and 4 vine and rosette crops, remade with their growing stages (the farm rework's stage 3b:
docs/design/GARDEN_FARM_REWORK_PRD.md R9, GARDEN_FARM_REWORK_TASKS.md T3b.1). A Model Script: see docs/BLENDER.md.
Each crop three models: the ripe one, its "leafy" look (young: leaves and stems, no produce) and its "bloom" look
(growing: its flowers or flower head, never the ripe produce's colour). Made as farm_g2_vines.py's: no mound (the
farm's one shared mound goes under them: onMound), their foot at the soil (z = 0). One material a crop, the same name
and the same picture in every stage (the game shares a material by its name).

Each crop's reference first (what makes it read as itself at the farm window's size, about 30 px, beside its
look-alikes; in grey too):

  crop_melon               a big round netted golden melon (bigger than life: about 0.3 m across) sitting on the soil:
                           a deep golden skin under a bold raised cream net (it reads as a crackled, speckled ball even
                           in grey), a short stalk; its vine curling round behind it with big ROUNDED leaves held up,
                           a tendril. (Not the watermelon: round, netted, no stripes; not the pumpkin: no ribs, golden
                           not orange, netted; not the squash: one round ball.)
  crop_melon_leafy         a short vine: five young rounded leaves held up, a curly tendril.
  crop_melon_bloom         the vine grown out with its rounded leaves, small yellow flowers held up on it, and one small
                           green fruit with darker stripes (never golden).
  crop_cucumber            an A-frame of four canes (about 0.74 m) with the vine twining up both sides, rough lobed
                           leaves, and long glossy cucumbers hanging down its front and back: the brightest green on the
                           plot. (Not the beans or peas: an A, fat bright rods hanging; not the watermelon: hanging, long.)
  crop_cucumber_leafy      the same A-frame, the young vine only a little way up each leg, a few leaves, a tendril.
  crop_cucumber_bloom      the vine halfway up, yellow flowers, and small pale young cucumbers (each a flower at its tip).
  crop_sweet_potato        a low spreading vine (about 0.65 m across): heart-shaped leaves on trailing runners, and in the
                           middle three big plump rose-red sweet potatoes showing at the soil (the brightest part).
  crop_sweet_potato_leafy  a young heart-leaf vine: short runners, a little tuft of heart leaves in the middle.
  crop_sweet_potato_bloom  the vine grown out, lilac trumpet flowers held up among its heart leaves (no tubers yet).
  crop_pineapple           a rosette of long spiky dusty blue-green leaves fanning out from the ground and standing in the
                           middle one big golden pineapple (a fat oval, a diamond pattern of eyes) with its own little
                           crown of spiky leaves. (Not the sugar cane: low, wide, one golden fruit in the middle.)
  crop_pineapple_leafy     the spiky rosette only, its inner leaves standing up.
  crop_pineapple_bloom     the rosette with a small pink-red flower head on a short stalk in the middle, violet florets
                           dotted over it, a tiny tuft of leaves on top.

Materials (the game keeps "..._own" colours; the same names as farm_crops_3.py's and farm_crops_7.py's, in every stage):
  melon_own         the melon's skin (ripe and young), stalk, vine, leaves, tendrils and flowers
  cucumber_own      the cucumbers (ripe and young), canes, vine, leaves and flowers
  sweet_potato_own  the tubers, runners, leaves and flowers
  pineapple_own     the fruit, flower head, stalk, leaves and crowns

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g34_vines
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

# the light the shading is baked from: mostly above, a little from the front and right (the farm's slant)
LIGHT = Vector((0.35, -0.45, 0.82)).normalized()


def stage_name(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def body(sh, prof, sides, rect, start, axis, lo=0.62, seam=None):
    """A round body: (radius, along) points spun round `axis` from `start` (its first point). Shaded from its true
    normal towards LIGHT (soft, round, lighter on top). The picture's rect: u round it, v along it; its seam faces
    `seam` (default: the back for an upright body, the belly for one lying down)."""
    A = Vector(axis).normalized()
    if seam is None:
        seam = Vector((0, 1, 0)) if abs(A.z) > 0.9 else -UP
    seam = Vector(seam)
    B = (seam - A * seam.dot(A)).normalized()
    C = A.cross(B).normalized()
    u0, v0, u1, v1 = rect
    n = len(prof)
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(prof):
        s = j / (n - 1)
        ra, za = prof[max(j - 1, 0)]
        rb, zb = prof[min(j + 1, n - 1)]
        dr, dz = rb - ra, zb - za
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            d = B * math.cos(th) + C * math.sin(th)
            row_p.append(Vector(start) + A * z + d * r)
            nrm = d * dz - A * dr
            nrm = nrm.normalized() if nrm.length > 1e-9 else (A if j else -A)
            g = lo + (1 - lo) * (0.5 + 0.5 * nrm.dot(LIGHT))
            row_c.append((g, g, g))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sh.grid(pts, uvs, shades)
    if prof[-1][0] > 0:
        sh.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    if prof[0][0] > 0:
        sh.cap(rows[0][:-1], uvs[0][:-1], shades[0][:-1], flip=True)
    return Vector(start) + A * prof[-1][1]


def ball_prof(R, rows, squash=1.0):
    return [(R * math.sin(math.pi * t), R * squash * (1 - math.cos(math.pi * t))) for t in [i / rows for i in range(rows + 1)]]


def umbrella(sh, rect, at, az, size, rng, phase, width=0.9, lift=0.5, lo=0.62, cup=0.3, nu=4, nv=6):
    """A big leaf held up on its stalk like a little umbrella, its blade tipped out (farm_g2_vines.py's)."""
    def w(s):
        return 0.006 + (size * width - 0.006) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55
    path = [(0.0, 0.0), (size * 0.1, size * 0.8 * lift), (size * 0.42, size * lift), (size * 0.8, size * 0.8 * lift),
            (size, size * 0.6 * lift)]
    leaf(sh, az, path, w, nu, nv, rect, lambda s_, a_: (lo + (1 - lo) * min(1.0, s_ / 0.5)) * (1 - 0.07 * a_), cup=cup,
         flare=0.2, ruffle=0.005, round_tip=0.4, twist=rng.uniform(-0.35, 0.35), phase=phase, base=tuple(at))


def curl(sh, rect, at, turns=5, r=0.02, rise=0.03):
    """A curly tendril standing up off the vine."""
    pts = [at + Vector((r * math.cos(t * turns), r * math.sin(t * turns), 0.012 + rise * t)) for t in [i / 8 for i in range(9)]]
    stalk(sh, pts, [0.0025] * len(pts), 4, rect, lambda s_: 0.8)


def vine_line(sh, rect, pts, r0, r1, sides=5):
    n = len(pts)
    stalk(sh, pts, [r0 + (r1 - r0) * i / (n - 1) for i in range(n)], sides, rect, lambda s_: 0.65 + 0.35 * s_)


def star_flower(sh, rect, at, L, az0=0.3, petals=5):
    """A small flower open flat, looking up: rounded petals."""
    for p in range(petals):
        leaf(sh, TAU * p / petals + az0, [(0.0, 0.0), (L * 0.5, L * 0.15), (L, L * 0.1)],
             lambda s: L * (0.2 + 0.75 * math.sin(math.pi * min(1.0, 0.12 + s))), 1, 2, rect,
             lambda s, a: 0.8 + 0.2 * s, cup=0.15, round_tip=1.0, base=tuple(at))


def helix(foot, top, turns, r, n=10, phase=0.0):
    out = []
    for i in range(n + 1):
        t = i / n
        a = phase + TAU * turns * t
        out.append(foot.lerp(top, t) + Vector((r * math.cos(a), r * math.sin(a), 0)))
    return out


def stripes(img, x0, y0, w, h, light, dark, seed, count=6, width=0.5):
    """A young fruit's skin: light with soft darker stripes along it (u round, v along; seamless round it)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    s = np.abs(np.sin((u + 0.03 * np.sin(v * 13 + seed)) * math.pi * count))
    st = smooth(width + 0.1, width - 0.1, s)
    col = light[None, None, :] * (1 - st[..., None]) + dark[None, None, :] * st[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col * (0.93 + 0.14 * n[..., None]), 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# The melon (a netted golden cantaloupe)

M_LEAF, M_SKIN = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
M_YOUNG, M_FLOWER, M_VINE = (0.504, 0.26, 0.746, 0.49), (0.754, 0.26, 0.996, 0.49), (0.505, 0.01, 0.995, 0.24)


def paint_net(img, x0, y0, w, h, seed, skin, gap, net, per=18, rows=9):
    """A netted melon's skin: cells of golden skin (darker in the channels at their edges) under a bold raised cream
    net (u round it, seamless; v along)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    d1 = np.full((h, w), 9.0, np.float32)
    d2 = np.full((h, w), 9.0, np.float32)
    for a in range(per):
        for b in range(rows):
            pu = (a + 0.5 + rng.uniform(-0.35, 0.35)) / per
            pv = (b + 0.5 + rng.uniform(-0.35, 0.35)) / rows
            for wrap in (-1, 0, 1):
                d = np.hypot((u - pu - wrap) * per, (v - pv) * rows)
                d2 = np.where(d < d1, d1, np.minimum(d2, d))
                d1 = np.minimum(d1, d)
    edge = d2 - d1
    n = noise((h, w), seed, w * 0.2)
    cell = smooth(0.05, 0.5, edge)
    col = gap[None, None, :] * (1 - cell[..., None]) + skin[None, None, :] * cell[..., None]
    col = col * (0.9 + 0.2 * n[..., None])
    m = smooth(0.13, 0.05, edge) * (0.85 + 0.15 * n)
    col = col * (1 - m[..., None]) + net[None, None, :] * m[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def melon_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a big rounded, softly lobed leaf (a deep green; a narrow light-to-dark range, never bright)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A6430"), rgb("#567E42"), rgb("#86A66E"), rgb("#658C4E"), 333,
               veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.1, frill=5, cut=0.12)
    # right top: the ripe skin: deep gold under a bold cream net
    paint_net(img, 256, 256, 256, 256, 334, rgb("#E8AE40"), rgb("#A47424"), rgb("#FFF0C8"))
    # the young fruit: mid green with darker green stripes (never golden)
    stripes(img, 256, 128, 128, 128, rgb("#7EA45A"), rgb("#4C7436"), 337, count=5, width=0.55)
    # the flowers: deeper yellow at the foot of each petal, bright at its tip
    paint_band(img, 384, 128, 128, 128, rgb("#E2A21E"), rgb("#FFE04A"), 336, mottle=0.04, streaks=0.06, power=0.7)
    # the vine, stalks and tendrils (green-brown)
    paint_band(img, 256, 0, 256, 128, rgb("#55702E"), rgb("#86A656"), 335, mottle=0.08, streaks=0.1)
    return shaded_material("melon_own", make_image("melon_pic", img), clip=True)


def melon(stage="ripe"):
    """stage: "ripe" (crop_melon), "leafy" (young: a short vine, young rounded leaves) or "bloom" (growing: small
    yellow flowers and a small striped green fruit)."""
    k.empty_scene()
    rng = random.Random(331)
    mat = melon_material()
    name = stage_name("crop_melon", stage)
    sh = Sheet(name)

    if stage == "ripe":
        # the melon: big and round, sitting a little into the soil, at the front of the plot
        R = 0.15
        c = Vector((0.0, -0.07, -0.012))
        top = body(sh, ball_prof(R, 11, 0.9), 22, M_SKIN, c, UP, lo=0.58)
        stalk(sh, [top - Vector((0, 0, 0.004)), top + Vector((0.01, 0.01, 0.022)), top + Vector((0.03, 0.03, 0.03))],
              [0.008, 0.006, 0.005], 5, M_VINE, lambda s: 0.8, cap_top=True)
        # the vine: out from behind the melon, curling round behind it
        vine = [Vector((0.06, 0.08, 0.01)), Vector((0.18, 0.12, 0.012)), Vector((0.2, 0.25, 0.01)), Vector((0.06, 0.3, 0.008)),
                Vector((-0.11, 0.26, 0.008)), Vector((-0.21, 0.12, 0.006))]
        vine_line(sh, M_VINE, vine, 0.009, 0.005)
        # big rounded leaves held up behind and beside it (they frame the melon, never hide it)
        for i, (at, a, size) in enumerate([(vine[1], 0.2, 0.14), (vine[2], 0.9, 0.15), (vine[3], 1.6, 0.16),
                                           (vine[4], 2.3, 0.15), (vine[5], 3.0, 0.14), (Vector((-0.16, -0.06, 0.006)), 3.8, 0.12),
                                           (Vector((0.18, -0.02, 0.006)), 5.6, 0.11)]):
            umbrella(sh, M_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.7, width=1.05, lift=0.62)
        curl(sh, M_VINE, vine[2])
        curl(sh, M_VINE, vine[5] + Vector((0.0, -0.03, 0)), turns=4, r=0.015)
    elif stage == "bloom":
        # the vine grown out round the middle, its rounded leaves, small yellow flowers held up, a small striped fruit
        vine = [Vector((0.0, 0.02, 0.004)), Vector((0.13, 0.1, 0.01)), Vector((0.03, 0.23, 0.01)), Vector((-0.14, 0.17, 0.008)),
                Vector((-0.21, 0.02, 0.006))]
        vine_line(sh, M_VINE, vine, 0.008, 0.005)
        for i, (at, a, size) in enumerate([(vine[0], 5.5, 0.14), (vine[1], 0.5, 0.15), (vine[2], 1.5, 0.15),
                                           (vine[3], 2.4, 0.14), (vine[4], 3.4, 0.13), (vine[0], 4.2, 0.12)]):
            umbrella(sh, M_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.7, width=1.05, lift=0.6)
        for at, h in ((Vector((0.17, -0.05, 0.0)), 0.13), (Vector((-0.05, 0.13, 0.0)), 0.15), (Vector((-0.18, -0.08, 0.0)), 0.12),
                      (Vector((0.1, 0.2, 0.0)), 0.12)):
            foot = at * 0.6
            tip = at + Vector((0, 0, h))
            stalk(sh, [foot, (foot + tip) / 2 + Vector((0, 0, 0.02)), tip], [0.004, 0.0035, 0.003], 4, M_VINE, lambda s: 0.8)
            star_flower(sh, M_FLOWER, tip, 0.04)
        c = Vector((0.03, -0.13, -0.006))
        top = body(sh, ball_prof(0.055, 7, 0.92), 12, M_YOUNG, c, UP, lo=0.66)
        stalk(sh, [top - Vector((0, 0, 0.004)), top + Vector((-0.01, 0.03, 0.01)), vine[0] + Vector((0.0, -0.02, 0.01))],
              [0.005, 0.004, 0.004], 4, M_VINE, lambda s: 0.8)
        curl(sh, M_VINE, vine[3])
    else:
        # young: a short vine creeping out of the middle, five young rounded leaves held up, a curly tendril
        vine = [Vector((0.07, -0.05, 0.0)), Vector((0.0, 0.0, 0.008)), Vector((-0.07, 0.04, 0.008)), Vector((-0.12, 0.1, 0.008)),
                Vector((-0.13, 0.17, 0.01))]
        vine_line(sh, M_VINE, vine, 0.007, 0.0045)
        for i, (at, a, size) in enumerate([(vine[0], 5.6, 0.11), (vine[0], 0.4, 0.1), (vine[1], 4.1, 0.11), (vine[2], 1.5, 0.11),
                                           (vine[3], 3.3, 0.1), (vine[4], 1.9, 0.07)]):
            umbrella(sh, M_LEAF, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.3, width=1.05, lift=0.75)
        curl(sh, M_VINE, vine[4], turns=4, r=0.014, rise=0.025)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The cucumber (up an A-frame of canes)

C_LEAF, C_CUKE = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
C_CANE, C_FLOWER = (0.505, 0.19, 0.995, 0.49), (0.505, 0.07, 0.995, 0.18)
C_VINE, C_YOUNG = (0.505, 0.005, 0.745, 0.06), (0.755, 0.005, 0.995, 0.06)


def paint_cuke(img, x0, y0, w, h, seed):
    """A cucumber's skin: a bright fresh green, pale stripes along it, small darker bumps (u round, seamless)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = rgb("#4E9A34")[None, None, :] * (1 - n[..., None]) + rgb("#7CC04C")[None, None, :] * n[..., None]
    st = smooth(0.14, 0.04, np.abs((u * 6 + 0.08 * np.sin(v * 9)) % 1.0 - 0.5)) * smooth(0.0, 0.25, v) * smooth(1.0, 0.75, v)
    col = col * (1 - 0.6 * st[..., None]) + rgb("#C4E896")[None, None, :] * (0.6 * st[..., None])
    # bumps: small darker dots, a pale glint on each
    bu = u * 18
    bv = v * 14
    fu = bu + (np.floor(bv) % 2) * 0.5
    fu = fu - np.floor(fu) - 0.5
    fv = bv - np.floor(bv) - 0.5
    d = np.hypot(fu, fv)
    dot = smooth(0.2, 0.1, d)
    col = col * (1 - 0.35 * dot[..., None])
    glint = smooth(0.1, 0.02, np.hypot(fu + 0.08, fv - 0.08))
    col = col * (1 - 0.4 * glint[..., None]) + rgb("#E4F8C0")[None, None, :] * (0.4 * glint[..., None])
    # the ends a little darker
    col = col * (0.82 + 0.18 * smooth(0.0, 0.2, v) * smooth(1.0, 0.8, v))[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def cucumber_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a rough lobed leaf, a deep green (darker than the cucumbers)
    paint_leaf(img, 0, 0, 256, 512, rgb("#365F2C"), rgb("#537B3E"), rgb("#82A46A"), rgb("#618A4A"), 373,
               veins=5, vein_slope=1.2, rib=0.06, rim_w=0.05, vein_w=0.016, mottle=0.12, frill=5, cut=0.16)
    paint_cuke(img, 256, 256, 256, 256, 374)
    # the canes: a soft warm brown (never brighter than the cucumbers)
    paint_band(img, 256, 96, 256, 160, rgb("#7C6040"), rgb("#A88A5E"), 375, mottle=0.06, streaks=0.2)
    paint_band(img, 256, 32, 256, 64, rgb("#E2A21E"), rgb("#FFE04A"), 376, mottle=0.04, power=0.7)
    paint_band(img, 256, 0, 128, 32, rgb("#4A7430"), rgb("#7AA04C"), 377, mottle=0.05)
    # the young cucumbers: pale, a little yellow-green
    paint_band(img, 384, 0, 128, 32, rgb("#A8BC7A"), rgb("#D2DEA2"), 378, mottle=0.05)
    return shaded_material("cucumber_own", make_image("cucumber_pic", img), clip=True)


def hanging(sh, rect, at, L, r, lean, sides=10, rows=9):
    """A cucumber hanging from `at`: long, round-ended, a little curved."""
    axis = Vector((lean.x, lean.y, -1.0)).normalized()
    prof = [(0.0, 0.0), (r * 0.55, L * 0.03), (r * 0.9, L * 0.1), (r, L * 0.25), (r, L * 0.5), (r * 0.98, L * 0.72),
            (r * 0.85, L * 0.88), (r * 0.5, L * 0.97), (0.0, L)]
    if rows < 9:
        prof = [prof[i] for i in (0, 2, 3, 5, 6, 7, 8)]
    body(sh, prof, sides, rect, at, axis, lo=0.6, seam=Vector((-lean.x, -lean.y, 0)) if lean.length else UP)


def cucumber(stage="ripe"):
    """stage: "ripe" (crop_cucumber), "leafy" (young: the vine a little way up the canes) or "bloom" (growing: halfway
    up, yellow flowers, small pale young cucumbers)."""
    k.empty_scene()
    rng = random.Random(371)
    mat = cucumber_material()
    name = stage_name("crop_cucumber", stage)
    sh = Sheet(name)
    H = 0.72
    # the A-frame (as today's): two pairs of canes crossing at the top, a cane along the top
    for y in (-0.09, 0.09):
        for x in (-0.16, 0.16):
            stalk(sh, [(x, y, -0.02), (0.0, y, H)], [0.007, 0.006], 4, C_CANE, lambda s: 0.85)
    stalk(sh, [(0.0, -0.13, H - 0.01), (0.0, 0.13, H - 0.01)], [0.006, 0.006], 4, C_CANE, lambda s: 0.85)

    up = {"leafy": 0.4, "bloom": 0.64, "ripe": 0.96}[stage]
    n = {"leafy": 5, "bloom": 8, "ripe": 11}[stage]
    for side, x in enumerate((-0.15, 0.15)):
        foot = Vector((x, 0.0, 0.0))
        top = Vector((x, 0.0, 0.0)).lerp(Vector((x * 0.1, 0.0, H - 0.04)), up)
        pts = helix(foot, top, 1.3 * up, 0.035, n=n, phase=side * 2)
        stalk(sh, pts, [0.005] * len(pts), 4, C_VINE, lambda s: 0.8)
        for j in range(1, n + 1):
            at = pts[j]
            out = 0.0 if x > 0 else math.pi
            a = out + rng.choice((-1, 1)) * rng.uniform(0.7, 1.4) if j % 2 else (rng.choice((-1, 1)) * math.pi / 2 + rng.uniform(-0.4, 0.4))
            size = rng.uniform(0.095, 0.112) if stage != "leafy" else rng.uniform(0.095, 0.11)
            leaf(sh, a, [(0.0, 0.0), (size * 0.2, size * 0.25), (size * 0.6, size * 0.22), (size, size * 0.02)], lambda s, w=size * 0.95:
                 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55, 3, 5, C_LEAF,
                 lambda s, a_: (0.56 + 0.44 * min(1.0, s / 0.6)) * (1 - 0.07 * a_), cup=0.3, flare=0.2, ruffle=0.004,
                 round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=j, base=tuple(at))
        if stage == "leafy":
            # a tendril reaching for the cane, two low leaves at the foot
            curl(sh, C_VINE, pts[-1], turns=4, r=0.014, rise=0.03)
            for a in (math.pi / 2 + 0.3, -math.pi / 2 - 0.3):
                size = 0.09
                leaf(sh, a + (0 if x > 0 else math.pi) * 0.3, [(0.0, 0.0), (size * 0.2, size * 0.45), (size * 0.6, size * 0.4),
                     (size, size * 0.15)], lambda s, w=size * 0.95: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55,
                     3, 5, C_LEAF, lambda s, a_: (0.56 + 0.44 * min(1.0, s / 0.6)) * (1 - 0.07 * a_), cup=0.3, flare=0.2,
                     round_tip=0.4, base=tuple(foot + Vector((0, 0, 0.01))))
        elif stage == "bloom":
            # yellow flowers along the vine (bigger than life), two small pale young cucumbers, each a flower at its tip
            for t in (2, 3, 5, 7):
                fl = pts[t] + Vector((0.02 if x > 0 else -0.02, -0.05 if t % 2 else 0.05, 0.0))
                stalk(sh, [pts[t], fl], [0.003, 0.003], 3, C_VINE, lambda s: 0.8)
                star_flower(sh, C_FLOWER, fl, 0.042, az0=rng.uniform(0, TAU))
            for t, yy in ((4, -0.06), (6, 0.06)):
                at = pts[t] + Vector((0.0, yy, -0.01))
                stalk(sh, [pts[t], at], [0.003, 0.003], 3, C_VINE, lambda s: 0.8)
                hanging(sh, C_YOUNG, at, 0.075, 0.012, Vector((0.1 if x > 0 else -0.1, 0, 0)), sides=6, rows=7)
                star_flower(sh, C_FLOWER, at + Vector((0, 0, -0.08)), 0.02)
        else:
            # long glossy cucumbers hanging down the front and back (bigger than life), a flower or two
            for t, yy, L in ((4, -0.07, 0.21), (7, -0.065, 0.22), (9, 0.07, 0.2)) if x < 0 else ((3, -0.07, 0.21), (6, -0.065, 0.22), (9, 0.07, 0.2)):
                at = pts[t] + Vector((0.0, yy, -0.005))
                stalk(sh, [pts[t], at], [0.0035, 0.0035], 3, C_VINE, lambda s: 0.8)
                hanging(sh, C_CUKE, at, L, 0.034, Vector((rng.uniform(-0.1, 0.1), yy * 0.5, 0)))
            fl = pts[10] + Vector((0.0, -0.05, 0.01))
            star_flower(sh, C_FLOWER, fl, 0.026, az0=rng.uniform(0, TAU))
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2400, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The sweet potato

S_LEAF, S_TUBER = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
S_RUNNER, S_FLOWER = (0.505, 0.26, 0.995, 0.49), (0.505, 0.01, 0.995, 0.24)


def paint_tuber(img, x0, y0, w, h, seed):
    """A sweet potato's skin: rose-red, lighter on its plump middle, soft rings of fine darker lines round it."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    mid = np.sin(math.pi * v) ** 0.6
    col = rgb("#94304A")[None, None, :] * (1 - mid[..., None]) + rgb("#E26A74")[None, None, :] * mid[..., None]
    col = col * (0.9 + 0.2 * n[..., None])
    ln = smooth(0.035, 0.0, np.abs(((v * 9 + 0.15 * np.sin(u * TAU * 3 + seed)) % 1.0) - 0.5))
    col = col * (1 - 0.18 * ln[..., None])
    top = smooth(0.22, 0.0, np.abs(u - 0.5)) * mid * 0.35
    col = col * (1 - top[..., None]) + rgb("#FFC0BC")[None, None, :] * top[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def sweet_potato_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a heart-shaped leaf, a deep green with a faint purple vein (a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3A622F"), rgb("#557B40"), rgb("#7E8A5E"), rgb("#62844A"), 393,
               veins=5, vein_slope=1.1, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1)
    paint_tuber(img, 256, 256, 256, 256, 394)
    # the runners and stalks: green going purple-brown
    paint_band(img, 256, 128, 256, 128, rgb("#5A4A3A"), rgb("#6E8444"), 395, mottle=0.08, streaks=0.1)
    # the flowers: a deep purple throat to a pale lilac rim
    paint_band(img, 256, 0, 256, 128, rgb("#7A4A96"), rgb("#D4B6EE"), 396, mottle=0.04, streaks=0.08, power=0.6)
    return shaded_material("sweet_potato_own", make_image("sweet_potato_pic", img), clip=True)


def heart(sh, at, az, size, rng, phase, lift=0.35, tint=(1, 1, 1)):
    """A heart-shaped leaf on a short stalk, held up a little and tipped out."""
    def w(s):
        return 0.004 + (size * 0.9 - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.2 - 0.35 * s)
    leaf(sh, az, [(0.0, 0.0), (size * 0.2, size * lift), (size * 0.6, size * lift * 0.9), (size, size * lift * 0.3)], w, 3, 4,
         S_LEAF, lambda s, a: (0.56 + 0.44 * min(1.0, s / 0.6)) * (1 - 0.07 * a), cup=0.25, flare=0.2, round_tip=0.5,
         twist=rng.uniform(-0.4, 0.4), phase=phase, base=tuple(at), tint=tint)


def funnel(sh, at, size, p):
    """A sweet potato flower: a lilac trumpet opening into a soft five-pointed round, looking up."""
    prof = [(0.003, 0.0), (0.007, 0.014), (0.016, 0.026), (0.032, 0.032)]
    lathe_grid(sh, [(a * size, b * size) for a, b in prof], 8, S_FLOWER, lambda s: 0.8 + 0.2 * s, at=tuple(at),
               wobble=lambda th, s: (1 + 0.12 * s ** 3 * math.cos(5 * th + p), 0.0))


def runner(sh, rng, a, reach, z0=0.018):
    reach *= 0.68 + 0.32 * abs(math.cos(a))  # (narrower front to back, as today's plot)
    D = Vector((math.cos(a), math.sin(a), 0))
    S_ = Vector((-D.y, D.x, 0))
    run = [Vector((0, 0, z0)), D * reach * 0.35 + S_ * 0.025 + Vector((0, 0, z0)), D * reach * 0.68 - S_ * 0.02 + Vector((0, 0, z0 * 0.8)),
           D * reach + S_ * 0.025 + Vector((0, 0, z0 * 0.5))]
    stalk(sh, run, [0.0045, 0.004, 0.0035, 0.003], 4, S_RUNNER, lambda s: 0.75)
    return run


def sweet_potato(stage="ripe"):
    """stage: "ripe" (crop_sweet_potato), "leafy" (young: short runners, heart leaves) or "bloom" (growing: the vine
    grown out, lilac flowers)."""
    k.empty_scene()
    rng = random.Random(391)
    mat = sweet_potato_material()
    name = stage_name("crop_sweet_potato", stage)
    sh = Sheet(name)
    purple = (1.08, 0.86, 1.06)

    if stage == "ripe":
        # three big plump sweet potatoes lying out from the middle, half out of the soil, towards the front
        for a, L, r in ((-0.2, 0.18, 0.05), (-1.5, 0.19, 0.052), (-2.75, 0.17, 0.048)):
            D = Vector((math.cos(a), math.sin(a), -0.05)).normalized()
            prof = [(0.0, 0.0), (r * 0.6, L * 0.06), (r * 0.9, L * 0.2), (r, L * 0.4), (r * 0.95, L * 0.6), (r * 0.75, L * 0.8),
                    (r * 0.35, L * 0.95), (0.0, L)]
            body(sh, prof, 10, S_TUBER, Vector((math.cos(a), math.sin(a), 0)) * 0.025 + Vector((0, 0, r * 0.42)), D, lo=0.6)
        # the runners trailing out between and behind them, heart-shaped leaves along them
        for n, a in enumerate((0.55, 1.35, 2.15, 2.95, 4.15, 5.25)):
            run = runner(sh, rng, a, 0.3 if n not in (0, 5) else 0.26)
            for j, at in enumerate(run[1:]):
                heart(sh, at, a + rng.uniform(-1.2, 1.2), rng.uniform(0.095, 0.11), rng, n + j, lift=0.32,
                      tint=purple if (n + j) % 4 == 0 else (1, 1, 1))
    elif stage == "bloom":
        # the vine grown out all round, its heart leaves, lilac trumpet flowers held up among them
        for n, a in enumerate((0.3, 1.35, 2.4, 3.45, 4.5, 5.55)):
            run = runner(sh, rng, a, 0.29)
            for j, at in enumerate(run[1:]):
                heart(sh, at, a + rng.uniform(-1.2, 1.2), rng.uniform(0.095, 0.11), rng, n + j, lift=0.32,
                      tint=purple if (n + j) % 4 == 0 else (1, 1, 1))
        for i, (a, rr) in enumerate(((0.85, 0.16), (1.9, 0.1), (2.95, 0.17), (4.0, 0.12), (5.05, 0.16), (0.0, 0.0))):
            at = Vector((math.cos(a) * rr, math.sin(a) * rr, 0.0))
            tip = at + Vector((0, 0, 0.075 if rr else 0.085))
            stalk(sh, [at + Vector((0, 0, 0.01)), tip], [0.003, 0.003], 3, S_RUNNER, lambda s: 0.8)
            funnel(sh, tip, 1.4, rng.uniform(0, TAU))
    else:
        # young: four short runners, heart leaves, a little tuft of heart leaves standing up in the middle
        for n, a in enumerate((0.4, 2.0, 3.6, 5.1)):
            run = runner(sh, rng, a, 0.18, z0=0.016)
            for j, at in enumerate(run[2:]):
                heart(sh, at, a + rng.uniform(-1.0, 1.0), rng.uniform(0.08, 0.095), rng, n + j, lift=0.4)
        for i in range(4):
            a = TAU * i / 4 + 0.6
            heart(sh, Vector((0, 0, 0.01)), a, 0.085, rng, i, lift=0.75, tint=purple if i == 1 else (1, 1, 1))
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The pineapple

P_LEAF, P_SKIN = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
P_HEAD, P_STALK = (0.504, 0.26, 0.746, 0.49), (0.754, 0.26, 0.996, 0.49)


def paint_diamonds(img, x0, y0, w, h, base, eye, edge, seed, per=9, rows=5):
    """A pineapple's skin: a diamond grid of golden eyes, each edged brown, a darker spot in each (seamless round)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    a = u + v
    b = u - v
    fa = a - np.floor(a) - 0.5
    fb = b - np.floor(b) - 0.5
    d = np.maximum(np.abs(fa), np.abs(fb))
    n = noise((h, w), seed, w * 0.3)
    bodyc = smooth(0.5, 0.34, d)
    col = edge[None, None, :] * (1 - bodyc[..., None]) + (base * (0.92 + 0.16 * n[..., None])) * bodyc[..., None]
    lit = smooth(0.4, 0.0, np.hypot(fa + 0.12, fb + 0.12)) * 0.25
    col = col + lit[..., None] * np.array([0.25, 0.2, 0.1], np.float32)[None, None, :]
    dot = smooth(0.1, 0.03, np.hypot(fa, fb))
    col = col * (1 - 0.7 * dot[..., None]) + eye[None, None, :] * (0.7 * dot[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_florets(img, x0, y0, w, h, seed):
    """The flower head: pink-red bracts packed close, a violet floret peeping from each (seamless round)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * 8
    v = (yy + 0.5) / h * 5
    fu = u + (np.floor(v) % 2) * 0.5
    fu = fu - np.floor(fu) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.hypot(fu, fv)
    n = noise((h, w), seed, w * 0.3)
    col = rgb("#B03C54")[None, None, :] * (1 - smooth(0.5, 0.15, d)[..., None]) + \
        (rgb("#F07488") * (0.92 + 0.16 * n[..., None])) * smooth(0.5, 0.15, d)[..., None]
    fl = smooth(0.16, 0.08, np.hypot(fu, fv - 0.12))
    col = col * (1 - fl[..., None]) + rgb("#9C7AE0")[None, None, :] * fl[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def pineapple_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a long spiky leaf, a dusty blue-green, its edges a little red-brown (a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#46705E"), rgb("#6A907C"), rgb("#94B2A2"), rgb("#7E6A4C"), 723,
               veins=0, rib=0.06, rim_w=0.05, mottle=0.08)
    paint_diamonds(img, 256, 256, 256, 256, rgb("#F2BC46"), rgb("#7A4A18"), rgb("#B07428"), 724)
    paint_florets(img, 256, 128, 128, 128, 726)
    paint_band(img, 384, 128, 128, 128, rgb("#4A6E52"), rgb("#7E9E80"), 725, mottle=0.06, streaks=0.1)
    return shaded_material("pineapple_own", make_image("pineapple_pic", img), clip=True)


def spike(w):
    """A long leaf tapering to a sharp point, widest near its foot."""
    return lambda s: 0.002 + (w - 0.002) * (1 - s) ** 0.8 * min(1.0, 0.35 + s * 4)


def rosette(sh, rng, count, long_, short, lifts, nv=4):
    for i in range(count):
        a = TAU * i / count + rng.uniform(-0.1, 0.1)
        L = rng.uniform(*long_) if i % 2 else rng.uniform(*short)
        lift = rng.uniform(*lifts)
        leaf(sh, a, [(0.0, 0.0), (L * 0.22, L * lift), (L * 0.6, L * lift * 0.92), (L * 0.9, L * lift * 0.5)], spike(0.05), 2, nv,
             P_LEAF, lambda s, a_: (0.62 + 0.38 * min(1.0, s / 0.6)) * (1 - 0.07 * a_), cup=0.35, round_tip=0.0,
             twist=rng.uniform(-0.2, 0.2), phase=i, base=(0, 0, 0.008))


def crown(sh, rng, top, count, L0, L1, w=0.024, nv=3):
    for i in range(count):
        a = TAU * i / count + rng.uniform(-0.15, 0.15)
        L = rng.uniform(L0, L1)
        leaf(sh, a, [(0.0, 0.0), (L * 0.15, L * 0.6), (L * 0.45, L * 0.95)], spike(w), 2, nv, P_LEAF,
             lambda s, a_: 0.68 + 0.32 * s, cup=0.3, round_tip=0.0, base=tuple(top))


def pineapple(stage="ripe"):
    """stage: "ripe" (crop_pineapple), "leafy" (young: the spiky rosette) or "bloom" (growing: a small pink-red flower
    head in the middle)."""
    k.empty_scene()
    rng = random.Random(721)
    mat = pineapple_material()
    name = stage_name("crop_pineapple", stage)
    sh = Sheet(name)

    if stage == "ripe":
        # the rosette: long spiky leaves fanning out low round the fruit (they frame it, never hide it)
        rosette(sh, rng, 22, (0.25, 0.3), (0.2, 0.25), (0.55, 0.85))
        # the fruit on its short stalk: a big fat golden oval (bigger than life), its crown on top
        stalk(sh, [Vector((0, 0, 0.0)), Vector((0, 0, 0.11))], [0.018, 0.016], 5, P_STALK, lambda s: 0.7)
        prof = [(0.0, 0.0), (0.055, 0.01), (0.084, 0.04), (0.096, 0.088), (0.095, 0.13), (0.083, 0.17), (0.058, 0.2),
                (0.03, 0.215), (0.0, 0.22)]
        top = body(sh, prof, 14, P_SKIN, Vector((0, 0, 0.1)), UP, lo=0.6)
        crown(sh, rng, top - Vector((0, 0, 0.006)), 12, 0.1, 0.13)
    elif stage == "bloom":
        rosette(sh, rng, 22, (0.25, 0.3), (0.2, 0.25), (0.6, 0.9))
        # the flower head on its stalk: small, pink-red, violet florets, a tiny tuft on top
        stalk(sh, [Vector((0, 0, 0.0)), Vector((0, 0, 0.23))], [0.014, 0.012], 5, P_STALK, lambda s: 0.7)
        prof = [(0.0, 0.0), (0.038, 0.01), (0.056, 0.038), (0.062, 0.07), (0.055, 0.1), (0.035, 0.125), (0.0, 0.135)]
        top = body(sh, prof, 10, P_HEAD, Vector((0, 0, 0.22)), UP, lo=0.64)
        crown(sh, rng, top - Vector((0, 0, 0.004)), 8, 0.05, 0.065, w=0.016, nv=2)
    else:
        # young: the rosette, a little smaller, its inner leaves standing up in the middle
        rosette(sh, rng, 16, (0.24, 0.28), (0.19, 0.23), (0.6, 0.9))
        crown(sh, rng, Vector((0, 0, 0.01)), 7, 0.13, 0.17, w=0.04, nv=4)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=2000, smooth_angle=60, keep_origin=True)


for stage in ("ripe", "leafy", "bloom"):
    melon(stage)
    cucumber(stage)
    sweet_potato(stage)
    pineapple(stage)
