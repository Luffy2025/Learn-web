"""The farm's pig (docs/design/GARDEN_FARM_REWORK_TASKS.md, stage 4a, T4a.1), remade in the Painterly Storybook look as
the chicken was (farm_chicken.py). A Model Script: see docs/BLENDER.md. It was farm_ranch2.py's pig().

  animal_pig  a cute pig (about 0.36 m tall, 0.6 long, as before): a round plump pink body, soft and smooth; a big round
              head with a flat round snout (two dark nostrils), pointed ears tipping forward, dark eyes with a shine and
              rosy cheeks; four short legs with darker pink trotters (a cleft in front); a curly tail. Painted skin: a soft
              mottle, a paler belly, rosier knees and snout.

Its picture keeps the four slots of animal_pics.py (256 x 1024: own, coat (its own again), the merchant's rare look at
rows 512 to 767, spare (own); the same bands in the same rows in each, a gutter at each slot's ends), so the game's slot
moves still work: its rare look is the spotted pig as before (pink with dark spots, one round the left eye). Material
pig_own4, as before.

Leg marks (stage 4b's swing): a point attribute `_leg` (two floats: which leg, 0 the body, 1 front-left, 2 front-right,
3 back-left, 4 back-right (front: the head's side, -y; left: the pig's own, +x); and how far below that leg's hip in
metres, 0 at the hip), each leg built apart from the body, exported with k.finish(attributes=True).

Origin: as today's model's (the legs' middle may sit a few cm off it: harmless, its reach and ground checked), the ground at z = 0. Collision: none (docs/COLLISION.md).
Build it:  tools\\blender\\make-model.ps1 farm_animals_pig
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
LAYOUT = [("body", 84), ("head", 48), ("ear", 24), ("snout", 28), ("leg", 28), ("nose", 10), ("eye", 10), ("shine", 8)]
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


def _mix(col, colour, m):
    return col * (1 - m[..., None]) + rgb(colour)[None, None, :] * m[..., None]


def _band(img, name, lo, hi, seed, mottle=0.05, streaks=0.0, power=0.9):
    y0, y1 = EDGES[name]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=mottle, streaks=streaks, power=power)
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    return tmp[..., :3], yy, xx, h


def _put(img, name, col):
    y0, y1 = EDGES[name]
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def _spot(col, xx, yy, cu, cv, rx, ry, colour, strength=1.0, edge=3.0):
    """A soft round patch at (u, row), its radii in pixels, wrapping round the seam."""
    d = np.sqrt((_wrap(xx - cu * 256) / rx) ** 2 + ((yy - cv) / ry) ** 2)
    m = strength * np.clip((1.0 - d) * edge, 0, 1)
    return _mix(col, colour, m)


def body_band(img, c, seed):
    """The body (its pole upright: v 0 the belly, 1 the back): soft mottled skin, a paler belly, faint freckles of
    deeper pink; spots: the rare look's dark patches."""
    col, yy, xx, h = _band(img, "body", c["skin"][0], c["skin"][1], seed, mottle=0.06)
    v = (yy + 0.5) / h
    belly = np.clip((0.42 - v) / 0.3, 0, 1) ** 1.2
    col = _mix(col, c["belly"], 0.55 * belly)
    rng = random.Random(seed)
    for _ in range(70):  # (faint freckles: a painted skin, not a flat one)
        col = _spot(col, xx, yy, rng.uniform(0, 1), rng.uniform(4, h - 4), rng.uniform(2.0, 3.5), rng.uniform(1.4, 2.4),
                    c["freckle"], strength=0.22, edge=2.0)
    for (cu, cv, rx, ry) in c.get("spots", []):
        col = _spot(col, xx, yy, cu, cv * h, rx, ry, c["spot"], edge=3.5)
    _put(img, "body", col)


def head_band(img, c, seed):
    """The head (pole upright; the face at u 0.75): its skin, rosy cheeks beside the snout (u 0.62 and 0.88), a deeper
    brow line over each eye; the rare look's patch round its left eye (u 0.827)."""
    col, yy, xx, h = _band(img, "head", c["skin"][0], c["skin"][1], seed + 1, mottle=0.05)
    v = (yy + 0.5) / h
    col = _mix(col, c["belly"], 0.4 * np.clip((0.35 - v) / 0.3, 0, 1))
    for (cu, cv, rx, ry) in c.get("head_spots", []):
        col = _spot(col, xx, yy, cu, cv * h, rx, ry, c["spot"], edge=3.5)
    for cu in (0.62, 0.88):
        col = _spot(col, xx, yy, cu, 0.45 * h, 15.0, 5.5, c["cheek"], strength=0.8, edge=1.4)
    _put(img, "head", col)


def ear_band(img, c, seed):
    """The ears (pole from root to tip) and the tail: skin, a deeper rose towards the tip."""
    col, yy, xx, h = _band(img, "ear", c["skin"][0], c["ear_tip"], seed + 2, mottle=0.05, power=1.3)
    _put(img, "ear", col)


def snout_band(img, c, seed):
    """The snout (pole forward: v 1 the middle of its flat front): rosy pink, a paler rim, the front a touch deeper."""
    col, yy, xx, h = _band(img, "snout", c["snout"][0], c["snout"][1], seed + 3, mottle=0.04)
    v = (yy + 0.5) / h
    rim = np.exp(-((v - 0.62) / 0.12) ** 2)
    col = _mix(col, c["snout_rim"], 0.45 * rim)
    _put(img, "snout", col)


def leg_band(img, c, seed):
    """The legs (hip at v 0, sole at v 1): skin, rosy at the knee, a darker trotter below v 0.7 with its cleft in front
    (u 0.5)."""
    col, yy, xx, h = _band(img, "leg", c["skin"][1], c["skin"][0], seed + 4, mottle=0.05)
    v = (yy + 0.5) / h
    col = _mix(col, c["cheek"], 0.25 * np.exp(-((v - 0.45) / 0.14) ** 2))
    trot = np.clip((v - 0.68) * 14, 0, 1)
    col = _mix(col, c["trotter"], trot)
    cleft = np.clip(1.0 - np.abs(_wrap(xx - 128)) / 5.0, 0, 1) * np.clip((v - 0.74) * 10, 0, 1)
    col = _mix(col, c["cleft"], 0.85 * cleft)
    _put(img, "leg", col)


def plain(img, name, lo, hi, seed):
    y0, y1 = EDGES[name]
    paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), seed, mottle=0.05, streaks=0.05, power=0.9)


def slot(c, seed):
    img = np.zeros((HALF, 256, 4), np.float32)
    body_band(img, c, seed)
    head_band(img, c, seed)
    ear_band(img, c, seed)
    snout_band(img, c, seed)
    leg_band(img, c, seed)
    plain(img, "nose", "#B05A66", "#C8707C", seed + 5)
    plain(img, "eye", "#1E1410", "#3A2A20", seed + 6)
    plain(img, "shine", "#F4F0E8", "#FFFFFF", seed + 7)
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    return img


# (today's colours kept: the skin, snout and nostrils as farm_ranch2.py's pig had them; the trotters its dark pink)
OWN = {"skin": ("#EFA4A8", "#FFC8CA"), "belly": "#FFD8D8", "freckle": "#E48E96", "cheek": "#F07884",
       "ear_tip": "#E0868E", "snout": ("#E0868E", "#F4A6AC"), "snout_rim": "#FFC8CA", "trotter": "#B05A66",
       "cleft": "#6A2E38"}
# (the merchant's spotted pig, as before: pink with big dark spots, one round its right eye)
SPOTS = [(0.08, 0.62, 30, 15), (0.3, 0.72, 26, 13), (0.52, 0.55, 28, 14), (0.7, 0.8, 24, 12), (0.9, 0.48, 22, 12),
         (0.42, 0.28, 18, 9), (0.18, 0.3, 16, 8), (0.8, 0.25, 15, 8), (0.62, 0.95, 30, 6)]
SPOTTED = dict(OWN, spot="#3A2C2E", spots=SPOTS, head_spots=[(0.827, 0.6, 21, 9.5), (0.25, 0.75, 26, 10)])


def picture():
    own = slot(OWN, 80)
    # (own, coat (its own again), the merchant's rare look (rows 512 to 767, as before), spare (own))
    return make_image("pig_pic", np.concatenate([own, own, slot(SPOTTED, 80), own], 0))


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


def sphere_prof(rows, bottom=1.0, top=1.0, full=1.0):
    """A ball's rings, pole to pole; bottom/top < 1 flatten that end; full < 1 a fuller, barrel-like ball."""
    out = []
    for j in range(rows + 1):
        a = math.pi * j / rows
        z = -math.cos(a)
        z *= bottom if z < 0 else top
        out.append((math.sin(a) ** full, z))
    return out


def mark(o, leg, hip_z):
    """The `_leg` point attribute: (which leg, depth below its hip in metres); the body's all 0."""
    at = o.data.attributes.new("_leg", "FLOAT2", "POINT")
    vals = []
    for v in o.data.vertices:
        vals += [float(leg), max(0.0, hip_z - v.co.z) if leg else 0.0]
    at.data.foreach_set("vector", vals)


def pig():
    k.empty_scene()
    mat = shaded_material("pig_own4", picture(), clip=False)  # (four slots a picture, as before)
    BODY, HEAD, EAR, SNOUT, LEG, NOSE, EYE, SHINE = (rect(n) for n, _ in LAYOUT)
    sh = Sheet("animal_pig")

    # (the body: a round plump barrel, its rump a touch higher and fuller than its shoulders)
    bc = Vector((0.0, 0.05, 0.162))

    def body_shape(p):
        ly = (p.y - bc.y) / 0.2
        lz = (p.z - bc.z) / 0.14
        if ly > 0:  # (the rump: fuller and a little up)
            p = p + Vector((p.x * 0.06 * ly, 0, 0.012 * ly * max(0.0, lz + 0.2)))
        return p

    blob(sh, BODY, bc, (0.145, 0, 0), (0, 0.2, 0), (0, 0, 0.14), sphere_prof(9, bottom=0.82, full=0.86), 16,
         deform=body_shape, lo=0.6)
    # (the head: big and round, forward of the body, its face to -y; full jowls below)
    head = Vector((0.0, -0.16, 0.232))
    R = 0.108
    blob(sh, HEAD, head, (R, 0, 0), (0, R * 0.96, 0), (0, 0, R * 0.95), sphere_prof(8), 14, lo=0.68,
         deform=lambda p: p + Vector((0, 0, -0.012 * max(0.0, -(p.z - head.z) / R) * max(0.0, -(p.y - head.y) / R))))
    # (the snout: a flat round disc forward, a little low; its pole forward, so its flat front is the band's top)
    sn = head + Vector((0.0, -R * 0.84, -0.03))
    blob(sh, SNOUT, sn, (0.047, 0, 0), (0, 0, 0.039), (0, -0.032, 0),
         [(0.0, -1.0), (0.92, -0.85), (1.0, -0.2), (1.0, 0.5), (0.9, 0.9), (0.55, 1.0), (0.0, 1.0)], 12, lo=0.74)
    front = sn.y - 0.032
    # (two nostrils: dark upright ovals on its flat front)
    for sx in (-1, 1):
        blob(sh, NOSE, (sx * 0.017, front + 0.0012, sn.z + 0.001), (0.0068, 0, 0), (0, 0, 0.0105), (0, -0.003, 0),
             sphere_prof(3), 6, lo=0.9)
    # (the eyes: dark, above the snout and wide, each with a white shine)
    for sx in (-1, 1):
        d = Vector((sx * 0.43, -0.8, 0.34)).normalized()
        e = head + d * (R * 0.93)
        blob(sh, EYE, e, (0.0125, 0, 0), (0, 0.0125, 0), (0, 0, 0.015), sphere_prof(4), 7, lo=0.85)
        blob(sh, SHINE, e + d * 0.0095 + Vector((sx * -0.002, 0, 0.0055)), (0.0042, 0, 0), (0, 0.0042, 0),
             (0, 0, 0.0042), sphere_prof(3), 4, lo=1.0)
    # (the ears: pointed, broad at the root, up and out from the crown, their tips tipping forward)
    for sx in (-1, 1):
        root = head + Vector((sx * 0.46, 0.06, 0.88)).normalized() * (R * 0.84)
        Z = Vector((sx * 0.34, -0.26, 0.9)).normalized()
        side = Vector((0, 0, 1)).cross(Z).normalized() if abs(Z.z) < 0.99 else Vector((1, 0, 0))
        flat = Z.cross(side).normalized()
        L = 0.043
        c = root + Z * L

        def ear_shape(p, root=root, Z=Z):
            t = max(0.0, (p - root).dot(Z) / (2 * L))
            return p + Vector((0, -0.028, -0.012)) * (t * t)  # (the floppy tip, forward and down)

        blob(sh, EAR, c, flat * 0.022, side * 0.04, Z * L,
             [(0.0, -1.0), (0.7, -0.9), (1.0, -0.45), (0.85, 0.1), (0.5, 0.6), (0.0, 1.0)], 8,
             deform=ear_shape, lo=0.72)
    # (a curly tail: a little corkscrew from the top of the rump, out behind)
    root = Vector((0.0, bc.y + 0.19, 0.23))
    pts = [root + Vector((0, -0.02, -0.004))]
    turns = 1.3
    for i in range(15):
        t = i / 14
        th = TAU * turns * t
        r = 0.016 - 0.006 * t
        pts.append(root + Vector((r * math.sin(th), 0.012 + 0.036 * t, r * (1 - math.cos(th)) + 0.008 * t)))
    stalk(sh, pts, [0.0085] + [0.0078 - 0.003 * (i / 14) for i in range(15)], 4, EAR, lambda s: 0.85, cap_top=True)
    body = sh.done(mat)
    mark(body, 0, 0.0)

    # (four short legs, each apart from the body (so the kit's welding never joins them), a darker trotter at each foot)
    hip_z = 0.12
    for leg, (x, y) in ((1, (0.078, -0.065)), (2, (-0.078, -0.065)), (3, (0.08, 0.14)), (4, (-0.08, 0.14))):
        ls = Sheet("pig_leg%d" % leg)
        stalk(ls, [(x, y, hip_z), (x * 1.03, y, 0.065), (x * 1.05, y - 0.003, 0.03), (x * 1.05, y - 0.004, 0.0)],
              [0.04, 0.038, 0.036, 0.032], 7, LEG, lambda s: 0.92 - 0.12 * s, cap_top=True)
        mark(ls.done(mat), leg, hip_z)

    k.collide_none()
    k.finish("animal_pig", opts, budget=1200, smooth_angle=80, keep_origin=True, attributes=True)


pig()
