"""The farm's sheep (docs/design/GARDEN_FARM_REWORK_TASKS.md, stage 4a: T4a.1), remade in the Painterly Storybook look
as the chicken was (farm_chicken.py: the pattern). A Model Script: see docs/BLENDER.md. It was farm_ranch2.py's sheep().

  animal_sheep  a cute sheep (about 0.48 m tall, 0.55 long, as before): a cloud of soft cream wool (a round body with
                puffs bulging all round it, painted curls), a tan face poking out in front under a woolly cap, big
                eyes (a dark pupil in a pale ring, a white shine), floppy ears hanging out to the sides, short dark legs
                with little hooves, a puff of a tail. (Not the alpaca: no neck, low and round; not the pig: the lumpy
                cloud's outline, the face and the dark legs.)

Its picture keeps the four slots of animal_pics.py (256 x 1024: own, coat, the merchant's rare look, spare; the same
bands in the same rows in each, a gutter at each slot's ends), so the game's slot moves still work: the coat is the New
Year coat (red wool with gold dots, gold legs; its face its own), the rare look the black sheep (dark wool, a
brown face: much darker from above, tests/pages/steps102.js). Material sheep_own4, as before.

Leg marks (stage 4b's leg swing): a point attribute `_leg` (x: which leg, 0 the body, 1 front-left, 2 front-right,
3 back-left, 4 back-right, its left the +x side (it faces -y); y: how far below that leg's hip in metres), each leg built
apart from the body, exported with k.finish(..., attributes=True).

Origin: the middle of the feet, the ground at z = 0. Collision: none (docs/COLLISION.md).
Build it:  tools\\blender\\make-model.ps1 farm_animals_sheep
"""

import math
import os
import random
import sys

import bpy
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
LAYOUT = [("wool", 104), ("face", 40), ("ear", 24), ("eye", 16), ("white", 12), ("shine", 8), ("hoof", 16), ("leg", 20)]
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


def mix(col, c, m):
    return col * (1 - m[..., None]) + np.asarray(c, np.float32)[None, None, :] * m[..., None]


def wool(img, lo, hi, rim, curl, seed, dots=None):
    """Soft painted curls over the wool band: staggered round tufts, each lighter at its top, a darker rim under it and
    a little spiral curl drawn in it; dots: (colour, how many): round dots over them (the New Year coat's gold)."""
    y0, y1 = EDGES["wool"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.8)
    base = tmp[..., :3].copy()
    col = base.copy()
    rim, curl = rgb(rim), rgb(curl)
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    rng = random.Random(seed)
    rows, cols = 9, 16
    rh, cw = h / rows, 256.0 / cols
    for kk in range(-1, rows + 1):
        for i in range(cols):
            cx = (i + 0.5 * (kk % 2)) * cw + rng.uniform(-3, 3)
            cy = (kk + 0.5) * rh + rng.uniform(-1.5, 1.5)
            ex = _wrap(xx - cx) / (cw * 0.62)
            ey = (yy - cy) / (rh * 0.7)
            d = np.sqrt(ex * ex + ey * ey)
            inside = np.clip((1.0 - d) * 4, 0, 1)
            if not inside.any():
                continue
            lift = 1.0 + 0.09 * np.clip(ey + 0.2, -1, 1)  # (lighter at its top)
            col = col * (1 - inside[..., None]) + base * lift[..., None] * inside[..., None]
            r = np.clip((d - 0.62) * 4, 0, 1) * inside * np.clip(-ey * 2 + 0.3, 0, 1)
            col = mix(col, rim, 0.75 * r)
            # (a curl: a spiral from its middle out, about one and a half turns)
            ph = np.arctan2(ey, ex)
            a0 = rng.uniform(0, TAU)
            t = ((ph - a0) % TAU) / TAU
            best = np.full_like(d, 9.0)
            for turn in (0, 1):
                s = (t + turn) / 1.5
                rr = 0.12 + 0.42 * s
                best = np.where(s <= 1.0, np.minimum(best, np.abs(d - rr)), best)
            line = np.clip(1.0 - best / 0.07, 0, 1) * inside * (d < 0.6)
            col = mix(col, curl, 0.45 * line)
    if dots:
        c, count = dots
        for _ in range(count):
            cx, cy, rr = rng.uniform(0, 256), rng.uniform(6, h - 6), rng.uniform(5.0, 9.0)
            dd = np.sqrt((_wrap(xx - cx) / rr) ** 2 + ((yy - cy) / (rr * 0.7)) ** 2)
            col = mix(col, rgb(c), np.clip((1.1 - dd) * 4, 0, 1))
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def face(img, lo, hi, muzzle, cheek, seed):
    """The face: soft short hair, a lighter muzzle at its front (v up to 1) and two faint rosy cheeks under the eyes."""
    y0, y1 = EDGES["face"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.06, power=0.8)
    col = tmp[..., :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    v = (yy + 0.5) / h
    col = mix(col, rgb(muzzle), 0.75 * np.clip((v - 0.72) / 0.2, 0, 1))
    for cu in (0.97, 0.53):  # (under each eye: blob()'s u runs from +x over the top to -x)
        d = np.sqrt((_wrap(xx - cu * 256) / 14.0) ** 2 + ((yy - 0.62 * h) / 4.0) ** 2)
        col = mix(col, rgb(cheek), 0.5 * np.clip(1.0 - d, 0, 1) ** 0.8)
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def ear(img, lo, hi, inner, seed):
    """An ear: its outside the face's colour, its inside (u 0.3 to 0.7: the side facing down and forward) pinker."""
    y0, y1 = EDGES["ear"]
    h = y1 - y0
    tmp = np.zeros((h, 256, 4), np.float32)
    paint_band(tmp, 0, 0, 256, h, rgb(lo), rgb(hi), seed, mottle=0.05, power=0.9)
    col = tmp[..., :3]
    yy, xx = np.mgrid[0:h, 0:256].astype(np.float32)
    u = (xx + 0.5) / 256
    v = (yy + 0.5) / h
    m = np.clip(1.0 - np.abs(u - 0.5) / 0.17, 0, 1) ** 0.7 * np.clip(1.0 - np.abs(v - 0.55) / 0.4, 0, 1)
    col = mix(col, rgb(inner), 0.8 * m)
    img[y0:y1, :, :3] = np.clip(col, 0, 1)
    img[y0:y1, :, 3] = 1.0


def plain(img, name, lo, hi, seed):
    y0, y1 = EDGES[name]
    paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), seed, mottle=0.05, streaks=0.05, power=0.9)


def slot(c, seed):
    img = np.zeros((HALF, 256, 4), np.float32)
    wool(img, c["wool"][0], c["wool"][1], c["rim"], c["curl"], seed, dots=c.get("dots"))
    face(img, c["face"][0], c["face"][1], c["muzzle"], c["cheek"], seed + 1)
    ear(img, c["face"][0], c["face"][1], c["inner"], seed + 2)
    plain(img, "eye", "#120C0A", "#241A14", seed + 3)
    plain(img, "white", "#E8E2D6", "#FAF6EE", seed + 4)
    plain(img, "shine", "#F4F0E8", "#FFFFFF", seed + 5)
    plain(img, "hoof", c["hoof"][0], c["hoof"][1], seed + 6)
    plain(img, "leg", c["leg"][0], c["leg"][1], seed + 7)
    img[:GUTTER] = img[GUTTER]
    img[HALF - GUTTER:] = img[HALF - GUTTER - 1]
    return img


# (today's colours kept in every look (farm_ranch2.py's): cream wool, a tan face, dark brown legs; only the painting is
# new: the curls' rims and lines, the lighter muzzle, the cheeks, the ears' insides and the hooves are shades of them)
OWN = {"wool": ("#E9E3D4", "#FFFDF6"), "rim": "#C4B89E", "curl": "#D2C8B2", "face": ("#B88A64", "#DDB48C"),
       "muzzle": "#EACBA6", "cheek": "#E0907C", "inner": "#E8A494", "hoof": ("#3A2C28", "#4E3E38"),
       "leg": ("#4A3A34", "#6A5650")}
# (stage 7c2a's New Year coat, as today: red wool with gold dots, gold legs and hooves; its face its own)
COAT = dict(OWN, wool=("#B4221C", "#DA3A2C"), rim="#7E120E", curl="#8E1A14", dots=("#F0C24C", 30),
            hoof=("#A87A1E", "#C8962A"), leg=("#C8962A", "#E8BC48"))
# (the merchant's black sheep, as today: dark wool, a brown face, dark legs)
RARE = {"wool": ("#2C282A", "#4A4446"), "rim": "#161214", "curl": "#1C181A", "face": ("#6A5048", "#8A6A60"),
        "muzzle": "#9A7C70", "cheek": "#A86A60", "inner": "#B88078", "hoof": ("#1C1614", "#2A2220"),
        "leg": ("#2A2220", "#3E3430")}


def picture():
    own = slot(OWN, 200)
    # (own, the New Year coat, the merchant's black sheep (rows 512 to 767, as before), spare (own))
    return make_image("sheep_pic", np.concatenate([own, slot(COAT, 220), slot(RARE, 240), own], 0))


# ---------------------------------------------------------------------------
# Shapes: soft blobs (rings round a pole), shaded by which way each point faces

LIGHT = Vector((-0.45, -0.55, 0.0))  # (the painted light: from the front left)


def shade_n(n, lo=0.66):
    g = lo + (1.0 - lo) * (0.5 + 0.5 * n.z)
    g *= 1.0 + 0.16 * n.dot(LIGHT)
    return (min(1.0, g),) * 3


class MarkedSheet(Sheet):
    """A Sheet that remembers each point's leg mark: (which leg, its hip's height), (0, 0) for the body."""

    def __init__(self, name):
        super().__init__(name)
        self.mark = (0, 0.0)
        self.marks = []

    def grid(self, pts, uvs, shades):
        rows = super().grid(pts, uvs, shades)
        self.marks += [self.mark] * sum(len(r) for r in rows)
        return rows

    def done(self, mat):
        o = super().done(mat)
        me = o.data
        assert len(self.marks) == len(me.vertices)
        a = me.attributes.new("_leg", "FLOAT2", "POINT")
        vals = []
        for (leg, hip), v in zip(self.marks, me.vertices):
            vals += [float(leg), max(0.0, hip - v.co.z) if leg else 0.0]
        a.data.foreach_set("vector", vals)
        return o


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
        a = math.pi * j / rows
        z = -math.cos(a)
        z *= bottom if z < 0 else top
        out.append((math.sin(a), z))
    return out


def puff(sh, rc, at, r, sides=7, rows=4, squash=0.9, lo=0.62):
    """A round tuft of wool, upright (its curls' tops up)."""
    blob(sh, rc, at, (r, 0, 0), (0, r, 0), (0, 0, r * squash), sphere_prof(rows), sides, lo=lo)


# (the legs: which leg, its foot (x, y); its left is +x: it faces -y)
LEGS = [(1, 0.068, -0.095), (2, -0.068, -0.095), (3, 0.068, 0.105), (4, -0.068, 0.105)]
HIP = 0.18


def sheep():
    k.empty_scene()
    mat = shaded_material("sheep_own4", picture(), clip=False)  # (four slots a picture, as before)
    WOOL, FACE, EAR, EYE, WHITE, SHINE, HOOF, LEG = (rect(n) for n, _ in LAYOUT)
    sh = MarkedSheet("animal_sheep")

    # (the cloud: a round body, a little lumpy, its belly full and low over the legs, and puffs bulging out all round it)
    core = Vector((0.0, 0.015, 0.24))
    rng = random.Random(7)
    lumps = [(Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.6, 1))).normalized(), rng.uniform(0.5, 1.0)) for _ in range(12)]

    def lumpy(p):
        d = p - core
        n = Vector((d.x / 0.14, d.y / 0.19, d.z / 0.15)).normalized()
        b = sum(w * math.exp(-((1 - n.dot(c)) / 0.12) ** 2) for c, w in lumps)
        return core + d * (1.0 + 0.08 * b)

    blob(sh, WOOL, core, (0.14, 0, 0), (0, 0.19, 0), (0, 0, 0.15), [(f ** (0.55 if z < 0 else 1.0), z) for f, z in sphere_prof(8)], 14, deform=lumpy, lo=0.6)
    for at, r in (((0.0, -0.07, 0.375), 0.088), ((0.0, 0.075, 0.38), 0.088),
                  ((0.105, -0.05, 0.262), 0.082), ((-0.105, -0.05, 0.262), 0.082),
                  ((0.105, 0.1, 0.252), 0.082), ((-0.105, 0.1, 0.252), 0.082), ((0.0, 0.18, 0.235), 0.075)):
        puff(sh, WOOL, at, r, rows=5)
    # (a puff of a tail, up at the back)
    puff(sh, WOOL, (0.0, 0.25, 0.29), 0.036, sides=6, rows=4)

    # (the face: a tan egg poking out in front and a little down, its narrow end the muzzle; a woolly cap on top)
    head = Vector((0.0, -0.22, 0.305))
    a = 0.5
    F = Vector((0.0, -math.cos(a), -math.sin(a)))
    FX = Vector((1.0, 0.0, 0.0))
    FY = F.cross(FX)
    prof = [(math.sin(math.pi * j / 7) * (1.0 - 0.28 * max(0.0, -math.cos(math.pi * j / 7))), -math.cos(math.pi * j / 7)) for j in range(8)]
    blob(sh, FACE, head, FX * 0.064, FY * 0.07, F * 0.088, prof, 10, lo=0.7)
    puff(sh, WOOL, head + Vector((0.0, 0.03, 0.066)), 0.056, squash=0.8)
    # (the eyes: a dark pupil in a pale ring, set wide on the face, each with a white shine)
    for sx in (-1, 1):
        d = Vector((sx * 0.62, -0.7, 0.36)).normalized()
        e = head + d * 0.064
        blob(sh, WHITE, e, (0.017, 0, 0), (0, 0.017, 0), (0, 0, 0.019), sphere_prof(3), 8, lo=0.9)
        p = e + d * 0.006
        blob(sh, EYE, p, (0.012, 0, 0), (0, 0.012, 0), (0, 0, 0.014), sphere_prof(3), 8, lo=0.85)
        blob(sh, SHINE, p + d * 0.008 + Vector((0, 0, 0.004)), (0.0035, 0, 0), (0, 0.0035, 0), (0, 0, 0.0035), sphere_prof(3), 4, lo=1.0)
    # (floppy ears: flat soft ovals out to the sides and hanging down; their pink side (-X: u 0.3 to 0.7) forward)
    for sx in (-1, 1):
        root = head + Vector((sx * 0.058, 0.012, 0.038))
        out = Vector((sx * 0.88, -0.08, -0.46)).normalized()
        thin = Vector((0.0, 1.0, 0.0))
        thin = (thin - out * thin.dot(out)).normalized()
        wide = out.cross(thin).normalized()
        blob(sh, EAR, root + out * 0.05, thin * 0.009, wide * 0.027, out * 0.053, sphere_prof(4), 6, lo=0.7)

    # (short dark legs, each apart from the body, a little darker hoof under each)
    for leg, x, y in LEGS:
        sh.mark = (leg, HIP)
        foot = Vector((x * 1.04, y, 0.0))
        stalk(sh, [Vector((x, y, HIP)), foot + Vector((0, 0, 0.03))], [0.028, 0.025], 6,
              LEG, lambda s: 0.62 + 0.25 * s)
        blob(sh, HOOF, foot + Vector((0, -0.004, 0.02)), (0.027, 0, 0), (0, 0.03, 0), (0, 0, 0.022), sphere_prof(3), 6,
             deform=lambda p: Vector((p.x, p.y, max(p.z, 0.0))), lo=0.7)
        sh.mark = (0, 0.0)
    sh.done(mat)
    k.collide_none()
    k.finish("animal_sheep", opts, budget=1200, smooth_angle=80, keep_origin=True, attributes=True)


sheep()
