"""The farm's own cabbage (docs/design/GARDEN_FARM_REWORK_PRD.md: stage 2a's benchmark, approved 30 December 2026), copied
from Lantern Cove's (cove_crops_leafy.py, which stays as it is) and made to read at the farm window's size: the outer leaves a
deeper olive-sage, the head paler, a little bigger and the brightest part. A Model Script: see docs/BLENDER.md.

  farm_cabbage        about 0.52 m across and 0.36 m tall; one material, farm_cabbage_own (registry: garden.farm_cabbage).
  farm_cabbage_leafy  young (stage 3a1: PRD R9): a few outer leaves low and open, no head; about 0.36 m across.
  farm_cabbage_bloom  growing: the cupped outer leaves round a small, tight, darker-green head forming (never the ripe
                      head's pale bright colour); about 0.44 m across.
  (the same material and picture for all three)

Build it:  tools\\blender\\make-model.ps1 farm_cabbage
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


def make_image(name, img):
    im = bpy.data.images.new(name, img.shape[1], img.shape[0], alpha=True)
    im.pixels.foreach_set(np.clip(img, 0, 1).ravel())
    im.pack()
    return im


def shaded_material(name, image, clip=False):
    """The picture times the vertex colour "Col" (soft shading), two-sided (single sheets), matte.
    The glTF exporter writes it as a base-colour texture plus COLOR_0."""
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
        # (cut-out edges: alpha rounded to 0 or 1, which the glTF exporter writes as alphaMode MASK)
        rnd = nt.nodes.new("ShaderNodeMath")
        rnd.operation = "ROUND"
        nt.links.new(tex.outputs["Alpha"], rnd.inputs[0])
        nt.links.new(rnd.outputs[0], b.inputs["Alpha"])
        m.surface_render_method = "DITHERED"
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Metallic"].default_value = 0.0
    k._materials[name] = m
    return m


# ---------------------------------------------------------------------------
# Building leaves into one bmesh

class Sheet:
    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.color.new("Col")

    def grid(self, pts, uvs, shades):
        """pts/uvs/shades: rows (along) of columns (across)."""
        rows = [[self.bm.verts.new(p) for p in row] for row in pts]
        for j in range(len(rows) - 1):
            for i in range(len(rows[j]) - 1):
                quad = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
                f = self.bm.faces.new([rows[a][b] for a, b in quad])
                for loop, (a, b) in zip(f.loops, quad):
                    loop[self.uv].uv = uvs[a][b]
                    g = shades[a][b]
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


def wrap_leaf(sheet, az, half, R, H, zc, top_c, top_side, bottom, nu, nv, rect, shade, lift=0.012):
    """A leaf wrapped tight round the head (an ellipsoid R across, H half-height, middle at zc):
    from under it (`bottom`, an angle from the top) up to an arched top edge (top_c at its middle,
    top_side at its sides). Its edges stand off a little, so the overlaps show."""
    pts, uvs, shades = [], [], []
    u0, v0, u1, v1 = rect
    for j in range(nv + 1):
        s = j / nv
        row_p, row_uv, row_c = [], [], []
        for i in range(nu + 1):
            t = -1 + 2 * i / nu
            a = abs(t)
            th_top = top_c + (top_side - top_c) * a ** 1.6
            th = bottom + (th_top - bottom) * s
            ph = az + half * t
            off = 1 + lift * (0.8 * a ** 3 + 0.4 * s ** 3) / R
            p = Vector((R * off * math.sin(th) * math.cos(ph), R * off * math.sin(th) * math.sin(ph), zc + H * off * math.cos(th)))
            row_p.append(p)
            row_uv.append((u0 + (u1 - u0) * (t + 1) / 2, v0 + (v1 - v0) * s))
            g = shade(p.z, s, a)
            row_c.append((g, g, g))
        pts.append(row_p)
        uvs.append(row_uv)
        shades.append(row_c)
    sheet.grid(pts, uvs, shades)


def dome(sheet, R, H, zc, sides, rings, rect, shade, th0=0.0, th1=2.6):
    """The head's hidden core under its wrapping leaves (a smooth ball, closed at the top)."""
    pts, uvs, shades = [], [], []
    u0, v0, u1, v1 = rect
    for j in range(rings + 1):
        th = th1 + (th0 + 0.02 - th1) * j / rings
        row_p, row_uv, row_c = [], [], []
        for i in range(sides + 1):
            ph = TAU * i / sides
            p = Vector((R * math.sin(th) * math.cos(ph), R * math.sin(th) * math.sin(ph), zc + H * math.cos(th)))
            row_p.append(p)
            # (the picture laid over it from the top, so the veins fan out from the crown)
            rr = math.sin(th) / 2
            row_uv.append((u0 + (u1 - u0) * (0.5 + rr * math.cos(ph)), v0 + (v1 - v0) * (0.5 + rr * math.sin(ph))))
            g = shade(p.z, 0.5, 0)
            row_c.append((g, g, g))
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


# ---------------------------------------------------------------------------
# The cabbage

def cabbage(stage="ripe"):
    """stage: "ripe" (farm_cabbage, the approved benchmark), "leafy" (farm_cabbage_leafy) or "bloom" (farm_cabbage_bloom)."""
    k.empty_scene()
    rng = random.Random(11)
    S = 512
    img = np.zeros((S, S, 4), np.float32)
    # left half: an outer leaf (blue-sage, pale veins, waxy rim)
    paint_leaf(img, 0, 0, 256, 512, rgb("#3F6E45"), rgb("#6E9A5C"), rgb("#B9D49E"), rgb("#9CBF80"), 3,
               veins=6, vein_slope=1.1, rib=0.07, rim_w=0.06, vein_w=0.014, mottle=0.07, frill=3, cut=0.1)
    # right top: the head's wrapping leaf (paler sage, fine veins)
    paint_leaf(img, 256, 256, 256, 256, rgb("#B4D88A"), rgb("#DDF0A8"), rgb("#F4FAD8"), rgb("#E8F5C0"), 5,
               veins=5, vein_slope=1.3, rib=0.05, rim_w=0.05, vein_w=0.012, mottle=0.06)
    # right bottom: the core's crown (pale, a few lines fanning out)
    paint_leaf(img, 256, 0, 256, 256, rgb("#D2EAA4"), rgb("#D2EAA4"), rgb("#F0F8D4"), rgb("#E2F0BC"), 7,
               veins=4, vein_slope=0.6, rib=0.03, rim_w=0.0, vein_w=0.01, mottle=0.05)
    mat = shaded_material("farm_cabbage_own", make_image("farm_cabbage_pic", img), clip=True)
    OUTER = (0.0, 0.0, 0.5, 1.0)
    WRAP = (0.5, 0.5, 1.0, 1.0)
    CORE = (0.5, 0.0, 1.0, 0.5)

    if stage != "ripe":
        return cabbage_young(stage, mat, OUTER, rng)
    sh = Sheet("farm_cabbage")
    R, H, ZC = 0.158, 0.145, 0.18

    def head_shade(z, s, a):
        t = min(1.0, max(0.0, (z - 0.04) / 0.27))
        return 0.7 + 0.38 * t * t * (3 - 2 * t)

    dome(sh, R * 0.95, H * 0.95, ZC, 8, 3, CORE, head_shade)
    # the head's wrapping leaves, inner (higher tops) to outer (lower tops, bigger)
    az = rng.uniform(0, TAU)
    for i in range(5):
        az += math.radians(137.5)
        sc = 1.0 + 0.028 * i
        top_c = math.radians(8 + 9 * i)
        wrap_leaf(sh, az, math.radians(78 + 5 * i), R * sc, H * sc, ZC, top_c, top_c + math.radians(62),
                  math.radians(150), 8, 5, WRAP, head_shade, lift=0.004)

    def outer_shade(lo):
        def f(s, a):
            g = lo + (1.0 - lo) * min(1.0, (s / 0.75)) ** 0.8
            return g * (1 - 0.06 * a)
        return f

    # big cupped outer leaves hugging the head, their tops curling outward and down
    n_up = 6
    for i in range(n_up):
        a0 = TAU * i / n_up + rng.uniform(-0.15, 0.15) + 0.3
        rr = rng.uniform(0.95, 1.05)
        path = [(0.03, 0.008), (0.12 * rr, 0.03), (0.19 * rr, 0.085), (0.225 * rr, 0.145 * rr), (0.265 * rr, 0.17 * rr), (0.3 * rr, 0.14 * rr)]
        leaf(sh, a0, path, obovate(0.27), 6, 8, OUTER, outer_shade(0.5), cup=0.3, flare=0.42,
             ruffle=0.01, ruffle_inner=0.002, scallop=0.04, waves=1.5, tip_ruffle=0.006,
             twist=rng.uniform(-0.15, 0.15), phase=i * 1.9)
    # a few low leaves spread on the soil beneath them
    for i in range(3):
        a0 = TAU * i / 3 + 0.9 + rng.uniform(-0.2, 0.2)
        path = [(0.04, 0.005), (0.11, 0.03), (0.18, 0.06), (0.24, 0.065), (0.28, 0.035)]
        leaf(sh, a0, path, obovate(0.25), 6, 4, OUTER, outer_shade(0.45), cup=0.2, flare=0.15,
             ruffle=0.008, ruffle_inner=0.002, scallop=0.04, waves=1.0, tip_ruffle=0.006,
             phase=i * 2.3, tint=(0.95, 0.97, 0.97))
    sh.done(mat)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("farm_cabbage", opts, budget=1200, smooth_angle=80)


def cabbage_young(stage, mat, OUTER, rng):
    """The young looks: the outer leaves' picture only (the head's pale wrap is the ripe one's); its sub-rectangle inside
    the outer leaf's rim (its cut frills) for the forming head, so the head reads a tight darker green."""
    name = "farm_cabbage_" + stage
    sh = Sheet(name)
    HEADPIC = (0.07, 0.12, 0.21, 0.88)

    def outer_shade(lo):
        def f(s, a):
            g = lo + (1.0 - lo) * min(1.0, (s / 0.75)) ** 0.8
            return g * (1 - 0.06 * a)
        return f

    if stage == "bloom":
        # the head forming: small, tight, darker green, its leaves wrapped close (a ball about 15 cm across)
        R, H, ZC = 0.075, 0.068, 0.085

        def head_shade(z, s, a):
            t = min(1.0, max(0.0, (z - 0.02) / 0.14))
            return 0.62 + 0.3 * t * t * (3 - 2 * t)

        dome(sh, R * 0.95, H * 0.95, ZC, 8, 3, HEADPIC, head_shade)
        az = rng.uniform(0, TAU)
        for i in range(4):
            az += math.radians(137.5)
            sc = 1.0 + 0.035 * i
            top_c = math.radians(10 + 11 * i)
            wrap_leaf(sh, az, math.radians(80 + 6 * i), R * sc, H * sc, ZC, top_c, top_c + math.radians(60),
                      math.radians(150), 6, 4, HEADPIC, head_shade, lift=0.003)
        # the cupped outer leaves round it, a little smaller than the ripe one's, standing up more (the head shows)
        n_up, sc = 6, 0.8
        for i in range(n_up):
            a0 = TAU * i / n_up + rng.uniform(-0.15, 0.15) + 0.3
            rr = rng.uniform(0.95, 1.05) * sc
            path = [(0.03, 0.008), (0.12 * rr, 0.03), (0.18 * rr, 0.085), (0.21 * rr, 0.14 * rr), (0.25 * rr, 0.165 * rr),
                    (0.285 * rr, 0.14 * rr)]
            leaf(sh, a0, path, obovate(0.27 * sc), 6, 7, OUTER, outer_shade(0.5), cup=0.3, flare=0.42,
                 ruffle=0.01 * sc, ruffle_inner=0.002, scallop=0.04, waves=1.5, tip_ruffle=0.006,
                 twist=rng.uniform(-0.15, 0.15), phase=i * 1.9)
        for i in range(3):
            a0 = TAU * i / 3 + 0.9 + rng.uniform(-0.2, 0.2)
            path = [(0.04 * sc, 0.005), (0.11 * sc, 0.03), (0.18 * sc, 0.055), (0.24 * sc, 0.06), (0.28 * sc, 0.03)]
            leaf(sh, a0, path, obovate(0.25 * sc), 6, 4, OUTER, outer_shade(0.45), cup=0.2, flare=0.15,
                 ruffle=0.008 * sc, ruffle_inner=0.002, scallop=0.04, waves=1.0, tip_ruffle=0.006,
                 phase=i * 2.3, tint=(0.95, 0.97, 0.97))
    else:
        # young: five outer leaves low and open on little stalks, no head; two small ones standing in the middle
        sc = 0.62
        for i in range(5):
            a0 = TAU * i / 5 + rng.uniform(-0.2, 0.2)
            rr = rng.uniform(0.92, 1.06) * sc
            path = [(0.01, 0.005), (0.08 * rr, 0.04), (0.15 * rr, 0.07 * rr), (0.21 * rr, 0.08 * rr), (0.27 * rr, 0.05 * rr)]
            leaf(sh, a0, path, obovate(0.26 * sc, foot=0.025), 5, 6, OUTER, outer_shade(0.5), cup=0.3, flare=0.3,
                 ruffle=0.008 * sc, ruffle_inner=0.002, scallop=0.04, waves=1.5, tip_ruffle=0.005,
                 twist=rng.uniform(-0.2, 0.2), phase=i * 1.9)
        for i in range(2):
            a0 = TAU * i / 2 + 0.7
            path = [(0.0, 0.005), (0.02, 0.05), (0.045, 0.09), (0.07, 0.11), (0.09, 0.105)]
            leaf(sh, a0, path, obovate(0.1, foot=0.015), 4, 5, OUTER, outer_shade(0.55), cup=0.4, flare=0.15,
                 ruffle=0.004, scallop=0.03, waves=1.2, tip_ruffle=0.003, phase=i * 2.3)
    sh.done(mat)
    k.collide_none()  # (low: walked over like the other young crops, docs/COLLISION.md)
    k.finish(name, opts, budget=1168, smooth_angle=80)


cabbage()
cabbage("leafy")
cabbage("bloom")
