"""The farm's chicken (docs/design/GARDEN_FARM_REWORK_PRD.md: stage 2a's benchmark, approved 30 December 2026), remade
in the Painterly Storybook look. A Model Script: see docs/BLENDER.md. It was farm_ranch.py's chicken().

  animal_chicken  a cute chicken (about 0.33 m tall, as before): a plump round body, soft and smooth, its back rising into
                  a little fan of tail feathers; a big round head with a face (two dark eyes with a shine, pink cheeks, an
                  orange beak, a three-lobed red comb and a wattle); wings folded at its sides; short orange legs with
                  three toes each. Painted feathers: soft scallops over the body, a lighter breast, darker wing tips.

Its picture keeps the four slots of animal_pics.py (256 x 1024: own, coat, the merchant's rare look, spare; the same
bands in the same rows in each, a gutter at each slot's ends), so the game's slot moves still work: its rare look is the
speckled hen as before (mahogany, cream speckles). Material chicken_own4, as before.

Leg marks (stage 4: docs/design/GARDEN_FARM_REWORK_TASKS.md, T4a.1): a point attribute `_leg` on each leg's points (its
look unchanged), each leg built apart from the body.

Origin: the middle of the foot, the ground at z = 0. Collision: none (docs/COLLISION.md).
Build it:  tools\\blender\\make-model.ps1 farm_chicken
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import TAU, Sheet, lathe_tilted, make_image, noise, paint_band, rgb, shaded_material, stalk  # noqa: E402

opts = k.args()

# ---------------------------------------------------------------------------
# The picture: four slots of 256 rows (animal_pics.py's layout), the bands in each slot's rows (bottom up)

HALF = 256
GUTTER = 8
SLOTS = 4
LAYOUT = [("body", 84), ("head", 40), ("wing", 52), ("comb", 24), ("beak", 20), ("eye", 12), ("shine", 8)]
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


def feathers(img, name, lo, hi, rim, rows, cols, seed, light=None, tips=None, speck=None):
    """Soft painted feather scallops over a band: each a rounded U, its round end down (towards the feet or the wing's
    root), a darker rim round it, the upper rows lying over the lower; light: a lighter breast at the front (u 0.75);
    tips: darker towards the band's top (the wing's and tail's tips); speck: cream speckles (the rare look)."""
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
            lift = 1.0 + 0.06 * np.clip(-ey, 0, 1)  # (a feather a touch lighter towards its round end)
            col = col * (1 - inside[..., None]) + base * lift[..., None] * inside[..., None]
            r = np.clip((d - 0.7) * 5, 0, 1) * inside * np.clip(-ey * 3, 0, 1)
            col = col * (1 - 0.8 * r[..., None]) + rim[None, None, :] * (0.8 * r[..., None])
    v = (yy + 0.5) / h
    if light is not None:
        u = (xx + 0.5) / 256
        w = np.exp(-((((u - 0.75 + 0.5) % 1.0) - 0.5) / 0.14) ** 2) * np.clip(1 - np.abs(v - 0.42) / 0.55, 0, 1)
        col = col * (1 - 0.7 * w[..., None]) + rgb(light)[None, None, :] * (0.7 * w[..., None])
    if tips is not None:
        w = np.clip((v - 0.4) / 0.6, 0, 1) ** 1.1
        col = col * (1 - 0.75 * w[..., None]) + rgb(tips)[None, None, :] * (0.75 * w[..., None])
    if speck is not None:
        c = rgb(speck)
        for _ in range(int(h * 256 / 260)):
            cx, cy, rr = rng.uniform(0, 256), rng.uniform(2, h - 2), rng.uniform(1.6, 3.2)
            dd = np.sqrt((_wrap(xx - cx) / rr) ** 2 + ((yy - cy) / (rr * 0.75)) ** 2)
            m = np.clip((1.1 - dd) * 4, 0, 1)
            col = col * (1 - m[..., None]) + c[None, None, :] * m[..., None]
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def head_band(img, lo, hi, cheek, seed):
    """The head: soft small feathers (just a mottle) and two pink cheeks under the eyes (u 0.65 and 0.85)."""
    y0, y1 = EDGES["head"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.8)
    col = tmp[..., :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    for cu in (0.655, 0.845):
        d = np.sqrt((_wrap(xx - cu * 256) / 13.0) ** 2 + ((yy - 0.47 * h) / 4.5) ** 2)
        m = 0.75 * np.clip(1.0 - d, 0, 1) ** 0.8
        col = col * (1 - m[..., None]) + rgb(cheek)[None, None, :] * m[..., None]
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def plain(img, name, lo, hi, seed):
    y0, y1 = EDGES[name]
    paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), seed, mottle=0.05, streaks=0.05, power=0.9)


def slot(c, seed):
    img = np.zeros((HALF, 256, 4), np.float32)
    feathers(img, "body", c["body"][0], c["body"][1], c["rim"], 7, 16, seed, light=c["breast"], speck=c.get("speck"))
    head_band(img, c["head"][0], c["head"][1], c["cheek"], seed + 1)
    feathers(img, "wing", c["wing"][0], c["wing"][1], c["wrim"], 4, 9, seed + 2, tips=c["tips"], speck=c.get("speck"))
    plain(img, "comb", "#C8242A", "#F0504A", seed + 3)
    plain(img, "beak", "#E07A1A", "#FFAE3C", seed + 4)
    plain(img, "eye", "#1E1410", "#3A2A20", seed + 5)
    plain(img, "shine", "#F4F0E8", "#FFFFFF", seed + 6)
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    return img


OWN = {"body": ("#E4D6BA", "#FFF9EC"), "rim": "#B49A70", "breast": "#FFFCF4", "head": ("#F2E8D4", "#FFFBF2"),
       "cheek": "#F2A29C", "wing": ("#F4EAD6", "#E6D6B6"), "wrim": "#A88E64", "tips": "#A08458"}
RARE = {"body": ("#6A3C24", "#8E5A38"), "rim": "#43240F", "breast": "#A06A40", "head": ("#7A4A2C", "#966238"),
        "cheek": "#C47462", "wing": ("#7E4C2C", "#64381E"), "wrim": "#3A1E0C", "tips": "#2E180A", "speck": "#F4EAD6"}


def picture():
    own = slot(OWN, 80)
    # (own, coat (its own again), the merchant's rare look (rows 512 to 767, as before), spare (own))
    return make_image("chicken_pic", np.concatenate([own, own, slot(RARE, 90), own], 0))


# ---------------------------------------------------------------------------
# Shapes: soft blobs (rings round a pole), shaded by which way each point faces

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
# Leg marks (the farm rework's stage 4: the leg swing reads them): a point attribute `_leg`, (which leg (0 the body, 1 its
# left leg (+x), 2 its right (-x)), how far below that leg's hip in metres), exported with finish(attributes=True)

LEGS = {}


def mark_leg(sh, n0, which, hip_z):
    """Marks the points made since there were n0 (a leg and its toes) as leg `which`, each with its depth below the hip."""
    for i, v in enumerate(list(sh.bm.verts)[n0:]):
        LEGS[n0 + i] = (float(which), max(0.0, hip_z - v.co.z))


def put_leg_marks(o):
    me = o.data
    vals = [0.0] * (2 * len(me.vertices))
    for i, (a, b) in LEGS.items():
        vals[2 * i], vals[2 * i + 1] = a, b
    me.attributes.new("_leg", "FLOAT2", "POINT").data.foreach_set("vector", vals)


def chicken():
    k.empty_scene()
    mat = shaded_material("chicken_own4", picture(), clip=False)  # (four slots a picture, as before)
    BODY, HEAD, WING, COMB, BEAK, EYE, SHINE = (rect(n) for n, _ in LAYOUT)
    sh = Sheet("animal_chicken")

    # (the body: a plump egg, a little forward-heavy, its back rising behind into the tail's root)
    bc = Vector((0.0, 0.008, 0.135))

    def body_shape(p):
        ly = (p.y - bc.y) / 0.11
        lz = (p.z - bc.z) / 0.085
        if ly > 0:
            p = p + Vector((0, 0.012 * ly * ly * max(0.0, lz + 0.3), 0.03 * ly * ly * max(0.0, lz + 0.4)))
        if ly < 0:  # (the breast fuller, a little low)
            p = p + Vector((0, -0.012 * ly * ly * max(0.0, 1 - abs(lz + 0.1)), 0))
        return p

    blob(sh, BODY, bc, (0.1, 0, 0), (0, 0.11, 0), (0, 0, 0.085), sphere_prof(9, bottom=0.92), 16, deform=body_shape, lo=0.6)
    # (the head: big and round, a little forward, its face to -y)
    head = Vector((0.0, -0.07, 0.258))
    R = 0.066
    blob(sh, HEAD, head, (R, 0, 0), (0, R, 0), (0, 0, R * 0.98), sphere_prof(8), 14, lo=0.7)
    # (the comb: three soft red lobes along its crown, the middle one tallest; the wattle under the beak)
    for dy, hz in ((-0.026, 0.017), (0.0, 0.022), (0.026, 0.015)):
        blob(sh, COMB, head + Vector((0, dy - 0.004, R - 0.012 + hz * 0.5)), (0.009, 0, 0), (0, 0.014, 0), (0, 0, hz),
             sphere_prof(4), 7, lo=0.72)
    blob(sh, COMB, head + Vector((0, -R * 0.86, -0.032)), (0.008, 0, 0), (0, 0.009, 0), (0, 0, 0.016), sphere_prof(4), 6, lo=0.7)
    # (the beak: a short orange cone forward, its tip a little down)
    lathe_tilted(sh, [(0.016, 0.0), (0.011, 0.014), (0.0, 0.03)], 7, BEAK, lambda s: 0.85 + 0.15 * s,
                 at=tuple(head + Vector((0.0, -R * 0.9, -0.008))), axis=(1, 0, 0), angle=math.pi / 2 + 0.2)
    # (the eyes: dark, set wide on the face, each with a white shine)
    for sx in (-1, 1):
        d = Vector((sx * 0.6, -0.72, 0.22)).normalized()
        e = head + d * (R * 0.94)
        blob(sh, EYE, e, (0.0105, 0, 0), (0, 0.0105, 0), (0, 0, 0.013), sphere_prof(4), 7, lo=0.85)
        blob(sh, SHINE, e + d * 0.008 + Vector((0, 0, 0.005)), (0.0035, 0, 0), (0, 0.0035, 0), (0, 0, 0.0035), sphere_prof(3), 4, lo=1.0)
    # (the wings: folded flat at its sides, their tips back and a little up; the pole along the wing, tips at v = 1)
    for sx in (-1, 1):
        tilt = Matrix.Rotation(sx * 0.1, 3, Vector((0, 0, 1))) @ Matrix.Rotation(0.32, 3, Vector((1, 0, 0)))
        blob(sh, WING, (sx * 0.104, 0.03, 0.142), tilt @ Vector((0.011, 0, 0)), tilt @ Vector((0, 0, 0.036)),
             tilt @ Vector((0, 0.064, 0)), sphere_prof(6, bottom=0.75, top=1.0), 9, lo=0.66,
             deform=lambda p, c=Vector((sx * 0.104, 0.03, 0.142)): p + Vector((0, 0, -0.25 * max(0.0, p.y - c.y))))
    # (the tail: a little fan of three soft feathers, up and back)
    for a in (-0.42, 0.0, 0.42):
        turn = Matrix.Rotation(a, 3, Vector((0, 1, 0))) @ Matrix.Rotation(-0.75, 3, Vector((1, 0, 0)))
        foot = Vector((0.0, 0.085, 0.19))
        blob(sh, WING, foot + turn @ Vector((0, 0, 0.032)), turn @ Vector((0.017, 0, 0)), turn @ Vector((0, 0.009, 0)),
             turn @ Vector((0, 0, 0.04)), sphere_prof(4), 6, lo=0.7)
    # (short orange legs, three toes forward and out; each built apart from the body (its own points), marked as its leg)
    for sx in (-1, 1):
        n0 = len(sh.bm.verts)
        hip, ankle = Vector((sx * 0.034, 0.0, 0.07)), Vector((sx * 0.036, -0.004, 0.006))
        stalk(sh, [hip, (hip + ankle) / 2, ankle], [0.0095, 0.0075, 0.007], 5, BEAK, lambda s: 0.8 + 0.1 * s)
        for a in (-0.55, 0.0, 0.55):
            d = Vector((math.sin(a) + sx * 0.15, -math.cos(a), 0)).normalized()
            stalk(sh, [ankle, ankle + d * 0.022 + Vector((0, 0, -0.003)), ankle + d * 0.036 + Vector((0, 0, -0.004))],
                  [0.0055, 0.0045, 0.0032], 4, BEAK, lambda s: 0.85, cap_top=True)
        mark_leg(sh, n0, 1 if sx > 0 else 2, hip.z)
    n = len(sh.bm.verts)
    o = sh.done(mat)
    assert len(o.data.vertices) == n
    put_leg_marks(o)
    k.collide_none()
    k.finish("animal_chicken", opts, budget=1200, smooth_angle=80, keep_origin=True, attributes=True)


chicken()
