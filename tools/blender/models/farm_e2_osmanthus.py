"""Mid-Autumn's two osmanthus plants (the farm rework's stage 3e2: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3e", T3e2.1). A Model Script: see docs/BLENDER.md. Each crop in its three looks
(each stage its own outline, only ripe showing the flowers' gold), remade from farm_crops_event.py's osmanthus and moon
palace osmanthus:

  crop_osmanthus          ripe: an upright egg-shaped shrub (about 0.55 m) of narrow dark glossy leaves, rising from a
                          short clump of three stems, dense clusters of tiny golden-orange flowers all over its outside,
                          bigger than life and the brightest part. (Not the mandarins: no bare trunk under a ball, no
                          orange balls; not the tea: taller than wide, a dark glossy egg, not a low light-green dome;
                          not the coffee's tiers, the olives' grey crown on a twisted trunk, the guard berries' or the
                          honey bush's wide low spread.)
  crop_osmanthus_leafy    young: a small upright egg of the dark glossy leaves on its stem clump, about 0.36 m.
  crop_osmanthus_bloom    growing: the full egg with tight little green-tinged bud clusters, no gold.
  crop_moon_palace_osmanthus  ripe (the osmanthus' premium twin: fantastical): a tall slim silver-white trunk (about
                          0.8 m in all), a round crown of silvery lavender leaves (a sparkle on them), golden osmanthus
                          clusters all over it, and over it a cloud with a pale full moon and, in front of it, a little
                          white hall with two tiers of upturned red roofs edged in gold. (Never green; its tall outline
                          and the palace tell it from the osmanthus' egg, the moon cake blossom's moon on a stem.)
  crop_moon_palace_osmanthus_leafy  young: the tall slim silver trunk already, a small lavender crown at its top and a
                          little moon floating over it, about 0.62 m.
  crop_moon_palace_osmanthus_bloom  growing: the full lavender crown with silver-blue bud clusters (never gold), the
                          cloud and the moon over it, no palace yet.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name, settings and picture
in all three looks (osmanthus_own, moon_palace_osmanthus_own: the game shares a material by name), two-sided, its
alpha cut (MASK) as before. No glow picture (as before).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e2_osmanthus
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


def narrow(w):
    """A narrow pointed leaf (an osmanthus'): widest a little below its middle."""
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.8


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def spin(sh, start, angle, about):
    """Turn the verts made since `start` round the upright axis through `about`."""
    sh.bm.verts.ensure_lookup_table()
    m = Matrix.Translation(Vector(about)) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Translation(-Vector(about))
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def egg_dirs(n, top=1.0, bottom=-1.0, turn=0.0):
    """n directions spread evenly (a Fibonacci spiral) over a sphere's band from z = top down to z = bottom."""
    out = []
    for i in range(n):
        z = top - (top - bottom) * (i + 0.5) / n
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996 + turn
        out.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    return out


def on_crown(c, D, R, rz, taper):
    """The point of a crown's surface in direction D: an ellipsoid R wide, rz tall, narrowed toward its top by taper
    (an egg standing on its broad end)."""
    f = R * (1 - taper * D.z)
    return c + Vector((D.x * f, D.y * f, D.z * rz))


def crown(sh, rng, rect, c, R, rz, taper, n, L, w, lo, depth=(0.7, 0.95)):
    """A dense crown of n flat narrow leaves (one strip each: cheap, so many), each from just inside the crown's
    surface, lying along it: pointing out and up, steeper toward the top, drooping a little at the tip; the lower ones
    a little darker (the crown's own shade)."""
    for i, D in enumerate(egg_dirs(n)):
        at = c + (on_crown(c, D, R, rz, taper) - c) * rng.uniform(*depth)
        Lj = L * rng.uniform(0.85, 1.1)
        z = D.z
        e = math.atan2(0.45 + 1.5 * max(z, 0.0) - 0.25 * max(-z, 0.0), 1.0) + rng.uniform(-0.15, 0.15)
        ce, se = math.cos(e), math.sin(e)
        g = 0.84 + 0.16 * (0.5 + 0.5 * z)
        leaf(sh, math.atan2(D.y, D.x) + rng.uniform(-0.35, 0.35),
             [(0.0, 0.0), (Lj * 0.55 * ce, Lj * 0.55 * se), (Lj * ce, Lj * (se - 0.12))], narrow(w), 1, 2, rect,
             shade_leaf(lo), cup=0.0, round_tip=0.2, twist=rng.uniform(-0.5, 0.5), phase=i, base=tuple(at),
             tint=(g, g, g))


def cluster(sh, rng, rect, at, r, sats, shade_lo=0.75):
    """A cluster of tiny flowers (or buds): a lumpy round knot, `sats` smaller knots beside it."""
    ball(sh, rect, at, r, sides=6, rows=3, squash=0.85, shade=lambda s: shade_lo + (1 - shade_lo) * s,
         wobble=lambda th, s: (1 + 0.16 * math.cos(3 * th + r * 400) * math.sin(math.pi * s), 0.0))
    out = Vector((at.x, at.y, 0.0))
    out = out.normalized() if out.length > 1e-6 else Vector((0, -1, 0))
    for j in range(sats):
        a = rng.uniform(0, TAU)
        off = (Vector((math.cos(a), math.sin(a), rng.uniform(-0.6, 0.6))).normalized() + out * 0.6).normalized()
        ball(sh, rect, at + off * r * 1.1, r * 0.62, sides=4, rows=3, shade=lambda s: shade_lo + (1 - shade_lo) * s)


# ---------------------------------------------------------------------------
# Painting

def paint_florets(img, x0, y0, w, h, base, hi, gap, seed, per=6, rows=6, size=0.36):
    """Tiny four-petalled flowers packed close (u round, v along): each a bright cross, a deeper middle, darker gaps."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    th = np.arctan2(fv, fu)
    petal = size * (0.75 + 0.35 * np.abs(np.cos(2 * th)))
    body = smooth(petal + 0.06, petal - 0.04, d)
    n = noise((h, w), seed, w * 0.3)
    col = gap[None, None, :] * (1 - body[..., None]) + (base * (0.9 + 0.2 * n[..., None])) * body[..., None]
    lit = smooth(0.24, 0.05, np.sqrt((fu + 0.05) ** 2 + (fv - 0.06) ** 2)) * body
    col = col * (1 - 0.7 * lit[..., None]) + hi[None, None, :] * (0.7 * lit[..., None])
    eye = smooth(0.07, 0.03, d)
    col = col * (1 - 0.5 * eye[..., None]) + gap[None, None, :] * (0.5 * eye[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_gloss(img, x0, y0, w, h, spec, amount):
    """A leaf's gloss: a soft light streak down one side of its midrib."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    g = smooth(0.16, 0.0, np.abs(u - 0.36)) * smooth(0.1, 0.35, v) * smooth(0.9, 0.6, v) * amount
    blk = img[y0:y0 + h, x0:x0 + w, :3]
    img[y0:y0 + h, x0:x0 + w, :3] = blk * (1 - g[..., None]) + spec[None, None, :] * g[..., None]


def stars(img, x0, y0, w, h, n, seed, colour, r=(0.8, 2.0), keep=None):
    """Tiny bright specks scattered over a block of the picture (kept inside `keep`'s alpha, if given)."""
    rr = random.Random(seed)
    c = np.array(rgb(colour), np.float32)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(n):
        cx, cy, rad = rr.uniform(w * 0.15, w * 0.85), rr.uniform(h * 0.1, h * 0.9), rr.uniform(*r)
        d = smooth(rad, rad * 0.4, np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2))
        img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + c[None, None, :] * d[..., None]


def paint_spots(img, x0, y0, w, h, base, hi, spot, seed, per=6, rows=8, size=0.06):
    """A smooth skin with soft round spots (the moon's seas): u round, v along."""
    paint_band(img, x0, y0, w, h, base, hi, seed, mottle=0.06, streaks=0.0)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = smooth(size, size * 0.3, np.sqrt(fu ** 2 + fv ** 2)) * (0.5 + 0.5 * noise((h, w), seed + 1, w * 0.5))
    img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + spot[None, None, :] * d[..., None]


# ---------------------------------------------------------------------------
# Osmanthus

OS_LEAF, OS_FLOWER, OS_BUD, OS_BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def osmanthus_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the narrow leaf (deep green, a narrow range, a glossy streak); right, top to bottom: the flowers (tiny
    # golden-orange crosses: the brightest), the buds (pale green-tinged knots), the stems (grey-brown)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1C4A2A"), rgb("#2F6A3A"), rgb("#4E8452"), rgb("#24562F"), 7603,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05)
    paint_gloss(img, 0, 0, 256, 512, rgb("#7AAE78"), 0.45)
    paint_florets(img, 256, 256, 256, 256, rgb("#FF9C1E"), rgb("#FFE27A"), rgb("#C86410"), 7604)
    paint_florets(img, 256, 128, 256, 128, rgb("#A4BC62"), rgb("#D8E6A2"), rgb("#5E7A34"), 7606, rows=3, size=0.4)
    paint_band(img, 256, 0, 256, 128, rgb("#4A3A2E"), rgb("#6E5A48"), 7605, mottle=0.1, streaks=0.3)
    return shaded_material("osmanthus_own", make_image("osmanthus_pic", img), clip=True)


def osmanthus(stage="ripe"):
    """stage: "ripe" (crop_osmanthus), "leafy" (crop_osmanthus_leafy: young, a small glossy egg of leaves) or "bloom"
    (crop_osmanthus_bloom: growing, tight green-tinged bud clusters, no gold)."""
    k.empty_scene()
    rng = random.Random(7601)
    mat = osmanthus_material()
    name = staged("crop_osmanthus", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    g = 0.64 if young else 1.0
    c = Vector((0, 0, 0.29 * g + (0.02 if young else 0.0)))
    R, rz, taper = 0.135 * g, 0.2 * g, 0.28
    # the short clump of three stems from the foot, spreading into the crown
    for j in range(3):
        a = TAU * j / 3 + 0.4
        D = Vector((math.cos(a), math.sin(a), 0))
        stalk(sh, [Vector((0, 0, -0.02)) + D * 0.006, D * 0.03 * g + UP * 0.1 * g, D * 0.05 * g + UP * 0.2 * g],
              [0.011 * g + 0.003, 0.008 * g + 0.002, 0.005], 5, OS_BARK, lambda s: 0.6 + 0.35 * s)
    crown(sh, rng, OS_LEAF, c, R, rz, taper, 90 if young else 150, 0.056 * (0.82 if young else 1.0),
          0.026 * (0.85 if young else 1.0), 0.7)
    if young:
        finish(name, sh, mat, budget=1544)
        return
    if stage == "ripe":
        # the flowers: dense golden-orange clusters all over the egg's outside (more on its top and front), bigger
        # than life
        for D in egg_dirs(14, top=0.9, bottom=-0.55, turn=0.5):
            cluster(sh, rng, OS_FLOWER, on_crown(c, D, R, rz, taper) + D * 0.012, 0.023, 2, shade_lo=0.82)
    else:
        # growing: tight little knots of green-tinged buds, smaller, tucked into the leaves
        for D in egg_dirs(16, top=0.9, bottom=-0.55, turn=0.5):
            cluster(sh, rng, OS_BUD, on_crown(c, D, R, rz, taper) + D * 0.002, 0.014, 1, shade_lo=0.72)
    finish(name, sh, mat, budget=1544)


# ---------------------------------------------------------------------------
# The moon palace osmanthus

MP_LEAF, MP_GOLD, MP_BUD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.625, 1.0, 1.0), (0.5, 0.5, 1.0, 0.625)
MP_MOON, MP_ROOF = (0.5, 0.375, 1.0, 0.5), (0.5, 0.25, 1.0, 0.375)
MP_BARK, MP_WALL, MP_CLOUD = (0.5, 0.0, 0.75, 0.25), (0.75, 0.125, 1.0, 0.25), (0.75, 0.0, 1.0, 0.125)


def moon_palace_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the leaf (silvery lavender, a narrow range, a silver gloss and sparkles: never green); right, top to
    # bottom: the gold flowers (the brightest), the buds (silver-blue), the moon (pale, soft seas), the roof (red, a gold
    # edge at its eave), the bark (silver-white), the hall's wall (white, red pillars), the cloud (white to blue)
    paint_leaf(img, 0, 0, 256, 512, rgb("#6C68AC"), rgb("#9692D0"), rgb("#C8C6EE"), rgb("#7E7ABC"), 7803,
               veins=3, vein_slope=0.8, rib=0.06, rim_w=0.05, vein_w=0.01, mottle=0.05)
    paint_gloss(img, 0, 0, 256, 512, rgb("#D8D8F4"), 0.4)
    stars(img, 0, 0, 256, 512, 46, 7808, "#F4F0FF", r=(1.2, 2.6))
    paint_florets(img, 256, 320, 256, 192, rgb("#FFBE22"), rgb("#FFF09A"), rgb("#D08A12"), 7804)
    paint_florets(img, 256, 256, 256, 64, rgb("#7EAEE6"), rgb("#CCE4FF"), rgb("#4A74B4"), 7809, rows=2, size=0.4)
    paint_spots(img, 256, 192, 256, 64, rgb("#9CA4CE"), rgb("#C4CAE8"), rgb("#8088B8"), 7807, per=5, rows=2, size=0.16)
    # the roof: red tiles in rows, a gold band at its eave (v 0 to 0.2)
    paint_band(img, 256, 128, 256, 64, rgb("#A82E26"), rgb("#D24A3C"), 7806, mottle=0.06, streaks=0.35)
    img[128:141, 256:512, :3] = rgb("#F0B830")
    img[137:139, 256:512, :3] = rgb("#FFE48A")
    paint_band(img, 256, 0, 128, 128, rgb("#B8B6CC"), rgb("#F2F0FA"), 7805, mottle=0.08, streaks=0.3)
    paint_band(img, 384, 64, 128, 64, rgb("#EEEAF2"), rgb("#FAF8FF"), 7810, mottle=0.04)
    for x in (384, 412, 470, 498):  # (red pillars at the hall's corners and either side of its door)
        img[64:128, x:x + 10, :3] = rgb("#B83A2E")
    img[64:104, 436:460, :3] = rgb("#8A2A22")  # (the door)
    img[120:128, 384:512, :3] = rgb("#F0B830")
    paint_band(img, 384, 0, 128, 64, rgb("#A6B6E0"), rgb("#E2E8F8"), 7811, mottle=0.05)
    return shaded_material("moon_palace_osmanthus_own", make_image("moon_palace_osmanthus_pic", img), clip=True)


def roof(sh, at, r, h):
    """A hip roof of upturned eaves (a Chinese hall's): square, its corners lifted, its sides curving in to a ridge;
    built with corners on the axes, turned later with the hall."""
    prof = [(r, 0.0), (r * 0.68, h * 0.42), (r * 0.36, h * 0.82), (0.0, h)]
    lathe_grid(sh, prof, 8, MP_ROOF, lambda s: 0.8 + 0.2 * s, at=tuple(at),
               wobble=lambda th, s: ((1.0 if round(th / (math.pi / 4)) % 2 == 0 else 0.74),
                                     (0.014 * r / 0.075 if round(th / (math.pi / 4)) % 2 == 0 else 0.0) * (1 - s) ** 2))


def palace(sh, at):
    """The little moon palace: a white hall (red pillars, a door) under two tiers of red roofs edged in gold, a gold
    top; its front facing -y."""
    start = len(sh.bm.verts)
    lathe_grid(sh, [(0.04, 0.0), (0.04, 0.042)], 4, MP_WALL, lambda s: 0.9 + 0.1 * s, at=tuple(at))
    roof(sh, at + UP * 0.038, 0.078, 0.03)
    lathe_grid(sh, [(0.024, 0.0), (0.024, 0.03)], 4, MP_WALL, lambda s: 0.9 + 0.1 * s, at=tuple(at + UP * 0.058))
    roof(sh, at + UP * 0.084, 0.056, 0.03)
    ball(sh, MP_GOLD, at + UP * 0.12, 0.011, sides=4, rows=3, shade=lambda s: 0.95)
    spin(sh, start, math.pi / 4, at)


def cloud(sh, at, s=1.0):
    """A soft cloud: three flattened puffs in a row, the middle one biggest."""
    for dx, dz, r in ((-0.045, -0.004, 0.034), (0.0, 0.006, 0.046), (0.048, -0.004, 0.032)):
        ball(sh, MP_CLOUD, at + Vector((dx * s, 0.0, dz * s)), r * s, sides=7, rows=3, squash=0.5,
             shade=lambda t: 0.82 + 0.18 * t)


def moon_palace_osmanthus(stage="ripe"):
    """stage: "ripe" (crop_moon_palace_osmanthus), "leafy" (crop_moon_palace_osmanthus_leafy: young, the tall silver
    trunk, a small lavender crown, a little moon over it) or "bloom" (crop_moon_palace_osmanthus_bloom: growing, the
    full crown with silver-blue bud clusters, the cloud and the moon, no palace, no gold)."""
    k.empty_scene()
    rng = random.Random(7801)
    mat = moon_palace_material()
    name = staged("crop_moon_palace_osmanthus", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    # the tall slim silver trunk, a gentle S (as tall young: its outline from the start)
    top = Vector((0, 0, 0.42 if young else 0.34))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.018, 0.0, top.z * 0.36)), Vector((-0.012, 0.01, top.z * 0.7)), top],
          [0.014, 0.012, 0.01, 0.008] if young else [0.017, 0.015, 0.013, 0.011], 6, MP_BARK, lambda s: 0.78 + 0.22 * s)
    if young:
        crown(sh, rng, MP_LEAF, top + UP * 0.03, 0.07, 0.065, 0.1, 60, 0.05, 0.024, 0.78)
        # a little moon already floating over it
        ball(sh, MP_MOON, top + UP * 0.17, 0.036, sides=10, rows=5, shade=lambda s: 0.88 + 0.12 * s)
        finish(name, sh, mat, budget=1492)
        return
    c = top
    R, rz = 0.135, 0.12
    crown(sh, rng, MP_LEAF, c, R, rz, 0.05, 100, 0.058, 0.034, 0.78)
    if stage == "ripe":
        for D in egg_dirs(12, top=0.85, bottom=-0.6, turn=0.3):
            cluster(sh, rng, MP_GOLD, on_crown(c, D, R, rz, 0.05) + D * 0.014, 0.025, 2, shade_lo=0.88)
    else:
        for D in egg_dirs(14, top=0.85, bottom=-0.6, turn=0.3):
            cluster(sh, rng, MP_BUD, on_crown(c, D, R, rz, 0.05) + D * 0.002, 0.014, 1, shade_lo=0.75)
    # over it: a cloud on a slim silver stem, a pale full moon behind, (ripe) the palace in front
    p0 = c + UP * 0.25
    stalk(sh, [c + UP * 0.1, p0 - UP * 0.02], [0.004, 0.003], 4, MP_BARK, lambda s: 0.9)
    cloud(sh, p0, 1.0)
    ball(sh, MP_MOON, p0 + Vector((0, 0.05, 0.085)), 0.072, sides=12, rows=6, shade=lambda s: 0.8 + 0.12 * s)
    if stage == "ripe":
        palace(sh, p0 + Vector((0, -0.035, 0.012)))
    finish(name, sh, mat, budget=1492)


for st in ("ripe", "leafy", "bloom"):
    osmanthus(st)
for st in ("ripe", "leafy", "bloom"):
    moon_palace_osmanthus(st)
