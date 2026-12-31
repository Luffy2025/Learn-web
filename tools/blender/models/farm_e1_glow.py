"""The farm's two glowing special plants, the lantern tree and the honey bush, remade with their growing stages (the farm
rework's stage 3e1, T3e1.2: docs/design/GARDEN_FARM_REWORK_TASKS.md). A Model Script: see docs/BLENDER.md. Each crop
four models: the ripe one, its "leafy" look (young: leaves, no flowers or produce), its "bloom" look (growing: never the
produce's colour) and its "_bare" model (between its crops: the plant alone, full size, without its produce). Special
plants stay fantastical (unreal colours, magical shapes) from the start; only ripe shows the produce. No soil of their
own: the farm draws its shared mound under them; the foot at the soil (z = 0). Made with crop_kit.py's helpers (as
farm_crops_5.py's lantern tree and farm_honey_bush.py's honey bush, which built them before).

  crop_lantern_tree        a little chandelier tree (about 0.77 m tall, 0.64 m across): a slim dark trunk forking into
                           five arms that arch out and bow down like lamp-posts' crooks, a full round crown of teal
                           heart-shaped leaves on each arch (a mass far off, the crooks showing in the gaps) and a top
                           crown with a tall finial rolled into a fiddlehead curl; a big warm gold-orange five-ribbed
                           lantern with a pale glowing band hanging clear below each crook and three smaller ones under
                           the front arms (the brightest part, in greyscale too; they glow, World makes them glow more
                           at night: draw.js). Told apart from every little tree on the farm by its outline: crowns on
                           arches round a curled finial, lanterns hanging under them (not peaches' vase, cherries'
                           lollipop, mango's and avocado's umbrellas, pomegranate's spiky shrub, figs' low spread,
                           macadamia's pyramid, lychee's dome, starfruit's weeping bell, coffee's tiers, olives' grey
                           puffs, cherry blossom's pink cloud, mandarins' tall ball, moon cake blossom's lollipop under
                           a moon).
  crop_lantern_tree_leafy  young: a little dark stem, three arms each ending in a small leaf cluster with a teal
                           fiddlehead unrolling above it, a cluster and a curl on top (the curls already; nothing lit).
  crop_lantern_tree_bloom  growing: the chandelier and its crowns with pale mint closed buds hanging where the lanterns
                           will be (a faint cool glow, never orange, far dimmer than the lanterns).
  crop_lantern_tree_bare   between crops: the chandelier and its full crowns alone, no lanterns (nothing lit).
  crop_honey_bush          a round soft dome of plump indigo-violet leaves with golden veins and pale lilac rims (about
                           0.45 m tall, 0.5 m across: knee high, SIZES.md), on dark plum stems; out of its top three
                           curled golden tendrils each holding a big glowing honey drop in a six-petalled gold cup;
                           round its edge, the outer stems bow and hang little six-sided honeycomb lanterns, a drop of
                           honey under each; gold motes float round it (the gold the brightest part, glowing softly).
                           Its bees are World's own (draw.js: they circle 0.22 to 0.34 m out, 0.32 to 0.44 m up), never
                           part of the model: its size and top kept as before so they still fit.
  crop_honey_bush_leafy    young: a low wide rosette of the same indigo leaves on seven short stems, three tall
                           violet stems out of its middle each rolled into a fiddlehead curl (no gold, nothing lit).
  crop_honey_bush_bloom    growing: the full dome starred with pale lilac-white six-petalled flowers at every stem's
                           tip, and three tall plum tendrils each holding a closed violet bud (never gold).
  crop_honey_bush_bare     between crops: the same leaves, small violet buds tipped with gold instead of the honey.

Materials (each crop's four looks share it, with today's name and settings: two-sided, cut-out; its colour picture and
its glow picture packed alike, from one paint function):
  lantern_tree_own   leaves, bark, buds, lanterns (glow: the lanterns, and the buds faintly; the rest black)
  honey_bush_own     leaves, bark, buds, flowers, comb, honey, gold (glow: the comb, honey and gold; the rest black)

Origin: the middle of the foot, the soil's level at z = 0. No collision (docs/COLLISION.md: crops have none).

Build them:  tools\\blender\\make-model.ps1 farm_e1_glow
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, glow_gutter, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=1.0):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def heartw(w):
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)


def plump(w):
    """A round storybook leaf: a short stalk, then a wide soft oval, round at its end."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.08 + s * 0.92)) ** 0.55


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at))


def leaf_at(sh, rng, rect, a, at, L, el, shape, shade, droop=0.0, cup=0.2, nv=2, twist=0.5, phase=0.0):
    """A leaf from `at` towards azimuth a at elevation el (radians), its tip dropping by droop (of its length)."""
    ce, se = math.cos(el), math.sin(el)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ce, L * (0.5 * se + 0.04)), (L * ce, L * (se - droop))], shape, 2, nv, rect,
         shade, cup=cup, flare=0.1, round_tip=0.7, twist=rng.uniform(-twist, twist), phase=phase, base=tuple(at))


def curl(sh, base, D, size, turns, rect, r0, n=11, sides=4, shade=None):
    """A fiddlehead: from `base` it rises, then rolls over outward (along D) into a tightening spiral."""
    D = Vector(D)
    c = Vector(base) + D * size
    pts, radii = [], []
    for j in range(n):
        t = j / (n - 1)
        th = t * turns * TAU
        rho = size * (1 - 0.72 * t)
        pts.append(c + (D * -math.cos(th) + UP * math.sin(th)) * rho)
        radii.append(r0 * (1 - 0.55 * t))
    stalk(sh, pts, radii, sides, rect, shade or (lambda s: 0.75 + 0.25 * s))


# ---------------------------------------------------------------------------
# The lantern tree

LT_LEAF, LT_BARK, LT_BUD, LT_HUSK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.25), (0.5, 0.25, 1.0, 0.4375), \
    (0.5, 0.4375, 1.0, 1.0)
LT_STEM = (0.18, 0.25, 0.22, 0.6)  # (a strip of the leaf's teal, off its midrib: the curls' colour)


def paint_husk(img, glow, x0, y0, w, h, seed):
    """A lantern fruit's papery husk: orange, darker toward its ribs (u round: five), fine veins between, a paler tip
    (and the glow picture: its warm light)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    rib = np.abs(np.sin(u * math.pi * 5))
    n = noise((h, w), seed, w * 0.15)
    veins = smooth(0.06, 0.0, np.abs(np.sin(u * math.pi * 25 + 2.0 * np.sin(v * 9))) * 0.5)
    lo, hi = rgb("#FF8A30"), rgb("#FFC462")
    col = lo[None, None, :] * (1 - rib[..., None]) + hi[None, None, :] * rib[..., None]
    col = col * (0.95 + 0.07 * n[..., None]) * (1 - 0.12 * veins[..., None])
    band = smooth(0.16, 0.04, np.abs(v - 0.5))  # (a pale glowing band round the lantern's widest part)
    col = col * (1 - 0.7 * band[..., None]) + rgb("#FFF6DE")[None, None, :] * (0.7 * band[..., None])
    col = col * (1 - 0.25 * v[..., None]) + rgb("#FFF0D4")[None, None, :] * (0.35 * v[..., None] ** 3)
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFA448")[None, None, :] * (0.45 + 0.35 * rib[..., None]) * \
        (1 - band[..., None]) + rgb("#FFE6B0")[None, None, :] * band[..., None]
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def lantern_material():
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # left: a teal heart-shaped leaf, a little lighter at its tip, mint veins (a narrow range: never bright)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1D4A56"), rgb("#2F6E70"), rgb("#6FB4A6"), rgb("#3E8682"), 553,
               veins=5, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.07)
    # right, bottom up: the dark plum-bronze bark, the pale mint buds (a faint cool glow), the lantern husk
    paint_band(img, 256, 0, 256, 128, rgb("#2E2028"), rgb("#5E4440"), 555, mottle=0.1, streaks=0.35)
    paint_band(img, 256, 128, 256, 96, rgb("#7EC2AE"), rgb("#E2FAEE"), 556, mottle=0.05, streaks=0.25, power=0.8)
    glow[128:224, 256:512, :3] = rgb("#6CE0C4")[None, None, :] * 0.16
    paint_husk(img, glow, 256, 224, 256, 288, 554)
    mat = shaded_material("lantern_tree_own", make_image("lantern_tree_pic", img), clip=True)
    glowing(mat, make_image("lantern_tree_glow", glow_gutter(glow)), 0.35)
    return mat


def lantern(sh, rng, hang, L, R):
    """A papery five-ribbed husk hanging from `hang` (its top)."""
    prof = [(0.0, -L), (R * 0.62, -L * 0.8), (R, -L * 0.48), (R * 0.6, -L * 0.12), (0.0, 0.0)]
    lathe_grid(sh, prof, 10, LT_HUSK, lambda s: 0.86 + 0.14 * s, at=tuple(hang),
               wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 - 0.16 * abs(math.sin(2.5 * th + p)), 0.0))


LT_BODY = (0.12, 0.04, 0.38, 0.3)  # (the leaf's dark teal foot: the crowns' leafy bodies, never see-through)


def crown(sh, rng, c, r, n, L, w, lshade, phase, top=False):
    """A full round cluster of teal heart leaves round a small dark leafy body at c (reads as a mass far off)."""
    ball(sh, LT_BODY, c, r, sides=6, rows=3, squash=0.8, shade=lambda s: 0.62 + 0.3 * s)
    for j in range(n):
        t = (j + 0.5) / n
        z = 1 - t * (1.5 if top else 1.35)  # (from the top down to below the middle)
        rr = math.sqrt(max(0.0, 1 - min(1.0, z * z)))
        a = j * 2.39996 + rng.uniform(-0.15, 0.15)
        at = c + Vector((rr * math.cos(a), rr * math.sin(a), z * 0.8)) * r * 0.7
        el = math.asin(max(-1.0, min(1.0, z))) * 0.8 + 0.1
        leaf_at(sh, rng, LT_LEAF, a, at, L * rng.uniform(0.9, 1.1), el, heartw(w), lshade, droop=0.16,
                phase=phase + j)


def lantern_tree(stage="ripe"):
    """stage: "ripe" (crop_lantern_tree), "leafy" (young: a stem with three fiddleheads unrolling over leaf clusters),
    "bloom" (growing: pale mint buds where the lanterns will hang) or "bare" (between crops: the chandelier and its
    crowns alone)."""
    k.empty_scene()
    rng = random.Random(551)
    mat = lantern_material()
    name = staged("crop_lantern_tree", stage)
    sh = Sheet(name)
    bark = lambda s: 0.7 + 0.3 * s  # noqa: E731
    lshade = shade_leaf(0.72, 0.95)
    if stage == "leafy":
        # (young: a little stem, three arms each ending in a small leaf cluster with a teal fiddlehead unrolling out of
        #  it, a cluster and a curl on top)
        top = Vector((0.004, 0.0, 0.2))
        stalk(sh, [Vector((0, 0, -0.01)), Vector((0.006, 0, 0.1)), top], [0.016, 0.013, 0.01], 5, LT_BARK, bark)
        for i in range(3):
            a = TAU * i / 3 + 0.3
            D = Vector((math.cos(a), math.sin(a), 0))
            arm = [top - UP * 0.03, top + D * 0.05 + UP * 0.03, top + D * 0.1 + UP * 0.06]
            stalk(sh, arm, [0.008, 0.007, 0.006], 4, LT_BARK, bark)
            crown(sh, rng, arm[-1], 0.03, 8, 0.06, 0.05, lshade, i * 11)
            rise = [arm[-1], arm[-1] + D * 0.01 + UP * 0.06]
            stalk(sh, rise, [0.006, 0.005], 4, LT_STEM, lambda s: 0.8)
            curl(sh, rise[-1], D, 0.045, 1.25, LT_STEM, 0.0075)
        crown(sh, rng, top + UP * 0.03, 0.035, 9, 0.065, 0.055, lshade, 40, top=True)
        stalk(sh, [top, top + UP * 0.12], [0.008, 0.006], 4, LT_STEM, lambda s: 0.8)
        curl(sh, top + UP * 0.12, Vector((0.77, 0.63, 0)), 0.05, 1.3, LT_STEM, 0.009)
        finish(name, sh, mat, 2008)
        return
    sc = 0.96 if stage == "bloom" else 1.0
    zf = 0.36 * sc
    fork = Vector((0.0, 0.0, zf))
    stalk(sh, [Vector((0, 0, -0.01)), Vector((0.012, 0, 0.13 * sc)), Vector((-0.004, 0.01, 0.26 * sc)), fork],
          [0.03, 0.024, 0.02, 0.018], 6, LT_BARK, bark)
    # (five arms arching out from the fork and bowing down at their ends: lamp-posts' crooks, a full leaf crown on
    #  each arch, the crook's end hanging clear below it)
    arm2d = [(0.0, 0.0), (0.05, 0.08), (0.11, 0.165), (0.175, 0.215), (0.225, 0.21), (0.257, 0.17), (0.264, 0.1)]
    crooks, mids = [], []
    for i in range(5):
        a = TAU * i / 5 + 0.35 + rng.uniform(-0.12, 0.12)
        D = Vector((math.cos(a), math.sin(a), 0))
        s = sc * rng.uniform(0.95, 1.03)
        pts = [fork + (D * r * 1.08 + UP * z) * s for r, z in arm2d]
        stalk(sh, pts, [0.019, 0.016, 0.013, 0.011, 0.01, 0.009, 0.008], 4, LT_BARK, bark)
        crooks.append(pts[-1])
        mids.append(pts[2] - D * 0.01 * s)
        crown(sh, rng, pts[3] + UP * 0.035 * s - D * 0.01, 0.055 * s, 16, 0.092 * s, 0.074 * s, lshade, i * 20)
    # (a tall curled finial over the middle out of a top crown)
    fin = [fork, fork + Vector((0.008, 0.0, 0.16)) * sc, fork + Vector((-0.004, 0.006, 0.31)) * sc]
    stalk(sh, fin, [0.013, 0.01, 0.007], 5, LT_BARK, bark)
    curl(sh, fin[-1], Vector((0.77, 0.63, 0)), 0.085 * sc, 1.3, LT_STEM, 0.013, n=11, sides=4)
    crown(sh, rng, fork + UP * 0.15 * sc, 0.06 * sc, 18, 0.09 * sc, 0.074 * sc, lshade, 200, top=True)
    if stage == "ripe":
        # (a big glowing lantern hanging clear below each crook, three more under the front arms)
        for c in crooks:
            hang = c - UP * 0.02
            stalk(sh, [c, hang], [0.003, 0.0025], 3, LT_BARK, lambda s: 0.8)
            lantern(sh, rng, hang, 0.15, 0.065)
        for i in (0, 3, 4):
            m = mids[i]
            hang = m - UP * 0.06
            stalk(sh, [m, hang], [0.0025, 0.002], 3, LT_BARK, lambda s: 0.8)
            lantern(sh, rng, hang, 0.11, 0.048)
    elif stage == "bloom":
        # (pale mint closed buds hanging where the lanterns will be: small, pointed, never orange)
        bud = [(0.0, -0.07), (0.02, -0.05), (0.027, -0.026), (0.014, -0.006), (0.0, 0.0)]
        for i, c in enumerate(crooks + [mids[0], mids[3], mids[4]]):
            for q in range(2 if i < 5 else 1):
                side = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), 0)) * 0.012 * q
                hang = c - UP * ((0.015 if i < 5 else 0.05) + 0.03 * q) + side
                stalk(sh, [c, hang], [0.0025, 0.002], 3, LT_BARK, lambda s: 0.8)
                f = (1.0 if i < 5 else 0.85) * (0.8 if q else 1.0)
                lathe_grid(sh, [(r * f, z * f) for r, z in bud], 5, LT_BUD, lambda s: 0.8 + 0.2 * s, at=tuple(hang))
    finish(name, sh, mat, 2008)


# ---------------------------------------------------------------------------
# The honey bush

HB_LEAF, HB_BARK, HB_BUD, HB_FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 0.125), (0.5, 0.125, 1.0, 0.1875), \
    (0.5, 0.1875, 1.0, 0.28125)
HB_COMB, HB_HONEY, HB_PETAL = (0.5, 0.28125, 1.0, 0.5), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)
HB_BUDV = (0.5, 0.1875, 1.0, 0.23)  # (the petals' violet foot: the bloom's closed buds, never pale as the honey)
HB_STEM = (0.12, 0.2, 0.16, 0.6)  # (a strip of the leaf's indigo: the young curls' colour)


def paint_honey(img, glow, x0, y0, w, h, seed):
    """The honey: deep amber at the bottom to clear gold at the top, a bright highlight; its glow warm and soft."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.2)
    lo, hi = rgb("#D06A08"), rgb("#FFD24A")
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.08 * n[..., None])
    shine = smooth(0.18, 0.02, np.sqrt(((u * 6) % 1 - 0.3) ** 2 * 4 + (v - 0.72) ** 2))
    col = col * (1 - shine[..., None]) + rgb("#FFF8DC")[None, None, :] * shine[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFB43C")[None, None, :] * (0.5 + 0.4 * v[..., None])
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_comb(img, glow, x0, y0, w, h, seed):
    """Honeycomb: gold six-sided cells with darker amber walls (u round the lantern, v up it)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cell = w / 12.0
    gy = yy / (cell * 0.87)
    row = np.floor(gy)
    gx = xx / cell + 0.5 * (row % 2)
    fx = gx - np.floor(gx) - 0.5
    fy = gy - row - 0.5
    d = np.maximum(np.abs(fx) * 1.0, np.abs(fx) * 0.5 + np.abs(fy) * 0.87)
    wall = smooth(0.34, 0.44, d)
    n = noise((h, w), seed, w * 0.15)
    inner = rgb("#FFC93A")[None, None, :] * (0.9 + 0.15 * n[..., None]) * (1.05 - 0.35 * d[..., None])
    col = inner * (1 - wall[..., None]) + rgb("#9A4E0A")[None, None, :] * wall[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#FFA830")[None, None, :] * (0.55 * (1 - wall[..., None]))
    glow[y0:y0 + h, x0:x0 + w, 3] = 1.0


def honey_material():
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0
    # (left: a plump indigo-violet leaf, golden veins, a pale lilac rim; right, bottom up: the plum bark, the buds
    #  (violet, gold-tipped), the bloom's pale lilac-white petals, the honeycomb, the honey, the gold)
    paint_leaf(img, 0, 0, 256, 512, rgb("#2E2466"), rgb("#5A4AA8"), rgb("#F2C850"), rgb("#B9A0F0"), 523,
               veins=4, vein_slope=1.1, rib=0.06, rim_w=0.08, vein_w=0.02, mottle=0.1)
    paint_band(img, 256, 0, 256, 64, rgb("#3A1E34"), rgb("#6E3E5E"), 527, mottle=0.1, streaks=0.3)
    paint_band(img, 256, 64, 256, 32, rgb("#4A3A8A"), rgb("#C8A850"), 528, mottle=0.08, streaks=0.2)
    paint_band(img, 256, 96, 256, 48, rgb("#6A44B8"), rgb("#EADCFF"), 529, mottle=0.04, streaks=0.2, power=0.6)
    paint_comb(img, glow, 256, 144, 256, 112, 526)
    paint_honey(img, glow, 256, 256, 256, 128, 525)
    paint_band(img, 256, 384, 256, 128, rgb("#F0A818"), rgb("#FFEC8A"), 524, mottle=0.05, streaks=0.3, power=0.7)
    glow[384:512, 256:512, :3] = rgb("#FFC040")[None, None, :] * 0.35
    mat = shaded_material("honey_bush_own", make_image("honey_bush_pic", img), clip=True)
    glowing(mat, make_image("honey_bush_glow", glow_gutter(glow)), 0.5)
    return mat


def along(path, t):
    n = len(path) - 1
    i = min(n - 1, int(t * n))
    return path[i].lerp(path[i + 1], t * n - i)


def honey_bush(stage="ripe"):
    """stage: "ripe" (crop_honey_bush), "leafy" (young: a low rosette with three violet curls), "bloom" (growing: pale
    lilac flowers and three closed violet buds on tendrils) or "bare" (between crops: the same leaves, small buds)."""
    k.empty_scene()
    rng = random.Random(521)
    mat = honey_material()
    name = staged("crop_honey_bush", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # (young: a low wide rosette of the same indigo leaves on short stems, three tall violet stems out of its middle
        #  each rolled into a fiddlehead curl: no gold, nothing lit)
        for i in range(7):
            a = TAU * i / 7 + rng.uniform(-0.15, 0.15)
            D = Vector((math.cos(a), math.sin(a), 0))
            path = [Vector((0, 0, -0.01)), D * 0.04 + UP * 0.05, D * 0.09 + UP * 0.08]
            stalk(sh, path, [0.006, 0.005, 0.004], 4, HB_BARK, lambda s: 0.7 + 0.3 * s)
            for j, t in enumerate((0.55, 1.0)):
                at = along(path, t)
                la = a + (j - 0.5) * 0.8 + rng.uniform(-0.3, 0.3)
                for d in (-0.75, 0.0, 0.75):
                    size = rng.uniform(0.075, 0.09)
                    rise = rng.uniform(0.15, 0.4)
                    leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.1))],
                         plump(size * 0.62), 2, 3, HB_LEAF, shade_leaf(0.5), cup=0.3, flare=0.15, round_tip=0.9,
                         twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))
        for i in range(3):
            a = TAU * i / 3 + 0.5
            D = Vector((math.cos(a), math.sin(a), 0))
            h = 0.2 + 0.03 * i
            path = [Vector((0, 0, 0.0)), D * 0.02 + UP * h * 0.5, D * 0.03 + UP * h]
            stalk(sh, path, [0.006, 0.005, 0.0045], 4, HB_BARK, lambda s: 0.75 + 0.25 * s)
            curl(sh, path[-1], D, 0.035, 1.25, HB_STEM, 0.007)
            for d in (-1.0, 1.0):
                size = 0.07
                leaf(sh, a + d * 1.4, [(0.0, 0.0), (size * 0.5, size * 0.5), (size, size * 0.4)], plump(size * 0.62),
                     2, 3, HB_LEAF, shade_leaf(0.55), cup=0.3, flare=0.15, round_tip=0.9, twist=0.2, phase=30 + i,
                     base=tuple(along(path, 0.55)))
        finish(name, sh, mat, 2970)
        return
    sc = 0.97 if stage == "bloom" else 1.0
    tips = []
    hangs = []
    n_stems = 9
    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        inner = i % 3 == 0
        out = (0.06 if inner else rng.uniform(0.15, 0.17)) * sc
        h = (rng.uniform(0.36, 0.38) if inner else rng.uniform(0.29, 0.32)) * sc
        # (the outer stems bow over at their ends: a soft dome)
        path = [D * 0.015 + Vector((0, 0, -0.01)), D * out * 0.45 + UP * h * 0.45, D * out * 0.85 + UP * h * 0.85,
                D * out * 1.12 + UP * h * (1.0 if inner else 0.86)]
        stalk(sh, path, [0.008, 0.007, 0.005, 0.004], 5, HB_BARK, lambda s: 0.7 + 0.3 * s)
        tips.append((path[-1], a, inner))
        if not inner:
            hangs.append((path[-1], a))
        # (plump leaves in threes along it, bigger toward the top: a full round canopy)
        for j, t in enumerate((0.35, 0.5, 0.64, 0.77, 0.9)):
            at = along(path, t)
            la = a + (j % 2 - 0.5) * 2.0 + rng.uniform(-0.4, 0.4)
            for d in (-0.75, 0.0, 0.75):
                size = rng.uniform(0.085, 0.1) * (1.05 - 0.25 * abs(t - 0.7))
                rise = rng.uniform(0.35, 0.65) if inner or t < 0.8 else rng.uniform(0.05, 0.25)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.08))],
                     plump(size * 0.62), 2, 3, HB_LEAF, shade_leaf(0.5), cup=0.3, flare=0.15, round_tip=0.9,
                     twist=rng.uniform(-0.4, 0.4), phase=i + j, base=tuple(at))

    if stage == "bare":
        # (between its crops: three small closed buds at each stem's tip, violet tipped with gold; no honey)
        for i, (tip, a, inner) in enumerate(tips):
            for f in range(3):
                fa = a + f * TAU / 3 + i
                c = tip + Vector((0.013 * math.cos(fa), 0.013 * math.sin(fa), 0.004 * f))
                lathe_grid(sh, [(0.0, -0.007), (0.008, -0.001), (0.006, 0.008), (0.0, 0.012)], 5, HB_BUD,
                           lambda s: 0.7 + 0.3 * s, at=tuple(c))
        finish(name, sh, mat, 2970)
        return
    if stage == "bloom":
        # (growing: a pale lilac-white six-petalled flower open at every stem's tip, facing up and out)
        for i, (tip, a, inner) in enumerate(tips):
            c = tip + UP * 0.022
            stalk(sh, [tip, c], [0.003, 0.0025], 3, HB_BARK, lambda s: 0.8)
            lathe_grid(sh, [(0.0, -0.006), (0.016, 0.004), (0.05, 0.022)], 12, HB_FLOWER, lambda s: 0.75 + 0.25 * s,
                       at=tuple(c), wobble=lambda th, s: (1.0 - 0.55 * s * (1 - abs(math.cos(3 * th))),
                                                          0.006 * s * math.cos(6 * th)))
        # (three tall violet tendrils out of the top, each holding a big closed lilac bud)
        for i in range(3):
            a = TAU * i / 3 + 0.4
            D = Vector((math.cos(a), math.sin(a), 0))
            S = Vector((-math.sin(a), math.cos(a), 0))
            top = (D * 0.08 + UP * 0.44) * sc
            pts = [(D * 0.03 + UP * 0.33) * sc, (D * 0.045 + UP * 0.38) * sc, (D * 0.075 + UP * 0.415) * sc, top]
            stalk(sh, pts, [0.006, 0.005, 0.0045, 0.004], 5, HB_BARK, lambda s: 0.8 + 0.2 * s)
            c0 = (D * 0.065 + UP * 0.405) * sc
            cu = [c0 + S * (0.022 * t) * math.cos(t * 9) + UP * (0.022 * t) * math.sin(t * 9) + D * 0.015 * t
                  for t in (0.0, 0.25, 0.5, 0.75, 1.0)]
            stalk(sh, cu, [0.0035, 0.003, 0.0025, 0.002, 0.0015], 4, HB_BARK, lambda s: 0.85)
            lathe_grid(sh, [(0.0, -0.004), (0.017, 0.01), (0.022, 0.026), (0.014, 0.043), (0.0, 0.056)], 6, HB_BUDV,
                       lambda s: 0.72 + 0.28 * s, at=tuple(top),
                       wobble=lambda th, s: (1.0 - 0.12 * abs(math.sin(3 * th)) * s, 0.0))
        finish(name, sh, mat, 2970)
        return

    # (out of the top: three curled golden tendrils, each holding a big honey drop in a gold cup)
    for i in range(3):
        a = TAU * i / 3 + 0.4
        D = Vector((math.cos(a), math.sin(a), 0))
        S = Vector((-math.sin(a), math.cos(a), 0))
        top = D * 0.08 + UP * 0.44
        pts = [D * 0.03 + UP * 0.33, D * 0.045 + UP * 0.38, D * 0.075 + UP * 0.415, top]
        stalk(sh, pts, [0.006, 0.005, 0.0045, 0.004], 5, HB_PETAL, lambda s: 0.75 + 0.25 * s)
        c0 = D * 0.065 + UP * 0.405
        cu = [c0 + S * (0.022 * t) * math.cos(t * 9) + UP * (0.022 * t) * math.sin(t * 9) + D * 0.015 * t
              for t in (0.0, 0.25, 0.5, 0.75, 1.0)]
        stalk(sh, cu, [0.0035, 0.003, 0.0025, 0.002, 0.0015], 4, HB_PETAL, lambda s: 0.85)
        lathe_grid(sh, [(0.0, -0.006), (0.02, 0.004), (0.036, 0.022)], 6, HB_PETAL, lambda s: 0.7 + 0.3 * s,
                   at=tuple(top), wobble=lambda th, s: (1.0 + 0.35 * abs(math.cos(3 * th)) * s - 0.2 * s,
                                                        0.006 * s * math.cos(6 * th)))
        lathe_grid(sh, [(0.0, 0.0), (0.029, 0.013), (0.034, 0.033), (0.022, 0.056), (0.007, 0.072), (0.0, 0.078)], 8,
                   HB_HONEY, lambda s: 0.85 + 0.15 * s, at=tuple(top))
    # (round its edge: little six-sided honeycomb lanterns hanging off the bowed stems, a honey drop under each)
    for i, (tip, a) in enumerate(hangs):
        hang = tip + Vector((0, 0, -0.035))
        stalk(sh, [tip, hang], [0.0025, 0.002], 4, HB_BARK, lambda s: 0.8)
        L, R = 0.056, 0.027
        prof = [(0.004, -L), (R * 0.7, -L * 0.88), (R, -L * 0.6), (R, -L * 0.3), (R * 0.7, -L * 0.08), (0.004, 0.0)]
        lathe_grid(sh, prof, 6, HB_COMB, lambda s: 0.75 + 0.25 * s, at=tuple(hang), cap_bottom=True, cap_top=True)
        lathe_grid(sh, [(0.0, -0.02), (0.008, -0.012), (0.007, -0.002), (0.0, 0.004)], 5, HB_HONEY,
                   lambda s: 0.8 + 0.2 * s, at=tuple(hang + Vector((0, 0, -L - 0.004))))
    # (a few gold motes floating round it: small glowing specks of honey-light)
    for i in range(9):
        a = TAU * i / 9 + rng.uniform(-0.3, 0.3)
        r = rng.uniform(0.2, 0.27)
        z = rng.uniform(0.2, 0.46)
        ball(sh, HB_PETAL, (r * math.cos(a), r * math.sin(a), z), rng.uniform(0.006, 0.009), sides=4, rows=2,
             shade=lambda s: 1.0)
    finish(name, sh, mat, 2970)


for st in ("ripe", "leafy", "bloom", "bare"):
    lantern_tree(st)
    honey_bush(st)
