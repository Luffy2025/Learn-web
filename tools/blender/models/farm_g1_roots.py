"""The farm's grade 1 roots, each in its three growing looks (the farm rework, stage 3a1: PRD R9, R11; the radish in
garden_growing.py is the approved benchmark for the stages, farm_cabbage.py for the look). A Model Script: see
docs/BLENDER.md. Young the leafy plant, growing its buds or flowers, ripe the produce (bigger than life, the brightest,
most coloured part; only the ripe model shows the produce's colour). Makes:

  crop_potato             a bushy clump of compound leaves (rounded leaflets) and four golden-brown potatoes sitting
                          half out of the soil round it, about 0.33 m tall, on its own mound.
  crop_potato_leafy       young: a small bush of five short leafy stems, no flowers, no potatoes.
  crop_potato_bloom       growing: the full bush with clusters of white and lilac potato flowers held up on top, no
                          potatoes showing.
  farm_carrots            the farm's own carrot (Lantern Cove keeps crop_carrots: cove_crops_vine.py): a big bright
                          orange shoulder standing out of the soil under an upright feathery tuft, about 0.37 m tall.
                          No soil: the game's shared mound goes under it (its soil line at the mound's top, z 0.034).
  farm_carrots_leafy      young: a small feathery tuft, nothing orange.
  farm_carrots_bloom      growing: a fuller tuft, a small pale cream shoulder just peeping out (never orange).
  crop_spring_onion       a clump of three spring onions: tall hollow blue-green leaves (a few tips bent over), fat
                          bright white bulbs standing out of the soil, about 0.37 m tall, on its own mound.
  crop_spring_onion_leafy young: a few short thin blades.
  crop_spring_onion_bloom growing: taller blades, their bases just pale green (no white bulbs yet).

Materials (the game keeps "..._own" colours; a crop's three looks share its material and picture):
  garden_soil_own   the potato's and the spring onion's own mound (the same in each look: the shared mound under it
                    the same size at every stage)
  potato_own        the potato plant's leaflets, stems, flowers and tubers
  farm_carrots_own  the carrot's fronds, its orange root, its pale young shoulder and its crown
  onion_own         the spring onions' leaves and bulbs

Origin: the middle of the foot, the soil's level at z = 0. No collision: walked over like flowers (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g1_roots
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
# Painting: plain sRGB colours straight into the picture (0 to 1) (garden_growing.py's)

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
               rib=0.05, rim_w=0.07, vein_w=0.012, mottle=0.08):
    """A leaf's surface painted into a rectangle (u across, the midrib at 0.5; v along, 0 base)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2
    col = base[None, None, :] * (1 - v[..., None] ** 0.8) + tip[None, None, :] * (v[..., None] ** 0.8)
    n = noise((h, w), seed, w * 0.5)
    col = col * (1 - mottle + 2 * mottle * n[..., None])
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
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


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


def paint_shine(img, x0, y0, w, h, cu, cv, r, strength, colour):
    """A soft painted highlight in a region (a round thing's sunny side: it reads as round and glossy)."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((xx - cu * w) / 1.6, yy - cv * h) / r
    m = np.clip(1 - d, 0, 1) ** 1.5 * strength
    reg = img[y0:y0 + h, x0:x0 + w, :3]
    reg[:] = reg * (1 - m[..., None]) + colour[None, None, :] * m[..., None]


def paint_flower(img, x0, y0, size, inner, outer, seed):
    """A five-petalled flower seen face on, on a see-through square (a card): rounded petals, `inner` at their foot to
    `outer` at their ends, a darker rim, the potato's yellow cone of a middle."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    dx, dy = (xx + 0.5) / size * 2 - 1, (yy + 0.5) / size * 2 - 1
    r = np.hypot(dx, dy)
    th = np.arctan2(dy, dx) + seed
    edge = 0.93 * (0.5 + 0.5 * np.abs(np.cos(2.5 * th)) ** 0.55)
    alpha = np.clip((edge - r) / 0.03, 0, 1)
    t = np.clip(r / np.maximum(edge, 1e-3), 0, 1)[..., None]
    col = inner[None, None, :] * (1 - t) + outer[None, None, :] * t
    # (fine lines out along each petal, a darker rim)
    line = 0.5 + 0.5 * np.cos(10 * th)
    col = col * (1 - 0.08 * line[..., None] * t)
    col = col * (1 - 0.22 * smooth(0.75, 1.0, t))
    # the middle: a yellow cone, a darker ring round it
    ring = smooth(0.3, 0.24, r)
    col = col * (1 - ring[..., None]) + rgb("#B88A1E")[None, None, :] * ring[..., None]
    mid = smooth(0.25, 0.19, r)
    cone = rgb("#E2A81C") * 1.0
    col = col * (1 - mid[..., None]) + (cone[None, None, :] + (rgb("#FFE070") - cone)[None, None, :] * smooth(0.2, 0.0, r)[..., None]) * mid[..., None]
    img[y0:y0 + size, x0:x0 + size, :3] = np.clip(col, 0, 1)
    img[y0:y0 + size, x0:x0 + size, 3] = alpha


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
# Building into one bmesh per material (garden_growing.py's)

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
    """A curved leaf going out from `base` along azimuth `az`. path: (r, z) points of its midrib; width(s): its full width
    at s (0 base, 1 tip); cup: its edges lift; flare: they turn back towards the tip; ruffle: soft waves along its edge."""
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


def card(sheet, centre, right, up, hw, hh, rect, shade=(0.9, 1.0)):
    """A flat picture card (see-through where its picture is): hw, hh its half width and height; shade at its foot and
    its top."""
    c, r, u = Vector(centre), Vector(right).normalized(), Vector(up).normalized()
    u0, v0, u1, v1 = rect
    pts = [[c - r * hw - u * hh, c + r * hw - u * hh], [c - r * hw + u * hh, c + r * hw + u * hh]]
    uvs = [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]]
    shades = [[grey(shade[0])] * 2, [grey(shade[1])] * 2]
    sheet.grid(pts, uvs, shades)


def inset(rect, e=0.004):
    u0, v0, u1, v1 = rect
    return (u0 + e, v0 + e, u1 - e, v1 - e)


# ---------------------------------------------------------------------------
# The soil: a crop's own mound (garden_growing.py's: the same picture, material and mound)

SOIL_RECT = (0.0, 0.0, 0.75, 1.0)
CRUMB_RECT = (0.76, 0.02, 0.86, 0.98)


def soil_material():
    rng = random.Random(17)
    S = 256
    img = np.zeros((S, S, 4), np.float32)
    W = 192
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
            sh = smooth(1.3, 0.9, np.hypot(xx - x - r * 0.25, yy - y + r * 0.3) / r)
            img[:, :W, :3] = img[:, :W, :3] * (1 - 0.5 * sh[..., None]) + dark[None, None, :] * (0.5 * sh[..., None])
            b = smooth(1.0, 0.7, d)
            img[:, :W, :3] = img[:, :W, :3] * (1 - b[..., None]) + body[None, None, :] * b[..., None]
            tp = smooth(0.7, 0.2, np.hypot(xx - x + r * 0.2, yy - y - r * 0.25) / r)
            img[:, :W, :3] = img[:, :W, :3] * (1 - 0.5 * tp[..., None]) + lit[None, None, :] * (0.5 * tp[..., None])
    img[:, :W, 3] = 1.0
    paint_band(img, 194, 0, 26, S, rgb("#6E4A33"), rgb("#A07656"), 9, mottle=0.1)
    paint_band(img, 222, 0, 34, S, rgb("#8A6A4A"), rgb("#D2B48C"), 3, mottle=0.05, streaks=0.12, power=0.5)
    return shaded_material("garden_soil_own", make_image("garden_soil_pic", img))


def mound(sheet, R, H, seed, rings=4, sides=14, dimple=0.0):
    """A soft mound of tilled earth, R across (half), H high, its edge at z = 0."""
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
    jitter = [[rng.uniform(-0.003, 0.003) for _ in range(sides)] for _ in fs]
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


def leaf_shade(lo):
    return lambda s, a_: (lo + (1 - lo) * min(1.0, s / 0.7)) * (1 - 0.06 * a_)


def staged(base, stage):
    return base + ("" if stage == "ripe" else "_" + stage)


# ---------------------------------------------------------------------------
# 1. The potato

def potato_material():
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaflet (deep green, crinkly veins, a paler rim: a narrow range of greens)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3D7434"), rgb("#62984A"), rgb("#93BC76"), rgb("#78AA5E"), 25,
               veins=6, vein_slope=0.9, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1)
    # right top: a tuber's skin (warm golden, mottled, its sunny side bright: the brightest part)
    paint_band(img, 256, 256, 256, 256, rgb("#B27A3E"), rgb("#F2C27A"), 27, mottle=0.1, power=0.7)
    paint_shine(img, 256, 256, 256, 256, 0.3, 0.72, 40.0, 0.45, rgb("#FFE2A8"))
    rng = random.Random(5)
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    for _ in range(26):   # (its eyes: little darker dimples)
        x, y = rng.uniform(0, 256), rng.uniform(40, 230)
        d = np.hypot((xx - x) / 1.6, yy - y) / rng.uniform(3, 5)
        m = smooth(1.0, 0.4, d) * 0.45
        reg = img[256:512, 256:512, :3]
        reg[:] = reg * (1 - m[..., None]) + rgb("#7A4E26")[None, None, :] * m[..., None]
    # right middle: two flowers (white, lilac) on see-through cards
    paint_flower(img, 256, 128, 128, rgb("#E6E0EE"), rgb("#FFFFFF"), 0.3)
    paint_flower(img, 384, 128, 128, rgb("#9C84C8"), rgb("#C9B6EC"), 1.1)
    # right: the stems (and the flower stalks)
    paint_band(img, 256, 0, 256, 128, rgb("#46703A"), rgb("#6E9C52"), 30, mottle=0.05, streaks=0.05)
    return shaded_material("potato_own", make_image("potato_pic", img), clip=True)


P_LEAF, P_TUBER = inset((0.0, 0.0, 0.5, 1.0), 0.003), inset((0.5, 0.5, 1.0, 1.0))
P_WHITE, P_LILAC, P_STEM = (0.5, 0.25, 0.75, 0.5), (0.75, 0.25, 1.0, 0.5), inset((0.5, 0.0, 1.0, 0.25))


def potato_bush(sh, rng, z0, n, h_range, out_range, sizes, pairs):
    """Stems from the middle, each with rounded leaflets along it (a compound leaf). Returns their tips."""

    def oval(w):
        return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75

    tips = []
    for i in range(n):
        az = TAU * i / n + rng.uniform(-0.2, 0.2)
        h = rng.uniform(*h_range)
        out = rng.uniform(*out_range)
        D = Vector((math.cos(az), math.sin(az), 0))
        foot = Vector((0, 0, z0 - 0.005))
        tip = foot + D * out + UP * h
        mid = foot + D * out * 0.35 + UP * h * 0.7
        tips.append((tip, az))
        stalk(sh, [foot, mid, tip], [0.007, 0.005, 0.003], 5, P_STEM, lambda s_: 0.75 + 0.25 * s_)
        for j, t in enumerate(pairs):
            at = foot.lerp(mid, min(1, t * 1.6)) if t < 0.6 else mid.lerp(tip, (t - 0.6) / 0.4)
            for side in (-1, 1) if t < 0.9 else (0,):
                a = az + side * 1.2 + rng.uniform(-0.2, 0.2)
                size = sizes[0] if t < 0.9 else sizes[1]
                leaf(sh, a, [(0.0, 0.0), (size * 0.35, size * 0.12), (size * 0.75, size * 0.1), (size, -0.004)],
                     oval(size * 0.62), 2, 4, P_LEAF, leaf_shade(0.6), cup=0.3, flare=0.2, round_tip=0.8,
                     twist=rng.uniform(-0.3, 0.3), phase=i + j, base=tuple(at))
    return tips


def potato(stage="ripe"):
    k.empty_scene()
    rng = random.Random(71)
    soil = Sheet("potato_soil")
    R = 0.15
    surf = mound(soil, R, 0.05, 41, rings=3, sides=14)
    crumbs(soil, 4, R, surf, 9, size=0.011)
    soil.done(soil_material())
    mat = potato_material()

    name = staged("crop_potato", stage)
    sh = Sheet(name)
    z0 = surf(0.0)
    if stage == "ripe":
        # four potatoes bigger than life sitting two thirds out of the soil round the bush's foot, where the slanted view
        # sees them under the leaves
        for d, a, r in ((0.105, 0.5, 0.043), (0.11, 2.1, 0.038), (0.1, 3.7, 0.041), (0.112, 5.2, 0.036)):
            at = (d * math.cos(a), d * math.sin(a), surf(d) - r * 0.3)
            prof = [(r * 0.25, -r * 0.45), (r * 0.9, -r * 0.2), (r, 0.15 * r), (r * 0.75, r * 0.6), (r * 0.3, r * 0.85)]
            lathe_grid(sh, prof, 8, P_TUBER, lambda t: 0.72 + 0.32 * t, at=at,
                       wobble=lambda th, t, a=a, p=rng.uniform(0, TAU): (1.28 + 0.08 * math.sin(2 * th + p) if math.cos(th - a - 1.5) > 0.4 else 1.0 + 0.08 * math.sin(3 * th + p), 0.0),
                       cap_bottom=True, cap_top=True)
        potato_bush(sh, rng, z0, 7, (0.2, 0.27), (0.08, 0.13), (0.058, 0.068), (0.45, 0.7, 0.92))
    elif stage == "bloom":
        tips = potato_bush(sh, rng, z0, 7, (0.2, 0.27), (0.08, 0.13), (0.058, 0.068), (0.45, 0.7, 0.92))
        # clusters of flowers held up above the leaves on bare stalks, white and lilac, facing up and out
        for c, (tip, az) in enumerate(tips[::2] + tips[1:2]):
            D = Vector((math.cos(az), math.sin(az), 0))
            top = tip * 0.55 + Vector((0, 0, tip.z * 0.45 + 0.05))
            stalk(sh, [tip * 0.6 + Vector((0, 0, tip.z * 0.25)), top], [0.0025, 0.002], 4, P_STEM, lambda s_: 0.85)
            for f in range(3):
                fa = az + TAU * f / 3 + 0.4
                F = Vector((math.cos(fa), math.sin(fa), 0))
                at = top + F * 0.022 + UP * (0.004 * f)
                n = (UP * 1.0 + F * 0.35 + D * 0.35).normalized()
                right = n.cross(Vector((1, 0, 0)) if abs(n.x) < 0.9 else Vector((0, 1, 0))).normalized()
                up = n.cross(right)
                card(sh, at, right, up, 0.024, 0.024, P_LILAC if (c + f) % 2 else P_WHITE, shade=(1.0, 1.0))
    else:
        # young: five short leafy stems, no flowers yet
        potato_bush(sh, rng, z0, 5, (0.11, 0.15), (0.05, 0.08), (0.042, 0.05), (0.5, 0.92))
    sh.done(mat)
    k.collide_none()  # (walked over, like flowers: docs/COLLISION.md)
    k.finish(name, opts, budget=1245, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 2. The farm's carrot (no soil: the shared mound goes under it)

def S_(h, f=1.0):
    h = h.lstrip("#")
    return np.array([min(1.0, int(h[i:i + 2], 16) / 255 * f) for i in (0, 2, 4)], np.float32)


def mixc(a, b, t):
    return a + (b - a) * t


def T_(c):
    return tuple(float(x) for x in c)


def paint_frond(c, x0, y0, rng, lean, shade=1.0, clump=False):
    """A carrot frond in a 256 quarter whose bottom-left is (x0, y0) (cove_crops_vine.py's, in the farm's deeper, narrower
    greens): a bare stalk up its lower half and a rounded head of finely cut leaflets on top. clump: a round clump of
    those leaflets seen from any side (the tuft's crossed cards), filling the quarter."""
    s = c.s
    dark, mid, light = S_("#3B7029", shade), S_("#5A9238", shade), S_("#86B455", shade)
    stalkc = S_("#6E9A48", shade)
    cx = x0 + 128
    pts = []
    for i in range(11):
        t = i / 10
        pts.append((cx + lean * 30 * s * t * t, y0 + 4 + t * 236))
    if not clump:
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            c.stroke(xa, ya, xb, yb, 9 * s, 6 * s, T_(stalkc), soft=1.6)

    def at(t):
        f = t * 10
        i = min(int(f), 9)
        a, b = pts[i], pts[i + 1]
        return (a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i))

    def fan(x, y, d, seg, n, layer, u):
        for j in range(n):
            b = d + (j - (n - 1) / 2) * 0.5 + rng.uniform(-0.08, 0.08)
            L = seg * (1 - 0.18 * abs(j - (n - 1) / 2)) * rng.uniform(0.9, 1.1)
            if layer == 0:
                c.leaf(x, y, b, L, L * 0.58, T_(mixc(dark, mid, 0.2 + 0.3 * u)), T_(mixc(dark, mid, 0.55 + 0.4 * u)), vein=False, soft=1.3)
            else:
                c.leaf(x, y, b, L * 0.72, L * 0.44, T_(mixc(mid, light, 0.15 + 0.4 * u)), T_(mixc(mid, light, 0.5 + 0.5 * u)), vein=False, soft=1.3)

    def leaflet(x, y, ang, L, layer, u):
        ca, sa = math.cos(ang), math.sin(ang)
        ex, ey = x + ca * L * 0.62, y + sa * L * 0.62
        if layer == 0:
            c.stroke(x, y, ex, ey, 4.5 * s, 2.5 * s, T_(stalkc), soft=1.4)
        mx, my = x + ca * L * 0.34, y + sa * L * 0.34
        for side in (-1, 1):
            fan(mx, my, ang + side * 0.95, L * 0.3, 3, layer, u)
        fan(ex, ey, ang, L * 0.4, 5, layer, u)

    if clump:
        cx0, cy0 = x0 + 128, y0 + 128
        for layer in (0, 1):
            for ring, (n, L0, u) in enumerate(((8, 92, 0.55), (6, 58, 0.9))):
                turn = rng.uniform(0, TAU)
                for i in range(n):
                    ang = turn + i * TAU / n + rng.uniform(-0.15, 0.15)
                    leaflet(cx0 + math.cos(ang) * 8 * s, cy0 + math.sin(ang) * 8 * s, ang, L0 * s * rng.uniform(0.9, 1.05), layer, u)
        return
    for layer in (0, 1):
        for t, Lf in ((0.5, 74), (0.6, 88), (0.7, 82), (0.8, 62)):
            x, y = at(t)
            for side in (-1, 1):
                ang = math.pi / 2 + side * (1.45 - 0.75 * t) + rng.uniform(-0.1, 0.1)
                L = Lf * s * rng.uniform(0.92, 1.06)
                leaflet(x, y, ang, L, layer, t)
        x, y = at(0.84)
        leaflet(x, y, math.pi / 2 + lean * 0.2, 62 * s, layer, 1.0)


def carrot_material():
    """One picture: two fronds (left), the leaflet clump (bottom right), and top right the root's bands: the ripe orange,
    the young shoulder's pale cream, the crown's green-brown."""
    rng = random.Random(8)
    c = k.Canvas(512)
    paint_frond(c, 0, 0, rng, 0.0, 1.0)
    paint_frond(c, 0, 256, rng, 0.4, 0.92)
    paint_frond(c, 256, 0, rng, 0.0, 1.0, clump=True)
    img = c.img
    # the root: deep orange low down, bright on the shoulder, faint pale rings across it, a soft shine
    paint_band(img, 256, 256, 128, 256, rgb("#D2581A"), rgb("#FFA040"), 13, mottle=0.05, power=0.55)
    yy, xx = np.mgrid[0:256, 0:128].astype(np.float32)
    rings = 0.5 + 0.5 * np.sin(yy / 256 * TAU * 7 + 0.8 * np.sin(xx / 128 * TAU * 2))
    ring = smooth(0.85, 1.0, rings) * smooth(0.95, 0.6, yy / 256) * 0.22
    reg = img[256:512, 256:384, :3]
    reg[:] = reg * (1 - ring[..., None]) + rgb("#FFD9A0")[None, None, :] * ring[..., None]
    paint_shine(img, 256, 256, 128, 256, 0.3, 0.75, 30.0, 0.45, rgb("#FFDDB0"))
    # the young shoulder: pale cream, never orange
    paint_band(img, 384, 256, 64, 256, rgb("#B8AE84"), rgb("#D2C89E"), 14, mottle=0.04)
    # the crown where the tops come out: green-brown
    paint_band(img, 448, 256, 64, 256, rgb("#7A6A30"), rgb("#5E7A2E"), 15, mottle=0.05)
    return shaded_material("farm_carrots_own", make_image("farm_carrots_pic", img), clip=True)


C_FROND = (inset((0.0, 0.0, 0.5, 0.5)), inset((0.0, 0.5, 0.5, 1.0)))
C_CLUMP = inset((0.5, 0.0, 1.0, 0.5))
C_ROOT, C_PALE, C_CROWN = inset((0.5, 0.5, 0.75, 1.0)), inset((0.75, 0.5, 0.875, 1.0)), inset((0.875, 0.5, 1.0, 1.0))
SOIL_LINE = 0.034   # (the shared mound's top round its middle: where the carrot comes out of it)


def carrot(stage="ripe"):
    k.empty_scene()
    rng = random.Random(4)
    mat = carrot_material()
    name = staged("farm_carrots", stage)
    sh = Sheet(name)
    z = SOIL_LINE
    if stage == "ripe":
        # the root bigger than life (about 9 cm across, 6 cm standing out of the soil), widest just above it, tapering
        # away below (hidden in the mound)
        prof = [(0.003, z - 0.065), (0.016, z - 0.045), (0.03, z - 0.02), (0.041, z), (0.046, z + 0.018),
                (0.044, z + 0.034), (0.036, z + 0.048), (0.022, z + 0.057), (0.009, z + 0.061)]
        lathe_grid(sh, prof, 12, C_ROOT, lambda s: 0.7 + 0.36 * s ** 0.8, cap_bottom=True)
        lathe_grid(sh, [(0.011, z + 0.059), (0.006, z + 0.066)], 6, C_CROWN, lambda s: 0.9, cap_top=True)
        top, n, L_range, tilt_range, clump = z + 0.06, 14, (0.225, 0.26), (0.2, 0.48), True
    elif stage == "bloom":
        # (growing: a small pale shoulder peeping out of the soil)
        prof = [(0.006, z - 0.012), (0.015, z + 0.0), (0.016, z + 0.009), (0.012, z + 0.016), (0.005, z + 0.019)]
        lathe_grid(sh, prof, 8, C_PALE, lambda s: 0.78 + 0.14 * s, cap_bottom=True)
        lathe_grid(sh, [(0.006, z + 0.018), (0.004, z + 0.023)], 5, C_CROWN, lambda s: 0.9, cap_top=True)
        top, n, L_range, tilt_range, clump = z + 0.021, 12, (0.17, 0.2), (0.15, 0.4), True
    else:
        # (young: only a green crown at the soil)
        lathe_grid(sh, [(0.007, z - 0.004), (0.006, z + 0.008), (0.003, z + 0.012)], 5, C_CROWN, lambda s: 0.85, cap_top=True)
        top, n, L_range, tilt_range, clump = z + 0.01, 7, (0.11, 0.135), (0.2, 0.45), False

    # the fronds: stems rising almost straight up from the crown in a vase, each a card with a rounded head of leaflets,
    # turned its own way (so no view sees them all edge-on)
    for i in range(n):
        a = i * 2.39996 + rng.uniform(-0.2, 0.2)
        inner = i % 3 == 0
        L = rng.uniform(*L_range) * (1.06 if inner else 1.0)
        t0 = rng.uniform(*tilt_range) * (0.4 if inner else 1.0)
        path = []
        for j in range(4):
            t = j / 3
            tilt = t0 + 0.2 * t * t
            path.append((L * math.sin(tilt) * t + 0.004, L * math.cos(tilt) * t))

        def width(s, L=L):
            return L * (0.08 + 0.56 * min(1.0, s / 0.68) ** 1.1)

        leaf(sh, a, path, width, 2, 3, C_FROND[i % 2], lambda s, a_: (0.66 + 0.34 * min(1.0, s / 0.8)) * (1 - 0.05 * a_),
             cup=0.12, round_tip=0.0, twist=rng.uniform(-0.9, 0.9), base=(0, 0, top))
    if clump:
        # the tuft's middle: crossed cards of the leaflet clump, a full green ball from every side and from above
        ball = Vector((0, 0, top + L_range[0] * 0.62))
        hh = L_range[0] * 0.36
        for yaw in (0.0, TAU / 3, 2 * TAU / 3):
            r = Vector((math.cos(yaw), math.sin(yaw), 0))
            card(sh, ball, r, UP, hh, hh, C_CLUMP, shade=(0.78, 1.0))
        card(sh, ball + UP * hh * 0.4, Vector((1, 0, 0)), Vector((0, 1, 0)), hh * 0.9, hh * 0.9, C_CLUMP, shade=(1.0, 1.0))
    sh.done(mat)
    k.collide_none()  # (walked over, like flowers: docs/COLLISION.md)
    k.finish(name, opts, budget=436, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 3. The spring onions

def onion_material():
    S = 256
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaf along its length (white where it leaves the soil, pale green, then a cool blue-green, fine lines);
    # right: the bulbs (bright white, a hint of green at their necks)
    paint_band(img, 0, 0, 128, 44, rgb("#F6F4EA"), rgb("#E4EEC8"), 33, mottle=0.03, streaks=0.04)
    paint_band(img, 0, 44, 128, 212, rgb("#A9CC92"), rgb("#4A8A60"), 34, mottle=0.06, streaks=0.07, power=0.5)
    paint_band(img, 128, 0, 128, 256, rgb("#FFFFFF"), rgb("#E8F0D4"), 35, mottle=0.03, streaks=0.05, power=1.8)
    paint_shine(img, 128, 0, 128, 256, 0.3, 0.4, 40.0, 0.4, rgb("#FFFFFF"))
    return shaded_material("onion_own", make_image("onion_pic", img))


O_LEAF, O_GREEN, O_BULB = (0.004, 0.003, 0.496, 0.99), (0.004, 50 / 256, 0.496, 0.99), inset((0.5, 0.0, 1.0, 1.0))


def spring_onion(stage="ripe"):
    k.empty_scene()
    rng = random.Random(89)
    soil = Sheet("onion_soil")
    R = 0.14
    surf = mound(soil, R, 0.045, 67, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 13, size=0.01)
    soil.done(soil_material())
    mat = onion_material()

    name = staged("crop_spring_onion", stage)
    sh = Sheet(name)
    ripe = stage == "ripe"
    # three onions a little apart, each a bulb (ripe) and leaves fanning up out of it
    for p, (d, a) in enumerate([(0.05, 0.3), (0.052, 2.4), (0.045, 4.3)]):
        at = Vector((d * math.cos(a), d * math.sin(a), 0))
        z = surf(d)
        if ripe:
            # a fat white bulb bigger than life, standing well out of the soil: the produce
            lathe_grid(sh, [(0.006, z - 0.01), (0.02, z - 0.002), (0.024, z + 0.014), (0.019, z + 0.03), (0.01, z + 0.042), (0.008, z + 0.05)],
                       8, O_BULB, lambda t: 0.8 + 0.22 * t, at=tuple(at), cap_bottom=True)
            leaves, h_range, out_range, r0, foot_z = 5, (0.27, 0.34), (0.04, 0.09), 0.0072, z + 0.045
        elif stage == "bloom":
            leaves, h_range, out_range, r0, foot_z = 4, (0.19, 0.25), (0.03, 0.07), 0.006, z - 0.006
        else:
            leaves, h_range, out_range, r0, foot_z = 3, (0.09, 0.13), (0.015, 0.04), 0.0042, z - 0.004
        for i in range(leaves):
            az = a + TAU * i / leaves + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(az), math.sin(az), 0))
            h = rng.uniform(*h_range) * (1.0 if i else 1.08)
            out = rng.uniform(*out_range)
            foot = at + UP * foot_z
            # (each leaf a smooth curve (a quadratic Bézier): straight up and leaning out; on the grown plant one older
            # leaf of each onion bent over near its top, its tip hanging out and down, away from the clump's middle)
            if ripe and i == 1:
                D = Vector((math.cos(a + 0.25), math.sin(a + 0.25), 0))
                c1, c2, ts = foot + UP * h * 1.05 + D * out * 0.2, foot + UP * h * 0.7 + D * (out + 0.11), (0, 0.2, 0.4, 0.55, 0.7, 0.85, 1)
            else:
                c1, c2, ts = foot + UP * h * 0.6, foot + UP * h + D * out, (0, 0.3, 0.6, 0.85, 1)
            path = [foot * (1 - t) ** 2 + c1 * 2 * t * (1 - t) + c2 * t * t for t in ts]
            radii = [r0 - (r0 - 0.0018) * t ** 1.5 for t in ts]
            stalk(sh, path, radii, 5, O_LEAF if ripe else O_GREEN, lambda s_: 0.72 + 0.28 * min(1.0, s_ * 1.6), cap_top=True)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1179, smooth_angle=70, keep_origin=True)


for st in ("ripe", "leafy", "bloom"):
    potato(st)
    carrot(st)
    spring_onion(st)
