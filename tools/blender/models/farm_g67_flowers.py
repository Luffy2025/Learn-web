"""The farm's flowers, grades 6 and 7 (the farm rework's stage 3d: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3d"). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9: each
stage its own silhouette, only ripe showing the flower's colour), remade from farm_crops_10.py's peonies and lotus and
farm_crops_11.py's saffron and moonflowers:

  crop_peonies           ripe: a round bush (about 0.3 m) of deep-cut leaves (five narrow leaflets to a stalk), four
                         huge full pink blooms (layers of cupped ruffled petals, deep pink at their feet, pale at their
                         edges, a ruffled pink middle) on top, bigger than life and the brightest part, about 0.45 m.
                         (Not the roses: paler, rounder, fuller and bigger, sitting on a round leafy bush, no canes;
                         not the tulips: no cups on bare stems.)
  crop_peonies_leafy     young: a small low round bush of the deep-cut leaves, about 0.2 m tall.
  crop_peonies_bloom     growing: the full bush with six round green buds (three sepals each) on stems over it, no pink.
  crop_lotus             ripe: a little patch of still teal water on the shared mound, round blue-green pads floating on
                         it and three held up on stalks as shallow bowls, two open lotus flowers (pointed petals, white
                         at their feet and pink at their tips, in a cup round a yellow middle) and a green seed pod on
                         tall stalks, about 0.43 m (lower than today's 0.48: the glazed bowl is gone). (Not the lilies:
                         the water and round pads, no strap leaves; not the orchids: no arching sprays.)
  crop_lotus_leafy       young: the water with floating pads and one small raised pad, about 0.1 m tall.
  crop_lotus_bloom       growing: the water and pads, three raised pads, two long pale green buds on tall stalks.
  crop_saffron           ripe: a low clump of thin grassy leaves (a pale stripe down each), six big open lilac crocus
                         cups (purple-veined feet) with three bright red threads lolling out of each and yellow
                         anthers, about 0.21 m. (Not the lavender: open stars low in grass, no spikes; not the tulips:
                         grass, not broad leaves.)
  crop_saffron_leafy     young: the tuft of grassy leaves only, about 0.13 m.
  crop_saffron_bloom     growing: the grass with slim closed pale green buds standing in it, no lilac.
  crop_moonflowers       ripe: a vine of heart-shaped leaves up a little three-cane frame (about 0.58 m), five big
                         flat round white trumpets (a faint green star in each) facing out at its front, the brightest
                         part (no glow, as before). (Not the lilies: round flat faces on a leafy frame; not the cotton:
                         flat discs, not puffs on a brown bush.)
  crop_moonflowers_leafy young: the canes with a short heart-leaf vine low on them, about 0.28 m up the vine.
  crop_moonflowers_bloom growing: the vine to the top, long twisted green-white buds, no open white.

No soil (the farm draws one shared mound under every crop; the lotus' water an extra flat part on that mound's real
shape, as the rice's). One material per crop, the same name, settings and picture in all three looks (peony_own,
lotus_own, saffron_own, moonflower_own: the game shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g67_flowers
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


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=0.95):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def strap(w):
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.5 * s)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.7


def rounded(w):
    """A petal still wide near its tip, so round_tip rounds it off (a peony's, a crocus')."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * (0.08 + 0.84 * s)) ** 0.35


def heart(w):
    """A heart-shaped leaf: wide near its foot, tapering to a point."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.18 + s * 0.82)) ** 0.6 * (1.15 - 0.5 * s)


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


def disc(sh, rect, centre, r, normal=UP, sides=10, cup=0.0, wave=0.0, waves=5, phase=0.0, shade=None):
    """A round pad (a lotus leaf): a centre point and two rings, the picture laid flat over it (u along x, v along y),
    cup: its edge lifts (a shallow bowl), wave: its edge rises and falls; built facing up, turned to `normal`."""
    u0, v0, u1, v1 = rect
    shade = shade or (lambda rho: 0.85 + 0.15 * rho)
    start = len(sh.bm.verts)
    pts, uvs, shs = [], [], []
    for rho in (0.5, 1.0):
        row, ru, rs = [], [], []
        for i in range(sides + 1):
            a = TAU * (i % sides) / sides
            x, y = r * rho * math.cos(a), r * rho * math.sin(a)
            z = cup * r * rho ** 2 + wave * r * rho ** 2 * math.sin(waves * a + phase)
            row.append(Vector((x, y, z)))
            ru.append((u0 + (u1 - u0) * (0.5 + 0.49 * x / r), v0 + (v1 - v0) * (0.5 + 0.49 * y / r)))
            g = shade(rho)
            rs.append((g, g, g))
        pts.append(row)
        uvs.append(ru)
        shs.append(rs)
    ring = sh.grid(pts, uvs, shs)[0]
    c = sh.bm.verts.new(Vector((0, 0, 0)))
    g = shade(0.0)
    for i in range(sides):
        f = sh.bm.faces.new([c, ring[i], ring[i + 1]])
        for loop, uv in zip(f.loops, [((u0 + u1) / 2, (v0 + v1) / 2), uvs[0][i], uvs[0][i + 1]]):
            loop[sh.uv].uv = uv
            loop[sh.col] = (g, g, g, 1.0)
    moved(sh, start, centre, normal)


def finish(name, sh, mat, budget=2000):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Painting

def paint_petal(img, x0, y0, w, h, foot, mid, tip, seed, veins=7, vein=None, vein_amt=0.12, vein_len=1.0,
                mid_at=0.45, rim=None, rim_amt=0.4):
    """A petal (u across, v from its foot to its tip): foot to mid to tip colour, soft veins fanning up it (vein_len:
    how far up they show), a paler rim at its sides."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    t1 = smooth(0.0, mid_at, v)[..., None]
    t2 = smooth(mid_at, 1.0, v)[..., None]
    col = foot[None, None, :] * (1 - t1) + mid[None, None, :] * t1
    col = col * (1 - t2) + tip[None, None, :] * t2
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.95 + 0.08 * n[..., None])
    if veins:
        s = np.abs(np.sin((u - 0.5) * math.pi * veins * (1.2 - 0.4 * v)))
        vl = smooth(0.25, 0.0, s) * smooth(vein_len, vein_len * 0.2, v) * vein_amt
        vc = vein if vein is not None else foot
        col = col * (1 - vl[..., None]) + vc[None, None, :] * vl[..., None]
    if rim is not None:
        r = smooth(0.7, 1.0, a) * rim_amt
        col = col * (1 - r[..., None]) + rim[None, None, :] * r[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a seed pod's holes, a bloom's middle): u round, v along."""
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


def paint_pad(img, x0, y0, w, h, base, edge, vein, seed):
    """A round lotus pad seen from above (laid flat: its middle at the square's middle): blue-green, paler veins fanning
    out from a pale middle, a darker rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x = (xx + 0.5) / w * 2 - 1
    y = (yy + 0.5) / h * 2 - 1
    d = np.sqrt(x * x + y * y)
    th = np.arctan2(y, x)
    n = noise((h, w), seed, w * 0.35)
    t = smooth(0.2, 1.0, d)[..., None]
    col = base[None, None, :] * (1 - t) + edge[None, None, :] * t
    col = col * (0.93 + 0.12 * n[..., None])
    s = np.abs(np.sin(th * 7 + 0.3 * np.sin(d * 6)))
    vl = smooth(0.12, 0.0, s) * smooth(0.08, 0.2, d) * smooth(1.0, 0.75, d) * 0.45
    col = col * (1 - vl[..., None]) + vein[None, None, :] * vl[..., None]
    c = smooth(0.1, 0.03, d) * 0.7
    col = col * (1 - c[..., None]) + vein[None, None, :] * c[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_pond(img, x0, y0, w, h, seed):
    """The lotus' still water seen from above (laid flat, its middle at the square's middle): deep teal, soft paler
    ripple rings and the sky's streaks, a muddy rim at its edge."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x = (xx + 0.5) / w * 2 - 1
    y = (yy + 0.5) / h * 2 - 1
    d = np.sqrt(x * x + y * y)
    n = noise((h, w), seed, w * 0.35)
    col = rgb("#24505A")[None, None, :] * (1 - d[..., None] * 0.5) + rgb("#3A6A6E")[None, None, :] * (d[..., None] * 0.5)
    st = 0.5 + 0.5 * np.sin((x * 0.6 + y) * 9 + 1.5 * np.sin(x * 4 + seed))
    col = col * (1 - 0.2 * st[..., None]) + rgb("#6A9AA0")[None, None, :] * (0.2 * st[..., None])
    rip = smooth(0.1, 0.0, np.abs(np.sin(d * 14 + n * 2))) * 0.12
    col = col * (1 - rip[..., None]) + rgb("#8CB8BC")[None, None, :] * rip[..., None]
    col = col * (0.93 + 0.12 * n[..., None])
    rim = smooth(0.82, 0.97, d + 0.06 * (n - 0.5)) * 0.75
    col = col * (1 - rim[..., None]) + rgb("#4E4030")[None, None, :] * rim[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Peonies

PEONY_LEAF, PEONY_PETAL, PEONY_HEART = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.25, 1.0, 0.375)
PEONY_BUD, PEONY_STEM = (0.5, 0.125, 1.0, 0.25), (0.5, 0.0, 1.0, 0.125)


def peony_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the leaflet (a quiet mid green, a narrow range); right, top to bottom: the petal (deep pink at its foot to
    # pale pink at its edge: the brightest), the bloom's ruffled middle (pink), the bud (green), the stems
    paint_leaf(img, 0, 0, 256, 512, rgb("#355F2C"), rgb("#55803E"), rgb("#7CA05E"), rgb("#3E6A32"), 1013,
               veins=5, vein_slope=0.9, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.07)
    paint_petal(img, 256, 192, 256, 320, rgb("#C84478"), rgb("#EC7EA6"), rgb("#F8B0C8"), 1014, veins=9,
                vein=rgb("#D45E8C"), vein_amt=0.18, vein_len=0.8, mid_at=0.45, rim=rgb("#FFD4E2"), rim_amt=0.3)
    paint_dots(img, 256, 128, 256, 64, rgb("#E87AA2"), rgb("#FFC8DA"), rgb("#B84478"), 1015, per=8, rows=3, size=0.45)
    paint_band(img, 256, 64, 256, 64, rgb("#4E7A34"), rgb("#94B866"), 1016, mottle=0.06, streaks=0.1)
    paint_band(img, 256, 0, 256, 64, rgb("#3E642E"), rgb("#5E8640"), 1017, mottle=0.05, streaks=0.15)
    return shaded_material("peony_own", make_image("peony_pic", img), clip=True)


def peony_leaf(sh, rng, base, az, reach, rise, s=1.0, i=0):
    """A deep-cut peony leaf: a stalk from the foot out to `reach`, five narrow pointed leaflets fanning from its end."""
    D = Vector((math.cos(az), math.sin(az), 0))
    end = base + D * reach + UP * rise
    stalk(sh, [base, end], [0.0032, 0.0022], 3, PEONY_STEM, lambda t: 0.75 + 0.2 * t)
    for j, da in enumerate((-1.1, -0.55, 0.0, 0.55, 1.1)):
        L = 0.1 * s * (1.0 if j == 2 else 0.9 if j in (1, 3) else 0.76)
        lift = rng.uniform(0.1, 0.25)
        leaf(sh, az + da + rng.uniform(-0.1, 0.1), [(0.0, 0.0), (L * 0.5, L * lift), (L, L * (lift - 0.3))],
             oval(0.034 * s), 2, 2, PEONY_LEAF, shade_leaf(0.64, 0.94), cup=0.25, flare=0.1, round_tip=0.2,
             twist=rng.uniform(-0.3, 0.3), phase=i + j, base=tuple(end))


def peony_bloom_head(sh, rng, at, face, s=1.0):
    """A full peony bloom built facing up, turned to `face`: an outer ring of broad cupped ruffled petals, a middle
    ring rising, an inner ring curled up, and a ruffled pink middle."""
    start = len(sh.bm.verts)
    for ring, (n, L, w, rise, nv, cup) in enumerate(((8, 0.078, 0.08, 0.75, 3, 0.55), (8, 0.06, 0.068, 1.5, 2, 0.6))):
        for j in range(n):
            a = TAU * j / n + ring * 0.45 + rng.uniform(-0.12, 0.12)
            Lj = L * s * rng.uniform(0.92, 1.05)
            z0 = 0.004 * ring * s
            path = [(0.0, z0), (Lj * 0.45, z0 + Lj * 0.3 * rise), (Lj, z0 + Lj * 0.55 * rise)]
            leaf(sh, a, path, rounded(w * s), 2, nv, PEONY_PETAL, lambda t, a_: 0.74 + 0.26 * min(1.0, t * 1.3),
                 cup=cup, flare=0.15 if ring == 0 else 0.0, ruffle=0.006 * s, waves=2.5, round_tip=0.0, phase=j + ring)
    ball(sh, PEONY_HEART, Vector((0, 0, 0.036 * s)), 0.044 * s, sides=9, rows=4, squash=0.8,
         shade=lambda t: 0.8 + 0.2 * t, wobble=lambda th, t: (1 + 0.14 * math.cos(6 * th) * math.sin(math.pi * t),
                                                               0.004 * math.cos(7 * th) * t))
    moved(sh, start, at, face)


def peonies(stage="ripe"):
    """stage: "ripe" (crop_peonies), "leafy" (crop_peonies_leafy: young, a low leafy bush) or "bloom"
    (crop_peonies_bloom: growing, round green buds over the bush, no pink)."""
    k.empty_scene()
    rng = random.Random(1011)
    mat = peony_material()
    name = staged("crop_peonies", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    # the round bush: leaf stalks from the foot reaching out over a dome (low ones wide, high ones short and steep)
    n = 11 if young else 14
    g = 0.7 if young else 1.0
    for i in range(n):
        # (spread over a dome, a Fibonacci spiral: the low ones reaching wide, the high ones short and steep)
        f = (i + 0.5) / n
        a = 2.39996 * i + rng.uniform(-0.15, 0.15)
        foot = Vector((0.0, 0.0, 0.01))
        peony_leaf(sh, rng, foot, a, (0.075 * (1 - 0.6 * f)) * g + rng.uniform(-0.008, 0.008), (0.05 + 0.2 * f) * g,
                   s=0.8 + 0.2 * g, i=i)
    if young:
        finish(name, sh, mat)
        return
    if stage == "ripe":
        heads = [((0.0, -0.055, 0.33), (0.0, -0.45, 1.0), 1.0), ((0.09, 0.025, 0.32), (0.5, -0.15, 1.0), 0.92),
                 ((-0.09, 0.025, 0.31), (-0.55, -0.15, 1.0), 0.92), ((0.0, 0.065, 0.365), (0.0, 0.2, 1.0), 0.86)]
        for at, face, s in heads:
            at = Vector(at)
            stalk(sh, [Vector((at.x * 0.3, at.y * 0.3, 0.02)), at - UP * 0.025], [0.0055, 0.0045], 4, PEONY_STEM,
                  lambda t: 0.7 + 0.2 * t)
            peony_bloom_head(sh, rng, at - UP * 0.015, Vector(face), s=s)
    else:
        # growing: round green buds on stems standing over the bush, three sepals cupping each
        for at in ((0.0, -0.07, 0.33), (0.09, 0.02, 0.31), (-0.08, 0.04, 0.32), (0.02, 0.07, 0.36), (-0.05, -0.1, 0.27),
                   (0.1, -0.08, 0.28)):
            at = Vector(at)
            stalk(sh, [Vector((at.x * 0.3, at.y * 0.3, 0.02)), at - UP * 0.02], [0.005, 0.004], 4, PEONY_STEM,
                  lambda t: 0.7 + 0.2 * t)
            ball(sh, PEONY_BUD, at, 0.026, sides=7, rows=4, squash=0.95, shade=lambda t: 0.72 + 0.28 * t)
            for j in range(3):
                leaf(sh, TAU * j / 3 + at.x * 20, [(0.0, 0.0), (0.014, 0.012), (0.026, 0.026)], oval(0.022), 1, 2,
                     PEONY_LEAF, lambda t, a_: 0.7 + 0.2 * t, cup=0.4, round_tip=0.5, base=tuple(at - UP * 0.022))
    finish(name, sh, mat)


# ---------------------------------------------------------------------------
# Lotus

LOTUS_PAD, LOTUS_WATER, LOTUS_PETAL = (0.0, 0.5, 0.5, 1.0), (0.0, 0.0, 0.5, 0.5), (0.5, 0.375, 1.0, 1.0)
LOTUS_POD, LOTUS_STAMEN = (0.5, 0.25, 0.625, 0.375), (0.625, 0.25, 0.75, 0.375)
LOTUS_BUD, LOTUS_STEM = (0.75, 0.25, 1.0, 0.375), (0.5, 0.0, 1.0, 0.25)


def lotus_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the pad (blue-green, a quiet range) over the water (deep teal); right, top to bottom: the petal (white at
    # its foot, pink at its tip: the brightest), the seed pod (yellow-green, holes) and the bud (pale green), the stalks
    paint_pad(img, 0, 256, 256, 256, rgb("#6A9C6A"), rgb("#43774E"), rgb("#9CC08E"), 1083)
    paint_pond(img, 0, 0, 256, 256, 1082)
    paint_petal(img, 256, 192, 256, 320, rgb("#FFF6F2"), rgb("#FFD2E0"), rgb("#EA6A98"), 1084, veins=9,
                vein=rgb("#F2A0BC"), vein_amt=0.2, vein_len=1.0, mid_at=0.5)
    paint_dots(img, 256, 128, 64, 64, rgb("#8AA448"), rgb("#C4D47A"), rgb("#4A5E26"), 1087, per=3, rows=3, size=0.3)
    paint_band(img, 320, 128, 64, 64, rgb("#E0A828"), rgb("#FFE070"), 1088, mottle=0.06, streaks=0.3)
    paint_band(img, 384, 128, 128, 64, rgb("#5E8A46"), rgb("#CADEA4"), 1086, mottle=0.05, streaks=0.2, power=0.8)
    paint_band(img, 256, 0, 256, 128, rgb("#46703A"), rgb("#6E9452"), 1085, mottle=0.05, streaks=0.12)
    return shaded_material("lotus_own", make_image("lotus_pic", img), clip=True)


def mound_top(x, y):
    """The shared mound's top under the plant (farm_kit.soft_mound(R 0.17, H 0.042, seed 11): garden_growing.py's
    farm_mound, which the game draws at its own size under a crop made without a mound), the same formula
    (farm_g34_grains.py's)."""
    rng_ = random.Random(11)
    ph = [rng_.uniform(0, math.tau) for _ in range(3)]
    R0, H0 = 0.17, 0.042
    r = math.hypot(x, y)
    th = math.atan2(y, x)
    rr = R0 * (1 + 0.05 * math.sin(2 * th + ph[0]) + 0.04 * math.sin(3 * th + ph[1]))
    f = min(1.0, r / rr)
    h = H0 * (0.5 + 0.5 * math.cos(math.pi * f)) ** 1.3
    h *= 1 + 0.08 * math.sin(5 * th + ph[2]) * f * (1 - f) * 4
    return h - 0.004


def water(sh, R):
    """The lotus' patch of water lying on the shared mound's top, 5 mm above its real shape (as the rice's), a little
    uneven at its edge; the picture laid flat over it."""
    u0, v0, u1, v1 = LOTUS_WATER
    rings, sides = 4, 18
    pts, uvs, shades = [], [], []
    for j in range(1, rings + 1):
        row, ru, rs = [], [], []
        for i in range(sides + 1):
            a = -math.tau * (i % sides) / sides  # (clockwise: faces up)
            edge = 1 + 0.08 * math.sin(3 * a + 0.7) + 0.05 * math.sin(5 * a + 2.1)
            rr = R * edge * j / rings
            x, y = rr * math.cos(a), rr * math.sin(a)
            row.append(Vector((x, y, mound_top(x, y) + 0.005)))
            ru.append((u0 + (u1 - u0) * (0.5 + 0.43 * x / R), v0 + (v1 - v0) * (0.5 + 0.43 * y / R)))
            rs.append((1.0, 1.0, 1.0))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    ring = sh.grid(pts, uvs, shades)[0]
    centre = sh.bm.verts.new(Vector((0, 0, mound_top(0, 0) + 0.005)))
    for i in range(sides):
        f = sh.bm.faces.new([centre, ring[i + 1], ring[i]])
        for loop, uv in zip(f.loops, [((u0 + u1) / 2, (v0 + v1) / 2), uvs[0][i + 1], uvs[0][i]]):
            loop[sh.uv].uv = uv
            loop[sh.col] = (1.0, 1.0, 1.0, 1.0)


def floating_pad(sh, x, y, r, phase):
    """A round pad floating on the water: built flat at its middle, then each point lifted to the mound's top under it
    plus 8 mm (the water's 5 mm and a little), so it lies on the sloping water whole (never half sunk)."""
    z0 = mound_top(x, y) + 0.008
    start = len(sh.bm.verts)
    disc(sh, LOTUS_PAD, Vector((x, y, z0)), r, sides=10, cup=0.04, wave=0.03, phase=phase,
         shade=lambda rho: 0.86 + 0.14 * rho)
    sh.bm.verts.ensure_lookup_table()
    for v in sh.bm.verts[start:]:
        v.co.z += mound_top(v.co.x, v.co.y) + 0.008 - z0


def raised_pad(sh, x, y, top, r, lean, phase):
    """A pad held up on a stalk as a shallow wavy bowl, leaning `lean` (a direction) a little."""
    foot = Vector((x, y, mound_top(x, y)))
    at = Vector((x, y, 0)) + Vector(lean) * 0.03 + UP * top
    stalk(sh, [foot, foot.lerp(at, 0.5) + Vector(lean) * 0.01, at], [0.0035, 0.003, 0.0028], 3, LOTUS_STEM,
          lambda t: 0.75 + 0.2 * t)
    disc(sh, LOTUS_PAD, at, r, normal=UP + Vector(lean) * 0.5, sides=12, cup=0.32, wave=0.07, waves=6, phase=phase,
         shade=lambda rho: 0.78 + 0.2 * rho)


def lotus_flower(sh, rng, at, face, s=1.0):
    """An open lotus built facing up, turned to `face`: two rings of pointed cupped petals (the outer opening wide, the
    inner rising), round a flat-topped yellow seed pod ringed with stamens."""
    start = len(sh.bm.verts)
    for ring, (n, L, rise, w) in enumerate(((8, 0.085, 0.55, 0.045), (8, 0.072, 1.15, 0.042))):
        for j in range(n):
            a = TAU * j / n + ring * TAU / 16 + rng.uniform(-0.08, 0.08)
            Lj = L * s * rng.uniform(0.94, 1.04)
            leaf(sh, a, [(0.0, 0.0), (Lj * 0.4, Lj * 0.3 * rise), (Lj * 0.75, Lj * 0.62 * rise), (Lj, Lj * 0.78 * rise)],
                 oval(w * s), 2, 3, LOTUS_PETAL, lambda t, a_: 0.8 + 0.2 * min(1.0, t * 1.4), cup=0.55, flare=0.0,
                 round_tip=0.05, phase=j, base=(0, 0, 0.003 * ring))
    lathe_grid(sh, [(0.006, 0.0), (0.016, 0.012), (0.019, 0.026), (0.0, 0.028)], 7, LOTUS_POD,
               lambda t: 0.75 + 0.25 * t)
    lathe_grid(sh, [(0.016, 0.006), (0.03, 0.02)], 8, LOTUS_STAMEN, lambda t: 0.85 + 0.15 * t)
    moved(sh, start, at, face)


def lotus(stage="ripe"):
    """stage: "ripe" (crop_lotus), "leafy" (crop_lotus_leafy: young, floating pads on the water) or "bloom"
    (crop_lotus_bloom: growing, raised pads and long pale green buds, no pink)."""
    k.empty_scene()
    rng = random.Random(1081)
    mat = lotus_material()
    name = staged("crop_lotus", stage)
    sh = Sheet(name)
    water(sh, 0.15)
    floats = [(-0.075, 0.05, 0.05), (0.08, 0.05, 0.046), (-0.03, -0.09, 0.044), (0.09, -0.07, 0.04), (-0.1, -0.04, 0.038)]
    if stage == "leafy":
        floats += [(0.01, 0.1, 0.04)]
    for i, (x, y, r) in enumerate(floats):
        floating_pad(sh, x, y, r * (0.9 if stage == "leafy" else 1.0), i * 1.3)
    if stage == "leafy":
        raised_pad(sh, 0.01, -0.01, 0.09, 0.045, (0.3, -0.6, 0), 0.4)
        finish(name, sh, mat)
        return
    raised_pad(sh, -0.06, 0.06, 0.17, 0.072, (-0.5, 0.4, 0), 0.4)
    raised_pad(sh, 0.07, 0.03, 0.13, 0.064, (0.6, 0.1, 0), 1.9)
    raised_pad(sh, -0.02, -0.05, 0.09, 0.056, (-0.2, -0.7, 0), 3.1)
    if stage == "ripe":
        for x, y, H, face, s in ((0.02, -0.01, 0.34, (0.15, -0.5, 1.0), 1.0), (-0.07, -0.02, 0.26, (-0.45, -0.45, 1.0), 0.9)):
            foot = Vector((x, y, mound_top(x, y)))
            top = Vector((x + face[0] * 0.03, y + face[1] * 0.03, H))
            stalk(sh, [foot, foot.lerp(top, 0.5) + Vector((0.005, 0.0, 0.0)), top], [0.0042, 0.0038, 0.0034], 4,
                  LOTUS_STEM, lambda t: 0.72 + 0.25 * t)
            lotus_flower(sh, rng, top, Vector(face), s=s)
        # the seed pod: a flat-topped green cone (a shower head) on its own stalk, nodding a little
        foot = Vector((0.06, 0.05, mound_top(0.06, 0.05)))
        top = Vector((0.08, 0.04, 0.29))
        stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.004, 0.0035, 0.0032], 4, LOTUS_STEM, lambda t: 0.72 + 0.25 * t)
        start = len(sh.bm.verts)
        lathe_grid(sh, [(0.004, 0.0), (0.02, 0.022), (0.03, 0.038), (0.028, 0.042), (0.0, 0.044)], 8, LOTUS_POD,
                   lambda t: 0.7 + 0.3 * t)
        moved(sh, start, top - UP * 0.004, Vector((0.35, -0.25, 1.0)))
    else:
        # growing: two long pale green buds, pointed, on tall stalks
        for x, y, H, lean, s in ((0.02, -0.01, 0.33, (0.1, -0.3, 1.0), 1.0), (-0.07, -0.02, 0.25, (-0.3, -0.25, 1.0), 0.85)):
            foot = Vector((x, y, mound_top(x, y)))
            top = Vector((x + lean[0] * 0.03, y + lean[1] * 0.03, H))
            stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.0042, 0.0038, 0.0034], 4, LOTUS_STEM, lambda t: 0.72 + 0.25 * t)
            start = len(sh.bm.verts)
            lathe_grid(sh, [(0.005 * s, 0.0), (0.016 * s, 0.01 * s), (0.024 * s, 0.032 * s), (0.021 * s, 0.056 * s),
                            (0.011 * s, 0.078 * s), (0.0, 0.094 * s)], 8, LOTUS_BUD, lambda t: 0.75 + 0.25 * t)
            moved(sh, start, top - UP * 0.003, Vector(lean))
    finish(name, sh, mat)


# ---------------------------------------------------------------------------
# Saffron

SAF_LEAF, SAF_PETAL, SAF_THREAD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.25, 0.75, 0.375)
SAF_ANTHER, SAF_BUD, SAF_TUBE = (0.75, 0.25, 1.0, 0.375), (0.5, 0.125, 1.0, 0.25), (0.5, 0.0, 1.0, 0.125)


def saffron_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the grassy leaf (dark green, a pale stripe down its middle); right, top to bottom: the petal (lilac, purple
    # veins at its foot: the brightest), the threads (bright red), the anthers (yellow), the bud (pale green), the tube
    paint_leaf(img, 0, 0, 256, 512, rgb("#2F5E2A"), rgb("#4A7C38"), rgb("#A6C48C"), rgb("#3A6A30"), 1163,
               veins=0, rib=0.16, rim_w=0.04, mottle=0.06)
    paint_petal(img, 256, 192, 256, 320, rgb("#6A3CA4"), rgb("#9C74DA"), rgb("#BEA0F0"), 1164, veins=7,
                vein=rgb("#4E2486"), vein_amt=0.6, vein_len=0.6, mid_at=0.45, rim=rgb("#D2BEF6"), rim_amt=0.3)
    paint_band(img, 256, 128, 128, 64, rgb("#C41E16"), rgb("#FF4A2A"), 1165, mottle=0.05, streaks=0.15)
    paint_band(img, 384, 128, 128, 64, rgb("#D8A020"), rgb("#FFE066"), 1166, mottle=0.05)
    paint_band(img, 256, 64, 256, 64, rgb("#6A904E"), rgb("#D6E2B8"), 1167, mottle=0.05, streaks=0.2, power=0.8)
    paint_band(img, 256, 0, 256, 64, rgb("#6E9256"), rgb("#B4C69A"), 1168, mottle=0.04, streaks=0.1)
    return shaded_material("saffron_own", make_image("saffron_pic", img), clip=True)


def saffron_flower(sh, rng, at, face, s=1.0):
    """An open crocus built facing up, turned to `face`: six broad petals in a wide goblet opening to a star, three
    long red threads lolling out over them, three yellow anthers."""
    start = len(sh.bm.verts)
    for j in range(6):
        a = TAU * j / 6 + rng.uniform(-0.08, 0.08)
        L = (0.058 if j % 2 == 0 else 0.052) * s
        leaf(sh, a, [(0.0, 0.0), (L * 0.16, L * 0.4), (L * 0.36, L * 0.78), (L * 0.56, L * 1.02)], rounded(0.036 * s), 2, 3,
             SAF_PETAL, lambda t, a_: 0.74 + 0.26 * min(1.0, t * 1.3), cup=0.5, flare=0.12, round_tip=1.0,
             phase=j, base=(0, 0, 0.002 * (j % 2)))
    for j in range(3):
        a = TAU * j / 3 + 0.5
        D = Vector((math.cos(a), math.sin(a), 0))
        stalk(sh, [UP * 0.004, D * 0.008 * s + UP * 0.04 * s, D * 0.03 * s + UP * 0.058 * s, D * 0.046 * s + UP * 0.05 * s],
              [0.0016, 0.0018, 0.0024, 0.0026], 3, SAF_THREAD, lambda t: 0.85 + 0.15 * t)
        b = a + TAU / 6
        E = Vector((math.cos(b), math.sin(b), 0))
        stalk(sh, [UP * 0.004, E * 0.01 * s + UP * 0.03 * s], [0.002, 0.0035], 3, SAF_ANTHER, lambda t: 0.85 + 0.15 * t)
    moved(sh, start, at, face)


def saffron(stage="ripe"):
    """stage: "ripe" (crop_saffron), "leafy" (crop_saffron_leafy: young, the grassy tuft) or "bloom"
    (crop_saffron_bloom: growing, slim closed pale green buds, no lilac)."""
    k.empty_scene()
    rng = random.Random(1161)
    mat = saffron_material()
    name = staged("crop_saffron", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    n = 22 if young else 20
    g = 0.72 if young else 1.0
    corms = [(0.0, -0.05), (0.06, 0.0), (-0.055, 0.02), (0.015, 0.06), (-0.04, -0.07), (0.07, -0.07)]
    for i in range(n):
        cx, cy = corms[i % len(corms)]
        a = TAU * i / n * 3.1 + rng.uniform(-0.3, 0.3)
        L = rng.uniform(0.18, 0.23) * g
        out = rng.uniform(0.45, 0.85)
        leaf(sh, a, [(0.0, 0.0), (L * 0.12 * out, L * 0.5), (L * 0.4 * out, L * 0.85), (L * 0.75 * out, L * 0.82)],
             strap(0.009), 1, 3, SAF_LEAF, shade_leaf(0.66, 0.92), cup=0.3, round_tip=0.0,
             twist=rng.uniform(-0.4, 0.4), phase=i, base=(cx * 0.6, cy * 0.6, -0.005))
    if young:
        finish(name, sh, mat)
        return
    for j, (x, y) in enumerate(corms):
        H = (0.07 + 0.02 * (j % 3)) if stage == "ripe" else (0.085 + 0.02 * (j % 3))
        lean = Vector((x * 2.5, y * 2.5 - 0.35, 1.0))
        top = Vector((x, y, 0)) + Vector((lean.x, lean.y, 0)) * 0.02 + UP * H
        stalk(sh, [Vector((x * 0.6, y * 0.6, 0.0)), top], [0.0025, 0.0035], 4, SAF_TUBE, lambda t: 0.8 + 0.2 * t)
        if stage == "ripe":
            saffron_flower(sh, rng, top, lean, s=1.0 if j < 4 else 0.9)
        else:
            # growing: a slim closed bud, pointed, pale green
            start = len(sh.bm.verts)
            lathe_grid(sh, [(0.0045, 0.0), (0.009, 0.014), (0.0105, 0.032), (0.008, 0.05), (0.0, 0.064)], 6, SAF_BUD,
                       lambda t: 0.78 + 0.22 * t, wobble=lambda th, t: (1 + 0.1 * math.cos(3 * th), 0.0))
            moved(sh, start, top - UP * 0.003, lean)
    finish(name, sh, mat)


# ---------------------------------------------------------------------------
# Moonflowers

MOON_LEAF, MOON_FLOWER, MOON_BUD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5)
MOON_VINE, MOON_CANE = (0.5, 0.125, 1.0, 0.25), (0.5, 0.0, 1.0, 0.125)


def moonflower_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the heart leaf (deep green, a narrow range); right, top to bottom: the flower (lathed: its green-white tube
    # below, its flat white face above with a faint pale green star: the brightest), the twisted bud (green to
    # green-white, spiral stripes), the vine (green), the canes (straw)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5C2A"), rgb("#4E7E3A"), rgb("#76A05C"), rgb("#386A30"), 1193,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.07)
    h, w = 256, 256
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    tube = rgb("#B8CCA0")[None, None, :] * (1 - v[..., None] / 0.45) + rgb("#EAF0DC")[None, None, :] * (v[..., None] / 0.45)
    face = np.broadcast_to(rgb("#FCFDF6")[None, None, :], (h, w, 3)).copy()
    t = smooth(0.38, 0.52, v)[..., None]
    col = tube * (1 - t) + face * t
    star = smooth(0.12, 0.0, np.abs(np.sin(u * math.pi * 5))) * smooth(0.4, 0.5, v) * smooth(0.98, 0.6, v) * 0.55
    col = col * (1 - star[..., None]) + rgb("#C8DCA4")[None, None, :] * star[..., None]
    throat = smooth(0.38, 0.47, v) * smooth(0.6, 0.48, v) * 0.5
    col = col * (1 - throat[..., None]) + rgb("#E2E8A8")[None, None, :] * throat[..., None]
    col = col * (0.97 + 0.04 * noise((h, w), 1194, w * 0.4)[..., None])
    img[256:512, 256:512, :3] = np.clip(col, 0, 1)
    img[256:512, 256:512, 3] = 1.0
    h = 128
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = rgb("#557E40")[None, None, :] * (1 - v[..., None] ** 0.8) + rgb("#D8E4C0")[None, None, :] * (v[..., None] ** 0.8)
    sp = smooth(0.3, 0.0, np.abs(np.sin((u * 5 - v * 1.6) * math.pi))) * 0.35
    col = col * (1 - sp[..., None]) + rgb("#4A7238")[None, None, :] * sp[..., None]
    img[128:256, 256:512, :3] = np.clip(col, 0, 1)
    img[128:256, 256:512, 3] = 1.0
    paint_band(img, 256, 64, 256, 64, rgb("#3A6630"), rgb("#5E8A44"), 1196, mottle=0.05, streaks=0.1)
    paint_band(img, 256, 0, 256, 64, rgb("#A88A5A"), rgb("#D4BA88"), 1195, mottle=0.1, streaks=0.4)
    return shaded_material("moonflower_own", make_image("moonflower_pic", img), clip=True)


def moonflowers(stage="ripe"):
    """stage: "ripe" (crop_moonflowers), "leafy" (crop_moonflowers_leafy: young, a short vine low on the canes) or
    "bloom" (crop_moonflowers_bloom: growing, the vine to the top with long twisted green-white buds, no open white)."""
    k.empty_scene()
    rng = random.Random(1191)
    mat = moonflower_material()
    name = staged("crop_moonflowers", stage)
    sh = Sheet(name)
    # a little frame of three canes tied at the top (every look), the vine twining up each
    tops = Vector((0, 0.03, 0.56))
    feet = [Vector((math.cos(a) * 0.14, 0.03 + math.sin(a) * 0.14, -0.02)) for a in (-math.pi / 2, math.pi / 6, 5 * math.pi / 6)]
    for f in feet:
        stalk(sh, [f, tops], [0.0055, 0.0045], 4, MOON_CANE, lambda s: 0.8 + 0.15 * s)
    reach = 0.48 if stage == "leafy" else 0.96
    for n_, f in enumerate(feet):
        m = 6 if stage == "leafy" else 10
        pts = [f.lerp(tops, t * reach) + Vector((math.cos(t * 11 + n_) * 0.013, math.sin(t * 11 + n_) * 0.013, 0.0))
               for t in [i / (m - 1) for i in range(m)]]
        stalk(sh, pts, [0.0038] * (m - 1) + [0.0025], 3, MOON_VINE, lambda s: 0.7 + 0.2 * s)
        for i, p_ in enumerate(pts[1:]):
            out = Vector((p_.x, p_.y - 0.03, 0))
            a = math.atan2(out.y, out.x) + (0.7 if i % 2 else -0.7) + rng.uniform(-0.3, 0.3)
            L = rng.uniform(0.075, 0.09) * (0.85 if stage == "leafy" else 1.0)
            leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * 0.08), (L, -L * 0.12)], heart(0.07 * L / 0.085), 2, 3, MOON_LEAF,
                 shade_leaf(0.64, 0.92), cup=0.2, flare=0.1, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i,
                 base=tuple(p_))
    if stage == "leafy":
        finish(name, sh, mat)
        return
    spots = [(-0.075, -0.1, 0.43, (-0.3, -1.0, 0.45)), (0.07, -0.09, 0.35, (0.35, -1.0, 0.4)),
             (-0.01, -0.12, 0.24, (0.0, -1.0, 0.55)), (-0.09, -0.04, 0.17, (-0.6, -0.8, 0.5)),
             (0.085, -0.03, 0.5, (0.5, -0.8, 0.6))]
    for i, (x, y, z, face) in enumerate(spots):
        at = Vector((x, y, z))
        F = Vector(face).normalized()
        start = len(sh.bm.verts)
        if stage == "ripe":
            # a big flat round trumpet: a slim tube flaring to a wide five-lobed face
            prof = [(0.005, 0.0), (0.008, 0.028), (0.016, 0.046), (0.05, 0.058), (0.07, 0.06)]
            lathe_grid(sh, prof, 12, MOON_FLOWER, lambda s: 0.8 + 0.2 * s,
                       wobble=lambda th, s, p=i: (1 + 0.07 * math.cos(5 * th + p) * s ** 2, 0.004 * math.cos(5 * th + p) * s ** 2))
        else:
            # a long bud furled in a spiral, pointed, green-white
            prof = [(0.005, 0.0), (0.01, 0.025), (0.016, 0.065), (0.015, 0.1), (0.008, 0.125), (0.0, 0.138)]
            lathe_grid(sh, prof, 6, MOON_BUD, lambda s: 0.76 + 0.24 * s,
                       wobble=lambda th, s: (1 + 0.2 * math.cos(5 * th - 7 * s), 0.0))
        moved(sh, start, at - F * 0.03, F if stage == "ripe" else (F + UP * 1.2))
        stalk(sh, [at - F * 0.03 - Vector((0, -0.04, 0.02)), at - F * 0.03], [0.0028, 0.0028], 3, MOON_VINE, lambda s: 0.75)
    finish(name, sh, mat)


for st in ("ripe", "leafy", "bloom"):
    peonies(st)
for st in ("ripe", "leafy", "bloom"):
    lotus(st)
for st in ("ripe", "leafy", "bloom"):
    saffron(st)
for st in ("ripe", "leafy", "bloom"):
    moonflowers(st)
