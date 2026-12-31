"""Sunrise's kit for Model Scripts: shared helpers every model script uses.

Run by Blender, never by plain Python (it needs `bpy`). See docs/BLENDER.md.

A model script builds its model with these helpers, then calls `finish(...)`,
which joins the parts, puts the pivot at the bottom middle, exports a .glb
and (if asked) renders day and night preview pictures.

Colours and material settings come from docs/SUNRISE_ART_STYLE_GUIDE.md
(sections 3 and 5), so every model shares the same look.
"""

import argparse
import math
import os
import sys
import random

import bpy
import bmesh
import numpy as np
from mathutils import Vector

# ---------------------------------------------------------------------------
# The palette (art style guide, section 3). sRGB hex.
PALETTE = {
    "forest": "#28594B",
    "leaf": "#59965C",
    "fresh": "#91B96A",
    "lavender": "#A99ADE",
    "pink": "#E7A6B3",
    "ivory": "#F3E8D6",
    "gold": "#C9A153",
    "oak": "#A87950",
    "sand": "#D7C19D",
    "water": "#6BB9CD",
}

# Material kinds (art style guide, section 5): roughness, metallic.
KINDS = {
    "leaves": (0.8, 0.0),
    "wood": (0.75, 0.0),
    "cloth": (0.9, 0.0),
    "painted": (0.6, 0.0),
    "stone": (0.85, 0.0),
    "ceramic": (0.4, 0.0),
    # (the guide starts metal at 0.8-1.0; in the game's own light that turns gold
    # dark brown on Low, so it's tuned to 0.6, like the game's gold and brass)
    "metal": (0.38, 0.6),
    "glass": (0.3, 0.0),
}


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def colour(hex_or_name):
    """'#RRGGBB' or a palette name -> linear RGBA (what Blender wants)."""
    h = PALETTE.get(hex_or_name, hex_or_name).lstrip("#")
    rgb = [srgb_to_linear(int(h[i : i + 2], 16) / 255) for i in (0, 2, 4)]
    return (*rgb, 1.0)


# ---------------------------------------------------------------------------
# Starting point

def args():
    """The options after `--` on Blender's command line."""
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True, help="where to write the .glb")
    p.add_argument("--preview", help="folder for preview pictures (optional)")
    return p.parse_args(argv)


def empty_scene():
    """Start a model from nothing (also between models, in a script that makes several)."""
    _collide_none[0] = False
    _pending_tree[0] = None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _materials.clear()  # (the old scene's materials are gone)
    s = bpy.context.scene
    s.unit_settings.system = "METRIC"
    s.unit_settings.scale_length = 1.0


# ---------------------------------------------------------------------------
# Materials

_materials = {}


def material(name, base, kind="painted", emit=None, emit_strength=1.0, alpha=1.0, rough=None, metal=None, two_sided=False, fx=None):
    """A shared material. Same name = same material (fewer draw calls).

    `name` ends up in the .glb, so the game can find a material by name
    (for example "glow" for the part that lights up at night).
    `rough` / `metal` change the kind's numbers; `two_sided` is for thin
    sheets seen from both sides (falling water, leaves); everything else is
    one-sided, which is cheaper to draw.
    `fx` = an effect the game adds to it (js/world/waterfx.js), with its
    settings, e.g. {"fx": "pool", "ripple_r": 0.69, "ripple_n": 10}. It goes
    into the .glb with the material (the game reads it as material.userData).
    """
    if name in _materials:
        return _materials[name]
    k_rough, k_metal = KINDS[kind]
    rough = k_rough if rough is None else rough
    metal = k_metal if metal is None else metal
    m = bpy.data.materials.new(name)
    m.use_backface_culling = not two_sided
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = colour(base)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    m.roughness, m.metallic = rough, metal
    for key, value in (fx or {}).items():
        m[key] = value
    if emit:
        b.inputs["Emission Color"].default_value = colour(emit)
        b.inputs["Emission Strength"].default_value = emit_strength
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    _materials[name] = m
    return m


# ---------------------------------------------------------------------------
# Shapes. All sizes in metres, Blender's Z is up (the .glb comes out Y-up).

def _place(obj, mat, at, rot):
    obj.location = at
    obj.rotation_euler = rot
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def _bevel(obj, width, segments):
    if width <= 0:
        return obj
    mod = obj.modifiers.new("bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.harden_normals = False
    return obj


def box(size, mat, at=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, segments=2):
    """A box with softly rounded edges. size = (x, y, z), at = its middle."""
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return _bevel(_place(o, mat, at, rot), bevel, segments)


def cylinder(radius, depth, mat, at=(0, 0, 0), rot=(0, 0, 0), sides=16, bevel=0.0, segments=2, radius_top=None):
    """A cylinder (or a cone if radius_top differs) standing on Z."""
    if radius_top is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=depth)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=radius, radius2=radius_top, depth=depth)
    return _bevel(_place(bpy.context.object, mat, at, rot), bevel, segments)


def sphere(radius, mat, at=(0, 0, 0), segments=12, rings=8, squash=1.0, scale=None, rot=(0, 0, 0)):
    """A ball. squash < 1 flattens it; scale = (x, y, z) stretches it any way (a petal, a cushion)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius)
    o = bpy.context.object
    o.scale = scale or (1, 1, squash)
    bpy.ops.object.transform_apply(scale=True)
    return _place(o, mat, at, rot)


def ribbon(path, widths, mat, side=None, name="ribbon"):
    """A flat strip along a path: a grass blade, a leaf, a petal, a fern frond.

    path: (x, y, z) points from the base to the tip. widths: one per point
    (0 makes a point, like a blade's tip). side: which way the strip is wide,
    one (x, y, z) for all, or one per point (to twist it); by default level
    and across the path. u goes across it (0 to 1), v along it (0 at the base).
    Give it a two-sided material: it's a single sheet.
    """
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    pts = [Vector(p) for p in path]
    rows = []
    for i, p in enumerate(pts):
        if side is None:
            along = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            s = along.cross(Vector((0, 0, 1)))
            s = s.normalized() if s.length > 1e-6 else Vector((1, 0, 0))
        else:
            s = Vector(side[i] if isinstance(side[0], (tuple, list)) else side).normalized()
        w = widths[i]
        v = i / (len(pts) - 1)
        rows.append([(bm.verts.new(p), (0.5, v))] if w <= 1e-6 else [(bm.verts.new(p - s * w / 2), (0.0, v)), (bm.verts.new(p + s * w / 2), (1.0, v))])
    for a, b in zip(rows, rows[1:]):
        ring = a + b[::-1]
        if len(ring) < 3:
            continue
        f = bm.faces.new([vv for vv, _ in ring])
        for loop, (_, uv) in zip(f.loops, ring):
            loop[uv_layer].uv = uv
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def tube(path, radii, mat, sides=8, flatten=1.0, up=(0, 0, 1), name="tube"):
    """A tube along a path, `radii` thick at each point (0: a point, like a tip):
    hair locks, arms, legs, ribbons. flatten < 1 squashes it towards `up`
    (a hair lock lying flat on the head: give `up` the way out of the head)."""
    bm = bmesh.new()
    pts = [Vector(p) for p in path]
    n = len(pts)
    rings = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = Vector(up).cross(t)
        if a.length < 1e-6:
            a = Vector((1, 0, 0)).cross(t)
        a.normalize()
        b = t.cross(a)
        r = radii[i]
        if r <= 1e-6:
            rings.append(bm.verts.new(p))
        else:
            rings.append([bm.verts.new(p + (a * math.cos(th) + b * math.sin(th) * flatten) * r) for th in (2 * math.pi * k / sides for k in range(sides))])
    for lo, hi in zip(rings, rings[1:]):
        lo_ring, hi_ring = isinstance(lo, list), isinstance(hi, list)
        for k in range(sides):
            k2 = (k + 1) % sides
            if lo_ring and hi_ring:
                bm.faces.new((lo[k], lo[k2], hi[k2], hi[k]))
            elif lo_ring:
                bm.faces.new((lo[k], lo[k2], hi))
            elif hi_ring:
                bm.faces.new((lo, hi[k2], hi[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def lathe(profile, mat, at=(0, 0, 0), sides=32, wave=None, arc=None, name="lathe", uv="around", rot=(0, 0, 0)):
    """Spin a side profile round the Z axis: basins, bowls, vases, columns.

    profile: (radius, height) points. Go up the outside and back down the
    inside (like drawing half the shape's outline), so the faces point the
    right way. A point with radius 0 is on the axis (it closes the shape there).
    wave = (lobes, amount): a scalloped edge, e.g. (10, 0.06) for 10 lobes
    that stick out 6%. arc = (start, end) in degrees for part of a turn
    (a lily pad with a notch); None for all the way round.
    uv: "around" (u: 0 to 1 round the turn or across the arc; v: 0 to 1 along
    the profile, e.g. down a stream of water), or "flat" (u, v: x and y in
    metres from the middle, for a pool's surface).
    """
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    lengths = [0.0]
    for (r0, z0), (r1, z1) in zip(profile, profile[1:]):
        lengths.append(lengths[-1] + math.hypot(r1 - r0, z1 - z0))
    total = lengths[-1] or 1.0
    full = arc is None
    a0, a1 = (0.0, 2 * math.pi) if full else (math.radians(arc[0]), math.radians(arc[1]))
    steps = sides if full else sides + 1
    angles = [a0 + (a1 - a0) * i / sides for i in range(steps)]
    cols = []  # cols[j] = one vertex (on the axis) or a ring of vertices
    for r, z in profile:
        if r <= 1e-6:
            cols.append(bm.verts.new((0, 0, z)))
            continue
        ring = []
        for a in angles:
            f = 1 + (wave[1] * math.cos(wave[0] * a) if wave else 0)
            ring.append(bm.verts.new((r * f * math.cos(a), r * f * math.sin(a), z)))
        cols.append(ring)
    n = len(angles)
    spans = range(n) if full else range(n - 1)

    def face(verts, uvs):
        f = bm.faces.new(verts)
        for loop, (u, v) in zip(f.loops, uvs):
            loop[uv_layer].uv = (loop.vert.co.x, loop.vert.co.y) if uv == "flat" else (u, v)

    for j in range(len(cols) - 1):
        lo, hi = cols[j], cols[j + 1]
        lo_ring, hi_ring = isinstance(lo, list), isinstance(hi, list)
        if not lo_ring and not hi_ring:
            continue
        v0, v1 = lengths[j] / total, lengths[j + 1] / total
        for i in spans:
            i2 = (i + 1) % n
            u0, u1 = i / (n if full else n - 1), (i + 1) / (n if full else n - 1)
            if lo_ring and hi_ring:
                face((lo[i], lo[i2], hi[i2], hi[i]), ((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
            elif lo_ring:
                face((lo[i], lo[i2], hi), ((u0, v0), (u1, v0), ((u0 + u1) / 2, v1)))
            else:
                face((lo, hi[i2], hi[i]), (((u0 + u1) / 2, v0), (u1, v1), (u0, v1)))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return _place(o, mat, at, rot)


def torus(radius, thickness, mat, at=(0, 0, 0), rot=(0, 0, 0), sides=16, ring_sides=6):
    bpy.ops.mesh.primitive_torus_add(major_radius=radius, minor_radius=thickness, major_segments=sides, minor_segments=ring_sides)
    return _place(bpy.context.object, mat, at, rot)


def pyramid(width, height, mat, at=(0, 0, 0), sides=4, bevel=0.0, segments=2, top=0.0):
    """A roof shape: a cone with `sides` sides, turned so its edges line up with X and Y."""
    o = cylinder(width / 2 * math.sqrt(2) if sides == 4 else width / 2, height, mat, at, (0, 0, math.pi / sides), sides, bevel, segments, radius_top=top)
    return o


# ---------------------------------------------------------------------------
# Finishing: join, pivot, smooth, export, preview

# ----- Collision, built into the model (docs/COLLISION.md, docs/design/MODEL_COLLISION_PRD.md) -----
# A model's collision is parts named COL_ exported in its GLB, never drawn: the game and Node's checks read them
# (js/world/physics/shapes.js collisionShapes). A little bigger than the model, never smaller. Upright only (turned
# round the up axis): what stops you is where you'd walk.
#   collide_box((w, d, h), at=(x, y, z_bottom), turn=radians)   a box, its bottom at z_bottom
#   collide_cylinder(radius, h, at=(x, y, z_bottom))            an upright cylinder (a trunk, a post, a column of water)
#   collide_parts()                                             from the model's own parts: a box round each part at your
#                                                               height (a post, a wall, a seat), touching ones joined
#   collide_none()                                              stops nothing (flowers, grass): said, so no warning
#   collide_trunk()                                             a tree's trunk: round all its bark from a step up to your head
#   collide_crown(above)                                        a tree's leaves (COL_crown_*): for the camera, never for
#                                                               walking (as studios' collision channels: only the trunk stops you)
_collide_count = [0]


def _collide_object(kind, verts, faces):
    _collide_count[0] += 1
    me = bpy.data.meshes.new(f"COL_{kind}_{_collide_count[0]}")
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def collide_box(size, at=(0, 0, 0), turn=0.0):
    w, d, h = size
    c, s_ = math.cos(turn), math.sin(turn)
    corners = [(x * w / 2, y * d / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    verts = [(at[0] + cx * c - cy * s_, at[1] + cx * s_ + cy * c, at[2] + z) for z in (0, h) for cx, cy in corners]
    faces = [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return _collide_object("box", verts, faces)


def collide_cylinder(radius, h, at=(0, 0, 0), sides=16):
    ring = [(at[0] + radius * math.cos(2 * math.pi * k / sides), at[1] + radius * math.sin(2 * math.pi * k / sides)) for k in range(sides)]
    verts = [(x, y, at[2] + z) for z in (0, h) for x, y in ring]
    faces = [tuple(range(sides)), tuple(range(2 * sides - 1, sides - 1, -1))] + [(k, (k + 1) % sides, sides + (k + 1) % sides, sides + k) for k in range(sides)]
    return _collide_object("cyl", verts, faces)


_collide_none = [False]
SOFT_PARTS = ("leaf", "leaves", "needle", "bloom", "petal", "blossom", "flower", "grass", "foam", "mist", "ivy")


def collide_none():
    """This model stops nothing (flowers, grass, ferns: you walk through): said, so building it gives no warning."""
    _collide_none[0] = True


def _solid_objects():
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.name.startswith("COL_"):
            continue
        names = " ".join((m.name if m else "") for m in o.data.materials).lower()
        if names and all(any(w in (m.name.lower() if m else "") for w in SOFT_PARTS) for m in o.data.materials):
            continue  # (all leaves or flowers: never in your way)
        yield o


def _points_in(o, low, high, step=0.05):
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    pts = list(vs)
    for e in o.data.edges:
        a, b = vs[e.vertices[0]], vs[e.vertices[1]]
        n = int((b - a).length / step)
        pts += [a.lerp(b, i / (n + 1)) for i in range(1, n + 1)]
    return [p for p in pts if low <= p.z <= high]


def _clusters(pts, cell=0.1, gap=2):
    """The points in separate groups, seen from above: those within `gap` cells (10 cm) of each other together. One part
    can stand in several places at your height (an arch's two legs joined over your head, a wall with a doorway): each
    gets its own box, so the opening between them stays open."""
    cells = {}
    for p in pts:
        cells.setdefault((int(math.floor(p.x / cell)), int(math.floor(p.y / cell))), []).append(p)
    seen = set()
    groups = []
    for start in cells:
        if start in seen:
            continue
        seen.add(start)
        todo = [start]
        group = []
        while todo:
            cx, cy = todo.pop()
            group += cells[(cx, cy)]
            for dx in range(-gap, gap + 1):
                for dy in range(-gap, gap + 1):
                    n = (cx + dx, cy + dy)
                    if n in cells and n not in seen:
                        seen.add(n)
                        todo.append(n)
        groups.append(group)
    return groups


def _fit_box(pts):
    """The smallest upright box round the points (turned to fit): (cx, cy, w, d, turn, z0, z1)."""
    best = None
    for k in range(36):
        a = math.pi * k / 36
        c, s_ = math.cos(a), math.sin(a)
        us = [p.x * c + p.y * s_ for p in pts]
        vs = [-p.x * s_ + p.y * c for p in pts]
        area = (max(us) - min(us)) * (max(vs) - min(vs))
        if best is None or area < best[0]:
            best = (area, a, (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2, max(us) - min(us), max(vs) - min(vs))
    _, a, mu, mv, w, d = best
    c, s_ = math.cos(a), math.sin(a)
    return [mu * c - mv * s_, mu * s_ + mv * c, w, d, a, min(p.z for p in pts), max(p.z for p in pts)]


def collide_parts(low=0.25, high=1.7, margin=0.05, merge=1.3, min_size=0.03, skip=(), floor=0.0):
    """What stops you, from the model's own parts (as Unreal's collision from a model's parts, made when the model is):
    each separate part (a post, a beam, a wall, a seat) that's solid between `low` (lower: you step onto it) and `high`
    (over your head: you walk under it) gets an upright box round it there, `margin` bigger; boxes that touch, when
    one box round both is no more than `merge` times their floor, become one. Leaves and flowers are left out."""
    bpy.context.view_layer.update()  # (where the parts are now: a script that moved or sized them after making them (the rose arch, 1.2 x) isn't seen till this)
    boxes = []
    for o in _solid_objects():
        if skip and any(m and any(w in m.name.lower() for w in skip) for m in o.data.materials):
            continue
        pts = _points_in(o, low, high)
        if len(pts) < 2:
            continue
        zs = [(o.matrix_world @ v.co).z for v in o.data.vertices]
        for group in _clusters(pts):
            if len(group) < 2:
                continue
            b = _fit_box(group)
            if max(b[2], b[3]) < min_size:
                continue
            # (a part reaching down below a step (a post on the ground): its box from the model's floor; one reaching up past
            # your head (a building's wall): its real top, so it's a wall from a bridge or a cliff's top too)
            if min(zs) < low:
                b[5] = floor
            b[6] = max(b[6], max(zs))
            boxes.append(b)
    # (join boxes that touch when it costs little: a bench's slats, a wall's stones)
    def corners(b):
        cx, cy, w, d, a, z0, z1 = b
        c, s_ = math.cos(a), math.sin(a)
        return [Vector((cx + u * w / 2 * c - v * d / 2 * s_, cy + u * w / 2 * s_ + v * d / 2 * c, z)) for u in (-1, 1) for v in (-1, 1) for z in (z0, z1)]
    joined = True
    while joined and len(boxes) > 1:
        joined = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                if math.hypot(a[0] - b[0], a[1] - b[1]) > (math.hypot(a[2], a[3]) + math.hypot(b[2], b[3])) / 2 + 0.05:
                    continue
                both = _fit_box(corners(a) + corners(b))
                if both[2] * both[3] <= merge * (a[2] * a[3] + b[2] * b[3]):
                    boxes[i] = both
                    boxes.pop(j)
                    joined = True
                    break
            if joined:
                break
    made = []
    for cx, cy, w, d, a, z0, z1 in boxes:
        bottom = z0  # (from the ground when its part reaches down there; else from its own bottom)
        made.append(collide_box((w + 2 * margin, d + 2 * margin, z1 - bottom + margin), at=(cx, cy, bottom), turn=a))
    return made


def collide_water(part="water_fall", margin=0.05):
    """Falling water (a waterfall's column): stacked cylinders round it from its foot to its top (COL_water_*): a wall
    at any height, never walked into, over or stood on."""
    made = collide_trunk(low=-50, high=500, part=part, margin=margin) or []
    for c in made:
        c.name = c.data.name = c.name.replace("COL_cyl", "COL_water")
    return made


def collide_trunk(low=0.25, high=1.7, part="bark", margin=0.08):
    """A trunk (or any one part, by its material's name): an upright cylinder round all of it between `low` (lower, you
    step onto it) and `high` (over your head), from the ground up to `high`, `margin` more round it."""
    bpy.context.view_layer.update()  # (where the parts are now, after any moving or sizing)
    pts = []
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.name.startswith("COL_") or not any(m and part in m.name for m in o.data.materials):
            continue
        vs = [o.matrix_world @ v.co for v in o.data.vertices]
        pts += vs
        # (along its edges too, every 5 cm: a long trunk has corners only at its ends)
        for e in o.data.edges:
            a, b = vs[e.vertices[0]], vs[e.vertices[1]]
            n = int((b - a).length / 0.05)
            pts += [a.lerp(b, i / (n + 1)) for i in range(1, n + 1)]
    pts = [p for p in pts if low <= p.z <= high]
    if not pts:
        return None
    low, high = max(low, min(p.z for p in pts)), min(high, max(p.z for p in pts))
    # (in two bands, stacked: from the ground (or its own foot, if lower) to half way, then to `high`, each round its own
    # part (a trunk forking just under your head isn't one fat cylinder))
    mid = (low + high) / 2
    made = []
    for z0, z1, base in ((low, mid, min(0.0, low)), (mid, high, mid)):
        band = [p for p in pts if z0 <= p.z <= z1]
        if not band:
            continue
        cx = (min(p.x for p in band) + max(p.x for p in band)) / 2
        cy = (min(p.y for p in band) + max(p.y for p in band)) / 2
        r = max(math.hypot(p.x - cx, p.y - cy) for p in band) + margin
        made.append(collide_cylinder(r, z1 - base, at=(cx, cy, base)))
    return made or None


_pending_tree = [None]


def _drawn_heights():
    """How tall the game draws each nature model (js/world/render/nature.js: one place for it): {file name: metres}."""
    import re
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "js", "world", "render", "nature.js"), encoding="utf-8").read()
    return {m.group(1): float(m.group(2)) for m in re.finditer(r'(?:ours\("|\[")([a-z0-9_]+)\.glb"\)?, ([\d.]+)', src)}


def collide_tree(part="bark"):
    """A tree, at the size the game draws it (nature.js): its trunk (round its bark, two stacked bands) from a step up to
    your head as drawn, or to where its leaves begin if that's higher; its crown (the camera's, not walking's) above.
    Made when it's exported (it needs its name, for how tall it's drawn)."""
    bpy.context.view_layer.update()  # (where the parts are now, after any moving or sizing)
    _pending_tree[0] = part


def _tree_collision(o):
    part = _pending_tree[0]
    _pending_tree[0] = None
    me = o.data
    vs = [o.matrix_world @ v.co for v in me.vertices]
    tall = max(v.z for v in vs) - min(v.z for v in vs)
    drawn = _drawn_heights().get(o.name.replace("_lite", "")) or _drawn_heights().get(o.name) or tall
    scale = tall / drawn  # (Blender's metres a metre as drawn)
    bark, leaf = [], []
    for poly in me.polygons:
        name = (me.materials[poly.material_index].name.lower() if me.materials[poly.material_index] else "")
        ids = list(poly.vertices)
        if part in name:
            for a in range(len(ids)):
                p, q = vs[ids[a]], vs[ids[(a + 1) % len(ids)]]
                n = int((q - p).length / (0.05 * scale)) + 1
                bark += [p.lerp(q, i / n) for i in range(n)]
        elif any(w in name for w in ("leaf", "leaves", "needle", "bloom", "petal", "blossom")):
            leaf += [vs[i].z for i in ids]
    start = sorted(leaf)[len(leaf) // 50] if leaf else tall * 0.45
    high = max(start, 1.7 * scale)
    low = 0.25 * scale
    mid = (low + high) / 2
    core = None  # (the trunk's middle and width, from its lower band)
    for z0, z1, base in ((low, mid, 0.0), (mid, high, mid)):
        band = [p for p in bark if z0 <= p.z <= z1]
        # (higher up: only the trunk itself (near its core); limbs spreading out at your head are the crown's, as
        # studios give branches no walking collision)
        if core:
            band = [p for p in band if math.hypot(p.x - core[0], p.y - core[1]) <= core[2] * 1.5 + 0.1 * scale]
        if not band:
            continue
        cx = (min(p.x for p in band) + max(p.x for p in band)) / 2
        cy = (min(p.y for p in band) + max(p.y for p in band)) / 2
        r = max(math.hypot(p.x - cx, p.y - cy) for p in band)
        core = core or (cx, cy, r)
        collide_cylinder(r + 0.08 * scale, z1 - base, at=(cx, cy, base))
    # (the crown: the camera's)
    crown = [v for v in vs if v.z > high]
    if crown:
        for z0, z1 in ((high, min(max(v.z for v in crown), high + max(0.3, tall * 0.15))), (high + max(0.3, tall * 0.15), max(v.z for v in crown))):
            band = [v for v in crown if z0 <= v.z <= z1]
            if not band or z1 <= z0:
                continue
            cx = (min(p.x for p in band) + max(p.x for p in band)) / 2
            cy = (min(p.y for p in band) + max(p.y for p in band)) / 2
            r = max(math.hypot(p.x - cx, p.y - cy) for p in band)
            c = collide_cylinder(r, z1 - z0, at=(cx, cy, z0))
            c.name = c.data.name = c.name.replace("COL_cyl", "COL_crown")
    print(f"SUNRISE-MODEL {o.name}: trunk to {high / scale:.2f} m as drawn ({drawn} m tall), crown above")


def collide_crown(above, band=1.0):
    """A tree's crown (or any top part): upright cylinders round the model higher than `above` metres, stacked: its lowest
    `band` metres as wide as it is there (a crown is narrow at its bottom), then the rest to its top (call it when the
    model's parts are made, before finish)."""
    bpy.context.view_layer.update()  # (where the parts are now, after any moving or sizing)
    pts = []
    for o in bpy.context.scene.objects:
        if o.type != "MESH" or o.name.startswith("COL_"):
            continue
        pts += [o.matrix_world @ v.co for v in o.data.vertices]
    pts = [p for p in pts if p.z > above]
    if not pts:
        return None
    lo = min(p.z for p in pts)
    hi = max(p.z for p in pts)
    made = []
    for z0, z1 in ((lo, min(hi, lo + band)), (lo + band, hi)):
        part = [p for p in pts if z0 <= p.z <= z1]
        if not part or z1 <= z0:
            continue
        cx = (min(p.x for p in part) + max(p.x for p in part)) / 2
        cy = (min(p.y for p in part) + max(p.y for p in part)) / 2
        r = max(math.hypot(p.x - cx, p.y - cy) for p in part)
        c = collide_cylinder(r, z1 - z0, at=(cx, cy, z0))
        c.name = c.data.name = c.name.replace("COL_cyl", "COL_crown")  # (leaves: for the camera, not for walking)
        made.append(c)
    return made


def _collision_parts():
    return [o for o in bpy.context.scene.objects if o.type == "MESH" and o.name.startswith("COL_")]


def shift_collision(shift):
    """A script that moves its model itself (its own pivot): its collision moved the same."""
    M = __import__("mathutils").Matrix
    for c in _collision_parts():
        c.data.transform(c.matrix_world)
        c.matrix_world = M.Identity(4)
        c.data.transform(M.Translation(-shift))


def clear_collision():
    """Take away the collision parts (after a model's exported: the next model in the same script starts with none)."""
    for c in _collision_parts():
        bpy.data.objects.remove(c, do_unlink=True)


def export_selection(o):
    """Select the model and its collision for exporting (a script with its own finish uses this before exporting)."""
    if _pending_tree[0]:
        _tree_collision(o)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    for c in _collision_parts():
        c.select_set(True)
    if not _collision_parts() and not _collide_none[0]:
        print(f"SUNRISE-MODEL WARNING: {o.name} has no collision (collide_parts, collide_tree, collide_none…: docs/COLLISION.md)")


def _apply_all():
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            continue
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)


def _join(name):
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.name.startswith("COL_")]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    o.data.name = name
    return o


def _pivot_bottom_middle(o):
    """Move the mesh so (0,0,0) is the middle of its bottom (where it stands)."""
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    shift = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.transform(__import__("mathutils").Matrix.Translation(-shift))
    o.location = (0, 0, 0)
    # (its collision moves with it)
    for c in _collision_parts():
        c.data.transform(c.matrix_world)
        c.matrix_world = __import__("mathutils").Matrix.Identity(4)
        c.data.transform(__import__("mathutils").Matrix.Translation(-shift))
    return hi - lo


def _tidy(o, smooth_angle):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
    bm.to_mesh(o.data)
    bm.free()
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth_angle))


def triangles(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


# ---------------------------------------------------------------------------
# Painted pictures (leaves, needles, petals) for cards, like the leafy trees'

class Canvas:
    """A square picture to paint on, see-through to start with, in soft strokes.

    Sizes are given for a 512 picture and scaled (so a 256 one looks the same,
    softer). x goes right, y goes up (y = 0 is the bottom: a card's base).
    Colours are linear (0 to 1). For leaves the game will colour (material
    "leaves"), paint dark: the game brightens leaf pictures a lot first.
    """

    def __init__(self, size):
        self.size = size
        self.s = size / 512
        self.img = np.zeros((size, size, 4), np.float32)

    def _window(self, x0, y0, x1, y1, pad):
        lo_x, hi_x = int(max(0, min(x0, x1) - pad)), int(min(self.size, max(x0, x1) + pad + 1))
        lo_y, hi_y = int(max(0, min(y0, y1) - pad)), int(min(self.size, max(y0, y1) + pad + 1))
        if lo_x >= hi_x or lo_y >= hi_y:
            return None
        yy, xx = np.mgrid[lo_y:hi_y, lo_x:hi_x].astype(np.float32) + 0.5
        return lo_x, hi_x, lo_y, hi_y, xx, yy

    def _paint(self, w, a, colour):
        lo_x, hi_x, lo_y, hi_y = w[:4]
        patch = self.img[lo_y:hi_y, lo_x:hi_x]
        a = a[..., None]
        c = colour if isinstance(colour, np.ndarray) else np.array([*colour, 1.0], np.float32)
        if c.ndim == 1:
            c = np.broadcast_to(c, patch.shape)
        patch[:] = patch * (1 - a) + c * a

    def stroke(self, x0, y0, x1, y1, w0, w1, colour, soft=1.4):
        """A tapered stroke, w0 wide at its start and w1 at its end."""
        w = self._window(x0, y0, x1, y1, max(w0, w1) + 3)
        if not w:
            return
        xx, yy = w[4], w[5]
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
        d = np.hypot(xx - (x0 + t * dx), yy - (y0 + t * dy))
        r = (w0 + (w1 - w0) * t) / 2
        self._paint(w, np.clip((r - d) / (soft * self.s) + 0.5, 0, 1), colour)

    def disc(self, x, y, r, colour, soft=1.4):
        w = self._window(x - r, y - r, x + r, y + r, 3)
        if not w:
            return
        d = np.hypot(w[4] - x, w[5] - y)
        self._paint(w, np.clip((r - d) / (soft * self.s) + 0.5, 0, 1), colour)

    def fill(self, colour):
        """Paint the whole picture one solid colour (a face's skin, for one)."""
        self.img[:] = np.array([*colour, 1.0], np.float32)

    def oval(self, x, y, rx, ry, colour, soft=1.4, angle=0.0):
        """A soft-edged oval, rx across and ry up (turned by `angle`)."""
        r = max(rx, ry)
        w = self._window(x - r, y - r, x + r, y + r, 3)
        if not w:
            return
        dx, dy = w[4] - x, w[5] - y
        ca, sa = math.cos(angle), math.sin(angle)
        u, v = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry
        d = np.sqrt(u * u + v * v)
        edge = soft * self.s / min(rx, ry)
        self._paint(w, np.clip((1 - d) / edge + 0.5, 0, 1), colour)

    def leaf(self, x, y, angle, length, width, base, tip, vein=True, soft=1.4):
        """A pointed leaf from (x, y) along `angle`: darker at its foot and its
        edges, lighter towards the tip, a fine vein down the middle."""
        ca, sa = math.cos(angle), math.sin(angle)
        ex, ey = x + ca * length, y + sa * length
        w = self._window(x, y, ex, ey, width)
        if not w:
            return
        xx, yy = w[4] - x, w[5] - y
        u = (xx * ca + yy * sa) / length
        v = (-xx * sa + yy * ca)
        # (clipped at 0: sin(pi) comes out a hair below 0, and a power of that isn't a number, which would wipe the paint under it)
        half = np.clip(np.sin(np.pi * np.clip(u, 0, 1)), 0, 1) ** 0.75 * width / 2
        inside = (u >= 0) & (u <= 1)
        a = np.where(inside, np.clip((half - np.abs(v)) / (soft * self.s) + 0.5, 0, 1), 0)
        t = np.clip(u, 0, 1)[..., None]
        b, tp = np.array(base, np.float32), np.array(tip, np.float32)
        col = b + (tp - b) * t
        edge = np.clip(np.abs(v) / np.maximum(half, 1e-3), 0, 1)[..., None]
        col = col * (1 - 0.25 * edge)
        if vein:
            line = (np.abs(v) < 1.3 * self.s) & (u > 0.05) & (u < 0.85)
            col = np.where(line[..., None], col * 0.7, col)
        rgba = np.concatenate([col, np.ones_like(col[..., :1])], axis=-1)
        self._paint(w, a, rgba)

    def image(self, name):
        """The finished picture, packed into the .blend (the .glb gets it)."""
        img = bpy.data.images.new(name, self.size, self.size, alpha=True)
        img.pixels.foreach_set(np.clip(self.img, 0, 1).ravel())
        img.pack()
        return img


def picture_material(name, image, cutout=True, rough=0.8, two_sided=True):
    """A material showing `image`: with see-through parts (cutout) or solid.
    Two-sided unless told not (bark, wood: solid things are one-sided).
    Name it "leaves" for the game to colour it, "blooms" for flowers the game
    colours with the island's flower colours, "leaves_own" for leaves that
    keep their own painted colours (a red maple)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not two_sided
    nodes = m.node_tree.nodes
    b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    m.node_tree.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    if cutout:
        m.node_tree.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
        m.surface_render_method = "BLENDED"
    b.inputs["Roughness"].default_value = rough
    _materials[name] = m
    return m


# ---------------------------------------------------------------------------
# Bark and wood (trees, logs, stumps): painted pictures that tile, and
# branches that carry them

def _wrapped(canvas, fn):
    """Paint something three times, a picture's width left and right too, so
    whatever crosses the left or right edge comes back on the other side."""
    for dx in (-canvas.size, 0, canvas.size):
        fn(dx)


def paint_bark(name, size=256, base="#7A5236", dark="#4E3322", light="#A57A55", seed=1, style="ridged", moss=0.0, bright=1.8):
    """Bark that tiles both ways (u round the branch, v along it).

    style "ridged": long wavy ridges and furrows (oak, broadleaf, logs);
    "birch": cream bark with dark dashes across it and a few dark patches;
    "smooth": fainter ridges (young trees, cherry, apple).
    moss (0 to 1): soft green patches over it (ancient trees, old logs).
    bright: how much lighter than the colours given it comes out (the game's
    light makes bark look a lot darker than these: 1.8 looks like them there).
    Birch bark is cream, not made lighter."""
    import random as _random

    rng = _random.Random(seed)
    c = Canvas(size)
    lin = lambda h: colour(h)[:3]
    base_c, dark_c, light_c = np.array(lin(base)), np.array(lin(dark)), np.array(lin(light))
    c.fill(tuple(base_c))
    S = size
    s = c.s

    def wavy(x0, width, col, periods, amp, phase):
        # (a stroke the whole height, its x a wave with whole periods: it meets itself top and bottom)
        steps = 24
        for i in range(steps):
            y0, y1 = S * i / steps, S * (i + 1) / steps
            xa = x0 + amp * math.sin(2 * math.pi * periods * i / steps + phase)
            xb = x0 + amp * math.sin(2 * math.pi * periods * (i + 1) / steps + phase)
            w = width * (0.75 + 0.25 * math.sin(2 * math.pi * (i / steps) * 2 + phase * 3))
            _wrapped(c, lambda dx: c.stroke(xa + dx, y0 - 2, xb + dx, y1 + 2, w, w, tuple(col), soft=3.0))

    if style == "birch":
        cream = np.array(lin("#EDE6D6"))
        c.fill(tuple(cream))
        for _ in range(int(14)):
            x = rng.uniform(0, S)
            wavy(x, rng.uniform(10, 26) * s * 2, cream * rng.uniform(0.9, 1.03), 1, rng.uniform(2, 6) * s, rng.uniform(0, 6))
        # the dark dashes across it (lenticels) and a few dark patches
        for _ in range(36):
            x, y = rng.uniform(0, S), rng.uniform(4, S - 4)
            L = rng.uniform(14, 46) * s * 2
            col = tuple(np.array(lin("#3A3430")) * rng.uniform(0.8, 1.4))
            y2, w = y + rng.uniform(-2, 2) * s, rng.uniform(3, 6) * s * 2
            _wrapped(c, lambda dx: c.stroke(x + dx, y, x + dx + L, y2, w, 1.5 * s, col, soft=2.0))
        for _ in range(5):
            x, y = rng.uniform(0, S), rng.uniform(S * 0.15, S * 0.85)
            col = tuple(np.array(lin("#2E2A27")))
            rx, ry = rng.uniform(16, 30) * s * 2, rng.uniform(5, 10) * s * 2
            _wrapped(c, lambda dx: c.oval(x + dx, y, rx, ry, col, soft=4.0))
        return c.image(name)

    ridges = 9 if style == "ridged" else 6
    strength = 1.0 if style == "ridged" else 0.45
    for i in range(ridges):
        x = S * (i + rng.uniform(-0.2, 0.2)) / ridges
        # the furrow (dark), then the ridge's lit edge beside it
        wavy(x, rng.uniform(5, 9) * s * 2, base_c + (dark_c - base_c) * strength, rng.choice((1, 2)), rng.uniform(3, 8) * s * 2, rng.uniform(0, 6))
        wavy(x + rng.uniform(9, 14) * s * 2, rng.uniform(4, 7) * s * 2, base_c + (light_c - base_c) * strength * 0.8, rng.choice((1, 2)), rng.uniform(3, 7) * s * 2, rng.uniform(0, 6))
    # little cross cracks and flecks, so it isn't only stripes
    for _ in range(40 if style == "ridged" else 18):
        x, y = rng.uniform(0, S), rng.uniform(6, S - 6)
        L = rng.uniform(4, 10) * s * 2
        col = tuple(base_c + (dark_c - base_c) * strength * rng.uniform(0.6, 1.0))
        y2 = y + rng.uniform(-3, 3) * s
        _wrapped(c, lambda dx: c.stroke(x + dx, y, x + dx + L, y2, 2.5 * s * 2, 1.0 * s, col, soft=2.0))
    if moss > 0:
        # (moss in the furrows: soft streaks of olive between bark and green, in a few patches, not spots)
        mc = np.array(lin("#5E7A3A"))
        for _ in range(int(5 * moss) + 1):
            cx, cy = rng.uniform(0, S), rng.uniform(S * 0.15, S * 0.85)
            for _ in range(14):
                x, y = cx + rng.gauss(0, 18 * s * 2), cy + rng.gauss(0, 26 * s * 2)
                L = rng.uniform(8, 22) * s * 2
                col = tuple(base_c + (mc - base_c) * rng.uniform(0.35, 0.75))
                w = rng.uniform(4, 9) * s * 2
                _wrapped(c, lambda dx: c.stroke(x + dx, y - L / 2, x + dx, y + L / 2, w, w * 0.7, col, soft=4.0))
    c.img[..., :3] *= bright
    return c.image(name)


def paint_rings(name, size=256, wood="#D9B07A", ring="#B9895A", bark="#6B4630", seed=1):
    """A cut end of a log or stump: rings of pale and darker wood round a
    dark heart, a few cracks from the middle, bark round the edge. The
    picture's circle fills it (use it on a disc with "flat" uv)."""
    import random as _random

    rng = _random.Random(seed)
    c = Canvas(size)
    lin = lambda h: colour(h)[:3]
    m = size / 2
    c.disc(m, m, m, lin(bark), soft=2.0)
    c.disc(m, m, m * 0.9, lin(wood), soft=2.0)
    r = m * 0.84
    while r > m * 0.06:
        col = tuple(np.array(lin(ring)) * rng.uniform(0.85, 1.05))
        cx, cy = m + rng.uniform(-2, 2) * c.s, m + rng.uniform(-2, 2) * c.s
        c.disc(cx, cy, r, col, soft=2.0)
        c.disc(cx, cy, r - rng.uniform(2.5, 4) * c.s * 2, tuple(np.array(lin(wood)) * rng.uniform(0.95, 1.05)), soft=2.0)
        r -= rng.uniform(9, 16) * c.s * 2
    c.disc(m, m, 6 * c.s * 2, lin(ring), soft=2.0)
    for _ in range(3):
        a = rng.uniform(0, 2 * math.pi)
        L = m * rng.uniform(0.3, 0.6)
        c.stroke(m, m, m + math.cos(a) * L, m + math.sin(a) * L, 4 * c.s * 2, 1 * c.s, tuple(np.array(lin(ring)) * 0.7), soft=2.0)
    return c.image(name)


def cut_end(centre, normal, radius, mat, sides=12, wobble=0.0, seed=1, name="cut_end"):
    """A flat round face showing a whole picture (paint_rings: a cut log's or
    stump's end), facing `normal`. wobble: an uneven edge (0.1: 10%)."""
    import random as _random

    rng = _random.Random(seed)
    n = Vector(normal).normalized()
    a = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized()
    b = n.cross(a)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    c = Vector(centre)
    mid = bm.verts.new(c)
    ring = []
    for i in range(sides):
        th = 2 * math.pi * i / sides
        f = 1 + rng.uniform(-wobble, wobble)
        ring.append((bm.verts.new(c + (a * math.cos(th) + b * math.sin(th)) * radius * f), (0.5 + 0.5 * f * math.cos(th), 0.5 + 0.5 * f * math.sin(th))))
    for i in range(sides):
        (v0, uv0), (v1, uv1) = ring[i], ring[(i + 1) % sides]
        f = bm.faces.new((mid, v0, v1))
        for loop, uv in zip(f.loops, ((0.5, 0.5), uv0, uv1)):
            loop[uv_layer].uv = uv
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.dot(n) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def branch(path, radii, mat, sides=7, tile=1.2, u_wraps=1, up=(0, 0, 1), name="branch", cap=False):
    """A round branch (or trunk, root, log) along `path`, `radii` thick at each
    point, with uv for a bark picture: u once (or u_wraps times) round it, v
    along it (one picture every `tile` metres). A radius of 0 makes a point.
    cap: close the far end flat (a cut branch)."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    pts = [Vector(p) for p in path]
    n = len(pts)
    # (each ring's frame carried along the path, so it doesn't twist)
    t0 = (pts[1] - pts[0]).normalized()
    a = Vector(up).cross(t0)
    if a.length < 1e-6:
        a = Vector((1, 0, 0)).cross(t0)
    a.normalize()
    rings, vs = [], []
    along = 0.0
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]).normalized()
        a = (a - t * a.dot(t))
        a = a.normalized() if a.length > 1e-6 else Vector((1, 0, 0)).cross(t).normalized()
        b = t.cross(a)
        if i:
            along += (pts[i] - pts[i - 1]).length
        vs.append(along / tile)
        r = radii[i]
        if r <= 1e-6:
            rings.append(bm.verts.new(p))
        else:
            rings.append([bm.verts.new(p + (a * math.cos(th) + b * math.sin(th)) * r) for th in (2 * math.pi * k / sides for k in range(sides))])
    for i in range(n - 1):
        lo, hi = rings[i], rings[i + 1]
        v0, v1 = vs[i], vs[i + 1]
        for k in range(sides):
            k2 = (k + 1) % sides
            u0, u1 = k / sides * u_wraps, (k + 1) / sides * u_wraps
            if isinstance(lo, list) and isinstance(hi, list):
                f = bm.faces.new((lo[k], lo[k2], hi[k2], hi[k]))
                uvs = ((u0, v0), (u1, v0), (u1, v1), (u0, v1))
            elif isinstance(lo, list):
                f = bm.faces.new((lo[k], lo[k2], hi))
                uvs = ((u0, v0), (u1, v0), ((u0 + u1) / 2, v1))
            elif isinstance(hi, list):
                f = bm.faces.new((lo, hi[k2], hi[k]))
                uvs = (((u0 + u1) / 2, v0), (u1, v1), (u0, v1))
            else:
                continue
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv
    if cap and isinstance(rings[-1], list):
        f = bm.faces.new(rings[-1])
        for loop in f.loops:
            loop[uv_layer].uv = (0.5, vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def _linear_to_srgb(c):
    c = max(0.0, min(1.0, c))
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def _principled(m):
    return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def painted_bands(name, order, height=256, width=4, inset=3):
    """Stage 7h: every part's flat-colour material turned into one material of two small pictures, so a model is one
    draw and its colours read as painted, not plastic (ASSET_GUIDELINES 4.2):
    - the colour picture: a band per material in `order` (the family's own list of material names, the same for every
      model of the family, so they share one picture), each its colour shaded darker at the foot to lighter at the
      top, with faint paper ribs across it;
    - the glow picture: the same bands, each flat at its material's glow (colour times strength, worked out in linear
      colour and saved as sRGB, so it glows as before), black where it doesn't glow.
    Each part's UVs (made for it: the kit's tubes have none) run up its own band by its height, so each part is shaded
    on its own. The material is `name` (one-sided, matte); call it after building, before finish()."""
    bpy.context.view_layer.update()  # (the last parts made have no world matrix yet: their heights read right)
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.name.startswith("COL_")]
    n = len(order)
    look = {}
    for key in order:
        m = _materials.get(key) or bpy.data.materials.get(key)
        assert m is not None, "painted_bands: no material " + key
        b = _principled(m)
        base = list(b.inputs["Base Color"].default_value)[:3]
        em = list(b.inputs["Emission Color"].default_value)[:3]
        st = b.inputs["Emission Strength"].default_value
        look[key] = (base, [c * st for c in em] if st > 0 and max(em) > 0 else [0.0, 0.0, 0.0])
    rnd = random.Random(7)
    col = [0.0] * (width * height * 4)
    glow = [0.0] * (width * height * 4)
    ribs = [1.0 + rnd.uniform(-0.035, 0.035) for _ in range(height)]
    for y in range(height):
        i = min(n - 1, y * n // height)
        y0, y1 = i * height / n, (i + 1) * height / n
        t = max(0.0, min(1.0, (y + 0.5 - y0 - inset) / max(1.0, y1 - y0 - 2 * inset)))
        base, em = look[order[i]]
        shade = (0.86 + 0.22 * t) * ribs[y]
        c = [_linear_to_srgb(v) * shade for v in base]
        g = [_linear_to_srgb(v) for v in em]
        for x in range(width):
            p = (y * width + x) * 4
            col[p:p + 4] = [min(1.0, c[0]), min(1.0, c[1]), min(1.0, c[2]), 1.0]
            glow[p:p + 4] = [g[0], g[1], g[2], 1.0]
    pics = []
    for nm, px in ((name + "_colour", col), (name + "_glow", glow)):
        im = bpy.data.images.get(nm) or bpy.data.images.new(nm, width, height, alpha=False)
        im.pixels.foreach_set(px)
        im.pack()
        pics.append(im)
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        m.use_backface_culling = True
        nt = m.node_tree
        b = _principled(m)
        for im, socket in zip(pics, ("Base Color", "Emission Color")):
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = im
            tex.interpolation = "Linear"
            nt.links.new(tex.outputs["Color"], b.inputs[socket])
        b.inputs["Emission Strength"].default_value = 1.0
        b.inputs["Roughness"].default_value = 0.8
        b.inputs["Metallic"].default_value = 0.0
        _materials[name] = m
    for o in parts:
        keys = [s.material.name if s.material else None for s in o.material_slots]
        assert all(k_ in look for k_ in keys), "painted_bands: " + o.name + " has a material not in the order: " + str(keys)
        me = o.data
        while me.uv_layers:  # (one layer, the same name on every part, so joining keeps them all)
            me.uv_layers.remove(me.uv_layers[0])
        uv = me.uv_layers.new(name="UVMap").data
        zs = [(o.matrix_world @ v.co).z for v in me.vertices]
        lo, hi = min(zs), max(zs)
        span = max(hi - lo, 1e-6)
        for poly in me.polygons:
            i = order.index(keys[poly.material_index])
            v0 = (i * height / n + inset) / height
            v1 = ((i + 1) * height / n - inset) / height
            for li in poly.loop_indices:
                t = (zs[me.loops[li].vertex_index] - lo) / span
                uv[li].uv = (0.5, v0 + (v1 - v0) * t)
        me.materials.clear()
        me.materials.append(m)
        for poly in me.polygons:
            poly.material_index = 0
    return m


def finish(name, opts, budget=None, smooth_angle=35, keep_origin=False, attributes=False):
    """Join the parts into one model, export it, print its stats, render previews.

    It's saved as <name>.glb in the --out folder, so a script can make
    several models (call empty_scene() between them). keep_origin: keep the
    script's own (0, 0, 0) as the pivot (a building whose middle must stay the
    middle of its walls, not of everything sticking out). attributes: export the
    mesh's own point attributes named with a leading "_" too (the farm rework's
    stage 4: an animal's `_leg` marks, read by the game's leg swing)."""
    _apply_all()
    o = _join(name)
    _tidy(o, smooth_angle)
    if keep_origin:
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        pts = [v.co for v in o.data.vertices]
        size = Vector((max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts), max(p.z for p in pts) - min(p.z for p in pts)))
    else:
        size = _pivot_bottom_middle(o)
    tris = triangles(o)

    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), name + ".glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    export_selection(o)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_extras=True,  # (materials' fx settings)
        export_attributes=attributes,
    )
    mats = [s.material.name for s in o.material_slots if s.material]
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    clear_collision()
    if opts.preview:
        preview(o, name, os.path.abspath(opts.preview), size)
    return o


def blend(a, b, t):
    """Weights going from bone a (t <= 0) to bone b (t >= 1), smoothly."""
    t = max(0.0, min(1.0, t))
    t = t * t * (3 - 2 * t)
    return {a: 1 - t, b: t}


def finish_rigged(name, opts, rig, nodes, budget=None, smooth_angle=40, looks=None):
    """Save a character bound to a skeleton (`rig`, an armature). nodes: the
    parts by the name they get in the .glb (the game finds some by name, like
    a hat to hide) -> [(object, rule)]. rule: a bone's name (the part moves
    with that bone), or a function (x, y, z) -> {bone: weight} for parts that
    bend between bones (a sleeve at the elbow). looks: {name: set of parts
    shown}: a preview picture of each (one outfit at a time)."""
    _apply_all()
    made = []
    for node, items in nodes.items():
        objs = []
        for o, rule in items:
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            groups = {}
            for v in o.data.vertices:
                ws = rule(*v.co) if callable(rule) else {rule: 1.0}
                for bone, w in ws.items():
                    if w <= 1e-4:
                        continue
                    if bone not in groups:
                        groups[bone] = o.vertex_groups.new(name=bone)
                    groups[bone].add([v.index], w, "REPLACE")
            objs.append(o)
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1:
            bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = node
        o.data.name = node
        _tidy(o, smooth_angle)
        o.parent = rig
        mod = o.modifiers.new("rig", "ARMATURE")
        mod.object = rig
        made.append(o)
    tris = sum(triangles(o) for o in made)
    pts = [o.matrix_world @ v.co for o in made for v in o.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = hi - lo
    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), name + ".glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    for o in made:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        use_selection=True,
        export_skins=True,
        export_animations=False,
        export_yup=True,
        export_materials="EXPORT",
    )
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) parts={[o.name for o in made]} bottom={lo.z:.3f}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    if opts.preview:
        if looks:
            # (one picture for each look: only its parts showing, e.g. one outfit)
            for look, shown in looks.items():
                for o in made:
                    o.hide_render = o.name not in shown
                preview(made[0], name + "_" + look, os.path.abspath(opts.preview), size)
        else:
            preview(made[0], name, os.path.abspath(opts.preview), size)
    return made


# ---------------------------------------------------------------------------
# Preview pictures (day and night), for looking at a model before it goes in

def _engine():
    s = bpy.context.scene
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            s.render.engine = e
            return e
        except TypeError:
            pass
    s.render.engine = "CYCLES"
    s.cycles.samples = 32
    return "CYCLES"


def preview(o, name, folder, size):
    os.makedirs(folder, exist_ok=True)
    s = bpy.context.scene
    _engine()
    s.render.resolution_x = 900
    s.render.resolution_y = 900
    s.render.film_transparent = False
    s.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in s.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"

    # a patch of warm sand path to stand on
    ground = material("_preview_ground", "sand", "stone")
    bpy.ops.mesh.primitive_plane_add(size=max(size.x, size.y, size.z) * 6)
    bpy.context.object.data.materials.append(ground)

    # camera: a three-quarter view from a person's eye height, framing the whole model
    h = size.z
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 50
    cam = bpy.data.objects.new("cam", cam_data)
    s.collection.objects.link(cam)
    # far enough back that the whole model (its bounding ball) fits, with a little room
    ball = 0.5 * size.length
    dist = ball / math.sin(cam_data.angle / 2) * 1.02
    look = Vector((0.6, -0.8, 0.42)).normalized()
    target = Vector((0, 0, h * 0.5))
    cam.location = target + look * dist
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    s.camera = cam

    sun_data = bpy.data.lights.new("sun", "SUN")
    sun = bpy.data.objects.new("sun", sun_data)
    s.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50), 0, math.radians(35))

    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    bg = world.node_tree.nodes["Background"]

    # (parts the game colours itself (material "leaves", white in the file): green here, to judge them)
    # (and leaf pictures, painted dark: made grey and bright, then green, like the game does)
    for mname, tint in (("leaves", "leaf"), ("leaves_shade", "#4F7A4C"), ("blooms", "#F2B8CC")):
        leaves = bpy.data.materials.get(mname)
        if not leaves:
            continue
        nt = leaves.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
        if not tex:
            b.inputs["Base Color"].default_value = colour(tint)
            continue
        if mname == "blooms":
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1.0
            nt.links.new(tex.outputs["Color"], mix.inputs[6])
            mix.inputs[7].default_value = colour(tint)
            nt.links.new(mix.outputs[2], b.inputs["Base Color"])
            continue
        grey = nt.nodes.new("ShaderNodeRGBToBW")
        nt.links.new(tex.outputs["Color"], grey.inputs[0])
        lift = nt.nodes.new("ShaderNodeMath")
        lift.operation = "MULTIPLY_ADD"
        lift.inputs[1].default_value = 5.0
        lift.inputs[2].default_value = 0.08
        nt.links.new(grey.outputs[0], lift.inputs[0])
        tinted = nt.nodes.new("ShaderNodeMix")
        tinted.data_type = "RGBA"
        tinted.blend_type = "MULTIPLY"
        tinted.inputs[0].default_value = 1.0
        tinted.inputs[6].default_value = colour(tint)
        nt.links.new(lift.outputs[0], tinted.inputs[7])
        nt.links.new(tinted.outputs[2], b.inputs["Base Color"])

    glow = bpy.data.materials.get("glow")
    glow_b = glow.node_tree.nodes["Principled BSDF"] if glow else None

    for when in ("day", "night"):
        if when == "day":
            sun_data.energy = 3.5
            sun_data.color = (1.0, 0.96, 0.9)
            bg.inputs["Color"].default_value = colour("#BFD9EA")
            bg.inputs["Strength"].default_value = 0.9
            if glow_b:
                glow_b.inputs["Emission Strength"].default_value = 0.0
        else:
            sun_data.energy = 0.25
            sun_data.color = (0.6, 0.7, 1.0)
            bg.inputs["Color"].default_value = colour("#1E2440")
            bg.inputs["Strength"].default_value = 0.35
            if glow_b:
                glow_b.inputs["Emission Strength"].default_value = 6.0
        s.render.filepath = os.path.join(folder, f"{name}-{when}.png")
        bpy.ops.render.render(write_still=True)
        print(f"SUNRISE-MODEL preview {s.render.filepath}")
