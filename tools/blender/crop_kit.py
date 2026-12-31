"""The crops' modelling helpers (docs/BLENDER.md, Model Scripts): painting a crop's picture, building its sheets
(curved leaves, stems, lathed fruit) into one mesh per material. Copied from models/garden_growing.py (which builds
its models when it's run, so it can't be imported), for the Farm's later crops (models/farm_crops_2.py and
farm_crops_3.py, now gone: GARDEN_FARM_PRD.md stage 4b). Not a model script: it makes nothing by itself.
"""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

import sunrise_kit as k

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


def glow_gutter(glow, px=8):
    """A glow picture's margin (the farm rework, stage 3e1's review): each lit region made black `px` pixels inside its
    edge where it meets an unlit part, so a smaller copy of the picture (seen from far off) never bleeds light onto the
    unlit parts beside it (a young plant's leaves drawn up to that edge). The picture's own borders aren't edges."""
    lit = glow[..., :3].max(axis=2) > 0.004
    keep = lit.copy()
    for _ in range(px):
        p = np.pad(keep, 1, mode="edge")
        keep = keep & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    glow[..., :3] *= keep[..., None]
    return glow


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
