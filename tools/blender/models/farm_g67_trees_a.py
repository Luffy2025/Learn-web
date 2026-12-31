"""The farm's macadamia, lychee and starfruit, remade with their growing stages (the farm rework's stage 3d: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and branches, no flowers or fruit) and its "bloom" look (growing: its flowers, never the ripe
produce's colour). Three little trees, each told apart by its outline first, already as young: the macadamia a dense
pointed pyramid (a little fir's outline, its leaves holly-edged), the lychee a low wide dome sitting near the ground,
the starfruit a weeping crown (a round top, long strands of small leaflets hanging round it like a curtain). None is
grade 5's peach vase, cherry lollipop, mango umbrella, pomegranate shrub or low wide fig, nor the avocado's full round
crown, nor sheet 2's mandarins' or moon cake blossom's round leafy balls. Grade 6 and 7's crops have no soil of their own: the farm draws its shared mound under them; the foot at the soil
(z = 0). Made with crop_kit.py's helpers (as farm_crops_10.py's and farm_crops_11.py's, which built these crops before).

  crop_macadamia          a young macadamia tree (about 0.58 m, 0.43 m across): a dense pointed pyramid of long dark
                          holly-edged leaves over a dark leafy body (never see-through), on a short trunk; strings of
                          big round lime-green husks hanging from its skirt, several split to show the glossy brown
                          nut (the brightest part).
  crop_macadamia_leafy    young: a small dense pyramid of holly-edged leaves on a stub of trunk (the pyramid already).
  crop_macadamia_bloom    growing: the pyramid with long cream flower tassels hanging all round it (never green or
                          brown).
  crop_lychee             a young lychee tree (about 0.5 m, 0.5 m across): a low wide dome of glossy pointed leaves
                          coming nearly to the ground (a dark leafy body under them), a short trunk forking under it;
                          bunches of big bumpy rose-red lychees sitting out on the dome (the brightest part).
  crop_lychee_leafy       young: a small low dome of leaves on a short stem (the dome already).
  crop_lychee_bloom       growing: the dome with branched yellow-green flower sprays standing up all over it (never red).
  crop_starfruit          a young starfruit tree (about 0.59 m, 0.4 m across): a trunk under a round crown, long strands
                          of small oval leaflets weeping from it all round (its outline a bell with a ragged hanging
                          fringe); big golden five-ridged star fruit hanging out at its front (the brightest part).
  crop_starfruit_leafy    young: a thin stem with a small tuft and a few arching strands of leaflets weeping from it
                          (the weeping crown already).
  crop_starfruit_bloom    growing: the weeping crown with small pink-purple flower clusters along its strands (never
                          gold).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage, so they never clash):
  macadamia_own   the macadamia's leaves, leafy body, husks, nuts, tassels and bark
  lychee_own      the lychee's leaves, leafy body, fruit, flower sprays and bark
  starfruit_own   the starfruit's leaflets, leafy body, fruit, flowers and bark

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like the
farm's other crops (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g67_trees_a
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, leaf, make_image, noise, paint_band,  # noqa: E402
                      paint_leaf, rgb, shaded_material, smooth, stalk)

opts = k.args()


def staged(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


def leaf_shade(lo, hi=0.92):
    """A leaf's soft shading in a narrow range (never bright): darker at its foot."""
    return lambda s, a: (lo + (hi - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)


def oval(w):
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.7


def lance(w):
    """A long narrow leaf: widest a third along, a long point."""
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.8 * (1.1 - 0.3 * s)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (a painted flower cluster, see-through outside it) at c, facing n."""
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


def upright_card(sh, rect, foot, up, size, turn, shade=0.95):
    """A square picture card standing on `foot` along `up` (the picture's foot at the bottom), turned by `turn`
    round it: two crossed at right angles read as a spray from every side."""
    up = Vector(up).normalized()
    side = Vector((math.cos(turn), math.sin(turn), 0))
    side = (side - up * side.dot(up)).normalized()
    h = size / 2
    u0, v0, u1, v1 = rect
    foot = Vector(foot)
    pts = [[foot - side * h, foot + side * h], [foot - side * h + up * size, foot + side * h + up * size]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    g = (shade, shade, shade)
    sh.grid(pts, uvs, [[g, g], [g, g]])


def leaf_at(sh, rng, rect, a, at, L, el, w, shape, lo, nv=2, cup=0.26, droop=0.0, ruffle=0.0, waves=2.0):
    """A leaf from `at` towards azimuth a at elevation el (radians), its tip dropping by droop (of its length)."""
    ce, se = math.cos(el), math.sin(el)
    leaf(sh, a, [(0.0, 0.0), (L * 0.5 * ce, L * (0.5 * se + 0.04)), (L * ce, L * (se - droop))], shape(w), 2, nv, rect,
         leaf_shade(lo), cup=cup, flare=0.1, ruffle=ruffle, waves=waves, round_tip=0.6, twist=rng.uniform(-0.4, 0.4),
         phase=rng.uniform(0, 6), base=tuple(at))


# ---------------------------------------------------------------------------
# Painters

def paint_shine(img, x0, y0, w, h, lo, hi, spec, seed, at=(0.3, 0.7), size=0.16):
    """A glossy skin: dark below, lighter above, one bright highlight."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    n = noise((h, w), seed, w * 0.3)
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.94 + 0.1 * n[..., None])
    sh = smooth(size, size * 0.15, np.sqrt((u - at[0]) ** 2 * 3 + (v - at[1]) ** 2))
    col = col * (1 - 0.8 * sh[..., None]) + spec[None, None, :] * (0.8 * sh[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_dots(img, x0, y0, w, h, base, dot, rim, seed, per=10, rows=12, size=0.42):
    """Round lumps packed close (a lychee's bumpy skin): u round, v along."""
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


def paint_packed(img, x0, y0, w, h, gap, flower, eye, seed, per=12, rows=6, size=0.46, tip=None):
    """A tassel's surface: small flowers packed close (a darker colour between them); tip: a colour its end fades to."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v) - 0.5
    d = np.sqrt(fu ** 2 + fv ** 2)
    n = noise((h, w), seed, w * 0.3)
    fl = flower[None, None, :] * (0.93 + 0.12 * n[..., None])
    if tip is not None:
        t = smooth(0.4, 1.0, (yy + 0.5) / h)[..., None]
        fl = fl * (1 - t) + tip[None, None, :] * t
    body = smooth(size, size - 0.16, d)
    col = gap[None, None, :] * (1 - body[..., None]) + fl * body[..., None]
    e = smooth(0.11, 0.04, d)
    col = col * (1 - 0.6 * e[..., None]) + eye[None, None, :] * (0.6 * e[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_clump(img, x0, y0, w, h, dark, mid, light, seed, strokes=70):
    """A crown's leafy body: deep mottled green with leaf-shaped lighter strokes (seen only between the leaves)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    n = noise((h, w), seed, w * 0.25)
    col = dark[None, None, :] * (1 - n[..., None]) + mid[None, None, :] * n[..., None]
    for _ in range(strokes):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        ang = rng.uniform(0, math.pi)
        L, W = rng.uniform(0.08, 0.14) * w, rng.uniform(0.025, 0.045) * w
        dx = (xx - cx + w / 2) % w - w / 2
        dy = yy - cy
        p = dx * math.cos(ang) + dy * math.sin(ang)
        q = -dx * math.sin(ang) + dy * math.cos(ang)
        m = smooth(1.0, 0.75, np.sqrt((p / L) ** 2 + (q / W) ** 2)) * rng.uniform(0.35, 0.7)
        col = col * (1 - m[..., None]) + light[None, None, :] * m[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def holly_edge(img, x0, y0, w, h, spines=6, depth=0.3):
    """Cut a holly leaf's spiny edge out of a painted leaf (see-through between the spines)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    ph = v * spines + 0.25
    tri = np.abs(ph - np.floor(ph) - 0.5) * 2  # (1 at a spine's point, 0 in the notch between)
    bside = 1 - depth * (1 - tri) * smooth(0.02, 0.12, v)
    img[y0:y0 + h, x0:x0 + w, 3] *= np.clip((bside - a) / 0.03, 0, 1)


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
        e = smooth(0.24, 0.14, r)
        c = c * (1 - e[..., None]) + eye[None, None, :] * e[..., None]
        sa = np.cos(th * 10) * 0.5 + 0.5
        st = smooth(0.06, 0.0, np.abs(r - 0.3)) * smooth(0.6, 0.9, sa)
        c = c * (1 - st[..., None]) + stamen[None, None, :] * st[..., None]
        col = np.where(inside[..., None], c, col)
        alpha = np.maximum(alpha, inside.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_spray(img, x0, y0, w, h, stem, buds, seed):
    """A branched flower spray on a see-through card (its foot at the bottom middle): a stem, side branches shorter
    towards the top, tiny round flowers in puffs along them (buds: their colours, mixed)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = np.zeros((h, w, 3), np.float32)
    alpha = np.zeros((h, w), np.float32)

    def line(p, q, r, c):
        nonlocal col, alpha
        px, py = p
        qx, qy = q
        dx, dy = qx - px, qy - py
        t = np.clip(((u - px) * dx + (v - py) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        d = np.sqrt((u - px - t * dx) ** 2 + (v - py - t * dy) ** 2)
        m = d < r
        col = np.where(m[..., None], c[None, None, :], col)
        alpha = np.maximum(alpha, m.astype(np.float32))

    line((0.5, 0.0), (0.5, 0.9), 0.022, stem)
    dots = []
    for j in range(7):
        y = 0.16 + 0.11 * j
        side = 1 if j % 2 else -1
        reach = 0.36 * (1 - 0.8 * (y - 0.16) / 0.7)
        end = (0.5 + side * reach, y + 0.12)
        line((0.5, y), end, 0.014, stem)
        for t in np.linspace(0.25, 1.0, 4):
            dots.append((0.5 + side * reach * t, y + 0.12 * t))
    for y in np.linspace(0.3, 0.95, 6):
        dots.append((0.5, y))
    for cx, cy in dots:
        for _ in range(3):
            ox, oy = rng.uniform(-0.04, 0.04), rng.uniform(-0.04, 0.04)
            r = rng.uniform(0.028, 0.042)
            c = buds[rng.integers(len(buds))]
            dd = np.sqrt((u - cx - ox) ** 2 + (v - cy - oy) ** 2)
            m = dd < r
            shade = (0.82 + 0.25 * np.clip(1 - dd / r, 0, 1))[..., None]
            col = np.where(m[..., None], c[None, None, :] * shade, col)
            alpha = np.maximum(alpha, m.astype(np.float32))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


# ---------------------------------------------------------------------------
# Macadamia: a dense pointed pyramid of holly-edged leaves

MC_LEAF, MC_BARK, MC_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
MC_TASSEL, MC_HUSK, MC_NUT = (0.5, 0.25, 1.0, 0.5), (0.5, 0.5, 1.0, 0.75), (0.5, 0.75, 1.0, 1.0)


def macadamia_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a long dark leaf, its holly edge cut in spines (deep green in a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1F4624"), rgb("#33623A"), rgb("#4E7A4A"), rgb("#28542C"), 1033,
               veins=6, vein_slope=0.9, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05)
    holly_edge(img, 0, 0, 256, 512, spines=7, depth=0.32)
    paint_band(img, 256, 0, 128, 128, rgb("#4E3828"), rgb("#7A5E48"), 1035, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#142E16"), rgb("#224424"), rgb("#3C643A"), 1037)
    # (the tassels: tiny cream flowers packed close, a warm green-cream between, paler at the tip)
    paint_packed(img, 256, 128, 256, 128, rgb("#B4AE82"), rgb("#F4ECD0"), rgb("#D8C49A"), 1038, per=10, rows=8,
                 size=0.46, tip=rgb("#FBF6E4"))
    # (the husk: a bright lime green, glossy; the nut: a warm glossy brown)
    paint_shine(img, 256, 256, 256, 128, rgb("#8CC24C"), rgb("#D2EE8A"), rgb("#F6FCE0"), 1034, at=(0.35, 0.7), size=0.2)
    paint_shine(img, 256, 384, 256, 128, rgb("#7A4626"), rgb("#B87C44"), rgb("#F6DCB8"), 1036, at=(0.4, 0.65), size=0.22)
    return shaded_material("macadamia_own", make_image("macadamia_pic", img), clip=True)


def macadamia(stage="ripe"):
    """stage: "ripe" (crop_macadamia), "leafy" (young: a small dense pyramid) or "bloom" (growing: the pyramid with
    long cream tassels hanging)."""
    k.empty_scene()
    rng = random.Random(1031)
    mat = macadamia_material()
    name = staged("crop_macadamia", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731
    leafy = stage == "leafy"
    sc = 0.58 if leafy else (1.0 if stage == "ripe" else 0.96)
    z0, z1, R0 = 0.09 * sc, 0.52 * sc, 0.14 * sc  # (the pyramid's skirt, its point, its skirt's radius)

    def rad(z):
        return R0 * max(0.0, (z1 - z) / (z1 - z0)) ** 0.95

    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, z0 + 0.04)), Vector((0, 0, z1 - 0.06 * sc))],
          [0.02 * sc + 0.004, 0.016 * sc + 0.003, 0.006], 6, MC_BARK, bark)
    # (the dark leafy body: a cone, never see-through)
    prof = [(0.0, z0 - 0.01), (R0 * 0.85, z0), (R0 * 0.9, z0 + 0.03 * sc)] + \
           [(rad(z) * 0.76, z) for z in (z0 + 0.1 * sc, z0 + 0.2 * sc, z0 + 0.3 * sc)] + [(0.0, z1 - 0.01)]
    lathe_grid(sh, prof, 9, MC_BODY, lambda s: 0.6 + 0.4 * s)
    # long holly-edged leaves all over the cone, pointing out and a little down (up near the point)
    n = 54 if leafy else 100
    for i in range(n):
        t = (i + 0.5) / n
        z = z0 + (z1 - z0) * (1 - math.sqrt(1 - t * 0.97))  # (more leaves low down, where the cone is wide)
        a = i * 2.39996 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        f = (z - z0) / (z1 - z0)
        at = Vector((0, 0, z)) + D * rad(z) * rng.uniform(0.66, 0.92)
        L = (0.1 - 0.035 * f) * (0.75 if leafy else 1.0) * rng.uniform(0.9, 1.1)
        leaf_at(sh, rng, MC_LEAF, a, at, L, -0.3 + 0.8 * f + rng.uniform(-0.15, 0.15), 0.044 * (0.8 if leafy else 1),
                lance, 0.6 + 0.12 * f, cup=0.3, droop=0.1, ruffle=0.006, waves=3.0)
    # (the point: a few leaves standing straight up)
    for j in range(4):
        a = TAU * j / 4 + 0.4
        leaf_at(sh, rng, MC_LEAF, a, Vector((0, 0, z1 - 0.05 * sc)), 0.07 * sc + 0.02, 1.25, 0.028, lance, 0.7)
    if stage == "ripe":
        # strings of big round lime-green husks hanging from the skirt, some split to show the brown nut
        for j in range(6):
            a = -math.pi / 2 + (j - 2.5) * 0.7 + rng.uniform(-0.1, 0.1)
            D = Vector((math.cos(a), math.sin(a), 0))
            zt = z0 + 0.06 + 0.07 * (j % 2)
            top = Vector((0, 0, zt)) + D * rad(zt) * 1.0
            stalk(sh, [top, top + D * 0.05 - UP * 0.09], [0.0025, 0.002], 3, MC_BARK, lambda s: 0.7)
            for q in range(3):
                at = top + D * (0.05 + 0.008 * q) - UP * (0.025 + 0.04 * q) + \
                    Vector((-D.y, D.x, 0)) * (0.014 * (1 if q % 2 else -1))
                ball(sh, MC_HUSK, at, 0.03, sides=6, rows=4, shade=lambda s: 0.66 + 0.34 * s)
                if (j + q) % 3 == 0:
                    out = (D * 0.9 + UP * 0.35 + Vector((0.3, -0.5, 0))).normalized()
                    ball(sh, MC_NUT, at + out * 0.018, 0.021, sides=6, rows=4, shade=lambda s: 0.7 + 0.3 * s)
    elif stage == "bloom":
        # long cream tassels hanging all round the pyramid, from its skirt up to its middle
        for i in range(26):
            t = (i + 0.5) / 26
            z = z0 + 0.03 + 0.26 * t
            a = i * 2.39996 + 0.7
            D = Vector((math.cos(a), math.sin(a), 0))
            top = Vector((0, 0, z)) + D * (rad(z) + 0.035)
            L = rng.uniform(0.1, 0.13) * (1 - 0.3 * t)
            bend = top + D * 0.025 - UP * L * 0.45
            stalk(sh, [top, bend, bend + D * 0.008 - UP * L * 0.55], [0.007, 0.011, 0.005], 5, MC_TASSEL,
                  lambda s: 0.8 + 0.2 * s)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Lychee: a low wide dome

LY_LEAF, LY_BARK, LY_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
LY_SPRAY, LY_SPRAY2, LY_FRUIT = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)


def lychee_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a glossy pointed leaflet (a mid-deep green in a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#224C26"), rgb("#3A6E36"), rgb("#56844C"), rgb("#2A562C"), 1043,
               veins=6, vein_slope=1.0, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_band(img, 256, 0, 128, 128, rgb("#4E3828"), rgb("#7A5E48"), 1046, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#18381A"), rgb("#28502A"), rgb("#4E7C48"), 1047, strokes=160)
    # (the flower sprays: tiny yellow-green flowers in puffs on branched stems)
    buds = [rgb("#D6DC7A"), rgb("#C2CE62"), rgb("#E6E6A0"), rgb("#AEC058")]
    paint_spray(img, 256, 128, 128, 128, rgb("#6E8A3E"), buds, 1048)
    paint_spray(img, 384, 128, 128, 128, rgb("#6E8A3E"), buds, 1049)
    # (the fruit: bumpy rose-red skin)
    paint_dots(img, 256, 256, 256, 256, rgb("#F45C6C"), rgb("#FFC4C6"), rgb("#A82A3C"), 1044, per=8, rows=8, size=0.4)
    return shaded_material("lychee_own", make_image("lychee_pic", img), clip=True)


def lychee(stage="ripe"):
    """stage: "ripe" (crop_lychee), "leafy" (young: a small low dome) or "bloom" (growing: the dome with yellow-green
    flower sprays standing up all over it)."""
    k.empty_scene()
    rng = random.Random(1041)
    mat = lychee_material()
    name = staged("crop_lychee", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731
    leafy = stage == "leafy"
    sc = 0.56 if leafy else (1.0 if stage == "ripe" else 0.96)
    c = Vector((0, 0, 0.19 * sc))  # (the dome's middle: its skirt a little below, near the ground)
    RX, RZ = 0.2 * sc, 0.28 * sc

    def surf(phi, a):
        """A point on the dome (phi its elevation from the middle) and its outward direction."""
        n = Vector((math.cos(phi) * math.cos(a) / RX, math.cos(phi) * math.sin(a) / RX, math.sin(phi) / RZ))
        p = c + Vector((math.cos(phi) * math.cos(a) * RX, math.cos(phi) * math.sin(a) * RX, math.sin(phi) * RZ))
        return p, n.normalized()

    # (a short trunk forking into four branches under the dome)
    fork = Vector((0, 0, 0.07 * sc))
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.004, 0, 0.03 * sc)), fork], [0.022 * sc + 0.004, 0.02 * sc + 0.003,
                                                                           0.018 * sc + 0.002], 6, LY_BARK, bark)
    for i in range(4):
        a = TAU * i / 4 + 0.5
        D = Vector((math.cos(a), math.sin(a), 0))
        stalk(sh, [fork, fork + (D * 0.07 + UP * 0.07) * sc, fork + (D * 0.11 + UP * 0.15) * sc], [0.012, 0.009, 0.006],
              4, LY_BARK, bark)
    # (the dark leafy body: a low dome, never see-through)
    prof = [(0.0, -0.02 * sc), (RX * 0.82, -0.01 * sc), (RX * 0.9, 0.04 * sc), (RX * 0.8, RZ * 0.55), (RX * 0.5, RZ * 0.86),
            (0.0, RZ * 0.95)]
    lathe_grid(sh, prof, 11, LY_BODY, lambda s: 0.6 + 0.4 * s, at=tuple(c),
               wobble=lambda th, s: (1 + 0.07 * math.sin(5 * th + 3 * s) * math.sin(math.pi * s), 0.012 * math.sin(7 * th)))
    # glossy pointed leaves all over the dome, the skirt's drooping out low
    n = 50 if leafy else 100
    for i in range(n):
        t = (i + 0.5) / n
        phi = math.asin(1 - t) * 1.0 - 0.2 * t  # (from the top down to just below the middle)
        a = i * 2.39996 + rng.uniform(-0.12, 0.12)
        p, nrm = surf(phi, a)
        at = c + (p - c) * rng.uniform(0.72, 0.9)
        el = math.asin(max(-1.0, min(1.0, nrm.z))) * 0.75 - 0.15
        L = rng.uniform(0.075, 0.09) * (0.75 if leafy else 1.0)
        leaf_at(sh, rng, LY_LEAF, a, at, L, el, 0.034 * (0.85 if leafy else 1), lance, 0.6 + 0.12 * max(0.0, nrm.z),
                droop=0.12)
    if stage == "ripe":
        # bunches of big bumpy rose-red lychees sitting out on the dome, more at its front
        for j, (phi, a) in enumerate(((0.35, -1.6), (0.15, -2.4), (0.25, -0.75), (0.75, -1.2), (0.1, 0.2), (0.55, 2.6))):
            p, nrm = surf(phi, a)
            T = Vector((-math.sin(a), math.cos(a), 0))
            mid = p + nrm * 0.02 - UP * 0.01
            for q, (dt, du) in enumerate(((0, 0), (-0.03, -0.015), (0.03, -0.015), (0.0, -0.039))):
                at = mid + T * dt + UP * du + nrm * (0.006 * (q % 2))
                ball(sh, LY_FRUIT, at, 0.027, sides=6, rows=4, shade=lambda s: 0.66 + 0.34 * s,
                     wobble=lambda th, s, ph=rng.uniform(0, TAU): (1 + 0.06 * math.sin(3 * th + ph), 0.0))
    elif stage == "bloom":
        # branched yellow-green sprays standing up out of the dome's top half
        for i in range(18):
            t = (i + 0.5) / 18
            phi = math.asin(1 - 0.85 * t)
            a = i * 2.39996 + 0.4
            p, nrm = surf(phi, a)
            up = (nrm * 0.5 + UP).normalized()
            size = rng.uniform(0.085, 0.1)
            turn = rng.uniform(0, math.pi)
            foot = p - up * 0.012
            upright_card(sh, LY_SPRAY if i % 2 else LY_SPRAY2, foot, up, size, turn)
            upright_card(sh, LY_SPRAY2 if i % 2 else LY_SPRAY, foot, up, size, turn + math.pi / 2)
    finish(name, sh, mat, 2000)


# ---------------------------------------------------------------------------
# Starfruit: a weeping crown

SF_LEAF, SF_BARK, SF_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
SF_FLOWER, SF_FLOWERS, SF_FRUIT = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.5, 0.5, 1.0, 1.0)
SF_STEM = (0.245, 0.3, 0.255, 0.6)  # (the leaflet's green midrib: the strands' colour)


def starfruit_material():
    img = np.zeros((512, 512, 4), np.float32)
    # left: a small oval leaflet (a soft mid green in a narrow range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#346A2E"), rgb("#4E883E"), rgb("#689A56"), rgb("#3A7034"), 1173,
               veins=5, vein_slope=0.9, rib=0.05, rim_w=0.04, vein_w=0.01, mottle=0.05)
    paint_band(img, 256, 0, 128, 128, rgb("#4E3828"), rgb("#7A5E48"), 1175, mottle=0.1, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#1C401C"), rgb("#2C5A2A"), rgb("#4A7A42"), 1176)
    # (the flowers: small pink-purple five-petal flowers, a deep eye; one cluster of five, one of seven)
    pp = (rgb("#B85AA8"), rgb("#F2B4DC"), rgb("#6E2462"), rgb("#FBE4F2"))
    paint_flowers(img, 256, 128, 128, 128, [(0.3, 0.32, 0.2, 0.1), (0.68, 0.3, 0.19, 0.9), (0.5, 0.62, 0.21, 0.4),
                                             (0.22, 0.72, 0.17, 1.3), (0.78, 0.7, 0.17, 2.0)], *pp, 1177)
    paint_flowers(img, 384, 128, 128, 128, [(0.5, 0.5, 0.2, 0.2), (0.22, 0.3, 0.17, 0.7), (0.78, 0.32, 0.17, 1.1),
                                             (0.28, 0.75, 0.17, 1.9), (0.72, 0.78, 0.17, 2.5), (0.5, 0.15, 0.13, 0.5),
                                             (0.52, 0.88, 0.12, 1.0)], *pp, 1178)
    # (the fruit: glossy golden yellow)
    paint_shine(img, 256, 256, 256, 256, rgb("#E0A820"), rgb("#FFE45E"), rgb("#FFFAE0"), 1174, at=(0.35, 0.65),
                size=0.22)
    return shaded_material("starfruit_own", make_image("starfruit_pic", img), clip=True)


def starfruit(stage="ripe"):
    """stage: "ripe" (crop_starfruit), "leafy" (young: a thin stem with a few weeping strands) or "bloom" (growing:
    the weeping crown with pink-purple flower clusters along its strands)."""
    k.empty_scene()
    rng = random.Random(1171)
    mat = starfruit_material()
    name = staged("crop_starfruit", stage)
    sh = Sheet(name)
    bark = lambda s: 0.68 + 0.32 * s  # noqa: E731
    leafy = stage == "leafy"
    sc = 0.6 if leafy else (1.0 if stage == "ripe" else 0.96)
    c = Vector((0, 0, 0.46 * sc))  # (the crown's middle)
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.006, 0, 0.2 * sc)), c + UP * 0.02 * sc],
          [0.018 * sc + 0.004, 0.015 * sc + 0.003, 0.01 * sc + 0.002], 6, SF_BARK, bark)
    # (the round top: a dark leafy body under small leaflets)
    ball(sh, SF_BODY, c + UP * 0.02 * sc, 0.1 * sc, sides=9, rows=5, squash=0.7, shade=lambda s: 0.6 + 0.4 * s)
    ntop = 14 if leafy else 22
    for i in range(ntop):
        z = 1 - (i + 0.5) / ntop * 1.1
        rr = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        at = c + UP * 0.02 * sc + Vector((rr * math.cos(a) * 0.08, rr * math.sin(a) * 0.08, z * 0.06)) * sc
        leaf_at(sh, rng, SF_LEAF, a, at, rng.uniform(0.05, 0.06) * (0.8 if leafy else 1), math.asin(max(-1, z)) * 0.6,
                0.026, oval, 0.66 + 0.08 * z, droop=0.15)
    # long strands weeping all round: up out of the top, over, and hanging down, small leaflets in pairs along them
    ns = 6 if leafy else 10
    strands = []
    for i in range(ns):
        a = TAU * i / ns + rng.uniform(-0.12, 0.12)
        D = Vector((math.cos(a), math.sin(a), 0))
        drop = rng.uniform(0.2, 0.27) * (0.85 if leafy else 1.0)
        pts = [c + (D * 0.04 + UP * 0.05) * sc, c + (D * 0.11 + UP * 0.07) * sc, c + (D * 0.15 + UP * 0.01) * sc,
               c + (D * 0.163 - UP * drop * 0.5) * sc, c + (D * 0.168 - UP * drop) * sc]
        stalk(sh, pts, [0.004, 0.0035, 0.003, 0.0025, 0.002], 3, SF_STEM, lambda s: 0.8)
        strands.append((a, D, pts))
        nl = 6 if leafy else 12
        for j in range(nl):
            s = (j + 0.5) / nl
            seg = s * 3.0 + 1.0  # (along the strand from its arch's top to its tip)
            q = min(int(seg), 3)
            at = pts[q].lerp(pts[min(q + 1, 4)], seg - q)
            side = 1 if j % 2 else -1
            la = a + side * 1.25 + rng.uniform(-0.2, 0.2)
            leaf_at(sh, rng, SF_LEAF, la, at, rng.uniform(0.045, 0.055) * (0.85 if leafy else 1), -0.7 + 0.4 * (1 - s),
                    0.024, oval, 0.64, droop=0.08)
    if stage == "ripe":
        # big golden five-ridged star fruit hanging out at the front, between the strands
        star = lambda th, s: (0.55 + 0.75 * max(0.0, math.cos(5 * th)) ** 1.5, 0.0)  # noqa: E731
        for i, a in enumerate((-math.pi / 2 - 0.75, -math.pi / 2 - 0.2, -math.pi / 2 + 0.35, -math.pi / 2 + 0.9,
                               0.5)):
            D = Vector((math.cos(a), math.sin(a), 0))
            at = c + D * 0.19 - UP * (0.12 + 0.04 * (i % 2))
            stalk(sh, [c + D * 0.13 + UP * 0.02, at + UP * 0.045], [0.0025, 0.002], 3, SF_BARK, lambda s: 0.7)
            ball(sh, SF_FRUIT, at, 0.032, sides=10, rows=5, squash=1.5, shade=lambda s: 0.66 + 0.34 * s, wobble=star)
    elif stage == "bloom":
        # small pink-purple flower clusters along the strands
        for i, (a, D, pts) in enumerate(strands):
            T = Vector((-D.y, D.x, 0))
            for j, s in enumerate((1.4, 2.2, 3.0, 3.7)):
                q = min(int(s), 3)
                at = pts[q].lerp(pts[q + 1], s - q) + D * 0.014
                out = (D + T * rng.uniform(-0.4, 0.4) + UP * 0.2).normalized()
                size = rng.uniform(0.042, 0.05)
                card(sh, SF_FLOWERS if (i + j) % 2 else SF_FLOWER, at, out, size, rng.uniform(0, TAU))
    finish(name, sh, mat, 2000)


for st in ("ripe", "leafy", "bloom"):
    macadamia(st)
    lychee(st)
    starfruit(st)
