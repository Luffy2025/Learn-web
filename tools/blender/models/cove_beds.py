"""Lantern Cove's vegetable garden pieces (section 06, the garden: docs/design/lantern-cove/section-06/
06A-layout.png and 06B-crops.png; the gate and stepping stones again in section-07/07A-layout.png and
07B-animals.png). A Model Script: see docs/BLENDER.md. Makes:

  garden_bed_raised          a raised timber growing bed, 3.0 x 3.5 m outside, its rim 0.28 m up: two
                             stacked honey planks a side with softly rounded edges, chunky square corner
                             posts a little taller, round dark iron bolt heads at the plank ends; filled
                             with rich dark soil a few cm below the rim, lumpy with clods. No plants.
  garden_gate_arched         a gate for the rustic two-rail fence: two chunky posts 1.25 m tall with
                             bevelled caps, a clear opening 1.8 m wide between them (you walk through
                             along Y), and a plank door with a gently arched top (vertical planks, an
                             arched rim, two battens inside, black strap hinges, a ring latch), hung on
                             the left (-X) post and standing open, swung 100 degrees inward (+Y).
  garden_gate_arched_closed  the same, the door shut in the opening.
  garden_stepping_stone      one pale rounded flat stone, about 0.55 x 0.45 m, its top 4 cm above the
                             ground and its bottom 2 cm into it. Pivot: the ground, under its middle.

The wood is the rustic fence's (cove_arch.py, garden_fence_rustic): the same painted honey grain in two
tones and the same chamfered timbers, so the gate and beds sit with the fence. A vertex colour darkens
everything towards the ground and under things (soft occlusion, light from above), multiplied into the
picture (the .glb's COLOR_0), as in cove_dining.py.

Materials (names of their own: the game shares a pack's materials by name):
  bed_wood, bed_soil, bed_iron            (the bed)
  gate_wood, gate_iron                    (the gate, both variants)
  stepstone_stone                         (the stone)

Build them:  tools\\blender\\make-model.ps1 cove_beds
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
PREVIEWS = os.path.abspath(opts.preview) if opts.preview else None
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))


def lin(hex_colour, light=1.0):
    """#RRGGBB -> 0..1 (r, g, b) for painting (the pictures are sRGB: painted as the hex says)."""
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return (min(1.0, r * light), min(1.0, g * light), min(1.0, b * light))


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


# --- weighted normals after the kit's smoothing (only the hard parts: the "hard" group) ----------
_kit_tidy = k._tidy


def _tidy_weighted(o, smooth_angle):
    _kit_tidy(o, smooth_angle)
    if "hard" not in o.vertex_groups:
        return
    mod = o.modifiers.new("weighted", "WEIGHTED_NORMAL")
    mod.mode = "FACE_AREA"
    mod.weight = 50
    mod.keep_sharp = True
    mod.vertex_group = "hard"
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)


k._tidy = _tidy_weighted


def hard(o):
    o.vertex_groups.new(name="hard").add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    return o


def soft(o):
    """A part that keeps its own smooth shading (not in the "hard" group)."""
    return o


def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def _save(canvas, name):
    if not PREVIEWS:
        return
    img = bpy.data.images.new(name + "_dbg", canvas.size, canvas.size, alpha=True)
    img.pixels.foreach_set(np.clip(canvas.img, 0, 1).ravel())
    img.filepath_raw = os.path.join(PREVIEWS, name + ".png")
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


# =============================================================================================
# The wood picture: the rustic fence's (cove_arch.py), 512 x 512, grain running up the picture (v),
# tiling top to bottom. Two strips across: tone A (posts, door planks), tone B (rails, planks, a
# little darker and more weathered).

WOOD_PX = 512
TONE_A = (0.0, 0.5)
TONE_B = (0.5, 1.0)
PX_PER_M = 380.0      # across a timber (u); along it one picture a metre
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
        for i in range(steps):
            y0, y1 = S * i / steps, S * (i + 1) / steps
            xa = x0 + amp * math.sin(TAU * periods * i / steps + phase)
            xb = x0 + amp * math.sin(TAU * periods * (i + 1) / steps + phase)
            ww = w * (0.8 + 0.2 * math.sin(TAU * 2 * i / steps + phase * 2))
            c.stroke(xa, y0 - 1.5, xb, y1 + 1.5, ww, ww, tuple(col), soft=soft)

    def vwrapped(fn):
        for dy in (-S, 0, S):
            fn(dy)

    for _ in range(7):
        x = rng.uniform(0, width)
        col = b * rng.uniform(0.9, 1.1)
        wavy(x, rng.uniform(18, 40), col, rng.choice((1, 2)), rng.uniform(3, 9), rng.uniform(0, TAU), soft=10)
    for _ in range(int(width / 9)):
        x = rng.uniform(-4, width + 4)
        t = rng.uniform(0.2, 0.5)
        wavy(x, rng.uniform(1.2, 2.6), b + (d - b) * t, rng.choice((1, 2, 3)), rng.uniform(2, 7), rng.uniform(0, TAU), soft=1.6)
    for _ in range(int(width / 16)):
        x = rng.uniform(0, width)
        wavy(x, rng.uniform(2.5, 6), b + (l - b) * rng.uniform(0.4, 0.8), rng.choice((1, 2)), rng.uniform(2, 6), rng.uniform(0, TAU), soft=2.5)
    for _ in range(2 if width > 200 else 1):
        x, y = rng.uniform(width * 0.2, width * 0.8), rng.uniform(40, S - 40)
        rx, ry = rng.uniform(4, 6), rng.uniform(7, 11)

        def knot(dy, x=x, y=y, rx=rx, ry=ry):
            c.oval(x, y + dy, rx + 6, ry + 14, tuple(b + (d - b) * 0.3), soft=5.0)
            c.oval(x, y + dy, rx + 3, ry + 8, tuple(b * 1.03), soft=3.0)
            c.oval(x, y + dy, rx, ry, tuple(b + (d - b) * 0.75), soft=2.5)

        vwrapped(knot)
    for _ in range(int(width / 30)):
        x, y = rng.uniform(0, width), rng.uniform(0, S)
        L = rng.uniform(25, 80)
        col = tuple(b + (d - b) * rng.uniform(0.6, 0.85))
        vwrapped(lambda dy, x=x, y=y, L=L, col=col: c.stroke(x, y + dy, x + rng.uniform(-2, 2), y + dy + L, 1.8, 0.6, col, soft=1.2))
    return c.img[:, :width].copy()


def paint_wood(name):
    S = WOOD_PX
    img = np.zeros((S, S, 4), np.float32)
    for (u0, u1), base, dark, light, seed in (
        (TONE_A, "#BE8A55", "#94653C", "#D9AA72", 3),
        (TONE_B, "#AF7C4B", "#855A35", "#C99A66", 5),
    ):
        x0, x1 = int(round(u0 * S)), int(round(u1 * S))
        img[:, x0:x1] = _wood_strip(x1 - x0, base, dark, light, seed)
    # (the vertex colour takes about this much off the flat faces)
    img[..., :3] = np.clip(img[..., :3] * 1.1, 0, 1)
    c = k.Canvas(S)
    c.img = img
    _save(c, name)
    return c.image(name)


def shaded_picture_material(name, image, kind="wood"):
    """A solid one-sided picture material whose colour is the picture times the vertex colour."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs[0].default_value = 1.0
    nt.links.new(tex.outputs["Color"], mx.inputs[6])
    nt.links.new(vc.outputs["Color"], mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    rough, metal = k.KINDS[kind]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    k._materials[name] = m
    return m


def iron_material(name):
    # (dark warm iron, a little sheen: small accents only)
    return k.material(name, "#3E3632", "metal", rough=0.6, metal=0.3)


# =============================================================================================
# Timber (the fence's way): a chamfered or rounded section swept along a path, uv for the picture

def rounded_section(hw, hd, r, seg=2):
    """A rectangle 2hw x 2hd with its corners rounded (radius r, seg steps a corner), anticlockwise."""
    pts = []
    for cx, cy, a0 in ((hw - r, hd - r, 0.0), (-hw + r, hd - r, 0.5 * math.pi), (-hw + r, -hd + r, math.pi), (hw - r, -hd + r, 1.5 * math.pi)):
        for i in range(seg + 1):
            a = a0 + 0.5 * math.pi * i / seg
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def sweep(path, hw, hd, mat, side, strip=TONE_A, scales=None, chamfer=0.25, caps=(True, True), section=None, name="timber", u_shift=None):
    """A timber along `path` (points), hw wide along `side` and hd the other way (half sizes),
    its corners chamfered (or `section`). u round the timber at PX_PER_M in `strip`; v along it."""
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
    f = 0.5 if u_shift is None else u_shift
    u0 = strip[0] + (u_room - u_span) * f
    us = [u0 + u_span * p / per[-1] for p in per]

    pts = [Vector(p) for p in path]
    n = len(pts)
    scales = scales or [1.0] * n
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings, vs = [], []
    along = random.uniform(0, 1)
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
            fc = bm.faces.new((lo[j], lo[j2], hi[j2], hi[j]))
            for loop, uv in zip(fc.loops, ((us[j], vs[i]), (us[j + 1], vs[i]), (us[j + 1], vs[i + 1]), (us[j], vs[i + 1]))):
                loop[uv_layer].uv = uv
    for end, ring in ((0, rings[0]), (1, rings[-1])):
        if not caps[end]:
            continue
        fc = bm.faces.new(ring)
        for loop, (x, y) in zip(fc.loops, section):
            loop[uv_layer].uv = (u0 + u_span * 0.5 + x * PX_PER_M / WOOD_PX * 0.8, vs[-1 if end else 0] + y * 0.8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return hard(o)


def post(x, y, height, hw, mat, cap=0.07, cap_scale=0.42, foot=-0.06, strip=TONE_A, chamfer=0.16):
    """A square post from `foot` up to `height`, its top bevelled to a low point."""
    path = [(x, y, foot), (x, y, foot + 0.25), (x, y, height - cap), (x, y, height - cap * 0.35), (x, y, height)]
    return sweep(path, hw, hw, mat, side=(1, 0, 0), strip=strip, scales=[1.0, 1.0, 1.0, 0.8, cap_scale], chamfer=chamfer, name="post")


def rail(a, b, hw, hd, mat, side, strip=TONE_B, sag=0.0, steps=1, section=None, u_shift=None):
    a, b = Vector(a), Vector(b)
    pts = []
    for i in range(steps + 1):
        f = i / steps
        p = a + (b - a) * f
        p.z -= sag * math.sin(math.pi * f)
        pts.append(p)
    return sweep(pts, hw, hd, mat, side=side, strip=strip, section=section, u_shift=u_shift, name="rail")


def slab(outline, y0, y1, mat, strip, rng, bevel=0.008, segments=2, name="slab"):
    """A flat board: `outline` (x, z points, anticlockwise seen from -Y) pushed from y0 to y1,
    its edges bevelled; the wood picture on it with the grain up (z)."""
    bm = bmesh.new()
    front = [bm.verts.new((x, y0, z)) for x, z in outline]
    back = [bm.verts.new((x, y1, z)) for x, z in outline]
    n = len(outline)
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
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
        mod.angle_limit = math.radians(40)
        apply_mods(o)
    planar_wood_uv(o, strip, rng, grain=2)
    return hard(o)


def planar_wood_uv(o, strip, rng, grain):
    """The wood picture on a part by projection: grain along axis `grain`, across it the other
    in-face axis, PX_PER_M across, each part from its own place in the strip."""
    me = o.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    co = [v.co for v in me.vertices]
    lo = [min(p[i] for p in co) for i in range(3)]
    hi = [max(p[i] for p in co) for i in range(3)]
    sc = PX_PER_M / WOOD_PX
    widest = max(hi[i] - lo[i] for i in range(3) if i != grain) * sc
    room = max(0.0, (strip[1] - strip[0]) - widest - 0.01)
    ou = strip[0] + 0.005 + rng.uniform(0, room)
    ov = rng.uniform(0, 1)
    for f in me.polygons:
        a = max(range(3), key=lambda i: abs(f.normal[i]))
        if a == grain:
            p_, q_ = [i for i in range(3) if i != grain]
            for li in f.loop_indices:
                p = me.vertices[me.loops[li].vertex_index].co
                uvl.data[li].uv = (ou + (p[p_] - lo[p_]) * sc * 0.5, ov + (p[q_] - lo[q_]) * 0.5)
            continue
        across = [i for i in range(3) if i not in (a, grain)][0]
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = (ou + (p[across] - lo[across]) * sc, ov + p[grain] / V_TILE)


def dome(at, normal, r, h, mat, sides=6, name="bolt"):
    """A round iron bolt head: a low dome on a surface."""
    n = Vector(normal).normalized()
    o = k.lathe([(r, -0.004), (r * 0.8, h * 0.7), (0, h)], mat, sides=sides, name=name)
    o.rotation_euler = Vector((0, 0, 1)).rotation_difference(n).to_euler()
    o.location = Vector(at)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return soft(o)   # (round: smooth, not flat-faced)


# =============================================================================================
# Soft occlusion as a vertex colour ("Col"), light from above

TINT = {}


def occlusion(objs, top, low=0.66, under=0.8, keep=(), extra=None):
    for o in objs:
        me = o.data
        if "Col" not in me.color_attributes:
            me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        attr = me.color_attributes["Col"]
        mw = o.matrix_world
        rot = mw.to_3x3()
        for f in me.polygons:
            nrm = (rot @ f.normal).normalized()
            for li in f.loop_indices:
                if o in keep:
                    attr.data[li].color = (1, 1, 1, 1)
                    continue
                p = mw @ me.vertices[me.loops[li].vertex_index].co
                t = max(0.0, min(1.0, p.z / top))
                t = t * t * (3 - 2 * t)
                g = low + (1 - low) * t
                if nrm.z < -0.4:
                    g *= under
                # (worn edges lighter: chamfers facing up catch the light; flat faces a little under)
                worn = max(abs(nrm.x), abs(nrm.y), abs(nrm.z)) < 0.93 and nrm.z > 0.2
                g *= 1.0 if worn else 0.91
                if extra:
                    g *= extra(o, p, nrm)
                g *= TINT.get(o.name, 1.0)
                g = min(g, 1.0)
                attr.data[li].color = (g, g ** 1.06, g ** 1.15, 1.0)
        me.color_attributes.active_color = attr
        me.color_attributes.render_color_index = me.color_attributes.find("Col")


# =============================================================================================
# Extra preview pictures

def extra_views(name, views, ground="#93AE5E", figure_at=None, setup=None):
    if not PREVIEWS:
        return
    s = bpy.context.scene
    sun = bpy.data.objects.get("sun")
    if sun:
        sun.data.energy = 3.5
        sun.data.color = (1.0, 0.94, 0.84)
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#BFD9EA")
    bg.inputs["Strength"].default_value = 0.9
    gm = bpy.data.materials.get("_preview_ground")
    if gm and ground:
        next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = k.colour(ground)
    if figure_at is not None:
        clay = k.material("_figure", "#E9D7C8", "cloth")
        x, y = figure_at
        k.lathe([(0, 0), (0.17, 0.0), (0.2, 0.3), (0.19, 0.75), (0.14, 0.86), (0.0, 0.88)], clay, at=(x, y, 0), sides=16)
        k.sphere(0.27, clay, at=(x, y, 1.13), segments=16, rings=10)
    if setup:
        setup()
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


def import_glb(name, at=(0, 0, 0), rot_z=0.0):
    """Another Sunrise model into the preview scene (to judge this one beside it)."""
    path = os.path.join(ROOT, "assets", "world", "sunrise", name + ".glb")
    if not os.path.exists(path):
        return []
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.context.scene.objects if o not in before]
    for o in new:
        if o.parent is None:
            o.location = Vector(at) + o.location
            o.rotation_euler.z += rot_z
    return new


# =============================================================================================
# The soil picture: rich dark warm brown, tiling both ways, small clods lit from the upper left

def paint_soil(name, size=512):
    rng = random.Random(17)
    S = size
    c = k.Canvas(S)
    base = np.array(lin("#4F3322"))
    dark = np.array(lin("#352116"))
    deep = np.array(lin("#24160D"))
    mid = np.array(lin("#664330"))
    lit = np.array(lin("#875C3E"))
    c.fill(tuple(base))

    def w2(fn):
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                fn(dx, dy)

    # broad soft patches, damp darker and drier lighter
    for _ in range(22):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(50, 120)
        t = rng.uniform(-0.6, 0.5)
        col = tuple(base + ((mid if t > 0 else dark) - base) * abs(t))
        w2(lambda dx, dy, x=x, y=y, r=r, col=col: c.oval(x + dx, y + dy, r, r * 0.8, col, soft=45.0))
    # crumbs: irregular little clods (two or three overlapping blobs), each with a dark crevice
    # under it and its top catching the light; big ones first, the fine tilth over them
    for count, r0, r1 in ((150, 14, 24), (380, 7, 13), (900, 2.5, 6), (900, 1.2, 2.4)):
        for _ in range(count):
            x, y = rng.uniform(0, S), rng.uniform(0, S)
            r = rng.uniform(r0, r1)
            t = rng.uniform(0.15, 0.85)
            body = tuple(np.clip(base + (mid - base) * t, 0, 1))
            top = tuple(np.clip(np.array(body) + (lit - np.array(body)) * rng.uniform(0.3, 0.6), 0, 1))
            lobes = [(rng.uniform(-0.45, 0.45) * r, rng.uniform(-0.35, 0.35) * r, r * rng.uniform(0.55, 0.85), rng.uniform(0, 3)) for _ in range(rng.choice((1, 2, 3)))]

            def clod(dx, dy, x=x, y=y, r=r, body=body, top=top, lobes=lobes):
                for ox, oy, rr, an in lobes:
                    c.oval(x + dx + ox + rr * 0.15, y + dy + oy - rr * 0.3, rr * 1.15, rr * 0.95, tuple(mix(deep, dark, 0.5)), soft=2.4, angle=an)
                for ox, oy, rr, an in lobes:
                    c.oval(x + dx + ox, y + dy + oy, rr, rr * 0.8, body, soft=1.8, angle=an)
                if r > 2.4:
                    for ox, oy, rr, an in lobes:
                        c.oval(x + dx + ox - rr * 0.2, y + dy + oy + rr * 0.25, rr * 0.55, rr * 0.38, top, soft=2.4, angle=an)

            w2(clod)
    # a little grit
    for _ in range(60):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(0.8, 1.6)
        col = tuple(lin("#8E7158")) if rng.random() < 0.5 else tuple(deep)
        w2(lambda dx, dy, x=x, y=y, r=r, col=col: c.disc(x + dx, y + dy, r, col, soft=1.0))
    c.img[..., 3] = 1.0
    _save(c, name)
    return c.image(name)


# =============================================================================================
# The raised bed

BED_W, BED_D = 3.0, 3.5     # outside, X and Y
BED_POST = 0.095            # half a corner post (0.19 m square)
PLANK_T = 0.055             # half a plank's thickness (0.11 m)
PLANK_IN = 0.008            # planks set in a touch from the posts' outer faces
RIM = 0.28
POST_H = 0.335
SOIL_Z = 0.236              # the soil's general level (5 cm under the rim)


def bed():
    k.empty_scene()
    TINT.clear()
    rng = random.Random(606)
    random.seed(606)
    wood = shaded_picture_material("bed_wood", paint_wood("bed_wood_pic"))
    soil_m = shaded_picture_material("bed_soil", paint_soil("bed_soil_pic"), kind="stone")
    iron = iron_material("bed_iron")
    hx, hy = BED_W / 2, BED_D / 2
    woods, irons = [], []

    # corner posts: chunky, their tops bevelled, a little above the planks
    for sx in (-1, 1):
        for sy in (-1, 1):
            o = post(sx * (hx - BED_POST), sy * (hy - BED_POST), POST_H, BED_POST, wood, cap=0.035, cap_scale=0.72, foot=-0.05, chamfer=0.2)
            TINT[o.name] = rng.uniform(0.95, 1.03)
            woods.append(o)

    # the planks: two a side, stacked, softly rounded, their ends inside the posts
    planks = ((0.066, 0.074), (0.211, 0.069))   # (centre z, half height)
    for zc, hh in planks:
        sec = rounded_section(PLANK_T, hh, 0.026, seg=2)
        for sy in (-1, 1):   # the two sides along X
            y = sy * (hy - PLANK_IN - PLANK_T)
            x0 = hx - BED_POST
            o = rail((-x0, y, zc + rng.uniform(-0.003, 0.003)), (x0, y, zc + rng.uniform(-0.003, 0.003)), PLANK_T, hh, wood, side=(0, 1, 0), section=sec, u_shift=rng.random())
            TINT[o.name] = rng.uniform(0.92, 1.04)
            woods.append(o)
        for sx in (-1, 1):   # the two sides along Y
            x = sx * (hx - PLANK_IN - PLANK_T)
            y0 = hy - BED_POST
            o = rail((x, -y0, zc + rng.uniform(-0.003, 0.003)), (x, y0, zc + rng.uniform(-0.003, 0.003)), PLANK_T, hh, wood, side=(1, 0, 0), section=sec, u_shift=rng.random())
            TINT[o.name] = rng.uniform(0.92, 1.04)
            woods.append(o)

    # iron bolt heads: one at each end of each plank, on its outer face, beside the post
    for zc, hh in planks:
        for sy in (-1, 1):
            y = sy * (hy - PLANK_IN)
            for sx in (-1, 1):
                irons.append(dome((sx * (hx - 2 * BED_POST - 0.055), y, zc), (0, sy, 0), 0.025, 0.013, iron, sides=10))
        for sx in (-1, 1):
            x = sx * (hx - PLANK_IN)
            for sy in (-1, 1):
                irons.append(dome((x, sy * (hy - 2 * BED_POST - 0.055), zc), (sx, 0, 0), 0.025, 0.013, iron, sides=10))

    # --- the soil ---------------------------------------------------------------------------
    ix = hx - PLANK_IN - 2 * PLANK_T + 0.012   # (a touch into the planks: no gap)
    iy = hy - PLANK_IN - 2 * PLANK_T + 0.012
    blobs = []
    for _ in range(70):
        blobs.append((rng.uniform(-ix, ix), rng.uniform(-iy, iy), rng.uniform(0.12, 0.26), rng.uniform(-0.008, 0.022)))

    def height(x, y):
        fx, fy = min(1.0, abs(x) / ix), min(1.0, abs(y) / iy)
        z = SOIL_Z + 0.02 * (1 - fx ** 4) * (1 - fy ** 4)
        for bx, by, r, h in blobs:
            d2 = ((x - bx) ** 2 + (y - by) ** 2) / (r * r)
            if d2 < 6:
                z += h * math.exp(-d2)
        # (settled a little lower right against the planks)
        edge = min(ix - abs(x), iy - abs(y))
        z -= 0.012 * math.exp(-max(edge, 0) / 0.06)
        return min(z, RIM - 0.018)

    NX, NY = 26, 30
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    grid = []
    for j in range(NY + 1):
        row = []
        for i in range(NX + 1):
            x = -ix + 2 * ix * i / NX
            y = -iy + 2 * iy * j / NY
            z = height(x, y)
            if 0 < i < NX and 0 < j < NY:
                x += rng.uniform(-0.03, 0.03)
                y += rng.uniform(-0.03, 0.03)
                # (turned soil: lumpy all over, a little more in the middle than at the edges)
                edge = min(ix - abs(x), iy - abs(y))
                z = height(x, y) + rng.uniform(-0.006, 0.012) * min(1.0, edge / 0.15)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(NY):
        for i in range(NX):
            a, b, c_, d = grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]
            # (diagonals alternating: no visible grain to the triangles)
            if (i + j) % 2:
                fs = (bm.faces.new((a, b, c_)), bm.faces.new((a, c_, d)))
            else:
                fs = (bm.faces.new((a, b, d)), bm.faces.new((b, c_, d)))
            for f in fs:
                for loop in f.loops:
                    loop[uvl].uv = (loop.vert.co.x * 0.9, loop.vert.co.y * 0.9)
    me = bpy.data.meshes.new("soil")
    bm.to_mesh(me)
    bm.free()
    soil = bpy.data.objects.new("soil", me)
    bpy.context.scene.collection.objects.link(soil)
    soil.data.materials.append(soil_m)
    soft(soil)

    # clods: low irregular lumps sitting in the soil
    clods = []
    placed = []
    tries = 0
    while len(clods) < 9 and tries < 800:
        tries += 1
        x, y = rng.uniform(-ix + 0.1, ix - 0.1), rng.uniform(-iy + 0.1, iy - 0.1)
        r = rng.uniform(0.05, 0.085)
        if any((x - px) ** 2 + (y - py) ** 2 < (r + pr + 0.04) ** 2 for px, py, pr in placed):
            continue
        placed.append((x, y, r))
        h = r * rng.uniform(0.45, 0.75)
        z0 = height(x, y)
        cb = bmesh.new()
        cuv = cb.loops.layers.uv.new("UVMap")
        n = 6
        a0 = rng.uniform(0, TAU)
        sq = rng.uniform(0.65, 0.95)
        rings_ = []
        # (a rounded lump: sunk foot, full waist, shoulder, top)
        for rs, zs in ((1.05, -0.3), (1.0, 0.4), (0.62, 0.85)):
            ring = []
            for q in range(n):
                a = a0 + TAU * q / n + rng.uniform(-0.15, 0.15)
                rr = r * rs * rng.uniform(0.85, 1.12)
                ring.append(cb.verts.new((x + math.cos(a) * rr, y + math.sin(a) * rr * sq, z0 + h * zs * rng.uniform(0.85, 1.1))))
            rings_.append(ring)
        apex = cb.verts.new((x + rng.uniform(-0.15, 0.15) * r, y + rng.uniform(-0.15, 0.15) * r, z0 + h))
        for lo_, hi_ in zip(rings_, rings_[1:]):
            for q in range(n):
                q2 = (q + 1) % n
                cb.faces.new((lo_[q], lo_[q2], hi_[q2], hi_[q]))
        for q in range(n):
            cb.faces.new((rings_[-1][q], rings_[-1][(q + 1) % n], apex))
        for f in cb.faces:
            for loop in f.loops:
                loop[cuv].uv = (loop.vert.co.x * 0.9 + 0.37, loop.vert.co.y * 0.9 + 0.21)
        cb.normal_update()
        cme = bpy.data.meshes.new("clod")
        cb.to_mesh(cme)
        cb.free()
        co = bpy.data.objects.new("clod", cme)
        bpy.context.scene.collection.objects.link(co)
        co.data.materials.append(soil_m)
        soft(co)
        clods.append(co)

    occlusion(woods, top=RIM + 0.02, low=0.7, under=0.8)
    occlusion(irons, top=1.0, keep=irons)

    def soil_shade(o, p, nrm):
        # (darker into the corners and against the planks, the planks' own shade)
        edge = min(ix - abs(p.x), iy - abs(p.y))
        g = 1.0 - 0.38 * math.exp(-max(edge, 0.0) / 0.13)
        corner = math.hypot(max(0, abs(p.x) - (ix - 0.3)), max(0, abs(p.y) - (iy - 0.3)))
        g *= 1.0 - 0.15 * min(1.0, corner / 0.3)
        # (clods: lit on top, their foot dark where they sit in the soil)
        if o.name.startswith("clod"):
            g *= 1.04 if nrm.z > 0.6 else 0.95
            if p.z < height(p.x, p.y) + 0.003:
                g *= 0.84
        return g / 0.91   # (soil has no worn edges: undo the flat-face darkening)

    occlusion([soil] + clods, top=0.001, low=1.0, under=1.0, extra=soil_shade)

    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    o = k.finish("garden_bed_raised", opts, budget=3000, smooth_angle=55, keep_origin=True)
    extra_views(
        "garden_bed_raised",
        [
            ("ref", (0.4, -4.3, 1.9), (0, 0.3, 0.1), 32),              # (like 06B: low, from the path)
            ("game", (5.5, -9.0, 7.0), (0, 0, 0.2), 35),
            ("above", (0.2, -2.6, 8.0), (0, 0, 0.1), 32),
            ("close", (2.25, -2.75, 0.75), (1.25, -1.45, 0.2), 40),
        ],
        figure_at=(2.3, 0.6),
    )
    return o


# =============================================================================================
# The gate

G_POST = 0.11         # half a gate post (0.22 m: chunkier than the fence's 0.18)
G_POST_H = 1.25
OPENING = 1.8         # clear, between the posts' inner faces
G_PX = OPENING / 2 + G_POST
DOOR_GAP = 0.016
DOOR_HALF = OPENING / 2 - DOOR_GAP     # the door's half width
DOOR_T = 0.048        # the planks' thickness
DOOR_BOTTOM = 0.04
DOOR_SPRING = 0.92    # the edges' height
DOOR_TOP = 1.22       # the arch's top, in the middle
N_PLANKS = 7
HINGE = (-OPENING / 2 - 0.08, G_POST)   # the hinge pin (x, y): in the left post's inner corner, the garden side
# (set 8 cm into the post, so the open door, its rim and straps clear the opening)
OUT_Y = G_POST - DOOR_T          # the door's outside face (towards -Y), closed
# (the arch: a circle through the two springing points and the top)
_R = (DOOR_HALF ** 2 + (DOOR_TOP - DOOR_SPRING) ** 2) / (2 * (DOOR_TOP - DOOR_SPRING))
_ZC = DOOR_TOP - _R


def arch_z(x):
    return _ZC + math.sqrt(max(0.0, _R * _R - x * x))


def strap(z, length, mat, rng, y):
    """A black strap hinge on the door's outside face: from the hinge edge across the door, its
    end a rounded spear, with bolt heads along it."""
    x0 = HINGE[0] + 0.01
    h = 0.062
    x1 = x0 + length
    # (the end flares into a rounded leaf, the blacksmith's way)
    outline = [(x0, z - h / 2), (x1 - 0.11, z - h / 2), (x1 - 0.075, z - h * 0.95), (x1 - 0.03, z - h * 0.8), (x1, z), (x1 - 0.03, z + h * 0.8), (x1 - 0.075, z + h * 0.95), (x1 - 0.11, z + h / 2), (x0, z + h / 2)]
    o = slab(outline, y - 0.008, y, mat, TONE_A, rng, bevel=0.0025, segments=1, name="strap")
    parts = [o]
    for f in (0.1, 0.4, 0.7):
        parts.append(dome((x0 + length * f, y - 0.008, z), (0, -1, 0), 0.012, 0.008, mat, sides=6))
    parts.append(dome((x1 - 0.06, y - 0.008, z), (0, -1, 0), 0.013, 0.009, mat, sides=6))
    return parts


def gate(name, swing_deg):
    k.empty_scene()
    TINT.clear()
    rng = random.Random(707)
    random.seed(707)
    wood = shaded_picture_material("gate_wood", paint_wood("gate_wood_pic"))
    iron = iron_material("gate_iron")
    woods, irons, door_parts = [], [], []

    # --- the posts ----------------------------------------------------------------------------
    for sx in (-1, 1):
        o = post(sx * G_PX, 0.0, G_POST_H, G_POST, wood, cap=0.1, cap_scale=0.4, foot=-0.07, chamfer=0.18)
        TINT[o.name] = rng.uniform(0.97, 1.03)
        woods.append(o)
    # pintles: the hinge pins' iron plates on the left post's inner face, the garden side
    for z in (0.3, 0.85):
        irons.append(k.box((0.012, 0.05, 0.07), iron, at=(-OPENING / 2 - 0.006, G_POST - 0.03, z), bevel=0.003, segments=1))
        irons[-1] = hard(irons[-1])

    # --- the door (built shut; then swung on the hinge line) ---------------------------------
    pw = 2 * DOOR_HALF / N_PLANKS
    gap = 0.0015
    for i in range(N_PLANKS):
        xa = -DOOR_HALF + i * pw + gap / 2
        xb = xa + pw - gap
        xm = (xa + xb) / 2
        bottom = DOOR_BOTTOM + rng.uniform(-0.006, 0.006)
        outline = [(xa, bottom), (xb, bottom), (xb, arch_z(xb)), (xm, arch_z(xm) + 0.002), (xa, arch_z(xa))]
        o = slab(outline, OUT_Y, OUT_Y + DOOR_T, wood, TONE_A, rng, bevel=0.009, segments=2, name="plank")
        TINT[o.name] = rng.uniform(0.9, 1.05)
        door_parts.append(o)
        woods.append(o)
    # the arched rim on the outside: a band following the top edge, a little in from it
    arc_pts = []
    for i in range(15):
        x = -DOOR_HALF + 0.012 + (2 * DOOR_HALF - 0.024) * i / 14
        arc_pts.append((x, OUT_Y - 0.016, arch_z(x) - 0.052))
    o = sweep(arc_pts, 0.02, 0.05, wood, side=(0, 1, 0), strip=TONE_B, chamfer=0.4, name="rim")
    door_parts.append(o)
    woods.append(o)
    # two battens across the inside face
    for z in (0.3, 0.85):
        o = rail((-DOOR_HALF + 0.06, G_POST + 0.02, z), (DOOR_HALF - 0.06, G_POST + 0.02, z), 0.02, 0.065, wood, side=(0, 1, 0), strip=TONE_B, section=rounded_section(0.02, 0.065, 0.012, 2))
        door_parts.append(o)
        woods.append(o)
    # black strap hinges on the outside, over the battens
    for z in (0.3, 0.85):
        for p in strap(z, 0.78, iron, rng, OUT_Y):
            door_parts.append(p)
            irons.append(p)
    # hinge knuckles at the post's inner corner (on the post: they stay put when it swings)
    for z in (0.3, 0.85):
        o = k.cylinder(0.022, 0.09, iron, at=(-OPENING / 2 - 0.008, G_POST + 0.004, z), sides=8, bevel=0.004, segments=1)
        apply_mods(o)
        hard(o)
        irons.append(o)
    # the ring latch: a round back plate, a boss, the ring hanging from it (outside face)
    lx, lz = DOOR_HALF - 0.24, 0.74
    plate = k.lathe([(0.0, 0.0), (0.058, 0.0), (0.058, 0.005), (0.048, 0.012), (0.0, 0.013)], iron, sides=12, name="plate")
    plate.rotation_euler = (math.radians(90), 0, 0)
    plate.location = (lx, OUT_Y, lz)
    boss = k.lathe([(0.0, 0.0), (0.016, 0.0), (0.014, 0.03), (0.0, 0.034)], iron, sides=8, name="boss")
    boss.rotation_euler = (math.radians(90), 0, 0)
    boss.location = (lx, OUT_Y, lz)
    ring = k.torus(0.064, 0.013, iron, at=(lx, OUT_Y - 0.042, lz - 0.066), rot=(math.radians(90 - 12), 0, 0), sides=16, ring_sides=6)
    for o in (plate, boss, ring):
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        apply_mods(o)
        hard(o)
        door_parts.append(o)
        irons.append(o)

    # swing the door in about the hinge line (it opens into the garden, +Y)
    if swing_deg:
        pivot = Vector((HINGE[0], HINGE[1], 0))
        m = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(swing_deg), 4, "Z") @ Matrix.Translation(-pivot)
        for o in door_parts:
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            o.data.transform(m)
            o.data.update()
        inner = max(v.co.x for o in door_parts for v in o.data.vertices if v.co.y > -G_POST)
        print(f"SUNRISE-MODEL open door's innermost x: {inner:.3f} (the opening starts at {-OPENING / 2:.3f})")

    occlusion(woods, top=G_POST_H, low=0.72, under=0.82)
    occlusion(irons, top=1.0, keep=irons)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    o = k.finish(name, opts, budget=3000, smooth_angle=40, keep_origin=True)

    def fences():
        # the rustic fence either side, to judge the gate beside it
        for sx in (-1, 1):
            import_glb("garden_fence_rustic", at=(sx * (G_PX + 1.0), 0, 0))
            import_glb("garden_fence_rustic", at=(sx * (G_PX + 3.0), 0, 0))

    extra_views(
        name,
        [
            ("ref", (0.6, -6.0, 3.6), (0, 0.3, 0.6), 35),          # (like 06A / 07A: from outside, above)
            ("front", (0.0, -4.6, 1.3), (0, 0, 0.75), 40),
            ("inside", (1.6, 4.2, 1.7), (-0.3, 0.3, 0.7), 40, 215),
            ("close", (-0.1, -1.9, 1.15), (-0.2, 0.0, 0.7), 40),
            ("above", (0.3, -1.5, 7.5), (0, 0.3, 0.3), 35),
        ],
        figure_at=(-2.0, -0.9),
        setup=fences,
    )
    return o


# =============================================================================================
# The stepping stone

def paint_stone(name, size=256):
    """Warm buff sandstone: soft broad clouds of lighter and darker buff, a faint fine grain,
    a few tiny specks; tiles both ways."""
    rng = random.Random(31)
    S = size
    c = k.Canvas(S)
    base = np.array(lin("#CFB189"))
    c.fill(tuple(base))
    cols = [lin("#CAAB82"), lin("#D6BB93"), lin("#CDAF88"), lin("#D8BF99"), lin("#C9AB84")]

    def w2(fn):
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                fn(dx, dy)

    for count, r0, r1 in ((44, 30, 70),):
        for _ in range(count):
            x, y = rng.uniform(0, S), rng.uniform(0, S)
            r = rng.uniform(r0, r1)
            col = rng.choice(cols)
            sq, an = rng.uniform(0.5, 1.0), rng.uniform(0, 3)
            w2(lambda dx, dy, x=x, y=y, r=r, col=col, sq=sq, an=an: c.oval(x + dx, y + dy, r, r * sq, col, soft=r * 1.4, angle=an))
    # a fine soft grain: lots of tiny spots a shade lighter or darker
    for _ in range(500):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        f = rng.uniform(0.95, 1.05)
        r = rng.uniform(1.5, 3.5)
        col = tuple(np.clip(base * f, 0, 1))
        w2(lambda dx, dy, x=x, y=y, col=col, r=r: c.disc(x + dx, y + dy, r, col, soft=3.0))
    for _ in range(90):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = lin("#B89B74") if rng.random() < 0.8 else lin("#DCC6A2")
        r = rng.uniform(0.5, 0.9)
        w2(lambda dx, dy, x=x, y=y, col=col, r=r: c.disc(x + dx, y + dy, r, col, soft=1.6))
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    grain = 0.5 + 0.5 * np.sin(xx * TAU / S * 9 + np.sin(yy * TAU / S * 2) * 2.0)
    c.img[..., :3] *= (0.98 + 0.03 * grain)[..., None]
    c.img[..., 3] = 1.0
    _save(c, name)
    return c.image(name)


def stepping_stone():
    k.empty_scene()
    TINT.clear()
    rng = random.Random(77)
    mat = shaded_picture_material("stepstone_stone", paint_stone("stepstone_stone_pic"), kind="stone")
    RX, RY = 0.275, 0.225
    N = 16
    ph = [rng.uniform(0, TAU) for _ in range(3)]

    def radius(a):
        # (a rounded, slightly irregular oval: a little squarer, a little dented)
        e = 1.0 / ((abs(math.cos(a)) ** 2.6 + abs(math.sin(a)) ** 2.6) ** (1 / 2.6))
        e = 0.6 + 0.4 * e
        return e * (1 + 0.045 * math.sin(2 * a + ph[0]) + 0.03 * math.sin(3 * a + ph[1]) + 0.02 * math.sin(5 * a + ph[2]))

    rings = ((0.95, -0.02), (1.0, 0.01), (0.975, 0.03), (0.91, 0.039), (0.76, 0.0435), (0.42, 0.0452))
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    vr = []
    for s, z in rings:
        row = []
        for q in range(N):
            a = TAU * q / N
            r = radius(a)
            row.append(bm.verts.new((math.cos(a) * RX * r * s, math.sin(a) * RY * r * s, z)))
        vr.append(row)
    top = bm.verts.new((0.0, 0.0, 0.0457))
    for i in range(len(rings) - 1):
        for q in range(N):
            q2 = (q + 1) % N
            bm.faces.new((vr[i][q], vr[i][q2], vr[i + 1][q2], vr[i + 1][q]))
    for q in range(N):
        bm.faces.new((vr[-1][q], vr[-1][(q + 1) % N], top))
    for f in bm.faces:
        for loop in f.loops:
            p = loop.vert.co
            loop[uvl].uv = (p.x / 0.62 + 0.5, p.y / 0.62 + 0.5)
    me = bpy.data.meshes.new("stone")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("stone", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    soft(o)

    def stone_shade(ob, p, nrm):
        g = 1.0 if p.z > 0.035 else (0.84 if p.z > 0.0 else 0.62)
        return g / 0.91

    occlusion([o], top=0.001, low=1.0, under=1.0, extra=stone_shade)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    res = k.finish("garden_stepping_stone", opts, budget=200, smooth_angle=70, keep_origin=True)

    def path():
        # a short path of them, turned and nudged, like 07A
        src = bpy.data.objects["garden_stepping_stone"]
        r2 = random.Random(5)
        for i, (x, y) in enumerate(((-0.33, -0.62), (0.32, -0.55), (-0.3, -1.2), (0.3, -1.15), (0.0, -1.78))):
            d = src.copy()
            d.location = (x, y, 0)
            d.rotation_euler.z = r2.uniform(-0.5, 0.5)
            s = r2.uniform(0.9, 1.08)
            d.scale = (s, s, 1)
            bpy.context.scene.collection.objects.link(d)

    def path_and_ground():
        path()
        for ob in bpy.context.scene.objects:
            if ob.type == "MESH" and ob.data.materials and ob.data.materials[0] and ob.data.materials[0].name == "_preview_ground":
                ob.scale = (8, 8, 1)

    extra_views(
        "garden_stepping_stone",
        [
            ("close", (0.6, -0.9, 0.6), (0, 0, 0.0), 40),
            ("path", (0.9, -3.8, 1.9), (0, -0.8, 0.0), 38),
        ],
        setup=path_and_ground,
    )
    return res


bed()
gate("garden_gate_arched", 100)
gate("garden_gate_arched_closed", 0)
stepping_stone()
