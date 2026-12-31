"""The farm's vanilla, ginseng and yam, remade with their growing stages (the farm rework's stage 3d: docs/design/
GARDEN_FARM_REWORK_PRD.md R9, GARDEN_FARM_REWORK_TASKS.md T3d.1). A Model Script: see docs/BLENDER.md. Each crop three
models: the ripe one, its "leafy" look (young: stems and leaves, no produce) and its "bloom" look (growing: its flowers or
green buds, never the ripe produce's colour). Grade 7's crops have no soil of their own: the farm draws its shared mound
under them; the foot at the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_11.py's, which built these crops
before). Each crop reads as itself at a plot's picture size (about 30 px), in grey too, beside its look-alikes (the kiwi
on its post and T-bar, the beans' two-pole frame, the strawberries' low rosette, the raspberries' canes, the sweet
potato's low spread):

  crop_vanilla          a thick dark weathered post (about 0.6 m, no bar) with a fleshy vine twining up it and looping
                        over its top and down one side, thick oval leaves along it, and bunches of long glossy
                        golden-brown pods hanging at its front (bigger than life, the brightest part).
  crop_vanilla_leafy    young: the bare post, a young vine twining halfway up it, thick leaves along it.
  crop_vanilla_bloom    growing: the vine grown up and over, clusters of pale yellow-green orchid flowers (no pods).
  crop_ginseng          low (about 0.39 m): one stem holding a parasol whorl of four five-fingered leaves, a stalk
                        rising from its middle to one tight ball of glossy bright red berries over the leaves, a pale
                        forked root lying at the foot's front.
  crop_ginseng_leafy    young: one smaller whorl of three five-fingered leaves on a short stem.
  crop_ginseng_bloom    growing: the full whorl, its stalk holding a small tight cluster of green buds.
  crop_yam              a slim grey cane stake (about 0.47 m) with a heart-leaf vine twining up it, and at its foot
                        three big purple-brown tubers lying out towards the front, one cut to show its violet flesh.
  crop_yam_leafy        young: the stake, the vine low on it, a few heart leaves near the soil.
  crop_yam_bloom        growing: the vine twining to the stake's top, little cream-green flower spikes (no tubers).

Materials (the game keeps "..._own" colours; the same names as farm_crops_11.py's and one picture in every stage):
  vanilla_own   the vanilla's leaves, vine, post, pods and flowers
  ginseng_own   the ginseng's leaves, stems, berries, buds and root
  yam_own       the yam's leaves, vine, stake, tubers, cut face and flowers

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g67_vines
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

# the light the shading is baked from: mostly above, a little from the front and right (the farm's slant)
LIGHT = Vector((0.35, -0.45, 0.82)).normalized()
CAM = Vector((0.55, -0.67, 0)).normalized()  # (the side the farm's camera sees first)
RIGHT = Vector((0.67, 0.55, 0)).normalized()  # (the camera's right)


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def px(x, y, w, h, inset=2):
    """A region of the 512 px picture as a UV rect, a little inside its edges (no bleeding from its neighbours)."""
    return ((x + inset) / 512, (y + inset) / 512, (x + w - inset) / 512, (y + h - inset) / 512)


def leaf_shade(lo, hi=0.92):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def body(sh, prof, sides, rect, start, axis, lo=0.62, seam=None):
    """A round body: (radius, along) points spun round `axis` from `start` (its first point), shaded from its true
    normal towards LIGHT (farm_g34_vines.py's). The picture's rect: u round it, v along it."""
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


def berry(sh, rect, at, r, sides=6, rows=4, lo=0.6):
    prof = [(r * math.sin(math.pi * t), r * (1 - math.cos(math.pi * t))) for t in [i / rows for i in range(rows + 1)]]
    body(sh, prof, sides, rect, Vector(at) - UP * r, UP, lo=lo)


def helix(foot, top, turns, r, n=10, phase=0.0):
    """A vine twining round the line from `foot` to `top`."""
    return [foot.lerp(top, i / n) + Vector((math.cos(phase + TAU * turns * i / n), math.sin(phase + TAU * turns * i / n),
                                            0)) * r for i in range(n + 1)]


def paint_gloss(img, x0, y0, w, h, lo, hi, spec, seed, stripes=(0.3, 0.8), k_=0.7, width=0.07, tip=0.0):
    """A long glossy skin (u round it, v along it): dark to light round it, a bright streak of shine along each side,
    darker towards its tip (by `tip`), fine lines along it."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    across = 0.5 + 0.5 * np.cos(TAU * (u - stripes[0]))
    col = lo[None, None, :] * (1 - across[..., None]) + hi[None, None, :] * across[..., None]
    col = col * (0.92 + 0.14 * n[..., None]) * (0.96 + 0.05 * np.sin(u * TAU * 13)[..., None])
    col = col * (1 - tip * smooth(0.7, 1.0, v)[..., None])
    for cu in stripes:
        du = np.minimum(np.abs(u - cu), 1 - np.abs(u - cu))
        g = smooth(width, 0.0, du) * np.sin(math.pi * np.clip(v, 0, 1)) ** 0.6
        col = col * (1 - k_ * g[..., None]) + spec[None, None, :] * (k_ * g[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Vanilla: a fleshy vine up a thick post, bunches of golden-brown pods

V_LEAF, V_POST, V_VINE = px(0, 0, 256, 512), px(256, 0, 128, 256), px(384, 0, 128, 128)
V_PETAL, V_POD, V_LIP = px(384, 128, 128, 128), px(256, 256, 256, 160), px(256, 416, 256, 96)


def vanilla_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a thick fleshy leaf (a quiet mid green, faint lengthwise veins, a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#30592A"), rgb("#4A7A38"), rgb("#668E4C"), rgb("#386230"), 1113,
               veins=3, vein_slope=0.4, rib=0.04, rim_w=0.04, vein_w=0.008, mottle=0.06)
    # the post: dark weathered wood, grain along it
    paint_band(img, 256, 0, 128, 256, rgb("#3E3024"), rgb("#62503C"), 1114, mottle=0.12, streaks=0.45)
    # the vine: a fleshy green stem
    paint_band(img, 384, 0, 128, 128, rgb("#3C6428"), rgb("#5C8A3A"), 1115, mottle=0.06, streaks=0.1)
    # the orchid's petals: pale yellow-green (never the pods' golden-brown)
    paint_band(img, 384, 128, 128, 128, rgb("#BCCB7C"), rgb("#E6EEB4"), 1117, mottle=0.04, streaks=0.12)
    # the pods: glossy golden-brown, a bright shine along them, darker at their tips
    paint_gloss(img, 256, 256, 256, 160, rgb("#4E2E14"), rgb("#B47A40"), rgb("#FFE6B4"), 1116, tip=0.3, k_=0.85)
    # the orchid's lip: a pale yellow trumpet, a deeper yellow throat
    paint_band(img, 256, 416, 256, 96, rgb("#D6C454"), rgb("#F2ECAE"), 1118, mottle=0.04, power=0.7)
    return shaded_material("vanilla_own", make_image("vanilla_pic", img), clip=True)


def thick_leaf(sh, rng, at, a, L, droop, lo, phase):
    """A thick oblong vanilla leaf with a short point, held out and drooping a little."""
    W = L * 0.44

    def w(s):
        return 0.003 + (W - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.5 * (1.05 - 0.25 * s)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5, L * (0.12 - droop * 0.3)), (L, -L * droop)], w, 2, 3, V_LEAF, leaf_shade(lo),
         cup=0.18, flare=0.05, round_tip=0.3, twist=rng.uniform(-0.35, 0.35), phase=phase, base=tuple(at))


def orchid(sh, rng, at, facing, L):
    """A pale yellow-green vanilla orchid: five narrow petals in a star round a frilled trumpet lip, facing `facing`."""
    start = len(sh.bm.verts)
    a0 = rng.uniform(0, TAU)

    def w(s):
        return 0.002 + (L * 0.36 - 0.002) * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.8
    for j in range(5):
        leaf(sh, a0 + TAU * j / 5, [(0.0, 0.0), (L * 0.5, L * 0.22), (L, L * 0.26)], w, 1, 2, V_PETAL,
             lambda s, a_: 0.84 + 0.16 * s, cup=0.25, round_tip=0.5)
    lathe_grid(sh, [(L * 0.06, -0.002), (L * 0.17, L * 0.22), (L * 0.3, L * 0.45), (L * 0.44, L * 0.52)], 6, V_LIP,
               lambda s: 0.82 + 0.18 * s, wobble=lambda th, s: (1 + 0.16 * s * math.cos(2 * th), 0.0))
    moved(sh, start, at, facing)


def pod_bunch(sh, rng, at, toward, n=5, L=0.17, r=0.0105):
    """A bunch of long glossy pods hanging from `at`, splayed a little round `toward` (a direction)."""
    toward = Vector(toward).normalized()
    side = Vector((-toward.y, toward.x, 0))
    for j in range(n):
        o = (j - (n - 1) / 2) / max(1, (n - 1) / 2)
        top = at + side * o * 0.019 + toward * 0.006
        out = (toward * (0.12 + 0.06 * abs(o)) + side * o * 0.17).normalized()
        Lj = L * rng.uniform(0.88, 1.06) * (1 - 0.08 * abs(o))
        path = []
        for i in range(6):
            t = i / 5
            # (a gentle curve: straight down at first, then out a little)
            path.append(top - UP * Lj * t + out * Lj * (0.08 * t + 0.16 * t * t))
        stalk(sh, path, [r * 0.3, r * 0.85, r, r * 0.96, r * 0.72, r * 0.25], 5, V_POD, lambda s: 0.72 + 0.28 * (1 - s))
        # (its little green stalk end)
        stalk(sh, [at + UP * 0.006, top], [0.0035, 0.003], 3, V_VINE, lambda s: 0.7)


def vanilla(stage="ripe"):
    """stage: "ripe" (crop_vanilla), "leafy" (young: a vine halfway up the bare post) or "bloom" (growing:
    the vine grown up and over, pale orchid clusters)."""
    k.empty_scene()
    rng = random.Random(1111)
    mat = vanilla_material()
    name = staged("crop_vanilla", stage)
    sh = Sheet(name)
    H = 0.56
    # the post: thick weathered wood, a little lean, its top rounded off
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.002, 0.0, H * 0.5)), Vector((0.004, 0.002, H))], [0.029, 0.027, 0.024], 7,
          V_POST, lambda s: 0.68 + 0.32 * s, cap_top=True)
    young = stage == "leafy"
    top_z = 0.3 if young else 0.5
    vine = helix(Vector((0.0, 0.0, -0.01)), Vector((0.003, 0.0, top_z)), 1.5 if young else 2.2, 0.034,
                 n=10 if young else 14, phase=-1.2)
    if not young:
        # over the post's top and looping down its camera-left side
        Ld = -RIGHT * 0.9 + CAM * 0.25
        Ld = Vector((Ld.x, Ld.y, 0)).normalized()
        loop = [vine[-1], Vector((0.0, 0.0, H + 0.03)) - Ld * 0.02, Ld * 0.05 + Vector((0, 0, H + 0.04)),
                Ld * 0.085 + Vector((0, 0, H - 0.0)), Ld * 0.1 + Vector((0, 0, H - 0.08)), Ld * 0.095 + Vector((0, 0, H - 0.16))]
        vine = vine + loop[1:]
    stalk(sh, vine, [0.0065] * (len(vine) - 1) + [0.004], 4, V_VINE, lambda s: 0.75)
    nv = len(vine)
    for i, p in enumerate(vine[1:], 1):
        a = math.atan2(p.y, p.x)
        on_loop = not young and i > nv - 6
        if on_loop:
            a = math.atan2(p.y, p.x) if p.xy.length > 0.02 else math.atan2(-RIGHT.y, -RIGHT.x)
        for s_ in ((-0.7, 0.8) if i % 2 else (0.1,)):
            L = rng.uniform(0.075, 0.088) * (0.9 if young else 1.0)
            thick_leaf(sh, rng, p, a + s_ + rng.uniform(-0.25, 0.25), L, rng.uniform(0.05, 0.25) + (0.2 if on_loop else 0),
                       0.56, i * 3 + int(s_ * 10))
    if young:
        # the shoot's tip reaching up the post
        thick_leaf(sh, rng, vine[-1], 0.6, 0.06, -0.6, 0.62, 99)
        finish(name, sh, mat, 2000)
        return

    # where the pods (or the flowers) hang: three on the post's front, one from the loop's hanging end
    f = CAM
    spots = [(Vector((0.0, 0.0, 0.44)) + (f + RIGHT * 0.5).normalized() * 0.046, (f + RIGHT * 0.6).normalized()),
             (Vector((0.0, 0.0, 0.33)) + (f - RIGHT * 0.5).normalized() * 0.046, (f - RIGHT * 0.5).normalized()),
             (Vector((0.0, 0.0, 0.22)) + (f + RIGHT * 0.2).normalized() * 0.046, (f + RIGHT * 0.2).normalized()),
             (vine[-2] + CAM * 0.012, (CAM - RIGHT * 0.4).normalized())]
    if stage == "ripe":
        for i, (at, d) in enumerate(spots):
            pod_bunch(sh, rng, at, d, n=5 if i != 2 else 4, L=0.17 if i != 3 else 0.15)
    else:
        # pale orchid clusters, turned out to the camera
        for i, (at, d) in enumerate(spots):
            side = Vector((-d.y, d.x, 0))
            for j in range(3):
                o = j - 1
                p = at + side * o * 0.03 - UP * (0.015 + 0.02 * (j % 2)) + d * 0.01
                orchid(sh, rng, p, (d * 0.85 + UP * 0.35 + side * o * 0.3).normalized(), 0.042)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Ginseng: a parasol of five-fingered leaves, one ball of red berries

G_LEAF, G_STEM, G_BUD = px(0, 0, 256, 512), px(256, 0, 128, 128), px(384, 0, 128, 128)
G_ROOT, G_BERRY = px(256, 128, 256, 128), px(256, 256, 256, 256)


def ginseng_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a leaflet (a quiet deep green, paler veins, a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2C582C"), rgb("#48783A"), rgb("#6A9454"), rgb("#346234"), 1123,
               veins=6, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.06)
    # the stems: green with a faint red-brown foot
    paint_band(img, 256, 0, 128, 128, rgb("#5A4A30"), rgb("#5E8A3E"), 1125, mottle=0.06, power=0.5)
    # the buds: pale green, a soft shine
    paint_band(img, 384, 0, 128, 128, rgb("#3E6A2C"), rgb("#668E40"), 1126, mottle=0.06)
    # the root: a pale tan, fine dark rings round it
    paint_band(img, 256, 128, 256, 128, rgb("#9A7C54"), rgb("#BEA478"), 1127, mottle=0.1)
    yy = (np.arange(128, dtype=np.float32) + 0.5) / 128
    ring = smooth(0.06, 0.0, np.abs((yy * 11) % 1.0 - 0.5))[:, None, None]
    reg = img[128:256, 256:512, :3]
    reg[...] = reg * (1 - 0.25 * ring)
    # the berries: a glossy bright red, a shine on two sides
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    u = (xx + 0.5) / 256
    v = (yy + 0.5) / 256
    col = rgb("#C42018")[None, None, :] * (1 - v[..., None]) + rgb("#FF5A40")[None, None, :] * v[..., None]
    col = col * (0.95 + 0.08 * noise((256, 256), 1124, 70)[..., None])
    for cu in (0.3, 0.8):
        du = np.minimum(np.abs(u - cu), 1 - np.abs(u - cu))
        g = smooth(0.26, 0.04, np.sqrt(du ** 2 * 3 + (v - 0.66) ** 2))
        col = col * (1 - 0.85 * g[..., None]) + rgb("#FFE6DA")[None, None, :] * (0.85 * g[..., None])
    img[256:512, 256:512, :3] = np.clip(col, 0, 1)
    img[256:512, 256:512, 3] = 1.0
    return shaded_material("ginseng_own", make_image("ginseng_pic", img), clip=True)


GINSENG_FINGERS = ((0.0, 1.0), (0.55, 0.84), (-0.55, 0.84), (1.15, 0.52), (-1.15, 0.52))


def palmate(sh, rng, hub, a, size, phase):
    """One five-fingered leaf: a stalk out from the hub, five pointed leaflets fanning from its end."""
    D = Vector((math.cos(a), math.sin(a), 0))
    tip = hub + D * 0.055 * size + UP * 0.014 * size
    stalk(sh, [hub, hub.lerp(tip, 0.5) + UP * 0.006 * size, tip], [0.0028, 0.0024, 0.002], 3, G_STEM, lambda s: 0.75)
    for j, (off, lf) in enumerate(GINSENG_FINGERS):
        L = 0.1 * size * lf * rng.uniform(0.94, 1.06)
        W = L * 0.42

        def w(s, W=W):
            return 0.002 + (W - 0.002) * math.sin(math.pi * min(1.0, 0.03 + 0.97 * s ** 0.85)) ** 0.7
        droop = 0.08 + 0.06 * abs(off)
        leaf(sh, a + off, [(0.0, 0.0), (L * 0.5, L * 0.07), (L, -L * droop)], w, 2, 3, G_LEAF, leaf_shade(0.58),
             cup=0.15, flare=0.05, round_tip=0.15, twist=rng.uniform(-0.25, 0.25), phase=phase + j, base=tuple(tip))


def sphere_dirs(n, zmin):
    out = []
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        if z < zmin:
            continue
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    return out


def ginseng(stage="ripe"):
    """stage: "ripe" (crop_ginseng), "leafy" (young: one smaller whorl of three leaves) or "bloom" (growing: the full
    whorl, a green bud cluster on its stalk)."""
    k.empty_scene()
    rng = random.Random(1121)
    mat = ginseng_material()
    name = staged("crop_ginseng", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    hz = 0.13 if young else 0.2
    hub = Vector((0.004, 0.0, hz))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.003, 0.002, hz * 0.5)), hub], [0.0065, 0.0055, 0.0045], 5, G_STEM,
          lambda s: 0.7 + 0.3 * s)
    n = 3 if young else 4
    for i in range(n):
        a = TAU * i / n + 0.35 + rng.uniform(-0.15, 0.15)
        palmate(sh, rng, hub, a, 0.78 if young else 0.95, i * 7)
    if young:
        finish(name, sh, mat, 2000)
        return

    # the stalk rising from the whorl's middle over the leaves
    top = Vector((0.006, -0.006, 0.29 if stage == "ripe" else 0.28))
    stalk(sh, [hub, hub.lerp(top, 0.5) + Vector((0.003, 0.0, 0.0)), top], [0.0034, 0.003, 0.0026], 4, G_STEM,
          lambda s: 0.75 + 0.2 * s)
    if stage == "ripe":
        # one tight ball of glossy bright red berries (bigger than life)
        c = top + UP * 0.033
        for d in sphere_dirs(26, -0.6):
            berry(sh, G_BERRY, c + d * 0.034, 0.0158, sides=6, rows=4, lo=0.62)
        # the pale forked root lying at the foot's front, half out of the soil
        Dr = (CAM * 0.7 - RIGHT * 0.5).normalized()
        Sr = Vector((-Dr.y, Dr.x, 0))
        neck = Vector((0, 0, 0.004)) + Dr * 0.015
        mid = Dr * 0.085 + Vector((0, 0, 0.014))
        stalk(sh, [neck, Dr * 0.045 + Vector((0, 0, 0.012)), mid], [0.012, 0.02, 0.022], 7, G_ROOT, lambda s: 0.7 + 0.25 * s)
        for sgn in (1, -1):
            stalk(sh, [mid, mid + Dr * 0.04 + Sr * sgn * 0.018 + Vector((0, 0, -0.002)),
                       mid + Dr * 0.085 + Sr * sgn * 0.04 + Vector((0, 0, -0.008))], [0.019, 0.012, 0.004], 6, G_ROOT,
                  lambda s: 0.85 - 0.15 * s)
        for sgn in (1, -1):
            stalk(sh, [mid - Dr * 0.02, mid - Dr * 0.01 + Sr * sgn * 0.045 + Vector((0, 0, -0.008))], [0.006, 0.0015], 3,
                  G_ROOT, lambda s: 0.75)
    else:
        # a small tight cluster of green buds
        c = top + UP * 0.016
        for d in sphere_dirs(18, -0.5):
            berry(sh, G_BUD, c + d * 0.015, 0.0075, sides=5, rows=3, lo=0.65)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Yam: a heart-leaf vine up a slim stake, big purple-brown tubers at its foot

Y_LEAF, Y_STAKE, Y_VINE = px(0, 0, 256, 512), px(256, 0, 128, 256), px(384, 0, 128, 128)
Y_FLOWER, Y_TUBER, Y_CUT = px(384, 128, 128, 128), px(256, 256, 256, 192), px(256, 448, 256, 64)


def paint_tuber(img, x0, y0, w, h, seed):
    """The yam's rough skin (u round it, its top at 0.5; v along it): purple-brown, lighter along its top, dark rootlet
    scars and fine rings over it."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    top = smooth(0.32, 0.0, np.abs(u - 0.5))
    col = rgb("#4A2E2C")[None, None, :] * (1 - top[..., None]) + rgb("#8E6460")[None, None, :] * top[..., None]
    col = col * (0.86 + 0.26 * n[..., None])
    ln = smooth(0.04, 0.0, np.abs(((v * 10 + 0.2 * np.sin(u * TAU * 2 + seed)) % 1.0) - 0.5))
    col = col * (1 - 0.2 * ln[..., None])
    rng = np.random.default_rng(seed)
    for _ in range(70):
        cu, cv, r = rng.random(), rng.random(), rng.uniform(0.012, 0.025)
        du = np.minimum(np.abs(u - cu), 1 - np.abs(u - cu))
        d = smooth(r, r * 0.3, np.sqrt(du ** 2 + ((v - cv) * h / w) ** 2))
        col = col * (1 - 0.45 * d[..., None])
    hi = smooth(0.12, 0.0, np.abs(u - 0.5)) * np.sin(math.pi * v) ** 0.7 * 0.35
    col = col * (1 - hi[..., None]) + rgb("#D0ACA0")[None, None, :] * hi[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_flesh(img, x0, y0, w, h, seed):
    """The cut face (u round it, v out from its middle): bright violet flesh, lighter in the middle, a pale ring, a thin
    purple-brown skin at its rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.15)
    col = rgb("#D8A8EC")[None, None, :] * (1 - v[..., None]) + rgb("#9440B4")[None, None, :] * v[..., None]
    col = col * (0.95 + 0.08 * n[..., None])
    ring = smooth(0.06, 0.0, np.abs(v - 0.8))[..., None]
    col = col * (1 - 0.3 * ring) + rgb("#E8D4EE")[None, None, :] * (0.3 * ring)
    rim = smooth(0.88, 0.95, v)[..., None]
    col = col * (1 - rim) + rgb("#5E3442")[None, None, :] * rim
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def yam_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a heart-shaped leaf (a deep glossy green, paler curving veins, a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5A2A"), rgb("#4A7C3A"), rgb("#6C9854"), rgb("#366432"), 1133,
               veins=6, vein_slope=1.1, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.06)
    # the stake: a slim weathered grey-brown cane, its nodes darker
    paint_band(img, 256, 0, 128, 256, rgb("#6E6048"), rgb("#9A8A6A"), 1134, mottle=0.1, streaks=0.3)
    yy = (np.arange(256, dtype=np.float32) + 0.5) / 256
    node = smooth(0.03, 0.0, np.abs((yy * 4) % 1.0 - 0.5))[:, None, None]
    reg = img[0:256, 256:384, :3]
    reg[...] = reg * (1 - 0.35 * node)
    # the vine: green going purple-brown at its foot
    paint_band(img, 384, 0, 128, 128, rgb("#4E3E34"), rgb("#5E7E3A"), 1135, mottle=0.06, power=0.6)
    # the little flower spikes: cream-green (never the tubers' purple)
    paint_band(img, 384, 128, 128, 128, rgb("#AABC78"), rgb("#E2E8BC"), 1136, mottle=0.05)
    paint_tuber(img, 256, 256, 256, 192, 1137)
    paint_flesh(img, 256, 448, 256, 64, 1138)
    return shaded_material("yam_own", make_image("yam_pic", img), clip=True)


def heart_leaf(sh, rng, at, a, L, lo, phase, tint=(1, 1, 1)):
    """A heart-shaped yam leaf: wide at its foot, a long point, held out and drooping at its tip."""
    W = L * 0.78

    def w(s):
        return 0.004 + (W - 0.004) * math.sin(math.pi * min(1.0, 0.22 + 0.78 * s)) ** 0.65 * (1.1 - 0.45 * s)
    leaf(sh, a, [(0.0, 0.0), (L * 0.25, L * 0.22), (L * 0.6, L * 0.14), (L, -L * 0.12)], w, 3, 4, Y_LEAF, leaf_shade(lo),
         cup=0.22, flare=0.15, round_tip=0.25, twist=rng.uniform(-0.35, 0.35), phase=phase, base=tuple(at), tint=tint)


def tuber(sh, a, L, r, cut=False, lift=0.0):
    """A big rough yam lying out from the foot along azimuth `a`, half out of the soil; cut: its far end cut off flat
    to show its violet flesh."""
    D = Vector((math.cos(a), math.sin(a), lift - 0.04)).normalized()
    start = Vector((math.cos(a), math.sin(a), 0)) * 0.028 + Vector((0, 0, r * 0.45))
    # (lumpy: it narrows and swells along its length, fattest towards its far end)
    prof = [(0.0, 0.0), (r * 0.5, L * 0.04), (r * 0.78, L * 0.13), (r * 0.7, L * 0.25), (r * 0.9, L * 0.38),
            (r * 0.82, L * 0.52), (r * 1.05, L * 0.68), (r, L * 0.84)]
    if cut:
        prof += [(r * 0.96, L)]
    else:
        prof += [(r * 0.7, L * 0.95), (0.0, L)]
    end = body(sh, prof, 9, Y_TUBER, start, D, lo=0.6)
    if cut:
        s0 = len(sh.bm.verts)
        R = r * 0.96
        lathe_grid(sh, [(0.0, 0.0), (R * 0.45, 0.0), (R * 0.8, 0.0), (R, 0.0)], 9, Y_CUT, lambda s: 0.98)
        moved(sh, s0, end + D * 0.001, D)


def yam(stage="ripe"):
    """stage: "ripe" (crop_yam), "leafy" (young: the vine low on its stake) or "bloom" (growing: the vine twining up the
    stake, little flower spikes)."""
    k.empty_scene()
    rng = random.Random(1131)
    mat = yam_material()
    name = staged("crop_yam", stage)
    sh = Sheet(name)
    foot, top = Vector((-0.01, 0.03, -0.02)), Vector((0.004, 0.04, 0.455))
    stalk(sh, [foot, foot.lerp(top, 0.5), top], [0.0085, 0.0078, 0.007], 6, Y_STAKE, lambda s: 0.72 + 0.28 * s,
          cap_top=True)
    young = stage == "leafy"
    vt = foot.lerp(top, 0.36 if young else 0.97)
    vine = helix(foot + Vector((0, 0, 0.012)), vt, 1.0 if young else 3.0, 0.014, n=6 if young else 16, phase=0.4)
    stalk(sh, vine, [0.0045] * (len(vine) - 1) + [0.003], 4, Y_VINE, lambda s: 0.75)
    yellow = (1.12, 1.06, 0.78)
    for i, p in enumerate(vine[1:], 1):
        a = math.atan2(p.y - foot.y, p.x - foot.x)
        for s_ in (-0.9, 0.9) if i % 2 else (0.0,):
            L = rng.uniform(0.09, 0.105) * (0.9 if young else 1.0)
            tint = yellow if stage == "ripe" and (i + int(s_ * 3)) % 4 == 0 else (1, 1, 1)
            heart_leaf(sh, rng, p, a + s_ + rng.uniform(-0.3, 0.3), L, 0.56, i * 5 + int(s_ * 10), tint)
    if young:
        # a few heart leaves at the soil round the stake's foot
        for j, a in enumerate((-0.6, 0.6, 1.9, 3.1, 4.4)):
            heart_leaf(sh, rng, foot + Vector((0, 0, 0.025)), a, 0.09, 0.58, 50 + j)
        finish(name, sh, mat, 2000)
        return
    if stage == "ripe":
        # three big purple-brown tubers lying out towards the front (bigger than life), one cut to show its flesh
        tuber(sh, -2.35, 0.19, 0.042)
        tuber(sh, -1.3, 0.21, 0.05)
        tuber(sh, -0.1, 0.2, 0.046, cut=True, lift=0.1)
    else:
        # little cream-green flower spikes hanging from the vine
        for i in (5, 8, 11, 14):
            p = vine[i]
            a = math.atan2(p.y - foot.y, p.x - foot.x)
            D = Vector((math.cos(a), math.sin(a), 0))
            s0 = p + D * 0.01
            tip = s0 + D * 0.03 - UP * 0.06
            stalk(sh, [s0, s0 + D * 0.025 - UP * 0.015, tip], [0.002, 0.0018, 0.0015], 3, Y_VINE, lambda s: 0.75)
            for j in range(5):
                q = s0.lerp(tip, 0.3 + 0.16 * j) + D * 0.006
                berry(sh, Y_FLOWER, q, 0.0055, sides=4, rows=3, lo=0.7)
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    vanilla(st)
    ginseng(st)
    yam(st)
