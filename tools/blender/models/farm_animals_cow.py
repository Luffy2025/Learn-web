"""The farm's cow (docs/design/GARDEN_FARM_REWORK_TASKS.md, T4a.1), remade in the Painterly Storybook look as the chicken
was (farm_chicken.py). A Model Script: see docs/BLENDER.md. It was farm_ranch2.py's cow().

  animal_cow  a cute cow (about 0.52 m tall as before, 0.75 long (0.8 before: its nose kept within 0.47 m)): a round
              soft body, white with bold painted chocolate-brown patches (today's brown), its front rising into a short thick neck; a big round head with a face (two dark eyes with a shine, pink cheeks), a big pink muzzle with two
              nostrils, two little cream horns and ears out to the sides (one brown, one white); a thin tail ending in a
              dark tuft; four short round legs with dark hooves. (Not the pig: patches, horns, ears out, a tail tuft;
              not the sheep: smooth, white with patches, no woolly cloud.)

Its picture keeps the four slots of animal_pics.py (256 x 1024: own, coat, the merchant's rare look, spare; the same bands
in the same rows in each, a gutter at each slot's ends), so the game's slot moves still work: its rare look is the ginger
cow as before (ginger, cream patches). Material cow_own4, as before.

Leg marks (T4a.1, for the legs' swing in 4b): a point attribute `_leg` (two floats: which leg, 0 the body, 1 front-left,
2 front-right, 3 back-left, 4 back-right ("front" the head's side (-y), "left" the cow's own left (+x)), and how far below
that leg's hip in metres, 0 at the hip), each leg built apart from the body; exported with finish(attributes=True).

Its longest reach from its middle (the nose) at most 0.47 m (the paddock decorations' clearance: paddock-places.js
DECO_MARGIN, tests/node/garden.mjs).

Origin: as today's model's (the legs' middle may sit a few cm off it: harmless, its reach and ground checked), the ground at z = 0. Collision: none (docs/COLLISION.md).
Build it:  tools\\blender\\make-model.ps1 farm_animals_cow
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import TAU, Sheet, make_image, noise, paint_band, rgb, shaded_material, stalk  # noqa: E402

opts = k.args()

# ---------------------------------------------------------------------------
# The picture: four slots of 256 rows (animal_pics.py's layout), the bands in each slot's rows (bottom up)

HALF = 256
GUTTER = 8
SLOTS = 4
LAYOUT = [("body", 80), ("head", 44), ("muzzle", 28), ("leg", 20), ("patch", 16), ("horn", 16), ("hoof", 16),
          ("eye", 12), ("shine", 8)]
EDGES = {}
_y = GUTTER
for _n, _h in LAYOUT:
    EDGES[_n] = (_y, _y + _h)
    _y += _h
assert _y == HALF - GUTTER


def rect(name):
    """The band's rect in slot 0 (Blender's v: row / 1024), a pixel and a half inside it (no bleeding)."""
    y0, y1 = EDGES[name]
    return (0.0, (y0 + 1.5) / (HALF * SLOTS), 1.0, (y1 - 1.5) / (HALF * SLOTS))


def _wrap(d):
    return (d + 128.0) % 256.0 - 128.0


def plain(img, name, lo, hi, seed, mottle=0.05):
    y0, y1 = EDGES[name]
    paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), seed, mottle=mottle, streaks=0.04, power=0.9)


def patches(img, name, colour, spots, seed, squash):
    """Bold soft-edged patches on a band: each (u, v, radius in u (share of the round)), three lobes with a wobbly
    edge; squash: how much shorter a patch is up the band than round it (so it's round on the model)."""
    y0, y1 = EDGES[name]
    h = y1 - y0
    col = img[y0:y1, :, :3]
    c = rgb(colour)
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    edge = noise((h, 256), seed, 30.0)
    rng = random.Random(seed)
    m = np.zeros((h, 256), np.float32)
    for u, v, r in spots:
        r *= 256
        for lob in range(3):
            a = rng.uniform(0, TAU)
            off = 0.0 if lob == 0 else rng.uniform(0.35, 0.6)
            cx = u * 256 + math.cos(a) * r * off
            cy = v * h + math.sin(a) * r * off * squash
            rr = r * (1.0 if lob == 0 else rng.uniform(0.55, 0.8))
            d = np.sqrt((_wrap(xx - cx) / rr) ** 2 + ((yy - cy) / (rr * squash)) ** 2)
            d = d + (edge - 0.5) * 0.35
            m = np.maximum(m, np.clip((1.0 - d) * 6, 0, 1))
    col[...] = col * (1 - m[..., None]) + c[None, None, :] * (0.94 + 0.06 * edge[..., None]) * m[..., None]


def cheeks(img, colour):
    """Two soft pink cheeks on the head's band, beside the muzzle under the eyes (u 0.63 and 0.87)."""
    y0, y1 = EDGES["head"]
    h = y1 - y0
    col = img[y0:y1, :, :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    for cu in (0.625, 0.875):
        d = np.sqrt((_wrap(xx - cu * 256) / 12.0) ** 2 + ((yy - 0.42 * h) / 4.0) ** 2)
        m = 0.7 * np.clip(1.0 - d, 0, 1) ** 0.8
        col[...] = col * (1 - m[..., None]) + rgb(colour)[None, None, :] * m[..., None]


# (body patches: u round the body (0 its left side, 0.25 its back, 0.5 its right, 0.75 its belly), v from the chest (0)
# to the rump (1))
BODY_SPOTS = [(0.02, 0.62, 0.12), (0.16, 0.2, 0.085), (0.27, 0.82, 0.09), (0.33, 0.42, 0.07), (0.52, 0.55, 0.12),
              (0.45, 0.15, 0.07), (0.92, 0.3, 0.07), (0.66, 0.85, 0.07)]
HEAD_SPOTS = [(0.06, 0.62, 0.09), (0.4, 0.82, 0.06)]  # (over its left ear's side and the back of its crown)
LEG_SPOTS = [(0.3, 0.8, 0.12)]


def slot(c, seed):
    img = np.zeros((HALF, 256, 4), np.float32)
    plain(img, "body", c["coat"][0], c["coat"][1], seed)
    patches(img, "body", c["spot"], BODY_SPOTS, seed + 11, 0.5)
    plain(img, "head", c["coat"][0], c["coat"][1], seed + 1)
    patches(img, "head", c["spot"], HEAD_SPOTS, seed + 12, 0.42)
    cheeks(img, c["cheek"])
    plain(img, "muzzle", c["muzzle"][0], c["muzzle"][1], seed + 2, mottle=0.03)
    plain(img, "leg", c["coat"][0], c["coat"][1], seed + 3)
    patches(img, "leg", c["spot"], LEG_SPOTS, seed + 13, 1.0)
    plain(img, "patch", c["spot"], c["spot"], seed + 4, mottle=0.06)
    plain(img, "horn", "#E2D2A6", "#FFF6DC", seed + 5)
    plain(img, "hoof", c["hoof"][0], c["hoof"][1], seed + 6)
    plain(img, "eye", "#1A120E", "#30241C", seed + 7)
    plain(img, "shine", "#F4F0E8", "#FFFFFF", seed + 8)
    img[:, :, 3] = 1.0
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    return img


OWN = {"coat": ("#E2DED6", "#FFFFFC"), "spot": "#7A4A2E", "cheek": "#F4A8A4", "muzzle": ("#EE9EA2", "#FFC6C6"),
       "hoof": ("#3A302C", "#54463E")}
GINGER = {"coat": ("#B8642A", "#E2904E"), "spot": "#F6EEE2", "cheek": "#E68A78", "muzzle": ("#E8A898", "#FFD0C0"),
          "hoof": ("#4A3428", "#664A38")}


def picture():
    own = slot(OWN, 30)
    # (own, coat (its own again), the merchant's rare look (rows 512 to 767, as before), spare (own))
    return make_image("cow_pic", np.concatenate([own, own, slot(GINGER, 40), own], 0))


# ---------------------------------------------------------------------------
# Shapes: soft blobs (rings round a pole), shaded by which way each point faces (farm_chicken.py's)

LIGHT = Vector((-0.45, -0.55, 0.0))  # (the painted light: from the front left)


def shade_n(n, lo=0.66):
    g = lo + (1.0 - lo) * (0.5 + 0.5 * n.z)
    g *= 1.0 + 0.16 * n.dot(LIGHT)
    return (min(1.0, g),) * 3


def blob(sh, rc, at, X, Y, Z, prof, sides, deform=None, lo=0.66):
    """A closed soft shape: rings (radius factor, height factor) up its pole Z (from -1 to 1), round in X and Y (the
    axes' lengths its radii). u round from X towards Y, v up the pole. deform(p) moves each point (world space)."""
    at, X, Y, Z = Vector(at), Vector(X), Vector(Y), Vector(Z)
    u0, v0, u1, v1 = rc
    pts = []
    for j, (f, z) in enumerate(prof):
        row = []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            p = at + X * (f * math.cos(th)) + Y * (f * math.sin(th)) + Z * z
            row.append(deform(p) if deform else p)
        pts.append(row)
    nr = len(pts)
    uvs, shades = [], []
    for j in range(nr):
        ru, rs = [], []
        for i in range(sides + 1):
            ru.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * j / (nr - 1)))
            a, b = pts[max(j - 1, 0)][i], pts[min(j + 1, nr - 1)][i]
            c, d = pts[j][(i - 1) % sides], pts[j][(i + 1) % sides]
            n = (d - c).cross(b - a)
            if n.length < 1e-9:  # (a pole: straight out along it)
                n = Z * (1 if j else -1)
            rs.append(shade_n(n.normalized(), lo))
        uvs.append(ru)
        shades.append(rs)
    sh.grid(pts, uvs, shades)


def sphere_prof(rows, bottom=1.0, top=1.0):
    """A ball's rings, pole to pole; bottom/top < 1 flatten that end."""
    out = []
    for j in range(rows + 1):
        t = j / rows
        a = math.pi * t
        z = -math.cos(a)
        z *= bottom if z < 0 else top
        out.append((math.sin(a), z))
    return out


# ---------------------------------------------------------------------------
# The cow

HIP_Z = 0.195  # (where each leg turns: inside the body, a little above its underside)
LEGS = [(1, 1, -0.11), (2, -1, -0.11), (3, 1, 0.175), (4, -1, 0.175)]  # (which leg, its side (+x its left), its y)


def cow():
    k.empty_scene()
    mat = shaded_material("cow_own4", picture(), clip=False)  # (four slots a picture, as before)
    BODY, HEAD, MUZZLE, LEG, PATCH, HORN, HOOF, EYE, SHINE = (rect(n) for n, _ in LAYOUT)
    sh = Sheet("animal_cow")

    # (the body: a round soft barrel lying along y (the head at -y), its pole along it: u round its girth from its left
    # side (+x) over its back, v from the chest to the rump; the back a touch flatter, the belly round)
    bc = Vector((0.0, 0.025, 0.268))

    def body_shape(p):
        ly = (p.y - bc.y) / 0.24
        lz = (p.z - bc.z) / 0.145
        if lz > 0:  # (a flatter back, the shoulders and rump a little higher)
            p = p + Vector((0, 0, -0.018 * lz * lz * (1 - ly * ly)))
        if ly < 0:  # (the chest a touch fuller and deeper)
            p = p + Vector((0, 0, -0.012 * ly * ly * max(0.0, -lz)))
        f = min(1.0, max(0.0, -ly - 0.25) / 0.75)
        g = min(1.0, max(0.0, lz + 0.6) / 1.4)
        if f * g > 0:  # (its front's upper half swelling forward and up into a short thick neck, under the head)
            p = p + Vector((0, -0.05, 0.045)) * (f * f * (3 - 2 * f) * g)
        return p

    blob(sh, BODY, bc, (0.165, 0, 0), (0, 0, 0.145), (0, 0.24, 0), sphere_prof(9, bottom=0.95, top=0.95), 16,
         deform=body_shape, lo=0.68)

    # (the head: big and round, up and forward, its face to -y; u from its left side (+x) round to its back (+y))
    head = Vector((0.0, -0.3, 0.382))
    R = 0.1
    blob(sh, HEAD, head, (R * 1.02, 0, 0), (0, R * 0.95, 0), (0, 0, R), sphere_prof(8), 12, lo=0.68)
    # (the muzzle: big, wide and pink, low on the face, its flat front forward)
    mz = head + Vector((0.0, -0.075, -0.048))
    blob(sh, MUZZLE, mz, (0.078, 0, 0), (0, 0, 0.054), (0, -0.056, 0), sphere_prof(6, bottom=1.0, top=0.72), 12, lo=0.72)
    for sx in (-1, 1):  # (two nostrils, dark ovals on its front)
        n = mz + Vector((sx * 0.026, -0.056 * 0.72 + 0.004, 0.006))
        blob(sh, EYE, n, (0.009, 0, 0), (0, 0, 0.007), (0, -0.004, 0), sphere_prof(3), 6, lo=0.9)
    # (the eyes: big and dark, set wide above the muzzle, each with a white shine)
    for sx in (-1, 1):
        d = Vector((sx * 0.5, -0.78, 0.33)).normalized()
        e = head + Vector((d.x * R * 1.0, d.y * R * 0.93, d.z * R))
        blob(sh, EYE, e, (0.0135, 0, 0), (0, 0.0135, 0), (0, 0, 0.0165), sphere_prof(4), 7, lo=0.85)
        blob(sh, SHINE, e + d * 0.01 + Vector((0, 0, 0.0065)), (0.0045, 0, 0), (0, 0.0045, 0), (0, 0, 0.0045),
             sphere_prof(3), 4, lo=1.0)
    # (two little cream horns curving up and out from the crown)
    for sx in (-1, 1):
        b = head + Vector((sx * 0.052, 0.012, 0.072))
        stalk(sh, [b, b + Vector((sx * 0.02, 0.0, 0.034)), b + Vector((sx * 0.036, -0.006, 0.06))],
              [0.017, 0.012, 0.004], 6, HORN, lambda s: 0.82 + 0.15 * s, cap_top=True)
    # (ears out to the sides under the horns, a little down and forward: its left one brown, its right one white)
    for sx in (-1, 1):
        root = head + Vector((sx * 0.082, 0.012, 0.035))
        along = Vector((sx * 1.0, -0.12, -0.32)).normalized()
        across = Vector((0, 1, 0)).cross(along).normalized() if sx > 0 else along.cross(Vector((0, 1, 0))).normalized()
        flat = along.cross(across).normalized()
        blob(sh, PATCH if sx > 0 else LEG, root + along * 0.042, across * 0.024, flat * 0.009, along * 0.046,
             sphere_prof(4, bottom=0.8), 6, lo=0.72)
    # (the tail: thin, from the rump down behind, a dark tuft at its end)
    t0 = Vector((0.0, 0.25, 0.35))
    stalk(sh, [t0, Vector((0.0, 0.302, 0.3)), Vector((0.0, 0.318, 0.21))], [0.011, 0.009, 0.008], 5, LEG, lambda s: 0.78)
    blob(sh, HOOF, (0.0, 0.321, 0.19), (0.022, 0, 0), (0, 0.02, 0), (0, 0, 0.034), sphere_prof(4), 6, lo=0.7)

    # (four short round legs, each built apart from the body (marked), a dark hoof at its foot)
    marks = []
    for leg, sx, y in LEGS:
        start = len(sh.bm.verts)
        x = sx * 0.09
        blob(sh, LEG, (x, y, 0.135), (0.041, 0, 0), (0, 0.041, 0), (0, 0, 0.1),
             [(0.0, -0.9), (0.92, -0.8), (1.0, 0.1), (1.05, 0.75), (0.0, 1.0)], 7, lo=0.64)
        blob(sh, HOOF, (x, y - 0.002, 0.027), (0.044, 0, 0), (0, 0.045, 0), (0, 0, 0.027),
             [(0.0, -1.0), (0.98, -0.85), (0.94, 0.55), (0.0, 0.9)], 7, lo=0.7)
        marks.append((start, len(sh.bm.verts), leg))
    o = sh.done(mat)
    me = o.data
    at = me.attributes.new("_leg", "FLOAT2", "POINT")
    vals = [0.0] * (2 * len(me.vertices))
    for start, end, leg in marks:
        for i in range(start, end):
            vals[2 * i] = float(leg)
            vals[2 * i + 1] = max(0.0, HIP_Z - me.vertices[i].co.z)
    at.data.foreach_set("vector", vals)
    k.collide_none()
    k.finish("animal_cow", opts, budget=1200, smooth_angle=80, keep_origin=True, attributes=True)


cow()
