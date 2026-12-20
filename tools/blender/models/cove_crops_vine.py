"""Lantern Cove's vegetable garden, two crops (section 06, pictures 06A-layout.png and
06B-crops.png). A Model Script: see docs/BLENDER.md. Makes:

  crop_carrots         one carrot plant as it grows in a bed: a plump orange shoulder just
                       showing above the soil (the root under it tapering away) and a lush
                       fan of feathery bright-green tops, about 0.35 m tall.
                       Its pivot is the soil level (the root goes on below it).
  crop_tomato_tripod   three slim poles leaning together, tied with twine near the top,
                       about 1.5 m tall, a tomato vine climbing them: stems, jagged leaves,
                       and trusses of round tomatoes (red, orange-red, a few green), each
                       with a green star of a calyx. Pivot at the bottom middle.

Materials (each with its final colour: the game keeps them):
  carrot_root_own      the root: painted orange with faint rings and a green-brown crown
  carrot_tops_own      painted feathery fronds on cut-out cards (back to back, soft normals)
  tomato_pole_wood     the poles: painted pale hazel wood
  tomato_twine         the twine
  tomato_leaf_own      painted tomato-leaf sprays on cut-out cards (back to back, soft normals)
  tomato_fruit_own     the tomatoes (their colours and calyxes painted) and the vine's stems

Build it:  tools\\blender\\make-model.ps1 cove_crops_vine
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


def S(h, f=1.0):
    """A colour for the Canvas: plain sRGB values (the picture is stored as sRGB)."""
    h = h.lstrip("#")
    return np.array([min(1.0, int(h[i:i + 2], 16) / 255 * f) for i in (0, 2, 4)], np.float32)


def mix(a, b, t):
    return a + (b - a) * t


def T(c):
    return tuple(float(x) for x in c)


# ---------------------------------------------------------------------------
# Cards: cut-out pictures on strips, back to back (one-sided, so nothing renders dark
# from behind), each corner with a soft normal (out from its clump's middle)

def key(q):
    return (round(q[0], 4), round(q[1], 4), round(q[2], 4))


class Cards:
    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.normals = {}

    def strip(self, path, sides, widths, rect, soft):
        """A strip along `path` (base to tip), `widths` wide at each point, across `sides`
        (one vector per point); it shows the picture's `rect` (u0, v0, u1, v1), its foot at
        v0. Made twice, back to back."""
        u0, v0, u1, v1 = rect
        e = 0.003
        rows = []
        for i, p in enumerate(path):
            p = Vector(p)
            s = Vector(sides[i]).normalized()
            w = widths[i]
            v = v0 + e + (v1 - v0 - 2 * e) * i / (len(path) - 1)
            rows.append(((p - s * w / 2, (u0 + e, v)), (p + s * w / 2, (u1 - e, v))))
        for back in (False, True):
            verts = [(self.bm.verts.new(a[0]), a[1], self.bm.verts.new(b[0]), b[1]) for a, b in rows]
            for (la, uva, ra, uvr), (lb, uvb, rb, uvrb) in zip(verts, verts[1:]):
                ring = [(la, uva), (ra, uvr), (rb, uvrb), (lb, uvb)]
                if back:
                    ring = ring[::-1]
                f = self.bm.faces.new([vv for vv, _ in ring])
                for loop, (_, uv) in zip(f.loops, ring):
                    loop[self.uv].uv = uv
        for a, b in rows:
            for q in (a[0], b[0]):
                self.normals[key(q)] = soft(q)

    def quad(self, p, right, up, w, h, rect, soft):
        p, r, u = Vector(p), Vector(right).normalized(), Vector(up).normalized()
        self.strip([p - u * h, p + u * h], [r, r], [2 * w, 2 * w], rect, soft)

    def facing(self, p, n, half, spin, rect, soft):
        n = Vector(n).normalized()
        t1 = n.cross(UP if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
        t2 = n.cross(t1)
        r = t1 * math.cos(spin) + t2 * math.sin(spin)
        u = -t1 * math.sin(spin) + t2 * math.cos(spin)
        self.quad(p, r, u, half, half, rect, soft)

    def done(self, mat, name):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(mat)
        return o


def quarter(i):
    """The picture's quarters: 0 bottom left, 1 bottom right, 2 top left, 3 top right."""
    return (0.5 * (i % 2), 0.5 * (i // 2), 0.5 * (i % 2) + 0.5, 0.5 * (i // 2) + 0.5)


def remap_uv(o, x0, w, y0=0.0, h=1.0):
    for d in o.data.uv_layers[0].data:
        d.uv = (x0 + d.uv[0] * w, y0 + d.uv[1] * h)


def finish(name, card_mats, normals, budget):
    """Join, smooth, the cards' soft normals, export (the pivot is the script's (0, 0, 0))."""
    k._apply_all()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = k._join(name)
    me = o.data
    for p in me.polygons:
        p.use_smooth = True
    me.update()
    loop_n = [Vector(n.vector) for n in me.corner_normals]
    idx = {i for i, m in enumerate(me.materials) if m and m.name in card_mats}
    for poly in me.polygons:
        if poly.material_index not in idx:
            continue
        for li in poly.loop_indices:
            n = normals.get(key(me.vertices[me.loops[li].vertex_index].co))
            if n is not None:
                loop_n[li] = n
    me.normals_split_custom_set([tuple(n) for n in loop_n])
    pts = [v.co for v in me.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = hi - lo
    tris = k.triangles(o)
    per = {}
    for poly in me.polygons:
        nm = me.materials[poly.material_index].name
        per[nm] = per.get(nm, 0) + len(poly.vertices) - 2
    print(f"SUNRISE-MODEL triangles by material: {per}")
    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), name + ".glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    k.export_selection(o)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_materials="EXPORT", export_extras=True, export_normals=True)
    mats = [sl.material.name for sl in o.material_slots if sl.material]
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) bottom={lo.z:.3f} materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    if opts.preview:
        k.preview(o, name, os.path.abspath(opts.preview), Vector((size.x, size.y, hi.z)))
    return o


# ===========================================================================
# The carrot

ROOT_TOP = 0.0475   # the shoulder's top above the soil (about 4.5 cm showing)
ROOT_R = 0.0365     # its radius (about 7 cm across), widest just above the soil
# (domed where the tops come out, widest a little above the soil, tapering away below it)
ROOT_PROFILE = [(0.0, -0.075), (0.016, -0.045), (0.025, -0.02), (0.032, 0.0), (0.036, 0.014),
                (0.0365, 0.025), (0.034, 0.034), (0.027, 0.041), (0.016, 0.0455), (0.0, 0.0475)]


def paint_root(name):
    """The root, spun: u round it, v up its profile (v 0 the buried tip, 1 the crown's middle).
    Orange, lighter on the shoulder, faint pale rings and little dark dashes across it, a
    green-brown crown where the tops come out."""
    rng = random.Random(3)
    c = k.Canvas(256)
    N = 256
    lens = [0.0]
    for (r0, z0), (r1, z1) in zip(ROOT_PROFILE, ROOT_PROFILE[1:]):
        lens.append(lens[-1] + math.hypot(r1 - r0, z1 - z0))
    vz = [L / lens[-1] for L in lens]   # v at each profile point
    deep, mid, light = S("#C9561A"), S("#E8772A"), S("#FFA552")
    yy = (np.arange(N, dtype=np.float32) + 0.5) / N
    # v -> height (z) by the profile, for a gradient that goes by height
    z_of_v = np.interp(yy, vz, [z for _, z in ROOT_PROFILE])
    t = np.clip((z_of_v + 0.035) / 0.07, 0, 1)[:, None]
    col = deep + (mid - deep) * np.clip(t * 1.6, 0, 1) + (light - mid) * np.clip(t * 1.6 - 0.8, 0, 1)
    c.img[:, :, :3] = col[:, None, :] if col.ndim == 2 else col
    c.img[:, :, 3] = 1.0
    s = c.s

    def around(fn):
        for dx in (-N, 0, N):
            fn(dx)
    # the rings: short pale arcs with a dark line under each, across part of the way round
    v_lo, v_hi = vz[1] * N, vz[6] * N
    for i in range(22):
        y = v_lo + (v_hi - v_lo) * (i + rng.uniform(0.1, 0.9)) / 22
        x = rng.uniform(0, N)
        L = rng.uniform(70, 170) * s
        around(lambda dx: c.stroke(x + dx, y - 2.5 * s, x + dx + L, y - 2.5 * s + rng.uniform(-3, 3) * s, 3.6 * s, 2.0 * s, T(mix(deep, mid, 0.15) * 0.92), soft=2.6))
        around(lambda dx: c.stroke(x + dx, y + 1.0 * s, x + dx + L * 0.85, y + 1.0 * s, 2.6 * s, 1.6 * s, T(mix(mid, light, 0.85)), soft=2.2))
    # the crown: the top's middle green-brown (where the tops come out), fading into the orange
    for y in range(int(vz[7] * N), N):
        f = (y / N - vz[7]) / (1 - vz[7])
        a = np.clip((f - 0.35) / 0.45, 0, 1)
        crown = mix(S("#B9873A"), S("#6E7A2C"), np.clip((f - 0.6) / 0.4, 0, 1))
        c.img[y, :, :3] = c.img[y, :, :3] * (1 - a) + crown * a
    return c.image(name)


def paint_frond(c, x0, y0, rng, lean, shade=1.0, clump=False):
    """A carrot frond in a 256 quarter whose bottom-left is (x0, y0): a bare stalk up its
    lower half and a rounded head of frilly, finely cut parsley-like leaflets on top.
    clump: instead, a round clump of those leaflets seen from any side (for the tuft's
    crossed cards), filling the quarter."""
    s = c.s
    dark, mid, light = S("#4A8F28", shade), S("#7DBF3E", shade), S("#C4E46C", shade)
    stalk = S("#86BC4E", shade)
    cx = x0 + 128
    # the stalk: from the bottom middle, bending a little (`lean`)
    pts = []
    for i in range(11):
        t = i / 10
        pts.append((cx + lean * 30 * s * t * t, y0 + 4 + t * 236))
    if not clump:
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            c.stroke(xa, ya, xb, yb, 9 * s, 6 * s, T(stalk), soft=1.6)

    def at(t):
        f = t * 10
        i = min(int(f), 9)
        a, b = pts[i], pts[i + 1]
        return (a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i))

    def fan(x, y, d, seg, n, layer, u):
        """A little fan of narrow pointed segments: the carrot leaf's finely cut edge."""
        for j in range(n):
            b = d + (j - (n - 1) / 2) * 0.5 + rng.uniform(-0.08, 0.08)
            L = seg * (1 - 0.18 * abs(j - (n - 1) / 2)) * rng.uniform(0.9, 1.1)
            if layer == 0:
                c.leaf(x, y, b, L, L * 0.58, T(mix(dark, mid, 0.2 + 0.3 * u)), T(mix(dark, mid, 0.55 + 0.4 * u)), vein=False, soft=1.3)
            else:
                c.leaf(x, y, b, L * 0.72, L * 0.44, T(mix(mid, light, 0.15 + 0.4 * u)), T(mix(mid, light, 0.5 + 0.5 * u)), vein=False, soft=1.3)

    def leaflet(x, y, ang, L, layer, u):
        ca, sa = math.cos(ang), math.sin(ang)
        ex, ey = x + ca * L * 0.62, y + sa * L * 0.62
        if layer == 0:
            c.stroke(x, y, ex, ey, 4.5 * s, 2.5 * s, T(stalk), soft=1.4)
        # (a pair of small fans part way, a bigger one at the end)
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
        # (a rounded head: the leaflets longest round its middle, spreading wide)
        for t, Lf in ((0.5, 74), (0.6, 88), (0.7, 82), (0.8, 62)):
            x, y = at(t)
            for side in (-1, 1):
                ang = math.pi / 2 + side * (1.45 - 0.75 * t) + rng.uniform(-0.1, 0.1)
                L = Lf * s * rng.uniform(0.92, 1.06)
                leaflet(x, y, ang, L, layer, t)
        # the tip's leaflet
        x, y = at(0.84)
        leaflet(x, y, math.pi / 2 + lean * 0.2, 62 * s, layer, 1.0)


def paint_tops(name):
    rng = random.Random(8)
    c = k.Canvas(512)
    for i, (lean, shade) in enumerate(((0.0, 1.0), (0.4, 0.92), (-0.35, 1.0))):
        paint_frond(c, 256 * (i % 2), 256 * (i // 2), rng, lean, shade)
    paint_frond(c, 256, 256, rng, 0.0, 1.0, clump=True)
    return c.image(name)


def carrot():
    k.empty_scene()
    root_m = k.picture_material("carrot_root_own", paint_root("carrot_root_paint"), cutout=False, rough=0.85, two_sided=False)
    tops_m = k.picture_material("carrot_tops_own", paint_tops("carrot_tops_paint"), cutout=True, rough=0.85, two_sided=False)
    k.lathe(ROOT_PROFILE, root_m, sides=16, name="root")
    rng = random.Random(4)
    cards = Cards()
    centre = Vector((0, 0, ROOT_TOP + 0.1))

    def soft(q):
        d = Vector(q) - centre
        d.z = d.z * 0.6
        n = d.normalized() if d.length > 1e-6 else UP.copy()
        n.z = max(n.z, 0.0)
        return (n + UP * 0.9).normalized()

    # (twelve stems rising almost straight up from the crown in a tight vase, each ending in a
    # rounded head of leaflets; every card turned its own way round its stem, so no view
    # sees them all edge-on)
    N = 12
    for i in range(N):
        a = i * 2.39996 + rng.uniform(-0.2, 0.2)
        out = Vector((math.cos(a), math.sin(a), 0))
        inner = i % 3 == 0
        L = rng.uniform(0.215, 0.235) if inner else rng.uniform(0.19, 0.215)
        tilt0 = rng.uniform(0.03, 0.12) if inner else rng.uniform(0.16, 0.3)
        base = Vector((0, 0, ROOT_TOP - 0.004)) + out * 0.005
        path = [base]
        steps = 3
        for j in range(1, steps + 1):
            t = j / steps
            tilt = tilt0 + 0.14 * t * t   # (at most about 25 degrees out)
            d = out * math.sin(tilt) + UP * math.cos(tilt)
            path.append(path[-1] + d * (L / steps))
        axis = (path[-1] - path[0]).normalized()
        side0 = Vector((-out.y, out.x, 0))
        phi = rng.uniform(-1.0, 1.0)
        side = (side0 * math.cos(phi) + axis.cross(side0) * math.sin(phi)).normalized()
        widths = [L * f for f in (0.08, 0.3, 0.62, 0.6)]
        cards.strip(path, [side] * (steps + 1), widths, quarter(i % 3), soft)
    # the tuft's middle: crossed cards of round leaflet clumps (three ways round, two leaning,
    # one looking up), so it is a full green ball from every side and from above
    ball = Vector((0, 0, ROOT_TOP + 0.155))
    for yaw, lean, h in ((0.0, 0.0, 0.08), (TAU / 3, 0.0, 0.08), (2 * TAU / 3, 0.0, 0.08),
                         (0.5, 0.75, 0.075), (0.5 + 2.1, 0.75, 0.075), (0.5 + 4.2, 0.75, 0.075)):
        n = Vector((math.cos(yaw) * math.cos(lean), math.sin(yaw) * math.cos(lean), math.sin(lean)))
        cards.facing(ball + UP * (0.02 if lean > 0.5 else 0.0), n, h, rng.uniform(0, TAU), quarter(3), soft)
    cards.done(tops_m, "tops")
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    return finish("crop_carrots", {"carrot_tops_own"}, cards.normals, budget=500)


# ===========================================================================
# The staked tomato

APEX = 1.34       # where the poles cross and are tied
POLE_TOP = 1.47
BASE_R = 0.5      # the poles' feet, round the middle (about 0.87 m between them)
POLES = [TAU * i / 3 + math.pi / 2 for i in range(3)]

LEAF_DARK, LEAF_LIGHT = S("#447A26"), S("#A6D157")


def jagged_leaflet(c, x, y, ang, L, W, base, tip):
    """A tomato leaflet: pointed, with a toothed (jagged) edge and a vein."""
    ca, sa = math.cos(ang), math.sin(ang)
    s = c.s
    # teeth first (under the blade's edge), pointing out and forwards
    for side in (-1, 1):
        for u in (0.22, 0.38, 0.54, 0.7, 0.84):
            half = math.sin(math.pi * u) ** 0.75 * W / 2
            px = x + ca * L * u - sa * side * half * 0.8
            py = y + sa * L * u + ca * side * half * 0.8
            ta = ang + side * 0.75
            c.leaf(px, py, ta, W * 0.34, W * 0.26, T(mix(base, tip, u * 0.8)), T(mix(base, tip, u)), vein=False, soft=1.4)
    c.leaf(x, y, ang, L, W, T(base), T(tip), vein=True, soft=1.4)


def compound_leaf(c, x, y, ang, L, rng, dark, lite, light, f=1.0):
    """A tomato leaf: a stalk with three pairs of jagged leaflets (the lowest smallest), tiny
    ones between them, and a big one at its end."""
    s = c.s
    ca, sa = math.cos(ang), math.sin(ang)
    bend = rng.uniform(-0.25, 0.25)
    pts = [(x, y)]
    for i in range(1, 7):
        t = i / 6
        a = ang + bend * t
        pts.append((pts[-1][0] + math.cos(a) * L / 6, pts[-1][1] + math.sin(a) * L / 6))
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        c.stroke(xa, ya, xb, yb, 5 * s, 3 * s, T(S("#5B8A2C") * light), soft=1.4)

    def at(t):
        f6 = t * 6
        i = min(int(f6), 5)
        (xa, ya), (xb, yb) = pts[i], pts[i + 1]
        return xa + (xb - xa) * (f6 - i), ya + (yb - ya) * (f6 - i), math.atan2(yb - ya, xb - xa)

    for t, size in ((0.3, 0.26), (0.52, 0.32), (0.74, 0.34)):
        px, py, a = at(t)
        for side in (-1, 1):
            la = a + side * rng.uniform(0.85, 1.15)
            Ll = L * size * rng.uniform(0.92, 1.08)
            m = rng.uniform(0, 1)
            jagged_leaflet(c, px, py, la, Ll, Ll * 0.56, mix(dark, lite, m * 0.3) * f, mix(dark, lite, 0.55 + m * 0.45) * f)
        # a tiny leaflet a little lower, either side
        px, py, a = at(t - 0.1)
        for side in (-1, 1):
            Ll = L * 0.1
            c.leaf(px, py, a + side * 1.0, Ll, Ll * 0.6, T(mix(dark, lite, 0.3) * f), T(mix(dark, lite, 0.7) * f), vein=False)
    px, py, a = at(0.9)
    Ll = L * 0.36
    jagged_leaflet(c, px, py, a, Ll, Ll * 0.58, mix(dark, lite, 0.25) * f, mix(dark, lite, 0.9) * f)


def paint_spray(c, x0, y0, rng, light=1.0, flowers=0):
    """Tomato leaves in a 256 quarter whose bottom-left is (x0, y0): three compound leaves
    fanning up from its bottom middle (the vine), the middle one in front."""
    s = c.s
    dark, lite = LEAF_DARK * light, LEAF_LIGHT * light
    bx, by = x0 + 128, y0 + 14
    for ang, L, f in ((math.pi / 2 + 0.62, 200, 0.92), (math.pi / 2 - 0.62, 200, 0.95), (math.pi / 2 + rng.uniform(-0.1, 0.1), 222, 1.08)):
        compound_leaf(c, bx, by, ang + rng.uniform(-0.08, 0.08), L * s * 2 * 0.5, rng, dark, lite, light, f)
    for _ in range(flowers):
        x, y = x0 + rng.uniform(60, 196), y0 + rng.uniform(80, 200)
        for i in range(5):
            b = i * TAU / 5 + 0.3
            c.leaf(x, y, b, 13 * s, 7 * s, T(S("#E9C43A")), T(S("#F7E27A")), vein=False)
        c.disc(x, y, 3.5 * s, T(S("#C98F22")))


def paint_leaves(name):
    rng = random.Random(12)
    c = k.Canvas(512)
    paint_spray(c, 0, 0, rng, 1.06)
    paint_spray(c, 256, 0, rng, 0.82)
    paint_spray(c, 0, 256, rng, 1.0, flowers=2)
    paint_spray(c, 256, 256, rng, 0.94)
    return c.image(name)


FRUIT = [("#D2402B", "#B02E22", "#EE7056"),   # red
         ("#E0612F", "#C24722", "#F3955E"),   # orange-red
         ("#9DBB4E", "#78963A", "#C3D97A")]   # green
STEM_U = (0.75, 0.25)  # (the picture's last quarter: the stems' green)


def paint_fruit(name):
    """The tomatoes' picture, in four columns (u): red, orange-red, green, and the stems'
    plain green. In each tomato column, u goes round the tomato and v up it: darker
    underneath, lighter on top, soft lighter streaks (its gentle ribs), and the calyx's
    five-pointed green star round the top."""
    N = 256
    c = k.Canvas(N)
    W = N // 4
    v = ((np.arange(N, dtype=np.float32) + 0.5) / N)[:, None]
    u = ((np.arange(W, dtype=np.float32) + 0.5) / W)[None, :]
    for col, (mid, deep, pale) in enumerate(FRUIT):
        mid, deep, pale = S(mid), S(deep), S(pale)
        t = np.clip(v, 0, 1)[..., None]
        base = deep + (mid - deep) * np.clip(t * 2.2, 0, 1) + (pale - mid) * np.clip((t - 0.55) * 1.4, 0, 0.55)
        rib = (0.5 + 0.5 * np.cos(u * TAU * 5))[..., None]   # (five soft ribs)
        img = base * (0.94 + 0.08 * rib)
        img = np.broadcast_to(img, (N, W, 3)).copy()
        # the calyx: a five-pointed star round the top
        phase = (u * 5) % 1.0
        point = (1 - np.abs(2 * phase - 1)) ** 1.6
        edge = 0.905 - 0.115 * point
        a = np.clip((v - edge) / 0.012 + 0.5, 0, 1)[..., None]
        green = mix(S("#3F7524"), S("#7EAE45"), np.clip((1 - v) / 0.2, 0, 1)[..., None] * point[..., None] * 1.2)
        img = img * (1 - a) + green * a
        # the stalk's foot at the very top
        tip = np.clip((v - 0.975) / 0.01 + 0.5, 0, 1)[..., None]
        img = img * (1 - tip) + S("#4B7C2A") * tip
        c.img[:, col * W:(col + 1) * W, :3] = img
        c.img[:, col * W:(col + 1) * W, 3] = 1.0
    # the stems' column: green, a little lighter on one side
    stem = mix(S("#3E6E25"), S("#6E9E3E"), (0.5 + 0.5 * np.sin(u * TAU))[..., None])
    c.img[:, 3 * W:, :3] = np.broadcast_to(stem, (N, W, 3))
    c.img[:, 3 * W:, 3] = 1.0
    return c.image(name)


def paint_pole(name):
    """Pale hazel/bamboo-like wood that tiles: u round the pole, v along it; long grain
    lines, a few darker nodes and flecks."""
    rng = random.Random(6)
    N = 128
    c = k.Canvas(N)
    base, dark, light = S("#B98E5C"), S("#8A6440"), S("#D8B587")
    c.fill(T(base))
    s = c.s

    def wrapped(fn):
        for dx in (-N, 0, N):
            for dy in (-N, 0, N):
                fn(dx, dy)
    for _ in range(14):
        x = rng.uniform(0, N)
        col = T(mix(base, dark if rng.random() < 0.5 else light, rng.uniform(0.4, 0.8)))
        w = rng.uniform(3, 8) * s
        wrapped(lambda dx, dy: c.stroke(x + dx, dy - 2, x + dx + rng.uniform(-3, 3), N + dy + 2, w, w, col, soft=4.0))
    for _ in range(2):
        y = rng.uniform(10, N - 10)
        wrapped(lambda dx, dy: c.stroke(dx - 2, y + dy, N + dx + 2, y + dy, 10 * s, 10 * s, T(mix(base, dark, 0.7)), soft=5.0))
        wrapped(lambda dx, dy: c.stroke(dx - 2, y + dy + 5 * s, N + dx + 2, y + dy + 5 * s, 6 * s, 6 * s, T(mix(base, light, 0.6)), soft=4.0))
    for _ in range(20):
        x, y = rng.uniform(0, N), rng.uniform(0, N)
        wrapped(lambda dx, dy: c.stroke(x + dx, y + dy, x + dx, y + dy + rng.uniform(6, 16) * s, 2.5 * s, 1.5 * s, T(dark), soft=1.6))
    return c.image(name)


def tomato(p, r, col, fruit, rng):
    """A tomato: round, a little flattened, a dimple on top (where the calyx is painted),
    soft ribs; its colour from the picture's column `col`."""
    prof = [(0.0, -0.8), (0.8, -0.58), (1.0, -0.02), (0.74, 0.56), (0.24, 0.74), (0.0, 0.66)]
    o = k.lathe([(a * r, b * r) for a, b in prof], fruit, at=tuple(p), sides=9, wave=(5, 0.035), name="tomato",
                rot=(rng.uniform(-0.25, 0.25), rng.uniform(-0.25, 0.25), rng.uniform(0, TAU)))
    remap_uv(o, col * 0.25, 0.25)
    return o


def tomato_tripod():
    k.empty_scene()
    rng = random.Random(17)
    wood = k.picture_material("tomato_pole_wood", paint_pole("tomato_pole_paint"), cutout=False, rough=0.85, two_sided=False)
    twine = k.material("tomato_twine", "#D9BF8C", "cloth")
    leaves = k.picture_material("tomato_leaf_own", paint_leaves("tomato_leaf_paint"), cutout=True, rough=0.8, two_sided=False)
    fruit = k.picture_material("tomato_fruit_own", paint_fruit("tomato_fruit_paint"), cutout=False, rough=0.6, two_sided=False)

    apex = Vector((0, 0, APEX))
    feet = [Vector((math.cos(a) * BASE_R, math.sin(a) * BASE_R, -0.02)) for a in POLES]

    # the poles: from their feet (a little into the soil) up past the tie
    for f in feet:
        d = apex - f
        L = (POLE_TOP - f.z) / d.normalized().z
        path, radii = [], []
        bow = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), 0)) * 0.012
        for i in range(5):
            t = i / 4
            path.append(f + d.normalized() * L * t + bow * math.sin(math.pi * t))
            radii.append(0.017 - 0.004 * t)
        k.branch(path, radii, wood, sides=6, tile=0.5, cap=True, name="pole")

    # the twine: wound round the crossing, a loose end hanging
    path = []
    for i in range(15):
        t = i / 14
        a = t * TAU * 2.6
        path.append(apex + Vector((math.cos(a) * 0.03, math.sin(a) * 0.03, -0.035 + t * 0.07)))
    k.tube(path, [0.006] * 15, twine, sides=4, name="twine")
    end = [path[-1], path[-1] + Vector((0.02, -0.03, -0.04)), path[-1] + Vector((0.025, -0.045, -0.1))]
    k.tube(end, [0.005, 0.004, 0.0], twine, sides=4, name="twine_end")

    def pole_at(pi, t):
        """A point up pole pi, t from its foot (0) to the tie (1)."""
        return feet[pi] + (apex - feet[pi]) * t

    # the vine's stems: one winding up each pole from the soil, almost to the tie
    stem_objs = []
    for pi in range(3):
        path, radii = [], []
        for i in range(10):
            t = 0.02 + 0.84 * i / 9
            a = POLES[pi] + pi * 2.0 + t * 15.0
            path.append(pole_at(pi, t) + Vector((math.cos(a), math.sin(a), 0)) * 0.026)
            radii.append(0.011 - 0.006 * t)
        stem_objs.append(k.branch(path, radii, fruit, sides=4, tile=1.0, name="stem"))

    cards = Cards()

    def soft_at(c0):
        c0 = Vector(c0)

        def f(q):
            d = Vector(q) - c0
            n = d.normalized() if d.length > 1e-6 else UP.copy()
            return (n + UP * 0.5).normalized()
        return f

    def clump(centre, out, n, half):
        """A few leaf cards round a point on the vine, opening outwards and up."""
        centre, out = Vector(centre), Vector(out).normalized()
        side = UP.cross(out).normalized()
        soft = soft_at(centre - out * 0.12)
        for i in range(n):
            t = (i - (n - 1) / 2) / max(n - 1, 1)
            nrm = (out + side * t * 1.5 + UP * rng.uniform(0.2, 0.6)).normalized()
            p = centre + nrm * 0.05 + side * t * 0.06 + UP * rng.uniform(-0.03, 0.03)
            roll = rng.random()
            part = 2 if roll < 0.15 else (3 if roll < 0.45 else 0)
            cards.facing(p, nrm, half * rng.uniform(0.9, 1.1), math.pi + rng.uniform(-0.7, 0.7), quarter(part), soft)

    # leaf clumps along each pole's vine, either side in turn, open gaps between them;
    # the faces between the poles stay mostly open (you see through to the far poles)
    sides_used = {}
    for pi in range(3):
        radial = Vector((math.cos(POLES[pi]), math.sin(POLES[pi]), 0))
        tang = Vector((-radial.y, radial.x, 0))
        t = 0.1 + pi * 0.03
        j = 0
        while t < 0.88:
            sgn = 1 if (j + pi) % 2 == 0 else -1
            sides_used[(pi, round(t, 2))] = sgn
            c0 = pole_at(pi, t) + tang * sgn * 0.07 + radial * 0.02
            clump(c0, radial + tang * sgn * 0.9, 2 if t > 0.25 else 3, 0.13 * (1 - 0.25 * t))
            t += rng.uniform(0.15, 0.19)
            j += 1
    # a couple reaching into each face low down, where a plant is bushiest
    for pi in range(3):
        fa = POLES[pi] + math.pi / 3
        out = Vector((math.cos(fa), math.sin(fa), 0))
        mid = (pole_at(pi, 0.2) + pole_at((pi + 1) % 3, 0.2)) / 2
        clump(mid * 0.85 + (pole_at(pi, 0.2) - mid) * 0.3 + UP * 0.02, out, 2, 0.12)
    # a tuft just under the tie
    for i in range(3):
        a = POLES[i] + math.pi / 3
        out = Vector((math.cos(a), math.sin(a), 0))
        cards.facing(apex + out * 0.06 - UP * 0.12, out + UP * 0.8, 0.09, math.pi + rng.uniform(-0.5, 0.5), quarter(0), soft_at(apex - UP * 0.2))

    # the tomatoes: trusses hanging in the open on the outside of each pole's vine, at
    # every height, on the side away from that height's leaf clump
    trusses = []
    for pi in range(3):
        for j, t in enumerate((0.2, 0.36, 0.52, 0.68)):
            trusses.append((pi, t + pi * 0.025 + rng.uniform(-0.03, 0.03), 1 if (pi + j) % 2 else -1, 3 if j % 2 == 0 else 2))
    count = 0
    greens = {5, 17}  # (very few green ones)
    for ti, (pi, t, sgn, n) in enumerate(trusses):
        radial = Vector((math.cos(POLES[pi]), math.sin(POLES[pi]), 0))
        tang = Vector((-radial.y, radial.x, 0))
        out = (radial * 0.8 + tang * sgn * 0.6).normalized()
        side = UP.cross(out).normalized()
        hang = pole_at(pi, t) + out * 0.1 - UP * 0.02
        spots = [(-0.036, 0.0), (0.036, -0.012), (0.0, -0.062)][:n]
        for m, (sx, sz) in enumerate(spots):
            r = rng.uniform(0.033, 0.037)
            p = hang + side * sx + UP * sz + out * rng.uniform(-0.01, 0.01)
            col = 2 if count in greens else (1 if rng.random() < 0.22 else 0)
            tomato(p, r, col, fruit, rng)
            count += 1
        # the truss's stalk, from the vine out over the fruit
        root = pole_at(pi, t) + out * 0.03 + UP * 0.07
        tip = hang + UP * 0.035
        st = k.tube([root, (root + tip) / 2 + UP * 0.02, tip], [0.007, 0.006, 0.004], fruit, sides=3, name="truss")
        st.data.uv_layers.new(name="UVMap")
        stem_objs.append(st)
    for o in stem_objs:
        for d in o.data.uv_layers[0].data:
            d.uv = (0.76 + (d.uv[0] % 1.0) * 0.22, 0.5)
    print(f"SUNRISE-MODEL tomatoes={count} trusses={len(trusses)}")
    cards.done(leaves, "leaves")
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    return finish("crop_tomato_tripod", {"tomato_leaf_own"}, cards.normals, budget=3000)


carrot()
tomato_tripod()
