"""The farm's flowers, grade 1 (the farm rework's stage 3a1: docs/design/GARDEN_FARM_REWORK_PRD.md R9,
GARDEN_FARM_REWORK_TASKS.md T3a1.2). A Model Script: see docs/BLENDER.md. Each crop in its three looks (R9: each
stage its own silhouette, only ripe showing the flower's colour; the benchmark's radish shows how):

  crop_sunflower        ripe: one tall sunflower, a big golden head (two rings of petals round a dark brown seed
                        disc) bigger than life, facing a little down and out, big heart-shaped leaves up a sturdy
                        stem, about 0.97 m tall (SIZES.md).
  crop_sunflower_leafy  young: a short stem with three pairs of big heart-shaped leaves, no bud, about 0.3 m tall.
  crop_sunflower_bloom  growing: the tall stem and its leaves, a big closed green bud on top (its pointed bracts
                        wrapped round it, facing up), no yellow, about 0.85 m tall.
  plant_tulip           ripe: four tulips (three warm pink-red, one yellow), their open cups bigger than life and the
                        brightest part, broad blue-green leaves, about 0.3 m tall.
  plant_tulip_leafy     young: just the broad leaves, low and upright (two rolled ones in the middle), about 0.15 m.
  plant_tulip_bloom     growing: the leaves, the stems and four slim closed green buds, no colour yet, about 0.27 m.

Each crop's three on the same mound (garden_soil_own: the same size, place and seed), so the farm's shared mound
under it is the same size at every stage; one material each plus the soil (sunflower_own, tulip_own: the same
name and picture in all three).

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like
flowers (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g1_flowers
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
UP = Vector((0, 0, 1))

# (the helpers below copied from garden_growing.py, as the benchmark's radish uses them)

# ---------------------------------------------------------------------------
# Painting: plain sRGB colours straight into the picture (0 to 1)

def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def noise(shape, seed, scale):
    """Soft low-frequency mottling (a few sines), 0 to 1."""
    rng = np.random.default_rng(seed)
    h, w = shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    acc = np.zeros(shape, np.float32)
    for _ in range(6):
        a = rng.uniform(0, TAU)
        f = rng.uniform(0.6, 1.6) * TAU / scale
        acc += np.sin((xx * math.cos(a) + yy * math.sin(a)) * f + rng.uniform(0, TAU))
    return acc / 12 + 0.5


def paint_leaf(img, x0, y0, w, h, base, tip, vein, rim, seed, veins=7, vein_slope=0.9,
               rib=0.05, rim_w=0.07, vein_w=0.012, mottle=0.08, frill=0, cut=0.0, foot=None, foot_len=0.0):
    """A leaf's surface painted into a rectangle (u across, the midrib at 0.5; v along, 0 base).
    cut > 0: rounded lobes cut out of its edge (see-through outside them). foot: a colour its
    stalk end fades from, over foot_len of its length (the radish's pink stalks)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    col = base[None, None, :] * (1 - v[..., None] ** 0.8) + tip[None, None, :] * (v[..., None] ** 0.8)
    n = noise((h, w), seed, w * 0.5)
    col = col * (1 - mottle + 2 * mottle * n[..., None])
    alpha = np.ones_like(u)
    if cut > 0:
        ph = v * math.pi * frill + 0.6 * np.sin(v * 7.3 + seed)
        lobe = np.abs(np.sin(ph)) ** 0.6
        bside = 1 - cut * (1 - lobe) - cut * 0.15
        edge = np.maximum(a / bside, v / (1 - cut * 0.1))
        alpha = np.clip((1 - edge) / 0.012, 0, 1)
        r = smooth(1 - rim_w * 2.2, 1 - rim_w * 0.2, edge)
    else:
        edge = np.maximum(a, smooth(0.0, 1.0, v) ** 6)
        r = smooth(1 - rim_w * 2.2, 1 - rim_w * 0.3, edge)
    col = col * (1 - r[..., None]) + rim[None, None, :] * r[..., None]
    if veins:
        t = v * veins - vein_slope * a ** 0.8 * veins * 0.35
        d = np.abs(t - np.round(t)) / veins
        vw = vein_w * (1.3 - 0.8 * a)
        vl = smooth(vw, vw * 0.35, d) * smooth(0.95, 0.6, a) * smooth(0.02, 0.12, a) * smooth(0.98, 0.8, v)
        col = col * (1 - 0.6 * vl[..., None]) + vein[None, None, :] * (0.6 * vl[..., None])
    rw = rib * (1 - 0.75 * v)
    m = smooth(rw, rw * 0.45, a / 2) * smooth(0.97, 0.75, v)
    col = col * (1 - 0.85 * m[..., None]) + vein[None, None, :] * (0.85 * m[..., None])
    if foot is not None:
        f = smooth(foot_len, foot_len * 0.3, v)
        col = col * (1 - f[..., None]) + foot[None, None, :] * f[..., None]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = alpha


def paint_band(img, x0, y0, w, h, lo, hi, seed, mottle=0.06, streaks=0.0, power=1.0):
    """A plain region shading from `lo` (bottom) to `hi` (top), softly mottled; streaks: fine
    lines along it (a stem's, a petal's)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = ((yy + 0.5) / h) ** power
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    n = noise((h, w), seed, w * 0.6)
    col = col * (1 - mottle + 2 * mottle * n[..., None])
    if streaks:
        s = 0.5 + 0.5 * np.sin((xx + 0.5) / w * TAU * 9 + 2 * np.sin(v * 3 + seed))
        col = col * (1 - streaks * s[..., None] * (1 - v[..., None] * 0.5))
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def make_image(name, img):
    im = bpy.data.images.new(name, img.shape[1], img.shape[0], alpha=True)
    im.pixels.foreach_set(np.clip(img, 0, 1).ravel())
    im.pack()
    return im


def shaded_material(name, image, clip=False):
    """The picture times the vertex colour "Col" (soft shading), two-sided, matte (as the
    cove's crops: the glTF exporter writes a base-colour texture plus COLOR_0)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    nt.links.new(tex.outputs["Color"], mix.inputs[6])
    nt.links.new(vc.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    if clip:
        rnd = nt.nodes.new("ShaderNodeMath")
        rnd.operation = "ROUND"
        nt.links.new(tex.outputs["Alpha"], rnd.inputs[0])
        nt.links.new(rnd.outputs[0], b.inputs["Alpha"])
        m.surface_render_method = "DITHERED"
    b.inputs["Roughness"].default_value = 0.85 if clip else 0.95
    b.inputs["Metallic"].default_value = 0.0
    k._materials[name] = m
    return m


# ---------------------------------------------------------------------------
# Building into one bmesh per material

class Sheet:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.color.new("Col")

    def grid(self, pts, uvs, shades):
        """pts/uvs/shades: rows (along) of columns (across). Returns the rows' verts."""
        rows = [[self.bm.verts.new(p) for p in row] for row in pts]
        for j in range(len(rows) - 1):
            for i in range(len(rows[j]) - 1):
                quad = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
                f = self.bm.faces.new([rows[a][b] for a, b in quad])
                for loop, (a, b) in zip(f.loops, quad):
                    loop[self.uv].uv = uvs[a][b]
                    g = shades[a][b]
                    loop[self.col] = (g[0], g[1], g[2], 1.0)
        return rows

    def cap(self, verts, uvs, shades, flip=False):
        """An n-gon over a ring (its verts in order round it)."""
        order = list(range(len(verts)))
        if flip:
            order.reverse()
        f = self.bm.faces.new([verts[i] for i in order])
        for loop, i in zip(f.loops, order):
            loop[self.uv].uv = uvs[i]
            g = shades[i]
            loop[self.col] = (g[0], g[1], g[2], 1.0)

    def done(self, mat):
        me = bpy.data.meshes.new(self.name)
        self.bm.normal_update()
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        me.materials.append(mat)
        ca = me.color_attributes
        if "Col" in ca:
            ca.active_color = ca["Col"]
            ca.render_color_index = ca.find("Col")
        return o


def grey(g):
    return (g, g, g)


def catmull(points, s):
    """A smooth curve through (r, z) points, s from 0 to 1; returns the point and its tangent."""
    n = len(points) - 1
    x = min(max(s, 0.0), 1.0) * n
    i = min(int(x), n - 1)
    t = x - i
    p0 = points[max(i - 1, 0)]
    p1, p2 = points[i], points[i + 1]
    p3 = points[min(i + 2, n)]
    out, der = [], []
    for c in range(2):
        a0, a1, a2, a3 = p0[c], p1[c], p2[c], p3[c]
        out.append(0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (-a0 + 3 * a1 - 3 * a2 + a3) * t ** 3))
        der.append(0.5 * ((-a0 + a2) + 2 * (2 * a0 - 5 * a1 + 4 * a2 - a3) * t + 3 * (-a0 + 3 * a1 - 3 * a2 + a3) * t * t))
    return out, der


def leaf(sheet, az, path, width, nu, nv, rect, shade, cup=0.3, flare=0.0, ruffle=0.0, waves=2.0,
         round_tip=0.6, twist=0.0, phase=0.0, base=(0, 0, 0), tint=(1, 1, 1)):
    """A curved leaf going out from `base` along azimuth `az` (cove_crops_leafy.py's, trimmed).
    path: (r, z) points of its midrib; width(s): its full width at s (0 base, 1 tip); cup: its
    edges lift; flare: they turn back towards the tip; ruffle: soft waves along its edge."""
    D = Vector((math.cos(az), math.sin(az), 0))
    T = Vector((-math.sin(az), math.cos(az), 0))
    base = Vector(base)
    pts, uvs, shades = [], [], []
    u0, v0, u1, v1 = rect
    for j in range(nv + 1):
        s = j / nv
        (r, z), (dr, dz) = catmull(path, s)
        C = base + D * r + UP * z
        G = (D * dr + UP * dz)
        G = G.normalized() if G.length > 1e-6 else D.copy()
        N = (D * -dz + UP * dr)
        N = N.normalized() if N.length > 1e-6 else UP.copy()
        tw = twist * s
        Tt = (T * math.cos(tw) + N * math.sin(tw)).normalized()
        Nt = (N * math.cos(tw) - T * math.sin(tw)).normalized()
        wv = width(s) / 2
        row_p, row_uv, row_c = [], [], []
        for i in range(nu + 1):
            t = -1 + 2 * i / nu
            a = abs(t)
            c = cup * (1 - s) ** 0.7 - flare * s ** 1.5
            p = C + Tt * (wv * t) + Nt * (c * wv * 2 * a * a)
            p -= G * (round_tip * wv * a * a * s ** 6)
            if ruffle:
                side = 0.0 if t >= 0 else 1.7
                p += Nt * (ruffle * a ** 2 * math.sin(TAU * waves * s + phase + side) * min(1.0, s * 2.2))
            row_p.append(p)
            row_uv.append((u0 + (u1 - u0) * (t + 1) / 2, v0 + (v1 - v0) * s))
            g = shade(s, a)
            row_c.append((min(1, g * tint[0]), min(1, g * tint[1]), min(1, g * tint[2])))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    sheet.grid(pts, uvs, shades)


def stalk(sheet, path, radii, sides, rect, shade, cap_top=False):
    """A round stem along `path` (3D points, foot to top), `radii` at each; the picture's rect
    wraps round it (u) and runs along it (v). shade(s) -> grey."""
    u0, v0, u1, v1 = rect
    path = [Vector(p) for p in path]
    pts, uvs, shades = [], [], []
    n = len(path)
    for j, p in enumerate(path):
        t = (path[min(j + 1, n - 1)] - path[max(j - 1, 0)]).normalized()
        a = (Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))).cross(t).normalized()
        b = t.cross(a)
        s = j / (n - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * i / sides
            row_p.append(p + (a * math.cos(th) + b * math.sin(th)) * radii[j])
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
            row_c.append(grey(shade(s)))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sheet.grid(pts, uvs, shades)
    if cap_top:
        sheet.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])


def lathe_grid(sheet, profile, sides, rect, shade, at=(0, 0, 0), wobble=None, cap_bottom=False, cap_top=False):
    """Spin (radius, height) points, bottom to top, round the upright axis (faces outward).
    wobble(theta, s) -> (radius factor, extra height). The picture's rect: u round, v up."""
    u0, v0, u1, v1 = rect
    at = Vector(at)
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(profile):
        s = j / (len(profile) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            f, dz = wobble(th, s) if wobble else (1.0, 0.0)
            row_p.append(at + Vector((r * f * math.cos(th), r * f * math.sin(th), z + dz)))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
            row_c.append(grey(shade(s)))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sheet.grid(pts, uvs, shades)
    if cap_top:
        sheet.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    if cap_bottom:
        sheet.cap(rows[0][:-1], uvs[0][:-1], shades[0][:-1], flip=True)


# ---------------------------------------------------------------------------
# The soil: one picture for all four (dark tilled earth, a lighter crumb patch, pale wood)

SOIL_RECT = (0.0, 0.0, 0.75, 1.0)
CRUMB_RECT = (0.76, 0.02, 0.86, 0.98)
WOOD_RECT = (0.88, 0.02, 0.99, 0.98)


def soil_material():
    rng = random.Random(17)
    S = 256
    img = np.zeros((S, S, 4), np.float32)
    W = 192
    # earth: warm dark brown (the beds' bed_soil colours), mottled damp and dry, small clods
    base, dark, mid, lit = rgb("#5C3D29"), rgb("#3E2819"), rgb("#7A5238"), rgb("#9A6D4C")
    n = noise((S, W), 5, 70)
    col = base[None, None, :] * (1 - 0.35 * (0.5 - n[..., None]) * 2)
    img[:, :W, :3] = col
    yy, xx = np.mgrid[0:S, 0:W].astype(np.float32)
    for count, r0, r1 in ((25, 3, 6), (220, 1.0, 2.5)):
        for _ in range(count):
            x, y = rng.uniform(0, W), rng.uniform(0, S)
            r = rng.uniform(r0, r1)
            d = np.hypot(xx - x, yy - y) / r
            body = base + (mid - base) * rng.uniform(0.3, 0.8)
            sh = smooth(1.3, 0.9, np.hypot(xx - x - r * 0.25, yy - y + r * 0.3) / r)  # its shadow
            img[:, :W, :3] = img[:, :W, :3] * (1 - 0.5 * sh[..., None]) + dark[None, None, :] * (0.5 * sh[..., None])
            b = smooth(1.0, 0.7, d)
            img[:, :W, :3] = img[:, :W, :3] * (1 - b[..., None]) + body[None, None, :] * b[..., None]
            tp = smooth(0.7, 0.2, np.hypot(xx - x + r * 0.2, yy - y - r * 0.25) / r)
            img[:, :W, :3] = img[:, :W, :3] * (1 - 0.5 * tp[..., None]) + lit[None, None, :] * (0.5 * tp[..., None])
    img[:, :W, 3] = 1.0
    # crumbs: lighter, drier earth
    paint_band(img, 194, 0, 26, S, rgb("#6E4A33"), rgb("#A07656"), 9, mottle=0.1)
    # wood: pale weathered hazel, darker at the foot (damp)
    paint_band(img, 222, 0, 34, S, rgb("#8A6A4A"), rgb("#D2B48C"), 3, mottle=0.05, streaks=0.12, power=0.5)
    return shaded_material("garden_soil_own", make_image("garden_soil_pic", img))


def mound(sheet, R, H, seed, rings=4, sides=14, dimple=0.0):
    """A soft mound of tilled earth, R across (half), H high, its edge at z = 0. Rows go from
    the outside in, so the faces look up; the top is one small n-gon."""
    rng = random.Random(seed)
    bumps = [(rng.uniform(0, TAU), rng.uniform(0.5, 1.0), rng.randint(2, 4)) for _ in range(3)]

    def edge(th):
        return 1 + sum(0.06 * a * math.sin(m * th + p) for p, a, m in bumps)

    def height(f, th):
        h = H * (0.5 + 0.5 * math.cos(math.pi * f)) ** 0.9
        h *= 1 + 0.12 * math.sin(3 * th + bumps[0][0]) * (1 - f) * f * 4
        if dimple:
            h -= dimple * math.exp(-(f / 0.22) ** 2)
        return h

    u0, v0, u1, v1 = SOIL_RECT
    pts, uvs, shades = [], [], []
    fs = [1.0] + [1.0 - (j / rings) ** 0.9 * 0.92 for j in range(1, rings + 1)]
    jitter = [[rng.uniform(-0.003, 0.003) for _ in range(sides)] for _ in fs]  # (the seam's twin shares it)
    for j, f in enumerate(fs):
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            r = R * f * edge(th)
            x, y = r * math.cos(th), r * math.sin(th)
            z = 0.0 if f >= 1.0 else height(f, th) + jitter[j][i % sides] * f
            row_p.append(Vector((x, y, z)))
            row_uv.append((u0 + (u1 - u0) * (0.5 + x / (2.4 * R)), v0 + (v1 - v0) * (0.5 + y / (2.4 * R))))
            row_c.append(grey(0.72 + 0.28 * (1 - f) ** 0.6))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sheet.grid(pts, uvs, shades)
    sheet.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    return lambda r: height(min(1.0, r / R), 0.0)


def crumbs(sheet, n, R, surface, seed, size=0.012):
    """A few small lighter lumps of earth on the mound."""
    rng = random.Random(seed)
    for _ in range(n):
        a = rng.uniform(0, TAU)
        d = R * rng.uniform(0.25, 0.8)
        z = surface(d)
        s = size * rng.uniform(0.6, 1.1)
        at = (d * math.cos(a), d * math.sin(a), z - s * 0.35)
        lathe_grid(sheet, [(s * 0.9, 0.0), (s, s * 0.35), (s * 0.6, s * 0.75)], 5, CRUMB_RECT,
                   lambda t: 0.85 + 0.15 * t, at=at,
                   wobble=lambda th, t, p=rng.uniform(0, TAU): (1 + 0.2 * math.sin(2 * th + p), 0.0), cap_top=True)



def frame(axis):
    """Two directions square to `axis` and to each other, (e1, e2, axis) right-handed."""
    axis = Vector(axis).normalized()
    e1 = (Vector((1, 0, 0)) if abs(axis.x) < 0.9 else Vector((0, 1, 0))).cross(axis).normalized()
    return e1, axis.cross(e1), axis


def lathe_axis(sheet, profile, sides, rect, shade, at, axis, cap_top=False, cap_bottom=False):
    """lathe_grid round any axis (a sunflower's head or bud facing out)."""
    e1, e2, ax = frame(axis)
    u0, v0, u1, v1 = rect
    at = Vector(at)
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(profile):
        s = j / (len(profile) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            row_p.append(at + (e1 * math.cos(th) + e2 * math.sin(th)) * r + ax * z)
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
            row_c.append(grey(shade(s)))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sheet.grid(pts, uvs, shades)
    if cap_top:
        sheet.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    if cap_bottom:
        sheet.cap(rows[0][:-1], uvs[0][:-1], shades[0][:-1], flip=True)


def ribbon(sheet, rows, rect, shade):
    """A small flat sheet (a petal, a bract): rows of (centre, across, half-width, t) from its foot to its tip."""
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for c, across, w, t in rows:
        pts.append([c - across * w, c, c + across * w])
        v = v0 + (v1 - v0) * t
        uvs.append([(u0, v), ((u0 + u1) / 2, v), (u1, v)])
        g = shade(t)
        shades.append([(g * 0.92,) * 3, (g,) * 3, (g * 0.92,) * 3])
    sheet.grid(pts, uvs, shades)


def along(path, t):
    """A point part way along a polyline (t from 0 to 1, by its points)."""
    path = [Vector(p) for p in path]
    x = min(max(t, 0.0), 1.0) * (len(path) - 1)
    i = min(int(x), len(path) - 2)
    return path[i].lerp(path[i + 1], x - i)


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


# ---------------------------------------------------------------------------
# The sunflower

def sunflower(stage="ripe"):
    """stage: "ripe" (crop_sunflower), "leafy" (crop_sunflower_leafy: young, a short leafy stem, no bud) or "bloom"
    (crop_sunflower_bloom: growing, the tall stem with a closed green bud, no yellow)."""
    k.empty_scene()
    rng = random.Random(83)
    soil = Sheet("sunflower_soil")
    R = 0.13
    surf = mound(soil, R, 0.04, 53, rings=3, sides=14)  # (the same in all three: the shared mound under it never jumps)
    crumbs(soil, 3, R, surf, 11, size=0.01)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a big leaf (a quiet mid green in a narrow range, rough, strong paler veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4A7832"), rgb("#638C40"), rgb("#7C9F5A"), rgb("#6F9650"), 35,
               veins=7, vein_slope=1.1, rib=0.07, rim_w=0.05, vein_w=0.016, mottle=0.08, frill=6, cut=0.05)
    # right, top to bottom: a petal (golden yellow, a warmer foot), the seed disc (near black-brown, a warmer ring
    # at its rim), the bud's bracts and the head's back (a darker green, streaked), the stem (green, a little hairy)
    paint_band(img, 256, 352, 256, 160, rgb("#F2A21C"), rgb("#FFDC45"), 37, mottle=0.05, streaks=0.1, power=0.6)
    paint_band(img, 256, 192, 256, 160, rgb("#2E1A0D"), rgb("#94592A"), 38, mottle=0.14, power=2.2)
    yy, xx = np.mgrid[0:160, 0:256].astype(np.float32)
    seeds = 0.88 + 0.12 * np.sin(xx * 0.9 + yy * 0.5) * np.sin(xx * 0.5 - yy * 0.9)  # (a soft lattice of seeds)
    img[192:352, 256:512, :3] *= seeds[..., None]
    paint_band(img, 256, 96, 256, 96, rgb("#3F6A33"), rgb("#6F9A4E"), 36, mottle=0.08, streaks=0.18, power=0.8)
    paint_band(img, 256, 0, 256, 96, rgb("#4B7632"), rgb("#78A052"), 39, mottle=0.06, streaks=0.08)
    mat = shaded_material("sunflower_own", make_image("sunflower_pic", img), clip=True)
    LEAF = (0.0, 0.0, 0.5, 1.0)
    PETAL, DISC = (0.51, 0.70, 0.99, 0.99), (0.51, 0.385, 0.99, 0.68)
    BUD, STEM = (0.51, 0.195, 0.99, 0.37), (0.51, 0.01, 0.99, 0.18)

    name = staged("crop_sunflower", stage)
    sh = Sheet(name)
    z0 = surf(0.0) - 0.01
    leaf_shade = lambda s_, a_: (0.64 + 0.24 * min(1.0, s_ / 0.6)) * (1 - 0.05 * a_)  # (a narrow range, never bright)  # noqa: E731

    def heart(w):
        return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)

    def big_leaf(at, a, size, i, lift=0.1, droop=0.12):
        leaf(sh, a, [(0.0, 0.0), (size * 0.12, size * lift), (size * 0.5, size * (lift + 0.02)), (size * 0.85, 0.0),
                     (size, -size * droop)], heart(size * 0.75), 4, 6, LEAF, leaf_shade, cup=0.2, flare=0.25,
             ruffle=0.004, round_tip=0.5, twist=rng.uniform(-0.3, 0.3), phase=i, base=tuple(at))

    if stage == "leafy":
        # young: a short sturdy stem, three pairs of big heart-shaped leaves (each pair across the last), no bud
        path = [Vector((0, 0, z0)), Vector((0.003, 0.001, 0.1)), Vector((0.006, 0.003, 0.2))]
        stalk(sh, path, [0.015, 0.012, 0.009], 6, STEM, lambda s_: 0.75 + 0.25 * s_, cap_top=True)
        az = 0.4
        for i, (t, size, lift, droop) in enumerate([(0.3, 0.2, 0.12, 0.14), (0.62, 0.17, 0.2, 0.08), (1.0, 0.13, 0.35, -0.05)]):
            for side in (0, 1):
                a = az + math.pi / 2 * i + math.pi * side + rng.uniform(-0.15, 0.15)
                big_leaf(along(path, t), a, size * rng.uniform(0.93, 1.05), i * 2 + side, lift=lift, droop=droop)
    else:
        # the tall stem (thicker than life: it reads at the farm window's size), leaning a little out
        H = 0.78 if stage == "ripe" else 0.7
        lean = Vector((0.06, 0.02, 0)) * (H / 0.78)
        head = Vector((0, 0, H)) + lean
        # (ripe: faces the front and a little up, as World's camera and the farm's pictures see it; the bud faces up)
        face = Vector((0.2, -0.92, 0.25)).normalized() if stage == "ripe" else Vector((0.08, -0.3, 0.95)).normalized()
        end = head - face * 0.05
        path = [Vector((0, 0, z0)), Vector((0.005, 0.002, H * 0.37)), Vector((0.02, 0.008, H * 0.74)), end]
        stalk(sh, path, [0.02, 0.017, 0.014, 0.012], 7, STEM, lambda s_: 0.7 + 0.3 * s_)
        # big leaves up the stem, alternating, drooping a little at their tips
        for i, (t, size) in enumerate([(0.18, 0.23), (0.32, 0.22), (0.47, 0.2), (0.61, 0.17), (0.74, 0.13)]):
            big_leaf(along(path, t * 1.0), i * 2.4 + rng.uniform(-0.3, 0.3), size, i)
        e1, e2, ax = frame(face)
        if stage == "ripe":
            # the head, bigger than life (about 0.38 m across): a dark seed disc, two rings of golden petals, a green back
            disc_r = 0.1
            ring = [(0.001, 0.016), (disc_r * 0.5, 0.013), (disc_r, 0.0), (disc_r * 1.06, -0.012),
                    (disc_r * 0.95, -0.03), (disc_r * 0.6, -0.046), (0.012, -0.052)]
            rows, uv, shd = [], [], []
            for j, (rr, dz) in enumerate(ring):
                row, ruv, rsh = [], [], []
                rect = DISC if j < 4 else BUD
                s = (j / 3) if j < 4 else (j - 3) / 3
                for i in range(17):
                    th = TAU * (i % 16) / 16
                    row.append(head + ax * dz + (e1 * math.cos(th) + e2 * math.sin(th)) * rr)
                    ruv.append((rect[0] + (rect[2] - rect[0]) * i / 16, rect[1] + (rect[3] - rect[1]) * s))
                    rsh.append(((0.9 - 0.12 * j) if j < 4 else 0.72,) * 3)
                rows.append(row)
                uv.append(ruv)
                shd.append(rsh)
            sh.grid(rows[:4], uv[:4], shd[:4])
            sh.grid([rows[3]] + rows[4:], [[(BUD[0] + (BUD[2] - BUD[0]) * i / 16, BUD[1]) for i in range(17)]] + uv[4:],
                    [shd[4]] + shd[4:])
            for rg, (n, length, width, back) in enumerate([(14, 0.1, 0.04, 0.012), (14, 0.088, 0.034, 0.028)]):
                for i in range(n):
                    th = TAU * (i + 0.5 * rg) / n + rng.uniform(-0.05, 0.05)
                    out = e1 * math.cos(th) + e2 * math.sin(th)
                    across = ax.cross(out).normalized()
                    base = head + out * disc_r * 0.92 - ax * (0.003 + 0.004 * rg)
                    ribbon(sh, [(base + out * (length * t) - ax * (back * t * t), across, width * w / 2, t)
                                for t, w in ((0.0, 0.45), (0.45, 1.0), (0.85, 0.75), (1.0, 0.15))],
                           PETAL, lambda t: (0.82 + 0.18 * t) * (1.0 if rg == 0 else 0.93))
        else:
            # growing: a big closed green bud (about 0.2 m across its spreading bracts), facing up: a round body, its pointed
            # bracts wrapped up round it to a crown, and a star of longer ones spreading under it
            c = head + ax * 0.03
            b = 1.25
            lathe_axis(sh, [(r * b, z * b) for r, z in [(0.012, -0.04), (0.042, -0.028), (0.054, -0.004), (0.05, 0.022),
                                                        (0.034, 0.042), (0.012, 0.054), (0.002, 0.056)]], 12, BUD, lambda s: 0.72 + 0.28 * s, c, ax, cap_bottom=True)
            for rg, (n, rs, hs, wd) in enumerate([
                    (11, (0.036, 0.06, 0.054, 0.024), (-0.035, -0.004, 0.036, 0.074), 0.042),
                    (9, (0.04, 0.074, 0.1, 0.118), (-0.036, -0.03, -0.014, 0.004), 0.04)]):
                for i in range(n):
                    th = TAU * (i + 0.5 * rg) / n + rng.uniform(-0.08, 0.08)
                    out = e1 * math.cos(th) + e2 * math.sin(th)
                    across = ax.cross(out).normalized()
                    ribbon(sh, [(c + out * r * b + ax * h * b, across, wd * b * w / 2, t)
                                for r, h, w, t in zip(rs, hs, (0.55, 1.0, 0.7, 0.0), (0.0, 0.4, 0.75, 1.0))],
                           BUD, lambda t: (0.74 + 0.26 * t) * (1.0 if rg == 0 else 0.9))
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1400, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# The tulips

def tulips(stage="ripe"):
    """stage: "ripe" (plant_tulip), "leafy" (plant_tulip_leafy: young, just the broad leaves, low) or "bloom"
    (plant_tulip_bloom: growing, the leaves, stems and slim closed green buds, no colour)."""
    k.empty_scene()
    rng = random.Random(59)
    soil = Sheet("tulip_soil")
    R = 0.12
    surf = mound(soil, R, 0.035, 33, rings=3, sides=12)  # (the same in all three)
    crumbs(soil, 2, R, surf, 7, size=0.009)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a broad leaf (a quiet blue-green, waxy, fine parallel veins, a paler edge: darker than the petals)
    paint_leaf(img, 0, 0, 256, 512, rgb("#486F5C"), rgb("#668E79"), rgb("#88AD98"), rgb("#7CA28D"), 15,
               veins=10, vein_slope=0.15, rib=0.05, rim_w=0.05, vein_w=0.008, mottle=0.06)
    # right, top to bottom: the pink-red petals, the yellow petals, the closed bud (green, paler to its tip), the stem
    paint_band(img, 256, 352, 256, 160, rgb("#E2445F"), rgb("#FF9AAC"), 21, mottle=0.06, streaks=0.1, power=0.6)
    paint_band(img, 256, 192, 256, 160, rgb("#EAB034"), rgb("#FFEC88"), 22, mottle=0.05, streaks=0.08, power=0.6)
    paint_band(img, 256, 96, 256, 96, rgb("#557F48"), rgb("#8DB474"), 24, mottle=0.06, streaks=0.12, power=0.8)
    paint_band(img, 256, 0, 256, 96, rgb("#4D7646"), rgb("#7CA36A"), 23, mottle=0.05, streaks=0.05)
    mat = shaded_material("tulip_own", make_image("tulip_pic", img), clip=True)
    LEAF = (0.0, 0.0, 0.5, 1.0)
    PINK, YELLOW = (0.51, 0.70, 0.99, 0.99), (0.51, 0.385, 0.99, 0.68)
    BUD, STEM = (0.51, 0.195, 0.99, 0.37), (0.51, 0.01, 0.99, 0.18)

    name = staged("plant_tulip", stage)
    sh = Sheet(name)
    z0 = surf(0.0) - 0.01
    leaf_shade = lambda s, a_: (0.64 + 0.24 * min(1.0, s / 0.7)) * (1 - 0.05 * a_)  # (a narrow range, never bright)  # noqa: E731

    if stage != "leafy":
        # (the yellow one at the front, where the farm's slanted view sees it)
        flowers = [((0.0, 0.0), 0.29, PINK), ((0.035, 0.03), 0.25, PINK), ((-0.04, 0.02), 0.265, PINK),
                   ((0.01, -0.042), 0.235, YELLOW)]
        for (fx, fy), h, petals in flowers:
            if stage == "bloom":
                h *= 0.86
            lean = Vector((fx, fy, 0)) * 0.35
            foot = Vector((fx * 0.5, fy * 0.5, z0))
            top = Vector((fx, fy, h - 0.05)) + lean
            mid = foot.lerp(top, 0.5) + lean * 0.3
            stalk(sh, [foot, mid, top], [0.005, 0.0045, 0.004], 5, STEM, lambda s: 0.75 + 0.25 * s)
            if stage == "ripe":
                # the open cup, bigger than life (6.4 cm across): six petals' worth of rounded points round its rim
                cup_h = 0.064
                phase = rng.uniform(0, TAU)

                def wob(th, s, phase=phase):
                    lobe = abs(math.cos(3 * (th + phase)))
                    return (1 + 0.08 * s * (1 - lobe), cup_h * 0.24 * s ** 3 * (lobe - 0.6))

                prof = [(0.007, 0.0), (0.024, 0.012), (0.032, 0.03), (0.032, 0.047), (0.03, cup_h)]
                lathe_grid(sh, prof, 12, petals, lambda s: 0.74 + 0.26 * s, at=top - Vector((0, 0, 0.002)), wobble=wob,
                           cap_bottom=True)
            else:
                # growing: a slim closed bud, pointed, green (no colour yet)
                prof = [(0.005, 0.0), (0.013, 0.01), (0.0165, 0.025), (0.015, 0.04), (0.009, 0.051), (0.002, 0.058)]
                lathe_grid(sh, prof, 8, BUD, lambda s: 0.72 + 0.28 * s, at=top - Vector((0, 0, 0.002)), cap_bottom=True)
        # broad strap leaves from the foot, arching out, their ends drooping a little
        for i in range(5):
            a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
            rr = rng.uniform(0.85, 1.1)
            hh = rng.uniform(0.8, 1.05)
            path = [(0.008, 0.0), (0.03 * rr, 0.05 * hh), (0.065 * rr, 0.1 * hh), (0.1 * rr, 0.125 * hh),
                    (0.13 * rr, 0.115 * hh)]

            def width(s, w=0.055 * rng.uniform(0.9, 1.1)):
                return 0.012 + (w - 0.012) * math.sin(math.pi * min(1.0, 0.25 + s * 0.8)) ** 0.6

            leaf(sh, a, path, width, 2, 6, LEAF, leaf_shade, cup=0.45, flare=0.15, round_tip=0.9,
                 twist=rng.uniform(-0.4, 0.4), base=(0, 0, z0))
    else:
        # young: just the leaves, upright and low, two rolled ones standing in the middle
        for i in range(5):
            a = TAU * i / 5 + rng.uniform(-0.2, 0.2)
            rr = rng.uniform(0.85, 1.1)
            hh = rng.uniform(0.85, 1.05)
            path = [(0.006, 0.0), (0.016 * rr, 0.05 * hh), (0.036 * rr, 0.095 * hh), (0.062 * rr, 0.122 * hh),
                    (0.085 * rr, 0.116 * hh)]

            def width(s, w=0.052 * rng.uniform(0.9, 1.1)):
                return 0.012 + (w - 0.012) * math.sin(math.pi * min(1.0, 0.25 + s * 0.8)) ** 0.6

            leaf(sh, a, path, width, 2, 6, LEAF, leaf_shade, cup=0.5, flare=0.12, round_tip=0.9,
                 twist=rng.uniform(-0.4, 0.4), base=(0, 0, z0))
        for i in range(2):
            a = rng.uniform(0, TAU)
            leaf(sh, a, [(0.0, 0.0), (0.004, 0.05), (0.01, 0.1), (0.018, 0.145)],
                 lambda s: 0.01 + 0.026 * math.sin(math.pi * min(1.0, 0.2 + s * 0.8)) ** 0.7, 2, 4, LEAF,
                 leaf_shade, cup=0.8, round_tip=0.6, base=(0.006 * (1 - 2 * i), 0, z0), tint=(1.0, 1.04, 0.98))
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1100, smooth_angle=80, keep_origin=True)


sunflower()
sunflower("leafy")
sunflower("bloom")
tulips()
tulips("leafy")
tulips("bloom")
