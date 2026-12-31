"""The farm's grade 5 ground crops (the farm rework's stage 3c: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3c"). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9: each
stage its own silhouette, only ripe showing the produce's colour), remade from farm_crops_9.py's ginger, orchids and taro:

  crop_ginger            ripe: six reed-like canes (about 0.55 m) with narrow leaves in ladder rows, rising out of a big
                         knobbly hand of golden rhizome lying on the soil at their front (bigger than life, the brightest
                         part). (Not the sugar cane or the leeks: thin green canes, ladder leaves, the golden hand.)
  crop_ginger_leafy      young: four short pointed reed shoots with a few ladder leaves, about 0.24 m.
  crop_ginger_bloom      growing: the tall leafy canes and three pale cream-green cone buds on short stalks of their own
                         at the front, no gold, about 0.52 m.
  crop_orchids           ripe: a low rosette of broad flat leaves and three arching stems, each a spray of big open moth
                         orchids (round pink petals, pale rims, a deep magenta lip), the brightest part, about 0.37 m.
                         (Not the lilies or tulips: low leaves, arching sprays of flat faces, no upright stems.)
  crop_orchids_leafy     young: the broad flat leaves only, a low rosette, about 0.04 m (it stands on the shared mound).
  crop_orchids_bloom     growing: the leaves and the arching stems with rows of round green buds, no pink, about 0.33 m.
  crop_taro              ripe: five big drooping elephant-ear leaves on tall purple-black stalks (about 0.47 m), standing
                         back from the front, where purple-brown ringed corms lie on the soil, one cut to show its pale
                         flecked flesh (the brightest part). (Not the pumpkin or squash: smooth arrowheads high on stalks.)
  crop_taro_leafy        young: three small heart leaves on short stalks and a rolled new leaf, about 0.18 m.
  crop_taro_bloom        growing: the big elephant ears all round on their stalks, no corms, about 0.45 m.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name and picture in all
three looks (ginger_own, orchid_own, taro_own: the game shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g5_ground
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
FRONT = Vector((0.0, -1.0, 0.0))  # (towards the farm's camera)


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=1.0):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def strap(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.35 * (1.05 - 0.45 * s)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.6


def arrow(w):
    """An elephant ear: broad at its foot (its two lobes), widest a fifth along, a long point."""
    return lambda s: 0.004 + (w - 0.004) * (math.sin(math.pi * min(1.0, 0.32 + s * 0.68)) ** 0.55) * (1.2 - 0.45 * s)


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def along(path, t):
    """The point a fraction t along a polyline."""
    n = len(path) - 1
    x = min(max(t, 0.0), 1.0) * n
    i = min(int(x), n - 1)
    return path[i].lerp(path[i + 1], x - i)


def blob(sh, rect, at, axis, r, length, sides=7, rows=5, shade=None, wobble=None, cut=False):
    """An egg-shaped lump `length` long and `r` round along `axis` (a rhizome's finger, a corm). cut: only its lower
    half (to its widest), open at the cut (a flat face goes on it: disc)."""
    start = len(sh.bm.verts)
    ts = [i / rows for i in range(rows + 1)]
    if cut:
        ts = [t * 0.5 for t in ts]
    prof = [(max(0.0015, r * math.sin(math.pi * t) ** 0.8), -length * 0.5 * math.cos(math.pi * t) + length * 0.5) for t in ts]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.68 + 0.32 * s), wobble=wobble)
    moved(sh, start, at, axis)


def disc(sh, rect, at, axis, r, sides=7, shade=0.95):
    """A flat round face (a cut corm's), its picture a circle in `rect`."""
    start = len(sh.bm.verts)
    u0, v0, u1, v1 = rect
    cu, cv, hu, hv = (u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2
    pts, uvs, shades = [], [], []
    for f in (0.04, 0.55, 1.0):
        pts.append([Vector((r * f * math.cos(TAU * i / sides), r * f * math.sin(TAU * i / sides), 0)) for i in range(sides + 1)])
        uvs.append([(cu + hu * 0.95 * f * math.cos(TAU * i / sides), cv + hv * 0.95 * f * math.sin(TAU * i / sides))
                    for i in range(sides + 1)])
        shades.append([(shade, shade, shade)] * (sides + 1))
    sh.grid(pts, uvs, shades)
    moved(sh, start, at, axis)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Painting

def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a cone bud's bracts): u round, v along."""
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


def paint_rings(img, x0, y0, w, h, lo, hi, ring, seed, rings=5, width=0.08, mottle=0.1):
    """A ringed skin (a rhizome's, a corm's): lo to hi along it, soft darker rings round it (u round, v along)."""
    paint_band(img, x0, y0, w, h, lo, hi, seed, mottle=mottle, streaks=0.06)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    t = v * rings + 0.12 * np.sin(u * TAU * 2 + seed)
    d = np.abs(t - np.round(t))
    r = smooth(width, width * 0.3, d) * smooth(0.02, 0.12, v) * smooth(0.98, 0.88, v)
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    img[y0:y0 + h, x0:x0 + w, :3] = blk * (1 - 0.7 * r[..., None]) + ring[None, None, :] * (0.7 * r[..., None])


def paint_petal(img, x0, y0, w, h, deep, main, rim, vein, seed):
    """An orchid's petal (u across, v from its foot): `deep` at the foot, `main` over it, fine veins fanning out,
    a pale soft rim; cut round (see-through outside an oval)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    f = smooth(0.0, 0.35, v)
    col = deep[None, None, :] * (1 - f[..., None]) + main[None, None, :] * f[..., None]
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.95 + 0.08 * n[..., None])
    ve = smooth(0.18, 0.0, np.abs(np.sin((u - 0.5) * math.pi * 9 / (0.4 + v)))) * smooth(0.95, 0.4, v) * 0.35
    col = col * (1 - ve[..., None]) + vein[None, None, :] * ve[..., None]
    e = np.sqrt(a * a + ((v - 0.55) / 0.45) ** 2)
    rr = smooth(0.8, 0.98, e) * smooth(0.2, 0.45, v) * 0.7
    col = col * (1 - rr[..., None]) + rim[None, None, :] * rr[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = np.where((e < 1.0) | ((v < 0.15) & (a < 0.35)), 1.0, 0.0)


def paint_flesh(img, x0, y0, w, h, base, fleck, rim, seed):
    """A cut corm's face (a circle in the square): pale flesh, purple flecks, its skin's rim round the edge."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w - 0.5
    v = (yy + 0.5) / h - 0.5
    d = np.sqrt(u * u + v * v) * 2
    n = noise((h, w), seed, w * 0.25)
    col = base[None, None, :] * (0.94 + 0.1 * n[..., None])
    rng = np.random.default_rng(seed)
    for _ in range(90):
        ang, rad = rng.uniform(0, TAU), rng.uniform(0.1, 0.8)
        cx, cy = 0.5 * rad * math.cos(ang), 0.5 * rad * math.sin(ang)
        fl = smooth(0.032, 0.012, np.hypot(u - cx, v - cy)) * 0.85
        col = col * (1 - fl[..., None]) + fleck[None, None, :] * fl[..., None]
    rr = smooth(0.82, 0.92, d)
    col = col * (1 - rr[..., None]) + rim[None, None, :] * rr[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_ginger():
    """Left: the narrow ladder leaf (a quiet range of mid greens). Right, top to bottom: the rhizome (golden, ringed,
    the brightest), the cone bud's bracts (pale cream-green), the canes (green)."""
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2F6430"), rgb("#5C9446"), rgb("#86B26A"), rgb("#3C7234"), 903,
               veins=4, vein_slope=0.6, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    paint_rings(img, 256, 256, 256, 256, rgb("#D89A3A"), rgb("#FAD27A"), rgb("#A86A26"), 904, rings=4, width=0.07)
    paint_dots(img, 256, 128, 256, 128, rgb("#C4D296"), rgb("#F0F4D6"), rgb("#7E9A5A"), 906, per=6, rows=6, size=0.42)
    paint_band(img, 256, 0, 256, 128, rgb("#46722F"), rgb("#7AA458"), 905, mottle=0.06, streaks=0.3)
    return img


def paint_orchid():
    """Left: the broad leaf (deep glossy greens). Right, top to bottom: the petal (pink, pale rim, the brightest), the
    lip (deep magenta, a yellow throat), the bud (fresh green), the stems (dark green)."""
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2C5A2A"), rgb("#4E8840"), rgb("#76A45E"), rgb("#386A30"), 963,
               veins=0, rib=0.04, rim_w=0.04, mottle=0.06)
    paint_petal(img, 256, 256, 256, 256, rgb("#C42E88"), rgb("#F27EC4"), rgb("#FFB4DC"), rgb("#B8307E"), 964)
    paint_petal(img, 256, 192, 256, 64, rgb("#F2C440"), rgb("#A01866"), rgb("#D03C90"), rgb("#701050"), 966)
    paint_band(img, 256, 128, 256, 64, rgb("#507E36"), rgb("#9CC474"), 967, mottle=0.06, power=0.8)
    paint_band(img, 256, 0, 256, 128, rgb("#38542A"), rgb("#64844A"), 965, mottle=0.05, streaks=0.2)
    return img


def paint_taro():
    """Left: the elephant ear (deep greens, pale veins), its two lobes cut out at its foot. Right: at the top the
    cut face (pale flecked flesh, the brightest) and the stalks (purple-black), below the corm's ringed skin (purple-brown)."""
    img = np.zeros((512, 512, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 512, rgb("#244E28"), rgb("#407A3E"), rgb("#86B486"), rgb("#2C5A30"), 973,
               veins=7, vein_slope=1.1, rib=0.06, rim_w=0.04, vein_w=0.014, mottle=0.06)
    yy, xx = np.mgrid[0:512, 0:256].astype(np.float32)
    u = (xx + 0.5) / 256
    v = (yy + 0.5) / 512
    a = np.abs(u - 0.5) * 2
    notch = v < 0.2 * (1 - a / 0.42)  # (the V between the two lobes, where the stalk joins)
    corner = (a > 0.55) & (((a - 0.55) / 0.45) ** 2 + ((0.2 - v) / 0.2) ** 2 > 1) & (v < 0.2)  # (the lobes rounded)
    img[0:512, 0:256, 3] = np.where(notch | corner, 0.0, img[0:512, 0:256, 3])
    paint_flesh(img, 256, 384, 128, 128, rgb("#EADAE0"), rgb("#8A4E96"), rgb("#6A4448"), 976)
    paint_band(img, 384, 384, 128, 128, rgb("#2E2032"), rgb("#644466"), 974, mottle=0.06, streaks=0.3)
    paint_rings(img, 256, 0, 256, 384, rgb("#6A4650"), rgb("#C29A96"), rgb("#44282E"), 975, rings=5, width=0.07)
    return img


# ---------------------------------------------------------------------------
# Ginger

def ginger(stage="ripe"):
    """stage: "ripe" (crop_ginger), "leafy" (crop_ginger_leafy: young, short reed shoots) or "bloom"
    (crop_ginger_bloom: growing, the tall canes and pale cone buds, no gold)."""
    k.empty_scene()
    rng = random.Random(901)
    mat = shaded_material("ginger_own", make_image("ginger_pic", paint_ginger()), clip=True)
    LEAF, ROOT, CONE, CANE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)
    name = staged("crop_ginger", stage)
    sh = Sheet(name)

    def cane(foot, lean, H, nleaf, L0, i, top_shoot=False, tilt=0.1):
        side = lean + math.pi / 2
        D = Vector((math.cos(lean), math.sin(lean), 0))
        tip = foot + D * H * tilt + UP * H
        stalk(sh, [foot, foot.lerp(tip, 0.5), tip], [0.0075, 0.0062, 0.004], 5, CANE, lambda s: 0.72 + 0.28 * s)
        for j in range(nleaf):
            t = 0.3 + (0.66 / max(1, nleaf - 1)) * j
            at = foot.lerp(tip, t)
            la = side + (math.pi if (j + i) % 2 else 0) + rng.uniform(-0.25, 0.25)
            L = L0 * (1.0 - 0.06 * j)
            leaf(sh, la, [(0.0, 0.0), (L * 0.45, L * 0.2), (L, L * 0.04)], strap(L * 0.17), 2, 3, LEAF,
                 shade_leaf(0.6, 0.97), cup=0.3, flare=0.05, round_tip=0.2, twist=rng.uniform(-0.3, 0.3), phase=i + j,
                 base=tuple(at))
        if top_shoot:
            # (a young shoot's rolled pointed top)
            leaf(sh, lean, [(0.0, 0.0), (0.004, L0 * 0.5), (0.012, L0 * 0.8)], strap(0.012), 1, 2, LEAF,
                 shade_leaf(0.7, 0.97), cup=0.8, round_tip=0.0, base=tuple(tip))

    if stage == "leafy":
        # young: five short pointed shoots splaying out of one clump, wider than tall
        for i in range(5):
            a = TAU * i / 5 + 0.5 + rng.uniform(-0.2, 0.2)
            H = (0.17, 0.12, 0.15, 0.1, 0.13)[i]
            cane(Vector((0.015 * math.cos(a), 0.015 * math.sin(a), -0.01)), a, H, 3, 0.11, i, top_shoot=True, tilt=0.55)
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    g = 1.0 if ripe else 0.95
    feet = [(-0.055, 0.03), (-0.015, 0.06), (0.035, 0.05), (0.065, 0.0), (0.0, 0.0), (-0.04, -0.03)]
    for i, (x, y) in enumerate(feet):
        lean = math.atan2(y + 0.02, x) + rng.uniform(-0.2, 0.2)
        cane(Vector((x, y, 0.0 if ripe else -0.01)), lean, rng.uniform(0.44, 0.52) * g, 6, 0.13, i)
    if ripe:
        # the rhizome: a knobbly golden hand lying on the soil at the canes' front, fingers out to the front and sides
        knob = lambda th, s, p: (1 + 0.13 * math.sin(3 * th + p) * math.sin(math.pi * s), 0.0)  # noqa: E731
        hand = [((-0.01, -0.03, 0.03), (1, 0.15, 0.1), 0.036, 0.2),
                ((-0.075, -0.06, 0.028), (-0.6, -1, 0.3), 0.03, 0.12),
                ((0.06, -0.07, 0.028), (0.7, -1, 0.3), 0.03, 0.12),
                ((-0.02, -0.1, 0.026), (-0.1, -1, 0.25), 0.028, 0.11),
                ((0.09, -0.035, 0.025), (1, -0.2, 0.25), 0.026, 0.09),
                ((-0.105, -0.025, 0.024), (-1, -0.3, 0.3), 0.024, 0.08),
                ((0.03, -0.13, 0.022), (0.3, -1, 0.5), 0.022, 0.08)]
        for n, (at, ax, r, Lb) in enumerate(hand):
            axv = Vector(ax).normalized()
            blob(sh, ROOT, Vector(at) - axv * Lb * 0.5, axv, r, Lb, sides=7, rows=5,
                 shade=lambda s: 0.8 + 0.2 * math.sin(math.pi * s), wobble=lambda th, s, p=n * 1.7: knob(th, s, p))
    else:
        # growing: three pale cone buds on short stalks of their own, at the front
        for n, (x, y, H) in enumerate([(-0.06, -0.07, 0.2), (0.05, -0.08, 0.17), (0.0, -0.12, 0.13)]):
            foot = Vector((x, y, -0.01))
            top = foot + UP * H + Vector((x, y, 0)) * 0.3
            stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.005, 0.0045, 0.004], 4, CANE, lambda s: 0.75 + 0.25 * s)
            for j in range(2):
                leaf(sh, n + j * math.pi, [(0.0, 0.0), (0.01, 0.03), (0.02, 0.05)], strap(0.012), 1, 2, LEAF,
                     shade_leaf(0.65, 0.95), cup=0.5, round_tip=0.2, base=tuple(foot.lerp(top, 0.3 + 0.25 * j)))
            start = len(sh.bm.verts)
            lathe_grid(sh, [(0.004, 0.0), (0.017, 0.01), (0.026, 0.032), (0.025, 0.058), (0.015, 0.08), (0.0, 0.092)],
                       7, CONE, lambda s: 0.78 + 0.22 * s)
            moved(sh, start, top - UP * 0.004, Vector((x, y - 0.04, 0.3)).normalized() * 0.4 + UP)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Orchids

def orchid_flower(sh, rng, at, face, PETAL, LIP, s=1.0):
    """A moth orchid's open face, built facing up at the origin and turned to `face`: two broad round petals, three
    narrower sepals, a small deep lip in the middle."""
    start = len(sh.bm.verts)
    rot = rng.uniform(0, TAU)
    for p, (az, L, W) in enumerate([(0.25, 0.042, 0.05), (math.pi - 0.25, 0.042, 0.05), (math.pi / 2, 0.04, 0.026),
                                    (-math.pi / 2 - 0.65, 0.038, 0.024), (-math.pi / 2 + 0.65, 0.038, 0.024)]):
        L, W = L * s, W * s
        leaf(sh, az + rot, [(0.0, 0.0), (L * 0.5, L * 0.1), (L, L * 0.06)], oval(W), 2, 3 if p < 2 else 2, PETAL,
             lambda t, a_: 0.84 + 0.16 * t, cup=0.12, flare=0.05, round_tip=0.85, phase=p, base=(0, 0, 0.002 * p))
    leaf(sh, -math.pi / 2 + rot, [(0.0, 0.0), (0.012 * s, 0.012 * s), (0.024 * s, 0.014 * s)], oval(0.022 * s), 1, 2, LIP,
         lambda t, a_: 0.8 + 0.2 * t, cup=0.5, round_tip=0.6, base=(0, 0, 0.012 * s))
    moved(sh, start, at, face)


def orchids(stage="ripe"):
    """stage: "ripe" (crop_orchids), "leafy" (crop_orchids_leafy: young, broad leaves only) or "bloom"
    (crop_orchids_bloom: growing, arching stems with green buds, no pink)."""
    k.empty_scene()
    rng = random.Random(961)
    mat = shaded_material("orchid_own", make_image("orchid_pic", paint_orchid()), clip=True)
    LEAF, PETAL, LIP = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.375, 1.0, 0.5)
    BUD, STEM = (0.5, 0.25, 1.0, 0.375), (0.5, 0.0, 1.0, 0.25)
    name = staged("crop_orchids", stage)
    sh = Sheet(name)
    # the broad flat leaves, a low rosette lying out (every look)
    young = stage == "leafy"
    nl = 6 if young else 5
    for i in range(nl):
        a = TAU * i / nl + rng.uniform(-0.2, 0.2) + 0.3
        L = rng.uniform(0.14, 0.165) * (0.9 if young else 1.0)
        leaf(sh, a, [(0.0, 0.0), (L * 0.4, L * 0.3), (L, L * 0.08)], oval(L * 0.46), 3, 3, LEAF, shade_leaf(0.6, 0.95),
             cup=0.25, flare=0.12, round_tip=0.9, twist=rng.uniform(-0.2, 0.2), phase=i, base=(0, 0, 0.01))
    if young:
        finish(name, sh, mat, 2000)
        return
    ripe = stage == "ripe"
    g = 1.0 if ripe else 0.9
    for n, az in enumerate((-0.25, math.pi + 0.25, 1.75)):
        D = Vector((math.cos(az), math.sin(az), 0))
        far = 1.0 if n < 2 else 0.7
        path = [Vector((0, 0, 0.02)), D * 0.03 + UP * 0.22 * g, D * 0.09 * far + UP * 0.32 * g, D * 0.17 * far + UP * 0.34 * g,
                D * 0.23 * far + UP * 0.3 * g, D * 0.26 * far + UP * 0.24 * g]
        stalk(sh, path, [0.0045, 0.004, 0.0035, 0.003, 0.0028, 0.0025], 4, STEM, lambda s: 0.7 + 0.3 * s)
        if ripe:
            for f in range(5):
                t = 0.42 + 0.14 * f
                at = along(path, t) - UP * 0.012
                face = D * 0.45 + UP * 0.65 + FRONT * 0.6 + Vector((rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), 0))
                orchid_flower(sh, rng, at, face, PETAL, LIP, s=1.0 if f < 4 else 0.85)
            # (one bud still closed at the spray's tip)
            tip = path[-1]
            start = len(sh.bm.verts)
            lathe_grid(sh, [(0.0, 0.0), (0.009, 0.006), (0.011, 0.014), (0.0, 0.024)], 5, BUD, lambda s: 0.75 + 0.25 * s)
            moved(sh, start, tip, (tip - path[-2]).normalized())
        else:
            # growing: round green buds in a row along the arch, biggest nearest the stem
            for f in range(6):
                t = 0.45 + 0.105 * f
                at = along(path, t) - UP * 0.01
                r = 0.019 - 0.0018 * f
                start = len(sh.bm.verts)
                lathe_grid(sh, [(0.0, -r), (r * 0.85, -r * 0.5), (r, r * 0.1), (r * 0.7, r * 0.7), (0.0, r * 1.1)], 5, BUD,
                           lambda s: 0.72 + 0.28 * s)
                moved(sh, start, at, D * 0.5 + UP)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Taro

def taro(stage="ripe"):
    """stage: "ripe" (crop_taro), "leafy" (crop_taro_leafy: young, small heart leaves) or "bloom"
    (crop_taro_bloom: growing, big elephant ears all round, no corms)."""
    k.empty_scene()
    rng = random.Random(971)
    mat = shaded_material("taro_own", make_image("taro_pic", paint_taro()), clip=True)
    LEAF, FLESH, CORM, STALK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.75, 0.75, 1.0), (0.5, 0.0, 1.0, 0.75), (0.75, 0.75, 1.0, 1.0)
    name = staged("crop_taro", stage)
    sh = Sheet(name)

    def ear(a, H, r, L, i, droop=0.5, nu=6, nv=5, lift=0.02, radii=(0.012, 0.009, 0.006)):
        D = Vector((math.cos(a), math.sin(a), 0))
        top = D * r + UP * H
        stalk(sh, [Vector((0, 0, -0.01)), D * r * 0.3 + UP * H * 0.5, top], list(radii), 5, STALK,
              lambda s: 0.7 + 0.3 * s)
        # (the blade from just behind the stalk's top, out and drooping: its two lobes back over the stalk)
        leaf(sh, a, [(0.0, 0.0), (L * 0.35, L * lift), (L * 0.7, L * (lift - droop * 0.45)), (L, L * (lift - droop))], arrow(L * 0.78),
             nu, nv, LEAF, shade_leaf(0.58, 0.95), cup=0.22, flare=0.05, ruffle=0.004, waves=2.0, round_tip=0.25,
             twist=rng.uniform(-0.15, 0.15), phase=i, base=tuple(top - D * L * 0.2 + UP * 0.01))

    if stage == "leafy":
        for i, (a, H, L) in enumerate([(-1.2, 0.15, 0.1), (1.0, 0.13, 0.09), (2.9, 0.11, 0.085)]):
            ear(a, H, 0.04, L, i, droop=0.2, nu=4, nv=3, lift=0.2, radii=(0.0055, 0.0045, 0.0035))
        # (a new leaf still rolled, a pointed spike)
        stalk(sh, [Vector((0, 0, -0.01)), Vector((0.005, 0.0, 0.1)), Vector((0.012, 0.005, 0.17))], [0.006, 0.005, 0.001],
              5, (0.0, 0.3, 0.5, 0.9), lambda s: 0.7 + 0.3 * s)
        finish(name, sh, mat, 1800)
        return

    ripe = stage == "ripe"
    if ripe:
        # the ears stand back and to the sides, leaving the front open for the corms
        leaves = [(1.6, 0.4, 0.11, 0.29), (0.45, 0.39, 0.1, 0.26), (2.7, 0.4, 0.1, 0.26), (-0.55, 0.33, 0.12, 0.23),
                  (math.pi + 0.55, 0.34, 0.12, 0.23)]
    else:
        leaves = [(TAU * i / 5 + 0.3, 0.42 - 0.03 * (i % 2), 0.09, 0.24) for i in range(5)]
    for i, (a, H, r, L) in enumerate(leaves):
        ear(a + rng.uniform(-0.1, 0.1), H, r, L, i)
    if ripe:
        # the corms: a big mother corm at the foot, ringed cormels round its front, one cut to show its flesh
        ring = lambda th, s, p: (1 + 0.06 * math.sin(2 * th + p), 0.0)  # noqa: E731
        blob(sh, CORM, Vector((0, 0.0, -0.02)), UP, 0.065, 0.115, sides=10, rows=6, wobble=lambda th, s: ring(th, s, 0.5))
        for n, (at, ax, r, Lb) in enumerate([((-0.1, -0.07, 0.034), (-0.6, -0.5, 0.55), 0.046, 0.105),
                                             ((0.1, -0.06, 0.034), (0.7, -0.4, 0.55), 0.046, 0.105),
                                             ((-0.04, -0.14, 0.032), (-0.3, -1, 0.4), 0.042, 0.095)]):
            axv = Vector(ax).normalized()
            blob(sh, CORM, Vector(at) - axv * Lb * 0.45, axv, r, Lb, sides=9, rows=6, wobble=lambda th, s, p=n: ring(th, s, p))
        # (the cut one: its lower half lying on the soil, its pale face turned up to the front)
        face = Vector((0.25, -0.8, 0.75)).normalized()
        at = Vector((0.065, -0.155, 0.038))
        blob(sh, CORM, at - face * 0.055, face, 0.046, 0.11, sides=10, rows=3, cut=True)
        disc(sh, FLESH, at, face, 0.046, sides=10)
    finish(name, sh, mat, 1800)


for st in ("ripe", "leafy", "bloom"):
    ginger(st)
for st in ("ripe", "leafy", "bloom"):
    orchids(st)
for st in ("ripe", "leafy", "bloom"):
    taro(st)
