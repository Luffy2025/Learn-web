"""The farm's precious plants and the guard berries (the farm rework's stage 3e1: docs/design/GARDEN_FARM_REWORK_PRD.md
R9, GARDEN_FARM_REWORK_TASKS.md "Stage 3e", T3e1.2). A Model Script: see docs/BLENDER.md. Each crop in its three looks
(R9: each stage its own silhouette, only ripe showing the produce), remade from farm_crops_4.py's dusk melon and glass
roses and farm_crops_6.py's guard berries. The precious plants stay storybook-magical from the start (their odd leaf
colour and shape show young); the guard berries are a real-looking bush.

  crop_dusk_melon         ripe: a round pale melon (about 0.3 m across) lying on its vine: cream-lilac skin with silver
                          crescent-moon marks that glow softly at dusk (its glow picture, the crescents only), its stalk
                          curled into a crescent; dusky blue lobed leaves with violet rims and lilac veins, periwinkle
                          corkscrew tendrils, one pale ice-blue star flower. (Not the melon: pale lilac with crescents, no
                          orange net; not the watermelon: no green stripes; blue-violet leaves, not green.)
  crop_dusk_melon_leafy   young: three dusky blue lobed leaves held up round the foot and a periwinkle corkscrew tendril
                          rising over them, about 0.15 m. No glow (nothing young is lit).
  crop_dusk_melon_bloom   growing: the full vine of dusky leaves and tendrils, three big ice-blue five-pointed star
                          flowers held up on it, no melon, no lilac.
  crop_glass_roses        ripe: a bush of five silvery canes (about 0.38 m) with cut-edged silvery blue-teal leaves, five
                          big roses whose petals are painted like glass (lilac at their feet to pale aqua, white streaks of
                          light, a darker rim: opaque), the brightest part. (Not the roses: pale glassy petals, never red;
                          tall open canes with teal leaves, not a dense green dome.)
  crop_glass_roses_leafy  young: four short silvery canes with the teal cut-edged leaves, about 0.2 m.
  crop_glass_roses_bloom  growing: the full canes, each tipped with a faceted deep teal crystal bud (white glints, three
                          sepals), no pale glass.
  crop_guard_berry        ripe: a low, dense, rounded bush (about 0.36 m tall, 0.53 m across): short woody stems in a close
                          dome, glossy near-black-green oval leaves in pairs (a pale midrib, a soft shine), clusters of big
                          round pearl-white berries at every stem's end. (Not the blueberries: no dusky blue berries, no
                          upright twiggy bush, darker leaves; not the wishing berries: no vine or arch, no stars; not the
                          travel berries: no magenta bunches.)
  crop_guard_berry_leafy  young: a small upright tuft of the dark glossy leaves on eight young stems, about 0.22 m.
  crop_guard_berry_bloom  growing: the full dome with ten clusters of five small five-petal blush pink flowers on top of
                          and round it, where the berries will be (no white).
  crop_guard_berry_bare   between its crops: the full dome alone, no berries.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name, settings and picture in
all its looks (dusk_melon_own with its glow picture, glass_rose_own with its cut-out leaves, guard_berry_own: the game
shares a material by name).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the farm's
other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e1_precious
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, glow_gutter, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)

opts = k.args()


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=0.95):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.7


def lobed(w):
    return lambda s: 0.005 + (w - 0.005) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55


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


def corkscrew(base, turns, r0, height, n=9, lean=(0.0, 0.0)):
    """A tendril's points: a narrowing spiral rising from `base`."""
    pts = []
    for i in range(n):
        t = i / (n - 1)
        a = TAU * turns * t
        r = r0 * (1 - 0.55 * t)
        pts.append(Vector(base) + Vector((r * math.cos(a) + lean[0] * t, r * math.sin(a) + lean[1] * t, height * t)))
    return pts


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def glowing(m, glow_image, strength):
    """A material's glow: its own picture (only what glows bright, the rest black), low, so it shows at dusk and night
    and hardly by day (farm_crops_4.py's)."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = glow_image
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = strength


def paint_petal(img, x0, y0, w, h, foot, mid, tip, seed, veins=7, vein=None, vein_amt=0.12, mid_at=0.45):
    """A petal (u across, v from its foot to its tip): foot to mid to tip colour, soft veins fanning up it."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    t1 = smooth(0.0, mid_at, v)[..., None]
    t2 = smooth(mid_at, 1.0, v)[..., None]
    col = foot[None, None, :] * (1 - t1) + mid[None, None, :] * t1
    col = col * (1 - t2) + tip[None, None, :] * t2
    n = noise((h, w), seed, w * 0.4)
    col = col * (0.95 + 0.08 * n[..., None])
    if veins:
        s = np.abs(np.sin((u - 0.5) * math.pi * veins * (1.2 - 0.4 * v)))
        vl = smooth(0.25, 0.0, s) * smooth(1.0, 0.2, v) * vein_amt
        vc = vein if vein is not None else foot
        col = col * (1 - vl[..., None]) + vc[None, None, :] * vl[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Dusk melon

DM_LEAF, DM_SKIN, DM_VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.375, 1.0, 1.0), (0.5, 0.1875, 1.0, 0.375)
DM_STAR, DM_TENDRIL = (0.5, 0.0, 0.75, 0.1875), (0.75, 0.0, 1.0, 0.1875)


def crescents(w, h, seed, n_round=5, rows=3):
    """Where the crescent-moon marks are on the skin (u round, v top to bottom): 0 to 1, soft edged."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    rng = random.Random(seed)
    mark = np.zeros((h, w), np.float32)
    for row in range(rows):
        for i in range(n_round):
            cu = (i + 0.5 * (row % 2) + rng.uniform(-0.12, 0.12)) / n_round
            cv = 0.25 + 0.25 * row + rng.uniform(-0.04, 0.04)
            r = rng.uniform(0.05, 0.065)
            du = (u - cu + 0.5) % 1.0 - 0.5
            dv = (v - cv) * 0.55
            d1 = np.sqrt(du ** 2 + dv ** 2)
            off = r * 0.45
            a = rng.uniform(0, TAU)
            d2 = np.sqrt((du - off * math.cos(a)) ** 2 + (dv - off * math.sin(a)) ** 2)
            moon = smooth(r + 0.006, r - 0.004, d1) * smooth(r * 0.82 - 0.004, r * 0.82 + 0.006, d2)
            mark = np.maximum(mark, moon)
    return mark


def paint_dusk_skin(img, glow, x0, y0, w, h, seed):
    """Cream-lilac skin, a soft mottle, darker towards the soil; silver crescents with a lilac rim (and the glow picture:
    the crescents only)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    n1 = noise((h, w), seed, w * 0.1)
    n2 = noise((h, w), seed + 1, w * 0.035)
    skin_hi, skin_lo = rgb("#E2D6F2"), rgb("#9A88C6")
    col = skin_hi * (1 - 0.6 * v[..., None]) + skin_lo * (0.6 * v[..., None])
    col = col * (0.92 + 0.12 * n1[..., None]) * (0.97 + 0.06 * n2[..., None])
    mark = crescents(w, h, seed + 2)
    rim = smooth(0.0, 0.5, mark) * smooth(1.0, 0.6, mark)
    silver, lilac = rgb("#F6F8FF"), rgb("#6F5FA8")
    col = col * (1 - 0.5 * rim[..., None]) + lilac[None, None, :] * (0.5 * rim[..., None])
    col = col * (1 - mark[..., None]) + silver[None, None, :] * mark[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0
    glow[y0:y0 + h, x0:x0 + w, :3] = rgb("#DCE4FF")[None, None, :] * mark[..., None]


def dusk_material():
    img = np.zeros((512, 512, 4), np.float32)
    glow = np.zeros((512, 512, 4), np.float32)
    glow[..., 3] = 1.0  # (black everywhere but the crescents: the leaves, vine, tendrils and star flowers never glow)
    # left: the lobed leaf (dusky blue, lilac veins, a violet rim: its magic, from young; a narrow range); right, top to
    # bottom: the skin (cream-lilac with silver crescents: the brightest), the vine (blue-grey), the star petal (indigo
    # foot to ice-blue white) beside the tendril (periwinkle) (crop_kit's rects: row 0 at the bottom)
    paint_leaf(img, 0, 0, 256, 512, rgb("#34506E"), rgb("#5C80A8"), rgb("#A4A0DA"), rgb("#7464B4"), 443,
               veins=5, vein_slope=1.1, rib=0.06, rim_w=0.06, vein_w=0.016, mottle=0.08, frill=5, cut=0.12)
    paint_dusk_skin(img, glow, 256, 192, 256, 320, 444)
    paint_band(img, 256, 96, 256, 96, rgb("#3A5068"), rgb("#7088A6"), 445, mottle=0.07, streaks=0.1)
    paint_petal(img, 256, 0, 128, 96, rgb("#4A4CB0"), rgb("#A8D6F2"), rgb("#EEFAFF"), 446, veins=5,
                vein=rgb("#6C7AD0"), vein_amt=0.25, mid_at=0.4)
    paint_band(img, 384, 0, 128, 96, rgb("#5A5CB0"), rgb("#9EA6E6"), 447, mottle=0.06, streaks=0.1)
    mat = shaded_material("dusk_melon_own", make_image("dusk_melon_pic", img), clip=True)
    glowing(mat, make_image("dusk_melon_glow", glow_gutter(glow)), 0.6)
    return mat


def dusk_leaf(sh, rng, at, a, size, rise=0.0, i=0):
    """A lobed leaf from `at` out along `a`, lying low (rise > 0: held up, a young leaf)."""
    leaf(sh, a, [(0.0, 0.0), (size * 0.15, size * (0.32 + rise)), (size * 0.5, size * (0.4 + rise)),
                 (size * 0.85, size * (0.28 + rise * 0.8)), (size, size * (0.2 + rise * 0.6))],
         lobed(size * 0.9), 4, 6, DM_LEAF, shade_leaf(0.6), cup=0.3, flare=0.2, ruffle=0.004, round_tip=0.4,
         twist=rng.uniform(-0.4, 0.4), phase=i * 1.4, base=tuple(Vector(at) + Vector((0, 0, 0.004))))


def star_flower(sh, at, face, s=1.0):
    """A five-pointed star flower built facing up, turned to `face`: pointed petals round a small indigo middle."""
    start = len(sh.bm.verts)
    for p in range(5):
        L = 0.04 * s
        leaf(sh, TAU * p / 5, [(0.0, 0.0), (L * 0.5, L * 0.18), (L, L * 0.12)],
             lambda t, L=L: 0.002 + 0.5 * L * math.sin(math.pi * min(1.0, 0.1 + t * 0.9)) ** 1.3, 2, 2, DM_STAR,
             lambda t, a: 0.85 + 0.15 * t, cup=0.25, round_tip=0.0)
    moved(sh, start, at, face)


def dusk_melon(stage="ripe"):
    """stage: "ripe" (crop_dusk_melon), "leafy" (crop_dusk_melon_leafy: young, three held-up leaves and a tendril) or
    "bloom" (crop_dusk_melon_bloom: growing, the vine with ice-blue star flowers, no melon)."""
    k.empty_scene()
    rng = random.Random(441)
    mat = dusk_material()
    name = staged("crop_dusk_melon", stage)
    sh = Sheet(name)
    if stage == "leafy":
        for i, a in enumerate((0.3, 1.9, 3.4, 4.9)):
            dusk_leaf(sh, rng, (0.0, 0.0, 0.0), a, 0.115, rise=0.12, i=i)
        stalk(sh, corkscrew((0.01, 0.0, 0.0), 2.2, 0.026, 0.17, n=10, lean=(0.02, -0.02)), [0.0042] * 9 + [0.0025], 4,
              DM_TENDRIL, lambda t: 0.85 + 0.15 * t)
        finish(name, sh, mat, 1200)
        return
    R = 0.15
    vine = [Vector((0.1, 0.03, 0.012)), Vector((0.22, 0.09, 0.012)), Vector((0.27, 0.22, 0.01)), Vector((0.15, 0.31, 0.008)),
            Vector((-0.06, 0.28, 0.006))]
    stalk(sh, vine, [0.008, 0.007, 0.006, 0.005, 0.004], 5, DM_VINE, lambda t: 0.65 + 0.35 * t)
    back = [Vector((-0.04, -0.04, 0.012)), Vector((-0.14, -0.12, 0.01)), Vector((-0.22, -0.14, 0.008))]
    stalk(sh, back, [0.007, 0.006, 0.004], 5, DM_VINE, lambda t: 0.65 + 0.35 * t)
    leaves = [(vine[1], 5.8, 0.16), (vine[2], 0.7, 0.16), (vine[3], 1.6, 0.15), (vine[4], 2.6, 0.14), (back[1], 3.9, 0.15),
              (back[2], 3.0, 0.13)]
    for i, (at, a, size) in enumerate(leaves):
        dusk_leaf(sh, rng, at, a, size, i=i)
    for at, turns, h in ((vine[2], 2.0, 0.09), (back[2], 1.6, 0.07)):
        stalk(sh, corkscrew(at, turns, 0.018, h, n=8), [0.0024] * 7 + [0.0016], 4, DM_TENDRIL, lambda t: 0.85 + 0.15 * t)
    if stage == "bloom":
        # growing: three big ice-blue star flowers held up on short stalks over the vine
        for at, face in ((vine[1] + Vector((0.0, -0.03, 0.0)), (0.3, -0.6, 1.0)), (vine[3], (-0.2, -0.5, 1.0)),
                         (Vector((-0.02, -0.02, 0.01)), (-0.3, -0.7, 1.0)), (back[1], (-0.4, -0.4, 1.0))):
            top = Vector(at) + UP * 0.08
            stalk(sh, [Vector(at), top], [0.0035, 0.003], 4, DM_VINE, lambda t: 0.8)
            star_flower(sh, top, Vector(face), s=1.7)
        finish(name, sh, mat, 1200)
        return
    # ripe: the melon, a little uneven, its stalk curled into a crescent on top; one star flower left on the vine
    ball(sh, DM_SKIN, Vector((-0.02, 0.0, R * 0.9)), R, sides=20, rows=10, squash=0.92,
         shade=lambda t: 0.72 + 0.28 * math.sin(math.pi * min(1.0, t * 1.15)) ** 0.5,
         wobble=lambda th, t: (1 + 0.025 * math.sin(3 * th) * math.sin(math.pi * t), 0.0))
    top = Vector((-0.02, 0.0, R * 1.76))
    curl = [top + Vector((0.03 * math.sin(t * 4.2), 0.0, 0.035 * (1 - math.cos(t * 4.2)) + 0.012 * t)) for t in
            [i / 7 for i in range(8)]]
    stalk(sh, curl, [0.009, 0.008, 0.007, 0.006, 0.005, 0.004, 0.0035, 0.003], 5, DM_VINE, lambda t: 0.8, cap_top=True)
    top = vine[3] + UP * 0.05
    stalk(sh, [vine[3], top], [0.003, 0.0025], 4, DM_VINE, lambda t: 0.8)
    star_flower(sh, top, Vector((-0.2, -0.5, 1.0)), s=1.2)
    finish(name, sh, mat, 1200)


# ---------------------------------------------------------------------------
# Glass roses

GR_LEAF, GR_PETAL, GR_BUD = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.3125, 1.0, 0.5)
GR_STEM, GR_WOOD = (0.5, 0.1875, 1.0, 0.3125), (0.5, 0.0, 1.0, 0.1875)


def paint_glass(img, x0, y0, w, h, seed, foot, mid, rim, streaks=3.0, light=0.38):
    """A surface painted like glass (u across, v from its foot to its rim): foot to mid colour, bright white streaks of
    light (light: how wide), a darker outline at the rim (opaque)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.08)
    col = foot * (1 - v[..., None]) + mid * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    streak = smooth(0.06, 0.0, np.abs(((u * streaks + v * 0.8 + 0.15 * n) % 1.0) - 0.5) - light) * smooth(0.2, 0.5, v) * smooth(1.0, 0.75, v)
    col = col * (1 - 0.8 * streak[..., None]) + np.ones(3)[None, None, :] * (0.8 * streak[..., None])
    edge = smooth(0.88, 0.97, v)
    col = col * (1 - 0.7 * edge[..., None]) + rim[None, None, :] * (0.7 * edge[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def glass_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the cut-edged leaf (silvery blue-teal, pale veins: see-through outside its teeth, as today's); right, bottom
    # to top (crop_kit's rects): the canes' wood, the stems (silvery green), the crystal bud (deep teal glass), the glass
    # petal (lilac foot to pale aqua, white streaks: the brightest)
    paint_leaf(img, 0, 0, 256, 512, rgb("#22485A"), rgb("#4C8898"), rgb("#A2CCD4"), rgb("#4A8296"), 453,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.1, frill=11, cut=0.06)
    paint_glass(img, 256, 256, 256, 256, 454, rgb("#8C7CC8"), rgb("#C4EAF0"), rgb("#4E5C9A"))
    paint_glass(img, 256, 160, 256, 96, 457, rgb("#143A4A"), rgb("#2A7484"), rgb("#103040"), streaks=2.0, light=0.04)
    paint_band(img, 256, 96, 256, 64, rgb("#3A6870"), rgb("#86B0B2"), 455, mottle=0.06, streaks=0.1)
    paint_band(img, 256, 0, 256, 96, rgb("#4C5C62"), rgb("#94A4A6"), 456, mottle=0.08, streaks=0.2)
    return shaded_material("glass_rose_own", make_image("glass_rose_pic", img), clip=True)


def glass_roses(stage="ripe"):
    """stage: "ripe" (crop_glass_roses), "leafy" (crop_glass_roses_leafy: young, four short canes) or "bloom"
    (crop_glass_roses_bloom: growing, the full canes tipped with faceted deep teal crystal buds, no pale glass)."""
    k.empty_scene()
    rng = random.Random(451)
    mat = glass_material()
    name = staged("crop_glass_roses", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    tips = []
    n = 4 if young else 5
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.27, 0.34) * (0.6 if young else 1.0)
        out = rng.uniform(0.09, 0.14) * (0.75 if young else 1.0)
        foot = Vector((0, 0, -0.01))
        mid = foot + D * out * 0.45 + UP * h * 0.55
        tip = foot + D * out + UP * h
        stalk(sh, [foot, mid, tip], [0.008, 0.006, 0.004], 5, GR_WOOD if not young else GR_STEM, lambda s: 0.7 + 0.3 * s)
        tips.append((tip, D))
        for t in ((0.3, 0.55, 0.8) if young else (0.22, 0.42, 0.62, 0.8)):
            at = foot.lerp(mid, t / 0.55) if t < 0.55 else mid.lerp(tip, (t - 0.55) / 0.45)
            la = a + rng.choice((-1, 1)) * 1.1
            for j, d in enumerate((-0.5, 0.0, 0.5)):
                size = (0.064 if j == 1 else 0.052) * (0.9 if young else 1.0)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.4, size * 0.15), (size, size * 0.05)], oval(size * 0.62), 2, 3,
                     GR_LEAF, shade_leaf(0.62), cup=0.25, flare=0.15, round_tip=0.6, twist=rng.uniform(-0.3, 0.3),
                     phase=i + j, base=tuple(at))
    if young:
        finish(name, sh, mat, 1760)
        return
    for i, (tip, D) in enumerate(tips):
        c = tip + Vector((0, 0, 0.004))
        if stage == "bloom":
            # a faceted crystal bud (five flat sides, pointed), three sepals cupping it
            start = len(sh.bm.verts)
            lathe_grid(sh, [(0.006, 0.0), (0.017, 0.014), (0.019, 0.032), (0.011, 0.05), (0.0, 0.062)], 5, GR_BUD,
                       lambda s: 0.75 + 0.25 * s)
            moved(sh, start, c, UP + D * 0.25)
            for j in range(3):
                leaf(sh, TAU * j / 3 + i, [(0.0, 0.0), (0.01, 0.012), (0.018, 0.026)], oval(0.016), 1, 2, GR_STEM,
                     lambda t, a_: 0.7 + 0.2 * t, cup=0.4, round_tip=0.5, base=tuple(c))
            continue
        # ripe: a glass rose: a tight cup, then two rings of petals round it (bigger than the roses': the treasure)
        s = 1.08
        lathe_grid(sh, [(0.008 * s, 0.0), (0.022 * s, 0.015 * s), (0.027 * s, 0.035 * s), (0.017 * s, 0.045 * s),
                        (0.0, 0.04 * s)], 8, GR_PETAL, lambda t: 0.6 + 0.4 * t, at=tuple(c))
        for ring, (n_, ln, w, up) in enumerate([(5, 0.042, 0.044, 0.038), (6, 0.058, 0.054, 0.025)]):
            for j in range(n_):
                a = TAU * (j + 0.5 * ring) / n_ + rng.uniform(-0.1, 0.1)
                ln_, w_, up_ = ln * s, w * s, up * s
                leaf(sh, a, [(0.0, 0.0), (ln_ * 0.4, up_ * 0.7), (ln_ * 0.8, up_), (ln_, up_ * 0.75)],
                     lambda t, w_=w_: 0.006 + w_ * math.sin(math.pi * min(1.0, 0.1 + t * 0.9)) ** 0.7, 2, 3, GR_PETAL,
                     lambda t, a_: 0.7 + 0.3 * t, cup=0.5, flare=0.25, round_tip=0.9,
                     base=tuple(c + Vector((0, 0, 0.004 * ring))))
    finish(name, sh, mat, 1760)


# ---------------------------------------------------------------------------
# Guard berries

GB_LEAF, GB_BERRY, GB_FLOWER, GB_BARK = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def paint_berries(img, x0, y0, w, h, seed, lo, hi):
    """Round berries (u round, v up): `lo` underneath to `hi` on top, a bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.25)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.95 + 0.06 * n[..., None])
    shine = smooth(0.2, 0.03, np.sqrt((u - 0.32) ** 2 * 4 + (v - 0.72) ** 2))
    col = col * (1 - shine[..., None]) + rgb("#FFFFFF")[None, None, :] * shine[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def guard_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the glossy dark oval leaf (near black-green, a pale midrib, a soft shine down one side; a narrow range);
    # right, top to bottom: the berries (pearl white, a cool blue-grey shadow: the brightest), the flower petal (blush
    # pink, a mid tone: lighter than the leaves, darker than the berries), the bark
    paint_leaf(img, 0, 0, 256, 512, rgb("#16281C"), rgb("#2E5236"), rgb("#7E9C7A"), rgb("#3E6446"), 613,
               veins=5, vein_slope=1.1, rib=0.07, rim_w=0.05, vein_w=0.01, mottle=0.06)
    yy, xx = np.mgrid[0:512, 0:256].astype(np.float32)
    u = (xx + 0.5) / 256
    v = (yy + 0.5) / 512
    gloss = smooth(0.2, 0.0, np.abs(u - 0.3)) * smooth(0.15, 0.4, v) * smooth(0.95, 0.7, v) * 0.22
    img[:, :256, :3] = img[:, :256, :3] * (1 - gloss[..., None]) + rgb("#A8C4B0")[None, None, :] * gloss[..., None]
    paint_berries(img, 256, 256, 256, 256, 614, rgb("#98A6BE"), rgb("#F6F8FC"))
    paint_petal(img, 256, 128, 256, 128, rgb("#C27A90"), rgb("#E8AABC"), rgb("#F0C0CC"), 615, veins=5,
                vein=rgb("#B86A80"), vein_amt=0.2, mid_at=0.35)
    paint_band(img, 256, 0, 256, 128, rgb("#4A3A2C"), rgb("#7A604A"), 616, mottle=0.1, streaks=0.3)
    return shaded_material("guard_berry_own", make_image("guard_berry_pic", img), clip=True)


def berry(sh, rect, at, r):
    """A round berry: a small lathed ball, its foot just under `at`."""
    rows = 3
    prof = [(0.0, -r)] + [(r * math.sin(math.pi * t), -r * math.cos(math.pi * t)) for t in [i / rows for i in range(1, rows)]] + [(0.0, r)]
    lathe_grid(sh, prof, 6, rect, lambda s: 0.72 + 0.28 * s, at=tuple(at))


def along(path, t):
    """A point a share t along a path of points (each part the same share)."""
    n = len(path) - 1
    i = min(n - 1, int(t * n))
    return path[i].lerp(path[i + 1], t * n - i)


def guard_berry(stage="ripe"):
    """stage: "ripe" (crop_guard_berry), "leafy" (crop_guard_berry_leafy: young, a small upright tuft), "bloom"
    (crop_guard_berry_bloom: growing, clusters of blush pink flowers) or "bare" (crop_guard_berry_bare: between its crops,
    the full bush alone)."""
    k.empty_scene()
    rng = random.Random(611)
    mat = guard_material()
    name = staged("crop_guard_berry", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    n_stems = 8 if young else 11
    ends = []
    for i in range(n_stems):
        a = TAU * i / n_stems + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        if young:
            # (young: stems rising steeply from the middle, a small upright tuft, not yet the wide dome)
            out = rng.uniform(0.06, 0.1)
            h = rng.uniform(0.17, 0.22)
        else:
            inner = i % 3 == 0  # (every third nearly upright in the middle: a close dome)
            out = 0.06 if inner else rng.uniform(0.19, 0.23)
            h = rng.uniform(0.29, 0.32) if inner else rng.uniform(0.16, 0.21)
        path = [D * 0.012 + Vector((0, 0, -0.01)), D * out * 0.6 + UP * h * 0.35, D * out * 0.92 + UP * h * 0.75, D * out + UP * h]
        stalk(sh, path, [0.006, 0.005, 0.004, 0.003], 4, GB_BARK, lambda s: 0.7 + 0.3 * s)
        ends.append((path[-1], a, D))
        for j, t in enumerate((0.35, 0.55, 0.72, 0.86, 0.97) if young else (0.25, 0.38, 0.5, 0.62, 0.73, 0.84, 0.95)):
            at = along(path, t)
            la = a + (j % 2 - 0.5) * 2.2 + rng.uniform(-0.35, 0.35)
            for d in (-0.85, 0.85):
                size = rng.uniform(0.085, 0.1) * (1.05 - 0.25 * abs(t - 0.6)) * (0.85 if young else 1.0)
                rise = rng.uniform(0.15, 0.4) if young else rng.uniform(0.05, 0.3)
                leaf(sh, la + d, [(0.0, 0.0), (size * 0.5, size * rise), (size, size * (rise - 0.1))], oval(size * 0.46),
                     2, 2, GB_LEAF, shade_leaf(0.55), cup=0.3, flare=0.02, round_tip=1.0, twist=rng.uniform(-0.4, 0.4),
                     phase=i + j, base=tuple(at))
    if stage == "ripe":
        # clusters of big round pearl-white berries tucked at every stem's end, a little out and down among the leaves
        for i, (end, a, D) in enumerate(ends):
            for b in range(5 + i % 3):
                ba = a + b * TAU / 7 + i
                ring = 0.02 + 0.013 * (b % 2)
                c = end + D * 0.014 + Vector((ring * math.cos(ba), ring * math.sin(ba), 0.006 - 0.009 * (b % 3)))
                berry(sh, GB_BERRY, c, rng.uniform(0.0145, 0.0175))
    elif stage == "bloom":
        # growing: clusters of five small five-petal blush pink flowers at ten stems' ends, facing up and out
        for i, (end, a, D) in enumerate(ends[:10]):
            for b in range(5):
                ba = a + b * TAU / 5 + i
                ring = 0.0 if b == 0 else 0.03
                c = end + D * 0.01 + Vector((ring * math.cos(ba), ring * math.sin(ba), 0.016 - 0.008 * (b % 2)))
                start = len(sh.bm.verts)
                for p_ in range(5):
                    L = 0.028
                    leaf(sh, TAU * p_ / 5 + b, [(0.0, 0.0), (L * 0.5, L * 0.2), (L, L * 0.22)],
                         lambda t, L=L: 0.004 + 1.05 * L * math.sin(math.pi * min(1.0, 0.15 + t * 0.85)) ** 0.5, 2, 1,
                         GB_FLOWER, lambda t, a_: 0.92 + 0.08 * t, cup=0.15, round_tip=1.0)
                moved(sh, start, c, D * 0.4 + Vector((math.cos(ba), math.sin(ba), 0)) * 0.3 * (b > 0) + UP)
    finish(name, sh, mat, 3056)


for st in ("ripe", "leafy", "bloom"):
    dusk_melon(st)
for st in ("ripe", "leafy", "bloom"):
    glass_roses(st)
for st in ("ripe", "leafy", "bloom", "bare"):
    guard_berry(st)
