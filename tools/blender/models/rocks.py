"""Rocks (game id: nature.rock). A Model Script: see docs/BLENDER.md and
docs/SUNRISE_NATURE_ART.md (section 6). Makes:

  rock_boulder        a chunky boulder: big flat faces, softly rounded edges
  rock_boulder_round  a rounder, smoother one
  rock_mossy          a boulder with a thick cushion of moss over its top
  rock_slab           a low, wide flat stone (a stepping stone, a seat)
  rock_cluster        a big stone with smaller ones leaning on it, a bit of moss
  rock_pebbles        a scatter of small stones
  rock_crag           a layered, angular rock: ledges, like a piece of cliff
  rock_cairn          stones stacked on each other

Stylised like the reference pictures: not lumpy noise, not plain shapes,
but a few big facets (the outline of a pile of random points, wrapped
tight), the edges bevelled round. Painted blue-grey stone that repeats
(soft lighter and darker patches, a few cracks, specks), seen from the
side it faces most (box mapping). Moss is a separate thick cushion laid
over the faces that look up, painted with little strokes of green. All
keep their own colours in the game ("stone", "moss": not "leaves").

Build them:  tools\\blender\\make-model.ps1 rocks
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
UP = Vector((0, 0, 1))


def lin(h):
    return k.colour(h)[:3]


# --- the pictures ------------------------------------------------------------------

def paint_stone(name, size=512, seed=1, base="#ADAEB0", dark="#8B8E94", light="#CDCDCB", bright=1.25):
    """Stone that repeats both ways: soft blotches, light strokes, cracks, specks.
    bright: comes out lighter than the colours given (the game's light darkens
    painted pictures a lot, like bark)."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S, s = size, c.s
    b, d, l = (__import__("numpy").array(lin(x)) for x in (base, dark, light))
    c.fill(tuple(b))

    def wrap(fn):
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                fn(dx, dy)

    for _ in range(26):  # (soft big patches, lighter and darker)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        rx, ry = rng.uniform(40, 110) * s, rng.uniform(30, 80) * s
        col = tuple(b + ((l if rng.random() < 0.5 else d) - b) * rng.uniform(0.25, 0.5))
        a = rng.uniform(0, math.pi)
        wrap(lambda dx, dy: c.oval(x + dx, y + dy, rx, ry, col, soft=40.0, angle=a))
    for _ in range(30):  # (broad soft dabs, like a brush: lighter and darker)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        a = rng.uniform(-0.5, 0.5)
        rx, ry = rng.uniform(25, 55) * s, rng.uniform(10, 22) * s
        col = tuple(b + ((l if rng.random() < 0.6 else d) - b) * rng.uniform(0.15, 0.3))
        wrap(lambda dx, dy: c.oval(x + dx, y + dy, rx, ry, col, soft=24.0, angle=a))
    for _ in range(3):  # (a few fine cracks, wandering)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        a = rng.uniform(0, 2 * math.pi)
        col = tuple(d * 0.85)
        for _ in range(rng.randint(3, 5)):
            a += rng.uniform(-0.7, 0.7)
            L = rng.uniform(12, 30) * s
            x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L
            wrap(lambda dx, dy: c.stroke(x + dx, y + dy, x2 + dx, y2 + dy, 3.0 * s, 2.0 * s, col, soft=1.6))
            x, y = x2, y2
    for _ in range(70):  # (specks)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = tuple(b + ((d if rng.random() < 0.6 else l) - b) * 0.6)
        r = rng.uniform(1.2, 2.4) * s
        wrap(lambda dx, dy: c.disc(x + dx, y + dy, r, col, soft=1.5))
    c.img[..., :3] *= bright
    return c.image(name)


def paint_moss(name, size=256, seed=1):
    """Moss: soft little cushions, lit on top, darker between, with a few fine
    strokes for texture (not grass)."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    deep, mid, lit, tip = lin("#5A8236"), lin("#6C9840"), lin("#85B04E"), lin("#9DC260")
    c.fill(deep)

    def wrap(fn):
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                fn(dx, dy)

    for _ in range(320):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(3.5, 7) * c.s * 2
        wrap(lambda dx, dy: c.disc(x + dx, y + dy, r, mid, soft=8.0))
        wrap(lambda dx, dy: c.disc(x + dx + r * 0.2, y + dy + r * 0.25, r * 0.6, lit, soft=6.0))
    for _ in range(260):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        a = rng.uniform(0, 2 * math.pi)
        L = rng.uniform(3, 6) * c.s * 2
        col = tip if rng.random() < 0.5 else mid
        wrap(lambda dx, dy: c.stroke(x + dx, y + dy, x + dx + math.cos(a) * L, y + dy + math.sin(a) * L, 1.8 * c.s * 2, 0.6 * c.s * 2, col, soft=1.4))
    c.img[..., :3] *= 1.3  # (lighter: the game's light darkens it)
    return c.image(name)


# --- shapes --------------------------------------------------------------------------

def box_uv(o, tile=1.0, shift=(0.0, 0.0)):
    """Each face shows the picture from the side it faces most (no stretching)."""
    me = o.data
    uv = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    for f in me.polygons:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in f.loop_indices:
            p = o.matrix_world @ me.vertices[me.loops[li].vertex_index].co
            u, v = [(p.y, p.z), (p.x, p.z), (p.x, p.y)][ax]
            uv.data[li].uv = (u / tile + shift[0], v / tile + shift[1])


def hull(points, mat, name="rock", bevel=0.06, segments=2):
    """The outline of a pile of points, wrapped tight (big flat faces), the edges bevelled round."""
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    res = bmesh.ops.convex_hull(bm, input=bm.verts)
    for g in res.get("geom_interior", []):
        if isinstance(g, bmesh.types.BMVert):
            bm.verts.remove(g)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts, edges=bm.edges)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = segments
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(25)
        mod.harden_normals = False
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # (triangles and n-gons: keep faces as they are, the export makes triangles)
    return o


def stone_points(rng, size, n=16, squash_bottom=0.15, angular=0.0, top_flat=0.0):
    """Points round an egg of `size` (x, y, z half-sizes), z from 0 up: a stone
    resting on the ground (its bottom pressed flat). angular: towards a box
    (crags); top_flat: its top pressed flatter (slabs, ledges)."""
    sx, sy, sz = size
    pts = []
    for i in range(n):
        while True:
            d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1)))
            if d.length > 1e-3:
                break
        d.normalize()
        if angular:
            m = max(abs(d.x), abs(d.y), abs(d.z))
            d = d.lerp(d / m, angular)
        r = rng.uniform(0.82, 1.0)
        p = Vector((d.x * sx * r, d.y * sy * r, (d.z * 0.5 + 0.5) * sz * 2 * r))
        p.z = max(p.z, sz * 2 * squash_bottom * rng.uniform(0, 1)) if p.z < sz * 2 * squash_bottom else p.z
        if top_flat and p.z > sz * 2 * (1 - top_flat):
            p.z = sz * 2 * (1 - top_flat * rng.uniform(0.3, 0.6))
        pts.append(p)
    # (a ring on the ground, so it sits flat)
    for i in range(6):
        a = i / 6 * 2 * math.pi + rng.uniform(-0.3, 0.3)
        pts.append(Vector((math.cos(a) * sx * 0.82, math.sin(a) * sy * 0.82, 0.0)))
    return pts


def stone(rng, at, size, mat, turn=0.0, tilt=(0.0, 0.0), n=16, bevel=None, angular=0.0, top_flat=0.0, segments=2):
    pts = stone_points(rng, size, n=n, angular=angular, top_flat=top_flat)
    o = hull(pts, mat, bevel=bevel if bevel is not None else min(size) * 0.22, segments=segments)
    o.rotation_euler = (tilt[0], tilt[1], turn)
    o.location = at
    bpy.context.view_layer.update()
    return o


def moss_cap(o, mat, rng, up=0.5, thick=0.03, patchy=0.0, freq=2.0, lift=0.006, cuts=2):
    """A cushion of moss over the faces of `o` that look up (more than `up`):
    cut finer, then holes and a ragged edge where a noise says so (patchy:
    0 none, 1 a lot); its rim turned down onto the stone."""
    me = o.data
    mw = o.matrix_world
    nrm = mw.to_3x3()
    bm = bmesh.new()
    vmap = {}

    def vert(p):
        key = (round(p.x, 5), round(p.y, 5), round(p.z, 5))
        if key not in vmap:
            vmap[key] = bm.verts.new(p)
        return vmap[key]

    for f in me.polygons:
        if (nrm @ f.normal).normalized().z > up:
            try:
                bm.faces.new([vert(mw @ me.vertices[i].co) for i in f.vertices])
            except ValueError:
                pass
    if not bm.faces:
        bm.free()
        return None
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True)
    # (holes and a ragged edge: faces where the noise is low go; more go near the edge of the up-facing part)
    seed = Vector((rng.uniform(0, 50), rng.uniform(0, 50), 0))
    gone = []
    for f in bm.faces:
        c = f.calc_center_median()
        n = noise.noise(c * freq + seed) + 0.5 * noise.noise(c * freq * 2.7 + seed)
        if n < -0.15 + patchy * 0.6 - 0.35:
            gone.append(f)
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    if not bm.faces:
        bm.free()
        return None
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * (lift + thick * 0.5)
    # (the rim: turned down onto the stone, a little inwards, so it hugs it)
    edges = [e for e in bm.edges if e.is_boundary]
    ext = bmesh.ops.extrude_edge_only(bm, edges=edges)
    for v in [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co += -v.normal * thick * 0.2 - UP * thick * 0.9
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me2 = bpy.data.meshes.new("moss")
    bm.to_mesh(me2)
    bm.free()
    m = bpy.data.objects.new("moss", me2)
    bpy.context.scene.collection.objects.link(m)
    m.data.materials.append(mat)
    uv = me2.uv_layers.new(name="UVMap")
    for f in me2.polygons:
        for li in f.loop_indices:
            p = me2.vertices[me2.loops[li].vertex_index].co
            uv.data[li].uv = (p.x / 0.6, p.y / 0.6)
    return m


def materials(seed, moss=False, **colours):
    stone_m = k.picture_material("stone", paint_stone("stone_%d" % seed, 512, seed, **colours), cutout=False, rough=0.9, two_sided=False)
    moss_m = k.picture_material("moss", paint_moss("moss_%d" % seed, 256, seed), cutout=False, rough=1.0, two_sided=False) if moss else None
    return stone_m, moss_m


def done(name, objs_tile=0.9, budget=900):
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith("stone"):
            box_uv(o, objs_tile)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=38)


# --- the rocks ------------------------------------------------------------------------

# a chunky boulder
k.empty_scene()
rng = random.Random(1)
st, _ = materials(1)
stone(rng, (0, 0, 0), (0.62, 0.5, 0.42), st, n=14)
done("rock_boulder")

# a rounder, smoother boulder
k.empty_scene()
rng = random.Random(2)
st, _ = materials(2, base="#A8AAAE", light="#CDCECF")
stone(rng, (0, 0, 0), (0.55, 0.48, 0.36), st, n=26, segments=3)
done("rock_boulder_round")

# a boulder with a cushion of moss on top
k.empty_scene()
rng = random.Random(3)
st, mo = materials(3, moss=True)
o = stone(rng, (0, 0, 0), (0.6, 0.52, 0.44), st, n=16)
moss_cap(o, mo, rng, up=0.3, thick=0.05, patchy=0.25, freq=3.0)
done("rock_mossy", budget=1400)

# a low, wide slab
k.empty_scene()
rng = random.Random(4)
st, mo = materials(4, moss=True, base="#B0AFAC")
o = stone(rng, (0, 0, 0), (0.75, 0.55, 0.14), st, n=16, top_flat=0.25)
moss_cap(o, mo, rng, up=0.8, thick=0.03, patchy=0.6, freq=3.5)
done("rock_slab", budget=1000)

# a big stone with smaller ones leaning on it
k.empty_scene()
rng = random.Random(5)
st, mo = materials(5, moss=True)
big = stone(rng, (0, 0, 0), (0.5, 0.42, 0.4), st, n=16)
stone(rng, (0.55, -0.15, 0), (0.28, 0.24, 0.2), st, turn=0.7, tilt=(0.1, -0.15), n=12)
stone(rng, (-0.45, 0.32, 0), (0.22, 0.2, 0.15), st, turn=2.0, n=12)
stone(rng, (0.1, 0.5, 0), (0.15, 0.13, 0.1), st, turn=1.2, n=10)
moss_cap(big, mo, rng, up=0.55, thick=0.04, patchy=0.4, freq=3.5)
done("rock_cluster", budget=1700)

# a scatter of small stones
k.empty_scene()
rng = random.Random(6)
st, _ = materials(6, base="#ABACAF")
for j in range(7):
    a = j / 7 * 2 * math.pi + rng.uniform(-0.4, 0.4)
    r = rng.uniform(0.1, 0.45)
    s = rng.uniform(0.07, 0.14)
    stone(rng, (math.cos(a) * r, math.sin(a) * r, 0), (s * 1.2, s, s * 0.6), st, turn=rng.uniform(0, 6), n=9, segments=1)
done("rock_pebbles", objs_tile=0.6, budget=900)

# a layered crag: ledges stacked a little out of line, moss on the steps
k.empty_scene()
rng = random.Random(7)
st, mo = materials(7, moss=True, base="#A6A8AB", dark="#80848A")
layers = []
z = 0.0
for j, (w, d, h) in enumerate(((0.62, 0.5, 0.42), (0.5, 0.42, 0.4), (0.36, 0.32, 0.34))):
    o = stone(rng, (0.12 * j + rng.uniform(-0.04, 0.04), rng.uniform(-0.05, 0.05), z), (w, d, h / 2), st, turn=rng.uniform(-0.25, 0.25), n=14, angular=0.85, top_flat=0.3, bevel=0.04)
    layers.append(o)
    z += h * 0.85
for o in layers:
    moss_cap(o, mo, rng, up=0.8, thick=0.03, patchy=0.55, freq=4.0)
done("rock_crag", budget=1800)

# stones stacked up (a cairn)
k.empty_scene()
rng = random.Random(8)
st, mo = materials(8, moss=True, base="#AEADAB")
z = 0.0
for j, s in enumerate((0.36, 0.29, 0.23, 0.17, 0.12)):
    h = s * 0.42
    stone(rng, (rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), z), (s, s * 0.85, h), st, turn=rng.uniform(0, 6), tilt=(rng.uniform(-0.06, 0.06), rng.uniform(-0.06, 0.06)), n=14, top_flat=0.3, segments=2)
    z += h * 1.75
done("rock_cairn", budget=1400)
