"""The farm's leafy crops, grade 1 (docs/design/GARDEN_FARM_REWORK_PRD.md R9; GARDEN_FARM_REWORK_TASKS.md stage 3a1), each
with its three looks: ripe, young ("_leafy": the leafy plant) and growing ("_bloom": fuller, never the ripe produce's look).
Made like the benchmark's radish (garden_growing.py): every leaf a real curved sheet, one material a crop (a painted picture
times a vertex colour), the same picture for its three looks. A Model Script: see docs/BLENDER.md. Makes:

  crop_cress         a lush, bright little carpet of cress (the leaves are the produce: the brightest fresh green), over
                     forty seedlings close together, about 0.13 m tall, on its own low mound about 0.3 m across.
  crop_cress_leafy   a dozen tiny sprouts dotted over the same mound, about 0.05 m tall (darker green).
  crop_cress_bloom   a medium carpet, darker green, the soil showing between, about 0.09 m tall (the same mound).
  farm_lettuce       the farm's own lettuce (Lantern Cove keeps crop_lettuce, cove_crops_leafy.py): a full round head of
                     frilly leaves, deeper green outside, a bright pale-green frilly heart on top (the brightest part):
                     frilly and open, never the cabbage's smooth tight ball; about 0.6 m across, 0.3 m tall.
  farm_lettuce_leafy a small loose rosette of a few frilly leaves, about 0.3 m across.
  farm_lettuce_bloom a bigger open rosette, its middle leaves standing up, no pale heart yet, about 0.5 m across.

Materials (the game keeps "..._own" colours):
  garden_soil_own   cress's own mound (as garden_growing.py's: dark tilled earth, lighter crumbs)
  cress_own         cress's stems and leaves (a bright leaf for ripe, a darker one for the young looks)
  farm_lettuce_own  the farm lettuce's leaves (outer, middle and the pale heart's)

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision: walked over (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_g1_leaves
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
# Painting: plain sRGB colours straight into the picture (0 to 1) (cove_crops_leafy.py's and garden_growing.py's)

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
               rib=0.05, rim_w=0.07, vein_w=0.012, mottle=0.08, frill=0, crease=None, cut=0.0, crinkle=False):
    """A leaf's surface painted into a rectangle of the picture: u across (0 to 1, the midrib at
    0.5), v along (0 base, 1 tip). The 3D leaf maps its whole outline onto this rectangle, so
    the rim band follows the leaf's real edge."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    a = np.abs(u - 0.5) * 2  # 0 at the midrib, 1 at the edge
    col = base[None, None, :] * (1 - v[..., None] ** 0.8) + tip[None, None, :] * (v[..., None] ** 0.8)
    n = noise((h, w), seed, w * 0.5)
    col = col * (1 - mottle + 2 * mottle * n[..., None])
    # the edge: a lighter, waxy rim. A frilly leaf (cut > 0) has its edge cut out in tight frills
    # (see-through outside them), creases running in from each fold, its crests catching the light.
    alpha = np.ones_like(u)
    if cut > 0:
        # (rounded lobes with narrow notches between them, a little uneven)
        ph = v * math.pi * frill + 0.6 * np.sin(v * 7.3 + seed)
        if crinkle:
            # (fine, uneven ruffles all along the edge: soft waves of mixed sizes, not scallops)
            wv = 0.7 * np.sin(ph * 2) + 0.3 * np.sin(ph * 3.1 + 1.3)
            lobe = 0.5 + 0.5 * wv
        else:
            lobe = np.abs(np.sin(ph)) ** 0.6
        crest = 2 * lobe - 1
        bside = 1 - cut * (1 - lobe) - cut * 0.15
        tph = u * math.pi * max(2, frill * 0.3) + 0.5 * np.sin(u * 5.1 + seed)
        if crinkle:
            twv = 0.7 * np.sin(tph * 2.5) + 0.3 * np.sin(tph * 3.9 + 0.7)
            tlobe = 0.5 + 0.5 * twv
        else:
            tlobe = np.abs(np.sin(tph)) ** 0.45
        btip = 1 - cut * 0.7 * (1 - tlobe) - cut * 0.1
        edge = np.maximum(a / bside, v / btip)
        alpha = np.clip((1 - edge) / 0.012, 0, 1)
        r = smooth(1 - rim_w * 2.2, 1 - rim_w * 0.2, edge) * (0.75 + 0.25 * crest)
        col = col * (1 - r[..., None]) + rim[None, None, :] * r[..., None]
        cr = smooth(0.35, 0.95, -crest) * smooth(0.5, 0.88, a) * smooth(0.05, 0.2, v)
        col = col * (1 - (crease or 0) * cr[..., None])
    else:
        edge = np.maximum(a, smooth(0.0, 1.0, v) ** 6)
        r = smooth(1 - rim_w * 2.2, 1 - rim_w * 0.3, edge)
        col = col * (1 - r[..., None]) + rim[None, None, :] * r[..., None]
    # side veins: curving out and up from the midrib to the edge, fading out near the rim
    t = v * veins - vein_slope * a ** 0.8 * veins * 0.35
    d = np.abs(t - np.round(t)) / veins  # distance in v
    vw = vein_w * (1.3 - 0.8 * a)
    vl = smooth(vw, vw * 0.35, d) * smooth(0.95, 0.6, a) * smooth(0.02, 0.12, a) * smooth(0.98, 0.8, v)
    col = col * (1 - 0.65 * vl[..., None]) + vein[None, None, :] * (0.65 * vl[..., None])
    # the midrib: wide and pale at the base, thin towards the tip
    rw = rib * (1 - 0.75 * v)
    m = smooth(rw, rw * 0.45, a / 2) * smooth(0.97, 0.75, v)
    col = col * (1 - 0.85 * m[..., None]) + vein[None, None, :] * (0.85 * m[..., None])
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


def leaf(sheet, az, path, width, nu, nv, rect, shade, cup=0.3, flare=0.0, ruffle=0.0, ruffle_inner=0.0,
         scallop=0.0, waves=2.5, tip_ruffle=0.0, round_tip=0.6, twist=0.0, phase=0.0, base=(0, 0, 0), tint=(1, 1, 1),
         pucker=0.0):
    """A curved leaf going out from the middle along azimuth `az`.

    path: (r, z) points of its midrib, out from the middle. width(s): its full width at s (0 base,
    1 tip). cup: its edges lift towards its upper side (a cupped leaf), as a share of its width;
    flare: towards the tip the edges turn back the other way (curling outward). ruffle: the edge
    goes up and down in soft waves (`waves` along each side; a frill), in metres; scallop: the
    outline goes in and out with them; tip_ruffle: the end's edge waves too. round_tip: the end
    is drawn back at its sides, so the leaf ends round, not square.
    rect: (u0, v0, u1, v1) of its picture. shade(s, a) -> grey (a: 0 midrib, 1 edge)."""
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
        # a twist turns the across direction a little around the midrib
        tw = twist * s
        Tt = (T * math.cos(tw) + N * math.sin(tw)).normalized()
        Nt = (N * math.cos(tw) - T * math.sin(tw)).normalized()
        ramp = min(1.0, s * 2.2)
        wv = width(s) / 2
        row_p, row_uv, row_c = [], [], []
        for i in range(nu + 1):
            t = -1 + 2 * i / nu
            a = abs(t)
            side = 0.0 if t >= 0 else 1.7
            wave = math.sin(TAU * waves * s + phase + side) * ramp
            w_here = wv * (1 + scallop * wave * a)
            c = cup * (1 - s) ** 0.7 - flare * s ** 1.5
            p = C + Tt * (w_here * t) + Nt * (c * w_here * 2 * a * a)
            # a round end: the sides of the last rows drawn back towards the foot
            p -= G * (round_tip * w_here * a * a * s ** 6)
            amp = ruffle * a ** 2.2 + ruffle_inner * a ** 1.2
            p += Nt * (amp * wave)
            tw_ = tip_ruffle * s ** 5 * math.sin(math.pi * 2.0 * t + phase)
            p += Nt * tw_
            if pucker:
                # (a puckered, bubbly surface: small bumps over the blade)
                p += Nt * (pucker * math.sin(t * 5.3 + phase * 1.7) * math.sin(s * 11.0 + phase) * min(1.0, s * 3))
            row_p.append(p)
            row_uv.append((u0 + (u1 - u0) * (t + 1) / 2, v0 + (v1 - v0) * s))
            g = shade(s, a)
            if ruffle > 0:
                g *= 1 + 0.10 * a * a * wave + (0.06 * s ** 5 * math.sin(math.pi * 2.0 * t + phase) if tip_ruffle else 0)
            row_c.append((min(1, g * tint[0]), min(1, g * tint[1]), min(1, g * tint[2])))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    sheet.grid(pts, uvs, shades)


def obovate(w, foot=0.04, widest=0.65, end=0.7):
    """A leaf's width along it: a narrow foot, widest at `widest`, still `end` of that at the end
    (the end itself is rounded by leaf()'s round_tip)."""
    def f(s):
        rise = math.sin(0.5 * math.pi * min(1.0, s / widest)) ** 0.8
        fall = 1 - (1 - end) * (max(0.0, s - widest) / (1 - widest)) ** 2
        return foot + (w - foot) * rise * fall
    return f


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




# ---------------------------------------------------------------------------
# Cress (garden_growing.py's cress, moved here and given its stages)

def cress(stage="ripe"):
    """stage: "ripe" (crop_cress: the leaves are the produce, a lush bright carpet), "leafy" (crop_cress_leafy: a dozen
    tiny sprouts) or "bloom" (crop_cress_bloom: a medium, darker carpet). The same mound in each."""
    k.empty_scene()
    soil = Sheet("cress_soil")
    R = 0.15
    surf = mound(soil, R, 0.035, 61, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 11, size=0.009)
    soil.done(soil_material())

    S = 256
    img = np.zeros((S, S, 4), np.float32)
    # left: the ripe leaf (the brightest fresh green, a paler rim and midrib); middle: the young leaf (a deeper, duller
    # green); right: the stems (near white at the foot, pale green up)
    paint_leaf(img, 0, 0, 96, 256, rgb("#5DB23A"), rgb("#94DA58"), rgb("#C4EC98"), rgb("#B0E47A"), 31,
               veins=3, vein_slope=0.8, rib=0.08, rim_w=0.06, vein_w=0.02, mottle=0.07)
    paint_leaf(img, 96, 0, 96, 256, rgb("#3C7030"), rgb("#55893E"), rgb("#7FA866"), rgb("#6C9A52"), 33,
               veins=3, vein_slope=0.8, rib=0.08, rim_w=0.06, vein_w=0.02, mottle=0.07)
    paint_band(img, 192, 0, 64, 256, rgb("#E4EAD0"), rgb("#9CC070"), 32, mottle=0.04, streaks=0.04, power=0.7)
    mat = shaded_material("cress_own", make_image("cress_pic", img), clip=True)
    BRIGHT, DARK, STEM = (0.0, 0.0, 0.375, 1.0), (0.375, 0.0, 0.75, 1.0), (0.75, 0.0, 1.0, 1.0)

    name = "crop_cress" + ("" if stage == "ripe" else "_" + stage)
    sh = Sheet(name)
    rng = random.Random(83)

    def round_leaf(w):
        return lambda s_: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.06 + s_ * 0.94)) ** 0.6

    # seedlings over the mound (a sunflower's spiral: evenly spread, never in rows), the middle ones taller.
    # ripe: many, tall, big bright leaves (a dense domed carpet hiding the soil); growing: fewer, lower, smaller, darker;
    # young: a dozen tiny sprouts with the soil all round them
    n, spread, tall, slope, size0, rect, lo = {
        "ripe": (46, 0.125, 0.088, 0.13, 0.05, BRIGHT, 0.74),
        "bloom": (30, 0.11, 0.07, 0.16, 0.03, DARK, 0.7),
        "leafy": (12, 0.105, 0.046, 0.06, 0.02, DARK, 0.75),
    }[stage]
    for i in range(n):
        d = spread * math.sqrt((i + 0.5) / n)
        a = i * 2.39996 + rng.uniform(-0.15, 0.15)
        foot = Vector((d * math.cos(a), d * math.sin(a), surf(d) - 0.004))
        h = (tall - slope * d) * rng.uniform(0.85, 1.1)
        lean = Vector((math.cos(a), math.sin(a), 0)) * (0.12 * d + rng.uniform(0.0, 0.008))
        top = foot + UP * h + lean
        stalk(sh, [foot, top], [0.0024, 0.0018] if stage != "leafy" else [0.0018, 0.0014], 3, STEM, lambda s_: 0.7 + 0.3 * s_)
        # two leaves opening flat from its top, a little cupped
        turn = rng.uniform(0, TAU)
        for side in (0, math.pi):
            size = size0 * rng.uniform(0.88, 1.08)
            leaf(sh, turn + side, [(0.0, 0.0), (size * 0.4, size * 0.12), (size * 0.8, size * 0.1), (size, size * 0.02)],
                 round_leaf(size * 0.85), 1, 3, rect, lambda s_, a_, lo=lo: (lo + (1 - lo) * min(1.0, s_ / 0.6)) * (1 - 0.05 * a_),
                 cup=0.35, flare=0.1, round_tip=0.9, base=tuple(top))
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=993, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# The farm's lettuce (copied from Lantern Cove's crop_lettuce, cove_crops_leafy.py, which stays as it is)

def lettuce(stage="ripe"):
    """stage: "ripe" (farm_lettuce: a full round head, the pale frilly heart on top the brightest part), "leafy"
    (farm_lettuce_leafy: a small loose rosette) or "bloom" (farm_lettuce_bloom: a bigger open rosette, no pale heart)."""
    k.empty_scene()
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: an outer leaf (a deeper green, a pale crinkled rim: a narrow light-to-dark range)
    paint_leaf(img, 0, 0, 256, 512, rgb("#527F34"), rgb("#7BA646"), rgb("#A8C878"), rgb("#A6C872"), 13,
               veins=7, vein_slope=0.8, rib=0.06, rim_w=0.08, vein_w=0.01, mottle=0.09, frill=13, crease=0.3,
               cut=0.08, crinkle=True)
    # right bottom: a middle leaf (a little lighter green, still no paler than the outer's rim)
    paint_leaf(img, 256, 0, 256, 320, rgb("#5E8E3A"), rgb("#88B24E"), rgb("#B0CE80"), rgb("#ACCC7A"), 17,
               veins=5, vein_slope=0.8, rib=0.07, rim_w=0.09, vein_w=0.012, mottle=0.07, frill=9, crease=0.26,
               cut=0.08, crinkle=True)
    # right top: the heart's leaves (bright pale yellow-green: the produce, the brightest part)
    paint_leaf(img, 256, 320, 256, 192, rgb("#BCE070"), rgb("#E8F7A8"), rgb("#F6FCD8"), rgb("#F2FAC4"), 19,
               veins=3, vein_slope=0.8, rib=0.08, rim_w=0.1, vein_w=0.016, mottle=0.05, frill=7, crease=0.16,
               cut=0.08, crinkle=True)
    mat = shaded_material("farm_lettuce_own", make_image("farm_lettuce_pic", img), clip=True)
    OUTER = (0.0, 0.0, 0.5, 1.0)
    INNER = (0.5, 0.0, 1.0, 320 / 512)
    HEART = (0.5, 320 / 512, 1.0, 1.0)

    name = "farm_lettuce" + ("" if stage == "ripe" else "_" + stage)
    sh = Sheet(name)
    rng = random.Random(23)

    def shade(lo):
        def f(s, a):
            return (lo + (1.0 - lo) * min(1.0, s / 0.7) ** 0.7) * (1 - 0.05 * a)
        return f

    def ring(n, sc, hs, path0, w, nu, nv, rect, lo, a_off=0.0, cup=0.38, flare=0.4, ruffle=0.016, waves=3.0,
             tip=0.014, tint=(0.96, 0.98, 0.94), pucker=0.006, twist=0.2):
        for i in range(n):
            a0 = TAU * (i + a_off) / n + rng.uniform(-0.12, 0.12)
            rr = rng.uniform(0.93, 1.05) * sc
            hh = rng.uniform(0.9, 1.08) * hs
            path = [(r * rr, z * hh) for r, z in path0]
            leaf(sh, a0, path, obovate(w * sc, widest=0.68, end=0.85), nu, nv, rect, shade(lo), cup=cup, flare=flare,
                 ruffle=ruffle * sc, ruffle_inner=0.004 * sc, scallop=0.03, waves=waves, tip_ruffle=tip * sc, round_tip=0.6,
                 twist=rng.uniform(-twist, twist), phase=i * 2.1 + a_off, tint=tint, pucker=pucker * sc)

    LOW = [(0.05, 0.008), (0.12, 0.025), (0.19, 0.045), (0.25, 0.06), (0.29, 0.05)]
    RISE = [(0.03, 0.01), (0.11, 0.04), (0.18, 0.1), (0.23, 0.165), (0.265, 0.19), (0.295, 0.15)]
    if stage == "ripe":
        # low leaves on the soil, a ring of outer leaves climbing and rolling over, middle leaves taller, and on top a
        # full frilly heart: pale leaves bunching into a rounded crown (the head is full, its top round and frilly)
        ring(4, 1.0, 1.0, LOW, 0.27, 6, 4, OUTER, 0.6, a_off=0.5, cup=0.25, flare=0.1, ruffle=0.012, waves=2.0,
             tip=0.01, tint=(0.94, 0.96, 0.92), pucker=0.004)
        ring(6, 1.0, 1.0, RISE, 0.32, 6, 6, OUTER, 0.56)
        ring(5, 0.85, 1.0, [(0.02, 0.03), (0.06, 0.1), (0.1, 0.17), (0.15, 0.22), (0.19, 0.235), (0.215, 0.2)], 0.27,
             4, 5, INNER, 0.62, a_off=0.5, cup=0.4, flare=0.38, waves=2.5, tip=0.012, tint=(1, 1, 1), pucker=0.005)
        # the heart: seven pale frilly leaves cupped round the middle in a wide rounded crown, their tops curling in
        # over it, their edges ruffled (bigger than life: the produce)
        ring(7, 1.0, 1.0, [(0.01, 0.05), (0.055, 0.12), (0.1, 0.185), (0.122, 0.235), (0.11, 0.268), (0.075, 0.283)], 0.24,
             4, 5, HEART, 0.82, a_off=0.25, cup=0.42, flare=0.05, ruffle=0.014, waves=2.5, tip=0.012, tint=(1.04, 1.04, 1.0),
             pucker=0.003, twist=0.12)
        # and three small ones folded tight in its middle (the heart full, never a hole)
        ring(3, 1.0, 1.0, [(0.005, 0.1), (0.025, 0.18), (0.045, 0.245), (0.05, 0.275), (0.03, 0.29)], 0.14, 2, 4, HEART, 0.85,
             a_off=0.1, cup=0.5, flare=0.0, ruffle=0.008, waves=2.0, tip=0.008, tint=(1.05, 1.05, 1.0), pucker=0.002)
    elif stage == "bloom":
        # a bigger open rosette: low leaves, outer leaves climbing, middle leaves standing up in it (no heart yet)
        ring(4, 0.82, 0.9, LOW, 0.27, 5, 4, OUTER, 0.58, a_off=0.5, cup=0.25, flare=0.1, ruffle=0.012, waves=2.0,
             tip=0.01, tint=(0.94, 0.96, 0.92), pucker=0.004)
        ring(6, 0.82, 0.85, RISE, 0.3, 5, 6, OUTER, 0.6)
        ring(4, 0.8, 0.9, [(0.015, 0.02), (0.035, 0.08), (0.06, 0.14), (0.09, 0.19), (0.12, 0.215), (0.14, 0.2)], 0.22,
             4, 5, INNER, 0.6, a_off=0.3, cup=0.45, flare=0.2, waves=2.5, tip=0.012, tint=(0.97, 0.98, 0.95), pucker=0.004)
    else:
        # young: a small loose rosette of five frilly leaves held up and out, two little ones in the middle
        ring(5, 0.6, 0.75, [(0.02, 0.01), (0.07, 0.06), (0.12, 0.13), (0.15, 0.18), (0.18, 0.2), (0.22, 0.17)], 0.32, 4, 5,
             OUTER, 0.6, cup=0.42, flare=0.35)
        ring(2, 0.55, 0.7, [(0.01, 0.02), (0.03, 0.09), (0.06, 0.15), (0.09, 0.18), (0.11, 0.17)], 0.22, 4, 4, INNER, 0.6,
             a_off=0.25, cup=0.45, flare=0.15, waves=2.0, tip=0.01, tint=(0.97, 0.98, 0.95), pucker=0.004)
    sh.done(mat)
    k.collide_none()  # (walked over, like the other crops: docs/COLLISION.md)
    k.finish(name, opts, budget=1200, smooth_angle=80)


cress()
cress("leafy")
cress("bloom")
lettuce()
lettuce("leafy")
lettuce("bloom")
