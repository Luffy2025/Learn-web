"""The farm's passion fruit, prickly pears and travel berries, remade with their growing stages (the farm rework's stage
3e3: docs/design/GARDEN_FARM_REWORK_PRD.md R9, GARDEN_FARM_REWORK_TASKS.md T3e3.1). A Model Script: see docs/BLENDER.md.
Each crop three models: the ripe one, its "leafy" look (young: stems and leaves, no flowers or produce) and its "bloom"
look (growing: its flowers, never the ripe produce's colour). Real plants (not fantastical), in Sunrise's painterly look
(docs/SUNRISE_NATURE_ART.md). No soil of their own: the farm draws its shared mound under them; the foot at the soil
(z = 0). Made with crop_kit.py's helpers (as farm_crops_8.py's and travel_berry.py's, which built these crops before).
Each reads as itself at a plot's picture size (about 30 px), in grey too, beside its look-alikes:

  crop_passion_fruit        a vine covering a small wooden fan trellis (about 0.6 m: slats fanning up from one foot, two
                            curved cross slats), deep three-lobed leaves, big round glossy purple fruits hanging in
                            front, one fruit lying halved at the foot showing its golden seedy pulp (the brightest spot).
                            (Not the grape vine, crop_grapes: no tall open two-post frame, no hanging bunches; a fan
                            of leaves on one foot, a few big round fruit, the golden half.)
  crop_passion_fruit_leafy  young: the bare fan trellis, a young vine twining up its middle, a few three-lobed leaves.
  crop_passion_fruit_bloom  growing: the vine over the fan, big white passion flowers with purple-banded crowns (no fruit).
  crop_prickly_pear         a cactus of flat oval green pads growing from each other (about 0.44 m), dotted with pale
                            spines, egg-shaped red-purple fruits along the top pads' rims (bigger than life). (Nothing
                            else on the farm is a cactus: flat pads, fruit on their rims.)
  crop_prickly_pear_leafy   young: one old pad, one grown on it, two small fresh pale-green pads budding on top.
  crop_prickly_pear_bloom   growing: the full pads, yellow cup flowers on green buds along the top pads' rims.
  crop_travel_berry         a small round leafy bush (about 0.2 m tall, 0.37 m wide), glossy oval leaves all round, and
                            bunches of round glossy magenta berries hanging from its rim (bigger than life).
                            (Not the cloudberries, crop_cloudberries: amber berries held up on stalks; not the guard
                            berries, crop_guard_berry: a low wide dome of pearl-white berries; not the blueberries,
                            crop_blueberries: a taller twiggy bush, pale blue berries; not the wishing berries,
                            crop_wishing_berries: an arch of white blossom.)
  crop_travel_berry_leafy   young: a smaller, sparser bush on three short stems.
  crop_travel_berry_bloom   growing: the full bush sprinkled with small white-pink flower clusters, a few green berries.

Materials (the game keeps "..._own" colours; the same names and settings as today's, one picture in every stage):
  passion_fruit_own   the passion fruit's leaves, vine, trellis, fruit, pulp and flowers (cut-out, two-sided)
  prickly_pear_own    the prickly pear's pads, fruit and flowers (opaque, two-sided, as today's)
  travel_berry_own    the travel berry's leaves, stems, berries and flowers (cut-out, two-sided)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e3_climbers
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
U_CAM = (math.atan2(CAM.y, CAM.x) % TAU) / TAU  # (where round the lathes the camera looks: a shine painted there)


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def px(x, y, w, h, inset=2):
    """A region of the 512 px picture as a UV rect, a little inside its edges (no bleeding from its neighbours)."""
    return ((x + inset) / 512, (y + inset) / 512, (x + w - inset) / 512, (y + h - inset) / 512)


def leaf_shade(lo, hi=0.92):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def finish(name, sh, mat, budget, smooth_angle=60):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=smooth_angle, keep_origin=True)


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def light_grey(n, lo):
    g = lo + (1 - lo) * (0.5 + 0.5 * n.dot(LIGHT))
    return (g, g, g)


def body(sh, prof, sides, rect, start, axis, lo=0.62, seam=None, cap=True):
    """A round body: (radius, along) points spun round `axis` from `start` (its first point), shaded from its true
    normal towards LIGHT (farm_g67_vines.py's). The picture's rect: u round it (u = 0 on `seam`), v along it."""
    A = Vector(axis).normalized()
    if seam is None:
        seam = Vector((1, 0, 0)) if abs(A.x) < 0.9 else Vector((0, 1, 0))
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
            row_c.append(light_grey(nrm, lo))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sh.grid(pts, uvs, shades)
    if cap and prof[-1][0] > 0:
        sh.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    if cap and prof[0][0] > 0:
        sh.cap(rows[0][:-1], uvs[0][:-1], shades[0][:-1], flip=True)
    return Vector(start) + A * prof[-1][1]


def ball(sh, rect, at, r, sides=6, rows=3, squash=1.0, lo=0.55):
    """A round berry or fruit centred on `at` (its poles closed), shaded towards LIGHT; u = 0 on +x."""
    prof = [(r * math.sin(math.pi * t), r * squash * (1 - math.cos(math.pi * t))) for t in [i / rows for i in range(rows + 1)]]
    body(sh, prof, sides, rect, Vector(at) - UP * r * squash, UP, lo=lo, seam=Vector((1, 0, 0)))


def pleaf(sh, base, D, N, L, wfun, rect, shade, nu=1, nv=3, droop=0.0, cup=0.0):
    """A leaf in a plane: its midrib along D from `base`, its face towards N, its tip drooping by `droop` (of its
    length) away down; cup lifts its edges towards N. u across it, v along it."""
    D = Vector(D).normalized()
    N = (Vector(N) - D * Vector(N).dot(D)).normalized()
    T = N.cross(D).normalized()
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j in range(nv + 1):
        s = j / nv
        C = Vector(base) + D * (L * s) - UP * (droop * L * s * s)
        row_p, row_uv, row_c = [], [], []
        for i in range(nu + 1):
            t = -1 + 2 * i / nu
            row_p.append(C + T * (wfun(s) * t / 2) + N * (cup * wfun(s) * t * t))
            row_uv.append((u0 + (u1 - u0) * (t + 1) / 2, v0 + (v1 - v0) * s))
            g = shade(s, abs(t))
            row_c.append((g, g, g))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    sh.grid(pts, uvs, shades)


def rot(v, axis, a):
    return Matrix.Rotation(a, 3, Vector(axis)) @ Vector(v)


def interp(v, stops):
    """Colour stops (position, hex) along v (an array): an (…, 3) array."""
    xs = [p for p, _ in stops]
    cs = np.array([rgb(c) for _, c in stops])
    return np.stack([np.interp(v, xs, cs[:, c]) for c in range(3)], axis=-1)


def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.86, 0.68), size=0.16, k_=0.85):
    """A glossy skin (u round it, v up it): dark below, lighter above, one bright highlight where the camera sees it."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    du = np.minimum(np.abs(u - at[0]), 1 - np.abs(u - at[0]))
    g = smooth(size, size * 0.15, np.sqrt(du ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - k_ * g[..., None]) + spec[None, None, :] * (k_ * g[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_spots(img, x0, y0, w, h, base, hi, spot, seed, per=6, rows=8, size=0.06):
    """A smooth skin with small pale dots (a cactus pad's spines): u round, v along."""
    paint_band(img, x0, y0, w, h, base, hi, seed, mottle=0.07, streaks=0.0)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = smooth(size, size * 0.3, np.sqrt(fu ** 2 + fv ** 2))
    reg = img[y0:y0 + h, x0:x0 + w, :3]
    # (each spine a pale dot over a darker areole)
    dark = smooth(size * 2.0, size, np.sqrt(fu ** 2 + fv ** 2)) * (1 - d)
    reg[...] = reg * (1 - 0.25 * dark[..., None])
    reg[...] = reg * (1 - d[..., None]) + spot[None, None, :] * d[..., None]


# ---------------------------------------------------------------------------
# Passion fruit: a vine over a small fan trellis, big purple fruit, one halved

PF_LEAF, PF_WOOD, PF_VINE, PF_PETAL = px(0, 0, 256, 512), px(256, 0, 128, 256), px(384, 0, 128, 128), px(384, 128, 128, 128)
PF_CROWN, PF_PULP, PF_FRUIT = px(256, 256, 128, 128, 1), px(384, 256, 128, 128, 1), px(256, 384, 256, 128)


def paint_crown(img, x0, y0, w, h, seed):
    """The passion flower's crown of filaments (u round it, v out from its middle): a pale green-cream middle, a deep
    purple ring, a white band, violet filaments with pale tips, fine lines out along them."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = interp(v, [(0.0, "#D6E0A0"), (0.14, "#C6D488"), (0.19, "#3C0E52"), (0.4, "#5A1A7A"), (0.46, "#F6F2F6"),
                     (0.58, "#F0ECF4"), (0.63, "#6A3496"), (0.82, "#9468C6"), (0.93, "#F2EAFA"), (1.0, "#F6F0FC")])
    lines = 0.5 + 0.5 * np.sin(u * TAU * 40 + 0.4 * np.sin(v * 9 + seed))
    col = col * (1 - 0.18 * (lines * smooth(0.17, 0.25, v))[..., None])
    col = col * (0.96 + 0.06 * noise((h, w), seed, w * 0.3)[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_pulp(img, x0, y0, w, h, seed):
    """The halved fruit's face (u round it, v out from its middle): golden-orange pulp full of dark seeds, a thick white
    pith ring, the thin purple skin at its rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = interp(v, [(0.0, "#FFC836"), (0.6, "#FFB21E"), (0.68, "#F2A418"), (0.72, "#FAF2DC"), (0.86, "#F4ECD2"),
                     (0.9, "#6A2470"), (1.0, "#46164E")])
    col = col * (0.95 + 0.08 * noise((h, w), seed, w * 0.25)[..., None])
    X, Y = v * np.cos(TAU * u), v * np.sin(TAU * u)
    rng = np.random.default_rng(seed)
    for _ in range(46):
        r = 0.62 * math.sqrt(rng.random())
        a = rng.uniform(0, TAU)
        d = smooth(0.05, 0.025, np.sqrt((X - r * math.cos(a)) ** 2 + (Y - r * math.sin(a)) ** 2))
        col = col * (1 - 0.85 * d[..., None]) + rgb("#2A1A10")[None, None, :] * (0.85 * d[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def passion_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a deep three-lobed leaf's lobe (a quiet mid green, faint veins, a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E5A2A"), rgb("#4A7A38"), rgb("#62904A"), rgb("#34602E"), 1201,
               veins=4, vein_slope=0.7, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    # the trellis: pale weathered wood, grain along it
    paint_band(img, 256, 0, 128, 256, rgb("#7A5C3C"), rgb("#B08C60"), 1202, mottle=0.1, streaks=0.35)
    # the vine: a green stem
    paint_band(img, 384, 0, 128, 128, rgb("#3C6428"), rgb("#5C8A3A"), 1203, mottle=0.06, streaks=0.1)
    # the flower's petals: white, a faint green at their foot
    paint_band(img, 384, 128, 128, 128, rgb("#D4DCC4"), rgb("#FCFCF6"), 1204, mottle=0.03, streaks=0.12, power=0.6)
    paint_crown(img, 256, 256, 128, 128, 1205)
    paint_pulp(img, 384, 256, 128, 128, 1206)
    # the fruit: a glossy deep purple, lighter at its top, a bright shine (and pale freckles)
    paint_shine(img, 256, 384, 256, 128, rgb("#3C1444"), rgb("#9A4AA0"), rgb("#FBE8FB"), 1207, at=(U_CAM, 0.66),
                size=0.2)
    rng = np.random.default_rng(1208)
    reg = img[384:512, 256:512, :3]
    yy, xx = np.mgrid[0:128, 0:256].astype(np.float32)
    for _ in range(60):
        cx, cy = rng.uniform(0, 256), rng.uniform(0, 128)
        d = smooth(2.2, 0.8, np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2))
        reg[...] = reg * (1 - 0.3 * d[..., None]) + rgb("#C890C8")[None, None, :] * (0.3 * d[..., None])
    return shaded_material("passion_fruit_own", make_image("passion_fruit_pic", img), clip=True)


# the trellis' frame: its face turned partly to the camera
PF_N = (Vector((0, -1, 0)).lerp(CAM, 0.45)).normalized()
PF_W = UP.cross(PF_N).normalized()


def tp(x, z, d=0.0):
    """A point on the trellis: x across it, z up it, d out in front of it."""
    return PF_W * x + UP * (z * 0.88) + PF_N * d


def three_lobed(sh, rng, at, D, L, droop=0.1, lo=0.56):
    """A deep three-lobed passion fruit leaf in the trellis' plane, its middle lobe along D (a short stalk first)."""
    D = Vector(D).normalized()
    N = (PF_N + UP * 0.35 + PF_W * rng.uniform(-0.25, 0.25)).normalized()
    foot = Vector(at) + D * L * 0.12 + PF_N * 0.006
    stalk(sh, [Vector(at), foot], [0.0022, 0.0018], 3, PF_VINE, lambda s: 0.75)
    Nn = (N - D * N.dot(D)).normalized()
    for off, lf in ((0.0, 1.0), (0.68, 0.84), (-0.68, 0.84)):
        Dj = rot(D, Nn, off)
        Lj = L * lf * rng.uniform(0.94, 1.06)
        W = Lj * 0.4

        def w(s, W=W):
            return 0.002 + (W - 0.002) * math.sin(math.pi * min(1.0, 0.04 + 0.96 * s ** 0.9)) ** 0.75
        pleaf(sh, foot, Dj, Nn, Lj, w, PF_LEAF, leaf_shade(lo), nu=2, nv=2, droop=droop, cup=0.12)


def passion_flower(sh, rng, at, facing, R):
    """A big passion flower facing `facing`: ten white petals (five petals and five sepals) round a flat crown of
    purple-banded filaments, a pale knob of stamens in its middle."""
    start = len(sh.bm.verts)
    a0 = rng.uniform(0, TAU)

    def w(s):
        return 0.002 + (R * 0.42 - 0.002) * math.sin(math.pi * min(1.0, 0.08 + s * 0.92)) ** 0.7
    for j in range(10):
        a = a0 + TAU * j / 10
        D = Vector((math.cos(a), math.sin(a), 0.12 if j % 2 else 0.05))
        pleaf(sh, Vector((0, 0, 0)), D, UP, R * (0.98 if j % 2 else 1.0), w, PF_PETAL, lambda s, a_: 0.86 + 0.14 * s,
              nu=1, nv=2, droop=-0.08, cup=0.0)
    # the crown: a flat ring of filaments over the petals (the picture's v out from its middle)
    lathe_grid(sh, [(0.0, 0.006), (R * 0.45, 0.0075), (R * 0.86, 0.006)], 10, PF_CROWN,
               lambda s: 0.92 + 0.08 * s, wobble=lambda th, s: (1 + 0.06 * s * math.cos(10 * th), 0.0))
    # the stamens' knob
    lathe_grid(sh, [(R * 0.1, 0.006), (R * 0.14, R * 0.24), (0.0, R * 0.3)], 5, PF_CROWN,
               lambda s: 0.9)
    moved(sh, start, at, facing)


def halved_fruit(sh, at, axis, R):
    """A fruit cut in half lying at the foot, its golden pulp facing `axis`."""
    start = len(sh.bm.verts)
    body(sh, [(0.0, -R), (R * 0.55, -R * 0.84), (R * 0.88, -R * 0.47), (R, 0.0)], 8, PF_FRUIT, Vector((0, 0, 0)), UP,
         lo=0.55, cap=False)
    lathe_grid(sh, [(0.0, 0.0), (R * 0.4, 0.0), (R * 0.72, 0.0), (R, 0.0)], 8, PF_PULP, lambda s: 1.0)
    moved(sh, start, at, axis)


def passion_fruit(stage="ripe"):
    """stage: "ripe" (crop_passion_fruit), "leafy" (young: a young vine up the bare trellis) or "bloom" (growing: the
    vine over the trellis, big white and purple flowers)."""
    k.empty_scene()
    rng = random.Random(1211)
    mat = passion_material()
    name = staged("crop_passion_fruit", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    # the fan trellis: five slats fanning up from one foot, two curved cross slats
    tops = [(-0.185, 0.49), (-0.095, 0.555), (0.0, 0.58), (0.095, 0.555), (0.185, 0.49)]
    for x, z in tops:
        stalk(sh, [tp(x * 0.08, -0.02, -0.004), tp(x * 0.5, z * 0.5), tp(x, z)], [0.0075, 0.007, 0.0062], 4, PF_WOOD,
              lambda s: 0.72 + 0.28 * s)
    for f in (0.55, 0.9):
        pts = [tp(x * f * (1.0 + 0.04 * (1 - abs(x) / 0.185)), z * f + 0.012, 0.004) for x, z in tops]
        stalk(sh, pts, [0.0045] * len(pts), 3, PF_WOOD, lambda s: 0.8)

    # the vine: up the middle, then out over the fan left and right
    if young:
        vines = [[tp(0.01, -0.01, 0.01), tp(0.025, 0.08, 0.012), tp(-0.01, 0.16, 0.012), tp(0.02, 0.24, 0.012),
                  tp(0.0, 0.31, 0.012)]]
    else:
        trunk = [tp(0.01, -0.01, 0.012), tp(0.025, 0.1, 0.014), tp(-0.01, 0.2, 0.014), tp(0.0, 0.27, 0.014)]
        vines = [trunk,
                 [trunk[-1], tp(-0.07, 0.33, 0.016), tp(-0.12, 0.42, 0.016), tp(-0.13, 0.5, 0.016), tp(-0.05, 0.56, 0.016),
                  tp(0.02, 0.6, 0.016)],
                 [trunk[-1], tp(0.07, 0.34, 0.016), tp(0.13, 0.4, 0.016), tp(0.15, 0.49, 0.016), tp(0.09, 0.55, 0.016)],
                 [trunk[-2], tp(-0.09, 0.24, 0.018), tp(-0.15, 0.3, 0.018)]]
    for vine in vines:
        stalk(sh, vine, [0.0048] * (len(vine) - 1) + [0.003], 4, PF_VINE, lambda s: 0.75)
    n = 0
    for vi, vine in enumerate(vines):
        for i in range(1, len(vine)):
            p = vine[i - 1].lerp(vine[i], 0.5)
            go = (vine[i] - vine[i - 1]).normalized()
            side = 1 if (i + vi) % 2 else -1
            D = (rot(go, PF_N, side * rng.uniform(0.8, 1.3)) + UP * 0.2).normalized()
            L = rng.uniform(0.07, 0.082) * (0.85 if young else 1.0)
            three_lobed(sh, rng, p, D, L, droop=rng.uniform(0.05, 0.2))
            n += 1
            if not young and i == len(vine) - 1:
                # (the shoot's tip, leaning out past the slats)
                three_lobed(sh, rng, vine[i], (go + UP * 0.4).normalized(), L * 0.8, droop=0.05)
    if young:
        three_lobed(sh, rng, vines[0][-1], UP + PF_W * 0.2, 0.06, droop=-0.1, lo=0.6)
        # (a curling tendril reaching for the slat)
        tip = vines[0][-1]
        stalk(sh, [tip, tip + tp(0.02, 0.02, 0.0), tip + tp(0.04, 0.025, 0.0), tip + tp(0.045, 0.01, 0.0)],
              [0.0018, 0.0015, 0.0012, 0.0008], 3, PF_VINE, lambda s: 0.75)
        finish(name, sh, mat, 1200)
        return
    if stage == "ripe":
        # big round glossy purple fruits hanging in front (bigger than life), on short green stalks
        for x, z, d in ((-0.11, 0.39, 0.06), (0.1, 0.42, 0.06), (-0.02, 0.33, 0.07), (0.13, 0.27, 0.05),
                        (-0.12, 0.22, 0.05)):
            c = tp(x, z, d)
            stalk(sh, [tp(x * 0.9, z + 0.07, 0.02), c + UP * 0.035], [0.0024, 0.002], 3, PF_VINE, lambda s: 0.72)
            ball(sh, PF_FRUIT, c, 0.04, sides=8, rows=4, squash=1.05, lo=0.5)
        # one halved fruit lying at the foot, its golden pulp up to the camera (the brightest spot)
        halved_fruit(sh, tp(0.07, 0.028, 0.085), (PF_N * 0.55 + UP).normalized(), 0.05)
    else:
        # big white passion flowers with purple-banded crowns, turned out to the camera
        for x, z, d in ((-0.1, 0.4, 0.04), (0.1, 0.44, 0.04), (0.0, 0.29, 0.045), (-0.12, 0.2, 0.035)):
            passion_flower(sh, rng, tp(x, z, d), (PF_N * 0.8 + UP * 0.6 + PF_W * x * 2).normalized(), 0.05)
    finish(name, sh, mat, 1200)


# ---------------------------------------------------------------------------
# Prickly pear: flat oval pads on pads, red-purple fruit on their rims

PP_PAD, PP_FRUIT, PP_NEW = px(0, 0, 256, 512), px(256, 256, 256, 256), px(256, 0, 128, 256)
PP_PETAL, PP_HEART = px(384, 0, 128, 128), px(384, 128, 128, 128)


def prickly_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: an old pad (a quiet grey-green, its areoles darker with a pale spine in each: a narrow range)
    paint_spots(img, 0, 0, 256, 512, rgb("#34623A"), rgb("#4E8448"), rgb("#F2ECCC"), 1303, per=6, rows=10, size=0.07)
    # a young pad (a fresher, lighter green, the spines fewer): the leafy look's new pads and the flowers' buds
    paint_spots(img, 256, 0, 128, 256, rgb("#5E9A4C"), rgb("#86B862"), rgb("#F4F0D4"), 1304, per=4, rows=6, size=0.05)
    # the fruit: a glossy bright red-purple, a shine where the camera sees it, little pale tufts
    paint_shine(img, 256, 256, 256, 256, rgb("#A01848"), rgb("#FF5C8A"), rgb("#FFE4EC"), 1305, at=(U_CAM, 0.62),
                size=0.2, k_=0.7)
    reg = img[256:512, 256:512, :3]
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    rng = np.random.default_rng(1306)
    for _ in range(40):
        cx, cy = rng.uniform(0, 256), rng.uniform(20, 230)
        d = smooth(3.0, 1.0, np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2))
        reg[...] = reg * (1 - 0.45 * d[..., None]) + rgb("#F6D8A0")[None, None, :] * (0.45 * d[..., None])
    # the flower: yellow cup petals, deeper at their foot; its heart pale yellow-green stamens
    paint_band(img, 384, 0, 128, 128, rgb("#E2A824"), rgb("#FFEE7A"), 1307, mottle=0.04, streaks=0.2, power=0.7)
    paint_band(img, 384, 128, 128, 128, rgb("#B8C060"), rgb("#EEE6A0"), 1308, mottle=0.08)
    return shaded_material("prickly_pear_own", make_image("prickly_pear_pic", img), clip=False)


def pad(sh, rect, at, up, side, w, h, lo=0.6, thick=0.24):
    """A flat oval pad standing on `at` along `up`, broad across `side`, thin across the third way; shaded from its
    face's normal towards LIGHT. Returns its top and its (up, side, thin) frame."""
    up = Vector(up).normalized()
    side = (Vector(side) - up * Vector(side).dot(up)).normalized()
    thin = up.cross(side).normalized()
    prof = [(0.0, 0.0), (w * 0.42, h * 0.07), (w * 0.82, h * 0.25), (w, h * 0.5), (w * 0.9, h * 0.74), (w * 0.58, h * 0.92),
            (0.0, h)]
    sides = 8
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(prof):
        s = j / (len(prof) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            c, sn = math.cos(th), math.sin(th)
            row_p.append(at + up * z + side * (r * c) + thin * (r * sn * thick))
            nrm = (side * (c * thick) + thin * sn).normalized()
            g = light_grey(nrm, lo)[0] * (0.86 + 0.14 * min(1.0, s * 2))
            row_c.append((g, g, g))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    sh.grid(pts, uvs, shades)
    return at + up * h, (up, side, thin)


def rim_point(top, frame, w, h, f, sgn):
    """A point on a pad's rim: f from its foot (0) to its top (1), on its side `sgn` (+1, -1), or the top (sgn 0)."""
    up, side, thin = frame
    foot = top - up * h
    if sgn == 0:
        return top, up
    # (the rim's outline: as pad()'s profile, roughly)
    r = w * math.sin(math.pi * min(1.0, 0.12 + f * 0.9)) ** 0.6
    p = foot + up * (h * f) + side * (r * sgn)
    out = (side * sgn * 0.75 + up * (0.4 + 0.6 * f)).normalized()
    return p, out


PP_PADS = (  # (parent, f, sgn, lean (round thin), turn (round up), w, h): each pad on its parent's rim
    (None, 0, 0, 0.0, 0.0, 0.088, 0.19),
    (0, 0.88, 1, -0.36, 0.1, 0.07, 0.155),
    (0, 0.9, -1, 0.4, -0.08, 0.066, 0.145),
    (1, 0.9, 0, 0.05, 0.25, 0.054, 0.11),
    (2, 0.9, 0, -0.05, -0.2, 0.052, 0.105),
    (0, 0.98, 0, 0.05, 1.3, 0.05, 0.1),
)


def prickly_pear(stage="ripe"):
    """stage: "ripe" (crop_prickly_pear), "leafy" (young: an old pad and its first new pads) or "bloom" (growing:
    yellow cup flowers on the top pads' rims)."""
    k.empty_scene()
    rng = random.Random(1311)
    mat = prickly_material()
    name = staged("crop_prickly_pear", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    # the pads' face turned a little to the camera
    face = Vector((0, -1, 0)).lerp(CAM, 0.3).normalized()
    side0 = UP.cross(face).normalized()
    made = []
    for idx, (parent, f, sgn, lean, turn, w, h) in enumerate(PP_PADS):
        if young and idx > 3:
            break
        rect = PP_PAD
        if young and idx >= 2:
            # (two small fresh pads budding on the grown one's rim)
            rect = PP_NEW
            parent, f, sgn = 1, (0.92 if idx == 2 else 0.7), (0 if idx == 2 else 1)
            w, h = w * 0.55, h * 0.5
        if young and idx == 1:
            w, h = w * 0.9, h * 0.9
        if parent is None:
            at, up, side = Vector((0, 0, -0.02)), (UP + side0 * 0.04).normalized(), side0
            if young:
                w, h = w * 0.9, h * 0.85
        else:
            ptop, pframe, pw, ph = made[parent]
            at, out = rim_point(ptop, pframe, pw, ph, f, sgn)
            at = at - out * 0.012
            pup, pside, pthin = pframe
            up = (out + pside * lean + pthin * 0.08 * turn).normalized()
            if sgn == 0:
                up = (pup + pside * lean).normalized()
            side = rot(pside, up, turn * 0.5)
        top, frame = pad(sh, rect, at, up, side, w, h, lo=0.58 if rect == PP_PAD else 0.66)
        made.append((top, frame, w, h))
    if young:
        finish(name, sh, mat, 1200)
        return

    # where the fruit (or the flowers) sit: along the top pads' upper rims, more on the camera's side
    spots = []
    for idx, fs in ((1, ((0.72, 1), (0.92, 1), (1.0, 0), (0.92, -1))), (2, ((0.75, -1), (0.95, -1), (1.0, 0))),
                    (3, ((0.85, 1), (1.0, 0), (0.85, -1))), (4, ((0.85, -1), (1.0, 0))), (5, ((1.0, 0),))):
        top, frame, w, h = made[idx]
        for f, sgn in fs:
            p, out = rim_point(top, frame, w, h, f, sgn)
            spots.append((p, out))
    if stage == "ripe":
        for p, out in spots[:12]:
            # egg-shaped fruit, narrow where it grows from the rim, a dimple on top (bigger than life)
            r, L = 0.019, 0.05
            body(sh, [(0.004, -0.006), (r * 0.8, L * 0.25), (r, L * 0.6), (r * 0.72, L * 0.92), (r * 0.32, L)], 6,
                 PP_FRUIT, p, (out + UP * 0.6).normalized(), lo=0.55, seam=Vector((1, 0, 0)))
    else:
        for p, out in spots[:8]:
            ax = (out * 0.6 + UP).normalized()
            # a green bud (the young fruit) under a yellow cup flower
            bud_top = body(sh, [(0.004, -0.006), (0.012, 0.012), (0.013, 0.026), (0.011, 0.032)], 5, PP_NEW, p, ax,
                           lo=0.62, cap=False)
            s0 = len(sh.bm.verts)
            lathe_grid(sh, [(0.006, -0.002), (0.02, 0.008), (0.031, 0.02), (0.035, 0.028)], 8, PP_PETAL,
                       lambda s: 0.8 + 0.2 * s, wobble=lambda th, s: (1 + 0.14 * s * math.cos(8 * th), 0.005 * s * math.cos(8 * th)))
            lathe_grid(sh, [(0.0, 0.004), (0.012, 0.006)], 6, PP_HEART, lambda s: 0.95)
            moved(sh, s0, bud_top, ax)
    finish(name, sh, mat, 1200)


# ---------------------------------------------------------------------------
# Travel berries: a small round leafy bush, hanging bunches of magenta berries

TB_LEAF, TB_STEM, TB_FLOWER = px(0, 0, 256, 512), px(256, 0, 256, 128), px(256, 128, 128, 128)
TB_GREEN, TB_BERRY = px(384, 128, 128, 128), px(256, 256, 256, 256)


def travel_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a glossy oval leaf (a deep green, its veins a little paler: a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2A5428"), rgb("#467A36"), rgb("#5C8C48"), rgb("#305C2C"), 1403,
               veins=5, vein_slope=0.8, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.06)
    # (a soft glossy sheen along each half)
    reg = img[0:512, 0:256, :3]
    yy, xx = np.mgrid[0:512, 0:256].astype(np.float32)
    sheen = smooth(0.14, 0.0, np.abs(np.abs((xx + 0.5) / 256 - 0.5) - 0.22)) * np.sin(math.pi * (yy + 0.5) / 512) * 0.18
    reg[...] = reg * (1 - sheen[..., None]) + rgb("#8AB070")[None, None, :] * sheen[..., None]
    # the stems: woody brown
    paint_band(img, 256, 0, 256, 128, rgb("#4E3626"), rgb("#7E6044"), 1405, mottle=0.08, streaks=0.2)
    # the flowers: white, blushed pink at their foot (never the berries' magenta)
    paint_band(img, 256, 128, 128, 128, rgb("#E496B6"), rgb("#FFE6F0"), 1406, mottle=0.03, power=0.5)
    # the young berries: a pale glossy green
    paint_shine(img, 384, 128, 128, 128, rgb("#5E8E3A"), rgb("#A8CC70"), rgb("#EEF8D8"), 1407, at=(U_CAM, 0.66))
    # the ripe berries: a bright glossy magenta, a white shine where the camera sees it
    paint_shine(img, 256, 256, 256, 256, rgb("#8C1458"), rgb("#F45EB0"), rgb("#FFEEF8"), 1404, at=(U_CAM, 0.66),
                size=0.2, k_=0.9)
    return shaded_material("travel_berry_own", make_image("travel_berry_pic", img), clip=True)


def dome_dirs(n, zmin, seed_turn=0.0):
    """n directions spread evenly over a dome (z from 1 down to zmin)."""
    out = []
    for i in range(n):
        z = 1 - (1 - zmin) * (i + 0.5) / n
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + seed_turn
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    return out


def small_flower(sh, at, facing, R, a0):
    """A small five-petalled white-pink flower facing `facing`."""
    start = len(sh.bm.verts)

    def w(s):
        return 0.002 + (R * 0.7 - 0.002) * math.sin(math.pi * min(1.0, 0.15 + 0.85 * s)) ** 0.6
    for j in range(5):
        a = a0 + TAU * j / 5
        pleaf(sh, Vector((0, 0, 0)), Vector((math.cos(a), math.sin(a), 0.2)), UP, R, w, TB_FLOWER,
              lambda s, a_: 0.85 + 0.15 * s, nu=1, nv=1)
    moved(sh, start, at, facing)


def travel_berry(stage="ripe"):
    """stage: "ripe" (crop_travel_berry), "leafy" (young: a smaller, sparser bush) or "bloom" (growing: small white-pink
    flower clusters, a few green berries)."""
    k.empty_scene()
    rng = random.Random(1411)
    mat = travel_material()
    name = staged("crop_travel_berry", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    sc = 0.68 if young else 1.0
    c = Vector((0, 0, 0.072 * sc))
    RX, RZ = 0.162 * sc, 0.115 * sc
    # a few short woody stems from the foot, leaning out
    nst = 3 if young else 5
    for i in range(nst):
        a = TAU * i / nst + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        top = c + D * RX * 0.7 + UP * RZ * 0.35
        stalk(sh, [Vector((0, 0, -0.012)), D * 0.02 + UP * 0.04 * sc, top], [0.009 * sc + 0.002, 0.007, 0.004], 4,
              TB_STEM, lambda s: 0.7 + 0.3 * s)
    # glossy oval leaves all round a dome: the top ones lying flatter, the side ones held out and down a little
    nl = 20 if young else 38
    for n, d in enumerate(dome_dirs(nl, -0.15, 0.4)):
        a = math.atan2(d.y, d.x) + rng.uniform(-0.3, 0.3)
        at = c + Vector((d.x * RX * 0.55, d.y * RX * 0.55, d.z * RZ * 0.7))
        L = rng.uniform(0.078, 0.09) * (0.8 if young else 1.0)
        # (the leaf's pitch: the top ones a little up, the side ones arching out and down)
        p = 0.32 * d.z - 0.35 * (1 - d.z)
        ex, ez = math.cos(p), math.sin(p)

        def w(s, L=L):
            return 0.003 + (L * 0.6 - 0.003) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.6
        leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ex, L * (0.5 * ez + 0.1)), (L * ex, L * (ez - 0.02))], w, 2, 3, TB_LEAF,
             leaf_shade(0.56 if d.z < 0.5 else 0.6), cup=0.2, flare=0.06, round_tip=0.85, twist=rng.uniform(-0.35, 0.35),
             phase=n, base=tuple(at))
    if young:
        finish(name, sh, mat, 1264, smooth_angle=70)
        return
    if stage == "ripe":
        # hanging bunches of bright glossy magenta berries round the bush's rim, more on the camera's side (bigger
        # than life)
        ca = math.atan2(CAM.y, CAM.x)
        for j, off in enumerate((-2.6, -1.5, -0.75, 0.0, 0.75, 1.5, 2.6)):
            a = ca + off + rng.uniform(-0.12, 0.12)
            D = Vector((math.cos(a), math.sin(a), 0))
            hang = c + D * (RX * 1.02) + UP * (0.012 if j % 2 else 0.032)
            stalk(sh, [hang - D * 0.04 + UP * 0.02, hang + UP * 0.008], [0.0026, 0.002], 3, TB_STEM, lambda s: 0.8)
            for m, (dx, dz) in enumerate(((-0.017, 0.0), (0.017, 0.0), (0.0, -0.028), (0.0, 0.004))):
                T = Vector((-D.y, D.x, 0))
                p = hang + T * dx + UP * (dz - 0.016) + D * (0.012 if m == 3 else 0.0)
                ball(sh, TB_BERRY, p, 0.0175, sides=6, rows=3, squash=1.0, lo=0.5)
    else:
        # small white-pink flower clusters over the bush, a few green berries among them
        for j, d in enumerate(dome_dirs(9, 0.05, 1.3)):
            at = c + Vector((d.x * RX * 0.95, d.y * RX * 0.95, d.z * RZ * 0.98 + 0.012))
            out = (Vector((d.x, d.y, 0)) * 0.6 + UP).normalized()
            T = Vector((-d.y, d.x, 0)).normalized() if abs(d.z) < 0.99 else Vector((1, 0, 0))
            for m in range(3):
                q = at + T * (0.013 * (m - 1)) + UP * (0.006 if m == 1 else 0.0)
                small_flower(sh, q, (out + T * 0.3 * (m - 1)).normalized(), 0.012, j + m)
            if j % 3 == 0:
                ball(sh, TB_GREEN, at - UP * 0.014 + Vector((d.x, d.y, 0)) * 0.01, 0.0075, sides=5, rows=3, lo=0.6)
    finish(name, sh, mat, 1264, smooth_angle=70)


for st in ("ripe", "leafy", "bloom"):
    passion_fruit(st)
    prickly_pear(st)
    travel_berry(st)
