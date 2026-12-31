"""The farm's grapes and wishing berries, remade with their growing stages (the farm rework's stage 3e1: docs/design/
GARDEN_FARM_REWORK_TASKS.md T3e1.2). A Model Script: see docs/BLENDER.md. Two climbers that crop again, each four models:
the ripe one, its "leafy" look (young: a young vine low on its frame, no flowers or fruit), its "bloom" look (growing:
its flowers, never the ripe produce's colour) and its between-crops model (`_vine`: the full-size vine on its frame,
nothing on it, drawn full size between its crops). No soil of their own: the farm draws its shared mound under them;
the foot at the soil (z = 0). Made with crop_kit.py's helpers (as farm_crops_2.py's grapes and farm_crops_4.py's
wishing berries, which built these crops before).

  crop_grapes                 grapes on a frame (about 1 m: two weathered posts and a crossbar, a wire between): a
                              twisting brown vine trunk up the middle, its arms along the crossbar, broad five-lobed
                              leaves, curly tendrils; four big hanging cone-shaped bunches of round rich deep purple
                              grapes, a soft dusty highlight and a lighter rim on each (they stand out).
  crop_grapes_leafy           young: the frame with a thin young vine low on it, up to the wire, an arm along it, a few
                              small leaves and a tendril curled round the wire.
  crop_grapes_bloom           growing: the full vine with loose branched sprays of tiny pale yellow-green flower buds
                              hanging all along its arms (never purple).
  crop_grapes_vine            between its crops: the full vine on its frame, its leaves and tendrils, nothing hanging.
  crop_wishing_berries        a precious plant (bought with golden beans): a vine on a little willow arch (about 0.75 m),
                              its leaves five-pointed stars shading from teal at the foot to lilac at the points with
                              silver veins, silver spiral tendrils; clusters of plump silver-white five-pointed star
                              berries (the brightest part, a star shimmer that glows softly at night) and little four-
                              pointed sparkles floating among them (they glow too).
  crop_wishing_berries_leafy  young: the arch with a short young vine low on one side, a few small star leaves and one
                              silver spiral tendril (its magic shows already: the star leaves' teal-lilac, the spiral).
  crop_wishing_berries_bloom  growing: the full vine with sprays of violet-pink star flowers, aqua eyes (never white or
                              silver; they don't glow).
  crop_wishing_berries_vine   between its crops: the full vine on its arch, its star leaves and spirals, nothing on it.

Look-alikes: the grapes aren't the passion fruit's small frame (sheet 2's travel crop: no bunches, a round fruit) nor
the beans' cane wigwam. The wishing berries aren't the blueberries (a round low bush of round dusky blue berries) nor
the travel berries (a bush with big round pink berries) nor the guard berries (a low dark dome of pearl-white round
berries): theirs is a vine on an arch, its berries silver-white stars, its leaves teal-lilac stars; never gold (gold
means a golden crop); nor the grapes (violet bunches on a square frame).

Materials (the game keeps "..._own" colours; the same names, settings and pictures in every stage):
  grape_own           the grapes' frame, wire, vine, leaves, tendrils, flower buds and bunches (grape_pic)
  wishing_berry_own   the wishing berries' arch, vine, leaves, spirals, flowers, berries and sparkles (wishing_berry_pic;
                      its glow picture wishing_berry_glow lights only the berries and sparkles: the ripe look's alone)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e1_vines
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()

def inset(*rects, px=2):
    """A picture's cells pulled in by a few pixels, so no neighbour's colour (or glow) bleeds in at their edges."""
    d = px / 512
    return [(u0 + d, v0 + d, u1 - d, v1 - d) for u0, v0, u1, v1 in rects]


STAGES = {"ripe": "", "leafy": "_leafy", "bloom": "_bloom", "between": "_vine"}


def staged(model, stage):
    return model + STAGES[stage]


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def card_leaf(sh, rng, rect, a, at, L, el, lo, hi=0.92, droop=0.1, cup=0.18, nu=2, nv=3):
    """A square painted leaf (palmate: the picture's shape, see-through outside it) from `at` towards azimuth a at
    elevation el; its shading in a narrow range (lo to hi)."""
    ce, se = math.cos(el), math.sin(el)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ce, L * (0.5 * se + 0.03)), (L * ce, L * (se - droop))], lambda s: L, nu, nv,
         rect, lambda s, q: (lo + (hi - lo) * min(1.0, s / 0.7)) * (1 - 0.05 * q), cup=cup, flare=0.08, round_tip=0.0,
         twist=rng.uniform(-0.35, 0.35), phase=rng.uniform(0, 6), base=tuple(at))


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (see-through outside its picture) at c, facing n."""
    n = Vector(n).normalized()
    a = (Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))).cross(n).normalized()
    b = n.cross(a)
    a, b = a * math.cos(spin) + b * math.sin(spin), b * math.cos(spin) - a * math.sin(spin)
    h = size / 2
    u0, v0, u1, v1 = rect
    c = Vector(c)
    pts = [[c - a * h - b * h, c + a * h - b * h], [c - a * h + b * h, c + a * h + b * h]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    g = (shade, shade, shade)
    sh.grid(pts, uvs, [[g, g], [g, g]])


def star(sh, rect, c, n, r, depth, spin=0.0, inner=0.46, shade=(1.0, 0.8)):
    """A plump five-pointed star (a berry) at c, its faces towards n and away: a ring of ten points round it (five
    tips, five notches), a raised middle each side; 20 triangles. The picture's rect laid flat over each face."""
    n = Vector(n).normalized()
    a = (Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))).cross(n).normalized()
    b = n.cross(a)
    c = Vector(c)
    u0, v0, u1, v1 = rect
    bm, uvl, coll = sh.bm, sh.uv, sh.col
    ring, ruv = [], []
    for i in range(10):
        th = spin + math.pi * i / 5
        rr = r if i % 2 == 0 else r * inner
        x, y = math.cos(th) * rr, math.sin(th) * rr
        ring.append(bm.verts.new(c + a * x + b * y))
        ruv.append((u0 + (u1 - u0) * (0.5 + 0.5 * x / r), v0 + (v1 - v0) * (0.5 + 0.5 * y / r)))
    for side, g in ((1, shade[0]), (-1, shade[1])):
        mid = bm.verts.new(c + n * depth * side)
        muv = (u0 + (u1 - u0) * 0.5, v0 + (v1 - v0) * 0.5)
        for i in range(10):
            j = (i + 1) % 10
            vs, uvs = ([ring[i], ring[j], mid], [ruv[i], ruv[j], muv]) if side > 0 else \
                ([ring[j], ring[i], mid], [ruv[j], ruv[i], muv])
            f = bm.faces.new(vs)
            for loop, uv, q in zip(f.loops, uvs, (0.88, 0.88, 1.0)):
                loop[uvl].uv = uv
                loop[coll] = (g * q, g * q, g * q, 1.0)


def spiral(at, axis, r0, turns, length, n=9, phase=0.0):
    """A tendril's curl: a helix along `axis` from `at`, its radius shrinking to a tight tip."""
    axis = Vector(axis).normalized()
    a = (Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))).cross(axis).normalized()
    b = axis.cross(a)
    out = []
    for i in range(n + 1):
        t = i / n
        th = phase + TAU * turns * t
        r = r0 * (1 - 0.75 * t) * min(1.0, t * 4 + 0.15)
        out.append(Vector(at) + axis * length * t + (a * math.cos(th) + b * math.sin(th)) * r)
    return out


# ---------------------------------------------------------------------------
# Painters

def paint_palmate(img, x0, y0, w, h, lobes, inner, sharp, base, tip, vein, rim, seed, c=(0.5, 0.3), R=0.66,
                  serr=0.0, vein_w=0.012, grad=0.9):
    """A palmate leaf on a see-through card: lobes (angle from up, length of R, half-width) radiating from c;
    sharp < 1 rounded lobes, > 1 pointed ones; serr: a toothed edge. Shades from base (at c) to tip (the edge),
    veins from c to each lobe's point, a darker rim."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w - c[0]
    v = (yy + 0.5) / h - c[1]
    r = np.sqrt(u * u + v * v) + 1e-6
    th = np.arctan2(u, v)
    edge = np.full_like(r, inner * R)
    veins = np.zeros_like(r)
    for a, L, hw in lobes:
        d = np.abs((th - a + math.pi) % TAU - math.pi)
        t = np.clip(d / hw, 0, 1)
        edge = np.maximum(edge, inner * R + (L * R - inner * R) * np.clip(np.cos(t * math.pi / 2), 0, 1) ** sharp)
        perp = r * np.sin(np.minimum(d, math.pi / 2))
        along = r * np.cos(np.minimum(d, math.pi / 2))
        vw = vein_w * (1.2 - along / (L * R))
        veins = np.maximum(veins, smooth(vw, vw * 0.3, perp) * (along < L * R * 0.92) * (d < math.pi / 2))
    if serr:
        edge = edge * (1 - serr * np.abs(np.sin(th * 18)))
    alpha = np.clip((edge - r) / 0.008, 0, 1)
    f = np.clip(r / edge, 0, 1)
    n = noise((h, w), seed, w * 0.4)
    col = base[None, None, :] * (1 - f[..., None] ** grad) + tip[None, None, :] * (f[..., None] ** grad)
    col = col * (0.93 + 0.14 * n[..., None])
    rm = smooth(0.84, 0.97, f)
    col = col * (1 - 0.7 * rm[..., None]) + rim[None, None, :] * (0.7 * rm[..., None])
    vl = veins * smooth(0.97, 0.75, f)
    col = col * (1 - 0.75 * vl[..., None]) + vein[None, None, :] * (0.75 * vl[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_packed(img, x0, y0, w, h, gap, body_c, lit, seed, per=9, rows=10, size=0.5, hi_at=(-0.13, 0.15), rim=None):
    """Round things packed close (grapes), each lit on its upper side (u round, v up); rim: a lighter colour round
    each one's edge (so a dark bunch still stands out against the leaves)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    body = smooth(size, size - 0.12, d)
    col = gap[None, None, :] * (1 - body[..., None]) + (body_c * (0.88 + 0.24 * n[..., None])) * body[..., None]
    if rim is not None:
        rr = smooth(size - 0.2, size - 0.08, d) * smooth(size + 0.02, size - 0.08, d)
        col = col * (1 - 0.55 * rr[..., None]) + rim[None, None, :] * (0.55 * rr[..., None])
    hi = smooth(0.24, 0.04, np.sqrt((fu + hi_at[0]) ** 2 + (fv - hi_at[1]) ** 2)) * body
    col = col * (1 - 0.7 * hi[..., None]) + lit[None, None, :] * (0.7 * hi[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_star_flowers(img, x0, y0, w, h, spots, petal_out, petal_in, eye, seed):
    """Five-pointed star flowers on a see-through card: spots (cx, cy, R, turn) in the cell's 0..1 square."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)
    n = noise((h, w), seed, w * 0.3)
    for cx, cy, R, turn in spots:
        dx = (xx + 0.5) / w - cx
        dy = (yy + 0.5) / h - cy
        r = np.sqrt(dx ** 2 + dy ** 2) / R
        th = np.arctan2(dy, dx) + turn
        edge = 0.38 + 0.62 * np.abs(np.cos(2.5 * th)) ** 1.6
        inside = r < edge
        t = np.clip(r / edge, 0, 1)
        c = petal_in[None, None, :] * (1 - t[..., None]) + petal_out[None, None, :] * t[..., None]
        c = c * (0.93 + 0.12 * n[..., None])
        e = smooth(0.26, 0.15, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_spray(img, x0, y0, w, h, stem, buds, seed):
    """A loose branched flower spray on a see-through card, its foot at the top middle (it hangs): a stem, side
    branches shorter towards its tip, tiny buds in puffs along them (buds: their colours, mixed)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = 1 - (yy + 0.5) / h  # (0 at the top: the foot)
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)

    def line(p, q, r, c):
        nonlocal col, alpha
        dx, dy = q[0] - p[0], q[1] - p[1]
        t = np.clip(((u - p[0]) * dx + (v - p[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        m = np.sqrt((u - p[0] - t * dx) ** 2 + (v - p[1] - t * dy) ** 2) < r
        col = np.where(m[..., None], c[None, None, :], col)
        alpha = np.maximum(alpha, m.astype(np.float32))

    line((0.5, 0.0), (0.5, 0.92), 0.02, stem)
    dots = []
    for j in range(6):
        y = 0.12 + 0.13 * j
        side = 1 if j % 2 else -1
        reach = 0.4 * (1 - 0.75 * (y - 0.12) / 0.7)
        end = (0.5 + side * reach, y + 0.1)
        line((0.5, y), end, 0.014, stem)
        for t in np.linspace(0.3, 1.0, 4):
            dots.append((0.5 + side * reach * t, y + 0.1 * t))
    for y in np.linspace(0.2, 0.95, 6):
        dots.append((0.5, y))
    for cx, cy in dots:
        for _ in range(3):
            ox, oy = rng.uniform(-0.04, 0.04), rng.uniform(-0.04, 0.04)
            r = rng.uniform(0.026, 0.04)
            c = buds[rng.integers(len(buds))]
            dd = np.sqrt((u - cx - ox) ** 2 + (v - cy - oy) ** 2)
            m = dd < r
            col = np.where(m[..., None], c[None, None, :] * (0.8 + 0.25 * np.clip(1 - dd / r, 0, 1))[..., None], col)
            alpha = np.maximum(alpha, m.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def hanging_card(sh, rect, foot, size, turn, shade=0.95):
    """A square picture card hanging from `foot` (the picture's top there), turned by `turn` round the upright:
    two crossed at right angles read as a hanging spray from every side."""
    side = Vector((math.cos(turn), math.sin(turn), 0))
    h = size / 2
    u0, v0, u1, v1 = rect
    foot = Vector(foot)
    pts = [[foot - side * h - UP * size, foot + side * h - UP * size], [foot - side * h, foot + side * h]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    g = (shade, shade, shade)
    sh.grid(pts, uvs, [[g, g], [g, g]])


# ---------------------------------------------------------------------------
# Grapes on a frame

GR_LEAF, GR_BUNCH, GR_SPRAY, GR_SPRAY2, GR_WOOD, GR_GREEN, GR_BARK, GR_WIRE = inset(
    (0.0, 0.0, 0.5, 0.5), (0.5, 0.5, 1.0, 1.0), (0.0, 0.5, 0.25, 0.75), (0.25, 0.5, 0.5, 0.75),
    (0.5, 96 / 512, 1.0, 0.5), (0.5, 64 / 512, 1.0, 96 / 512), (0.5, 16 / 512, 1.0, 64 / 512), (0.5, 0.0, 1.0, 16 / 512))


def grape_material():
    img = np.zeros((512, 512, 4), np.float32)
    # bottom left: a broad five-lobed grape leaf, toothed (a mid-deep green in a narrow range, paler veins)
    lobes = [(0.0, 1.0, 0.62), (0.95, 0.86, 0.55), (-0.95, 0.86, 0.55), (1.9, 0.6, 0.5), (-1.9, 0.6, 0.5)]
    paint_palmate(img, 0, 0, 256, 256, lobes, 0.5, 0.55, rgb("#264E22"), rgb("#42723A"), rgb("#7AA45A"),
                  rgb("#1E3E1C"), 235, c=(0.5, 0.3), R=0.66, serr=0.035)
    # left middle: the flower sprays, tiny pale yellow-green buds in puffs on branched green stems (never purple)
    buds = [rgb("#E2E68E"), rgb("#CED66A"), rgb("#F2F0B4"), rgb("#BCC85C")]
    paint_spray(img, 0, 256, 128, 128, rgb("#6E8A3E"), buds, 241)
    paint_spray(img, 128, 256, 128, 128, rgb("#6E8A3E"), buds, 243)
    # top right: the grapes, round and rich deep purple (today's), a soft dusty highlight on each, a lighter rim
    paint_packed(img, 256, 256, 256, 256, rgb("#24102F"), rgb("#5E2E84"), rgb("#C2B0E0"), 236, per=8, rows=9,
                 size=0.52, rim=rgb("#9A72C4"))
    # right: the frame's weathered posts, a green tendril, the vine's bark, the wire
    paint_band(img, 256, 96, 256, 160, rgb("#5E4E3C"), rgb("#8A785E"), 237, mottle=0.08, streaks=0.18, power=0.6)
    paint_band(img, 256, 64, 256, 32, rgb("#5C7E34"), rgb("#7EA048"), 242, mottle=0.06)
    paint_band(img, 256, 16, 256, 48, rgb("#4A3626"), rgb("#7E6046"), 238, mottle=0.12, streaks=0.3)
    paint_band(img, 256, 0, 256, 16, rgb("#6E7276"), rgb("#9EA2A6"), 239, mottle=0.02)
    return shaded_material("grape_own", make_image("grape_pic", img), clip=True)


def grapes(stage="ripe"):
    """stage: "ripe" (crop_grapes), "leafy" (young: a young vine low on the frame), "bloom" (growing: green flower
    sprays) or "between" (crop_grapes_vine: the full vine, nothing hanging, between its crops)."""
    k.empty_scene()
    rng = random.Random(233)
    mat = grape_material()
    name = staged("crop_grapes", stage)
    sh = Sheet(name)
    H, X = 0.98, 0.27
    bark = lambda s: 0.66 + 0.34 * s  # noqa: E731
    # the frame: two posts, a crossbar on top, a wire between them lower down
    for x in (-X, X):
        stalk(sh, [(x, 0.0, -0.02), (x, 0.0, H * 0.5), (x, 0.0, H + 0.02)], [0.018, 0.017, 0.016], 4, GR_WOOD,
              lambda s: 0.75 + 0.25 * s, cap_top=True)
    stalk(sh, [(-X - 0.05, 0.0, H - 0.01), (X + 0.05, 0.0, H - 0.01)], [0.014, 0.014], 4, GR_WOOD, lambda s: 0.9,
          cap_top=True)
    WZ = H * 0.58
    stalk(sh, [(-X, 0.0, WZ), (X, 0.0, WZ)], [0.003, 0.003], 3, GR_WIRE, lambda s: 0.9)
    if stage == "leafy":
        # a thin young vine up to the wire, one arm along it, a few small leaves, a tendril curled round the wire
        trunk = [Vector((0.015, 0.01, -0.02)), Vector((-0.01, 0.0, 0.15)), Vector((0.012, -0.005, 0.32)),
                 Vector((0.0, 0.0, WZ + 0.01))]
        stalk(sh, trunk, [0.011, 0.009, 0.007, 0.006], 5, GR_BARK, bark)
        arm = [trunk[-1], Vector((0.08, 0.0, WZ + 0.012)), Vector((0.17, 0.0, WZ + 0.004))]
        stalk(sh, arm, [0.006, 0.005, 0.004], 4, GR_GREEN, lambda s: 0.85)
        tip = [trunk[-1], Vector((-0.02, 0.0, WZ + 0.08)), Vector((-0.01, 0.01, WZ + 0.14))]
        stalk(sh, tip, [0.005, 0.004, 0.003], 4, GR_GREEN, lambda s: 0.85)
        for i, (at, a, L, el) in enumerate([(trunk[1].lerp(trunk[2], 0.6), 1.5, 0.1, 0.25),
                                            (trunk[2].lerp(trunk[3], 0.5), 4.7, 0.11, 0.3),
                                            (arm[1], 1.7, 0.12, 0.35), (arm[2], 4.5, 0.11, 0.3),
                                            (tip[1], 1.3, 0.1, 0.5), (tip[2], 4.9, 0.09, 0.7),
                                            (trunk[3], 4.2, 0.1, 0.4)]):
            card_leaf(sh, rng, GR_LEAF, a + rng.uniform(-0.2, 0.2), at, L, el, 0.72, droop=0.12)
        curl = spiral(Vector((-0.12, 0.0, WZ)), (-1, 0, 0), 0.012, 2.5, 0.06, n=8)
        stalk(sh, [arm[0].lerp(Vector((-0.1, 0.0, WZ + 0.01)), 0.5)] + curl, [0.0025] * (len(curl) + 1), 3,
              GR_GREEN, lambda s: 0.85)
        finish(name, sh, mat, 1472)
        return
    # the vine: a twisting trunk up the middle, its two arms along the crossbar
    trunk = [Vector((0.02, 0.02, -0.02)), Vector((-0.02, 0.0, 0.2)), Vector((0.025, -0.01, 0.42)),
             Vector((-0.015, 0.01, 0.65)), Vector((0.01, 0.0, H - 0.06))]
    stalk(sh, trunk, [0.024, 0.02, 0.017, 0.014, 0.012], 6, GR_BARK, lambda s: 0.62 + 0.38 * s)
    arms = []
    for sgn in (-1, 1):
        arm = [trunk[-1], Vector((sgn * 0.12, 0.0, H - 0.035)), Vector((sgn * 0.24, 0.005, H - 0.03)),
               Vector((sgn * (X + 0.04), 0.0, H - 0.04))]
        stalk(sh, arm, [0.012, 0.01, 0.008, 0.006], 5, GR_BARK, bark)
        arms.append(arm)
    # the leaves: along the arms and the top, facing out to the front and back, a few down the trunk
    spots = [(-0.25, 0.97, 4.8, 0.35), (-0.13, 1.0, 1.4, 0.45), (0.02, 0.99, 4.6, 0.5), (0.15, 1.0, 1.7, 0.4),
             (0.27, 0.96, 4.4, 0.35), (-0.27, 0.95, 1.9, 0.3), (0.06, 1.0, 1.2, 0.6), (-0.08, 0.98, 4.9, 0.55),
             (0.22, 0.97, 1.5, 0.3), (-0.2, 0.96, 4.3, 0.3), (0.0, 0.62, 4.5, 0.25), (-0.02, 0.43, 1.3, 0.25),
             (0.01, 0.78, 1.6, 0.3)]
    for i, (x, z, a, el) in enumerate(spots):
        at = Vector((x, 0.0, z))
        card_leaf(sh, rng, GR_LEAF, a + rng.uniform(-0.25, 0.25), at, rng.uniform(0.13, 0.155), el, 0.7, droop=0.14)
    # curly tendrils hanging from the arms
    for j, x in enumerate((-0.31, 0.3)):
        curl = spiral(Vector((x, 0.0, H - 0.05)), (0.15 * (1 if x < 0 else -1), 0.1, -1), 0.014, 2.5, 0.12, n=8,
                      phase=j)
        stalk(sh, curl, [0.0025] * len(curl), 3, GR_GREEN, lambda s: 0.85)
    if stage == "ripe":
        # four big cone-shaped bunches hanging from the arms on short stems (bigger than life), a few loose grapes
        for i, (x, y, z0, L) in enumerate([(-0.19, -0.05, 0.9, 0.24), (-0.06, 0.05, 0.92, 0.21),
                                           (0.07, -0.05, 0.91, 0.25), (0.2, 0.04, 0.9, 0.21)]):
            top = Vector((x, y, z0))
            stalk(sh, [Vector((x * 0.9, 0.0, H - 0.04)), top + Vector((0, 0, 0.02))], [0.005, 0.004], 4, GR_BARK,
                  lambda s: 0.8)
            prof = [(0.0, 0.0), (0.03, 0.012)] + [(0.072 * (1 - t) ** 0.75 + 0.012, -L * t) for t in
                                                 (0.08, 0.28, 0.5, 0.7, 0.88)] + [(0.0, -L)]
            lathe_grid(sh, [(r, top.z + zz) for r, zz in prof][::-1], 10, GR_BUNCH, lambda s: 0.78 + 0.22 * s,
                       at=(x, y, 0),
                       wobble=lambda th, s, p=rng.uniform(0, TAU): (1 + 0.13 * math.sin(5 * th + p) *
                                                                    math.sin(math.pi * s) + 0.06 * math.sin(11 * s),
                                                                    0.0))
            for j in range(2):
                a = math.pi * j + i
                g = top + Vector((0.03 * math.cos(a), 0.03 * math.sin(a), -L * (0.8 + 0.08 * j)))
                ball(sh, GR_BUNCH, g, 0.018, sides=6, rows=3, shade=lambda s: 0.72 + 0.28 * s)
        finish(name, sh, mat, 1472)
    elif stage == "bloom":
        # loose sprays of pale yellow-green flower buds hanging from the arms (crossed cards; never purple)
        for i, (x, y, L) in enumerate([(-0.25, -0.04, 0.17), (-0.17, 0.05, 0.19), (-0.09, -0.05, 0.17),
                                       (-0.01, 0.05, 0.19), (0.07, -0.05, 0.17), (0.15, 0.05, 0.19),
                                       (0.23, -0.04, 0.17), (0.29, 0.04, 0.16), (-0.04, -0.01, 0.15),
                                       (0.11, 0.0, 0.15), (-0.2, 0.0, 0.14), (0.2, 0.0, 0.14)]):
            foot = Vector((x, y, H - 0.05 - 0.015 * (i % 2)))
            turn = rng.uniform(0, math.pi)
            hanging_card(sh, GR_SPRAY if i % 2 else GR_SPRAY2, foot, L, turn)
            hanging_card(sh, GR_SPRAY2 if i % 2 else GR_SPRAY, foot, L * 0.92, turn + math.pi / 2)
        finish(name, sh, mat, 1472)
    else:
        finish(name, sh, mat, 1472)


# ---------------------------------------------------------------------------
# Wishing berries on a willow arch

WB_LEAF, WB_FLOWERS, WB_FLOWERS2, WB_SPARK, WB_SILVER, WB_BERRY, WB_WILLOW, WB_BARK = inset(
    (0.0, 0.0, 0.5, 0.5), (0.0, 0.5, 0.25, 0.75), (0.25, 0.5, 0.5, 0.75), (0.0, 0.75, 0.25, 1.0),
    (0.25, 0.75, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 96 / 512, 1.0, 0.5), (0.5, 0.0, 1.0, 96 / 512), px=3)


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day (farm_crops_4.py's)."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


def paint_star_skin(img, glow, x0, y0, w, h, seed):
    """The berries' skin: silver-white with a soft lilac shade and little four-pointed glints (and the glow picture:
    the glints and a faint sheen)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.1)
    hi, lo = rgb("#FFFFFF"), rgb("#BEB8E4")
    col = hi * (1 - 0.65 * v[..., None]) + lo * (0.65 * v[..., None])
    col = col * (0.95 + 0.06 * n[..., None])
    rng = random.Random(seed)
    glint = np.zeros((h, w), np.float32)
    for _ in range(26):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(6, 12)
        dx, dy = np.abs(xx - cx), np.abs(yy - cy)
        glint = np.maximum(glint, np.maximum(smooth(1.8, 0.0, dy) * smooth(r, 0.0, dx),
                                             smooth(1.8, 0.0, dx) * smooth(r, 0.0, dy)))
    col = col * (1 - glint[..., None]) + rgb("#FFFDF4")[None, None, :] * glint[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#E8ECFF")[None, None, :] * (0.25 + 0.75 * glint[..., None])


def paint_sparkle(img, glow, x0, y0, w, h):
    """A four-pointed sparkle on a see-through card, white at its heart to pale lilac at its points (it glows)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = np.abs((xx + 0.5) / w - 0.5) * 2
    dy = np.abs((yy + 0.5) / h - 0.5) * 2
    shape = np.sqrt(dx) + np.sqrt(dy)  # (an astroid: four long thin points)
    inside = (shape < 1.0).astype(np.float32)
    t = np.clip(shape, 0, 1)[..., None]
    col = rgb("#FFFFFF")[None, None, :] * (1 - t) + rgb("#D2C4FF")[None, None, :] * t
    img[y0:y0 + h, x0:x0 + w, :3] = col
    img[y0:y0 + h, x0:x0 + w, 3] = inside
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#F0F0FF")[None, None, :] * (1 - 0.5 * t) * inside[..., None]


def wishing_material():
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # bottom left: a five-pointed star leaf, teal at its foot to lilac at its points, silver veins (narrow range)
    lobes = [(0.0, 1.0, 0.7), (1.26, 0.92, 0.7), (-1.26, 0.92, 0.7), (2.51, 0.78, 0.66), (-2.51, 0.78, 0.66)]
    paint_palmate(img, 0, 0, 256, 256, lobes, 0.36, 1.3, rgb("#1C6A68"), rgb("#7A62B2"), rgb("#B4F0E8"),
                  rgb("#2A3E62"), 463, c=(0.5, 0.47), R=0.5, vein_w=0.014, grad=1.8)
    # the flower sprays: violet-pink star flowers with aqua eyes (never white or silver; no glow)
    pf = (rgb("#C060D8"), rgb("#F0A0E8"), rgb("#4CC4D0"))
    paint_star_flowers(img, 0, 256, 128, 128, [(0.3, 0.32, 0.22, 0.1), (0.7, 0.34, 0.2, 0.9), (0.5, 0.7, 0.24, 0.4)],
                       *pf, 467)
    paint_star_flowers(img, 128, 256, 128, 128, [(0.5, 0.5, 0.24, 0.2), (0.22, 0.22, 0.17, 0.7),
                                                  (0.8, 0.26, 0.17, 1.1), (0.26, 0.8, 0.16, 1.9),
                                                  (0.76, 0.78, 0.17, 2.5)], *pf, 468)
    paint_sparkle(img, glow, 0, 384, 128, 128)
    # (the spiral tendrils: silver, a lilac sheen; never lit)
    paint_band(img, 128, 384, 128, 128, rgb("#8E90B4"), rgb("#D6DAEE"), 469, mottle=0.04)
    paint_star_skin(img, glow, 256, 256, 256, 256, 464)
    # right: the willow arch (soft grey-brown), the vine's bark (a dark plum brown)
    paint_band(img, 256, 96, 256, 160, rgb("#7A6C56"), rgb("#A89878"), 465, mottle=0.08, streaks=0.25, power=0.6)
    paint_band(img, 256, 0, 256, 96, rgb("#3E3040"), rgb("#6E5A6C"), 466, mottle=0.1, streaks=0.3)
    mat = shaded_material("wishing_berry_own", make_image("wishing_berry_pic", img), clip=True)
    glowing(mat, make_image("wishing_berry_glow", glow), 0.5)
    return mat


def wishing_berries(stage="ripe"):
    """stage: "ripe" (crop_wishing_berries), "leafy" (young: a short vine low on the arch), "bloom" (growing: violet-
    pink star flowers) or "between" (crop_wishing_berries_vine: the full vine, nothing on it, between its crops)."""
    k.empty_scene()
    rng = random.Random(461)
    mat = wishing_material()
    name = staged("crop_wishing_berries", stage)
    sh = Sheet(name)
    H, X = 0.72, 0.24
    # the willow arch: two bent rods, crossing at the top
    for sgn in (-1, 1):
        arch = [Vector((sgn * X, 0.0, -0.02)), Vector((sgn * X * 1.02, 0.0, H * 0.5)), Vector((sgn * X * 0.75, 0.0, H * 0.88)),
                Vector((0.0, 0.0, H)), Vector((-sgn * X * 0.35, 0.0, H * 0.96))]
        stalk(sh, arch, [0.011, 0.01, 0.009, 0.008, 0.006], 5, WB_WILLOW, lambda s: 0.75 + 0.25 * s)
    silver = lambda s: 0.9  # noqa: E731
    if stage == "leafy":
        vine = [Vector((X * 0.9, 0.03, -0.02)), Vector((X * 1.08, 0.025, 0.12)), Vector((X * 1.04, 0.0, 0.26)),
                Vector((X * 0.98, -0.01, 0.36))]
        stalk(sh, vine, [0.009, 0.008, 0.006, 0.004], 5, WB_BARK, lambda s: 0.7 + 0.3 * s)
        for i, (at, a, L, el) in enumerate([(vine[1], 1.3, 0.09, 0.3), (vine[1].lerp(vine[2], 0.6), 4.6, 0.1, 0.35),
                                            (vine[2], 1.7, 0.1, 0.4), (vine[3], 4.4, 0.09, 0.6),
                                            (vine[3], 2.6, 0.08, 0.8)]):
            card_leaf(sh, rng, WB_LEAF, a + rng.uniform(-0.2, 0.2), at, L, el, 0.74, droop=0.1)
        curl = spiral(vine[3], (-0.3, 0.1, 1), 0.02, 2.5, 0.1, n=9)
        stalk(sh, curl, [0.003] * len(curl), 3, WB_SILVER, silver)
        finish(name, sh, mat, 1174)
        return
    # the vine twining up one side and over the top
    vine = [Vector((X * 0.9, 0.03, -0.02)), Vector((X * 1.08, 0.02, 0.18)), Vector((X * 1.02, 0.0, 0.4)),
            Vector((X * 0.8, -0.01, 0.62)), Vector((X * 0.2, 0.01, H - 0.01)), Vector((-X * 0.5, 0.0, H * 0.9)),
            Vector((-X * 0.95, 0.01, 0.5))]
    stalk(sh, vine, [0.014, 0.012, 0.01, 0.009, 0.008, 0.007, 0.006], 5, WB_BARK, lambda s: 0.65 + 0.35 * s)
    # the star leaves in pairs along it, facing out to the front and back
    spots = [(vine[1], 1.2), (vine[2], 4.6), (vine[2], 1.4), (vine[3], 4.8), (vine[3], 1.7), (vine[4], 1.6),
             (vine[4], 4.4), (vine[5], 1.3), (vine[5], 4.7), (vine[6], 1.5), (vine[6], 4.5),
             (vine[4].lerp(vine[5], 0.5), 1.4)]
    for i, (at, a) in enumerate(spots):
        a += 0.5 * (at.x / X) * (1 if math.sin(a) > 0 else -1)  # (the side leaves turned in, over the arch)
        card_leaf(sh, rng, WB_LEAF, a + rng.uniform(-0.2, 0.2), at, rng.uniform(0.125, 0.14), 0.5, 0.74, droop=0.12)
    # silver spiral tendrils curling out from the vine
    for j, (at, ax) in enumerate(((vine[3], (0.6, 0.2, 0.5)), (vine[5], (-0.5, -0.2, 0.6)))):
        curl = spiral(at, ax, 0.022, 2.5, 0.11, n=9, phase=j)
        stalk(sh, curl, [0.003] * len(curl), 3, WB_SILVER, silver)
    mids = [vine[2].lerp(vine[3], 0.5), vine[3].lerp(vine[4], 0.6), vine[4].lerp(vine[5], 0.2), vine[5],
            vine[5].lerp(vine[6], 0.6), vine[3].lerp(vine[4], 0.15)]
    if stage == "ripe":
        # clusters of plump silver-white five-pointed star berries hanging on short stems (bigger than life)
        for i, at in enumerate(mids):
            top = Vector(at) + Vector((0.0, (0.045 if i % 2 else -0.045), -0.025))
            stalk(sh, [Vector(at), top], [0.003, 0.0025], 3, WB_BARK, lambda s: 0.8)
            m = 5 if i % 2 else 4
            for j in range(m):
                a = TAU * j / m + i
                off = Vector((0.05 * math.cos(a), 0.05 * math.sin(a), -0.045 - 0.03 * (j % 2)))
                face = (off + Vector((0, 0, 0.03))).normalized()
                star(sh, WB_BERRY, top + off, face, 0.054, 0.022, spin=rng.uniform(0, TAU), shade=(1.0, 0.92))
        # little four-pointed sparkles floating among them
        for i, at in enumerate(mids + [vine[3].lerp(vine[4], 0.2)]):
            side = 1 if i % 2 else -1
            c = Vector(at) + Vector((rng.uniform(-0.05, 0.05), side * 0.09, rng.uniform(0.0, 0.06)))
            card(sh, WB_SPARK, c, (0.3 * side, side, 0.4), 0.07, rng.uniform(0, 1), shade=1.0)
    elif stage == "bloom":
        # sprays of violet-pink star flowers (crossed cards: a spray from every side)
        # (standing out along the whole vine, up its sides too: the berries hang under its top instead)
        for i, t in enumerate((0.1, 0.19, 0.28, 0.37, 0.47, 0.57, 0.67, 0.78, 0.9)):
            q = t * (len(vine) - 1)
            at = vine[int(q)].lerp(vine[min(int(q) + 1, len(vine) - 1)], q - int(q))
            side = 1 if i % 2 else -1
            out = Vector((at.x, 0.0, max(0.0, at.z - 0.45))).normalized() if abs(at.x) > 0.05 or at.z > 0.5 else UP
            c = at + out * 0.05 + Vector((0.0, side * 0.03, 0.0))
            rect = WB_FLOWERS if i % 2 else WB_FLOWERS2
            card(sh, rect, c, (0.2, side, 0.5), 0.13, rng.uniform(0, TAU))
            card(sh, WB_FLOWERS2 if i % 2 else WB_FLOWERS, c + Vector((0, 0, -0.01)), (1, 0.3 * side, 0.2), 0.115,
                 rng.uniform(0, TAU))
    finish(name, sh, mat, 1174)


for st in ("ripe", "leafy", "bloom", "between"):
    grapes(st)
    wishing_berries(st)
