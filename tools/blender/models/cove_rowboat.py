"""Lantern Cove's rowing boat, tied at the dock (section 11: docs/design/lantern-cove/section-11/11A-jetty.png,
the boat from above on the dock's east side, and 11B-arrival.png, the boat close up at the lower right).
A Model Script: see docs/BLENDER.md. Makes:

  rowboat_cove   a small clinker-built wooden rowing boat, only to look at (not rideable): 4.2 m long,
                 1.6 m wide, 0.6 m deep at the rim amidships (made bigger than in the pictures, as the
                 product owner asked). Four overlapping planks a side with a darker top strake and a
                 chunky rim, a pointed raked bow with a stem post and an iron ring, a small flat
                 transom stern; two thwarts (seats), three bottom boards, two oars lying inside along
                 the length (blades to the stern), and a short rope from the bow ring coiled on the
                 front thwart (the game can't stretch a rope to the dock).
                 Warm muted honey timber, darker plank lines, lighter worn edges.
                 Bow towards +Y (Blender). Origin: the boat's middle at its WATERLINE: the keel is
                 0.24 m below it; the game sets it at the sea's surface.

The same family as cove_bench.py / cove_dining.py: one painted wood picture at 1 picture a metre, its
grain along the boat, times a vertex colour that carries the hue (outside, rim, inside), the plank
lines and the soft occlusion.

Materials: rowboat_wood, rowboat_rope, rowboat_iron.

Build it:  pwsh -NoProfile -File tools/blender/make-model.ps1 cove_rowboat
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


def lin(h, light=1.0):
    return tuple(min(1.0, c * light) for c in k.colour(h)[:3])


# --- the wood picture (as cove_bench.py's, paler: the vertex colour brings the hue) -----------------

def _wrapped(c, fn):
    for dx in (-c.size, 0, c.size):
        fn(dx)


def paint_wood(name, seed=7, size=512):
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    base, dark, light = np.array(lin("#F2E7D6")), np.array(lin("#C9B49A")), np.array(lin("#FBF5EA"))
    c.fill(tuple(base))

    def wavy(x0, width, col, amp, phase, soft, y_from=0.0, y_to=1.0):
        steps = 32
        i0, i1 = int(steps * y_from), int(steps * y_to)
        for i in range(i0, i1):
            y0, y1 = S * i / steps, S * (i + 1) / steps
            xa = x0 + amp * math.sin(TAU * i / steps + phase)
            xb = x0 + amp * math.sin(TAU * (i + 1) / steps + phase)
            w = width * (0.8 + 0.2 * math.sin(TAU * 2 * i / steps + phase * 3))
            if y_to - y_from < 1.0:
                w *= math.sin(math.pi * (i - i0 + 0.5) / max(1, i1 - i0))
            _wrapped(c, lambda dx: c.stroke(xa + dx, y0 - 2, xb + dx, y1 + 2, w, w, tuple(col), soft=soft))

    for _ in range(10):  # broad bands
        t = rng.uniform(-0.12, 0.12)
        col = base + ((light if t > 0 else dark) - base) * abs(t) * 1.6
        wavy(rng.uniform(0, S), rng.uniform(30, 90), col, rng.uniform(4, 14), rng.uniform(0, TAU), 14.0)
    for _ in range(10):  # soft painted grain lines
        col = base + (dark - base) * rng.uniform(0.3, 0.5)
        wavy(rng.uniform(0, S), rng.uniform(3.0, 6.0), col, rng.uniform(3, 10), rng.uniform(0, TAU), 3.5)
    for _ in range(9):  # light streaks
        col = base + (light - base) * rng.uniform(0.3, 0.5)
        y0 = rng.uniform(0, 0.7)
        wavy(rng.uniform(0, S), rng.uniform(6, 12), col, rng.uniform(3, 8), rng.uniform(0, TAU), 6.0, y0, y0 + rng.uniform(0.15, 0.3))
    for _ in range(5):  # checks
        y0 = rng.uniform(0, 0.8)
        wavy(rng.uniform(0, S), rng.uniform(2.0, 3.0), base + (dark - base) * 0.85, rng.uniform(1, 3), rng.uniform(0, TAU), 1.2,
             y0, y0 + rng.uniform(0.08, 0.2))
    for _ in range(2):  # knots
        x, y = rng.uniform(0, S), rng.uniform(S * 0.15, S * 0.85)
        _wrapped(c, lambda dx: c.oval(x + dx, y, 9, 26, tuple(base + (dark - base) * 0.25), soft=8.0))
        _wrapped(c, lambda dx: c.oval(x + dx, y, 4, 11, tuple(base + (dark - base) * 0.5), soft=5.0))
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    fibre = 0.5 + 0.5 * np.sin(xx * 1.7 + np.sin(yy * TAU / S * 3) * 3.0)
    c.img[..., :3] *= (0.96 + 0.05 * fibre)[..., None]
    c.img[..., 3] = 1.0
    return c.image(name)


def shaded_picture_material(name, image, kind="wood"):
    """The picture times the vertex colour: a base-colour texture plus COLOR_0."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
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
    rough, metal = k.KINDS[kind]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    k._materials[name] = m
    return m


# --- colours -------------------------------------------------------------------------------------
OUT = np.array(lin("#D29E68"))     # the outside planks: warm honey brown
TOP = np.array(lin("#B47C4C"))     # the top strake: a little darker
RIM = np.array(lin("#8E5C38"))     # the top strake and rim: darker
INSIDE = np.array(lin("#DDB683"))  # inside: paler honey
SEAT = np.array(lin("#D6AA77"))
OAR = np.array(lin("#E0BD8E"))
BOARD = np.array(lin("#C99C68"))


def rgba(c, m=1.0):
    c = np.clip(np.asarray(c) * m, 0, 1)
    return (float(c[0]), float(c[1]), float(c[2]), 1.0)


# --- the hull's lines -----------------------------------------------------------------------------
HALF = 1.97       # half the hull's length (4.2 m with the stem and ring)
BMAX = 0.8        # half the beam at the rim (1.6 m)
BTRANS = 0.52     # half the transom's width at the rim
SHEER = 0.36      # the rim amidships, above the waterline
KEEL = -0.24      # the keel amidships, below it (0.6 m deep)
LAP = 0.024       # how far each plank's lower edge stands out (clinker)
SKIN = 0.032      # plank thickness
RIM_OUT, RIM_IN, RIM_UP = 0.018, 0.06, 0.03
STRAKES = (0.35, 0.6, 0.75, 0.88)
N_ST = 14


def beam(t):
    c = -0.15
    if t <= c:
        u = (c - t) / (1 + c)
        return BMAX - (BMAX - BTRANS) * u * u
    u = (t - c) / (1 - c)
    return max(0.0, BMAX * (1 - u ** 2.3))


def sheer(t):
    return SHEER + 0.3 * max(0.0, t) ** 2.2 + 0.12 * max(0.0, -t) ** 2.2


def keel(t):
    return KEEL + 0.07 * max(0.0, -t) ** 2 + 0.36 * max(0.0, t) ** 3.5


def fade(t):
    return min(1.0, beam(t) / 0.16)


def section(t, s, off):
    """A point on the right side of the hull at station t (-1 stern .. 1 bow), s (0 keel .. 1 rim),
    pushed `off` out along the surface's normal. Returns (x, y, z)."""
    B, zs, zk = beam(t), sheer(t), keel(t)
    D = zs - zk

    def base(s_):
        # (to 72 degrees, not 90: the sides flare out to the rim)
        am = 0.8 * math.pi / 2
        a = max(0.0, min(1.0, s_)) * am
        return B * (math.sin(a) / math.sin(am)) ** 0.72, zk + D * ((1 - math.cos(a)) / (1 - math.cos(am))) ** 0.95

    x, z = base(s)
    x0, z0 = base(s - 0.002)
    x1, z1 = base(s + 0.002)
    dx, dz = x1 - x0, z1 - z0
    n = math.hypot(dx, dz) or 1.0
    nx, nz = (dz / n, -dx / n) if s > 0.001 else (0.0, -1.0)
    f = fade(t)
    x = max(0.0, x + nx * off * f)
    z = z + nz * off * (f if off > 0 else max(f, 0.35))
    return x, y_at(t, (z - zk) / D), z


def y_at(t, h):
    """The stem rakes forward going up, the transom leans back a little."""
    return HALF * t + 0.16 * max(0.0, t) ** 3 * h - 0.07 * max(0.0, -t) ** 6 * h


def chain(t):
    """One side's cross-section: up the outside (clinker laps), over the rim, down the inside.
    Each point: (x, y, z, tag)."""
    pts = [(*section(t, 0, LAP), ("out", 0.0, 1))]
    for s in STRAKES:
        pts.append((*section(t, s, 0), ("out", s, 0)))     # a plank's upper edge, tucked behind the next
        pts.append((*section(t, s, LAP), ("out", s, 1)))   # the next plank's lower edge, standing out
    x, y, z = section(t, 1, 0)
    pts.append((x, y, z, ("out", 1.0, 0)))
    f = fade(t)
    zs = sheer(t)
    pts.append((x + RIM_OUT * f, y, zs + RIM_UP, ("rim", "out")))
    pts.append((max(0.0, x - RIM_IN * f), y, zs + RIM_UP, ("rim", "top")))
    pts.append((max(0.0, x - RIM_IN * f), y, zs - 0.04, ("rim", "in")))
    for s in (0.7, 0.4, 0.0):
        pts.append((*section(t, s, -SKIN), ("in", s)))
    return pts


def stations():
    return [-1 + 2 * (i / (N_ST - 1)) ** 1.0 for i in range(N_ST)]


# --- parts -----------------------------------------------------------------------------------------
def new_mesh_obj(name, bm, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def hull(wood):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    col = bm.loops.layers.color.new("Col")
    rows = []
    for t in stations():
        right = chain(t)
        left = [(-x, y, z, tag) for x, y, z, tag in right]
        # a ring: outer keel -> right side up, over the rim, down inside -> inner keel -> left inside up,
        # over the rim, down outside (the two keel points shared)
        ring = right + left[-2:0:-1]
        rows.append([(bm.verts.new((x, y, z)), tag) for x, y, z, tag in ring])
    n = len(rows[0])
    nr = len(chain(0))
    for a, b in zip(rows, rows[1:]):
        for j in range(n):
            j2 = (j + 1) % n
            vs = [a[j][0], b[j][0], b[j2][0], a[j2][0]]
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            # (segment j of the ring: which part of the boat this face is)
            jj = j if j < nr - 1 else (n - 1 - j)   # mirrored index on the left
            ta, tb = a[j][1], a[j2][1]
            for loop in f.loops:
                v = loop.vert
                tag = next(tg for vv, tg in (a[j], b[j], b[j2], a[j2]) if vv == v)
                loop[uvl].uv = (jj * 0.11 + (0.02 if v in (a[j2][0], b[j2][0]) else 0), v.co.y)
                loop[col] = face_colour(ta, tb, tag, v.co)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # (recalc picks outward for the shell; check the keel face points down, flip all if not)
    bm.normal_update()
    low = min(bm.faces, key=lambda f: f.calc_center_median().z)
    if low.normal.z > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return new_mesh_obj("hull", bm, wood)


def face_colour(ta, tb, tag, co):
    """The colour at one corner of a hull face between ring points tagged ta and tb."""
    kinds = {ta[0], tb[0]}
    if kinds == {"out"}:
        if ta[1] == tb[1]:                       # the lap's little step: a dark plank line
            return rgba(OUT, 0.55)
        s = max(ta[1], tb[1])
        c = TOP if s > 0.89 else OUT
        m = 1.12 if tag[2] == 1 else 0.9        # the plank's lower edge worn lighter
        if s <= 0.35:
            m *= 0.82                            # (towards the keel: darker, it's under water anyway)
        return rgba(c, m)
    if "rim" in kinds and "out" in kinds:
        return rgba(RIM, 0.95)
    if kinds == {"rim"}:
        if "top" in (ta[1], tb[1]) and "out" in (ta[1], tb[1]):
            return rgba(RIM, 1.45)               # the rim's top: worn pale
        return rgba(RIM, 1.15)
    # inside: darker towards the bottom
    s = tag[1] if tag[0] == "in" else 1.0
    return rgba(INSIDE, 0.72 + 0.3 * s)


def transom(wood):
    """The stern board: the outer section at t = -1, 0.05 m thick, its top the rim across the stern."""
    right = chain(-1.0)
    outline = [p for p in right if p[3][0] == "out" or p[3] == ("rim", "out")]
    ring = [(x, y, z) for x, y, z, _ in outline] + [(-x, y, z) for x, y, z, _ in outline[-1:0:-1]]
    T = 0.05
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    colr = bm.loops.layers.color.new("Col")
    back = [bm.verts.new((x, y - 0.004, z)) for x, y, z in ring]
    front = [bm.verts.new((x * 0.97, y + T, z)) for x, y, z in ring]
    faces = [(bm.faces.new(back[::-1]), rgba(OUT, 0.95)), (bm.faces.new(front), rgba(INSIDE, 0.85))]
    m = len(ring)
    for i in range(m):
        i2 = (i + 1) % m
        top = ring[i][2] > sheer(-1) and ring[i2][2] > sheer(-1)
        faces.append((bm.faces.new((back[i], back[i2], front[i2], front[i])), rgba(RIM, 1.45 if top else 0.9)))
    for f, c in faces:
        for loop in f.loops:
            loop[uvl].uv = (loop.vert.co.z, loop.vert.co.x)
            loop[colr] = c
    bm.normal_update()
    if faces[0][0].normal.y > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return new_mesh_obj("transom", bm, wood)


def inner_x(t, z):
    """How far out the inside of the hull is at station t and height z (right side)."""
    pts = [section(t, s / 40, -SKIN) for s in range(41)]
    for (x0, _, z0), (x1, _, z1) in zip(pts, pts[1:]):
        if z0 <= z <= z1:
            return x0 + (x1 - x0) * (z - z0) / max(1e-6, z1 - z0)
    return pts[-1][0]


def paint(o, c, worn=1.12, under=0.7):
    """A part's corner colours: its colour, lighter on edges facing up, darker facing down; and UVs
    with the grain along the part."""
    me = o.data
    if "Col" not in me.color_attributes:
        me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    attr = me.color_attributes["Col"]
    rot = o.matrix_world.to_3x3()
    for f in me.polygons:
        n = (rot @ f.normal).normalized()
        m = under if n.z < -0.4 else (worn if (n.z > 0.2 and n.z < 0.93) else 1.0)
        for li in f.loop_indices:
            attr.data[li].color = rgba(c, m)
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    co = [v.co for v in me.vertices]
    dims = [max(p[i] for p in co) - min(p[i] for p in co) for i in range(3)]
    L = max(range(3), key=lambda i: dims[i])
    q = [i for i in range(3) if i != L]
    for f in me.polygons:
        a = max(q, key=lambda i: abs(f.normal[i]))
        p_ = [i for i in q if i != a][0]
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = (p[p_], p[L])


def plank(size, mat, at, rot=(0, 0, 0), bevel=0.012, c=SEAT):
    o = k.box(size, mat, at=at, rot=rot, bevel=bevel, segments=1)
    if bevel:
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier="bevel")
    paint(o, c)
    return o


def oar(mat, handle, tip, z, flip=1):
    """An oar lying flat: a grip, a round loom thickening to the blade's neck, a flat blade."""
    h, b = Vector((handle[0], handle[1], z)), Vector((tip[0], tip[1], z))
    d = (b - h).normalized()
    length = (b - h).length
    blade = 0.78
    neck = h + d * (length - blade)
    path = [h, h + d * 0.16, h + d * 0.2, neck - d * 0.4, neck + d * 0.06]
    o = k.tube(path, [0.022, 0.022, 0.03, 0.033, 0.024], mat, sides=6, name="oar")
    paint(o, OAR)
    bl = k.box((0.17, blade - 0.02, 0.022), mat, bevel=0.009, segments=1)
    bpy.context.view_layer.objects.active = bl
    bpy.ops.object.modifier_apply(modifier="bevel")
    # (taper the blade to its neck)
    for v in bl.data.vertices:
        tt = (v.co.y + (blade - 0.02) / 2) / (blade - 0.02)
        v.co.x *= 0.35 + 0.65 * min(1.0, tt * 2.2) if flip else 1
    bl.rotation_euler = (0, 0, math.atan2(d.y, d.x) - math.pi / 2)
    bl.location = neck + d * ((blade - 0.02) / 2 + 0.03) - Vector((0, 0, 0.008))
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    bl.select_set(True)
    bpy.context.view_layer.objects.active = bl
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    paint(bl, OAR, worn=1.15)
    return [o, bl]


def shots(name, views):
    folder = os.path.abspath(opts.preview) if opts.preview else None
    if not folder:
        return
    s = bpy.context.scene
    sun = bpy.data.objects["sun"]
    sun.data.energy = 3.5
    sun.data.color = (1.0, 0.9, 0.76)
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#C9D6A0")
    bg.inputs["Strength"].default_value = 0.9
    g = bpy.data.materials.get("_preview_ground")
    if g:  # (the ground at z = 0 is the waterline: make it sea)
        b = next(n for n in g.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = k.colour("#5FA89A")
        for ob in bpy.data.objects:  # (below the keel, so the whole boat shows)
            if ob.type == "MESH" and g.name in [m.name for m in ob.data.materials if m]:
                ob.location.z = KEEL - 0.03
    cam = s.camera
    for tag, eye, look, lens, sun_turn in views:
        sun.rotation_euler = (math.radians(50), 0, math.radians(sun_turn))
        cam.data.lens = lens
        cam.location = Vector(eye)
        cam.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(folder, f"{name}-{tag}.png")
        bpy.ops.render.render(write_still=True)
        print(f"SUNRISE-MODEL preview {s.render.filepath}")


# --- the boat --------------------------------------------------------------------------------------
def boat():
    k.empty_scene()
    wood = shaded_picture_material("rowboat_wood", paint_wood("rowboat_grain"))
    rope_m = k.material("rowboat_rope", "#CDB68E", "cloth")
    iron = k.material("rowboat_iron", "#5E4A3A", "metal", rough=0.45)
    parts = [hull(wood), transom(wood)]

    # the stem post up the bow, a little proud of the planks, its head above the rim
    stem = [section(1.0, s, 0) for s in (0.0, 0.3, 0.6, 1.0)]
    top = stem[-1]
    path = [Vector((0, y + 0.012, z)) for _, y, z in stem] + [Vector((0, top[1] + 0.03, top[2] + 0.07))]
    o = k.tube(path, [0.035, 0.038, 0.038, 0.038, 0.032], wood, sides=6, name="stem")
    paint(o, RIM, worn=1.3)
    parts.append(o)

    # two thwarts, notched into the sides a little below the rim
    thwart_top = {}
    for t, w in ((0.33, 0.24), (-0.3, 0.24)):
        y = HALF * t
        zt = sheer(t) - 0.16
        hw = inner_x(t, zt - 0.02) + 0.01
        parts.append(plank((2 * hw, w, 0.045), wood, at=(0, y, zt - 0.0225), bevel=0.012))
        thwart_top[t] = zt
    # the bottom boards between them
    for x in (-0.2, 0.0, 0.2):
        zb = keel(0) + SKIN + 0.07 + 0.25 * abs(x) ** 2
        parts.append(plank((0.17, 2.1, 0.025), wood, at=(x, -0.15, zb), rot=(0, -math.atan(0.5 * x) * 1.0, 0), bevel=0.0, c=BOARD))

    # the oars: lying on the thwarts, handles to the bow, blades to the stern, gently crossing
    zo = thwart_top[0.33] + 0.033
    parts += oar(wood, (-0.3, 1.25), (0.12, -1.6), zo)
    parts += oar(wood, (0.3, 1.22), (-0.06, -1.62), zo + 0.062)
    # (rowlocks: small dark pins on the rim beside the rowing thwart)
    for sx in (-1, 1):
        t = -0.3 + 0.12
        x = beam(t) - 0.02
        o = k.cylinder(0.014, 0.07, iron, at=(sx * x, HALF * t, sheer(t) + RIM_UP + 0.035), sides=5)
        paint(o, np.array(lin("#5E4A3A")))
        parts.append(o)

    # the bow ring, on the stem's face below its head, and the rope coiled on the front thwart
    rx, ry, rz = 0, top[1] + 0.065, top[2] - 0.03
    ring = k.torus(0.045, 0.009, iron, at=(rx, ry, rz), rot=(0, math.pi / 2, 0), sides=8, ring_sides=4)
    paint(ring, np.array(lin("#5E4A3A")))
    parts.append(ring)
    # (the coil lies on the bottom just inside the bow, the rope running to it over the stem head)
    tc = 0.66
    cz = keel(tc) + SKIN + 0.035
    cx, cy, cr = 0.0, HALF * tc, 0.085
    rope = [Vector((rx, ry + 0.01, rz - 0.04)), Vector((0, ry + 0.02, rz + 0.06)), Vector((0.02, top[1] - 0.06, top[2] + 0.08)),
            Vector((0.05, top[1] - 0.22, sheer(0.85) - 0.05)), Vector((cx + 0.06, cy + cr + 0.08, cz + 0.06))]
    for i in range(11):
        a = math.pi / 2 + TAU * 1.35 * i / 10
        rr = cr * (1 - 0.12 * i / 10)
        rope.append(Vector((cx + rr * math.cos(a), cy + rr * math.sin(a), cz + 0.03 * (i / 10))))
    o = k.tube(rope, [0.013] * len(rope), rope_m, sides=5, name="rope")
    paint(o, np.array(lin("#FFFFFF")), worn=1.0, under=0.8)
    parts.append(o)

    # every part needs the same UV and colour layers to join cleanly
    for p in parts:
        if not p.data.uv_layers:
            p.data.uv_layers.new(name="UVMap")
        if "Col" not in p.data.color_attributes:
            paint(p, OUT)
        p.data.color_attributes.active_color = p.data.color_attributes["Col"]
        p.data.color_attributes.render_color_index = p.data.color_attributes.find("Col")

    # its collision: three tall boxes along the hull, a little bigger (it stops you; never stood on)
    for y0, y1, w in ((-HALF - 0.05, -0.6, 2 * BMAX * 0.92), (-0.6, 0.8, 2 * BMAX), (0.8, HALF + 0.12, 2 * beam(0.6))):
        k.collide_box((w + 0.1, y1 - y0, 1.6), at=(0, (y0 + y1) / 2, KEEL - 0.02))

    o = k.finish("rowboat_cove", opts, budget=1500, smooth_angle=50, keep_origin=True)
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    print(f"SUNRISE-MODEL rowboat x=({min(p.x for p in pts):.3f},{max(p.x for p in pts):.3f}) "
          f"y=({min(p.y for p in pts):.3f},{max(p.y for p in pts):.3f}) z=({min(p.z for p in pts):.3f},{max(p.z for p in pts):.3f})")

    shots("rowboat_cove", [
        ("jetty", (-3.0, 3.5, 7.5), (0.0, 0.0, 0.0), 40, 200),      # 11A: from high above
        ("arrival", (-3.6, -3.4, 1.9), (0.2, 0.3, 0.1), 38, 160),   # 11B: close, at walking height
        ("side", (5.5, 0.0, 0.9), (0.0, 0.0, 0.1), 40, 120),
        ("top", (0.0, 0.0, 9.0), (0.0, 0.001, 0.0), 35, 200),
    ])


boat()
