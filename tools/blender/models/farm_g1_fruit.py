"""The farm's fruiting crops, remade with their growing stages (the farm rework's stage 3a1: docs/design/
GARDEN_FARM_REWORK_PRD.md R9). A Model Script: see docs/BLENDER.md. Each crop three models: the ripe one, its "leafy"
look (young: leaves and stems, no produce) and its "bloom" look (growing: its flowers, never the ripe produce's colour).
Made as the approved radish (garden_growing.py radish(stage)): the same mound in every stage, one material a crop.

  crop_pumpkin         a big ribbed bright orange pumpkin (bigger than life, the brightest part) on a mound, its vine
                       trailing out with big lobed leaves held up on their stalks and a curly tendril, about 0.5 m across.
  crop_pumpkin_leafy   a short young vine on the mound: a few young lobed leaves held up, a curly tip.
  crop_pumpkin_bloom   the vine grown out with its big leaves, three big yellow trumpet flowers standing up and one small
                       green pumpkin (never orange).
  crop_strawberry      a clump of leaves in threes on arching stalks with five big glossy red berries (yellow seeds,
                       green caps) lying round it on the mound, bigger than life.
  crop_strawberry_leafy  a small young clump of leaves in threes.
  crop_strawberry_bloom  the full clump with white flowers (yellow middles) held over it and two small green-white
                       berries (never red).

Materials (the game keeps "..._own" colours; the same names and pictures in every stage):
  garden_soil_own   dark tilled earth and lighter crumbs (the crop's own mound: garden_growing.py's, the same picture)
  pumpkin_own       the pumpkin's skin, the young green skin, the flowers, the stalk and vine, the leaves
  strawberry_own    the strawberry plant's leaves, stalks, flowers, berries (red and green-white)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over like flowers
(docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g1_fruit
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



def lathe_tilted(sheet, profile, sides, rect, shade, at, axis, angle):
    """lathe_grid's shape, turned by `angle` round `axis` about its foot, then put at `at`
    (a berry lying on its side). Capped at its top (the berry's shoulder)."""
    from mathutils import Matrix
    turn = Matrix.Rotation(angle, 3, Vector(axis))
    u0, v0, u1, v1 = rect
    at = Vector(at)
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(profile):
        s = j / (len(profile) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            row_p.append(at + turn @ Vector((r * math.cos(th), r * math.sin(th), z)))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
            row_c.append(grey(shade(s)))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sheet.grid(pts, uvs, shades)
    sheet.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    return turn


def shine(img, x0, y0, w, h, spots, col):
    """Soft painted shines (cu, cv, radius in pixels, strength) on a region: it reads as round and glossy."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    reg = img[y0:y0 + h, x0:x0 + w, :3]
    for cu, cv, r, a in spots:
        d = np.hypot((xx - cu * w) / 1.6, yy - cv * h) / r
        m = np.clip(1 - d, 0, 1) ** 1.5 * a
        reg[:] = reg * (1 - m[..., None]) + col[None, None, :] * m[..., None]


def lathe_turned(sheet, profile, sides, rect, shade, at, axis, angle, spin=0.0):
    """lathe_tilted's shape with its picture turned by `spin` round its own axis (a berry's shine kept on its top)."""
    from mathutils import Matrix
    turn = Matrix.Rotation(angle, 3, Vector(axis))
    u0, v0, u1, v1 = rect
    at = Vector(at)
    pts, uvs, shades = [], [], []
    for j, (r, z) in enumerate(profile):
        s = j / (len(profile) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides + spin
            row_p.append(at + turn @ Vector((r * math.cos(th), r * math.sin(th), z)))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * s))
            row_c.append(grey(shade(s)))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sheet.grid(pts, uvs, shades)
    sheet.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    return turn


def stage_name(model, stage):
    return model + ("" if stage == "ripe" else "_" + stage)


# ---------------------------------------------------------------------------
# The pumpkin

P_LEAF, P_SKIN = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
P_VINE, P_GREEN, P_FLOWER = (0.505, 0.01, 0.995, 0.24), (0.504, 0.26, 0.746, 0.49), (0.754, 0.26, 0.996, 0.49)


def pumpkin_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a big lobed leaf (deep green, paler veins: a narrow light-to-dark range, never bright)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3B6A2B"), rgb("#5F8C3E"), rgb("#97B87A"), rgb("#729F54"), 45,
               veins=5, vein_slope=1.2, rib=0.07, rim_w=0.05, vein_w=0.018, mottle=0.1, frill=5, cut=0.17)
    # right top: the ripe skin, a bright warm orange (deeper low, soft streaks along it) with a painted shine
    paint_band(img, 256, 256, 256, 256, rgb("#E46A16"), rgb("#FFA43C"), 47, mottle=0.06, streaks=0.12, power=0.8)
    shine(img, 256, 256, 256, 256, [(0.86, 0.68, 34.0, 0.5), (0.86, 0.7, 12.0, 0.45)], rgb("#FFE2B4"))
    # right bottom: the vine and stalks (green-brown)
    paint_band(img, 256, 0, 256, 128, rgb("#5A5628"), rgb("#7A9646"), 48, mottle=0.08, streaks=0.1)
    # the young green skin: mid green, darker low, a pale stripe down the middle of each of its eight ribs
    yy, xx = np.mgrid[0:128, 0:128].astype(np.float32)
    u, v = (xx + 0.5) / 128, (yy + 0.5) / 128
    col = rgb("#3F6A24")[None, None, :] * (1 - v[..., None]) + rgb("#6F9A3C")[None, None, :] * v[..., None]
    stripe = smooth(0.12, 0.04, np.abs((u * 8) % 1.0 - 0.5))
    col = col * (1 - 0.55 * stripe[..., None]) + rgb("#B8CC7E")[None, None, :] * (0.55 * stripe[..., None])
    img[128:256, 256:384, :3] = col
    img[128:256, 256:384, 3] = 1.0
    # the flower: deep golden in its throat to a bright yellow rim, fine lines along its petals
    paint_band(img, 384, 128, 128, 128, rgb("#E0861A"), rgb("#FFD83C"), 49, mottle=0.04, streaks=0.08, power=0.7)
    return shaded_material("pumpkin_own", make_image("pumpkin_pic", img), clip=True)


def pumpkin_body(sh, c, r, h, rect, sides=32, depth=0.1, lo=0.72, rows=None):
    """A ribbed pumpkin round `c`: eight rounded lobes, the grooves between them in and darker, a dimple on top."""
    prof = rows or [(0.15, 0.0), (0.62, 0.06), (0.92, 0.22), (1.0, 0.48), (0.93, 0.74), (0.66, 0.93), (0.26, 1.0), (0.1, 0.94)]
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j, (pr, pz) in enumerate(prof):
        s = j / (len(prof) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            groove = abs(math.cos(4 * th)) ** 4
            f = 1 - depth * groove
            row_p.append(c + Vector((pr * r * f * math.cos(th), pr * r * f * math.sin(th), pz * h)))
            row_uv.append((u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * min(1.0, pz)))
            g = (lo + (1 - lo) * math.sin(math.pi * min(0.999, s * 0.95)) ** 0.6) * (1 - 0.25 * groove)
            row_c.append(grey(g))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows_ = sh.grid(pts, uvs, shades)
    sh.cap(rows_[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    return c + Vector((0, 0, prof[-1][1] * h))


def pumpkin_leaf(sh, at, az, size, rng, phase):
    """A big lobed leaf held up on its stalk like a little umbrella, its blade tipped out."""
    def lobed(w):
        return lambda s: 0.006 + (w - 0.006) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55
    path = [(0.0, 0.0), (size * 0.1, size * 0.42), (size * 0.42, size * 0.55), (size * 0.8, size * 0.44), (size, size * 0.34)]
    leaf(sh, az, path, lobed(size * 0.95), 4, 6, P_LEAF,
         lambda s_, a_: (0.56 + 0.44 * min(1.0, s_ / 0.5)) * (1 - 0.07 * a_), cup=0.3, flare=0.2,
         ruffle=0.005, round_tip=0.4, twist=rng.uniform(-0.35, 0.35), phase=phase, base=tuple(at))


def curl(sh, at, turns=5, r=0.02, rise=0.03):
    pts = [at + Vector((r * math.cos(t * turns), r * math.sin(t * turns), 0.012 + rise * t)) for t in [i / 8 for i in range(9)]]
    stalk(sh, pts, [0.0025] * len(pts), 4, P_VINE, lambda s_: 0.8)


def trumpet(sh, at, size, rng):
    """A big pumpkin flower standing up: a yellow trumpet opening into a five-pointed star (you look into it from above)."""
    p = rng.uniform(0, TAU)
    prof = [(0.004, 0.0), (0.01, 0.022), (0.02, 0.042), (0.046, 0.054)]
    lathe_grid(sh, [(a * size, b * size) for a, b in prof], 10, P_FLOWER, lambda s: 0.78 + 0.22 * s, at=tuple(at),
               wobble=lambda th, s: (1 + 0.24 * s ** 3 * math.cos(5 * th + p * 0), 0.008 * size * s ** 3 * math.cos(5 * th)))


def pumpkin(stage="ripe"):
    """stage: "ripe" (crop_pumpkin), "leafy" (young: a short vine, a few young leaves) or "bloom" (growing: the vine grown
    out, big yellow flowers and one small green pumpkin). The same mound in each."""
    k.empty_scene()
    rng = random.Random(97)
    soil = Sheet("pumpkin_soil")
    R = 0.17
    surf = mound(soil, R, 0.035, 61, rings=3, sides=16)
    crumbs(soil, 4, R, surf, 13, size=0.011)
    soil.done(soil_material())
    mat = pumpkin_material()
    name = stage_name("crop_pumpkin", stage)
    sh = Sheet(name)
    z0 = surf(0.0)

    if stage == "ripe":
        # the pumpkin: big (bigger than life: about 29 cm across), squat, deep ribs, the brightest thing on the plot
        top = pumpkin_body(sh, Vector((0.0, -0.01, z0 - 0.02)), 0.145, 0.18, P_SKIN)
        stalk(sh, [top, top + Vector((0.008, 0.004, 0.03)), top + Vector((0.024, 0.006, 0.048))], [0.015, 0.012, 0.01], 6,
              P_VINE, lambda s_: 0.7 + 0.3 * s_, cap_top=True)
        vine = [Vector((-0.06, 0.04, z0 + 0.005)), Vector((-0.14, 0.09, surf(0.16) + 0.005)), Vector((-0.2, 0.17, 0.008)),
                Vector((-0.17, 0.26, 0.006))]
        stalk(sh, vine, [0.009, 0.008, 0.007, 0.005], 5, P_VINE, lambda s_: 0.65 + 0.35 * s_)
        spots = [(vine[1], 2.2, 0.19), (vine[2], 1.4, 0.17), (Vector((0.1, 0.07, z0 * 0.5)), 0.5, 0.19),
                 (Vector((-0.09, -0.05, z0 * 0.6)), 3.9, 0.18), (Vector((0.11, -0.07, z0 * 0.6)), 5.7, 0.15)]
        for i, (at, a, size) in enumerate(spots):
            pumpkin_leaf(sh, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.3)
        curl(sh, vine[2])
    elif stage == "bloom":
        # the vine grown out (as the ripe one's), big leaves round the middle, three big flowers standing up over them
        # and the young fruit: small, green, striped (never orange)
        vine = [Vector((-0.02, 0.02, z0)), Vector((-0.14, 0.09, surf(0.16) + 0.005)), Vector((-0.2, 0.17, 0.008)),
                Vector((-0.17, 0.26, 0.006))]
        stalk(sh, vine, [0.009, 0.008, 0.007, 0.005], 5, P_VINE, lambda s_: 0.65 + 0.35 * s_)
        spots = [(vine[1], 2.2, 0.18), (vine[2], 1.4, 0.16), (Vector((0.02, 0.04, z0)), 1.0, 0.18),
                 (Vector((-0.04, -0.01, z0)), 3.6, 0.17), (Vector((0.04, -0.01, z0)), 0.1, 0.15)]
        for i, (at, a, size) in enumerate(spots):
            pumpkin_leaf(sh, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.3)
        for (x, y, hgt, size) in ((0.07, -0.1, 0.12, 1.05), (-0.13, -0.02, 0.11, 1.0), (-0.12, 0.15, 0.1, 0.95)):
            foot = Vector((x * 0.5, y * 0.5, surf(math.hypot(x, y) * 0.5)))
            top = Vector((x, y, hgt))
            stalk(sh, [foot, (foot + top) / 2 + Vector((0, 0, 0.02)), top], [0.005, 0.0045, 0.004], 4, P_VINE, lambda s_: 0.75 + 0.25 * s_)
            trumpet(sh, top - Vector((0, 0, 0.004)), size, rng)
        g = Vector((0.11, 0.0, surf(0.11) - 0.008))
        gt = pumpkin_body(sh, g, 0.05, 0.06, P_GREEN, sides=16, depth=0.12, lo=0.72,
                          rows=[(0.3, 0.0), (0.8, 0.12), (1.0, 0.45), (0.86, 0.8), (0.4, 1.0), (0.15, 0.94)])
        stalk(sh, [gt, gt + Vector((-0.006, 0.0, 0.016)), gt + Vector((-0.03, 0.01, 0.02))], [0.006, 0.005, 0.004], 4,
              P_VINE, lambda s_: 0.75)
        curl(sh, vine[2])
    else:
        # young: a short vine creeping out of the middle, three young lobed leaves held up, two tiny ones at its tip
        vine = [Vector((0.0, 0.0, z0 - 0.005)), Vector((-0.06, 0.03, surf(0.067) + 0.006)), Vector((-0.12, 0.08, surf(0.144) + 0.006)),
                Vector((-0.15, 0.14, 0.012))]
        stalk(sh, vine, [0.008, 0.007, 0.006, 0.0045], 5, P_VINE, lambda s_: 0.65 + 0.35 * s_)
        spots = [(vine[0], 5.6, 0.14), (vine[1], 2.7, 0.13), (vine[2], 1.1, 0.12), (vine[3], 2.0, 0.07), (vine[3], 0.6, 0.06)]
        for i, (at, a, size) in enumerate(spots):
            pumpkin_leaf(sh, at + Vector((0, 0, 0.004)), a, size, rng, i * 1.3)
        curl(sh, vine[3], turns=4, r=0.014, rise=0.02)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1400, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The strawberries

W_LEAF, W_BERRY = (0.0, 0.0, 0.5, 1.0), (0.502, 0.502, 0.998, 0.998)
W_PETAL, W_GREEN = (0.505, 0.255, 0.745, 0.495), (0.754, 0.255, 0.996, 0.495)
W_MIDDLE, W_STEM = (0.505, 0.13, 0.995, 0.245), (0.505, 0.005, 0.995, 0.12)


def berry_seeds(img, x0, y0, w, h, col, strength=1.0):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rows, cols = 9, 10
    fy = yy / h * rows
    fx = xx / w * cols + 0.5 * (np.floor(fy) % 2)
    dot = np.hypot(fx - np.floor(fx) - 0.5, fy - np.floor(fy) - 0.5)
    seed = np.clip((0.16 - dot) / 0.05, 0, 1)[..., None] * strength
    reg = img[y0:y0 + h, x0:x0 + w, :3]
    reg[:] = reg * (1 - seed) + col[None, None, :] * seed


def strawberry_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaflet (deep green, toothed all round, deeply veined; a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#326C2D"), rgb("#4E8C44"), rgb("#7AAE62"), rgb("#629E50"), 37,
               veins=8, vein_slope=1.1, rib=0.05, rim_w=0.04, vein_w=0.012, mottle=0.09, frill=10, cut=0.07)
    # right top: a ripe berry's skin (a bright glossy red, its tip a little lighter), a painted shine either side
    # (the berry is turned so one of them is on its top) and its seeds, little yellow dots in staggered rows
    paint_band(img, 256, 256, 256, 256, rgb("#FF5440"), rgb("#D81E26"), 38, mottle=0.05, power=0.8)
    shine(img, 256, 256, 256, 256, [(0.25, 0.62, 30.0, 0.55), (0.75, 0.62, 30.0, 0.55), (0.25, 0.64, 10.0, 0.5),
                                    (0.75, 0.64, 10.0, 0.5)], rgb("#FFD2C8"))
    berry_seeds(img, 256, 256, 256, 256, rgb("#F0CF5E"))
    # right middle: the flowers' petals (white) and a young berry's skin (green-white, pale seeds)
    paint_band(img, 256, 128, 128, 128, rgb("#F2EEE2"), rgb("#FFFFFF"), 39, mottle=0.03)
    paint_band(img, 384, 128, 128, 128, rgb("#D8E6B2"), rgb("#9CBE6E"), 42, mottle=0.05, power=0.8)
    berry_seeds(img, 384, 128, 128, 128, rgb("#D8DCA0"), 0.7)
    # the flowers' yellow middles; right bottom: the stalks (green, faintly reddish at the foot)
    paint_band(img, 256, 64, 256, 64, rgb("#E3B52C"), rgb("#F4D452"), 40, mottle=0.05)
    paint_band(img, 256, 0, 256, 64, rgb("#7A6A3A"), rgb("#6A9848"), 41, mottle=0.05, streaks=0.06)
    return shaded_material("strawberry_own", make_image("strawberry_pic", img), clip=True)


def trefoil(sh, rng, az, h, out, size, z0, phase, lo=0.58):
    """A leaf: an arching stalk from the crown ending in three leaflets (the middle one straight on, two to its sides)."""
    def oval(w):
        return lambda s_: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.1 + s_ * 0.92)) ** 0.7
    D = Vector((math.cos(az), math.sin(az), 0))
    foot = Vector((0, 0, z0 - 0.004))
    tip = foot + D * out + UP * h
    mid = foot + D * out * 0.3 + UP * h * 0.75
    stalk(sh, [foot, mid, tip], [0.0035, 0.003, 0.0025], 4, W_STEM, lambda s_: 0.75 + 0.25 * s_)
    for side, spread in ((0, 0.0), (-1, 0.95), (1, 0.95)):
        sz = size * rng.uniform(0.92, 1.08) * (1.0 if side == 0 else 0.9)
        leaf(sh, az + side * spread, [(0.0, 0.0), (sz * 0.35, sz * 0.08), (sz * 0.75, sz * 0.04), (sz, -0.006)],
             oval(sz * 0.7), 2, 4, W_LEAF, lambda s_, a_: (lo + (1 - lo) * min(1.0, s_ / 0.7)) * (1 - 0.06 * a_),
             cup=0.28, flare=0.15, round_tip=0.7, ruffle=0.002, twist=rng.uniform(-0.25, 0.25), phase=phase + side,
             base=tuple(tip))


def berry(sh, rng, surf, z0, d, a, size, rect, shade_lo=0.72):
    """A berry lying on the soil (its tip out), on a thin arching stalk from the crown, a green cap of sepals on it."""
    prof = [(0.001, 0.0), (0.008, 0.006), (0.015, 0.016), (0.019, 0.028), (0.018, 0.037), (0.011, 0.043)]
    D = Vector((math.cos(a), math.sin(a), 0))
    ground = Vector((d * math.cos(a), d * math.sin(a), surf(min(d, 0.149))))
    axis = Vector((-math.sin(a), math.cos(a), 0))
    p = [(r * size, z * size) for r, z in prof]
    tip_at = ground + D * 0.022 * size + UP * 0.016 * size
    turn = lathe_turned(sh, p, 8, rect, lambda t: shade_lo + (1 - shade_lo) * t, tip_at, -axis, 1.2, spin=a + math.pi / 2)
    top = tip_at + turn @ Vector((0, 0, 0.043 * size))
    foot = Vector((0, 0, z0 - 0.004))
    c1 = foot + D * d * 0.45 + UP * 0.15
    arch = [foot * (1 - t) ** 2 + c1 * 2 * t * (1 - t) + top * t * t for t in (0, 0.25, 0.5, 0.75, 1)]
    stalk(sh, arch, [0.0022, 0.0021, 0.002, 0.0018, 0.0016], 3, W_STEM, lambda s_: 0.8 + 0.2 * s_)
    up = (turn @ Vector((0, 0, 1))).normalized()
    e1 = up.cross(UP if abs(up.z) < 0.95 else Vector((1, 0, 0))).normalized()
    e2 = up.cross(e1)
    for si in range(5):
        sa = TAU * si / 5 + rng.uniform(-0.2, 0.2)
        out_ = e1 * math.cos(sa) + e2 * math.sin(sa)
        side_ = up.cross(out_)
        sz = 0.017 * size
        pts, uvs, shades = [], [], []
        for t in (0.0, 0.5, 1.0):
            c = top + up * (0.0015 - 0.006 * t * t) + out_ * (sz * t)
            w = 0.0035 * size * (1 - t) + 0.0006
            pts.append([c - side_ * w, c + side_ * w])
            uvs.append([(0.2, 0.05 + 0.4 * t), (0.3, 0.05 + 0.4 * t)])
            g = 0.7 + 0.25 * t
            shades.append([(g, g, g), (g, g, g)])
        sh.grid(pts, uvs, shades)


def flower(sh, z0, a, out, h, size):
    """A strawberry flower on a thin stalk over the leaves: five round white petals round a yellow middle, facing up."""
    D = Vector((math.cos(a), math.sin(a), 0))
    foot = Vector((0, 0, z0 - 0.004))
    top = foot + D * out + UP * h
    stalk(sh, [foot, foot + D * out * 0.35 + UP * h * 0.62, top], [0.0024, 0.0021, 0.0019], 3, W_STEM, lambda s_: 0.8 + 0.2 * s_)
    c = top + Vector((0, 0, 0.003))
    L = 0.022 * size
    for pi_ in range(5):
        pa = TAU * pi_ / 5 + a
        leaf(sh, pa, [(0.0, 0.0), (L * 0.5, L * 0.12), (L, 0.0)], lambda s_: L * (0.25 + 0.6 * math.sin(math.pi * min(1.0, 0.15 + s_))),
             1, 2, W_PETAL, lambda s_, a_: 0.96, cup=0.12, round_tip=1.0, base=tuple(c))
    lathe_grid(sh, [(0.0055 * size, -0.002), (0.0045 * size, 0.005 * size)], 6, W_MIDDLE, lambda t: 1.0, at=tuple(c), cap_top=True)


def strawberry(stage="ripe"):
    """stage: "ripe" (crop_strawberry), "leafy" (young: a small clump of leaves in threes) or "bloom" (growing: the full
    clump, white flowers over it, two small green-white berries). The same mound in each."""
    k.empty_scene()
    rng = random.Random(97)
    soil = Sheet("strawberry_soil")
    R = 0.15
    surf = mound(soil, R, 0.04, 71, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 17, size=0.01)
    soil.done(soil_material())
    mat = strawberry_material()
    name = stage_name("crop_strawberry", stage)
    sh = Sheet(name)
    z0 = surf(0.0)

    if stage == "leafy":
        # young: four small leaves and one still opening in the middle, standing up close
        for i in range(4):
            az = TAU * i / 4 + 0.4 + rng.uniform(-0.3, 0.3)
            trefoil(sh, rng, az, rng.uniform(0.075, 0.09), rng.uniform(0.03, 0.045), rng.uniform(0.046, 0.052), z0, i * 1.3)
        trefoil(sh, rng, 2.0, 0.1, 0.006, 0.03, z0, 5.0, lo=0.62)
    else:
        # the full clump: six leaves, upright (a tall tuft, so the berries round its foot show)
        for i in range(6):
            az = TAU * i / 6 + 0.3 + rng.uniform(-0.25, 0.25)
            trefoil(sh, rng, az, rng.uniform(0.11, 0.14), rng.uniform(0.04, 0.07), rng.uniform(0.05, 0.06), z0, i * 1.3)
    if stage == "ripe":
        # five big glossy red berries (bigger than life: about 6.5 cm long) lying round it on the mound, their tips out
        for d, a, size in ((0.1, -0.8, 1.5), (0.105, 0.5, 1.4), (0.1, 1.85, 1.45), (0.11, 3.2, 1.35), (0.1, 4.45, 1.45)):
            berry(sh, rng, surf, z0, d, a, size, W_BERRY)
    elif stage == "bloom":
        # three white flowers held over the leaves, and two small young berries, green-white
        for a in (-0.5, 1.5, 3.4):
            flower(sh, z0, a, 0.075, 0.165, 1.15)
        for d, a, size in ((0.095, -0.7, 0.8), (0.1, 3.1, 0.75)):
            berry(sh, rng, surf, z0, d, a, size, W_GREEN, shade_lo=0.8)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1253, smooth_angle=70, keep_origin=True)


for stage in ("ripe", "leafy", "bloom"):
    pumpkin(stage)
    strawberry(stage)
