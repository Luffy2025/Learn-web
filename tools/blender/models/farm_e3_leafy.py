"""The farm's leafy travel crops (the farm rework's stage 3e3: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md "Stage 3e", T3e3.1). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9:
each stage its own silhouette, only ripe showing its produce), remade from farm_crops_8.py's sea kale, wasabi and flax:
real plants from the pet's trip places (not fantastical), in Sunrise's painterly look (docs/SUNRISE_NATURE_ART.md).

  crop_sea_kale          ripe: Pebble Bay's sea kale: a low wide rosette (about 0.44 m across, as wide as before: the
                         farm window's test finds a solid point of its picture over the next plot's soil) of broad,
                         deeply wavy blue-grey leaves (the sea's frosty colour, a faint purple at their feet), and over
                         its middle a loose dome of frothy white flower heads (tiny four-petalled flowers, green gaps
                         between) on branching stems, about 0.21 m: bigger than life and the brightest part.
                         (Not the cabbage or lettuce: blue-grey and darker, open, flat and wavy, the white froth broken
                         into many small heads on stems with gaps between, no smooth round head, no frilly green.)
  crop_sea_kale_leafy    young: a smaller rosette of crinkled blue-grey leaves standing up in a cup, no stems, about 0.1 m.
  crop_sea_kale_bloom    growing: the full rosette, the branching stems lower, tight pale green bud heads, no white.
  crop_wasabi            ripe: Mossy Bridge's wasabi: a fat knobbly lime-green rhizome standing at the foot (ringed
                         with leaf scars, bigger than life and the brightest part), round toothed heart-shaped leaves
                         held flat on long thin stalks from its top like little umbrellas, about 0.34 m.
                         (Not the taro: round flat leaves on green stalks, no dark arrow leaves, purple stalks or brown
                         corms; not the lotus: no water, no pink, the bright green club in the middle.)
  crop_wasabi_leafy      young: a small cluster of round leaves on short stalks, no rhizome, about 0.15 m.
  crop_wasabi_bloom      growing: the full umbrella of leaves, its stalks meeting low (the rhizome not yet showing),
                         arching sprays of small creamy-white, green-tinged flower clusters over them.
  crop_flax              ripe: Windmill Hill's flax: many slender upright stems with fine narrow leaves, each topped
                         with one or two big open sky-blue five-petalled flowers facing up (dark blue veins, a pale
                         eye), about 0.5 m. (Not the lavender: no grey mound, no dense purple spikes, flat open discs
                         on an airy see-through stand; not the bluebells: no strap leaves, no nodding bells.)
  crop_flax_leafy        young: a dense little tuft of upright shoots dressed in needle-fine leaves, about 0.2 m.
  crop_flax_bloom        growing: the full height stems, small pointed green buds at their tips, no blue.

No soil (the farm draws one shared mound under every crop). One material per crop, the same name, settings and picture
in all three looks (sea_kale_own, wasabi_own, flax_own: the game shares a material by name), two-sided, cut out (MASK)
as before.

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_e3_leafy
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
RIPE_TRIS = {}


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


def shade_leaf(lo, hi=0.95):
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.07 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.7


def rounded(w):
    """A petal still wide near its tip, so round_tip rounds it off."""
    return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * (0.08 + 0.84 * s)) ** 0.35


def roundleaf(w):
    """A round leaf (wasabi's): already wide at its notched foot, widest a little before the middle, round to its
    tip (an ellipse's outline)."""
    return lambda s: 0.003 + w * math.sqrt(max(0.0, 1 - ((s - 0.4) / 0.6) ** 2))


def moved(sh, start, at, axis_up):
    """Turn the verts made since `start` (built facing up at the origin) to face `axis_up`, and move them to `at`."""
    sh.bm.verts.ensure_lookup_table()
    q = UP.rotation_difference(Vector(axis_up).normalized())
    m = Matrix.Translation(Vector(at)) @ q.to_matrix().to_4x4()
    for v in sh.bm.verts[start:]:
        v.co = m @ v.co


def finish(name, sh, mat, stage):
    sh.done(mat)
    k.collide_none()
    base = name if stage == "ripe" else name[: -len(stage) - 1]
    budget = 1200 if stage == "ripe" else RIPE_TRIS.get(base, 1200)
    o = k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)
    if stage == "ripe":
        RIPE_TRIS[name] = k.triangles(o)


# ---------------------------------------------------------------------------
# Painting

def paint_petal(img, x0, y0, w, h, foot, mid, tip, seed, veins=7, vein=None, vein_amt=0.12, vein_len=1.0,
                mid_at=0.45):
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
    s = np.abs(np.sin((u - 0.5) * math.pi * veins * (1.2 - 0.4 * v)))
    vl = smooth(0.25, 0.0, s) * smooth(vein_len, vein_len * 0.2, v) * smooth(0.05, 0.2, v) * vein_amt
    vc = vein if vein is not None else foot
    col = col * (1 - vl[..., None]) + vc[None, None, :] * vl[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_florets(img, x0, y0, w, h, petal, eye, gap, seed, per=8, rows=8, size=0.4, lobes=4):
    """Tiny flowers packed in a head (sea kale's, wasabi's): each a little four-lobed star with a coloured eye, the
    head's darker green showing in the gaps between them (froth, not a cauliflower's solid curd)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    rng = np.random.default_rng(seed)
    ph = rng.uniform(0, TAU, (rows + 2, per + 2)).astype(np.float32)
    cell = ph[np.clip(np.floor(v).astype(int), 0, rows + 1), np.clip(np.floor(u + shift).astype(int), 0, per + 1)]
    d = np.sqrt(fu ** 2 + fv ** 2)
    th = np.arctan2(fv, fu) + cell
    r = size * (0.72 + 0.28 * np.cos(lobes * th))
    n = noise((h, w), seed, w * 0.3)
    body = smooth(r + 0.06, r - 0.02, d)
    col = gap[None, None, :] * (1 - body[..., None]) + (petal * (0.93 + 0.1 * n[..., None])) * body[..., None]
    e = smooth(0.1, 0.05, d)
    col = col * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (tight buds): u round, v along."""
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


def paint_rhizome(img, x0, y0, w, h, lo, hi, scar, seed, rings=9):
    """Wasabi's rhizome (u round, v up): lime green paling upward, ringed with uneven darker leaf scars and dotted with
    little knobs."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.35)
    col = lo[None, None, :] * (1 - v[..., None] ** 0.7) + hi[None, None, :] * (v[..., None] ** 0.7)
    col = col * (0.92 + 0.14 * n[..., None])
    rv = v * rings + 0.18 * np.sin(u * TAU * 3 + seed) + 0.12 * np.sin(u * TAU * 7 + 2 * seed)
    ring = smooth(0.14, 0.02, np.abs(rv - np.round(rv)))
    col = col * (1 - 0.55 * ring[..., None]) + scar[None, None, :] * (0.55 * ring[..., None])
    ku = u * 10 + (np.floor(rv) % 2) * 0.5
    kd = np.sqrt((ku - np.round(ku)) ** 2 * 0.6 + (rv - np.floor(rv) - 0.5) ** 2)
    knob = smooth(0.22, 0.08, kd) * 0.35
    col = col * (1 - knob[..., None]) + (hi * 1.08)[None, None, :] * knob[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


# ---------------------------------------------------------------------------
# Sea kale

KALE_LEAF, KALE_FLOWER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
KALE_BUD, KALE_STEM = (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def sea_kale_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the broad leaf (blue-grey, a narrow range, pale veins, a faint purple foot); right, top to bottom: the white
    # flower head (tiny four-petalled flowers, yellow-green eyes, green gaps: the brightest), the tight pale green bud
    # head, the stems (grey-green)
    paint_leaf(img, 0, 0, 256, 512, rgb("#5C8084"), rgb("#86A8A8"), rgb("#B8D0CC"), rgb("#6E9496"), 3301,
               veins=6, vein_slope=0.9, rib=0.07, rim_w=0.05, vein_w=0.014, mottle=0.08, foot=rgb("#76688A"),
               foot_len=0.16)
    paint_florets(img, 256, 256, 256, 256, rgb("#FCFBF2"), rgb("#E4DE9E"), rgb("#CAD6BC"), 3302, per=14, rows=5,
                  size=0.44)
    paint_dots(img, 256, 128, 256, 128, rgb("#9EB87E"), rgb("#C8DAA8"), rgb("#5E7A54"), 3303, per=10, rows=5,
               size=0.4)
    paint_band(img, 256, 0, 256, 128, rgb("#5E7E72"), rgb("#94AE98"), 3304, mottle=0.06, streaks=0.12)
    return shaded_material("sea_kale_own", make_image("sea_kale_pic", img), clip=True)


def kale_head(sh, at, r, rect, seed):
    """A flower (or bud) head: a low lumpy lens, flat-bottomed, the picture's tiny flowers over it."""
    p = random.Random(seed).uniform(0, TAU)
    lathe_grid(sh, [(0.0, -0.25 * r), (0.95 * r, 0.0), (0.7 * r, 0.42 * r), (0.0, 0.6 * r)], 6, rect,
               lambda s: 0.78 + 0.22 * s, at=tuple(at),
               wobble=lambda th, s: (1 + 0.14 * math.sin(3 * th + p) * math.sin(math.pi * s), 0.0))


def sea_kale(stage="ripe"):
    """stage: "ripe" (crop_sea_kale), "leafy" (crop_sea_kale_leafy: young, a small cupped rosette) or "bloom"
    (crop_sea_kale_bloom: growing, the stems lower with tight pale green bud heads, no white)."""
    k.empty_scene()
    rng = random.Random(3311)
    mat = sea_kale_material()
    name = staged("crop_sea_kale", stage)
    sh = Sheet(name)
    if stage == "leafy":
        # young: crinkled leaves standing up in a cup
        for i in range(7):
            a = TAU * i / 7 + rng.uniform(-0.2, 0.2)
            L = rng.uniform(0.12, 0.15)
            leaf(sh, a, [(0.0, 0.0), (L * 0.3, L * 0.45), (L * 0.75, L * 0.55), (L, L * 0.4)], oval(L * 0.7), 3, 4,
                 KALE_LEAF, shade_leaf(0.62), cup=0.4, flare=0.1, ruffle=0.01, waves=4.0, round_tip=0.7,
                 twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, 0.005))
        for i in range(3):
            a = TAU * i / 3 + 0.5
            L = 0.075
            leaf(sh, a, [(0.0, 0.0), (L * 0.2, L * 0.6), (L * 0.5, L * 0.95)], oval(L * 0.75), 2, 3, KALE_LEAF,
                 shade_leaf(0.7), cup=0.5, ruffle=0.006, waves=3.0, round_tip=0.7, phase=i, base=(0, 0, 0.005))
        finish(name, sh, mat, stage)
        return
    # the rosette: broad deeply wavy blue-grey leaves lying open, low and wide
    for i in range(10):
        a = TAU * i / 10 + rng.uniform(-0.12, 0.12)
        L = rng.uniform(0.215, 0.24)
        leaf(sh, a, [(0.0, 0.0), (L * 0.42, L * 0.3), (L * 0.75, L * 0.2), (L, L * 0.04)], oval(L * 0.64), 3, 4,
             KALE_LEAF, shade_leaf(0.6), cup=0.22, flare=0.12, ruffle=0.017, waves=4.5, round_tip=0.7,
             twist=rng.uniform(-0.3, 0.3), phase=i * 1.7, base=(0, 0, 0.01))
    # inner leaves, more upright, round the stems' foot
    for i in range(4):
        a = TAU * i / 4 + 0.4 + rng.uniform(-0.15, 0.15)
        L = rng.uniform(0.12, 0.14)
        leaf(sh, a, [(0.0, 0.0), (L * 0.3, L * 0.5), (L * 0.7, L * 0.55), (L, L * 0.35)], oval(L * 0.66), 3, 4,
             KALE_LEAF, shade_leaf(0.66), cup=0.35, flare=0.1, ruffle=0.01, waves=3.5, round_tip=0.7,
             twist=rng.uniform(-0.3, 0.3), phase=i, base=(0, 0, 0.012))
    # the stems: five from the middle, each branching into three heads, a loose dome (bloom: lower, smaller heads)
    ripe = stage == "ripe"
    frng = random.Random(3321)
    lift = 1.0 if ripe else 0.74
    for i in range(5):
        a = TAU * i / 5 + frng.uniform(-0.25, 0.25)
        D = Vector((math.cos(a), math.sin(a), 0))
        T = Vector((-D.y, D.x, 0))
        root = Vector((0, 0, 0.03))
        fork = D * frng.uniform(0.035, 0.05) + UP * (0.12 * lift + frng.uniform(0.0, 0.015))
        stalk(sh, [root, root.lerp(fork, 0.5) + D * 0.006, fork], [0.0055, 0.0048, 0.004], 4, KALE_STEM,
              lambda s: 0.75 + 0.2 * s)
        for j, (side, out, up) in enumerate(((-1, 0.6, 0.03), (1, 0.6, 0.032), (0, 1.0, 0.05))):
            tip = fork + D * (0.03 * out) + T * (0.03 * side) + UP * (up * lift + frng.uniform(-0.006, 0.006))
            stalk(sh, [fork, tip], [0.003, 0.0026], 3, KALE_STEM, lambda s: 0.8 + 0.15 * s)
            if ripe:
                kale_head(sh, tip + UP * 0.004, frng.uniform(0.035, 0.039), KALE_FLOWER, 3330 + i * 3 + j)
            else:
                kale_head(sh, tip + UP * 0.003, frng.uniform(0.019, 0.022), KALE_BUD, 3330 + i * 3 + j)
    finish(name, sh, mat, stage)


# ---------------------------------------------------------------------------
# Wasabi

WAS_LEAF, WAS_ROOT = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
WAS_FLOWER, WAS_BASE, WAS_STALK = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def wasabi_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the round leaf (a quiet mid green, a narrow range, toothed edge, a notch at its foot); right, top to bottom:
    # the rhizome (lime green ringed with leaf scars: the brightest), the flower cluster (creamy white, green-tinged)
    # and the stalks' foot (dark green), the stalks (green)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3E7E36"), rgb("#5E9C48"), rgb("#8CBC6A"), rgb("#4A8A3E"), 3401,
               veins=6, vein_slope=0.6, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.07, frill=11, cut=0.05)
    yy, xx = np.mgrid[0:512, 0:256].astype(np.float32)
    u = (xx + 0.5) / 256
    v = (yy + 0.5) / 512
    a = np.abs(u - 0.5) * 2
    notch = smooth(0.0, 0.02, 0.1 * (1 - a / 0.3) - v)  # (a small V at its foot, where the stalk meets it)
    img[0:512, 0:256, 3] *= (1 - notch)
    paint_rhizome(img, 256, 256, 256, 256, rgb("#86B654"), rgb("#CDE79A"), rgb("#5E8A3A"), 3402)
    paint_florets(img, 256, 128, 128, 128, rgb("#F4F4E2"), rgb("#C4D488"), rgb("#A8C088"), 3403, per=10, rows=4,
                  size=0.42)
    paint_band(img, 384, 128, 128, 128, rgb("#3A6A30"), rgb("#5E8A44"), 3404, mottle=0.05, streaks=0.15)
    paint_band(img, 256, 0, 256, 128, rgb("#5A944A"), rgb("#8EBE6A"), 3405, mottle=0.05, streaks=0.12)
    return shaded_material("wasabi_own", make_image("wasabi_pic", img), clip=True)


def wasabi_leaf(sh, rng, top, a, size, i, tilt=0.0):
    """A round toothed leaf held up flat like an umbrella: the stalk meets it at its notch, a little in from its foot,
    so it spreads round the stalk's top."""
    leaf(sh, a, [(-size * 0.1, size * 0.02), (size * 0.4, size * (0.06 + tilt)), (size * 0.9, -size * (0.02 - tilt))],
         roundleaf(size * 1.05), 4, 5, WAS_LEAF, shade_leaf(0.68), cup=0.28, flare=0.12, ruffle=0.004, waves=3.0,
         round_tip=0.5, twist=rng.uniform(-0.2, 0.2), phase=i, base=tuple(top))


def wasabi(stage="ripe"):
    """stage: "ripe" (crop_wasabi), "leafy" (crop_wasabi_leafy: young, round leaves on short stalks, no rhizome) or
    "bloom" (crop_wasabi_bloom: growing, the stalks meeting low, sprays of creamy flower clusters, no rhizome)."""
    k.empty_scene()
    rng = random.Random(3411)
    mat = wasabi_material()
    name = staged("crop_wasabi", stage)
    sh = Sheet(name)
    if stage == "leafy":
        for i in range(6):
            a = TAU * i / 6 + rng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            foot = Vector((0, 0, 0.0))
            top = D * rng.uniform(0.035, 0.055) + UP * rng.uniform(0.09, 0.13)
            stalk(sh, [foot, foot.lerp(top, 0.5) + UP * 0.015, top], [0.0035, 0.003, 0.0026], 3, WAS_STALK,
                  lambda s: 0.75 + 0.25 * s)
            wasabi_leaf(sh, rng, top, a + rng.uniform(-0.3, 0.3), rng.uniform(0.06, 0.07), i, tilt=0.06)
        finish(name, sh, mat, stage)
        return
    ripe = stage == "ripe"
    if ripe:
        # the fat knobbly rhizome standing at the foot, leaning a little, a small offset at its side
        start = len(sh.bm.verts)
        lathe_grid(sh, [(0.0, -0.02), (0.03, -0.012), (0.038, 0.02), (0.04, 0.055), (0.036, 0.085), (0.028, 0.108),
                        (0.0, 0.12)], 8, WAS_ROOT, lambda s: 0.72 + 0.28 * s,
                   wobble=lambda th, s: (1 + 0.1 * math.sin(5 * th + 7 * s) * math.sin(math.pi * s), 0.0))
        moved(sh, start, Vector((0, 0, 0)), Vector((0.12, -0.15, 1.0)))
        lathe_grid(sh, [(0.0, -0.01), (0.017, 0.0), (0.02, 0.025), (0.012, 0.045), (0.0, 0.052)], 6, WAS_ROOT,
                   lambda s: 0.7 + 0.28 * s, at=(-0.045, 0.02, 0.0))
        crown = Vector((0.012, -0.016, 0.11))
    else:
        # growing: the stalks' dark foot low among them, no rhizome showing yet
        lathe_grid(sh, [(0.0, -0.01), (0.016, 0.0), (0.014, 0.03), (0.0, 0.045)], 6, WAS_BASE,
                   lambda s: 0.75 + 0.2 * s)
        crown = Vector((0, 0, 0.035))
    # round leaves held up flat on long thin stalks, like little umbrellas, round and above the crown
    nl = 13 if ripe else 8
    for i in range(nl):
        a = TAU * i / nl * 3 % TAU + rng.uniform(-0.2, 0.2)
        D = Vector((math.cos(a), math.sin(a), 0))
        H = (rng.uniform(0.13, 0.19) if i % 3 else rng.uniform(0.07, 0.1)) + (0.0 if ripe else 0.1)
        top = crown * (1.0 if ripe else 0.0) + D * rng.uniform(0.06, 0.1) + UP * H
        stalk(sh, [crown, crown.lerp(top, 0.5) + UP * 0.03 - D * 0.01, top], [0.0042, 0.0036, 0.003], 3, WAS_STALK,
              lambda s: 0.75 + 0.25 * s)
        wasabi_leaf(sh, rng, top, a + rng.uniform(-0.25, 0.25), rng.uniform(0.085, 0.1), i)
    if not ripe:
        # sprays of small creamy flower clusters arching up and out between the leaves
        frng = random.Random(3421)
        for i in range(5):
            a = TAU * i / 5 + 0.3 + frng.uniform(-0.2, 0.2)
            D = Vector((math.cos(a), math.sin(a), 0))
            tip = D * frng.uniform(0.09, 0.12) + UP * frng.uniform(0.28, 0.32)
            mid = crown + D * 0.03 + UP * 0.17
            stalk(sh, [crown, mid, tip], [0.003, 0.0026, 0.0022], 3, WAS_STALK, lambda s: 0.8 + 0.2 * s)
            for j, (t, r) in enumerate(((1.0, 0.022), (0.6, 0.016))):
                at = mid.lerp(tip, t) if t < 1 else tip
                at = at + D * 0.012 * j + UP * 0.006
                lathe_grid(sh, [(0.0, -0.6 * r), (0.9 * r, -0.1 * r), (0.8 * r, 0.45 * r), (0.0, 0.8 * r)], 6,
                           WAS_FLOWER, lambda s: 0.8 + 0.2 * s, at=tuple(at))
    finish(name, sh, mat, stage)


# ---------------------------------------------------------------------------
# Flax

FLAX_LEAF, FLAX_PETAL = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
FLAX_BUD, FLAX_STEM = (0.5, 0.25, 1.0, 0.5), (0.5, 0.0, 1.0, 0.25)


def flax_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: the needle-fine leaf (a soft blue-green, a narrow range); right, top to bottom: the petal (a pale eye at
    # its foot, sky blue, dark blue veins: the brightest), the bud (green, paler at its tip), the stems (green)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4A7A52"), rgb("#6E9C70"), rgb("#9CC09A"), rgb("#5A8A5E"), 3501,
               veins=0, rib=0.08, rim_w=0.03, mottle=0.06)
    paint_petal(img, 256, 256, 256, 256, rgb("#EEF2D6"), rgb("#86BAF2"), rgb("#A6CEF8"), 3502, veins=7,
                vein=rgb("#3E6CC4"), vein_amt=0.45, vein_len=0.95, mid_at=0.22)
    paint_band(img, 256, 128, 256, 128, rgb("#4E7E44"), rgb("#A8C88A"), 3503, mottle=0.05, streaks=0.2, power=0.8)
    paint_band(img, 256, 0, 256, 128, rgb("#557F45"), rgb("#86AE6E"), 3504, mottle=0.05, streaks=0.12)
    return shaded_material("flax_own", make_image("flax_pic", img), clip=True)


def flax_flower(sh, rng, at, face, s=1.0):
    """An open flax flower built facing up, turned to `face`: five broad round-tipped petals in a shallow saucer."""
    start = len(sh.bm.verts)
    p0 = rng.uniform(0, TAU)
    for p in range(5):
        L = 0.027 * s
        leaf(sh, p0 + p * TAU / 5, [(0.0, 0.0), (L * 0.55, L * 0.2), (L, L * 0.26)], rounded(0.026 * s), 1, 2,
             FLAX_PETAL, lambda t, a_: 0.82 + 0.18 * t, cup=0.15, round_tip=1.0, phase=p)
    moved(sh, start, at, face)


def flax(stage="ripe"):
    """stage: "ripe" (crop_flax), "leafy" (crop_flax_leafy: young, a dense tuft of leafy shoots) or "bloom"
    (crop_flax_bloom: growing, the full stems with small green buds at their tips, no blue)."""
    k.empty_scene()
    rng = random.Random(3511)
    mat = flax_material()
    name = staged("crop_flax", stage)
    sh = Sheet(name)
    young = stage == "leafy"
    n = 26 if young else 20
    for i in range(n):
        a = 2.39996 * i + rng.uniform(-0.3, 0.3)
        D = Vector((math.cos(a), math.sin(a), 0))
        f = math.sqrt((i + 0.5) / n)
        foot = D * (0.05 * f) - UP * 0.01
        if young:
            H = rng.uniform(0.13, 0.2)
            top = foot + UP * H + D * (0.02 + 0.03 * f)
        else:
            H = rng.uniform(0.38, 0.47)
            top = foot + UP * H + D * (0.03 + 0.055 * f)
        stalk(sh, [foot, foot.lerp(top, 0.5) + D * 0.006, top], [0.0032, 0.0028, 0.0022], 3, FLAX_STEM,
              lambda s: 0.8 + 0.2 * s)
        # fine narrow leaves up the stem (young: thick with them, pointing up)
        for j, t in enumerate((0.25, 0.42, 0.58, 0.74, 0.9) if young else (0.3, 0.6)):
            L = rng.uniform(0.028, 0.036) if young else rng.uniform(0.045, 0.055)
            leaf(sh, a + j * 2.4 + rng.uniform(-0.4, 0.4), [(0.0, 0.0), (L * 0.5, L * 0.45), (L * 0.8, L * 0.75)],
                 lambda s: 0.0065 * (1 - 0.75 * s), 1, 2, FLAX_LEAF, shade_leaf(0.7), cup=0.0, round_tip=0.0,
                 base=tuple(foot.lerp(top, t)))
        if young:
            continue
        # a flower (or bud) at the top, and on some stems a second on a short side branch
        heads = [(top, D)]
        if i % 2 == 0:
            T = Vector((-D.y, D.x, 0)) * (1 if i % 4 else -1)
            side = top - UP * 0.04 + D * 0.025 + T * 0.03
            br = foot.lerp(top, 0.82)
            stalk(sh, [br, side], [0.0022, 0.0018], 3, FLAX_STEM, lambda s: 0.85)
            heads.append((side, (D + T).normalized()))
        for at, out in heads:
            face = UP + out * 0.45
            if stage == "ripe":
                flax_flower(sh, rng, at + UP * 0.003, face, s=rng.uniform(1.08, 1.2))
            else:
                start = len(sh.bm.verts)
                lathe_grid(sh, [(0.0025, 0.0), (0.0065, 0.008), (0.005, 0.017), (0.0, 0.025)], 4, FLAX_BUD,
                           lambda s: 0.8 + 0.2 * s)
                moved(sh, start, at, UP + out * 0.25)
    finish(name, sh, mat, stage)


for st in ("ripe", "leafy", "bloom"):
    sea_kale(st)
for st in ("ripe", "leafy", "bloom"):
    wasabi(st)
for st in ("ripe", "leafy", "bloom"):
    flax(st)
