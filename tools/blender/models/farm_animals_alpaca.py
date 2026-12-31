"""The farm's alpaca (docs/design/GARDEN_FARM_REWORK_TASKS.md, stage 4a: T4a.1), remade as the chicken was
(farm_chicken.py): soft rounded shapes shaded by which way they face, a painted fleece, a face, real legs and feet. A
Model Script: see docs/BLENDER.md. It was farm_ranch2.py's alpaca().

  animal_alpaca   a cute alpaca (about 0.8 m tall to its ears, 0.48 long: the tallest animal, under the event lanterns'
                  0.87 m): a fluffy oval body, a long fluffy neck with a puffed chest, a small head under a big fluffy
                  topknot, two banana ears curving in at their tips (pink inside), big dark eyes with a shine and long
                  lashes, pink cheeks, a pale muzzle with a little smile; four slim legs, fluffy at the top, each on two
                  dark toes; a puff of a tail. Painted fleece: soft curls, the topknot lighter. (Not the sheep: the long
                  neck, the topknot and the ears stand up over its body.)

Its picture keeps the four slots of animal_pics.py (256 x 1024: own, coat, the merchant's look, spare; the same bands in
the same rows in each, a gutter at each slot's ends), so the game's slot moves still work: the coat is the moonlight coat
as before (silver-blue fleece starred with white, silver toes, its face its own), the merchant's look the chocolate
alpaca (deep brown fleece, a lighter face). Material alpaca_own4, as before.

Leg marks (stage 4b's swing): a point attribute `_leg` (x: which leg, 0 the body, 1 front-left (+x: the animal's own
left, its head to -y), 2 front-right, 3 back-left, 4 back-right; y: how far below that leg's hip in metres), each leg
built apart from the body, exported with k.finish(attributes=True).

Origin: as today's model's (the legs' middle may sit a few cm off it: harmless, its reach and ground checked), the ground at z = 0. Collision: none (docs/COLLISION.md).
Build it:  tools\\blender\\make-model.ps1 farm_animals_alpaca
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import TAU, Sheet, make_image, paint_band, rgb, shaded_material  # noqa: E402

opts = k.args()

# ---------------------------------------------------------------------------
# The picture: four slots of 256 rows (animal_pics.py's layout), the bands in each slot's rows (bottom up)

HALF = 256
GUTTER = 8
SLOTS = 4
LAYOUT = [("fleece", 64), ("fluff", 32), ("leg", 32), ("face", 36), ("muzzle", 20), ("ear", 20), ("toe", 16),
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


def fleece(img, name, lo, hi, curl, seed, size=7.0, stars=None, aspect=0.3):
    """Soft painted fleece: rows of little round curls, each lighter at its top and shadowed under; stars: the moonlight
    coat's white sparkles (a soft dot with four short rays). aspect: a row's height against a column's width on the model
    (a band's v runs a body's whole length, its u once round it: the curls drawn that much flatter, so round on it)."""
    y0, y1 = EDGES[name]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.8)
    col = tmp[..., :3].copy()
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    rng = random.Random(seed)
    dark = rgb(curl)
    rows = max(2, int(round(h / (size * aspect * 1.6))))
    cols = int(round(256 / (size * 1.7)))
    rh, cw = h / rows, 256.0 / cols
    for kk in range(-1, rows + 1):
        for i in range(cols):
            cx = (i + 0.5 * (kk % 2)) * cw + rng.uniform(-2.5, 2.5)
            cy = (kk + 0.5) * rh + rng.uniform(-1.5, 1.5)
            rx, ry = size * rng.uniform(0.85, 1.1), size * aspect * rng.uniform(0.85, 1.05)
            dx, dy = _wrap(xx - cx) / rx, (yy - cy) / ry
            d = np.sqrt(dx * dx + dy * dy)
            inside = np.clip((1.0 - d) * 4, 0, 1)
            if not inside.any():
                continue
            lift = 0.08 * np.clip(1 - d, 0, 1) * np.clip(0.4 + dy, 0, 1)
            col = col * (1 + lift[..., None])
            rim = np.clip((d - 0.55) * 3, 0, 1) * inside * np.clip(-dy * 1.6, 0, 1)
            col = col * (1 - 0.55 * rim[..., None]) + dark[None, None, :] * (0.55 * rim[..., None])
    if stars:
        c = rgb(stars[0])
        for _ in range(stars[1]):
            cx, cy, rr = rng.uniform(0, 256), rng.uniform(2, h - 2), rng.uniform(2.6, 4.2)
            dx, dy = _wrap(xx - cx), (yy - cy) / aspect
            dot = np.clip(1.15 - np.sqrt(dx * dx + dy * dy) / rr, 0, 1) * 1.6
            ray = (np.exp(-(dx / 0.8) ** 2) * np.clip(1 - np.abs(dy) / (rr * 2.4), 0, 1)
                   + np.exp(-(dy / 0.8) ** 2) * np.clip(1 - np.abs(dx) / (rr * 2.4), 0, 1))
            m = np.clip(np.maximum(dot, ray), 0, 1)[..., None]
            col = col * (1 - m) + c[None, None, :] * m
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def face_band(img, lo, hi, cheek, seed):
    """The head: soft short fur and two pink cheeks under the eyes (u 0.66 and 0.84: the head's front is u 0.75)."""
    y0, y1 = EDGES["face"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.8)
    col = tmp[..., :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    for cu in (0.655, 0.845):
        d = np.sqrt((_wrap(xx - cu * 256) / 12.0) ** 2 + ((yy - 0.36 * h) / 4.5) ** 2)
        m = 0.7 * np.clip(1.0 - d, 0, 1) ** 0.8
        col = col * (1 - m[..., None]) + rgb(cheek)[None, None, :] * m[..., None]
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def ear_band(img, lo, hi, inner, seed):
    """The ears: their own colour, pink down the inside (u near 0: the side facing forward), the tips plain."""
    y0, y1 = EDGES["ear"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.9)
    col = tmp[..., :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    v = (yy + 0.5) / h
    m = 0.85 * np.clip(1 - np.abs(_wrap(xx)) / 44.0, 0, 1) ** 0.7 * np.clip((0.82 - v) / 0.2, 0, 1) * np.clip(v / 0.15, 0, 1)
    col = col * (1 - m[..., None]) + rgb(inner)[None, None, :] * m[..., None]
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def plain(img, name, lo, hi, seed):
    y0, y1 = EDGES[name]
    paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), seed, mottle=0.05, streaks=0.05, power=0.9)


def slot(c, seed):
    img = np.zeros((HALF, 256, 4), np.float32)
    fleece(img, "fleece", *c["fleece"], c["curl"], seed, size=7.0, stars=c.get("stars"))
    fleece(img, "fluff", *c["fluff"], c["fcurl"], seed + 1, size=6.0, stars=c.get("stars") and (c["stars"][0], c["stars"][1] // 3))
    plain(img, "leg", *c["leg"], seed + 2)
    face_band(img, *c["face"], c["cheek"], seed + 3)
    plain(img, "muzzle", *c["muzzle"], seed + 4)
    ear_band(img, *c["ear"], c["inner"], seed + 5)
    plain(img, "toe", *c["toe"], seed + 6)
    plain(img, "eye", *c["eye"], seed + 7)
    plain(img, "shine", "#F4F0E8", "#FFFFFF", seed + 8)
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    return img


# (each look's colours as today's (farm_ranch2.py's alpaca): fleece, face (its muzzle and ears too), eyes, legs and toes
# (today's hooves); only the curls' shadow, the cheeks and the ears' pink are painted on)
OWN = {"fleece": ("#DCC6A2", "#F4E6C8"), "curl": "#B49C78", "fcurl": "#C8B08C", "fluff": ("#DCC6A2", "#F4E6C8"),
       "leg": ("#6A5244", "#8A6E5C"), "face": ("#C8A880", "#E4C8A0"), "cheek": "#EE9C8E", "muzzle": ("#C8A880", "#E4C8A0"),
       "ear": ("#C8A880", "#E4C8A0"), "inner": "#EEA8A0", "toe": ("#5A4438", "#6A5244"), "eye": ("#1E1410", "#3A2A20")}
# (the moonlight coat (stage 7g3's): silver-blue fleece starred with white, silver legs and toes; its face its own)
MOON = dict(OWN, fleece=("#7E90C8", "#B8C6EE"), curl="#5E70AA", fcurl="#6A7CB6", fluff=("#7E90C8", "#B8C6EE"),
            leg=("#A8AEC4", "#E8EAF4"), toe=("#A8AEC4", "#D0D4E4"), stars=("#FFFFFF", 54))
# (the merchant's chocolate alpaca: deep brown fleece, a lighter face)
CHOC = {"fleece": ("#5C3A24", "#7E5636"), "curl": "#3E2414", "fcurl": "#4A2C1A", "fluff": ("#5C3A24", "#7E5636"),
        "leg": ("#3A2A22", "#54403A"), "face": ("#7A5238", "#9A7052"), "cheek": "#B4705E", "muzzle": ("#7A5238", "#9A7052"),
        "ear": ("#7A5238", "#9A7052"), "inner": "#B47868", "toe": ("#2E221C", "#3A2A22"), "eye": ("#0E0A08", "#24180F")}


def picture():
    own = slot(OWN, 410)
    # (own, the moonlight coat, the merchant's chocolate alpaca (rows 512 to 767, as before), spare (own))
    return make_image("alpaca_pic", np.concatenate([own, slot(MOON, 420), slot(CHOC, 430), own], 0))


# ---------------------------------------------------------------------------
# Shapes: soft blobs (rings round a pole) and tubes, shaded by which way each point faces

LIGHT = Vector((-0.45, -0.55, 0.0))  # (the painted light: from the front left)


def shade_n(n, lo=0.66):
    g = lo + (1.0 - lo) * (0.5 + 0.5 * n.z)
    g *= 1.0 + 0.16 * n.dot(LIGHT)
    return (min(1.0, g),) * 3


def _grid(sh, pts, rc, lo, closed_ends=True):
    """Rings of points (sides + 1 each, the last the first again) into the sheet, u round and v along, each point
    shaded by its normal (from its neighbours)."""
    u0, v0, u1, v1 = rc
    nr, sides = len(pts), len(pts[0]) - 1
    uvs, shades = [], []
    for j in range(nr):
        ru, rs = [], []
        for i in range(sides + 1):
            ru.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * j / (nr - 1)))
            a, b = pts[max(j - 1, 0)][i], pts[min(j + 1, nr - 1)][i]
            c, d = pts[j][(i - 1) % sides], pts[j][(i + 1) % sides]
            n = (d - c).cross(b - a)
            if n.length < 1e-12:  # (a pole: straight out from the next ring's middle)
                nb = pts[1 if j == 0 else nr - 2]
                n = pts[j][i] - sum(nb[:-1], Vector()) / sides
            rs.append(shade_n(n.normalized(), lo))
        uvs.append(ru)
        shades.append(rs)
    sh.grid(pts, uvs, shades)


def frame(pole):
    """Two sideways axes X, Y for a pole Z, right-handed (X x Y = Z), X as level as it can be."""
    z = Vector(pole).normalized()
    ref = Vector((0, 0, 1)) if abs(z.z) < 0.9 else Vector((1, 0, 0))
    x = ref.cross(z).normalized()
    return x, z.cross(x), z


def blob(sh, rc, at, X, Y, Z, prof, sides, lo=0.66, fluff=0.0, lobes=6, seed=0, deform=None):
    """A closed soft shape: rings (radius factor, height factor) up its pole Z (from -1 to 1), round in X and Y (the
    axes' lengths its radii; X x Y along Z). fluff: soft bumps round its rings (a fleece's), `lobes` of them a ring,
    shifted ring by ring. deform(p) moves each point (world space)."""
    at, X, Y, Z = Vector(at), Vector(X), Vector(Y), Vector(Z)
    rng = random.Random(seed)
    ph = rng.uniform(0, TAU)
    pts = []
    nr = len(prof)
    for j, (f, z) in enumerate(prof):
        row = []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            g = f * (1.0 + fluff * math.cos(lobes * th + ph + j * 2.2) * min(1.0, 3 * f))
            p = at + X * (g * math.cos(th)) + Y * (g * math.sin(th)) + Z * z
            row.append(deform(p) if deform else p)
        pts.append(row)
    _grid(sh, pts, rc, lo)


def sphere_prof(rows, bottom=1.0, top=1.0):
    """A ball's rings, pole to pole; bottom/top < 1 flatten that end."""
    out = []
    for j in range(rows + 1):
        a = math.pi * j / rows
        z = -math.cos(a)
        z *= bottom if z < 0 else top
        out.append((math.sin(a), z))
    return out


def tube(sh, rc, path, radii, sides, lo=0.66, flat=1.0, fluff=0.0, lobes=5, seed=0):
    """A closed round (or flattened: `flat` its width front to back) tube along `path`, `radii` at each point (0 at the
    ends closes them); u round from the side facing -y (for an upright tube), v along it."""
    path = [Vector(p) for p in path]
    n = len(path)
    rng = random.Random(seed)
    ph = rng.uniform(0, TAU)
    pts = []
    for j, p in enumerate(path):
        t = (path[min(j + 1, n - 1)] - path[max(j - 1, 0)]).normalized()
        a = (Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))).cross(t).normalized()
        b = t.cross(a)
        row = []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            r = radii[j] * (1.0 + fluff * math.cos(lobes * th + ph + j * 2.2))
            row.append(p + (a * (math.cos(th) * flat) + b * math.sin(th)) * r)
        pts.append(row)
    _grid(sh, pts, rc, lo)


def set_leg(o, which, hip_z):
    """The `_leg` marks of one part: (which leg (0 the body), how far below its hip in metres)."""
    me = o.data
    a = me.attributes.new("_leg", "FLOAT2", "POINT")
    vals = []
    for v in me.vertices:
        vals += [float(which), max(0.0, hip_z - v.co.z) if which else 0.0]
    a.data.foreach_set("vector", vals)


# ---------------------------------------------------------------------------
# The alpaca

def alpaca():
    k.empty_scene()
    mat = shaded_material("alpaca_own4", picture(), clip=False)  # (four slots a picture, as before)
    FLEECE, FLUFF, LEG, FACE, MUZZLE, EAR, TOE, EYE, SHINE = (rect(n) for n, _ in LAYOUT)
    sh = Sheet("animal_alpaca")

    # (the body: a fluffy oval lying along y (its head to -y), a little fuller at the back)
    bc = Vector((0.0, 0.035, 0.375))
    blob(sh, FLEECE, bc, (0.114, 0, 0), (0, 0, -0.104), (0, 0.178, 0), sphere_prof(8), 12, lo=0.6, fluff=0.06,
         lobes=7, seed=1)
    # (the tail: a little puff up at its back)
    blob(sh, FLUFF, (0.0, 0.215, 0.42), (0.03, 0, 0), (0, 0.03, 0), (0, 0, 0.034), sphere_prof(3), 6, lo=0.7,
         fluff=0.08, lobes=4, seed=2)
    # (the neck: long and fluffy, up from the body's front, leaning a little forward, a puffed chest at its foot)
    neck = [Vector((0.0, -0.085, 0.36)), Vector((0.0, -0.118, 0.43)), Vector((0.0, -0.135, 0.5)),
            Vector((0.0, -0.148, 0.57)), Vector((0.0, -0.158, 0.63))]
    path = [neck[0] + Vector((0, 0.01, -0.02))] + neck + [neck[-1] + Vector((0, -0.004, 0.035))]
    tube(sh, FLEECE, path, [0.0, 0.066, 0.064, 0.053, 0.05, 0.047, 0.0], 10, lo=0.66, flat=1.08, fluff=0.07, lobes=6,
         seed=3)
    # (the head: small and round, its face to -y; a pale muzzle forward)
    head = Vector((0.0, -0.168, 0.645))
    R = 0.052
    blob(sh, FACE, head, (R, 0, 0), (0, R * 1.08, 0), (0, 0, R * 1.02), sphere_prof(6), 10, lo=0.7)
    mz = head + Vector((0.0, -0.046, -0.026))
    MX, MY, MZ = 0.031, 0.027, 0.023
    blob(sh, MUZZLE, mz, (MX, 0, 0), (0, MY, 0), (0, 0, MZ), sphere_prof(4), 8, lo=0.74)
    # (the topknot: a big fluffy pom-pom on its crown, down over its brow)
    blob(sh, FLUFF, head + Vector((0.0, 0.004, 0.06)), (0.064, 0, 0), (0, 0.06, 0), (0, 0, 0.048), sphere_prof(6), 12,
         lo=0.72, fluff=0.11, lobes=7, seed=5)
    # (the ears: bananas up from the topknot's sides, curving in at their tips, flat front to back, pink inside)
    for sx in (-1, 1):
        base = head + Vector((sx * 0.044, 0.012, 0.074))
        path = [base, base + Vector((sx * 0.018, 0.0, 0.026)), base + Vector((sx * 0.021, -0.004, 0.054)),
                base + Vector((sx * 0.009, -0.006, 0.077)), base + Vector((-sx * 0.009, -0.006, 0.088))]
        tube(sh, EAR, path, [0.0, 0.017, 0.018, 0.013, 0.0], 6, lo=0.72, flat=0.5)
    # (the eyes: big and dark, set wide on the face, each with a white shine and two long lashes out at its top)
    for sx in (-1, 1):
        d = Vector((sx * 0.66, -0.72, 0.1)).normalized()
        e = head + d * (R * 0.9)
        X, Y, Z = frame(d)
        blob(sh, EYE, e, X * 0.0145, Y * 0.0172, Z * 0.0105, sphere_prof(4), 8, lo=0.9)
        blob(sh, SHINE, e + d * 0.0092 + Vector((0, 0, 0.006)) + X * 0.003, X * 0.0048, Y * 0.0048, Z * 0.002,
             sphere_prof(3), 5, lo=1.0)
        side = Vector((sx, 0, 0))
        for kk, (a, ln) in enumerate(((0.75, 0.014), (1.25, 0.013))):
            root = e + (Vector((0, 0, 1)) * math.cos(a * 0.9) + side * math.sin(a * 0.9)).normalized() * 0.015 + d * 0.003
            out = (Vector((0, 0, 1)) * math.cos(a) + side * math.sin(a) * 1.1 + d * 0.5).normalized()
            tip = root + out * ln + Vector((0, 0, 0.003))
            tube(sh, EYE, [root - out * 0.002, root, tip], [0.0, 0.0026, 0.0], 3, lo=0.9)
    # (a little smile under the muzzle's front)
    pts = []
    for i in range(5):
        x = -0.013 + 0.026 * i / 4
        z = mz.z - 0.006 - 0.005 * (1 - (x / 0.013) ** 2)
        q = 1 - (x / MX) ** 2 - ((z - mz.z) / MZ) ** 2
        y = mz.y - MY * math.sqrt(max(q, 0.0)) - 0.001
        pts.append(Vector((x, y, z)))
    path = [pts[0] + Vector((-0.002, 0.001, 0.001))] + pts + [pts[-1] + Vector((0.002, 0.001, 0.001))]
    tube(sh, EYE, path, [0.0, 0.0022, 0.0024, 0.0024, 0.0024, 0.0022, 0.0], 3, lo=0.9)
    body = sh.done(mat)
    set_leg(body, 0, 0.0)

    # (four slim legs, each its own part: fluffy at the top, slim below, two dark toes; 1 front-left (+x), 2
    # front-right, 3 back-left, 4 back-right)
    HIP = 0.33
    for which, (x, y) in enumerate(((0.056, -0.075), (-0.056, -0.075), (0.056, 0.135), (-0.056, 0.135)), start=1):
        ls = Sheet("leg%d" % which)
        tube(ls, FLEECE, [(x, y, HIP + 0.02), (x, y, HIP), (x * 1.02, y, 0.21), (x * 1.03, y, 0.15)],
             [0.0, 0.037, 0.031, 0.0], 7, lo=0.62, fluff=0.08, lobes=5, seed=10 + which)
        tube(ls, LEG, [(x * 1.03, y, 0.2), (x * 1.03, y, 0.19), (x * 1.05, y - 0.002, 0.03),
                       (x * 1.05, y - 0.002, 0.024)], [0.0, 0.0195, 0.018, 0.0], 6, lo=0.62)
        for tx in (-1, 1):
            blob(ls, TOE, (x * 1.05 + tx * 0.0105, y - 0.013, 0.0125), (0.0105, 0, 0), (0, 0.018, 0), (0, 0, 0.0135),
                 sphere_prof(3, bottom=0.85), 5, lo=0.7)
        set_leg(ls.done(mat), which, HIP)

    k.collide_none()
    k.finish("animal_alpaca", opts, budget=1200, smooth_angle=80, keep_origin=True, attributes=True)


alpaca()
