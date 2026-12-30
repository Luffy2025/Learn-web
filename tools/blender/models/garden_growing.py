"""The gardening system's growing plants (docs/design/CORE_GARDEN_PRD.md). A Model Script:
see docs/BLENDER.md. Makes:

  plant_mound    a freshly sown seed spot: the farm's soft mound of tilled soil (about 0.35 m
                 across, 4.5 cm high, farm_kit) with a pressed-in dimple and a little pale wooden
                 seed-marker stick (the farm rework's benchmark, approved 30 December 2026).
  plant_sprout   a sprout on a small mound (about 0.25 m across): a pale stem, two rounded
                 seed leaves (cotyledons) and two tiny first true leaves, about 0.14 m tall.
  crop_radish    a grown radish (the farm rework's benchmark): the root bigger than life, a bright
                 glossy red standing well out of the soil (the brightest part), a tuft of five broad
                 leaves held up so the root shows from the farm's slanted view, about 0.26 m tall,
                 on a small mound.
  plant_tulip    a small clump of four tulips (three warm pink-red, one yellow) with broad
                 blue-green leaves, on a small mound, about 0.3 m tall.
  crop_potato    a potato plant (the Farm, GARDEN_FARM_PRD.md stage 2a): a bushy clump of
                 compound leaves (rounded leaflets), a few white-and-yellow flowers on top, and
                 three golden-brown potatoes showing at the soil, about 0.32 m tall.
  crop_sunflower one tall sunflower: a sturdy hairy stem, big heart-shaped leaves, a golden
                 head (a brown seed disc in two rings of petals) facing a little down and out,
                 about 0.95 m tall (a child looks up at it: SIZES.md).
  crop_pumpkin   a ripe orange pumpkin (ribbed, a green-brown stalk) lying on a mound, its vine
                 trailing out with big lobed leaves and a curly tendril, about 0.45 m across.
  crop_cress     a lush little patch of cress (the Farm, stage 2b): over forty short pale stems
                 close together, each with two bright green leaves opening flat, a soft green carpet
                 about 0.12 m tall, on a low mound about 0.3 m across.
  crop_spring_onion  a clump of three spring onions: hollow blue-green leaves standing up and
                 leaning out (a few tips bent over), white where they come out of the soil, little
                 white bulbs showing, about 0.36 m tall.
  farm_mound     the farm's shared mound (stage 4b: the product owner's "One shared mound"): a low soft heap of the
                 beds' tilled soil (farm_kit), about 0.34 m across and 4 cm high; drawn once for
                 the whole field under every crop (a crop's own mound isn't drawn there: one draw call for all).
  farm_weed      a weed come up beside a crop (the Farm, stage 3b's tricks and the natural weeds): a low rosette
                 of toothed dandelion leaves, three blades of grass and a small yellow flower, about 0.3 m across.
  farm_bug       a ladybird, bigger than life (about 8 cm long): a red shell with black spots, a black head with
                 white eye spots, six legs and two feelers (the farm's bugs).
  crop_strawberry    a strawberry plant: a low clump of leaves in threes (toothed, deeply veined)
                 on arching stalks, two white flowers with yellow middles, and four ripe red
                 berries (yellow seeds, green caps) lying round it, about 0.17 m tall and 0.34 m
                 across.

Made like the cove's crops (cove_crops_leafy.py): every leaf a real curved sheet, each material
a painted picture times a vertex colour (soft shading), its own final colour.

Materials (the game keeps "..._own" colours):
  garden_soil_own   dark tilled earth and lighter crumbs (a crop's own mound: hidden on the farm, its shared one drawn)
  farm_mound_own    the farm's soft tilled soil and the marker's pale wood (farm_kit: the two mounds)
  sprout_leaf_own   the sprout's stem and leaves
  radish_own        the radish's leaves, stalks and red-pink root
  tulip_own         the tulips' leaves, stems and petals
  potato_own        the potato plant's leaves, stems, flowers and tubers
  sunflower_own     the sunflower's leaves, stem, petals and seed disc
  pumpkin_own       the pumpkin's skin, stalk, vine, leaves and tendril
  cress_own         the cress's stems and leaves
  onion_own         the spring onions' leaves and bulbs
  strawberry_own    the strawberry plant's leaves, stalks, flowers and berries
  weed_own          the weed's leaves, grass blades, stalk and flower
  bug_own           the ladybird's shell, head, eye spots, legs and feelers

Origin: the middle of the foot, the soil's level at z = 0 (y = 0 in the game). No collision:
walked over like flowers (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 garden_growing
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
import farm_kit as fk  # noqa: E402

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


# ---------------------------------------------------------------------------
# 1. The seed spot

def seed_mound():
    """The seed's spot (the farm rework's benchmark, approved 30 December 2026): the soft mound of the beds' tilled soil
    (farm_kit), a small dimple, the pale wooden marker pushed in beside it."""
    k.empty_scene()
    mat = shaded_material("farm_mound_own", fk.mound_picture())
    mat.use_backface_culling = True
    sh = Sheet("plant_mound")
    height = fk.soft_mound(sh, 0.175, 0.045, 3, dimple=0.01)
    foot = Vector((0.07, -0.035, height(0.07, -0.035) - 0.01))
    top = foot + Vector((0.012, -0.006, 0.1))
    stalk(sh, [foot, (foot + top) / 2, top], [0.009, 0.009, 0.008], 5, fk.MOUND_WOOD, lambda s: 0.82 + 0.18 * s, cap_top=True)
    sh.done(mat)
    k.collide_none()  # (walked over, like flowers: docs/COLLISION.md)
    k.finish("plant_mound", opts, budget=600, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 1b. The farm's shared mound (stage 4b): low and soft, no dimple, no marker (the rework's benchmark)

def farm_mound():
    k.empty_scene()
    mat = shaded_material("farm_mound_own", fk.mound_picture())
    mat.use_backface_culling = True
    sh = Sheet("farm_mound")
    fk.soft_mound(sh, 0.17, 0.042, 11)
    sh.done(mat)
    k.collide_none()  # (walked over, like the crops: docs/COLLISION.md)
    k.finish("farm_mound", opts, budget=600, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 2. The sprout

def sprout():
    k.empty_scene()
    rng = random.Random(31)
    soil = Sheet("sprout_soil")
    surf = mound(soil, 0.125, 0.035, 12, rings=3, sides=12)
    crumbs(soil, 3, 0.125, surf, 4, size=0.009)
    soil.done(soil_material())

    S = 256
    img = np.zeros((S, S, 4), np.float32)
    # left: a seed leaf (smooth, rounded, fresh light green, a pale midrib)
    paint_leaf(img, 0, 0, 128, 256, rgb("#8CC255"), rgb("#B8E07A"), rgb("#DDF2B0"), rgb("#CFEA98"), 2,
               veins=0, rib=0.05, rim_w=0.06, mottle=0.05)
    # right top: a first true leaf (a little darker, a few veins, a toothed edge)
    paint_leaf(img, 128, 128, 128, 128, rgb("#6FAE45"), rgb("#9CCF63"), rgb("#C9E79C"), rgb("#B5DC82"), 6,
               veins=4, vein_slope=1.0, rib=0.06, rim_w=0.06, vein_w=0.02, mottle=0.06, frill=5, cut=0.12)
    # right bottom: the stem (pale green, a blush of pink at its foot)
    paint_band(img, 128, 0, 128, 128, rgb("#C9A08A"), rgb("#CDE6A2"), 4, mottle=0.04, power=0.6)
    mat = shaded_material("sprout_leaf_own", make_image("sprout_leaf_pic", img), clip=True)
    SEED, TRUE, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)

    sh = Sheet("plant_sprout")
    z0 = surf(0.0) - 0.008
    top = Vector((0.006, 0.004, 0.118))
    path = [Vector((0, 0, z0)), Vector((0.004, -0.002, 0.06)), Vector((0.007, 0.001, 0.098)), top]
    stalk(sh, path, [0.0045, 0.004, 0.0035, 0.003], 5, STEM, lambda s: 0.85 + 0.15 * s)

    def shade(lo):
        return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.6)) * (1 - 0.06 * a)

    def ovate(w):
        return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.15 + s * 0.85) * 0.92) ** 0.7

    az = rng.uniform(0, TAU)
    # the two seed leaves: opposite, held out flat and a little up, cupped
    for i in range(2):
        a = az + math.pi * i
        leaf(sh, a, [(0.0, 0.0), (0.018, 0.012), (0.038, 0.017), (0.056, 0.013)], ovate(0.034), 4, 4, SEED,
             shade(0.8), cup=0.35, round_tip=0.8, base=top, phase=i)
    # the first true leaves: small, standing up between them
    for i in range(2):
        a = az + math.pi / 2 + math.pi * i
        leaf(sh, a, [(0.0, 0.0), (0.006, 0.012), (0.013, 0.024), (0.02, 0.032)], ovate(0.018), 2, 3, TRUE,
             shade(0.75), cup=0.4, round_tip=0.4, base=top + Vector((0, 0, -0.002)))
    sh.done(mat)
    k.collide_none()
    k.finish("plant_sprout", opts, budget=400, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 3. The radish

def radish():
    k.empty_scene()
    rng = random.Random(47)
    soil = Sheet("radish_soil")
    R = 0.13
    surf = mound(soil, R, 0.04, 21, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 6, size=0.01)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaf (mid green, lobed edge, pale midrib and veins, a pink-red stalk end)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4E8A3E"), rgb("#6FA650"), rgb("#A9CC86"), rgb("#8DBE6A"), 9,
               veins=6, vein_slope=1.0, rib=0.07, rim_w=0.05, vein_w=0.014, mottle=0.09, frill=3.5, cut=0.16,
               foot=rgb("#B85A6C"), foot_len=0.3)
    # right top: the root (deep red-pink shoulder, paler down towards the white tail)
    paint_band(img, 256, 256, 256, 256, rgb("#F6E8EA"), rgb("#F03C58"), 13, mottle=0.05, streaks=0.04, power=0.22)
    # (a soft painted shine on the root's sunny shoulder: it reads as round and glossy, not a flat ball)
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    for cu, cv, r, k_ in ((0.8, 0.72, 34.0, 0.55), (0.8, 0.74, 12.0, 0.5)):
        d = np.hypot((xx - cu * 256) / 1.6, yy - cv * 256) / r
        m = np.clip(1 - d, 0, 1) ** 1.5 * k_
        reg = img[256:512, 256:512, :3]
        reg[:] = reg * (1 - m[..., None]) + rgb("#FFD8DC")[None, None, :] * m[..., None]
    # right bottom: the root's crown (where the stalks come out: greenish pink)
    paint_band(img, 256, 0, 256, 256, rgb("#A84A5C"), rgb("#8DA05C"), 2, mottle=0.05)
    mat = shaded_material("radish_own", make_image("radish_pic", img), clip=True)
    LEAF, ROOT, CROWN = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)

    sh = Sheet("crop_radish")
    # the root: round, its widest about at the soil, the red shoulder standing up out of it
    zc = surf(0.0)
    # (bigger than life: about 11 cm across, two thirds of it above the soil, a little thin tail showing)
    prof = [(0.004, zc - 0.03), (0.024, zc - 0.022), (0.044, zc - 0.002), (0.055, zc + 0.026),
            (0.052, zc + 0.05), (0.038, zc + 0.068), (0.016, zc + 0.077), (0.006, zc + 0.079)]
    lathe_grid(sh, prof, 12, ROOT, lambda s: 0.72 + 0.4 * s ** 0.7, cap_bottom=True)
    lathe_grid(sh, [(0.009, zc + 0.078), (0.005, zc + 0.086)], 6, CROWN, lambda s: 0.85, cap_top=True)
    stalk(sh, [Vector((0.006, 0.0, zc + 0.05)), Vector((0.05, 0.02, zc + 0.012)), Vector((0.075, 0.03, zc + 0.004))],
          [0.0035, 0.002, 0.001], 4, ROOT, lambda s: 0.9)

    def shade(lo):
        return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.75) ** 0.8) * (1 - 0.06 * a)

    def width(w):
        # a narrow stalk for the first third, then a long oval blade, round at its end
        def f(s):
            if s < 0.3:
                return 0.01
            t = (s - 0.3) / 0.7
            return 0.01 + (w - 0.01) * math.sin(math.pi * min(1.0, 0.1 + t * 0.95) * 0.88) ** 0.8
        return f

    base = Vector((0, 0, zc + 0.082))
    n = 5
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.25, 0.25)
        rr = rng.uniform(0.85, 1.1)
        hh = rng.uniform(0.85, 1.05)
        path = [(0.004, 0.0), (0.014 * rr, 0.05 * hh), (0.034 * rr, 0.1 * hh), (0.062 * rr, 0.145 * hh),
                (0.095 * rr, 0.168 * hh), (0.125 * rr, 0.16 * hh)]
        leaf(sh, a, path, width(0.095 * rng.uniform(0.9, 1.1)), 4, 7, LEAF, shade(0.62), cup=0.25, flare=0.3,
             ruffle=0.004, waves=2.0, twist=rng.uniform(-0.3, 0.3), phase=i * 1.7, base=base)
    # two young leaves in the middle, standing up
    for i in range(2):
        a = rng.uniform(0, TAU)
        path = [(0.0, 0.0), (0.006, 0.05), (0.018, 0.1), (0.034, 0.135), (0.046, 0.145)]
        leaf(sh, a, path, width(0.06), 2, 5, LEAF, shade(0.6), cup=0.35, flare=0.1, base=base,
             tint=(1.0, 1.04, 0.98))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_radish", opts, budget=900, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 4. The tulips

def tulips():
    k.empty_scene()
    rng = random.Random(59)
    soil = Sheet("tulip_soil")
    R = 0.12
    surf = mound(soil, R, 0.035, 33, rings=3, sides=12)
    crumbs(soil, 2, R, surf, 7, size=0.009)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a broad leaf (blue-green with a waxy bloom, fine parallel veins, a paler edge)
    paint_leaf(img, 0, 0, 256, 512, rgb("#5E8C78"), rgb("#8DB5A0"), rgb("#B4D2BF"), rgb("#A9CBB5"), 15,
               veins=10, vein_slope=0.15, rib=0.05, rim_w=0.05, vein_w=0.008, mottle=0.06)
    # right: the petals, pink-red (top) and yellow (middle), a green-yellow foot; the stem
    paint_band(img, 256, 320, 256, 192, rgb("#B8344A"), rgb("#F07B8C"), 21, mottle=0.07, streaks=0.1, power=0.7)
    paint_band(img, 256, 128, 256, 192, rgb("#D9A63A"), rgb("#F8E07A"), 22, mottle=0.06, streaks=0.08, power=0.7)
    paint_band(img, 256, 0, 256, 128, rgb("#557F4E"), rgb("#86AE73"), 23, mottle=0.05, streaks=0.05)
    mat = shaded_material("tulip_own", make_image("tulip_pic", img), clip=True)
    LEAF = (0.0, 0.0, 0.5, 1.0)
    PINK, YELLOW, STEM = (0.5, 0.625, 1.0, 1.0), (0.5, 0.25, 1.0, 0.625), (0.5, 0.0, 1.0, 0.25)

    sh = Sheet("plant_tulip")
    z0 = surf(0.0) - 0.01
    flowers = [((0.0, 0.0), 0.29, PINK), ((0.035, 0.03), 0.25, PINK), ((-0.04, 0.02), 0.265, YELLOW),
               ((0.01, -0.042), 0.235, PINK)]
    for (fx, fy), h, petals in flowers:
        lean = Vector((fx, fy, 0)) * 0.35
        foot = Vector((fx * 0.5, fy * 0.5, z0))
        top = Vector((fx, fy, h - 0.05)) + lean
        mid = foot.lerp(top, 0.5) + lean * 0.3
        stalk(sh, [foot, mid, top], [0.0045, 0.004, 0.0038], 5, STEM, lambda s: 0.75 + 0.25 * s)
        # the cup: six petals' worth of rounded lobes round its rim, closed at the bottom
        cup_h = 0.052
        phase = rng.uniform(0, TAU)

        def wob(th, s, phase=phase):
            lobe = abs(math.cos(3 * (th + phase)))
            return (1 + 0.06 * s * (1 - lobe), cup_h * 0.18 * s ** 3 * (lobe - 0.6))

        prof = [(0.006, 0.0), (0.019, 0.01), (0.024, 0.026), (0.022, 0.042), (0.017, cup_h)]
        lathe_grid(sh, prof, 12, petals, lambda s: 0.68 + 0.32 * s, at=top - Vector((0, 0, 0.002)), wobble=wob,
                   cap_bottom=True)
    # broad strap leaves from the foot, arching out, their ends drooping a little
    n = 5
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.2, 0.2)
        rr = rng.uniform(0.85, 1.1)
        hh = rng.uniform(0.8, 1.05)
        path = [(0.008, 0.0), (0.03 * rr, 0.05 * hh), (0.065 * rr, 0.1 * hh), (0.1 * rr, 0.125 * hh),
                (0.13 * rr, 0.115 * hh)]

        def width(s, w=0.055 * rng.uniform(0.9, 1.1)):
            return 0.012 + (w - 0.012) * math.sin(math.pi * min(1.0, 0.25 + s * 0.8)) ** 0.6

        leaf(sh, a, path, width, 2, 6, LEAF, lambda s, a_: (0.6 + 0.4 * min(1.0, s / 0.7)) * (1 - 0.05 * a_),
             cup=0.45, flare=0.15, round_tip=0.9, twist=rng.uniform(-0.4, 0.4), base=(0, 0, z0))
    sh.done(mat)
    k.collide_none()
    k.finish("plant_tulip", opts, budget=900, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 5. The potato plant (the Farm)

def potato():
    k.empty_scene()
    rng = random.Random(71)
    soil = Sheet("potato_soil")
    R = 0.15
    surf = mound(soil, R, 0.05, 41, rings=3, sides=14)
    crumbs(soil, 4, R, surf, 9, size=0.011)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaflet (deep green, crinkly veins, a paler rim)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3F7A35"), rgb("#6EA84E"), rgb("#A9CF86"), rgb("#8ABF68"), 25,
               veins=6, vein_slope=0.9, rib=0.06, rim_w=0.05, vein_w=0.014, mottle=0.1)
    # right top: a tuber's skin (golden brown, mottled, darker eyes as speckles)
    paint_band(img, 256, 256, 256, 256, rgb("#9C6B3A"), rgb("#D8A86A"), 27, mottle=0.12, power=0.8)
    # right middle: the flowers (white petals, a yellow middle); right bottom: the stems
    paint_band(img, 256, 128, 256, 128, rgb("#F6F2E8"), rgb("#FFFFFF"), 28, mottle=0.03)
    paint_band(img, 256, 64, 256, 64, rgb("#E9B92E"), rgb("#F6D85A"), 29, mottle=0.04)
    paint_band(img, 256, 0, 256, 64, rgb("#4C7B3A"), rgb("#7FAE5C"), 30, mottle=0.05, streaks=0.05)
    mat = shaded_material("potato_own", make_image("potato_pic", img), clip=True)
    LEAF, TUBER = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    PETAL, MIDDLE, STEM = (0.5, 0.25, 1.0, 0.5), (0.5, 0.125, 1.0, 0.25), (0.5, 0.0, 1.0, 0.125)

    sh = Sheet("crop_potato")
    z0 = surf(0.0)
    # three potatoes at the soil, half showing, lumpy
    for i, (d, a, r) in enumerate([(0.07, 0.4, 0.033), (0.085, 2.6, 0.028), (0.06, 4.4, 0.03)]):
        at = (d * math.cos(a), d * math.sin(a), surf(d) - r * 0.55)
        prof = [(r * 0.2, -r * 0.5), (r * 0.85, -r * 0.3), (r, 0.05 * r), (r * 0.8, r * 0.45), (r * 0.25, r * 0.6)]
        lathe_grid(sh, prof, 9, TUBER, lambda t: 0.7 + 0.3 * t, at=at,
                   wobble=lambda th, t, p=rng.uniform(0, TAU): (1.25 + 0.1 * math.sin(2 * th + p) if math.cos(th - a) > 0.5 else 1.0 + 0.1 * math.sin(3 * th + p), 0.0),
                   cap_bottom=True, cap_top=True)

    def shade(lo):
        return lambda s, a_: (lo + (1 - lo) * min(1.0, s / 0.7)) * (1 - 0.06 * a_)

    def oval(w):
        return lambda s: 0.003 + (w - 0.003) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95)) ** 0.75

    # stems from the middle, each with a few rounded leaflets along it (a compound leaf)
    n = 7
    tips = []
    for i in range(n):
        az = TAU * i / n + rng.uniform(-0.2, 0.2)
        h = rng.uniform(0.2, 0.3)
        out = rng.uniform(0.09, 0.15)
        D = Vector((math.cos(az), math.sin(az), 0))
        foot = Vector((0, 0, z0 - 0.005))
        tip = foot + D * out + UP * h
        mid = foot + D * out * 0.35 + UP * h * 0.7
        tips.append(tip)
        stalk(sh, [foot, mid, tip], [0.007, 0.005, 0.003], 5, STEM, lambda s_: 0.75 + 0.25 * s_)
        for j, t in enumerate((0.45, 0.7, 0.92)):
            at = foot.lerp(mid, min(1, t * 1.6)) if t < 0.6 else mid.lerp(tip, (t - 0.6) / 0.4)
            for side in (-1, 1) if t < 0.9 else (0,):
                a = az + side * 1.2 + rng.uniform(-0.2, 0.2)
                size = 0.05 if t < 0.9 else 0.06
                leaf(sh, a, [(0.0, 0.0), (size * 0.35, size * 0.12), (size * 0.75, size * 0.1), (size, -0.004)],
                     oval(size * 0.62), 2, 4, LEAF, shade(0.6), cup=0.3, flare=0.2, round_tip=0.8,
                     twist=rng.uniform(-0.3, 0.3), phase=i + j, base=tuple(at))
    # a few small flowers at the stems' tips: five petals round a yellow middle
    for i in (0, 3, 5):
        a = rng.uniform(0, TAU)
        c = tips[i] + Vector((0, 0, 0.012))
        for pi_ in range(5):
            pa = TAU * pi_ / 5 + a
            leaf(sh, pa, [(0.0, 0.0), (0.008, 0.002), (0.016, 0.0)], lambda s_: 0.004 + 0.009 * math.sin(math.pi * s_), 1, 2,
                 PETAL, lambda s_, a_: 0.95, cup=0.1, round_tip=1.0, base=tuple(c))
        lathe_grid(sh, [(0.004, -0.002), (0.003, 0.006)], 5, MIDDLE, lambda t: 1.0, at=tuple(c), cap_top=True)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_potato", opts, budget=1800, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 6. The sunflower (the Farm)

def sunflower():
    k.empty_scene()
    rng = random.Random(83)
    soil = Sheet("sunflower_soil")
    R = 0.13
    surf = mound(soil, R, 0.04, 53, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 11, size=0.01)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a big leaf (mid green, rough, strong veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#4A7F2E"), rgb("#79AC4A"), rgb("#B4D58A"), rgb("#97C26A"), 35,
               veins=7, vein_slope=1.1, rib=0.07, rim_w=0.05, vein_w=0.016, mottle=0.1, frill=6, cut=0.05)
    # right top: a petal (golden yellow, a warmer foot); right middle: the seed disc (dark brown, a ring of
    # paler seeds); right bottom: the stem (green, a little hairy)
    paint_band(img, 256, 320, 256, 192, rgb("#E89A1C"), rgb("#FFD23F"), 37, mottle=0.06, streaks=0.12, power=0.7)
    paint_band(img, 256, 128, 256, 192, rgb("#3A2414"), rgb("#7A4E26"), 38, mottle=0.18, power=1.4)
    paint_band(img, 256, 0, 256, 128, rgb("#4E7A32"), rgb("#86B05A"), 39, mottle=0.06, streaks=0.08)
    mat = shaded_material("sunflower_own", make_image("sunflower_pic", img), clip=True)
    LEAF, PETAL, DISC, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.625, 1.0, 1.0), (0.5, 0.25, 1.0, 0.625), (0.5, 0.0, 1.0, 0.25)

    sh = Sheet("crop_sunflower")
    z0 = surf(0.0) - 0.01
    H = 0.84
    lean = Vector((0.06, 0.02, 0))
    # (the stem ends just behind the head (the head faces the front, -y): it doesn't poke through the seed disc)
    path = [Vector((0, 0, z0)), Vector((0.005, 0.002, 0.3)), Vector((0.02, 0.008, 0.6)), Vector((-0.004, 0.022, H - 0.008)) + lean]
    stalk(sh, path, [0.016, 0.014, 0.012, 0.01], 7, STEM, lambda s_: 0.7 + 0.3 * s_)

    def heart(w):
        return lambda s: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.6 * (1.15 - 0.3 * s)

    # big leaves up the stem, alternating, drooping a little at their tips
    for i, (zf, size) in enumerate([(0.18, 0.22), (0.32, 0.21), (0.47, 0.19), (0.6, 0.16), (0.72, 0.13)]):
        at = Vector((0.02 * zf, 0.008 * zf, z0 + (H - z0) * zf))
        a = i * 2.4 + rng.uniform(-0.3, 0.3)
        leaf(sh, a, [(0.0, 0.0), (size * 0.12, size * 0.1), (size * 0.5, size * 0.12), (size * 0.85, size * 0.0),
                     (size, -size * 0.12)], heart(size * 0.75), 4, 6, LEAF,
             lambda s_, a_: (0.55 + 0.45 * min(1.0, s_ / 0.6)) * (1 - 0.06 * a_), cup=0.2, flare=0.25,
             ruffle=0.004, round_tip=0.5, twist=rng.uniform(-0.3, 0.3), phase=i, base=tuple(at))
    # the head: faces out and a little up; a seed disc and two rings of petals
    head = Vector((0, 0, H)) + lean
    face = Vector((0.2, -0.92, 0.25)).normalized()  # (towards the front, a little up: seen from above, as World's camera and the farm's pictures see it)
    side = face.cross(UP).normalized()
    up2 = side.cross(face).normalized()
    disc_r = 0.075
    rows = []
    disc_uv = []
    disc_sh = []
    for j, (rr, dz) in enumerate([(0.001, 0.012), (disc_r * 0.5, 0.01), (disc_r, 0.0), (disc_r * 1.06, -0.012)]):
        row, ruv, rsh = [], [], []
        for i in range(17):
            th = TAU * (i % 16) / 16
            p = head + face * dz + (side * math.cos(th) + up2 * math.sin(th)) * rr
            row.append(p)
            ruv.append((0.51 + 0.47 * i / 16, 0.26 + 0.355 * j / 3))  # (inside its patch: at u = 1 the picture wraps to the leaf's green)
            rsh.append((0.85 - 0.1 * j,) * 3)
        rows.append(row)
        disc_uv.append(ruv)
        disc_sh.append(rsh)
    sh.grid(rows, disc_uv, disc_sh)
    # two rings of petals, flat in the head's plane, curling a little back (made as small sheets, not leaf())
    u0, v0, u1, v1 = PETAL
    for ring, (n, length, width, back) in enumerate([(14, 0.072, 0.03, 0.012), (14, 0.064, 0.026, 0.022)]):
        for i in range(n):
            th = TAU * (i + 0.5 * ring) / n + rng.uniform(-0.05, 0.05)
            out = side * math.cos(th) + up2 * math.sin(th)
            across = face.cross(out).normalized()
            base = head + out * disc_r * 0.92 - face * (0.003 + 0.004 * ring)
            pts, uvs, shades = [], [], []
            for j, (t, w) in enumerate([(0.0, 0.45), (0.45, 1.0), (0.85, 0.75), (1.0, 0.15)]):
                c = base + out * (length * t) - face * (back * t * t)
                pts.append([c - across * (width * w / 2), c, c + across * (width * w / 2)])
                uvs.append([(u0, v0 + (v1 - v0) * t), ((u0 + u1) / 2, v0 + (v1 - v0) * t), (u1, v0 + (v1 - v0) * t)])
                g = 0.8 + 0.2 * t
                shades.append([(g * 0.92,) * 3, (g,) * 3, (g * 0.92,) * 3])
            sh.grid(pts, uvs, shades)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_sunflower", opts, budget=2200, smooth_angle=80, keep_origin=True)


# ---------------------------------------------------------------------------
# 7. The pumpkin (the Farm)

def pumpkin():
    k.empty_scene()
    rng = random.Random(97)
    soil = Sheet("pumpkin_soil")
    R = 0.17
    surf = mound(soil, R, 0.035, 61, rings=3, sides=16)
    crumbs(soil, 4, R, surf, 13, size=0.011)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a big lobed leaf (deep green, pale veins)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3D6E2C"), rgb("#6B9C46"), rgb("#B5D39A"), rgb("#83B263"), 45,
               veins=5, vein_slope=1.2, rib=0.07, rim_w=0.05, vein_w=0.018, mottle=0.1, frill=5, cut=0.14)
    # right top: the skin (warm orange, deeper in the grooves (the shading does that), soft streaks)
    paint_band(img, 256, 256, 256, 256, rgb("#D9661A"), rgb("#F59A3A"), 47, mottle=0.08, streaks=0.18, power=0.9)
    # right bottom: the stalk and vine (green-brown)
    paint_band(img, 256, 0, 256, 256, rgb("#6B5A2E"), rgb("#7E9A48"), 48, mottle=0.08, streaks=0.1)
    mat = shaded_material("pumpkin_own", make_image("pumpkin_pic", img), clip=True)
    LEAF, SKIN, VINE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0), (0.5, 0.0, 1.0, 0.5)

    sh = Sheet("crop_pumpkin")
    z0 = surf(0.0)
    c = Vector((0.0, 0.0, z0 - 0.02))
    r, h = 0.13, 0.19

    # ribbed: eight soft ribs, the grooves darker (the vertex shading)
    def ribs(th, s):
        return (1 - 0.08 * abs(math.sin(4 * th)) ** 3, 0.0)

    prof = [(0.02, 0.0), (0.09, 0.012), (0.122, 0.045), (r, 0.095), (0.12, 0.145), (0.085, 0.178), (0.02, h)]
    pts, uvs, shades = [], [], []
    for j, (pr, pz) in enumerate(prof):
        s = j / (len(prof) - 1)
        row_p, row_uv, row_c = [], [], []
        for i in range(25):
            th = TAU * (i % 24) / 24
            f, _ = ribs(th, s)
            row_p.append(c + Vector((pr * f * math.cos(th), pr * f * math.sin(th), pz)))
            row_uv.append((0.5 + 0.5 * i / 24, 0.5 + 0.5 * s))
            groove = abs(math.sin(4 * th)) ** 3
            g = (0.62 + 0.38 * math.sin(math.pi * s) ** 0.6) * (1 - 0.18 * groove)
            row_c.append((g, g, g))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    rows = sh.grid(pts, uvs, shades)
    sh.cap(rows[-1][:-1], uvs[-1][:-1], shades[-1][:-1])
    # the stalk: short, thick, a little bent
    top = c + Vector((0, 0, h - 0.008))
    stalk(sh, [top, top + Vector((0.008, 0.004, 0.03)), top + Vector((0.022, 0.006, 0.05))], [0.014, 0.011, 0.009], 6,
          VINE, lambda s_: 0.7 + 0.3 * s_, cap_top=True)
    # the vine: from under the pumpkin, trailing out across the mound, with big leaves
    vine = [Vector((-0.06, 0.04, z0 + 0.005)), Vector((-0.14, 0.09, surf(0.16) + 0.005)), Vector((-0.2, 0.17, 0.008)),
            Vector((-0.17, 0.26, 0.006))]
    stalk(sh, vine, [0.009, 0.008, 0.007, 0.005], 5, VINE, lambda s_: 0.65 + 0.35 * s_)

    def lobed(w):
        return lambda s: 0.006 + (w - 0.006) * math.sin(math.pi * min(1.0, 0.04 + s * 0.96)) ** 0.55

    spots = [(vine[1], 2.2, 0.19), (vine[2], 1.4, 0.17), (Vector((0.1, 0.06, z0 * 0.5)), 0.5, 0.2),
             (Vector((-0.08, -0.06, z0 * 0.6)), 3.9, 0.18), (Vector((0.07, -0.09, z0 * 0.6)), 5.2, 0.16)]
    for i, (at, a, size) in enumerate(spots):
        foot = Vector(at) + Vector((0, 0, 0.004))
        leaf(sh, a, [(0.0, 0.0), (size * 0.15, size * 0.35), (size * 0.5, size * 0.42), (size * 0.85, size * 0.3),
                     (size, size * 0.22)], lobed(size * 0.95), 4, 6, LEAF,
             lambda s_, a_: (0.55 + 0.45 * min(1.0, s_ / 0.5)) * (1 - 0.07 * a_), cup=0.3, flare=0.2,
             ruffle=0.005, round_tip=0.4, twist=rng.uniform(-0.4, 0.4), phase=i * 1.3, base=tuple(foot))
    # a curly tendril
    curl = [vine[2] + Vector((0.02 * math.cos(t * 5), 0.02 * math.sin(t * 5), 0.015 + 0.03 * t)) for t in
            [i / 8 for i in range(9)]]
    stalk(sh, curl, [0.0025] * len(curl), 4, VINE, lambda s_: 0.8)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_pumpkin", opts, budget=2200, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# 8. Cress, spring onions and strawberries (the Farm, stage 2b)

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


def cress():
    k.empty_scene()
    rng = random.Random(83)
    soil = Sheet("cress_soil")
    R = 0.15
    surf = mound(soil, R, 0.035, 61, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 11, size=0.009)
    soil.done(soil_material())

    S = 256
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaf (bright fresh green, a paler rim and midrib); right: the stems (near white at the foot, pale green up)
    paint_leaf(img, 0, 0, 128, 256, rgb("#4E9A34"), rgb("#7CC24C"), rgb("#B7E08E"), rgb("#98D06A"), 31,
               veins=3, vein_slope=0.8, rib=0.08, rim_w=0.06, vein_w=0.02, mottle=0.08)
    paint_band(img, 128, 0, 128, 256, rgb("#EEF2DC"), rgb("#A9D07C"), 32, mottle=0.04, streaks=0.04, power=0.7)
    mat = shaded_material("cress_own", make_image("cress_pic", img), clip=True)
    LEAF, STEM = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)

    sh = Sheet("crop_cress")

    def round_leaf(w):
        return lambda s_: 0.002 + (w - 0.002) * math.sin(math.pi * min(1.0, 0.06 + s_ * 0.94)) ** 0.6

    # seedlings close together over the mound (a sunflower's spiral: evenly spread, never in rows), the middle ones taller
    n = 46
    for i in range(n):
        d = 0.12 * math.sqrt((i + 0.5) / n)
        a = i * 2.39996 + rng.uniform(-0.15, 0.15)
        foot = Vector((d * math.cos(a), d * math.sin(a), surf(d) - 0.004))
        h = (0.085 - 0.15 * d) * rng.uniform(0.85, 1.1)
        lean = Vector((math.cos(a), math.sin(a), 0)) * (0.12 * d + rng.uniform(0.0, 0.008))
        top = foot + UP * h + lean
        stalk(sh, [foot, top], [0.0024, 0.0018], 3, STEM, lambda s_: 0.7 + 0.3 * s_)
        # two leaves opening flat from its top, a little cupped: together they make a soft green carpet
        turn = rng.uniform(0, TAU)
        for side in (0, math.pi):
            size = rng.uniform(0.03, 0.038)
            leaf(sh, turn + side, [(0.0, 0.0), (size * 0.4, size * 0.12), (size * 0.8, size * 0.1), (size, size * 0.02)],
                 round_leaf(size * 0.85), 1, 3, LEAF, lambda s_, a_: (0.7 + 0.3 * min(1.0, s_ / 0.6)) * (1 - 0.05 * a_),
                 cup=0.35, flare=0.1, round_tip=0.9, base=tuple(top))
    sh.done(mat)
    k.collide_none()
    k.finish("crop_cress", opts, budget=1200, smooth_angle=80, keep_origin=True)


def spring_onion():
    k.empty_scene()
    rng = random.Random(89)
    soil = Sheet("onion_soil")
    R = 0.14
    surf = mound(soil, R, 0.045, 67, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 13, size=0.01)
    soil.done(soil_material())

    S = 256
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaf along its length (white where it leaves the soil, pale green, then a fresh blue-green, fine lines
    # along it); right: the bulbs (white, a hint of green at their necks)
    paint_band(img, 0, 0, 128, 40, rgb("#F4F2E4"), rgb("#DDEBC2"), 33, mottle=0.03, streaks=0.04)
    paint_band(img, 0, 40, 128, 216, rgb("#C9E0A2"), rgb("#4F8F4A"), 34, mottle=0.06, streaks=0.07, power=0.45)
    paint_band(img, 128, 0, 128, 256, rgb("#F7F4EA"), rgb("#E2EDCC"), 35, mottle=0.04, streaks=0.05, power=1.4)
    mat = shaded_material("onion_own", make_image("onion_pic", img))
    LEAF, BULB = (0.0, 0.0, 0.5, 1.0), (0.5, 0.0, 1.0, 1.0)

    sh = Sheet("crop_spring_onion")
    # three onions a little apart, each a small white bulb and four or five leaves fanning up out of it
    for p, (d, a) in enumerate([(0.035, 0.3), (0.04, 2.4), (0.03, 4.3)]):
        at = Vector((d * math.cos(a), d * math.sin(a), 0))
        z = surf(d)
        lathe_grid(sh, [(0.004, z - 0.012), (0.014, z - 0.004), (0.016, z + 0.008), (0.011, z + 0.022), (0.008, z + 0.034)],
                   7, BULB, lambda t: 0.75 + 0.25 * t, at=tuple(at), cap_bottom=True)
        leaves = rng.choice((5, 6))
        for i in range(leaves):
            az = a + TAU * i / leaves + rng.uniform(-0.3, 0.3)
            D = Vector((math.cos(az), math.sin(az), 0))
            h = rng.uniform(0.26, 0.34) * (1.0 if i else 1.08)
            out = rng.uniform(0.03, 0.08)
            foot = at + UP * (z + 0.02)
            # (each leaf a smooth curve (a quadratic Bézier): straight up and leaning out; an older one now and then bent
            # over near its top, its tip hanging out and down)
            if rng.random() < 0.3 and i > 0:
                c1, c2, ts = foot + UP * h * 1.05 + D * out * 0.2, foot + UP * h * 0.7 + D * (out + 0.13), (0, 0.2, 0.4, 0.55, 0.7, 0.85, 1)
            else:
                c1, c2, ts = foot + UP * h * 0.6, foot + UP * h + D * out, (0, 0.25, 0.5, 0.75, 1)
            path = [foot * (1 - t) ** 2 + c1 * 2 * t * (1 - t) + c2 * t * t for t in ts]
            radii = [0.0066 - 0.0046 * t ** 1.5 for t in ts]
            stalk(sh, path, radii, 5, LEAF, lambda s_: 0.72 + 0.28 * min(1.0, s_ * 1.6), cap_top=True)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_spring_onion", opts, budget=1200, smooth_angle=70, keep_origin=True)


def strawberry():
    k.empty_scene()
    rng = random.Random(97)
    soil = Sheet("strawberry_soil")
    R = 0.15
    surf = mound(soil, R, 0.04, 71, rings=3, sides=14)
    crumbs(soil, 3, R, surf, 17, size=0.01)
    soil.done(soil_material())

    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a leaflet (deep green, toothed all round, deeply veined)
    paint_leaf(img, 0, 0, 256, 512, rgb("#367530"), rgb("#56984A"), rgb("#86BC6A"), rgb("#6CAA55"), 37,
               veins=8, vein_slope=1.1, rib=0.05, rim_w=0.04, vein_w=0.012, mottle=0.09, frill=10, cut=0.07)
    # right top: a berry's skin (deep red, its tip a little lighter), its seeds little yellow dots in staggered rows
    paint_band(img, 256, 256, 256, 256, rgb("#E2413A"), rgb("#B8141F"), 38, mottle=0.06, power=0.8)
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    rows, cols = 9, 10
    fy = yy / 256 * rows
    fx = xx / 256 * cols + 0.5 * (np.floor(fy) % 2)
    dot = np.hypot(fx - np.floor(fx) - 0.5, fy - np.floor(fy) - 0.5)
    seed = np.clip((0.16 - dot) / 0.05, 0, 1)[..., None]
    region = img[256:512, 256:512, :3]
    img[256:512, 256:512, :3] = region * (1 - seed) + rgb("#F0CF5E")[None, None, :] * seed
    # right middle: the flowers (white petals, a yellow middle); right bottom: the stalks (green, faintly reddish at the foot)
    paint_band(img, 256, 128, 256, 128, rgb("#F4F0E6"), rgb("#FFFFFF"), 39, mottle=0.03)
    paint_band(img, 256, 64, 256, 64, rgb("#E3B52C"), rgb("#F4D452"), 40, mottle=0.05)
    paint_band(img, 256, 0, 256, 64, rgb("#7A6A3A"), rgb("#6E9E4C"), 41, mottle=0.05, streaks=0.06)
    mat = shaded_material("strawberry_own", make_image("strawberry_pic", img), clip=True)
    LEAF, BERRY = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    PETAL, MIDDLE, STEM = (0.5, 0.25, 1.0, 0.5), (0.5, 0.125, 1.0, 0.25), (0.5, 0.0, 1.0, 0.125)

    sh = Sheet("crop_strawberry")
    z0 = surf(0.0)

    def shade(lo):
        return lambda s_, a_: (lo + (1 - lo) * min(1.0, s_ / 0.7)) * (1 - 0.06 * a_)

    def oval(w):
        return lambda s_: 0.004 + (w - 0.004) * math.sin(math.pi * min(1.0, 0.1 + s_ * 0.92)) ** 0.7

    # leaves: arching stalks from the crown, each ending in three leaflets (the middle one straight on, two to its sides)
    n = 7
    for i in range(n):
        az = TAU * i / n + rng.uniform(-0.25, 0.25)
        D = Vector((math.cos(az), math.sin(az), 0))
        h = rng.uniform(0.11, 0.15)
        out = rng.uniform(0.07, 0.11)
        foot = Vector((0, 0, z0 - 0.004))
        tip = foot + D * out + UP * h
        mid = foot + D * out * 0.3 + UP * h * 0.75
        stalk(sh, [foot, mid, tip], [0.0035, 0.003, 0.0025], 4, STEM, lambda s_: 0.75 + 0.25 * s_)
        for side, spread in ((0, 0.0), (-1, 0.95), (1, 0.95)):
            size = rng.uniform(0.05, 0.06) * (1.0 if side == 0 else 0.9)
            leaf(sh, az + side * spread, [(0.0, 0.0), (size * 0.35, size * 0.08), (size * 0.75, size * 0.04), (size, -0.006)],
                 oval(size * 0.7), 2, 4, LEAF, shade(0.58), cup=0.28, flare=0.15, round_tip=0.7, ruffle=0.002,
                 twist=rng.uniform(-0.25, 0.25), phase=i * 1.3 + side, base=tuple(tip))
    # two flowers on thin stalks above the leaves: five round white petals round a yellow middle
    for a in (1.2, 4.0):
        D = Vector((math.cos(a), math.sin(a), 0))
        foot = Vector((0, 0, z0 - 0.004))
        top = foot + D * 0.06 + UP * 0.16
        stalk(sh, [foot, foot + D * 0.02 + UP * 0.1, top], [0.0022, 0.002, 0.0018], 3, STEM, lambda s_: 0.8 + 0.2 * s_)
        c = top + Vector((0, 0, 0.004))
        for pi_ in range(5):
            pa = TAU * pi_ / 5 + a
            leaf(sh, pa, [(0.0, 0.0), (0.009, 0.002), (0.018, 0.0)], lambda s_: 0.005 + 0.011 * math.sin(math.pi * min(1.0, 0.15 + s_)),
                 1, 2, PETAL, lambda s_, a_: 0.96, cup=0.12, round_tip=1.0, base=tuple(c))
        lathe_grid(sh, [(0.005, -0.002), (0.004, 0.005)], 6, MIDDLE, lambda t: 1.0, at=tuple(c), cap_top=True)
    # four ripe berries lying round it on the soil (their tips out), each on a thin stalk from the crown, a green cap on top
    prof = [(0.001, 0.0), (0.008, 0.006), (0.015, 0.016), (0.019, 0.028), (0.018, 0.037), (0.011, 0.043)]
    for i, (d, a, size) in enumerate([(0.1, 0.7, 1.0), (0.11, 2.3, 0.9), (0.095, 3.6, 1.05), (0.12, 5.3, 0.85)]):
        D = Vector((math.cos(a), math.sin(a), 0))
        ground = Vector((d * math.cos(a), d * math.sin(a), surf(d)))
        lie = 1.2  # (tipped over: its tip pointing out and a little down)
        axis = Vector((-math.sin(a), math.cos(a), 0))
        p = [(r * size, z * size) for r, z in prof]
        tip_at = ground + D * 0.022 * size + UP * 0.016 * size
        turn = lathe_tilted(sh, p, 8, BERRY, lambda t: 0.72 + 0.28 * t, tip_at, -axis, lie)
        top = tip_at + turn @ Vector((0, 0, 0.043 * size))
        # its stalk from the crown, arching over to the berry's cap
        foot = Vector((0, 0, z0 - 0.004))
        # (a smooth arch: up out of the crown, over, and down to the cap)
        c1 = foot + D * d * 0.45 + UP * 0.15
        arch = [foot * (1 - t) ** 2 + c1 * 2 * t * (1 - t) + top * t * t for t in (0, 0.2, 0.4, 0.6, 0.8, 1)]
        stalk(sh, arch, [0.0022, 0.0021, 0.002, 0.0019, 0.0017, 0.0016], 3, STEM, lambda s_: 0.8 + 0.2 * s_)
        # the cap: small pointed green sepals spread across its shoulder (square to the berry's own axis, as it lies),
        # their tips bending down over it
        up = (turn @ Vector((0, 0, 1))).normalized()
        e1 = up.cross(UP if abs(up.z) < 0.95 else Vector((1, 0, 0))).normalized()
        e2 = up.cross(e1)
        for si in range(5):
            sa = TAU * si / 5 + rng.uniform(-0.2, 0.2)
            out_ = e1 * math.cos(sa) + e2 * math.sin(sa)
            side_ = up.cross(out_)
            sz = 0.017 * size
            pts, uvs, shades = [], [], []
            for j, t in enumerate((0.0, 0.5, 1.0)):
                c = top + up * (0.0015 - 0.006 * t * t) + out_ * (sz * t)
                w = 0.0035 * (1 - t) + 0.0006
                pts.append([c - side_ * w, c + side_ * w])
                uvs.append([(0.2, 0.05 + 0.4 * t), (0.3, 0.05 + 0.4 * t)])
                g = 0.7 + 0.25 * t
                shades.append([(g, g, g), (g, g, g)])
            sh.grid(pts, uvs, shades)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_strawberry", opts, budget=1700, smooth_angle=70, keep_origin=True)


# ---------------------------------------------------------------------------
# The farm's weeds and bugs (GARDEN_FARM_PRD.md: a problem shows as a picture on the crop, not words)

def weed():
    """farm_weed: a weed come up beside a crop: a low rosette of toothed dandelion leaves, three
    blades of grass and a small yellow flower on a stalk, about 0.3 m across and 0.17 m tall
    (bigger than life: it reads in the farm window beside a crop)."""
    k.empty_scene()
    rng = random.Random(61)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left: a toothed leaf (deep weedy green, a pale yellow-green midrib)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3C6A27"), rgb("#6E9E3A"), rgb("#B7CC6A"), rgb("#7EA748"), 31,
               veins=6, vein_slope=0.6, rib=0.08, rim_w=0.05, vein_w=0.012, mottle=0.12, frill=6.0, cut=0.32)
    # right top: the grass blades; right bottom: the flower's petals (yellow) and its stalk (green)
    paint_band(img, 256, 256, 256, 256, rgb("#4E7A2C"), rgb("#9BBF4E"), 41, mottle=0.08, streaks=0.1)
    paint_band(img, 256, 0, 128, 256, rgb("#E8A800"), rgb("#FFE45C"), 7, mottle=0.08, streaks=0.2)
    paint_band(img, 384, 0, 128, 256, rgb("#5C8A34"), rgb("#86B04A"), 9, mottle=0.05)
    mat = shaded_material("weed_own", make_image("weed_pic", img), clip=True)
    LEAF, BLADE = (0.0, 0.0, 0.5, 1.0), (0.5, 0.5, 1.0, 1.0)
    PETAL, STEM = (0.5, 0.0, 0.75, 0.5), (0.75, 0.0, 1.0, 0.5)

    def shade(lo):
        return lambda s, a: (lo + (1 - lo) * min(1.0, s / 0.7) ** 0.8) * (1 - 0.08 * a)

    def width(w):
        return lambda s: 0.008 + (w - 0.008) * math.sin(math.pi * min(1.0, 0.08 + s * 0.95) * 0.9) ** 0.9

    sh = Sheet("farm_weed")
    base = Vector((0, 0, 0.004))
    n = 7
    for i in range(n):
        a = TAU * i / n + rng.uniform(-0.2, 0.2)
        rr = rng.uniform(0.85, 1.15)
        path = [(0.0, 0.0), (0.035 * rr, 0.025), (0.08 * rr, 0.04), (0.12 * rr, 0.045), (0.15 * rr, 0.032)]
        leaf(sh, a, path, width(0.06 * rng.uniform(0.9, 1.1)), 4, 6, LEAF, shade(0.5), cup=0.2, flare=0.2,
             ruffle=0.004, waves=3.0, twist=rng.uniform(-0.3, 0.3), phase=i * 1.3, base=base)
    # three blades of grass standing up among them
    for i in range(3):
        a = rng.uniform(0, TAU)
        foot = base + Vector((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), 0))
        path = [(0.0, 0.0), (0.012, 0.06), (0.03, 0.12), (0.055, 0.16)]
        leaf(sh, a, path, lambda s: 0.014 * (1 - s) + 0.002, 1, 5, BLADE, shade(0.55), cup=0.3, round_tip=0.0,
             base=foot)
    # the flower: a stalk and a round yellow head of short petals
    top = Vector((0.025, 0.012, 0.15))
    stalk(sh, [base, base + Vector((0.01, 0.005, 0.07)), top], [0.0045, 0.004, 0.0035], 5, STEM,
          lambda s: 0.8 + 0.2 * s)
    for ring_, (count, reach, lift) in enumerate(((16, 0.026, 0.004), (11, 0.017, 0.010))):
        for i in range(count):
            a = TAU * i / count + ring_ * 0.3
            path = [(0.0, 0.0), (reach * 0.4, lift * 0.6), (reach * 0.8, lift), (reach, lift * 0.7)]
            leaf(sh, a, path, lambda s: 0.01 * math.sin(math.pi * min(1.0, 0.15 + s * 0.9)), 1, 3, PETAL,
                 lambda s, a2: 0.85 + 0.15 * s, cup=0.3, round_tip=0.6, base=top)
    sh.done(mat)
    k.collide_none()  # (walked over, like flowers: docs/COLLISION.md)
    k.finish("farm_weed", opts, budget=1400, smooth_angle=80, keep_origin=True)


def bug():
    """farm_bug: a ladybird, bigger than life (about 8 cm long, so it reads on a crop): a round
    glossy red shell with black spots and a black line down its back, a black head with two white
    spots, six little legs and two feelers. Its foot is its belly's middle; it faces +x."""
    k.empty_scene()
    S = 256
    img = np.zeros((S, S, 4), np.float32)
    # left (u 0 to 0.75): the shell, u round it (0: its front), v up it: red, darker low, a soft
    # shine high on one side, black spots, a black line down the middle of its back
    W = 192
    yy, xx = np.mgrid[0:S, 0:W].astype(np.float32)
    u = (xx + 0.5) / W
    v = (yy + 0.5) / S
    red, deep, shine = rgb("#E0352B"), rgb("#9E1E18"), rgb("#FF9A84")
    col = deep[None, None, :] * (1 - v[..., None] ** 0.6) + red[None, None, :] * (v[..., None] ** 0.6)
    gl = np.exp(-(((u - 0.62) / 0.09) ** 2 + ((v - 0.72) / 0.12) ** 2))
    col = col * (1 - 0.55 * gl[..., None]) + shine[None, None, :] * (0.55 * gl[..., None])
    black = rgb("#1E1A1C")
    spot = np.zeros_like(u)
    for su, sv, r in ((0.15, 0.5, 0.07), (0.35, 0.5, 0.07), (0.65, 0.5, 0.07), (0.85, 0.5, 0.07),
                      (0.25, 0.78, 0.065), (0.75, 0.78, 0.065), (0.5, 0.62, 0.06)):
        d = np.hypot((u - su) / r, (v - sv) / (r * 1.5))
        spot = np.maximum(spot, smooth(1.0, 0.8, d))
    line = smooth(0.016, 0.008, np.minimum(np.abs(u - 0.5), np.minimum(np.abs(u), np.abs(u - 1.0)))) * smooth(0.45, 0.55, v)
    spot = np.maximum(spot, line)
    col = col * (1 - spot[..., None]) + black[None, None, :] * spot[..., None]
    img[:, :W, :3] = np.clip(col, 0, 1)
    img[:, :W, 3] = 1.0
    # right: black (the head, the legs, the feelers) and a white patch (its eye spots)
    paint_band(img, 192, 64, 64, 192, rgb("#151214"), rgb("#2A2528"), 3, mottle=0.05)
    paint_band(img, 192, 0, 64, 64, rgb("#F4F1EA"), rgb("#FFFFFF"), 5, mottle=0.02)
    mat = shaded_material("bug_own", make_image("bug_pic", img))
    SHELL, BLACK, WHITE = (0.0, 0.0, 0.75, 1.0), (0.76, 0.27, 0.99, 0.99), (0.77, 0.02, 0.98, 0.23)

    sh = Sheet("farm_bug")
    # the shell: a dome, a little longer than wide (front to back along x)
    prof = [(0.0, 0.006), (0.024, 0.008), (0.033, 0.016), (0.034, 0.026), (0.029, 0.036), (0.018, 0.043), (0.0, 0.046)]
    lathe_grid(sh, prof, 18, SHELL, lambda s: 0.62 + 0.38 * s,
               wobble=lambda th, s: (1 + 0.14 * math.cos(2 * th), 0.0), cap_bottom=True)
    # the head: a small black dome at the front, two white eye spots on it
    head = (0.04, 0.0, 0.012)
    lathe_grid(sh, [(0.0, -0.006), (0.012, -0.004), (0.014, 0.004), (0.01, 0.01), (0.0, 0.012)], 10, BLACK,
               lambda s: 0.7 + 0.3 * s, at=head, cap_bottom=True)
    for side in (-1, 1):
        lathe_grid(sh, [(0.0, -0.003), (0.0032, -0.0015), (0.0035, 0.001), (0.0022, 0.003), (0.0, 0.0035)], 6, WHITE,
                   lambda s: 0.95, at=(0.05, side * 0.006, 0.017), cap_bottom=True)
    # six legs, out and down from under the shell; two feelers forward and up from the head
    for x in (0.018, 0.0, -0.018):
        for side in (-1, 1):
            foot = Vector((x + 0.006, side * 0.046, -0.002))
            knee = Vector((x + 0.003, side * 0.04, 0.008))
            hip = Vector((x, side * 0.024, 0.008))
            stalk(sh, [hip, knee, foot], [0.0028, 0.0025, 0.002], 4, BLACK, lambda s: 0.8)
    for side in (-1, 1):
        stalk(sh, [Vector((0.05, side * 0.004, 0.02)), Vector((0.06, side * 0.012, 0.03)), Vector((0.066, side * 0.02, 0.038))],
              [0.0016, 0.0014, 0.0012], 4, BLACK, lambda s: 0.8, cap_top=True)
    sh.done(mat)
    k.collide_none()
    k.finish("farm_bug", opts, budget=1400, smooth_angle=60, keep_origin=True)



seed_mound()
farm_mound()
sprout()
radish()
tulips()
potato()
sunflower()
pumpkin()
cress()
spring_onion()
strawberry()
weed()
bug()
