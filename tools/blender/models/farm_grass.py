"""The farm's grass and long grass, the animals' feed grown on the field (the farm rework's stage 4c:
docs/design/GARDEN_FARM_REWORK_PRD.md, GARDEN_FARM_REWORK_TASKS.md T4c.1). A Model Script: see docs/BLENDER.md. Remade
from farm_ranch.py's grass and farm_ranch2.py's long grass in the field's storybook look (docs/SUNRISE_NATURE_ART.md):
painted blades, the whole tuft softly shaded as one rounded shape (each point by which way the tuft's outside faces
there, lighter on top and on the painted light's side, darker low down and inside).

  crop_grass            ripe: a soft round tuft of many blades (about 0.36 m), fresh green at the foot to pale yellow-
                        green tips, the outer blades arching out and down, the inner ones upright: a dome.
  crop_grass_cut        between its cuts: the same tuft cut short (about 0.08 m), its blades' cut ends pale, a few
                        new pointed shoots coming.
  crop_long_grass       ripe: a taller fountain (about 0.63 m to its seed heads) of long blades arching out, a soft
                        green at the foot to straw-gold higher up (ripe hay, today's colours), and over it nodding
                        feathery golden-tan seed heads on thin stems. (Not the wheat or rice: the heads soft plumes
                        that nod out every way, never upright ears or drooping sprays; the blades a fountain.)
  crop_long_grass_cut   between its cuts: the same straw-gold tuft cut short (about 0.1 m), a few cut stems among it.

Still out of the field's growing stages (a tuft at every stage, drawn smaller while young). No soil (the farm draws one
shared mound under every crop). One material a pair, its name and settings as before (grass_own,
long_grass_own: the game shares a material by name), two-sided, cut out (MASK).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_grass
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import TAU, UP, Sheet, make_image, noise, paint_band, paint_leaf, rgb, shaded_material, smooth  # noqa: E402
from farm_kit import lit  # noqa: E402

opts = k.args()
RIPE_TRIS = {}


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    base = name[:-4] if name.endswith("_cut") else name
    o = k.finish(name, opts, budget=RIPE_TRIS.get(base, budget), smooth_angle=60, keep_origin=True)
    if not name.endswith("_cut"):
        RIPE_TRIS[name] = k.triangles(o)


# ---------------------------------------------------------------------------
# The tuft's soft shade: each point lit as if on the outside of one rounded shape (its middle `mid`, squashed by
# `tall`), darker low down and deep inside

def tuft_shade(p, mid, tall, height, top=1.0, bottom=0.58):
    d = Vector((p.x - mid.x, p.y - mid.y, (p.z - mid.z) / tall))
    n = d.normalized() if d.length > 1e-6 else UP.copy()
    g = lit(n, top, bottom)[0]
    low = 0.74 + 0.26 * min(1.0, max(0.0, p.z / height) / 0.45) ** 0.8  # (the foot in the tuft's own shadow)
    g *= low
    return min(1.0, g)


# ---------------------------------------------------------------------------
# A blade: a flat strip along a curve (foot to tip), narrowing to a point (or cut square: `cut`), a little twisted

def blade(sh, pts, width, rect, shade, twist=0.0, tip=0.08, cut=False):
    """pts: the midrib's points (foot to tip); width: at its foot. The picture's rect: u across, v along."""
    u0, v0, u1, v1 = rect
    n = len(pts)
    rows, uvs, cols = [], [], []
    for j, p in enumerate(pts):
        s = j / (n - 1)
        g = (pts[min(j + 1, n - 1)] - pts[max(j - 1, 0)]).normalized()
        side = g.cross(UP)
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        face = side.cross(g).normalized()
        tw = twist * s
        side = (side * math.cos(tw) + face * math.sin(tw)).normalized()
        w = width * ((1 - 0.3 * s) if cut else max(tip, 1 - s ** 1.4))
        a, b = p - side * (w / 2), p + side * (w / 2)
        rows.append([a, b])
        uvs.append([(u0, v0 + (v1 - v0) * s), (u1, v0 + (v1 - v0) * s)])
        cols.append([(shade(a),) * 3, (shade(b),) * 3])
    sh.grid(rows, uvs, cols)


def arc(foot, D, h, out, droop, segs):
    """A blade's midrib: up from `foot`, leaning out along D by `out` at its tip, its top bending down by `droop`."""
    return [foot + D * (out * (j / segs) ** 1.7) + UP * (h * (j / segs) - droop * (j / segs) ** 2.2)
            for j in range(segs + 1)]


# ---------------------------------------------------------------------------
# Grass

G_BLADE, G_STUB = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)


def grass_material():
    img = np.zeros((256, 256, 4), np.float32)
    # left: the blade (fresh green at its foot to pale yellow-green at its tip, a light midrib, darker edges); right:
    # a cut blade (the same green, its cut end a pale straw line at the top)
    paint_leaf(img, 0, 0, 128, 256, rgb("#4E9A32"), rgb("#DCEFA0"), rgb("#B4DC7C"), rgb("#3E8A2C"), 4101, veins=0,
               rib=0.16, rim_w=0.12, mottle=0.06)
    paint_leaf(img, 128, 0, 128, 236, rgb("#4E9A32"), rgb("#8CC458"), rgb("#9CCC6A"), rgb("#3E8A2C"), 4102, veins=0,
               rib=0.16, rim_w=0.12, mottle=0.06)
    paint_band(img, 128, 236, 128, 20, rgb("#A8C878"), rgb("#D2DCA0"), 4103, mottle=0.04)
    img[:, 128:, 3] = 1.0  # (the cut blade solid to its square end)
    return shaded_material("grass_own", make_image("grass_pic", img), clip=True)


def grass(cut=False):
    k.empty_scene()
    rng = random.Random(4111 if not cut else 4112)
    mat = grass_material()
    name = "crop_grass_cut" if cut else "crop_grass"
    sh = Sheet(name)
    H = 0.36 if not cut else 0.08
    mid = Vector((0, 0, H * 0.3))
    shade = lambda p: tuft_shade(p, mid, 1.1 if not cut else 0.6, H)  # noqa: E731
    if not cut:
        # the blades in rings from the middle out: upright inside, arching out and down at the rim (a dome)
        n = 70
        for i in range(n):
            f = math.sqrt((i + 0.5) / n)  # (0 the middle, 1 the rim)
            a = 2.39996 * i + rng.uniform(-0.25, 0.25)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * (0.075 * f) - UP * 0.006
            h = rng.uniform(0.33, 0.38) * (1.0 - 0.42 * f ** 1.6)
            out = (0.02 + 0.13 * f ** 1.2) * rng.uniform(0.85, 1.15)
            droop = h * (0.03 + 0.3 * f ** 2) * rng.uniform(0.8, 1.2)
            pts = arc(foot, (D + Vector((-D.y, D.x, 0)) * rng.uniform(-0.25, 0.25)).normalized(), h, out, droop, 4)
            blade(sh, pts, rng.uniform(0.02, 0.027), G_BLADE, shade, twist=rng.uniform(-0.5, 0.5))
        finish(name, sh, mat, 600)
        return
    # cut short: stubs with square pale ends, a few new pointed shoots between them
    n = 46
    for i in range(n):
        f = math.sqrt((i + 0.5) / n)
        a = 2.39996 * i + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * (0.06 * f) - UP * 0.006
        h = rng.uniform(0.06, 0.08) * (1.0 - 0.25 * f)
        pts = arc(foot, D, h, 0.012 + 0.04 * f, 0.0, 2)
        blade(sh, pts, rng.uniform(0.012, 0.016), G_STUB, shade, twist=rng.uniform(-0.4, 0.4), cut=True)
    for i in range(12):
        a = TAU * i / 12 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * rng.uniform(0.01, 0.05) - UP * 0.006
        pts = arc(foot, D, rng.uniform(0.07, 0.088), rng.uniform(0.025, 0.05), 0.01, 3)
        blade(sh, pts, rng.uniform(0.013, 0.017), G_BLADE, shade, twist=rng.uniform(-0.4, 0.4))
    finish(name, sh, mat, 600)


# ---------------------------------------------------------------------------
# Long grass

L_BLADE, L_STUB, L_STEM = (0.0, 0.0, 0.375, 1.0), (0.375, 0.0, 0.5, 0.75), (0.375, 0.75, 0.5, 1.0)
L_PLUME = (0.5, 0.0, 1.0, 1.0)


def paint_plume(img, x0, y0, w, h, core, mid, tip, seed):
    """A feathery seed head (u across, v from its foot to its tip): a soft spindle of a core, fine hairs fanning up and
    out from it all round, see-through between them (a fringe), all cut out round its edge."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    shape = np.sin(math.pi * np.clip(v * 0.94 + 0.03, 0, 1) ** 0.75) ** 0.8
    r_core = 0.42 * shape
    r_out = 0.96 * shape
    n = noise((h, w), seed, w * 0.3)
    phase = v * 26 - a * 5 + 0.6 * np.sin(u * 17 + seed)
    hair = smooth(0.42, 0.18, np.abs(phase - np.round(phase)))
    fringe = smooth(r_out, r_out * 0.7, a) * hair
    core_a = smooth(r_core + 0.04, r_core - 0.04, a)
    alpha = np.maximum(core_a, fringe)
    t = np.clip(a / np.maximum(r_out, 1e-3), 0, 1)[..., None]
    col = core[None, None, :] * (1 - t) + mid[None, None, :] * t
    col = col * (1 - smooth(0.5, 1.0, t)) + tip[None, None, :] * smooth(0.5, 1.0, t)
    col = col * (0.93 + 0.12 * n[..., None]) * (0.92 + 0.08 * v[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = np.clip((alpha - 0.5) * 6 + 0.5, 0, 1)


def long_grass_material():
    img = np.zeros((256, 256, 4), np.float32)
    # left: the long blade (a soft green at its foot to straw-gold higher up: ripe hay, as before); middle: the cut
    # blade (the same straw-gold, its cut end pale) and the seed heads' stems; right: the feathery seed head (golden-tan)
    paint_leaf(img, 0, 0, 96, 256, rgb("#6E8E2E"), rgb("#E2D08A"), rgb("#C8C878"), rgb("#7E9A3A"), 4201, veins=0,
               rib=0.16, rim_w=0.12, mottle=0.06)
    paint_leaf(img, 96, 0, 32, 176, rgb("#7A9434"), rgb("#D2C27A"), rgb("#C8C878"), rgb("#7E9A3A"), 4202, veins=0,
               rib=0.16, rim_w=0.12, mottle=0.06)
    paint_band(img, 96, 176, 32, 16, rgb("#E2D49C"), rgb("#F2E6B8"), 4203, mottle=0.04)
    img[0:192, 96:128, 3] = 1.0
    paint_band(img, 96, 192, 32, 64, rgb("#8E9A44"), rgb("#D4C47A"), 4204, mottle=0.05, streaks=0.1)
    paint_plume(img, 128, 0, 128, 256, rgb("#B8964E"), rgb("#D8BC6E"), rgb("#EAD28A"), 4205)
    return shaded_material("long_grass_own", make_image("long_grass_pic", img), clip=True)


def plume(sh, base, D, L, W, shade, rng):
    """A nodding seed head: three crossed cards along a curve from `base`, starting up and bending out along D."""
    segs = 3
    axis = [base + UP * (L * (j / segs)) + D * (L * 0.5 * (j / segs) ** 2) - UP * (L * 0.18 * (j / segs) ** 2)
            for j in range(segs + 1)]
    p0 = rng.uniform(0, math.pi)
    u0, v0, u1, v1 = L_PLUME
    for c in range(3):
        th = p0 + c * math.pi / 3
        rows, uvs, cols = [], [], []
        for j, p in enumerate(axis):
            s = j / segs
            g = (axis[min(j + 1, segs)] - axis[max(j - 1, 0)]).normalized()
            x = (Vector((1, 0, 0)) if abs(g.x) < 0.9 else Vector((0, 1, 0))).cross(g).normalized()
            y = g.cross(x)
            side = x * math.cos(th) + y * math.sin(th)
            a, b = p - side * (W / 2), p + side * (W / 2)
            rows.append([a, b])
            uvs.append([(u0, v0 + (v1 - v0) * s), (u1, v0 + (v1 - v0) * s)])
            cols.append([(shade(a),) * 3, (shade(b),) * 3])
        sh.grid(rows, uvs, cols)
    return axis


def stem(sh, pts, r, shade, rect=L_STEM):
    """A thin three-sided stem along pts."""
    u0, v0, u1, v1 = rect
    n = len(pts)
    rows, uvs, cols = [], [], []
    for j, p in enumerate(pts):
        g = (pts[min(j + 1, n - 1)] - pts[max(j - 1, 0)]).normalized()
        x = (Vector((1, 0, 0)) if abs(g.x) < 0.9 else Vector((0, 1, 0))).cross(g).normalized()
        y = g.cross(x)
        row = [p + (x * math.cos(TAU * i / 3) + y * math.sin(TAU * i / 3)) * r for i in range(4)]
        rows.append(row)
        uvs.append([(u0 + (u1 - u0) * i / 3, v0 + (v1 - v0) * j / (n - 1)) for i in range(4)])
        cols.append([(shade(q),) * 3 for q in row])
    sh.grid(rows, uvs, cols)


def long_grass(cut=False):
    k.empty_scene()
    rng = random.Random(4211 if not cut else 4212)
    mat = long_grass_material()
    name = "crop_long_grass_cut" if cut else "crop_long_grass"
    sh = Sheet(name)
    H = 0.48 if not cut else 0.1
    mid = Vector((0, 0, H * 0.3))
    shade = lambda p: tuft_shade(p, mid, 1.3 if not cut else 0.6, H, top=1.0, bottom=0.55)  # noqa: E731
    if not cut:
        # the blades: a fountain, long and arching out, the rim's bending down
        n = 64
        for i in range(n):
            f = math.sqrt((i + 0.5) / n)
            a = 2.39996 * i + rng.uniform(-0.25, 0.25)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * (0.065 * f) - UP * 0.006
            h = rng.uniform(0.42, 0.5) * (1.0 - 0.42 * f ** 1.4)
            out = (0.03 + 0.15 * f ** 1.1) * rng.uniform(0.85, 1.15)
            droop = h * (0.06 + 0.4 * f ** 2) * rng.uniform(0.8, 1.2)
            pts = arc(foot, (D + Vector((-D.y, D.x, 0)) * rng.uniform(-0.25, 0.25)).normalized(), h, out, droop, 4)
            blade(sh, pts, rng.uniform(0.021, 0.027), L_BLADE, shade, twist=rng.uniform(-0.6, 0.6))
        # the seed heads: nodding feathery plumes on thin stems, over the blades, leaning out every way
        prng = random.Random(4221)
        for i in range(8):
            a = TAU * i / 8 + prng.uniform(-0.25, 0.25)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = D * prng.uniform(0.0, 0.03)
            top = rng.uniform(0.44, 0.5) if i % 2 else rng.uniform(0.38, 0.44)
            lean = prng.uniform(0.07, 0.12)
            base = foot + UP * top + D * lean
            stem(sh, [foot, foot + UP * top * 0.55 + D * lean * 0.25, base], 0.0028, shade)
            plume(sh, base, D, prng.uniform(0.13, 0.15), prng.uniform(0.055, 0.065),
                  lambda p: min(1.0, 0.12 + tuft_shade(p, mid, 1.3, H, top=1.0, bottom=0.7)), prng)
        finish(name, sh, mat, 800)
        return
    # cut short: deeper green stubs with pale cut ends, a few cut stems, a few new shoots
    n = 40
    for i in range(n):
        f = math.sqrt((i + 0.5) / n)
        a = 2.39996 * i + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * (0.06 * f) - UP * 0.006
        h = rng.uniform(0.075, 0.1) * (1.0 - 0.25 * f)
        pts = arc(foot, D, h, 0.012 + 0.04 * f, 0.0, 2)
        blade(sh, pts, rng.uniform(0.012, 0.016), L_STUB, shade, twist=rng.uniform(-0.4, 0.4), cut=True)
    for i in range(4):
        a = TAU * i / 4 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * rng.uniform(0.0, 0.025)
        stem(sh, [foot, foot + UP * 0.05 + D * 0.006, foot + UP * rng.uniform(0.095, 0.105) + D * 0.012], 0.003, shade)
    for i in range(10):
        a = TAU * i / 10 + 0.4 + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = D * rng.uniform(0.01, 0.05) - UP * 0.006
        pts = arc(foot, D, rng.uniform(0.09, 0.105), rng.uniform(0.03, 0.05), 0.012, 3)
        blade(sh, pts, rng.uniform(0.012, 0.016), L_BLADE, shade, twist=rng.uniform(-0.4, 0.4))
    finish(name, sh, mat, 800)


grass()
grass(cut=True)
long_grass()
long_grass(cut=True)
