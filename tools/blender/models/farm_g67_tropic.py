"""The farm's coconut, papaya and cocoa, remade with their growing stages (the farm rework's stage 3d: docs/design/
GARDEN_FARM_REWORK_TASKS.md T3d.1). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its
"leafy" look (young: no flowers or fruit) and its "bloom" look (growing: its flowers, never the ripe fruit's colour).
Three little tropical trees, each told apart by its outline first, already as young: the coconut a fountain of long
feathery fronds arching down (on a curved, leaning trunk), the papaya a dead-straight pale pole with big hand-shaped
leaves reaching up and out at its top (a goblet), the cocoa a narrow pagoda of big leaves hanging in tiers (and none
the peach's vase, the cherry's lollipop, the mango's flat umbrella, the pomegranate's fan of stems, the fig's low wide
crown or the avocado's full rounded crown, nor sheet 2's mandarins' or moon cake blossom's
round leafy balls). Grades 6 and 7's crops have no soil of their own: the farm draws its
shared mound under them; the foot at the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_10.py's and
farm_crops_11.py's, which built these crops before).

  crop_coconut         a young coconut palm (about 0.65 m, 0.6 m across): a curved, ringed trunk leaning a little,
                       long feathery fronds (their leaflets folded down) arching out of its top and drooping, a few
                       rising in the middle, a cluster of big glossy yellow-green coconuts under the crown at its front.
  crop_coconut_leafy   young: the brown seed nut lying on the soil, its sprout's one leaf rising out of it and
                       splitting into two feathery halves that arch out (the palm's fountain already).
  crop_coconut_bloom   growing: a short palm, a stout stump of a trunk with a fountain of fronds down to the soil (no
                       nuts).
  crop_papaya          a young papaya (about 0.7 m, 0.55 m across): a dead-straight slim pale trunk marked with leaf
                       scars, big deeply split hand-shaped leaves on long stalks reaching up and out at its top, a ring
                       of big green-orange papayas packed round the trunk under them.
  crop_papaya_leafy    young: a slim bare stem with a tuft of big hand-shaped leaves reaching up at its top.
  crop_papaya_bloom    growing: the papaya with clusters of cream star flowers on its trunk under the leaves (never
                       the fruit's orange).
  crop_cocoa           a young cocoa tree (about 0.63 m, 0.47 m across): a bare trunk forking into a fan of branches
                       with long dark leaves hanging from them, a smaller fan above it and a tuft on top (a narrow
                       pagoda), big ridged golden-orange pods growing straight from the trunk under it.
  crop_cocoa_leafy     young: a tall thin stem with whorls of big drooping leaves (a pagoda already).
  crop_cocoa_bloom     growing: the tree with cushions of tiny pink flowers on its trunk and branches (no pods).

Materials (today's names and settings, two-sided, cut out where the picture is; the same name and picture in every
stage, so they never clash):
  coconut_own  the palm's fronds, ringed bark, frond bases, seed nut and coconuts
  papaya_own   the papaya's leaves, stalks, scarred bark, cream flowers and fruit
  cocoa_own    the cocoa tree's leaves, bark, pink flowers and pods

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g67_tropic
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

# (the farm's camera looks from +x, -y, down at 42 degrees: produce goes on the side it sees first)
CAM = Vector((0.55, -0.67, 0.0)).normalized()
CAM_A = math.atan2(CAM.y, CAM.x)


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def leaf_shade(lo, hi=0.92):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def oblong(w):
    """A long leaf: widest in its middle, a short drip tip."""
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.07 + s * 0.95)) ** 0.6


def frond_w(w):
    """A palm frond's strap: its painted leaflets make the feathers; narrowing to a point."""
    return lambda s: w * (0.06 + 0.94 * math.sin(math.pi * min(1.0, 0.12 + s * 0.88)) ** 0.5)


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


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (painted flowers, see-through outside them) at c, facing n."""
    n = Vector(n).normalized()
    a = (Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))).cross(n).normalized()
    b = n.cross(a)
    a, b = a * math.cos(spin) + b * math.sin(spin), b * math.cos(spin) - a * math.sin(spin)
    h = size / 2
    u0, v0, u1, v1 = rect
    pts = [[c - a * h - b * h, c + a * h - b * h], [c - a * h + b * h, c + a * h + b * h]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    g = (shade, shade, shade)
    sh.grid(pts, uvs, [[g, g], [g, g]])


def hang(L, out, down):
    """A leaf's midrib going out `out` of its length, then hanging `down` of it."""
    return [(0.0, 0.0), (L * out * 0.5, L * 0.06), (L * out * 0.85, -L * down * 0.45), (L * out, -L * down)]


# ---------------------------------------------------------------------------
# Painters

def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16, k_=0.8):
    """A glossy skin (u round it, v up): dark below, lighter above, a bright highlight on two sides."""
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


def paint_frond(img, x0, y0, w, h, base, tip, rib, vein, seed, pairs=13, slope=1.1):
    """A palm frond (u across, the rib at 0.5; v along, 0 its foot): pointed leaflets slanting towards its tip on
    both sides of a pale rib, see-through between them; a bare stalk at its foot."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    t = v * pairs - slope * a
    d = np.abs(t - np.round(t))
    hw = 0.13 + 0.3 * (1 - a) ** 0.7
    m = np.clip((hw - d) * h / pairs * 0.8 + 0.5, 0, 1)
    m = m * smooth(0.05, 0.09, v) * np.clip((0.97 - a) * w * 0.5, 0, 1)
    ribw = 0.08 * (1 - 0.6 * v)
    r = smooth(ribw, ribw * 0.5, a)
    n = noise((h, w), seed, w * 0.6)
    col = base[None, None, :] * (1 - v[..., None] ** 0.8) + tip[None, None, :] * (v[..., None] ** 0.8)
    col = col * (0.9 + 0.16 * n[..., None])
    col = col * (0.84 + 0.16 * smooth(0.0, 0.5, a))[..., None]
    mid = smooth(0.06, 0.015, d) * smooth(0.06, 0.2, a)
    col = col * (1 - 0.35 * mid[..., None]) + vein[None, None, :] * (0.35 * mid[..., None])
    col = col * (1 - r[..., None]) + rib[None, None, :] * r[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = np.maximum(m, r)


PALM_LOBES = ((-2.2, 0.31), (-1.45, 0.45), (-0.72, 0.6), (0.0, 0.68), (0.72, 0.6), (1.45, 0.45), (2.2, 0.31))


def paint_palmate(img, x0, y0, w, h, base, tip, vein, rim, seed, at=(0.5, 0.3)):
    """A big hand-shaped leaf (its stalk's end at `at`): seven deep lobes fanning round, each with a wavy edge and a
    pale vein, see-through between them."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    du = (xx + 0.5) / w - at[0]
    dv = (yy + 0.5) / h - at[1]
    depth = np.full((h, w), -1.0, np.float32)
    vm = np.zeros((h, w), np.float32)
    for ang, L in PALM_LOBES:
        dx, dy = math.sin(ang), math.cos(ang)
        r = du * dx + dv * dy
        q = np.abs(-du * dy + dv * dx)
        s = np.clip(r / L, 0, 1)
        hw = L * 0.2 * np.sin(np.pi * np.clip(s * 0.9 + 0.1, 0, 1)) ** 0.7 * (0.72 + 0.32 * np.abs(np.sin(s * 2.6 * np.pi + ang)))
        dep = np.where((r > -0.02) & (r < L), hw - q, -1.0)
        depth = np.maximum(depth, dep)
        vm = np.maximum(vm, smooth(0.008, 0.002, q) * smooth(0.95, 0.6, s) * (r > 0))
    rr = np.sqrt(du ** 2 + dv ** 2)
    depth = np.maximum(depth, 0.09 - rr)
    alpha = np.clip(depth * w + 0.5, 0, 1)
    n = noise((h, w), seed, w * 0.4)
    g = np.clip(rr / 0.68, 0, 1)[..., None]
    col = base[None, None, :] * (1 - g) + tip[None, None, :] * g
    col = col * (0.92 + 0.14 * n[..., None])
    e = smooth(0.016, 0.0, depth)[..., None]
    col = col * (1 - 0.6 * e) + rim[None, None, :] * (0.6 * e)
    col = col * (1 - 0.55 * vm[..., None]) + vein[None, None, :] * (0.55 * vm[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_flowers(img, x0, y0, w, h, spots, petal_out, petal_in, eye, stamen, seed, petals=5):
    """Five-petal flowers on a see-through card: spots are (cx, cy, R, turn) in the cell's 0..1 square."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.3)
    for cx, cy, R, turn in spots:
        dx = (xx + 0.5) / w - cx
        dy = (yy + 0.5) / h - cy
        r = np.sqrt(dx ** 2 + dy ** 2) / R
        th = np.arctan2(dy, dx) + turn
        edge = 0.42 + 0.58 * np.abs(np.cos(petals / 2 * th)) ** 0.55
        inside = r < edge
        t = np.clip(r / edge, 0, 1)
        c = petal_in[None, None, :] * (1 - t[..., None]) ** 1.5 + petal_out[None, None, :] * (1 - (1 - t[..., None]) ** 1.5)
        c = c * (0.94 + 0.1 * n[..., None])
        notch = smooth(0.25, 0.0, np.abs(np.cos(petals / 2 * th))) * smooth(0.2, 0.5, r)
        c = c * (1 - 0.18 * notch[..., None])
        e = smooth(0.22, 0.12, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        sa = np.cos(th * 10) * 0.5 + 0.5
        st = smooth(0.06, 0.0, np.abs(r - 0.3)) * smooth(0.6, 0.9, sa)
        c = c * (1 - st[..., None]) + stamen[None, None, :] * st[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_rings(img, x0, y0, w, h, lo, hi, ring, seed, rings=14, width=0.14, mottle=0.1):
    """A palm trunk's bark (v along it): soft rings round it where old fronds fell."""
    paint_band(img, x0, y0, w, h, lo, hi, seed, mottle=mottle, streaks=0.25)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h * rings + 0.12 * np.sin((xx + 0.5) / w * TAU)
    f = v - np.floor(v)
    m = smooth(width, 0.0, f) * 0.8
    img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - m[..., None]) + ring[None, None, :] * m[..., None]


def paint_scars(img, x0, y0, w, h, lo, hi, scar, seed, rows=9, per=3):
    """A papaya trunk's smooth pale bark (u round, v along): rows of little leaf scars."""
    paint_band(img, x0, y0, w, h, lo, hi, seed, mottle=0.08, streaks=0.1)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt((fu / 0.32) ** 2 + (fv / 0.16) ** 2)
    m = smooth(1.0, 0.6, d) * 0.7
    img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - m[..., None]) + scar[None, None, :] * m[..., None]


def spots(rng, n, rmin, rmax):
    out = []
    for _ in range(n):
        R = rng.uniform(rmin, rmax)
        out.append((rng.uniform(R * 0.8, 1 - R * 0.8), rng.uniform(R * 0.8, 1 - R * 0.8), R, rng.uniform(0, TAU)))
    return out


# ---------------------------------------------------------------------------
# Coconut: a fountain of feathery fronds on a curved, leaning trunk

C_FROND, C_BARK, C_BASE = (0.0, 0.0, 0.25, 1.0), (0.25, 0.0, 0.5, 0.5), (0.25, 0.5, 0.5, 1.0)
C_HUSK, C_NUT = (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)


def coconut_material():
    img = np.zeros((512, 512, 4), np.float32)
    # the frond: deep green leaflets in a narrow range, a pale rib (never bright)
    paint_frond(img, 0, 0, 128, 512, rgb("#2C5A28"), rgb("#4C7E3C"), rgb("#8C9850"), rgb("#62904E"), 1003)
    paint_rings(img, 128, 0, 128, 256, rgb("#6A5A44"), rgb("#958268"), rgb("#4A3C2E"), 1004)
    # the frond bases and the seedling's sheath: fibrous olive-brown
    paint_band(img, 128, 256, 128, 256, rgb("#5A4E30"), rgb("#7E7A46"), 1006, mottle=0.1, streaks=0.5)
    # the seed nut's husk: fibrous brown
    paint_band(img, 256, 0, 256, 256, rgb("#6A4428"), rgb("#9C6E44"), 1007, mottle=0.12, streaks=0.5)
    # the coconuts: big, glossy, a bright yellow-green (the brightest part)
    paint_shine(img, 256, 256, 256, 256, rgb("#8EB030"), rgb("#D8E05A"), rgb("#FAFCE0"), 1005, at=(0.32, 0.66),
                size=0.17)
    return shaded_material("coconut_own", make_image("coconut_pic", img), clip=True)


def frond(sh, rng, at, a, L, w, rise, lo=0.6, nv=6):
    """A palm frond from `at` towards azimuth a: rise (its tip's height over its length: negative droops)."""
    path = [(0.0, 0.0), (L * 0.3, L * (0.18 + 0.25 * max(rise, 0))), (L * 0.62, L * (0.12 + 0.4 * rise)),
            (L * 0.86, L * (0.7 * rise - 0.02)), (L * (0.95 if rise < 0 else 1.0), L * rise)]
    leaf(sh, a, path, frond_w(w), 2, nv, C_FROND, leaf_shade(lo), cup=-0.32, flare=0.25, round_tip=0.2,
         twist=rng.uniform(-0.25, 0.25), phase=rng.uniform(0, 6), base=tuple(at))


def coconut(stage="ripe"):
    """stage: "ripe" (crop_coconut), "leafy" (young: the seed nut and its one arching leaf) or "bloom" (growing: a
    short palm of fronds down to the soil)."""
    k.empty_scene()
    rng = random.Random(1001)
    mat = coconut_material()
    name = staged("crop_coconut", stage)
    sh = Sheet(name)
    bark = lambda s: 0.66 + 0.34 * s  # noqa: E731

    if stage == "leafy":
        # the brown seed nut lying on the soil, a little sunk
        start = len(sh.bm.verts)
        prof = [(0.0, -0.064), (0.034, -0.056), (0.052, -0.03), (0.057, 0.0), (0.05, 0.03), (0.03, 0.056),
                (0.0, 0.066)]
        lathe_grid(sh, prof, 8, C_HUSK, lambda s: 0.62 + 0.38 * s,
                   wobble=lambda th, s: (1 + 0.07 * math.cos(3 * th), 0.0))
        lie = Vector((math.cos(CAM_A + 1.9), math.sin(CAM_A + 1.9), 0.18)).normalized()
        nut = Vector((0.0, 0.0, 0.035))
        moved(sh, start, nut, lie)
        # its sprout rising from the nut's top end: a sheath, then the one leaf's two feathery halves arching out
        foot = nut + lie * 0.045 + UP * 0.03
        top = foot + UP * 0.14
        stalk(sh, [foot, foot + UP * 0.07, top], [0.014, 0.011, 0.008], 5, C_BASE, bark)
        for a, L, rise in ((CAM_A + 1.9 + 0.35, 0.24, -0.14), (CAM_A + 1.9 + math.pi - 0.35, 0.23, -0.1)):
            frond(sh, rng, top, a, L, 0.1, rise, lo=0.62, nv=6)
        # (the next leaf, still a folded spear, standing in the middle)
        leaf(sh, CAM_A, [(0.0, 0.0), (0.006, 0.05), (0.014, 0.1)], frond_w(0.026), 2, 2, C_FROND, leaf_shade(0.66),
             cup=0.5, base=tuple(top))
        finish(name, sh, mat, 2000)
        return

    lean = Vector((CAM.y * -1.0, CAM.x, 0.0)).normalized() * -1.0  # (sideways to the camera, so the curve shows)
    if stage == "bloom":
        # a short palm: a stout stump of a trunk, fronds arching down from it to the soil
        top = Vector((0.0, 0.0, 0.15))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.05)), Vector((0, 0, 0.11)), top], [0.05, 0.046, 0.038, 0.03],
              7, C_BASE, bark)
        for i in range(8):
            a = TAU * i / 8 + 0.2 + rng.uniform(-0.12, 0.12)
            frond(sh, rng, top, a, rng.uniform(0.26, 0.29), 0.1, rng.uniform(-0.5, -0.42))
        for i in range(4):
            a = TAU * i / 4 + 0.6 + rng.uniform(-0.15, 0.15)
            frond(sh, rng, top + UP * 0.01, a, rng.uniform(0.2, 0.22), 0.09, rng.uniform(0.15, 0.3), lo=0.64)
        finish(name, sh, mat, 2000)
        return

    # ripe: a curved, ringed trunk leaning a little, the fronds' fountain on top, coconuts under it
    foot = Vector((0.0, 0.0, -0.02)) - lean * 0.06
    pts = [foot, foot + lean * 0.012 + UP * 0.15, foot + lean * 0.045 + UP * 0.3, foot + lean * 0.095 + UP * 0.42,
           foot + lean * 0.14 + UP * 0.51]
    top = pts[-1]
    stalk(sh, pts, [0.032, 0.028, 0.025, 0.023, 0.022], 7, C_BARK, bark)
    lathe_grid(sh, [(0.024, -0.02), (0.04, 0.0), (0.036, 0.03), (0.02, 0.05)], 8, C_BASE, lambda s: 0.62 + 0.38 * s,
               at=tuple(top))
    crown = top + UP * 0.035
    # (the drooping fronds all round but for a gap at the front, where the coconuts show; the rising ones behind)
    for i in range(9):
        a = CAM_A + 0.55 + (TAU - 1.1) * i / 8 + rng.uniform(-0.06, 0.06)
        frond(sh, rng, crown, a, rng.uniform(0.3, 0.32), 0.11, rng.uniform(-0.48, -0.36))
    for i in range(4):
        a = CAM_A + math.pi + (i - 1.5) * 0.85 + rng.uniform(-0.1, 0.1)
        frond(sh, rng, crown + UP * 0.01, a, rng.uniform(0.23, 0.25), 0.1, rng.uniform(0.25, 0.4), lo=0.64)
    # a cluster of big glossy coconuts hanging under the crown, at its front
    for i, (da, dr, dz) in enumerate(((0.0, 0.07, -0.03), (0.6, 0.065, -0.035), (-0.6, 0.065, -0.035),
                                      (0.3, 0.075, -0.1), (-0.3, 0.075, -0.1), (0.0, 0.05, -0.16))):
        a = CAM_A + da
        D = Vector((math.cos(a), math.sin(a), 0))
        ball(sh, C_NUT, top + D * dr + UP * dz, 0.05, sides=8, rows=5, squash=1.08,
             shade=lambda s: 0.68 + 0.32 * s, wobble=lambda th, s: (1 + 0.05 * math.cos(3 * th), 0.0))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Papaya: a dead-straight pale pole, big hand-shaped leaves reaching up at its top

P_LEAF, P_FLOWERS, P_FLOWER = (0.0, 0.0, 0.5, 0.5), (0.0, 0.5, 0.25, 0.75), (0.25, 0.5, 0.5, 0.75)
P_STALK, P_BARK, P_FRUIT = (0.0, 0.75, 0.5, 1.0), (0.5, 0.0, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)


def papaya_material():
    img = np.zeros((512, 512, 4), np.float32)
    # the hand-shaped leaf: a quiet mid green in a narrow range, paler veins
    paint_palmate(img, 0, 0, 256, 256, rgb("#33622C"), rgb("#4E8240"), rgb("#7EA662"), rgb("#2C5428"), 1023)
    # (cream star flowers: a cluster, and one)
    cream = (rgb("#EEE2B4"), rgb("#FFF8E2"), rgb("#D8C064"), rgb("#E8D27A"))
    paint_flowers(img, 0, 256, 128, 128, spots(random.Random(1026), 6, 0.16, 0.22), *cream, 1026)
    paint_flowers(img, 128, 256, 128, 128, [(0.5, 0.5, 0.46, 0.4)], *cream, 1027)
    paint_band(img, 0, 384, 256, 128, rgb("#7C8E4C"), rgb("#A8B472"), 1028, mottle=0.06, streaks=0.2)
    paint_scars(img, 256, 0, 256, 256, rgb("#A69A7C"), rgb("#CEC4A4"), rgb("#7A6E56"), 1024)
    # the papayas: green at the stalk, ripening to a warm orange below (the brightest part)
    paint_shine(img, 256, 256, 256, 256, rgb("#F49028"), rgb("#FFC24A"), rgb("#FFF6DC"), 1025, at=(0.3, 0.45),
                size=0.16)
    v = (np.arange(256, dtype=np.float32) + 0.5) / 256
    g = smooth(0.55, 0.92, v)[:, None, None]
    reg = img[256:512, 256:512, :3]
    reg[...] = reg * (1 - g) + rgb("#88AA34")[None, None, :] * g
    return shaded_material("papaya_own", make_image("papaya_pic", img), clip=True)


def hand_leaf(sh, rng, end, a, L, el, droop, lo=0.62):
    """A big hand-shaped leaf whose stalk ends at `end` (the painted lobes' middle), going out at azimuth a."""
    ce, se = math.cos(el), math.sin(el)
    D = Vector((math.cos(a), math.sin(a), 0))
    base = end - (D * ce + UP * se) * (0.3 * L)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ce, L * (0.5 * se + 0.02)), (L * ce, L * (se - droop))], lambda s: L, 4, 4,
         P_LEAF, leaf_shade(lo), cup=0.06, flare=0.12, round_tip=0.0, twist=rng.uniform(-0.25, 0.25),
         phase=rng.uniform(0, 6), base=tuple(base))


def papaya(stage="ripe"):
    """stage: "ripe" (crop_papaya), "leafy" (young: a slim bare stem with a tuft of big leaves) or "bloom" (growing:
    cream flowers on the trunk under the leaves)."""
    k.empty_scene()
    rng = random.Random(1021)
    mat = papaya_material()
    name = staged("crop_papaya", stage)
    sh = Sheet(name)
    bark = lambda s: 0.7 + 0.3 * s  # noqa: E731
    young = stage == "leafy"
    sc = 0.95 if stage == "bloom" else 1.0

    if young:
        top = Vector((0, 0, 0.34))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.16)), top], [0.016, 0.013, 0.011], 6, P_BARK, bark)
        n, pl, L = 4, 0.12, 0.17
    else:
        top = Vector((0, 0, 0.47 * sc))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0, 0, 0.15 * sc)), Vector((0.002, 0, 0.3 * sc)), top],
              [0.026, 0.023, 0.02, 0.018], 8, P_BARK, bark)
        n, pl, L = 6, 0.2 * sc, 0.22 * sc
    # the leaves on long stalks reaching up and out (a goblet: never a parasol)
    for i in range(n):
        a = TAU * i / n + 0.3 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        up = rng.uniform(0.72, 0.9) if not young else rng.uniform(0.85, 1.0)
        end = top + (D * math.cos(up) + UP * math.sin(up)) * pl
        stalk(sh, [top, top.lerp(end, 0.5) + UP * 0.006, end], [0.007, 0.006, 0.004], 4, P_STALK, lambda s: 0.85)
        hand_leaf(sh, rng, end, a, L * rng.uniform(0.94, 1.04), rng.uniform(0.3, 0.45), 0.3)
    # (the newest leaf standing up in the middle)
    hand_leaf(sh, rng, top + UP * pl * 0.55, CAM_A + 0.4, L * 0.55, 1.0, 0.08, lo=0.66)

    if stage == "ripe":
        # a ring of big green-orange papayas packed round the trunk under the leaves
        for i in range(9):
            row = i % 2
            a = TAU * i / 9 + CAM_A + 0.2
            D = Vector((math.cos(a), math.sin(a), 0))
            at = top + D * (0.044 + 0.006 * row) - UP * (0.05 + 0.075 * row)
            ball(sh, P_FRUIT, at, 0.036, sides=8, rows=5, squash=1.5, shade=lambda s: 0.7 + 0.3 * s,
                 wobble=lambda th, s, p=a: (1 + 0.06 * math.cos(th - p), 0.0))
    elif stage == "bloom":
        # clusters of cream star flowers on the trunk under the leaves
        for i in range(7):
            a = TAU * i / 7 + CAM_A + 0.3
            D = Vector((math.cos(a), math.sin(a), 0))
            at = top + D * 0.03 - UP * (0.03 + 0.05 * (i % 3))
            out = (D + UP * 0.4).normalized()
            card(sh, P_FLOWERS, at + D * 0.012, out, 0.088, rng.uniform(0, TAU))
            card(sh, P_FLOWER if i % 2 else P_FLOWERS, at + D * 0.02 + UP * 0.01, (D * 0.5 + UP).normalized(), 0.07,
                 rng.uniform(0, TAU))
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Cocoa: a narrow pagoda of hanging leaves, pods on the trunk

K_LEAF, K_POD, K_BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 0.75, 0.25)
K_FLOWERS, K_FLOWERS2 = (0.75, 0.0, 1.0, 0.25), (0.5, 0.25, 0.75, 0.5)


def cocoa_material():
    img = np.zeros((512, 512, 4), np.float32)
    # a long dark leaf (deep green in a narrow range, so the pods are the brightest part)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2A5426"), rgb("#46783A"), rgb("#6A9656"), rgb("#305C2C"), 1143,
               veins=7, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.011, mottle=0.06)
    # the pods: a glowing golden orange, darker grooves between their ridges, a soft shine
    paint_shine(img, 256, 256, 256, 256, rgb("#E07A1C"), rgb("#FFBE3A"), rgb("#FFF2C8"), 1144, at=(0.2, 0.55),
                size=0.15)
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    u = (xx + 0.5) / 256
    g = np.abs(((u - 0.1) * 5) - np.round((u - 0.1) * 5)) / 5
    m = smooth(0.03, 0.0, g)[..., None] * 0.45
    reg = img[256:512, 256:512, :3]
    reg[...] = reg * (1 - m) + rgb("#A4480E")[None, None, :] * m
    paint_band(img, 256, 0, 128, 128, rgb("#5A4434"), rgb("#86705A"), 1145, mottle=0.1, streaks=0.3)
    # (cushions of tiny pink flowers)
    pink = (rgb("#F4A6C0"), rgb("#FFE2EC"), rgb("#B83A6A"), rgb("#F8E08A"))
    paint_flowers(img, 384, 0, 128, 128, spots(random.Random(1146), 10, 0.1, 0.15), *pink, 1146)
    paint_flowers(img, 256, 128, 128, 128, spots(random.Random(1147), 10, 0.1, 0.15), *pink, 1147)
    return shaded_material("cocoa_own", make_image("cocoa_pic", img), clip=True)


def tier(sh, rng, at, n, reach, L, counts, lo, sc, turn):
    """A fan of n branches out and a little up from `at`, long leaves hanging from them; returns the branches."""
    out = []
    for i in range(n):
        a = TAU * i / n + turn + rng.uniform(-0.12, 0.12)
        D = Vector((math.cos(a), math.sin(a), 0))
        mid = at + (D * reach * 0.5 + UP * reach * 0.42) * sc
        tip = at + (D * reach + UP * reach * 0.55) * sc
        stalk(sh, [at, mid, tip], [0.009 * sc, 0.006 * sc, 0.003 * sc], 4, K_BARK, lambda s: 0.7 + 0.3 * s)
        for t, cnt in zip((0.5, 0.78, 1.0), counts):
            p = at.lerp(mid, t * 2) if t <= 0.5 else mid.lerp(tip, (t - 0.5) * 2)
            for j in range(cnt):
                la = a + (j - (cnt - 1) / 2) * 0.9 + rng.uniform(-0.2, 0.2)
                Lj = L * rng.uniform(0.9, 1.08) * sc
                leaf(sh, la, hang(Lj, rng.uniform(0.5, 0.62), rng.uniform(0.62, 0.78)), oblong(Lj * 0.34), 2, 3,
                     K_LEAF, leaf_shade(lo), cup=0.2, flare=0.05, round_tip=0.5, twist=rng.uniform(-0.3, 0.3),
                     phase=rng.uniform(0, 6), base=tuple(p))
        out.append((a, D, mid, tip))
    return out


def pod(sh, at, axis, L, R):
    """A big ridged cocoa pod from its stalk end (at) along axis: plump in its middle, a blunt point."""
    start = len(sh.bm.verts)
    prof = [(R * 0.3, 0.0), (R * 0.72, L * 0.12), (R, L * 0.36), (R * 0.95, L * 0.6), (R * 0.65, L * 0.84),
            (R * 0.2, L * 0.97), (0.0, L)]
    lathe_grid(sh, prof, 10, K_POD, lambda s: 0.7 + 0.3 * s,
               wobble=lambda th, s: (1 + 0.12 * math.cos(5 * th) * math.sin(math.pi * min(1.0, s * 1.1)), 0.0))
    moved(sh, start, at, axis)


def cocoa(stage="ripe"):
    """stage: "ripe" (crop_cocoa), "leafy" (young: a tall thin stem with whorls of drooping leaves) or "bloom"
    (growing: cushions of tiny pink flowers on the trunk)."""
    k.empty_scene()
    rng = random.Random(1141)
    mat = cocoa_material()
    name = staged("crop_cocoa", stage)
    sh = Sheet(name)
    bark = lambda s: 0.66 + 0.34 * s  # noqa: E731

    if stage == "leafy":
        top = Vector((0.0, 0.0, 0.44))
        stalk(sh, [Vector((0, 0, -0.02)), Vector((0.003, 0, 0.2)), top], [0.011, 0.009, 0.005], 5, K_BARK, bark)
        for z, cnt, L, turn in ((0.26, 4, 0.14, 0.3), (0.36, 4, 0.125, 1.1)):
            for j in range(cnt):
                a = TAU * j / cnt + turn + rng.uniform(-0.15, 0.15)
                leaf(sh, a, hang(L, 0.55, 0.7), oblong(L * 0.34), 2, 3, K_LEAF, leaf_shade(0.6), cup=0.2, flare=0.05,
                     round_tip=0.5, twist=rng.uniform(-0.3, 0.3), phase=j, base=(0.0, 0.0, z))
        for j in range(3):
            leaf(sh, TAU * j / 3 + 0.5, [(0.0, 0.0), (0.03, 0.04), (0.06, 0.05), (0.08, 0.02)], oblong(0.03), 2, 3,
                 K_LEAF, leaf_shade(0.66), cup=0.2, round_tip=0.5, phase=j, base=tuple(top))
        finish(name, sh, mat, 2000)
        return

    ripe = stage == "ripe"
    sc = 1.0 if ripe else 0.95
    j1 = Vector((0.0, 0.0, 0.34 * sc))
    j2 = Vector((0.004, 0.0, 0.47 * sc))
    j3 = Vector((0.0, 0.0, 0.57 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.12 * sc)), Vector((0, 0.004, 0.24 * sc)), j1],
          [0.026, 0.023, 0.02, 0.017], 7, K_BARK, bark)
    stalk(sh, [j1, j2, j3], [0.01, 0.007, 0.004], 5, K_BARK, bark)
    low = tier(sh, rng, j1, 5, 0.16, 0.13, (2, 3, 3), 0.58, sc, 0.4)
    tier(sh, rng, j2, 4, 0.11, 0.11, (2, 3, 0), 0.6, sc, 1.0)
    for j in range(5):
        a = TAU * j / 5 + 0.2
        L = 0.1 * sc
        leaf(sh, a, [(0.0, 0.0), (L * 0.3, L * 0.35), (L * 0.6, L * 0.3), (L * 0.8, 0.0)], oblong(L * 0.34), 2, 3,
             K_LEAF, leaf_shade(0.64), cup=0.2, round_tip=0.5, twist=rng.uniform(-0.3, 0.3), phase=j, base=tuple(j3))

    if ripe:
        # big ridged golden-orange pods growing straight from the trunk, on the side the camera sees
        for z, da, out in ((0.12, 0.0, 0.75), (0.2, 1.1, 0.6), (0.21, -1.0, 0.6), (0.29, 0.25, 0.5)):
            a = CAM_A + da
            D = Vector((math.cos(a), math.sin(a), 0))
            axis = (D * out - UP * (1 - out * 0.6)).normalized()
            at = Vector((0.0, 0.0, z)) + D * 0.018
            pod(sh, at, axis, 0.125, 0.043)
    else:
        # cushions of tiny pink flowers on the trunk and the branches' feet
        for i in range(10):
            a = CAM_A + i * 2.39996 * 1.0
            D = Vector((math.cos(a), math.sin(a), 0))
            at = Vector((0.0, 0.0, (0.07 + 0.025 * i) * sc)) + D * 0.026
            for j in range(3):
                n_ = (D * (1.0 - 0.3 * j) + UP * (0.3 + 0.4 * j)).normalized()
                card(sh, (K_FLOWERS, K_FLOWERS2)[(i + j) % 2], at + D * 0.004 * j, n_, 0.085 - 0.01 * j,
                     rng.uniform(0, TAU))
        for a, D, mid, tip in low:
            at = j1.lerp(mid, 0.4) + UP * 0.014
            card(sh, K_FLOWERS, at, (D + UP * 0.6).normalized(), 0.07, rng.uniform(0, TAU))
            card(sh, K_FLOWERS2, at, (D * 0.3 + UP).normalized(), 0.06, rng.uniform(0, TAU))
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    coconut(st)
    papaya(st)
    cocoa(st)
