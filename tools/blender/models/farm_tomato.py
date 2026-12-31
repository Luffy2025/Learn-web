"""The farm's own tomatoes (docs/design/GARDEN_FARM_REWORK_PRD.md: stage 2a's benchmark, approved 30 December 2026): a copy of Lantern Cove's
tomato tripod (cove_crops_vine.py, which stays as it is) reworked to the farm's readability rules. A Model Script:
see docs/BLENDER.md. Makes:

  farm_tomato_tripod   three slim poles leaning together, tied near the top, about 1.5 m tall, a full leafy cone
                       of vine round them (fewer, bigger leaf sprays in a narrow olive-to-meadow green range) and
                       a few clusters of big glossy red tomatoes hanging on its outside, bigger than life and the
                       brightest thing on it (seen from the farm's slanted view above). Pivot at the bottom middle.
  farm_tomato_tripod_leafy  its young look (the farm rework's stage 3a1, PRD R9): the same poles and twine, the young vine
                       only low on them (leaves to about a quarter of the way up), no flowers, no fruit.
  farm_tomato_tripod_bloom  its growing look: the vine about two thirds up, clusters of small yellow flowers (bigger than
                       life) and small green tomatoes (never red), the top of the poles still bare.

Materials (each with its final colour: the game keeps them; new names, so Lantern Cove's are untouched):
  farm_tomato_pole_wood   the poles: painted pale hazel wood
  farm_tomato_twine       the twine
  farm_tomato_leaf_own    painted leaf sprays on cut-out cards (back to back, soft normals)
  farm_tomato_fruit_own   the tomatoes (painted, a soft shine on top), the vine's stems and the flowers (the stems'
                          column's top: yellow; the stems use only its middle row, so the ripe look is as before)
(the same four, the same pictures, in all three looks)

Registry: garden.farm_tomato_tripod (and its stages). Build it:  tools\\blender\\make-model.ps1 farm_tomato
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


# ===========================================================================
# The staked tomato

APEX = 1.34       # where the poles cross and are tied
POLE_TOP = 1.47
BASE_R = 0.5      # the poles' feet, round the middle (about 0.87 m between them)
POLES = [TAU * i / 3 + math.pi / 2 for i in range(3)]

# (a narrow light-to-dark range: olive to meadow green, nothing over-bright: the fruit is the brightest thing)
LEAF_DARK, LEAF_LIGHT = S("#5C8838"), S("#9FC060")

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
        c.stroke(xa, ya, xb, yb, 6 * s, 4 * s, T(S("#557A2E") * light), soft=1.4)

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
            jagged_leaflet(c, px, py, la, Ll * 1.15, Ll * 0.8, mix(dark, lite, m * 0.3) * f, mix(dark, lite, 0.55 + m * 0.45) * f)
    px, py, a = at(0.9)
    Ll = L * 0.4
    jagged_leaflet(c, px, py, a, Ll, Ll * 0.78, mix(dark, lite, 0.25) * f, mix(dark, lite, 0.9) * f)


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
    paint_spray(c, 0, 0, rng, 1.04)
    paint_spray(c, 256, 0, rng, 0.9)
    paint_spray(c, 0, 256, rng, 1.0, flowers=2)
    paint_spray(c, 256, 256, rng, 0.96)
    return c.image(name)


FRUIT = [("#E8402A", "#B22A1E", "#FF8C6C"),   # red (the brightest thing on the plant)
         ("#F0602A", "#C44220", "#FFA272"),   # orange-red
         ("#9DBB4E", "#78963A", "#C3D97A")]   # green (only one, low down)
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
        # a soft painted shine high on one side (storybook gloss: reads as a shiny tomato from far off)
        if col < 2:
            du = np.minimum(np.abs(u - 0.3), 1 - np.abs(u - 0.3))
            sh = np.clip(1 - np.sqrt((du / 0.13) ** 2 + ((v - 0.7) / 0.1) ** 2), 0, 1) ** 1.5
            img = img + (S("#FFE2D2") - img) * (0.75 * sh[..., None])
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
    # its top (v 0.8 up, far from the stems' row): the flowers' yellow, deep golden at their middle to bright petals
    y0 = int(N * 0.8)
    t = np.clip((v[y0:] - 0.8) / 0.2, 0, 1)[..., None]
    c.img[y0:, 3 * W:, :3] = np.broadcast_to(mix(S("#D2901C"), S("#FFD83E"), np.clip(t * 1.6, 0, 1)), (N - y0, W, 3))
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


FLOWER_V = (0.83, 0.97)   # (the fruit picture's yellow: middle, petal tips)


def flower(bm, uv, p, n, R):
    """A tomato flower nodding out: five pointed yellow petals round a cone (its middle) pointing along n; made front
    and back (the fruit material is one-sided)."""
    n = Vector(n).normalized()
    t1 = n.cross(UP if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
    t2 = n.cross(t1)
    rim = []
    for i in range(10):
        a = TAU * i / 10
        r = R if i % 2 == 0 else R * 0.42
        back = 0.3 * R if i % 2 == 0 else 0.0
        rim.append(Vector(p) + (t1 * math.cos(a) + t2 * math.sin(a)) * r - n * back)
    for side in (1, -1):
        c = bm.verts.new(Vector(p) + n * (0.55 * R if side > 0 else -0.08 * R))
        vs = [bm.verts.new(q) for q in rim]
        for i in range(10):
            a, b = vs[i], vs[(i + 1) % 10]
            tri = [c, a, b] if side > 0 else [c, b, a]
            f = bm.faces.new(tri)
            for loop, vv in zip(f.loops, tri):
                tip = vv is not c and vs.index(vv) % 2 == 0
                loop[uv].uv = (0.87, FLOWER_V[0] if vv is c else (FLOWER_V[1] if tip else 0.92))


def tomato_tripod(stage="ripe"):
    """stage: "ripe" (farm_tomato_tripod: the approved benchmark, built exactly as before), "leafy" or "bloom"."""
    k.empty_scene()
    rng = random.Random(17)
    wood = k.picture_material("farm_tomato_pole_wood", paint_pole("farm_tomato_pole_paint"), cutout=False, rough=0.85, two_sided=False)
    twine = k.material("farm_tomato_twine", "#D9BF8C", "cloth")
    leaves = k.picture_material("farm_tomato_leaf_own", paint_leaves("farm_tomato_leaf_paint"), cutout=True, rough=0.85, two_sided=False)
    fruit = k.picture_material("farm_tomato_fruit_own", paint_fruit("farm_tomato_fruit_paint"), cutout=False, rough=0.32, two_sided=False)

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
    reach = {"ripe": 0.84, "bloom": 0.6, "leafy": 0.27}[stage]  # (how far up the vine has climbed)
    for pi in range(3):
        path, radii = [], []
        for i in range(10):
            t = 0.02 + reach * i / 9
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
            if stage == "leafy" and part == 2:
                part = 0  # (that quarter's spray has flowers painted on it: none yet)
            cards.facing(p, nrm, half * rng.uniform(0.9, 1.1), math.pi + rng.uniform(-0.7, 0.7), quarter(part), soft)

    # (the farm's look: a full leafy cone, not an open frame: bigger sprays round each pole and filling the faces
    # between them at every height, so its outline reads as one green cone at the farm window's size)
    for pi in range(3):
        radial = Vector((math.cos(POLES[pi]), math.sin(POLES[pi]), 0))
        tang = Vector((-radial.y, radial.x, 0))
        t = 0.15 + pi * 0.03
        j = 0
        top_t = {"ripe": 0.86, "bloom": 0.64, "leafy": 0.3}[stage]
        while t < top_t:
            sgn = 1 if (j + pi) % 2 == 0 else -1
            c0 = pole_at(pi, t) + tang * sgn * 0.06 + radial * 0.03
            clump(c0, radial + tang * sgn * 0.7, 3, 0.16 * (1 - 0.3 * t) * (0.85 if stage == "leafy" else 1.0))
            t += rng.uniform(0.17, 0.21)
            j += 1
    for pi in range(3):
        fa = POLES[pi] + math.pi / 3
        out = Vector((math.cos(fa), math.sin(fa), 0))
        for t, n, half in ((0.18, 3, 0.15), (0.42, 3, 0.15), (0.66, 2, 0.13)):
            if t > top_t:
                continue
            mid = (pole_at(pi, t) + pole_at((pi + 1) % 3, t)) / 2
            clump(mid + out * 0.02 + UP * rng.uniform(-0.02, 0.02), out, n, half)
    if stage != "ripe":
        return tripod_young(stage, rng, fruit, leaves, cards, stem_objs, pole_at)
    # a tuft just under the tie
    for i in range(3):
        a = POLES[i] + math.pi / 3
        out = Vector((math.cos(a), math.sin(a), 0))
        cards.facing(apex + out * 0.06 - UP * 0.12, out + UP * 0.8, 0.12, math.pi + rng.uniform(-0.5, 0.5), quarter(0), soft_at(apex - UP * 0.2))

    # the tomatoes: fewer, much bigger (bigger than life: the farm reads them from above), in clear clusters of
    # three hanging on the cone's outside, on each pole and in each face, red the brightest thing on it
    trusses = []
    for pi in range(3):
        trusses.append((pi, POLES[pi], 0.34 + pi * 0.03 + rng.uniform(-0.02, 0.02), 1 if pi % 2 else -1, 3))
        for t in (0.2, 0.52):  # (two in each face: red all round the cone, whichever way it's seen)
            trusses.append((pi, POLES[pi] + math.pi / 3, t + rng.uniform(-0.03, 0.03), 0, 3))
    count = 0
    greens = {1}  # (just one green, low down)
    for ti, (pi, ang, t, sgn, n) in enumerate(trusses):
        radial = Vector((math.cos(ang), math.sin(ang), 0))
        tang = Vector((-radial.y, radial.x, 0))
        out = (radial * 0.85 + tang * sgn * 0.5).normalized()
        side = UP.cross(out).normalized()
        if sgn == 0:  # (in a face: between this pole and the next)
            base = (pole_at(pi, t) + pole_at((pi + 1) % 3, t)) / 2
        else:
            base = pole_at(pi, t)
        hang = base + out * 0.23 - UP * 0.02
        spots = [(-0.05, 0.0), (0.05, -0.018), (0.0, -0.085)][:n]
        for m, (sx, sz) in enumerate(spots):
            r = rng.uniform(0.05, 0.056) * (1 - 0.15 * t)
            p = hang + side * sx + UP * sz + out * rng.uniform(0.0, 0.02)
            col = 2 if count in greens else (1 if rng.random() < 0.25 else 0)
            tomato(p, r, col, fruit, rng)
            count += 1
        # the truss's stalk, from the vine out over the fruit
        root = base + out * 0.08 + UP * 0.09
        tip = hang + UP * 0.05
        st = k.tube([root, (root + tip) / 2 + UP * 0.02, tip], [0.007, 0.006, 0.004], fruit, sides=3, name="truss")
        st.data.uv_layers.new(name="UVMap")
        stem_objs.append(st)
    for o in stem_objs:
        for d in o.data.uv_layers[0].data:
            d.uv = (0.76 + (d.uv[0] % 1.0) * 0.22, 0.5)
    print(f"SUNRISE-MODEL tomatoes={count} trusses={len(trusses)}")
    cards.done(leaves, "leaves")
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    return finish("farm_tomato_tripod", {"farm_tomato_leaf_own"}, cards.normals, budget=3000)


def tripod_young(stage, rng, fruit, leaves, cards, stem_objs, pole_at):
    """The young and growing looks' own parts: growing gets clusters of small yellow flowers higher up and of small green
    tomatoes lower down (each cluster on its stalk, as the ripe one's trusses); young has none."""
    if stage == "bloom":
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        trusses = []
        for pi in range(3):
            trusses.append((pi, POLES[pi], 0.27 + pi * 0.02, 1 if pi % 2 else -1, "green"))
            trusses.append((pi, POLES[pi], 0.5 + pi * 0.02, -1 if pi % 2 else 1, "flower"))
            trusses.append((pi, POLES[pi] + math.pi / 3, 0.2 + rng.uniform(-0.02, 0.02), 0, "green"))
            trusses.append((pi, POLES[pi] + math.pi / 3, 0.44 + rng.uniform(-0.02, 0.02), 0, "flower"))
        for pi, ang, t, sgn, kind in trusses:
            radial = Vector((math.cos(ang), math.sin(ang), 0))
            tang = Vector((-radial.y, radial.x, 0))
            out = (radial * 0.85 + tang * sgn * 0.5).normalized()
            side = UP.cross(out).normalized()
            base = (pole_at(pi, t) + pole_at((pi + 1) % 3, t)) / 2 if sgn == 0 else pole_at(pi, t)
            hang = base + out * 0.2 - UP * 0.02
            if kind == "green":
                for sx, sz in ((-0.035, 0.0), (0.035, -0.012), (0.0, -0.06)):
                    tomato(hang + side * sx + UP * sz, rng.uniform(0.03, 0.035), 2, fruit, rng)
            else:
                for sx, sz in ((-0.055, 0.01), (0.0, -0.03), (0.055, 0.0), (0.015, 0.045)):
                    flower(bm, uv, hang + side * sx + UP * sz, out + UP * 0.35 - side * sx * 4, 0.032)
            root = base + out * 0.08 + UP * 0.07
            tip = hang + UP * 0.04
            st = k.tube([root, (root + tip) / 2 + UP * 0.02, tip], [0.006, 0.005, 0.0035], fruit, sides=3, name="truss")
            st.data.uv_layers.new(name="UVMap")
            stem_objs.append(st)
        me = bpy.data.meshes.new("flowers")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new("flowers", me)
        bpy.context.scene.collection.objects.link(o)
        me.materials.append(fruit)
    for o in stem_objs:
        for d in o.data.uv_layers[0].data:
            d.uv = (0.76 + (d.uv[0] % 1.0) * 0.22, 0.5)
    cards.done(leaves, "leaves")
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md: the same poles)
    return finish("farm_tomato_tripod_" + stage, {"farm_tomato_leaf_own"}, cards.normals, budget=2800)


tomato_tripod()
tomato_tripod("leafy")
tomato_tripod("bloom")

