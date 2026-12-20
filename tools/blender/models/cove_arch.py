"""Lantern Cove's rose arch and rustic fence (section 05, the garden:
docs/design/lantern-cove/section-05/05A-garden.png). A Model Script: see docs/BLENDER.md. Makes:

  garden_rose_arch     a chunky wooden garden arch you walk through (along Y): two square
                       posts each side, each pair bent over the top in one curved timber,
                       rungs across the top and rails up the sides; a climbing rose up both
                       sides and over the top, much heavier on the left (-X) side. A clear
                       opening 2.5 m wide and 2.4 m high inside.
  garden_fence_rustic  one 2 m section of post-and-rail fence along X, about 0.95 m high:
                       chunky square posts with bevelled caps at both ends (neighbouring
                       sections share a post) and two thick rails set into them.

Materials (each with its final colours; the game keeps them):
  wood_cove_rustic   warm honey wood, a painted grain picture with two tones (posts / rails)
                     and a strip for the rose's green-brown canes
  rose_leaves_own    painted rose-leaf sprays on cards (own colours, never tinted)
  rose_blooms_own    painted pink roses and buds on cards (own colours)

The foliage cards are lit as the surface of the rose's soft mass round the timber, not each
card on its own (custom normals), so the climbing rose shades as one leafy body.

Build them:  tools\\blender\\make-model.ps1 cove_arch
"""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
PREVIEWS = os.path.abspath(opts.preview) if opts.preview else None


def lin(hex_colour, light=1.0):
    """#RRGGBB -> 0..1 (r, g, b) for painting, made lighter or darker. (The pictures are
    sRGB: what's painted is what shows, so these are the hex colours as they are.)"""
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return (min(1.0, r * light), min(1.0, g * light), min(1.0, b * light))


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


# =============================================================================================
# The wood picture: 512 x 512, grain running up the picture (v, along a timber), tiling top to
# bottom. Three strips across: tone A (posts and the arch), tone B (rails and rungs, a little
# darker and more weathered), and a narrow green-brown strip for the rose canes.

WOOD_PX = 512
TONE_A = (0.0, 0.47)
TONE_B = (0.47, 0.94)
CANE = (0.945, 0.995)
PX_PER_M = 380.0      # across a timber (u); along it one picture a metre (512 px/m)
V_TILE = 1.0


def _wood_strip(width, base, dark, light, seed):
    """One strip of painted wood, `width` pixels wide, the full height; tiles top to bottom."""
    rng = random.Random(seed)
    S = WOOD_PX
    c = k.Canvas(S)
    b, d, l = np.array(lin(base)), np.array(lin(dark)), np.array(lin(light))
    c.img[:, :width, :3] = b
    c.img[:, :width, 3] = 1.0

    def wavy(x0, w, col, periods, amp, phase, soft=1.6, steps=32):
        # (x a wave with whole periods over the height: it meets itself top and bottom)
        for i in range(steps):
            y0, y1 = S * i / steps, S * (i + 1) / steps
            xa = x0 + amp * math.sin(TAU * periods * i / steps + phase)
            xb = x0 + amp * math.sin(TAU * periods * (i + 1) / steps + phase)
            ww = w * (0.8 + 0.2 * math.sin(TAU * 2 * i / steps + phase * 2))
            c.stroke(xa, y0 - 1.5, xb, y1 + 1.5, ww, ww, tuple(col), soft=soft)

    def vwrapped(fn):
        for dy in (-S, 0, S):
            fn(dy)

    # broad soft tonal bands
    for _ in range(7):
        x = rng.uniform(0, width)
        col = b * rng.uniform(0.9, 1.1)
        wavy(x, rng.uniform(18, 40), col, rng.choice((1, 2)), rng.uniform(3, 9), rng.uniform(0, TAU), soft=10)
    # long grain lines, dark, and pale streaks between them
    for _ in range(int(width / 9)):
        x = rng.uniform(-4, width + 4)
        t = rng.uniform(0.2, 0.5)
        wavy(x, rng.uniform(1.2, 2.6), b + (d - b) * t, rng.choice((1, 2, 3)), rng.uniform(2, 7), rng.uniform(0, TAU), soft=1.6)
    for _ in range(int(width / 16)):
        x = rng.uniform(0, width)
        wavy(x, rng.uniform(2.5, 6), b + (l - b) * rng.uniform(0.4, 0.8), rng.choice((1, 2)), rng.uniform(2, 6), rng.uniform(0, TAU), soft=2.5)
    # knots, the grain bending round them
    for _ in range(1 if width > 100 else 0):
        x, y = rng.uniform(width * 0.2, width * 0.8), rng.uniform(40, S - 40)
        rx, ry = rng.uniform(4, 6), rng.uniform(7, 11)

        def knot(dy, x=x, y=y, rx=rx, ry=ry):
            c.oval(x, y + dy, rx + 6, ry + 14, tuple(b + (d - b) * 0.3), soft=5.0)
            c.oval(x, y + dy, rx + 3, ry + 8, tuple(b * 1.03), soft=3.0)
            c.oval(x, y + dy, rx, ry, tuple(b + (d - b) * 0.75), soft=2.5)

        vwrapped(knot)
    # weathered checks: short dark splits along the grain
    for _ in range(int(width / 30)):
        x, y = rng.uniform(0, width), rng.uniform(0, S)
        L = rng.uniform(25, 80)
        col = tuple(b + (d - b) * rng.uniform(0.6, 0.85))
        vwrapped(lambda dy, x=x, y=y, L=L, col=col: c.stroke(x, y + dy, x + rng.uniform(-2, 2), y + dy + L, 1.8, 0.6, col, soft=1.2))
    return c.img[:, :width].copy()


def paint_wood():
    S = WOOD_PX
    img = np.zeros((S, S, 4), np.float32)
    for (u0, u1), base, dark, light, seed in (
        (TONE_A, "#BE8A55", "#94653C", "#D9AA72", 3),
        (TONE_B, "#AF7C4B", "#855A35", "#C99A66", 5),
    ):
        x0, x1 = int(round(u0 * S)), int(round(u1 * S))
        img[:, x0:x1] = _wood_strip(x1 - x0, base, dark, light, seed)
    # the canes: olive brown with faint streaks
    x0 = int(round(TONE_B[1] * S))
    img[:, x0:] = _wood_strip(S - x0, "#6E6A38", "#4C4A26", "#8C8A4C", 9)
    c = k.Canvas(S)
    c.img = img
    if PREVIEWS:
        _save(c, "cove_arch_tex_wood")
    return c.image("cove_rustic_wood")


def _save(canvas, name):
    """Save a painted picture beside the previews (to look at it on its own)."""
    img = bpy.data.images.new(name + "_dbg", canvas.size, canvas.size, alpha=True)
    img.pixels.foreach_set(np.clip(canvas.img, 0, 1).ravel())
    img.filepath_raw = os.path.join(PREVIEWS, name + ".png")
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def wood_material():
    m = k.picture_material("wood_cove_rustic", paint_wood(), cutout=False, rough=0.78, two_sided=False)
    return m


# =============================================================================================
# Timber: a chamfered rectangle swept along a path, with uv for the wood picture

def sweep(path, hw, hd, mat, side, strip=TONE_A, scales=None, chamfer=0.25, caps=(True, True), section=None, name="timber"):
    """A timber along `path` (points), hw wide along `side` and hd the other way (half sizes),
    its corners chamfered. scales: one per point (a taper to a bevelled cap).
    section: 2D points instead of the chamfered rectangle (a round cane).
    u round the timber at PX_PER_M in `strip` of the wood picture; v along it."""
    import bmesh

    if section is None:
        c = chamfer * min(hw, hd)
        section = [(hw, hd - c), (hw - c, hd), (-hw + c, hd), (-hw, hd - c), (-hw, -hd + c), (-hw + c, -hd), (hw - c, -hd), (hw, -hd + c)]
    n_sec = len(section)
    per = [0.0]
    for i in range(n_sec):
        (x0, y0), (x1, y1) = section[i], section[(i + 1) % n_sec]
        per.append(per[-1] + math.hypot(x1 - x0, y1 - y0))
    u_span = per[-1] * PX_PER_M / WOOD_PX
    u_room = strip[1] - strip[0]
    u_span = min(u_span, u_room)
    u0 = strip[0] + (u_room - u_span) * 0.5
    us = [u0 + u_span * p / per[-1] for p in per]

    pts = [Vector(p) for p in path]
    n = len(pts)
    scales = scales or [1.0] * n
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings, vs = [], []
    along = 0.0
    sv = Vector(side).normalized()
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = (sv - t * sv.dot(t)).normalized()
        b = t.cross(a)
        if i:
            along += (pts[i] - pts[i - 1]).length
        vs.append(along / V_TILE)
        s = scales[i]
        rings.append([bm.verts.new(p + a * x * s + b * y * s) for x, y in section])
    for i in range(n - 1):
        lo, hi = rings[i], rings[i + 1]
        for j in range(n_sec):
            j2 = (j + 1) % n_sec
            f = bm.faces.new((lo[j], lo[j2], hi[j2], hi[j]))
            for loop, uv in zip(f.loops, ((us[j], vs[i]), (us[j + 1], vs[i]), (us[j + 1], vs[i + 1]), (us[j], vs[i + 1]))):
                loop[uv_layer].uv = uv
    for end, ring in ((0, rings[0]), (1, rings[-1])):
        if not caps[end]:
            continue
        f = bm.faces.new(ring)
        # (the end grain: a little square of the picture)
        for loop, (x, y) in zip(f.loops, section):
            loop[uv_layer].uv = (u0 + u_span * 0.5 + x * PX_PER_M / WOOD_PX, vs[-1 if end else 0] + y * 1.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def post(x, y, height, hw, mat, cap=0.07, cap_scale=0.42, foot=-0.06, strip=TONE_A, chamfer=0.16):
    """A square post from `foot` up to `height`, its top bevelled to a low point."""
    path = [(x, y, foot), (x, y, height - cap), (x, y, height - cap * 0.35), (x, y, height)]
    return sweep(path, hw, hw, mat, side=(1, 0, 0), strip=strip, scales=[1.0, 1.0, 0.8, cap_scale], chamfer=chamfer)


def peg(at, axis, r, length, mat):
    """A round wooden peg through a joint, its ends just showing."""
    a = Vector(at)
    ax = Vector(axis).normalized()
    sec = [(r * math.cos(TAU * i / 8), r * math.sin(TAU * i / 8)) for i in range(8)]
    side = (0, 0, 1) if abs(ax.z) < 0.9 else (1, 0, 0)
    return sweep([a - ax * length / 2, a + ax * length / 2], 0, 0, mat, side=side, strip=TONE_B, section=sec, name="peg")


def rail(a, b, hw, hd, mat, side, end_bevel=0.0, strip=TONE_B, sag=0.0, steps=1):
    """A straight timber from a to b (hw across `side`, hd the other way); optionally its ends
    bevelled (a short taper) and a slight sag in the middle."""
    a, b = Vector(a), Vector(b)
    d = (b - a)
    L = d.length
    t = d.normalized()
    pts, sc = [], []
    if end_bevel:
        pts.append(a)
        sc.append(0.72)
        a = a + t * end_bevel
        b2 = b - t * end_bevel
    else:
        b2 = b
    for i in range(steps + 1):
        f = i / steps
        p = a + (b2 - a) * f
        p.z -= sag * math.sin(math.pi * f)
        pts.append(p)
        sc.append(1.0)
    if end_bevel:
        pts.append(b)
        sc.append(0.72)
    return sweep(pts, hw, hd, mat, side=side, strip=strip, scales=sc)


# =============================================================================================
# Cards: quads with a cell of a 2 x 2 picture, lit as part of a soft mass (custom normals)

class Cards:
    def __init__(self, mat, name):
        self.mat, self.name = mat, name
        self.verts, self.faces, self.uvs, self.normals = [], [], [], []

    def add(self, centre, facing, up, w, h, cell, normal_at, base=0.5):
        """A card facing `facing`, `up` its up, centred on `centre` (base: how far down from the
        centre its pivot is, 0.5 = middle). cell (i, j) of the 2 x 2 picture.
        normal_at(point) -> the soft normal there."""
        n = Vector(facing).normalized()
        u = Vector(up)
        u = (u - n * u.dot(n))
        if u.length < 1e-5:
            u = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
            u = (u - n * u.dot(n))
        u.normalize()
        r = u.cross(n)
        c = Vector(centre)
        bl = c - r * w / 2 - u * h * base
        br = c + r * w / 2 - u * h * base
        tr = c + r * w / 2 + u * h * (1 - base)
        tl = c - r * w / 2 + u * h * (1 - base)
        i0 = len(self.verts)
        ci, cj = cell
        u0, v0 = ci * 0.5 + 0.004, cj * 0.5 + 0.004
        u1, v1 = ci * 0.5 + 0.496, cj * 0.5 + 0.496
        for p, uv in ((bl, (u0, v0)), (br, (u1, v0)), (tr, (u1, v1)), (tl, (u0, v1))):
            self.verts.append(tuple(p))
            self.uvs.append(uv)
            self.normals.append(tuple(normal_at(p)))
        self.faces.append((i0, i0 + 1, i0 + 2, i0 + 3))

    def build(self):
        """One mesh: each card twice, back to back (the back copy 1 mm behind, its corners in
        the other order), both with the soft normals, and a one-sided material. (A two-sided
        card seen from behind has its normal turned round by the game, into the mass: dark.)"""
        n_front = len(self.verts)
        for f in list(self.faces):
            a, b, c, d = (Vector(self.verts[i]) for i in f)
            back = -(b - a).cross(d - a).normalized() * 0.001
            i0 = len(self.verts)
            for i in (f[0], f[3], f[2], f[1]):
                self.verts.append(tuple(Vector(self.verts[i]) + back))
                self.uvs.append(self.uvs[i])
                self.normals.append(self.normals[i])
            self.faces.append((i0, i0 + 1, i0 + 2, i0 + 3))
        assert len(self.verts) == 2 * n_front
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        uv = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = self.uvs[me.loops[li].vertex_index]
        me.shade_smooth()
        me.normals_split_custom_set_from_vertices(self.normals)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.mat)
        return o


# =============================================================================================
# The rose pictures (own colours: painted the colours they are)

LEAF_DEEP = lin("#4C7A33")
LEAF_MID = lin("#76A443")
LEAF_BRIGHT = lin("#A6C657")
LEAF_FRESH = lin("#CFE07A")
STEM = lin("#5E6B30")


def compound_leaf(c, x, y, ang, size, rng, light):
    """A rose leaf: a short stalk with a pair (or two) of broad leaflets and one at the tip.
    light 0..1: in shade (deep green) to lit (fresh yellow-green)."""
    L = size
    ca, sa = math.cos(ang), math.sin(ang)
    ex, ey = x + ca * L * 0.78, y + sa * L * 0.78
    c.stroke(x, y, ex, ey, 2.6, 1.4, mix(STEM, LEAF_DEEP, 0.4), soft=1.2)
    base = mix(LEAF_DEEP, LEAF_MID, min(1, light * 1.2))
    tip = mix(LEAF_MID, LEAF_FRESH, light)
    pairs = rng.choice((1, 2, 2))
    for q in range(pairs):
        f = 0.28 + 0.3 * q
        px, py = x + ca * L * f, y + sa * L * f
        for side in (-1, 1):
            la = ang + side * rng.uniform(0.7, 1.0)
            ll = L * rng.uniform(0.42, 0.52)
            t = rng.uniform(0.9, 1.08)
            c.leaf(px, py, la, ll, ll * 0.7, tuple(np.clip(np.array(base) * t, 0, 1)), tuple(np.clip(np.array(tip) * t, 0, 1)), vein=True, soft=1.3)
    tl = L * rng.uniform(0.5, 0.6)
    c.leaf(ex - ca * L * 0.08, ey - sa * L * 0.08, ang + rng.uniform(-0.15, 0.15), tl, tl * 0.7, base, tip, vein=True, soft=1.3)


def leaf_cell(seed, kind):
    """One 256 cell, everything kept inside it: a rounded clump of big rose leaves, lit from
    above (kind 'clump'), the same in the shade of the mass ('shade', a little darker), or with
    a few pink buds ('buds')."""
    rng = random.Random(seed)
    shade = 0.28 if kind == "shade" else 0.0
    c = k.Canvas(256)
    S = 256
    m = S / 2
    # (back layer first, darker, then lighter leaves on top: the clump shades as one mass)
    for layer, (count, r0, size, dark) in enumerate(((9, 30, 76, 0.0), (8, 18, 70, 0.35), (5, 6, 58, 0.7))):
        for i in range(count):
            a = (i + rng.uniform(-0.3, 0.3)) / count * TAU + layer * 0.4
            sx, sy = m + math.cos(a) * r0, m + math.sin(a) * r0
            # (a leaf's reach stays inside the cell)
            reach = (122 - r0) / 1.25
            light = dark + (1 - dark) * 0.45 * (0.5 + 0.5 * math.sin(a)) + rng.uniform(-0.05, 0.1)
            compound_leaf(c, sx, sy, a, min(size * rng.uniform(0.9, 1.1), reach), rng, max(0.0, min(1.0, light - shade)))
    # (the middle covered: a few lit leaflets over where the stalks meet)
    for i in range(4):
        a = math.pi / 2 + (i - 1.5) * 0.9 + rng.uniform(-0.2, 0.2)
        ll = rng.uniform(40, 50)
        c.leaf(m - math.cos(a) * 10, m - math.sin(a) * 10, a, ll, ll * 0.7, mix(LEAF_MID, LEAF_DEEP, shade * 2), mix(LEAF_FRESH, LEAF_MID, shade * 2), vein=True, soft=1.3)
    if kind == "buds":
        for x, y in ((92, 172), (170, 150), (130, 96)):
            bud(c, x, y, rng.uniform(13, 16), rng)
    return c.img


def spray_cell(seed):
    """One 256 cell: a trailing spray, a stem from the bottom middle with leaves both sides."""
    rng = random.Random(seed)
    c = k.Canvas(256)
    pts = [(128, 8)]
    for i in range(4):
        px, py = pts[-1]
        pts.append((px + rng.uniform(-10, 10), py + 44))
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        c.stroke(x0, y0, x1, y1, 3.4, 2.6, STEM, soft=1.2)
    for i, (px, py) in enumerate(pts[1:]):
        for side in (-1, 1):
            a = math.pi / 2 + side * rng.uniform(0.6, 1.1)
            compound_leaf(c, px, py, a, rng.uniform(62, 74), rng, min(1.0, 0.3 + 0.16 * i + rng.uniform(0, 0.15)))
    compound_leaf(c, pts[-1][0], pts[-1][1] - 4, math.pi / 2 + rng.uniform(-0.2, 0.2), 60, rng, 1.0)
    return c.img


ROSE_DEEP = lin("#DB6A75")
ROSE_MID = lin("#F59C9F")
ROSE_LIGHT = lin("#FBC3BC")
ROSE_RIM = lin("#FFE4D6")
ROSE_CORE = lin("#BE4A5A")


def bud(c, x, y, r, rng):
    """A rose bud: a pink teardrop wrapped in green sepals."""
    c.stroke(x, y - r * 0.55, x + rng.uniform(-3, 3), y - r * 1.7, 2.6, 2.0, STEM, soft=1.2)
    c.oval(x, y + r * 0.2, r * 0.62, r * 0.95, ROSE_DEEP, soft=1.2)
    c.oval(x - r * 0.1, y + r * 0.32, r * 0.42, r * 0.75, ROSE_MID, soft=4.0)
    c.oval(x - r * 0.18, y + r * 0.5, r * 0.18, r * 0.4, ROSE_RIM, soft=4.0)
    for a in (-2.3, -1.57, -0.85):
        c.leaf(x, y - r * 0.5, a + math.pi, r * 1.0, r * 0.4, LEAF_DEEP, LEAF_MID, vein=False)
    c.leaf(x, y - r * 0.45, math.pi / 2 + 0.55, r * 0.95, r * 0.3, LEAF_MID, LEAF_BRIGHT, vein=False)
    c.leaf(x, y - r * 0.45, math.pi / 2 - 0.55, r * 0.95, r * 0.3, LEAF_MID, LEAF_BRIGHT, vein=False)


def arc(c, cx, cy, r, a0, a1, w0, w1, col, squash=1.0, steps=8, soft=1.3):
    """A curved stroke round (cx, cy) from angle a0 to a1."""
    for i in range(steps):
        t0, t1 = i / steps, (i + 1) / steps
        b0, b1 = a0 + (a1 - a0) * t0, a0 + (a1 - a0) * t1
        w = w0 + (w1 - w0) * (t0 + t1) / 2
        c.stroke(cx + math.cos(b0) * r, cy + math.sin(b0) * r * squash, cx + math.cos(b1) * r, cy + math.sin(b1) * r * squash, w, w, col, soft=soft)


def petal(c, cx, cy, a, dist, rlen, rwid, light, rng, rim=True):
    """One petal at angle `a`, `dist` out from the rose's middle: deeper pink at its foot
    (inside the cup), its outer edge rolled back and catching the light."""
    ca, sa = math.cos(a), math.sin(a)
    px, py = cx + ca * dist, cy + sa * dist
    lit = 0.5 + 0.5 * math.sin(a)  # (light from above: the upper petals lighter)
    body = mix(ROSE_MID, ROSE_LIGHT, light * (0.35 + 0.65 * lit))
    c.oval(px, py, rlen, rwid, mix(ROSE_DEEP, body, 0.7), angle=a, soft=1.8)
    c.oval(px + ca * rlen * 0.1, py + sa * rlen * 0.1, rlen * 0.86, rwid * 0.9, body, angle=a, soft=6.0)
    # (its foot in the shade of the petals inside it)
    c.oval(px - ca * rlen * 0.6, py - sa * rlen * 0.6, rlen * 0.55, rwid * 0.75, mix(ROSE_DEEP, body, 0.15), angle=a, soft=12.0)
    if rim:
        # (the rolled-back lip: a light band along the outer edge, a thin shadow under it)
        arc(c, px - ca * rlen * 0.2, py - sa * rlen * 0.2, rlen * 0.98, a - 0.62, a + 0.62, rlen * 0.1, rlen * 0.06, mix(ROSE_DEEP, body, 0.4), steps=8, soft=4.0)
        arc(c, px - ca * rlen * 0.08, py - sa * rlen * 0.08, rlen * 0.94, a - 0.7, a + 0.7, rlen * 0.16, rlen * 0.08, mix(body, ROSE_RIM, 0.35 + 0.5 * lit), steps=8, soft=3.0)


def rose_open(c, cx, cy, R, rng, deep=0.0):
    """A big open rose from the front: rings of soft cupped petals, a tight swirl in the middle."""
    a0 = rng.uniform(0, TAU)
    for i in range(6):
        petal(c, cx, cy, a0 + i * TAU / 6 + rng.uniform(-0.12, 0.12), R * 0.56, R * 0.4, R * 0.5, 0.7 - deep * 0.4, rng)
    # (the inner petals' soft shadow on the outer ones)
    c.disc(cx, cy - R * 0.03, R * 0.5, mix(ROSE_DEEP, ROSE_MID, 0.2), soft=14.0)
    for i in range(5):
        petal(c, cx, cy, a0 + (i + 0.5) * TAU / 5 + rng.uniform(-0.15, 0.15), R * 0.33, R * 0.3, R * 0.33, 0.55 - deep * 0.4, rng)
    # the cup
    c.disc(cx, cy, R * 0.27, mix(ROSE_DEEP, ROSE_MID, 0.3), soft=3.0)
    b = rng.uniform(0, TAU)
    for j in range(5):
        r = R * (0.2 - j * 0.036)
        aa = b + j * 2.3
        # (each tight petal: its shadowed inside, then its lit curled edge)
        arc(c, cx, cy - R * 0.012, r * 0.92, aa, aa + 2.2, R * 0.07, R * 0.035, mix(ROSE_CORE, ROSE_DEEP, 0.5), steps=8, soft=5.0)
        arc(c, cx, cy + R * 0.01, r + R * 0.02, aa + 0.2, aa + 2.0, R * 0.04, R * 0.02, mix(ROSE_MID, ROSE_LIGHT, 0.6), steps=8, soft=4.0)
    c.disc(cx, cy, R * 0.04, ROSE_CORE, soft=4.0)


def rose_heart(c, cx, cy, R, rng):
    """The raised heart of a rose (a card of its own just in front of the open rose, so the
    middle stands up from the outer petals): cupped petals round a tight swirl."""
    a0 = rng.uniform(0, TAU)
    for i in range(5):
        petal(c, cx, cy, a0 + i * TAU / 5 + rng.uniform(-0.1, 0.1), R * 0.42, R * 0.42, R * 0.52, 0.85, rng)
    c.disc(cx, cy - R * 0.04, R * 0.42, mix(ROSE_DEEP, ROSE_MID, 0.35), soft=16.0)
    for i in range(4):
        petal(c, cx, cy, a0 + (i + 0.5) * TAU / 4 + rng.uniform(-0.15, 0.15), R * 0.22, R * 0.3, R * 0.36, 0.7, rng)
    c.disc(cx, cy, R * 0.2, mix(ROSE_DEEP, ROSE_MID, 0.25), soft=6.0)
    b = rng.uniform(0, TAU)
    for j in range(4):
        r = R * (0.17 - j * 0.038)
        aa = b + j * 2.4
        arc(c, cx, cy - R * 0.015, r, aa, aa + 2.3, R * 0.08, R * 0.04, mix(ROSE_CORE, ROSE_DEEP, 0.4), steps=8, soft=6.0)
        arc(c, cx, cy + R * 0.015, r + R * 0.03, aa + 0.2, aa + 2.0, R * 0.05, R * 0.02, mix(ROSE_MID, ROSE_RIM, 0.5), steps=8, soft=4.0)
    c.disc(cx, cy, R * 0.05, ROSE_CORE, soft=5.0)


def rose_side(c, cx, cy, R, rng):
    """A half-open rose seen from the side: a cup of petals over green sepals."""
    c.stroke(cx, cy - R * 0.5, cx + rng.uniform(-4, 4), cy - R * 1.2, 3.5, 3.0, STEM, soft=1.2)
    for a in (-2.6, -1.9, -1.2, -0.5):
        c.leaf(cx, cy - R * 0.42, a, R * 0.62, R * 0.24, LEAF_DEEP, LEAF_MID, vein=False)
    # the inside of the cup, deeper pink, with the swirl
    c.oval(cx, cy + R * 0.3, R * 0.74, R * 0.32, mix(ROSE_DEEP, ROSE_MID, 0.3), soft=4.0)
    for j in range(3):
        arc(c, cx + rng.uniform(-3, 3), cy + R * 0.3, R * (0.36 - j * 0.1), math.pi * 0.08, math.pi * 0.92, R * 0.05, R * 0.03, mix(ROSE_CORE, ROSE_DEEP, 0.4), squash=0.45, steps=8, soft=3.0)
    # the back petals' rims
    for i in range(5):
        x = cx + (i - 2) * R * 0.3
        c.oval(x, cy + R * 0.42, R * 0.24, R * 0.2, mix(ROSE_MID, ROSE_LIGHT, 0.5), soft=5.0)
    # the front petals, wrapped round, lit on top
    for layer, (y, w, light) in enumerate(((0.06, 0.92, 0.2), (-0.06, 0.82, 0.5), (-0.18, 0.66, 0.8))):
        for i in range(3):
            x = cx + (i - 1) * R * w * 0.52 + rng.uniform(-2, 2)
            py = cy + R * y - abs(i - 1) * R * 0.05
            body = mix(ROSE_MID, ROSE_LIGHT, light)
            c.oval(x, py, R * w * 0.36, R * 0.46, mix(ROSE_DEEP, body, 0.6), soft=1.6)
            c.oval(x, py + R * 0.1, R * w * 0.3, R * 0.34, body, soft=8.0)
            arc(c, x, py + R * 0.02, R * w * 0.34, 0.45, math.pi - 0.45, R * 0.07, R * 0.04, mix(body, ROSE_RIM, 0.6), squash=1.25, steps=6, soft=4.5)


def bloom_cells():
    rng = random.Random(41)
    cells = []
    c = k.Canvas(256)
    rose_open(c, 128, 128, 120, rng)
    cells.append(c.img)
    c = k.Canvas(256)
    rose_open(c, 128, 128, 116, rng, deep=0.5)
    cells.append(c.img)
    c = k.Canvas(256)
    rose_side(c, 128, 136, 104, rng)
    cells.append(c.img)
    c = k.Canvas(256)
    rose_heart(c, 128, 128, 122, rng)
    cells.append(c.img)
    return cells


def atlas(cells, name):
    """Four 256 cells into one 512 picture: (0,0) bottom left, (1,0) bottom right, (0,1), (1,1)."""
    c = k.Canvas(512)
    for idx, img in enumerate(cells):
        i, j = idx % 2, idx // 2
        c.img[j * 256 : (j + 1) * 256, i * 256 : (i + 1) * 256] = img
    # (straight colour under the see-through edges, and the cluster's own colour under the
    # see-through parts, so the edges never go dark when the game shrinks the picture)
    rgb, a = c.img[..., :3], c.img[..., 3:4]
    rgb[:] = np.where(a > 1e-3, rgb / np.maximum(a, 1e-3), 0)
    rgb[:] = np.clip(rgb, 0, 1)
    for j in range(2):
        for i in range(2):
            cell = c.img[j * 256 : (j + 1) * 256, i * 256 : (i + 1) * 256]
            solid = cell[..., 3] > 0.5
            mean = cell[..., :3][solid].mean(axis=0) if solid.any() else np.array([0.4, 0.55, 0.3])
            cell[..., :3] = np.where(cell[..., 3:4] > 1e-3, cell[..., :3], mean)
    if PREVIEWS:
        _save(c, "cove_arch_tex_" + name)
    return c.image(name)


def cutout_material(name, image, rough):
    """A one-sided picture material cut out at half alpha (exported as a glTF alpha mask, so
    the game draws it solid with clipped edges: no blending, no sorting)."""
    m = k.picture_material(name, image, cutout=True, rough=rough, two_sided=False)
    nt = m.node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    rnd = nt.nodes.new("ShaderNodeMath")
    rnd.operation = "ROUND"
    nt.links.new(tex.outputs["Alpha"], rnd.inputs[0])
    nt.links.new(rnd.outputs[0], bsdf.inputs["Alpha"])
    m.surface_render_method = "DITHERED"
    return m


def rose_materials():
    leaves = atlas([leaf_cell(11, "clump"), leaf_cell(12, "shade"), spray_cell(13), leaf_cell(14, "buds")], "rose_leaves")
    blooms = atlas(bloom_cells(), "rose_blooms")
    # (names of their own: the game shares a pack's materials by name, and the pergola has
    # its own "rose_leaves_own" and "rose_blooms_own" with different pictures)
    return (cutout_material("rose_leaves_own_arch", leaves, 0.8), cutout_material("rose_blooms_own_arch", blooms, 0.75))


# =============================================================================================
# Extra preview pictures: through the arch, gameplay distance, from above, a close-up,
# with a 1.4 m stand-in for the avatar

def extra_views(name, views, figure_at=None):
    if not PREVIEWS:
        return
    s = bpy.context.scene
    sun = bpy.data.objects.get("sun")
    if sun:
        sun.data.energy = 3.5
        sun.data.color = (1.0, 0.96, 0.9)
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#BFD9EA")
    bg.inputs["Strength"].default_value = 0.9
    if figure_at is not None:
        clay = k.material("_figure", "#E9D7C8", "cloth")
        x, y = figure_at
        k.lathe([(0, 0), (0.17, 0.0), (0.2, 0.3), (0.19, 0.75), (0.14, 0.86), (0.0, 0.88)], clay, at=(x, y, 0), sides=16)
        k.sphere(0.27, clay, at=(x, y, 1.13), segments=16, rings=10)
    cam = s.camera
    for view in views:
        tag, loc, target, lens = view[:4]
        if sun:
            sun.rotation_euler = (math.radians(50), 0, math.radians(view[4] if len(view) > 4 else 35))
        cam.data.lens = lens
        cam.location = loc
        cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(PREVIEWS, f"{name}-{tag}.png")
        bpy.ops.render.render(write_still=True)
        print(f"SUNRISE-MODEL preview {s.render.filepath}")


# =============================================================================================
# The rose arch

OPEN_W = 2.5          # clear width inside
POST = 0.085          # half a post's width (0.17 m square)
PX = OPEN_W / 2 + POST
PY = 0.25             # the two frames, front and back
SPRING = 1.66         # where the curve starts
RISE = 0.82           # how high the curve rises (its centre line)
# inside height at the top: SPRING + RISE - POST = 2.395


def arch_path(steps=22):
    """The frame's centre line in x, z: up the left post, over the curve, down the right."""
    pts = [(-PX, -0.06), (-PX, 0.7), (-PX, SPRING)]
    for i in range(1, steps):
        t = math.pi - math.pi * i / steps
        pts.append((PX * math.cos(t), SPRING + RISE * math.sin(t)))
    pts += [(PX, SPRING), (PX, 0.7), (PX, -0.06)]
    return pts


class Spine:
    """The frame's centre line, measured: point, tangent and outward normal (in x, z) at a
    distance s along it."""

    def __init__(self, pts2d):
        dense = []
        for (x0, z0), (x1, z1) in zip(pts2d, pts2d[1:]):
            n = max(1, int(math.hypot(x1 - x0, z1 - z0) / 0.02))
            for i in range(n):
                f = i / n
                dense.append((x0 + (x1 - x0) * f, z0 + (z1 - z0) * f))
        dense.append(pts2d[-1])
        self.p = dense
        self.s = [0.0]
        for (x0, z0), (x1, z1) in zip(dense, dense[1:]):
            self.s.append(self.s[-1] + math.hypot(x1 - x0, z1 - z0))
        self.L = self.s[-1]

    def at(self, s):
        s = max(0.0, min(self.L - 1e-6, s))
        lo, hi = 0, len(self.s) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if self.s[mid] <= s:
                lo = mid
            else:
                hi = mid
        (x0, z0), (x1, z1) = self.p[lo], self.p[hi]
        f = (s - self.s[lo]) / max(self.s[hi] - self.s[lo], 1e-9)
        x, z = x0 + (x1 - x0) * f, z0 + (z1 - z0) * f
        # (the tangent smoothed over a few cm, so the normal turns smoothly round the corner)
        a = self._raw(max(0.0, s - 0.08))
        b = self._raw(min(self.L, s + 0.08))
        tx, tz = b[0] - a[0], b[1] - a[1]
        tl = math.hypot(tx, tz) or 1.0
        tx, tz = tx / tl, tz / tl
        return Vector((x, 0, z)), Vector((tx, 0, tz)), Vector((-tz, 0, tx))

    def _raw(self, s):
        lo = max(0, min(len(self.s) - 2, int(np.searchsorted(self.s, s)) - 1))
        hi = lo + 1
        (x0, z0), (x1, z1) = self.p[lo], self.p[hi]
        f = (s - self.s[lo]) / max(self.s[hi] - self.s[lo], 1e-9)
        return (x0 + (x1 - x0) * f, z0 + (z1 - z0) * f)


def rose_arch():
    k.empty_scene()
    rng = random.Random(2026)
    wood = wood_material()
    leaves_m, blooms_m = rose_materials()

    # --- the timber ------------------------------------------------------------------------
    path2d = arch_path()
    for y in (-PY, PY):
        sweep([(x, y, z) for x, z in path2d], POST, POST, wood, side=(0, 1, 0), strip=TONE_A, chamfer=0.28, name="frame")
    spine = Spine(path2d)
    # rails up the sides, between the front and back posts (ladders for the rose)
    for sx in (-1, 1):
        for z in (0.38, 0.98, 1.52):
            rail((sx * PX, -PY, z), (sx * PX, PY, z), 0.04, 0.05, wood, side=(1, 0, 0))
    # rungs across the top, sitting on the curve, their ends standing out front and back
    arc_s0 = spine.s[[i for i, (x, z) in enumerate(spine.p) if z >= SPRING - 1e-6][0]]
    arc_s1 = spine.L - arc_s0
    rungs = 9
    for i in range(rungs):
        s = arc_s0 + (arc_s1 - arc_s0) * (i + 0.5) / rungs
        p, t, nrm = spine.at(s)
        c = p + nrm * (POST + 0.032)
        rail((c.x, -PY - 0.13, c.z), (c.x, PY + 0.13, c.z), 0.034, 0.032, wood, side=tuple(t), end_bevel=0.018)
    # little caps where each post meets the ground: a plinth block, chamfered
    for sx in (-1, 1):
        for y in (-PY, PY):
            rail((sx * PX, y, -0.04), (sx * PX, y, 0.1), POST + 0.022, POST + 0.022, wood, side=(1, 0, 0), end_bevel=0.025, strip=TONE_B)

    # --- the rose ---------------------------------------------------------------------------
    L = spine.L

    def density(s):
        """How thick the rose is along the frame: the left side (s small) heavy, the right light."""
        f = s / L
        if f < 0.06:
            d = 0.55 + 0.45 * f / 0.06
        elif f < 0.5:
            d = 1.0
        elif f < 0.72:
            d = 1.0 - 0.55 * (f - 0.5) / 0.22
        else:
            d = 0.45 - 0.12 * (f - 0.72) / 0.28
        # clumps with gaps between: a slow wave along it
        return d * (0.7 + 0.18 * math.sin(s * 5.3 + 1.0) + 0.12 * math.sin(s * 11.7 + 2.0))

    # the soft mass round the frame: an oval in (outward normal, y), its half sizes
    OUT, IN, DEEP = 0.34, 0.14, 0.46

    def shell(s, phi, scale):
        """A point on the mass's surface at angle phi round the frame (0: straight out)."""
        p, t, nrm = spine.at(s)
        cphi, sphi = math.cos(phi), math.sin(phi)
        r_n = (OUT if cphi > 0 else IN) * scale
        r_y = DEEP * (0.6 + 0.4 * scale)
        return p + nrm * cphi * r_n + Vector((0, 1, 0)) * sphi * r_y, (p, t, nrm, r_n, r_y)

    def soft_normal(frame, lift=0.35):
        p0, t, nrm, r_n, r_y = frame
        out_scale = OUT

        def f(q):
            d = Vector(q) - p0
            dn = d.dot(nrm)
            dy = d.y
            rn = out_scale if dn > 0 else IN
            g = nrm * (dn / (rn * rn)) + Vector((0, 1, 0)) * (dy / (r_y * r_y))
            if g.length < 1e-6:
                g = nrm.copy()
            g.normalize()
            g = g + Vector((0, 0, lift))  # (light from above: the top of the mass brighter)
            return g.normalized()

        return f

    CLEAR_X, CLEAR_Z = 1.12, 2.05   # (the way through kept clear: 2.24 m wide, 2.05 m high)

    def fit(centre, size):
        """The card's size, made smaller so it keeps out of the way through and above the
        ground (None: no room for it)."""
        half = size * 0.5
        if centre.z - half < 0.0:
            half = centre.z
        # (a turned card's corner reaches further than half its width: 1.3 x)
        if abs(centre.x) < CLEAR_X + half * 1.3 and centre.z - half * 1.3 < CLEAR_Z:
            room_x = abs(centre.x) - CLEAR_X if abs(centre.x) > CLEAR_X else -1
            room_z = centre.z - CLEAR_Z if centre.z > CLEAR_Z else -1
            half = min(half, max(room_x, room_z) / 1.3)
        return half * 2 if half >= 0.07 else None

    leaves = Cards(leaves_m, "rose_leaves")
    blooms = Cards(blooms_m, "rose_blooms")

    # leaf clumps along the frame
    s = 0.0
    while s < L:
        d = density(s)
        step = 0.045 / max(d, 0.3)
        for ring in range(int(5 + 9 * d) + (5 if s / L < 0.55 else 0)):
            phi = rng.uniform(-math.pi, math.pi)
            # (less on the inside face: the way through stays clear)
            if math.cos(phi) < -0.2 and rng.random() < 0.55:
                continue
            ss = s + rng.uniform(-step, step) * 0.5
            if ss < 0.15:
                continue
            depth = rng.uniform(0.55, 1.05)
            centre, frame = shell(ss, phi, d * depth)
            nf = soft_normal(frame)
            n0 = nf(centre)
            # (cards mostly facing out, turned and tipped at random)
            facing = (n0 + Vector((rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), rng.uniform(-0.4, 0.6)))).normalized()
            up = frame[1] * rng.choice((-1, 1)) + Vector((rng.uniform(-0.7, 0.7), rng.uniform(-0.7, 0.7), rng.uniform(0.0, 1.0)))
            size = fit(centre, rng.uniform(0.46, 0.62) * (0.8 + 0.2 * d))
            if size is None:
                continue
            # (deep inside or underneath: the shade clump; on the outside: lit ones)
            under = n0.z < -0.3 or depth < 0.72
            cell = (1, 0) if under and rng.random() < 0.8 else rng.choice(((0, 0), (0, 0), (0, 0), (0, 1), (1, 1)))
            leaves.add(centre, facing, up, size, size, cell, nf)
        s += step

    # roses on the surface of the mass, not on top of each other
    placed = []
    s = 0.25
    while s < L - 0.1:
        d = density(s)
        f = s / L
        chance = 0.95 if f < 0.55 else (0.6 if f < 0.72 else 0.3)
        if rng.random() < chance:
            for _ in range(rng.choice((4, 5, 6)) if f < 0.6 else rng.choice((1, 2, 2))):
                phi = rng.uniform(-math.pi * 0.85, math.pi * 0.85)
                if math.cos(phi) < -0.1:
                    phi *= 0.5
                centre, frame = shell(s + rng.uniform(-0.08, 0.08), phi, d * 1.08 + 0.04)
                nf = soft_normal(frame, lift=0.9)  # (the roses lit more evenly from above: none sink into grey)
                n0 = nf(centre)
                # (turned towards the front or back, the way an arch is seen, and a little up)
                toward = Vector((0, 1 if centre.y > 0 else -1, 0))
                front = abs(math.sin(phi))
                facing = (n0 + toward * rng.uniform(0.3, 0.6 + 0.5 * front) + Vector((rng.uniform(-0.3, 0.3), 0, rng.uniform(0.0, 0.4)))).normalized()
                pick = rng.random()
                if any((centre - q).length < 0.15 for q in placed):
                    continue
                placed.append(centre)
                if pick < 0.5:
                    cell, size = (0, 0), rng.uniform(0.24, 0.33)
                elif pick < 0.88:
                    cell, size = (1, 0), rng.uniform(0.2, 0.3)
                else:
                    cell, size = (0, 1), rng.uniform(0.2, 0.26)
                size = fit(centre, size)
                if size is None or size < 0.16:
                    continue
                up = Vector((0, 0, 1)) if cell == (0, 1) else Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
                blooms.add(centre + facing * 0.03, facing, up, size, size, cell, nf)
                if cell != (0, 1):
                    # (its raised heart, a little in front)
                    blooms.add(centre + facing * 0.065, facing, up, size * 0.52, size * 0.52, (1, 1), nf)
        s += rng.uniform(0.08, 0.13)

    # trails hanging from the heavy side's curve, front and back
    for s_tr in (1.55, 2.05, 2.45, 2.95, 3.4):
        for side in (-1, 1):
            if rng.random() < 0.3:
                continue
            p, t, nrm = spine.at(s_tr)
            top = p + nrm * 0.02 + Vector((0, side * rng.uniform(0.44, 0.5), 0))
            hang = rng.uniform(0.3, 0.5)
            frame = (p, t, nrm, OUT, DEEP)
            # (over the way through, nothing hangs below 1.95 m: the avatar is up to 1.6)
            lowest = 1.95 if abs(top.x) < OPEN_W / 2 + 0.05 else 0.4
            n_cards = 2 if top.z - 0.2 - hang >= lowest else 1
            hang = min(hang, top.z - lowest - 0.2 * (n_cards - 1))
            if hang < 0.18:
                continue
            for q in range(n_cards):
                at = top + Vector((rng.uniform(-0.05, 0.05), side * 0.02 * q, -q * 0.2))
                facing = Vector((rng.uniform(-0.4, 0.4), side, 0)).normalized()
                leaves.add(at, facing, Vector((rng.uniform(-0.25, 0.25), 0, -1)), 0.36, hang, (0, 1), soft_normal(frame), base=0.0)
            if rng.random() < 0.6 and abs(top.x) > OPEN_W / 2 - 0.1:
                at = top + Vector((0, side * 0.05, -min(hang * 0.75, top.z - lowest - 0.1)))
                blooms.add(at, Vector((0, side, 0.25)), Vector((0, 0, 1)), 0.2, 0.2, (0, 0), soft_normal(frame))

    print(f"SUNRISE-MODEL cards: leaves {len(leaves.faces)}, blooms {len(blooms.faces)}")
    leaves.build()
    blooms.build()

    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_rose_arch", opts, budget=7000, keep_origin=True)
    extra_views(
        "garden_rose_arch",
        [
            ("front", (0.0, -6.2, 1.35), (0, 0, 1.3), 40),
            ("game", (5.0, -11.0, 7.5), (0, 0, 1.2), 40),
            ("above", (0.4, -2.0, 11.0), (0, 0, 1.0), 40),
            ("close", (-2.4, -2.2, 1.9), (-1.25, -0.2, 1.5), 45),
            # (the other face, and lit from behind and from the side: it must read green and
            # lit from every side)
            ("front-backlit", (0.0, -6.2, 1.35), (0, 0, 1.3), 40, 180),
            ("back", (0.0, 6.2, 1.35), (0, 0, 1.3), 40, 180),
            ("back-backlit", (0.0, 6.2, 1.35), (0, 0, 1.3), 40, 0),
            ("front-sidelit", (0.0, -6.2, 1.35), (0, 0, 1.3), 40, 90),
        ],
        figure_at=(0.0, 0.0),
    )


# =============================================================================================
# The fence section

F_LEN = 2.0           # post centre to post centre
F_POST = 0.09         # half a post's width (0.18 m)
F_H = 0.95


def fence():
    k.empty_scene()
    wood = wood_material()
    for sx in (-1, 1):
        post(sx * F_LEN / 2, 0.0, F_H, F_POST, wood, cap=0.085, cap_scale=0.38, foot=-0.06)
    # two thick rails set into the posts (their ends hidden inside), a touch uneven,
    # each held by a peg through the post
    for z, sag, dz in ((0.36, 0.006, 0.012), (0.71, 0.008, -0.01)):
        rail((-F_LEN / 2, 0.0, z - dz), (F_LEN / 2, 0.0, z + dz), 0.036, 0.065, wood, side=(0, 1, 0), strip=TONE_B, sag=sag, steps=6)
        for sx in (-1, 1):
            peg((sx * F_LEN / 2, 0.0, z + sx * dz), (0, 1, 0), 0.02, 2 * F_POST + 0.016, wood)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_fence_rustic", opts, budget=600, keep_origin=True)
    extra_views(
        "garden_fence_rustic",
        [
            ("front", (0.0, -4.2, 0.9), (0, 0, 0.5), 40),
            ("close", (-1.6, -1.1, 1.2), (-1.0, 0, 0.7), 45),
        ],
        figure_at=(0.3, -0.7),
    )


rose_arch()
fence()
