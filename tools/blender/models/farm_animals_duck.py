"""The farm's duck (docs/design/GARDEN_FARM_REWORK_TASKS.md, stage 4a: T4a.1), remade as the chicken was (farm_chicken.py)
in the Painterly Storybook look. A Model Script: see docs/BLENDER.md. It was farm_ranch.py's duck().

  animal_duck  a cute duck (about 0.28 m tall, 0.39 m long, as before): a plump round body lying long, soft and smooth,
               its back rising behind into a little upturned tail tuft; a big round head on a short neck with a face (two
               dark eyes with a shine, pink cheeks) and a flat, wide orange bill; a wing folded at each side; two short
               orange legs on wide webbed feet. Painted feathers: soft scallops over the body, a lighter breast, darker
               wing tips. Not the chicken: long and low, a neck, a flat bill, no comb, webbed feet.

Its picture keeps the four slots of animal_pics.py (256 x 1024: own, coat, the merchant's rare look, spare; the same
bands in the same rows in each, a gutter at each slot's ends), so the game's slot moves still work: its rare look is the
blue duck as before (slate blue, its tail tip darker). Material duck_own4, as before.

Leg marks (stage 4b's leg swing): a point attribute `_leg` (two floats: which leg (0 the body, 1 its left leg (+x), 2
its right (-x)) and how far below that leg's hip in metres), each leg built apart from the body (the kit welds points
within 0.1 mm), exported with k.finish(..., attributes=True).

Origin: between the feet, the ground at z = 0. Collision: none (docs/COLLISION.md).
Build it:  tools\\blender\\make-model.ps1 farm_animals_duck
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import TAU, Sheet, make_image, paint_band, rgb, shaded_material, stalk  # noqa: E402

opts = k.args()

# ---------------------------------------------------------------------------
# The picture: four slots of 256 rows (animal_pics.py's layout), the bands in each slot's rows (bottom up)

HALF = 256
GUTTER = 8
SLOTS = 4
LAYOUT = [("body", 84), ("head", 40), ("wing", 52), ("tip", 20), ("bill", 24), ("eye", 12), ("shine", 8)]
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


def feathers(img, name, lo, hi, rim, rows, cols, seed, light=None, tips=None, light_v=0.42):
    """Soft painted feather scallops over a band (farm_chicken.py's): each a rounded U, its round end down, a darker rim
    round it; light: a lighter breast below (u 0.75, about v light_v); tips: darker towards the band's top (the wing's tips)."""
    y0, y1 = EDGES[name]
    h = y1 - y0
    lo, hi, rim = rgb(lo), rgb(hi), rgb(rim)
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, lo, hi, seed, mottle=0.04, power=0.9)
    base = tmp[..., :3].copy()
    col = base.copy()
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    rng = random.Random(seed)
    rh, cw = h / rows, 256.0 / cols
    for kk in range(-1, rows + 1):
        for i in range(cols):
            cx = (i + 0.5 * (kk % 2)) * cw + rng.uniform(-2, 2)
            yb = kk * rh + rng.uniform(-1, 1)
            ex = _wrap(xx - cx) / (cw * 0.56)
            ey = (yy - (yb + rh * 0.55)) / (rh * 0.62)
            d = np.where(ey < 0, np.sqrt(ex * ex + ey * ey), np.abs(ex))
            inside = np.clip((1.0 - d) * 5, 0, 1)
            if not inside.any():
                continue
            lift = 1.0 + 0.06 * np.clip(-ey, 0, 1)
            col = col * (1 - inside[..., None]) + base * lift[..., None] * inside[..., None]
            r = np.clip((d - 0.7) * 5, 0, 1) * inside * np.clip(-ey * 3, 0, 1)
            col = col * (1 - 0.7 * r[..., None]) + rim[None, None, :] * (0.7 * r[..., None])
    v = (yy + 0.5) / h
    if light is not None:
        u = (xx + 0.5) / 256
        w = np.exp(-((((u - 0.75 + 0.5) % 1.0) - 0.5) / 0.14) ** 2) * np.clip(1 - np.abs(v - light_v) / 0.55, 0, 1)
        col = col * (1 - 0.7 * w[..., None]) + rgb(light)[None, None, :] * (0.7 * w[..., None])
    if tips is not None:
        w = np.clip((v - 0.4) / 0.6, 0, 1) ** 1.1
        col = col * (1 - 0.75 * w[..., None]) + rgb(tips)[None, None, :] * (0.75 * w[..., None])
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def head_band(img, lo, hi, cheek, seed):
    """The head: a soft mottle and two pink cheeks below the eyes, either side of the face (u 0.75)."""
    y0, y1 = EDGES["head"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.8)
    col = tmp[..., :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    for cu in (0.645, 0.855):
        d = np.sqrt((_wrap(xx - cu * 256) / 12.0) ** 2 + ((yy - 0.5 * h) / 4.5) ** 2)
        m = 0.7 * np.clip(1.0 - d, 0, 1) ** 0.8
        col = col * (1 - m[..., None]) + rgb(cheek)[None, None, :] * m[..., None]
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def plain(img, name, lo, hi, seed):
    y0, y1 = EDGES[name]
    paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), seed, mottle=0.05, streaks=0.05, power=0.9)


def slot(c, seed):
    img = np.zeros((HALF, 256, 4), np.float32)
    feathers(img, "body", c["body"][0], c["body"][1], c["rim"], 8, 12, seed, light=c["breast"], light_v=0.8)
    head_band(img, c["head"][0], c["head"][1], c["cheek"], seed + 1)
    feathers(img, "wing", c["wing"][0], c["wing"][1], c["wrim"], 4, 9, seed + 2, tips=c["tips"])
    plain(img, "tip", c["tip"][0], c["tip"][1], seed + 3)
    plain(img, "bill", "#E8801C", "#FFB040", seed + 4)
    plain(img, "eye", "#1E1410", "#3A2A20", seed + 5)
    plain(img, "shine", "#F4F0E8", "#FFFFFF", seed + 6)
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    return img


# (today's colours kept (farm_ranch.py's duck: one white for body, head and wings, a greyer tail tip), the feathers'
# rims and the wing tips a shade of the tail tip's)
OWN = {"body": ("#E8E6DE", "#FFFFFF"), "rim": "#CFCBBE", "breast": "#FFFFFF", "head": ("#E8E6DE", "#FFFFFF"),
       "cheek": "#F4A8A0", "wing": ("#FFFFFF", "#E8E6DE"), "wrim": "#CFCBBE", "tips": "#DAD7CC",
       "tip": ("#CFCBBE", "#ECEAE2")}
# (the merchant's blue duck, as before: slate blue, its tail tip darker)
BLUE = {"body": ("#5E7EA6", "#8EAED4"), "rim": "#3E5A80", "breast": "#8EAED4", "head": ("#5E7EA6", "#8EAED4"),
        "cheek": "#C890A4", "wing": ("#8EAED4", "#5E7EA6"), "wrim": "#3E5A80", "tips": "#4E6A90",
        "tip": ("#3E5A80", "#5E7AA0")}


def picture():
    own = slot(OWN, 60)
    # (own, coat (its own again), the merchant's rare look (rows 512 to 767, as before), spare (own))
    return make_image("duck_pic", np.concatenate([own, own, slot(BLUE, 70), own], 0))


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
            if n.length < 1e-9:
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
# Leg marks: which leg each point is on and how far below its hip (stage 4b's swing reads them)

LEGS = {}


def mark_leg(sh, n0, which, hip_z):
    """Marks the points made since there were n0 (a leg and its foot) as leg `which`, each with its depth below the hip."""
    for i, v in enumerate(list(sh.bm.verts)[n0:]):
        LEGS[n0 + i] = (float(which), max(0.0, hip_z - v.co.z))


def put_leg_marks(o):
    me = o.data
    vals = [0.0] * (2 * len(me.vertices))
    for i, (a, b) in LEGS.items():
        vals[2 * i], vals[2 * i + 1] = a, b
    me.attributes.new("_leg", "FLOAT2", "POINT").data.foreach_set("vector", vals)


def webbed_foot(sh, ankle, sx, rc):
    """A flat, wide webbed foot: a fan from the ankle forward and a little out, its front edge scalloped into three toes."""
    fwd = Vector((sx * 0.14, -1.0, 0.0)).normalized()
    side = Vector((-fwd.y, fwd.x, 0.0))
    u0, v0, u1, v1 = rc
    pts, uvs, shades = [], [], []
    nj, ni, spread = 3, 6, 0.62
    for j in range(nj + 1):
        s = j / nj
        row_p, row_uv, row_c = [], [], []
        for i in range(ni + 1):
            a = -spread + 2 * spread * i / ni
            f = 0.86 + 0.14 * math.cos(TAU * i / 3)  # (toes at both edges and the middle, the web dipping between)
            r = 0.007 + 0.042 * s * (1 - (1 - f) * s * s)
            d = fwd * math.cos(a) + side * math.sin(a)
            p = Vector((ankle.x, ankle.y, 0.0)) + d * r
            p.z = 0.0012 + 0.0025 * (1 - s) + 0.0015 * s * s * (1 - f) / 0.21
            row_p.append(p)
            row_uv.append((u0 + (u1 - u0) * i / ni, v0 + (v1 - v0) * s))
            row_c.append((0.86 - 0.08 * s,) * 3)
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    sh.grid(pts, uvs, shades)


def duck():
    k.empty_scene()
    mat = shaded_material("duck_own4", picture(), clip=False)  # (four slots a picture, as before)
    BODY, HEAD, WING, TIP, BILL, EYE, SHINE = (rect(n) for n, _ in LAYOUT)
    sh = Sheet("animal_duck")

    # (the body: a plump egg lying long, its breast full and low, its back rising behind into the tail)
    bc = Vector((0.0, 0.035, 0.108))

    def body_shape(p):
        ly = (p.y - bc.y) / 0.148
        lz = (p.z - bc.z) / 0.07
        if ly > 0:
            p = p + Vector((-p.x * 0.28 * ly ** 3, 0.01 * ly * ly * max(0.0, lz + 0.2), 0.06 * ly ** 3 * max(0.0, lz + 0.6)))
        if ly < 0:
            p = p + Vector((0, -0.012 * ly * ly * max(0.0, 1 - abs(lz + 0.15)), 0))
        if lz < 0:  # (its belly a little flat)
            p = Vector((p.x, p.y, bc.z + (p.z - bc.z) * 0.88))
        return p

    # (its pole along it, tail (v 0) to breast (v 1), so the feathers' ends point back and its breast (u 0.75) is below)
    blob(sh, BODY, bc, (0.085, 0, 0), (0, 0, 0.07), (0, -0.148, 0), sphere_prof(9), 16, deform=body_shape, lo=0.6)
    # (a short neck up from the breast, and the big round head on it, its face to -y)
    blob(sh, BODY, (0.0, -0.082, 0.158), (0.042, 0, 0), (0, 0.04, 0), (0, 0, 0.05), sphere_prof(5), 10, lo=0.66)
    head = Vector((0.0, -0.1, 0.213))
    R = 0.058
    blob(sh, HEAD, head, (R, 0, 0), (0, R, 0), (0, 0, R * 0.97), sphere_prof(8), 14, lo=0.7)
    # (the bill: flat and wide, forward from the face, widening to a round tip, its pole along it)
    bill = head + Vector((0.0, -R * 0.82, -0.014))

    def bill_shape(p):
        t = max(0.0, min(1.0, (bill.y - p.y) / 0.05))
        return Vector((p.x * (0.8 + 0.35 * t), p.y, p.z + 0.006 * t * t))

    blob(sh, BILL, bill + Vector((0, -0.022, 0)), (0.026, 0, 0), (0, 0, 0.0105), (0, -0.038, 0), sphere_prof(5, top=1.0), 10,
         deform=bill_shape, lo=0.78)
    # (the eyes: dark, set wide on the face, each with a white shine)
    for sx in (-1, 1):
        d = Vector((sx * 0.64, -0.68, 0.26)).normalized()
        e = head + d * (R * 0.93)
        blob(sh, EYE, e, (0.0095, 0, 0), (0, 0.0095, 0), (0, 0, 0.012), sphere_prof(4), 7, lo=0.85)
        blob(sh, SHINE, e + d * 0.0075 + Vector((0, 0, 0.0045)), (0.0032, 0, 0), (0, 0.0032, 0), (0, 0, 0.0032), sphere_prof(3), 4, lo=1.0)
    # (the wings: folded flat at its sides along the body, their tips back and a little up; tips at v = 1)
    for sx in (-1, 1):
        c = Vector((sx * 0.079, 0.04, 0.12))
        tilt = Matrix.Rotation(sx * 0.1, 3, Vector((0, 0, 1))) @ Matrix.Rotation(0.14, 3, Vector((1, 0, 0)))
        blob(sh, WING, c, tilt @ Vector((0.0145, 0, 0)), tilt @ Vector((0, 0, -0.038)), tilt @ Vector((0, 0.085, 0)),
             [(0, -1), (0.62, -0.86), (0.92, -0.5), (1, -0.05), (0.85, 0.4), (0.5, 0.76), (0.16, 0.95), (0, 1)], 9, lo=0.7,
             deform=lambda p, c=c: p + Vector((-sx * 0.22 * max(0.0, p.y - c.y), 0, 0)))
    # (the tail: a little upturned tuft, two soft points up and back)
    for a in (-0.32, 0.32):
        turn = Matrix.Rotation(a, 3, Vector((0, 1, 0))) @ Matrix.Rotation(-0.95, 3, Vector((1, 0, 0)))
        foot = Vector((0.0, 0.165, 0.138))
        blob(sh, TIP, foot + turn @ Vector((0, 0, 0.022)), turn @ Vector((0.014, 0, 0)), turn @ Vector((0, 0.008, 0)),
             turn @ Vector((0, 0, 0.03)), [(0, -1), (0.75, -0.65), (1, -0.15), (0.75, 0.4), (0.35, 0.8), (0, 1)], 6, lo=0.7)
    # (two short orange legs on wide webbed feet, each built apart from the body: its own points)
    for sx, which in ((1, 1), (-1, 2)):
        n0 = len(sh.bm.verts)
        hip, ankle = Vector((sx * 0.038, 0.012, 0.058)), Vector((sx * 0.042, 0.0, 0.0075))
        stalk(sh, [hip, (hip + ankle) / 2, ankle], [0.011, 0.0088, 0.0075], 5, BILL, lambda s: 0.8 + 0.1 * s)
        webbed_foot(sh, ankle, sx, BILL)
        mark_leg(sh, n0, which, hip.z)
    n = len(sh.bm.verts)
    o = sh.done(mat)
    assert len(o.data.vertices) == n
    put_leg_marks(o)
    k.collide_none()
    k.finish("animal_duck", opts, budget=1200, smooth_angle=80, keep_origin=True, attributes=True)


duck()
