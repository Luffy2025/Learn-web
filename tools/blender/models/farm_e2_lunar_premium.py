"""Lunar New Year's premium plants, the dragon fruit tree and moon cake blossom, remade with their growing stages (the
farm rework's stage 3e2: docs/design/GARDEN_FARM_REWORK_TASKS.md T3e2.1). A Model Script: see docs/BLENDER.md. Each crop
three models: the ripe one, its "leafy" look (young: no flowers or produce) and its "bloom" look (growing: its flowers,
never the ripe produce's colour). Both stay fantastical (the special seeds' rule: unreal colours, magical shapes; the
product owner, 29 December 2026: "fantasy is the key for these limited and special seeds"), already as young: the
dragon fruit's red-and-gold dragon is on its post from the start, the moon cake blossom's leaves are a starry night
blue from the start and a moon sits over it at every stage (a crescent while it grows, full when ripe).

Each told apart by its outline from the farm's other little trees (the look-alikes, at a plot's ~30 px, in greyscale):
the mandarins' and pomelos' round crowns on a trunk, the moonlit pomelo's pale crown, the lychee's low dome, the lantern
tree's umbrella with lanterns hanging under it, the avocado's and mango's palm-like umbrellas. The dragon fruit has no
crown at all: a candelabra of bare three-sided arms going out and down from a post and curling up at their tips (its
fruit standing up on the tips, never hanging), a dragon coiled round the post and a pearl over it. The moon cake blossom
is a round crown with a moon on a stalk over it (the only tree with something sitting over its crown), its flat golden
discs standing out of the crown's edge.

  crop_dragon_fruit             the Lunar dragon fruit tree (about 0.63 m, 0.59 m across): a twisted plum-dark post,
                                six crimson-to-purple three-sided cactus arms arching out and drooping, their tips
                                curling up, a few flame-shaped leaves where they leave the post; big glowing hot-pink
                                fruit with gold-tipped scales standing on the tips (the brightest part); a red paper
                                dragon with gold scales coiling up the post, its head and gold horns turned out; a gold
                                pearl over the post.
  crop_dragon_fruit_leafy       young: a short post with three young three-sided arms rising out of it, the dragon's
                                head and gold horns already peeking out at the post's top.
  crop_dragon_fruit_bloom       growing: the arms grown out, big white night-flowers open on their tips (white and
                                cream, never pink), the dragon half-way up the post.
  crop_moon_cake_blossom        moon cake blossom (about 0.71 m, 0.39 m across): a slim silver trunk, a round crown of
                                midnight-blue leaves speckled with stars over a dark body, big flat golden moon cakes (a
                                scalloped edge, a pressed pattern, a baked rim) standing out of the crown all round (the
                                brightest part), a silver-lilac full moon on a stalk over the crown.
  crop_moon_cake_blossom_leafy  young: a small round sapling of the same starry blue leaves, a little crescent moon over
                                it.
  crop_moon_cake_blossom_bloom  growing: the full crown with pale jade-green buds all over its edge (never gold), a
                                bigger crescent moon over it.

Materials (the same names, settings and pictures in every stage: one picture each, from one paint function):
  dragon_fruit_own        the arms, leaves, post, dragon, gold, flowers and fruit
  moon_cake_blossom_own   the leaves, body, trunk, moon, buds and moon cakes

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game); the farm draws its shared mound under
them. No collision: walked over like the farm's other crops (docs/COLLISION.md). Built before by farm_crops_event.py
(the ripe plants only).

Build them:  tools\\blender\\make-model.ps1 farm_e2_lunar_premium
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
    return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75


def flame(w):
    """A flame-shaped leaf: widest low down, a long curling point."""
    return lambda s: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.1 + s * 0.9)) ** 0.6 * (1.2 - 0.75 * s)


def finish(name, sh, mat, budget):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=60, keep_origin=True)


def ball(sh, rect, at, r, sides=6, rows=4, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in
                                    [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.65 + 0.35 * s), at=tuple(at), wobble=wobble)


def card(sh, rect, c, n, size, spin, shade=0.95):
    """A flat square picture card (see-through outside its painting) at c, facing n."""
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


def paint_scales(img, x0, y0, w, h, base, hi, tip, rim, seed, per=6, rows=6):
    """Overlapping pointed scales (a dragon fruit's, a dragon's): u round, v along; each scale lighter towards its
    pointed tip (tip: its colour), a darker line round it."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w * per
    v = (yy + 0.5) / h * rows
    shift = (np.floor(v) % 2) * 0.5
    fu = (u + shift) - np.floor(u + shift) - 0.5
    fv = v - np.floor(v)
    n = noise((h, w), seed, w * 0.3)
    # (a scale: a pointed arch, its point at the top of its cell)
    width = 0.5 * (1 - fv ** 1.6)
    inside = np.abs(fu) < width
    t = smooth(0.2, 0.95, fv)
    col = base[None, None, :] * (1 - t[..., None]) + hi[None, None, :] * t[..., None]
    col = col * (0.92 + 0.14 * n[..., None])
    tp = smooth(0.62, 0.92, fv) * inside
    col = col * (1 - tp[..., None]) + tip[None, None, :] * tp[..., None]
    edge = smooth(0.06, 0.0, width - np.abs(fu)) * inside + (~inside)
    col = col * (1 - 0.7 * edge[..., None]) + rim[None, None, :] * (0.7 * edge[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_night_flower(img, x0, y0, w, h, seed):
    """A big night-blooming flower seen from the front on a see-through card: an outer ring of thin cream-green sepals,
    many broad white petals, a cream centre with a ring of yellow stamens."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = (xx + 0.5) / w - 0.5
    dy = (yy + 0.5) / h - 0.5
    r = np.sqrt(dx ** 2 + dy ** 2) / 0.5
    th = np.arctan2(dy, dx)
    n = noise((h, w), seed, w * 0.3)
    sep_edge = 0.55 + 0.45 * np.abs(np.cos(8 * th + 0.2)) ** 3.0
    pet_edge = 0.5 + 0.32 * np.abs(np.cos(6.5 * th)) ** 0.5
    sep = r < sep_edge * 0.98
    pet = r < pet_edge
    col = np.zeros((h, w, 3), np.float32)
    sc = rgb("#C8D49A")[None, None, :] * (1 - r[..., None]) + rgb("#EAE6C0")[None, None, :] * r[..., None]
    col = np.where(sep[..., None], sc, col)
    t = np.clip(r / pet_edge, 0, 1)
    pc = rgb("#F4F2E8")[None, None, :] * (1 - t[..., None]) + rgb("#FFFFFC")[None, None, :] * t[..., None]
    pc = pc * (0.95 + 0.08 * n[..., None])
    vein = smooth(0.12, 0.0, np.abs(np.cos(6.5 * th))) * smooth(0.25, 0.6, r)
    pc = pc * (1 - 0.12 * vein[..., None])
    col = np.where(pet[..., None], pc, col)
    eye = smooth(0.26, 0.16, r)
    col = col * (1 - eye[..., None]) + rgb("#F2E2A0")[None, None, :] * eye[..., None]
    st = smooth(0.05, 0.0, np.abs(r - 0.2)) * smooth(0.5, 0.9, np.cos(th * 14) * 0.5 + 0.5)
    col = col * (1 - st[..., None]) + rgb("#E8C040")[None, None, :] * st[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = np.maximum(sep, pet).astype(np.float32)


def stars(img, x0, y0, w, h, n, seed, colour="#E8ECFF", r=(0.8, 2.0)):
    """Tiny pale specks (stars) scattered over a block of the picture (only where it's painted)."""
    rr = random.Random(seed)
    c = rgb(colour)
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(n):
        cx, cy, rad = rr.uniform(0, w), rr.uniform(0, h), rr.uniform(*r)
        d = smooth(rad, rad * 0.4, np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2))
        img[y0:y0 + h, x0:x0 + w, :3] = img[y0:y0 + h, x0:x0 + w, :3] * (1 - d[..., None]) + c[None, None, :] * d[..., None]


def paint_clump(img, x0, y0, w, h, dark, mid, light, seed, strokes=70):
    """A crown's leafy body: deep mottled colour with leaf-shaped lighter strokes (seen only between the leaves)."""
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


def paint_moon_cake(img, x0, y0, w, h, seed):
    """A moon cake's face on a see-through card: warm baked golden-brown, lighter on top, a raised gently scalloped edge
    darker where it's baked, a stamped round pattern (a ring, a ring of dots, a round seal) in the middle."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = (xx + 0.5) / w - 0.5
    dy = (yy + 0.5) / h - 0.5
    r = np.sqrt(dx ** 2 + dy ** 2) / 0.5
    th = np.arctan2(dy, dx)
    n = noise((h, w), seed, w * 0.3)
    edge = 0.96 + 0.03 * np.cos(16 * th)  # (a gently scalloped edge, never petals)
    inside = r < edge
    lit = np.clip(0.5 + 0.8 * (-dx + dy), 0, 1)
    # (a warm baked golden-brown face, lighter gold on top)
    col = rgb("#C67C2A")[None, None, :] * (1 - lit[..., None]) + rgb("#F2BE5A")[None, None, :] * lit[..., None]
    col = col * (0.93 + 0.12 * n[..., None])
    # (the raised edge: a lit bevel just inside a darker baked band at the very edge)
    rel = r / edge
    bevel = smooth(0.7, 0.82, rel) * smooth(0.96, 0.86, rel)
    col = col * (1 - 0.35 * bevel[..., None]) + rgb("#FFD98A")[None, None, :] * (0.35 * bevel[..., None])
    baked = smooth(0.86, 1.0, rel)
    col = col * (1 - 0.65 * baked[..., None]) + rgb("#8E4C16")[None, None, :] * (0.65 * baked[..., None])
    # (the stamped round pattern: a ring, a ring of little dots inside it, a round seal with a cross in the middle)
    ring = smooth(0.035, 0.0, np.abs(r - 0.62))
    dots = smooth(0.06, 0.03, np.sqrt((r - 0.46) ** 2 + (np.abs(np.sin(5 * th)) * 0.46 * 0.62) ** 2))
    seal = smooth(0.035, 0.0, np.abs(r - 0.24))
    cross = (smooth(0.03, 0.0, np.minimum(np.abs(dx), np.abs(dy)) / 0.5)) * (r < 0.24)
    line = np.clip(ring + dots + seal + cross, 0, 1)
    col = col * (1 - 0.55 * line[..., None]) + rgb("#97561C")[None, None, :] * (0.55 * line[..., None])
    spec = smooth(0.28, 0.05, np.sqrt((dx + 0.15) ** 2 + (dy - 0.15) ** 2) / 0.5)
    col = col * (1 - 0.35 * spec[..., None]) + rgb("#FFEBB0")[None, None, :] * (0.35 * spec[..., None])
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = inside.astype(np.float32)


def paint_moon(img, x0, y0, w, h, seed):
    """The moon's skin: soft silver-lilac with a few darker soft craters (never as bright as the moon cakes)."""
    paint_band(img, x0, y0, w, h, rgb("#8C8CB8"), rgb("#C8C8E4"), seed, mottle=0.06)
    rr = random.Random(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(9):
        cx, cy, rad = rr.uniform(0, w), rr.uniform(0.2 * h, 0.8 * h), rr.uniform(0.05, 0.11) * w
        d = smooth(rad, rad * 0.5, np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)) * 0.22
        img[y0:y0 + h, x0:x0 + w, :3] *= (1 - d[..., None])


# ---------------------------------------------------------------------------
# The dragon fruit tree: a candelabra of three-sided arms on a post, a dragon coiled round it

DF_STEM, DF_LEAF, DF_POST, DF_GOLD = (0.0, 0.0, 0.5, 0.25), (0.0, 0.25, 0.5, 0.5), (0.5, 0.0, 0.75, 0.25), \
    (0.75, 0.0, 1.0, 0.25)
DF_FLOWER, DF_TUBE, DF_DRAGON, DF_FRUIT = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.0, 0.5, 0.5, 1.0), \
    (0.5, 0.5, 1.0, 1.0)


def dragon_fruit_material():
    img = np.zeros((512, 512, 4), np.float32)
    # (the arms: deep crimson to plum-purple, ridged; the flame leaves the same family, a narrow range)
    paint_band(img, 0, 0, 256, 128, rgb("#4E1046"), rgb("#9A2462"), 8302, mottle=0.12, streaks=0.4)
    paint_leaf(img, 0, 128, 256, 128, rgb("#561050"), rgb("#B42A62"), rgb("#D2507E"), rgb("#661A56"), 8306,
               veins=4, vein_slope=0.8, rib=0.06, rim_w=0.05, vein_w=0.012, mottle=0.06)
    paint_band(img, 256, 0, 128, 128, rgb("#2A1028"), rgb("#523050"), 8303, mottle=0.12, streaks=0.4)
    paint_shine(img, 384, 0, 128, 128, rgb("#B87A18"), rgb("#E8B83C"), rgb("#FFE8A0"), 8307, at=(0.35, 0.65),
                size=0.25)
    # (the night-flower, and its tube: white and cream, never pink)
    paint_night_flower(img, 256, 128, 128, 128, 8308)
    paint_band(img, 384, 128, 128, 128, rgb("#7E9A52"), rgb("#E6E8C4"), 8309, mottle=0.06, streaks=0.2)
    # (the dragon: paper red with darker gold-edged scales; the fruit: glowing hot pink, gold-tipped scales)
    paint_scales(img, 0, 256, 256, 256, rgb("#A81C1C"), rgb("#D63A26"), rgb("#D89A2C"), rgb("#6A0E14"), 8305,
                 per=6, rows=10)
    paint_scales(img, 256, 256, 256, 256, rgb("#F85AA0"), rgb("#FFB4D8"), rgb("#FFE070"), rgb("#C21E6A"), 8304,
                 per=4, rows=3)
    return shaded_material("dragon_fruit_own", make_image("dragon_fruit_pic", img), clip=True)


def dragon(sh, turns, z_lo, z_hi, R, thick, post):
    """The red paper dragon coiling up round the post from z_lo to z_hi (turns round it), its head turned out at the
    top with a snout and two gold horns. post(z) -> the post's middle at z."""
    n = max(5, int(turns * 7) + 1)
    pts, radii = [], []
    for i in range(n):
        q = i / (n - 1)
        a = -0.9 - (1 - q) * TAU * turns  # (ending at the front, where its head turns out)
        z = z_lo + (z_hi - z_lo) * q
        pts.append(post(z) + Vector((math.cos(a) * R, math.sin(a) * R, 0)))
        radii.append(thick * (0.35 + 0.65 * q ** 0.6))
    stalk(sh, pts, radii, 6, DF_DRAGON, lambda s: 0.68 + 0.32 * s)
    last = pts[-1]
    out = Vector((last.x, last.y, 0)) - Vector((post(z_hi).x, post(z_hi).y, 0))
    out = (out.normalized() * 0.8 + Vector((0.3, -0.5, 0))).normalized()  # (turned out towards the front)
    head = last + out * thick * 2.2 + UP * thick * 1.5
    stalk(sh, [last, head], [thick, thick * 1.05], 6, DF_DRAGON, lambda s: 0.8)
    ball(sh, DF_DRAGON, head, thick * 1.9, sides=6, rows=4, squash=0.85, shade=lambda s: 0.72 + 0.28 * s)
    stalk(sh, [head + out * thick * 1.2, head + out * thick * 3.0 - UP * thick * 0.3], [thick * 1.1, thick * 0.7], 5,
          DF_DRAGON, lambda s: 0.85)
    side = Vector((-out.y, out.x, 0))
    for sx in (-1, 1):
        b = head + side * sx * thick * 0.9 + UP * thick * 1.2 - out * thick * 0.4
        stalk(sh, [b, b + side * sx * thick * 0.7 + UP * thick * 1.8 - out * thick * 0.6,
                   b + side * sx * thick * 0.6 + UP * thick * 2.8 - out * thick * 1.6], [thick * 0.38, thick * 0.26, 0.001],
              3, DF_GOLD, lambda s: 0.9)


def dragon_fruit(stage="ripe"):
    """stage: "ripe" (crop_dragon_fruit), "leafy" (young: a short post, three young arms, the dragon's head) or "bloom"
    (growing: the arms with white night-flowers on their tips)."""
    k.empty_scene()
    rng = random.Random(8301)
    mat = dragon_fruit_material()
    name = staged("crop_dragon_fruit", stage)
    sh = Sheet(name)
    leafy = stage == "leafy"
    sc = 1.0 if stage == "ripe" else 0.97
    top_z = (0.2 if leafy else 0.4) * sc
    bends = [Vector((0, 0, -0.02)), Vector((0.022, -0.01, top_z * 0.3)), Vector((-0.018, 0.014, top_z * 0.65)),
             Vector((0, 0, top_z))]

    def post(z):
        """The post's middle at height z."""
        for p, q in zip(bends, bends[1:]):
            if z <= q.z or q is bends[-1]:
                t = max(0.0, min(1.0, (z - p.z) / (q.z - p.z)))
                m = p.lerp(q, t)
                return Vector((m.x, m.y, z))

    top = bends[-1]
    stalk(sh, bends, [0.03, 0.027, 0.023, 0.02] if not leafy else [0.024, 0.021, 0.018, 0.016], 6, DF_POST,
          lambda s: 0.6 + 0.4 * s)
    if leafy:
        # three young three-sided arms rising out of the post's top, a flame leaf or two at their feet
        for b in range(3):
            a = TAU * b / 3 + 0.4 + rng.uniform(-0.15, 0.15)
            D = Vector((math.cos(a), math.sin(a), 0))
            p1 = top + D * 0.04 + UP * 0.05
            p2 = p1 + D * 0.06 + UP * 0.04
            p3 = p2 + D * 0.03 + UP * 0.05
            stalk(sh, [top - UP * 0.02, p1, p2, p3], [0.016, 0.02, 0.016, 0.004], 3, DF_STEM, lambda s: 0.6 + 0.4 * s)
            for j in range(2):
                la = a + (j - 0.5) * 0.9
                L = 0.06
                leaf(sh, la, [(0.0, 0.0), (L * 0.5, L * 0.3), (L, L * 0.75)], flame(0.026), 2, 2, DF_LEAF,
                     leaf_shade(0.62), cup=0.3, flare=0.1, round_tip=0.3, twist=rng.uniform(-0.4, 0.4), phase=j,
                     base=tuple(top + D * 0.02))
        dragon(sh, 0.9, 0.06, top_z - 0.02, 0.04, 0.019, post)
        finish(name, sh, mat, 1014)
        return
    # six three-sided arms going out and down from the post's top, their tips curling up (a candelabra)
    tips = []
    for b in range(6):
        a = TAU * b / 6 + 0.77 + rng.uniform(-0.15, 0.15)
        D = Vector((math.cos(a), math.sin(a), 0))
        hi = 0.07 + 0.03 * (b % 2)
        p1 = top + (D * 0.05 + UP * hi) * sc
        p2 = p1 + (D * 0.09 + UP * 0.01) * sc
        p3 = p2 + (D * 0.08 - UP * (0.11 + 0.02 * (b % 2))) * sc
        p4 = p3 + (D * 0.035 + UP * 0.06) * sc
        stalk(sh, [top - UP * 0.03, p1, p2, p3, p4], [0.022, 0.026, 0.024, 0.02, 0.012], 3, DF_STEM,
              lambda s: 0.58 + 0.42 * s)
        tips.append((a, D, p4))
        # (a flame-shaped leaf curling out where the arm leaves the post, every other arm)
        if b % 2 == 0:
            L = 0.075
            leaf(sh, a + 0.45, [(0.0, 0.0), (L * 0.5, L * 0.35), (L, L * 0.8)], flame(0.03), 2, 2, DF_LEAF,
                 leaf_shade(0.62), cup=0.3, flare=0.1, round_tip=0.3, twist=rng.uniform(-0.4, 0.4), phase=b,
                 base=tuple(p1))
    if stage == "ripe":
        # big glowing hot-pink fruit standing up on the tips, their scales gold-tipped
        scale_wob = lambda th, s: (1 + 0.1 * math.sin(5 * th + 6 * s) * math.sin(math.pi * s), 0.0)  # noqa: E731
        for a, D, p in tips:
            ball(sh, DF_FRUIT, p + UP * 0.042, 0.05, sides=7, rows=4, squash=1.2, shade=lambda s: 0.74 + 0.26 * s,
                 wobble=scale_wob)
        dragon(sh, 1.5, 0.03, top_z - 0.1, 0.06, 0.03, post)
        ball(sh, DF_GOLD, top + UP * 0.17, 0.03, sides=7, rows=4, shade=lambda s: 0.82 + 0.18 * s)  # (the pearl)
    else:
        # big white night-flowers open on the tips, facing up and out on a short cream tube
        for i, (a, D, p) in enumerate(tips):
            face = (D * 0.45 + UP + Vector((0.15, -0.3, 0))).normalized()
            stalk(sh, [p, p + face * 0.035], [0.011, 0.016], 5, DF_TUBE, lambda s: 0.8 + 0.2 * s)
            card(sh, DF_FLOWER, p + face * 0.037, face, 0.105, rng.uniform(0, TAU))
        dragon(sh, 1.0, 0.03, top_z * 0.55, 0.056, 0.025, post)
    finish(name, sh, mat, 1014)


# ---------------------------------------------------------------------------
# Moon cake blossom: a round starry-blue crown, a moon over it

MC_LEAF, MC_BARK, MC_BODY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 0.75, 0.25), (0.75, 0.0, 1.0, 0.25)
MC_MOON, MC_BUD, MC_CAKE, MC_RIM = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), (0.5, 0.5, 0.75, 0.75), \
    (0.75, 0.5, 1.0, 0.75)


def moon_cake_blossom_material():
    img = np.zeros((512, 512, 4), np.float32)
    # (the leaf: midnight blue in a narrow range, speckled with stars)
    paint_leaf(img, 0, 0, 256, 512, rgb("#1C2468"), rgb("#33429A"), rgb("#5262B8"), rgb("#242E7C"), 8402,
               veins=4, vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.01, mottle=0.05)
    stars(img, 0, 0, 256, 512, 60, 8405)
    paint_band(img, 256, 0, 128, 128, rgb("#8A86A8"), rgb("#D4D0EA"), 8404, mottle=0.08, streaks=0.3)
    paint_clump(img, 384, 0, 128, 128, rgb("#0E1240"), rgb("#1A2260"), rgb("#2E3C8A"), 8407)
    stars(img, 384, 0, 128, 128, 14, 8408, r=(0.6, 1.4))
    paint_moon(img, 256, 128, 128, 128, 8409)
    # (the buds: pale jade green, glossy, never gold)
    paint_shine(img, 384, 128, 128, 128, rgb("#4A8070"), rgb("#94C8AE"), rgb("#CCEADA"), 8410, at=(0.35, 0.7),
                size=0.22)
    paint_moon_cake(img, 256, 256, 128, 128, 8403)
    paint_band(img, 384, 256, 128, 128, rgb("#7A3E12"), rgb("#B8722C"), 8406, mottle=0.08, streaks=0.2)
    return shaded_material("moon_cake_blossom_own", make_image("moon_cake_blossom_pic", img), clip=True)


def crescent(sh, c, R, thick):
    """A crescent moon standing at c, facing the front (its horns to the left), R its radius."""
    S = Vector((0.75, 0.66, 0)).normalized()  # (across the view of the farm's slant)
    pts, radii = [], []
    for i in range(7):
        q = i / 6
        ph = -1.75 + 3.5 * q
        pts.append(c + S * (math.cos(ph) * R) + UP * (math.sin(ph) * R))
        radii.append(0.002 + thick * math.sin(math.pi * q) ** 0.8)
    stalk(sh, pts, radii, 5, MC_MOON, lambda s: 0.85 + 0.15 * s)


def moon_cake_blossom(stage="ripe"):
    """stage: "ripe" (crop_moon_cake_blossom), "leafy" (young: a small starry sapling, a little crescent over it) or
    "bloom" (growing: the full crown with pale jade buds, a bigger crescent)."""
    k.empty_scene()
    rng = random.Random(8401)
    mat = moon_cake_blossom_material()
    name = staged("crop_moon_cake_blossom", stage)
    sh = Sheet(name)
    leafy = stage == "leafy"
    sc = 0.58 if leafy else (1.0 if stage == "ripe" else 0.97)
    c = Vector((0, 0, 0.38 * sc))
    R = 0.15 * sc
    stalk(sh, [Vector((0, 0, -0.02)), Vector((0.018 * sc, 0.0, 0.13 * sc)), Vector((-0.014 * sc, 0.01, 0.26 * sc)), c],
          [0.012 + 0.006 * sc, 0.011 + 0.005 * sc, 0.009 + 0.004 * sc, 0.008 + 0.003 * sc], 6, MC_BARK,
          lambda s: 0.7 + 0.3 * s)
    # (the dark starry body, a little flattened, never see-through)
    ball(sh, MC_BODY, c, R * 0.78, sides=9, rows=5, squash=0.92, shade=lambda s: 0.6 + 0.4 * s)
    n = 36 if leafy else (58 if stage == "bloom" else 70)
    for i in range(n):
        z = 1 - 2 * (i + 0.5) / n
        r = math.sqrt(max(0.0, 1 - z * z))
        a = i * 2.39996
        D = Vector((r * math.cos(a), r * math.sin(a), z))
        L = rng.uniform(0.075, 0.09) * (0.72 if leafy else 1.0)
        leaf(sh, math.atan2(D.y, D.x), [(0.0, 0.0), (L * 0.5, L * (0.1 + 0.35 * z)), (L, L * (0.05 + 0.45 * z))],
             oval(0.042 * (0.8 if leafy else 1.0)), 2, 2, MC_LEAF, leaf_shade(0.62), cup=0.25, flare=0.1, round_tip=0.6,
             twist=rng.uniform(-0.4, 0.4), phase=i, base=tuple(c + D * R * rng.uniform(0.45, 0.75)))
    if stage == "ripe":
        # big flat golden moon cakes standing out of the crown all round, facing out (a baked rim behind each face)
        for i in range(14):
            z = 0.7 - 1.2 * (i + 0.5) / 14
            r = math.sqrt(max(0.0, 1 - z * z))
            a = i * 2.39996 + 0.7
            D = Vector((r * math.cos(a), r * math.sin(a), z))
            face = (D * 0.6 + UP * 0.7 + Vector((0.55, -0.67, 0.5)) * 0.6).normalized()  # (tops towards the camera)
            at = c + D * (R * 1.12)
            stalk(sh, [at - face * 0.024, at - face * 0.001], [0.041, 0.04], 8, MC_RIM, lambda s: 0.75 + 0.25 * s)
            card(sh, MC_CAKE, at, face, 0.09, rng.uniform(0, TAU), shade=1.0)
        # (a full moon on a slim stalk over the crown)
        m0 = c + UP * (R + 0.1)
        stalk(sh, [c + UP * R * 0.8, m0 - UP * 0.045], [0.006, 0.005], 4, MC_BARK, lambda s: 0.8)
        ball(sh, MC_MOON, m0, 0.055, sides=10, rows=5, shade=lambda s: 0.82 + 0.18 * s)
    else:
        if stage == "bloom":
            # pale jade-green buds all over the crown's edge (never gold)
            for i in range(11):
                z = 0.7 - 1.3 * (i + 0.5) / 11
                r = math.sqrt(max(0.0, 1 - z * z))
                a = i * 2.39996 + 0.7
                D = Vector((r * math.cos(a), r * math.sin(a), z))
                ball(sh, MC_BUD, c + D * (R * 1.08), 0.022, sides=5, rows=3, squash=1.3,
                     shade=lambda s: 0.7 + 0.3 * s)
        # (a crescent moon on a slim stalk over the crown: little when young)
        mr = 0.03 if leafy else 0.05
        m0 = c + UP * (R + mr + 0.03)
        stalk(sh, [c + UP * R * 0.8, m0 - UP * mr * 0.95], [0.004, 0.0035], 4, MC_BARK, lambda s: 0.8)
        crescent(sh, m0, mr, mr * 0.42)
    finish(name, sh, mat, 1188)


for st in ("ripe", "leafy", "bloom"):
    dragon_fruit(st)
    moon_cake_blossom(st)
