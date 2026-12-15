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

import bpy
import bmesh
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

def _apply_all():
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            continue
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)


def _join(name):
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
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


def finish(name, opts, budget=None, smooth_angle=35):
    """Join the parts into one model, export it, print its stats, render previews.

    It's saved as <name>.glb in the --out folder, so a script can make
    several models (call empty_scene() between them)."""
    _apply_all()
    o = _join(name)
    _tidy(o, smooth_angle)
    size = _pivot_bottom_middle(o)
    tris = triangles(o)

    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), name + ".glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_extras=True,  # (materials' fx settings)
    )
    mats = [s.material.name for s in o.material_slots if s.material]
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    if opts.preview:
        preview(o, name, os.path.abspath(opts.preview), size)
    return o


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
    leaves = bpy.data.materials.get("leaves")
    if leaves:
        b = next(n for n in leaves.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = colour("leaf")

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
