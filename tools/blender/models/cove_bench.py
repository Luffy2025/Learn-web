"""Lantern Cove's hilltop bench (section 09: docs/design/lantern-cove/section-09/09A-summit.png,
the bench at the lower right, and 09B-lookout.png, the bench up close). A Model Script: see
docs/BLENDER.md. Makes:

  bench_rustic   a chunky storybook plank bench, 1.8 m wide, no arms and no cushion: a seat of three
                 thick planks 0.45 m up, a back of two wide planks bolted to the front of two thick,
                 slightly leaning back posts that run down to the ground as the rear legs, thick square
                 front legs, a bearer rail at each end under the seat and an apron under its back edge;
                 round dark iron bolt heads where the planks meet the posts and rails. Warm honey wood
                 with painted grain, worn lighter on the edges that face up.
                 The sitter faces -Y (Blender), the back towards +Y (as garden_furniture.py's bench).
                 Seat top 0.45 m, the seat's depth centre at y = -0.04 m (from the origin).

The same family as cove_dining.py (the rustic table and ladder-back chairs): chamfered boxes with
weighted normals, one painted wood picture at 512 px a metre along each part's grain, a vertex
colour for soft occlusion (darker towards the ground and underneath, worn top edges lighter).

Materials: bench_rustic_wood, bench_rustic_iron.

Build it:  pwsh -NoProfile -File tools/blender/make-model.ps1 cove_bench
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


# --- weighted normals after the kit's smoothing (as cove_dining.py) -------------------------
_kit_tidy = k._tidy


def _tidy_weighted(o, smooth_angle):
    _kit_tidy(o, smooth_angle)
    mod = o.modifiers.new("weighted", "WEIGHTED_NORMAL")
    mod.mode = "FACE_AREA"
    mod.weight = 50
    mod.keep_sharp = True
    if "hard" in o.vertex_groups:
        mod.vertex_group = "hard"
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)


k._tidy = _tidy_weighted


# --- the wood picture --------------------------------------------------------------------------

def _wrapped(c, fn):
    for dx in (-c.size, 0, c.size):
        fn(dx)


def paint_wood(name, seed=5, size=512):
    """Weathered honey wood that tiles both ways, its grain running up the picture (v): broad soft
    bands, fine darker grain lines, light streaks, a couple of knots, and the wear of an outdoor
    bench: short dark checks (splits along the grain) and paler scuffed patches."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    base, dark, light = np.array(lin("#DBC3A6")), np.array(lin("#A88C72")), np.array(lin("#EDDBC2"))
    c.fill(tuple(base))

    def wavy(x0, width, col, periods, amp, phase, soft, y_from=0.0, y_to=1.0):
        steps = 32
        i0, i1 = int(steps * y_from), int(steps * y_to)
        for i in range(i0, i1):
            y0, y1 = S * i / steps, S * (i + 1) / steps
            xa = x0 + amp * math.sin(TAU * periods * i / steps + phase)
            xb = x0 + amp * math.sin(TAU * periods * (i + 1) / steps + phase)
            w = width * (0.8 + 0.2 * math.sin(TAU * 2 * i / steps + phase * 3))
            if y_to - y_from < 1.0:  # (a short split: thin at both ends)
                t = (i - i0 + 0.5) / max(1, i1 - i0)
                w *= math.sin(math.pi * t)
            _wrapped(c, lambda dx: c.stroke(xa + dx, y0 - 2, xb + dx, y1 + 2, w, w, tuple(col), soft=soft))

    for _ in range(10):  # broad bands
        t = rng.uniform(-0.11, 0.12)
        col = base + ((light if t > 0 else dark) - base) * abs(t) * 1.6
        wavy(rng.uniform(0, S), rng.uniform(30, 90), col, 1, rng.uniform(4, 14), rng.uniform(0, TAU), 14.0)
    for _ in range(9):  # soft, broad hand-painted grain lines
        x = rng.uniform(0, S)
        col = base + (dark - base) * rng.uniform(0.25, 0.45)
        wavy(x, rng.uniform(3.0, 6.0), col, 1, rng.uniform(3, 10), rng.uniform(0, TAU), 3.5)
    for _ in range(9):  # light streaks: short and faded at both ends
        col = base + (light - base) * rng.uniform(0.2, 0.38)
        y0 = rng.uniform(0, 0.7)
        wavy(rng.uniform(0, S), rng.uniform(6, 12), col, 1, rng.uniform(3, 8), rng.uniform(0, TAU), 6.0,
             y0, y0 + rng.uniform(0.15, 0.3))
    for _ in range(12):  # pale worn patches and chips
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = tuple(base + (light - base) * rng.uniform(0.2, 0.35))
        _wrapped(c, lambda dx: c.oval(x + dx, y, rng.uniform(3, 6), rng.uniform(14, 30), col, soft=6.0))
    for _ in range(5):  # checks: short dark splits along the grain
        y0 = rng.uniform(0, 0.8)
        wavy(rng.uniform(0, S), rng.uniform(2.0, 3.5), base + (dark - base) * rng.uniform(0.7, 0.95), 1,
             rng.uniform(1, 3), rng.uniform(0, TAU), 1.2, y0, y0 + rng.uniform(0.08, 0.2))
    for _ in range(2):  # knots
        x, y = rng.uniform(0, S), rng.uniform(S * 0.15, S * 0.85)
        rx, ry = rng.uniform(5, 7), rng.uniform(10, 14)
        _wrapped(c, lambda dx: c.oval(x + dx, y, rx * 1.6, ry * 2.2, tuple(base + (dark - base) * 0.2), soft=8.0))
        _wrapped(c, lambda dx: c.oval(x + dx, y, rx * 0.7, ry * 0.9, tuple(base + (dark - base) * 0.4), soft=5.0))
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    fibre = 0.5 + 0.5 * np.sin(xx * 1.7 + np.sin(yy * TAU / S * 3) * 3.0)
    c.img[..., :3] *= (0.96 + 0.05 * fibre)[..., None]
    c.img[..., :3] *= 1.1  # (the vertex colour takes about this much off everywhere but worn top edges)
    c.img[..., 3] = 1.0
    return c.image(name)


def shaded_picture_material(name, image, kind="wood"):
    """The picture times the vertex colour (soft occlusion): a base-colour texture plus COLOR_0."""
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


# --- parts -------------------------------------------------------------------------------------
TINT = {}


def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def hard(o):
    o.vertex_groups.new(name="hard").add(list(range(len(o.data.vertices))), 1.0, "REPLACE")


def wood_uv(o, rng):
    """The wood picture at 512 px a metre (1 picture = 1 m), grain along the part's longest side."""
    me = o.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    co = [v.co for v in me.vertices]
    dims = [max(p[i] for p in co) - min(p[i] for p in co) for i in range(3)]
    L = max(range(3), key=lambda i: dims[i])
    ou, ov = rng.uniform(0, 1), rng.uniform(0, 1)
    for f in me.polygons:
        a = max(range(3), key=lambda i: abs(f.normal[i]))
        if a == L:
            p_, q_ = [i for i in range(3) if i != L]
        else:
            p_, q_ = [i for i in range(3) if i not in (L, a)][0], L
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = (p[p_] + ou, p[q_] + ov)


def plank(size, mat, rng, at, rot=(0, 0, 0), bevel=0.014, segments=2, taper=None, sag=0.0, zcuts=0, hewn=False):
    """A wooden part: a box with softly rounded edges, the wood picture along it.
    taper=(axis, bottom, top): the cross-section scaled from `bottom` at one end of that axis to `top`
    at the other (a leg flaring to its foot). sag: the middle of a long plank pushed down a little."""
    cuts = 3 if hewn else (2 if sag else 0)
    o = k.box(size, mat, at=(0, 0, 0), bevel=0, segments=1)
    if cuts:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        edges = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > 1e-4]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=cuts, use_grid_fill=True)
        bm.to_mesh(o.data)
        bm.free()
    if zcuts:  # (loops up a post, so it can curve)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        edges = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-4]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=zcuts, use_grid_fill=True)
        bm.to_mesh(o.data)
        bm.free()
    if taper:
        ax, s0, s1 = taper
        half = size[ax] / 2
        for v in o.data.vertices:
            t = (v.co[ax] + half) / (2 * half)
            s = s0 + (s1 - s0) * t
            for i in range(3):
                if i != ax:
                    v.co[i] *= s
    k._bevel(o, bevel, segments)
    o.modifiers["bevel"].limit_method = "ANGLE"
    o.modifiers["bevel"].angle_limit = math.radians(50)
    apply_mods(o)
    if sag:
        half = size[0] / 2
        for v in o.data.vertices:
            t = v.co.x / half
            v.co.z -= sag * (1 - t * t)
    if hewn:
        # hand-hewn: a gentle swell and wave along the length, the ends cut a little out of square
        half = size[0] / 2
        sw, ph, wa = rng.uniform(-0.018, 0.018), rng.uniform(0, TAU), rng.uniform(0.001, 0.002)
        ends = {s_: (rng.uniform(-0.018, 0.018), rng.uniform(-0.012, 0.012)) for s_ in (-1, 1)}
        hy, hz = size[1] / 2, size[2] / 2
        for v in o.data.vertices:
            t = v.co.x / half
            sc = 1 + sw * t + 0.009 * math.sin(TAU * 0.8 * t + ph)
            v.co.y *= sc
            v.co.z *= sc
            v.co.y += wa * math.sin(TAU * 0.7 * t + ph * 1.7)
            if abs(v.co.x) > half - 0.06:
                ky, kz = ends[1 if v.co.x > 0 else -1]
                v.co.x += (ky * v.co.y / hy + kz * v.co.z / hz) * min(1.0, (abs(v.co.x) - (half - 0.06)) / 0.04)
    wood_uv(o, rng)
    hard(o)
    TINT[o.name] = rng.uniform(0.93, 1.05)
    o.location = at
    o.rotation_euler = rot
    return o


def bolt(mat, at, normal, r=0.0275, h=0.025, sides=6):
    """A round brown-iron bolt head: a domed cap on the surface."""
    n = Vector(normal).normalized()
    o = k.lathe([(r, -0.004), (r * 0.93, h * 0.5), (r * 0.5, h * 0.93), (0, h)], mat, sides=sides, name="bolt")
    o.location = Vector(at)
    o.rotation_euler = Vector((0, 0, 1)).rotation_difference(n).to_euler()
    me = o.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    for d in uvl.data:
        d.uv = (0.5, 0.5)
    hard(o)
    return o


def occlusion(objs, top, low=0.6, under=0.78, keep=()):
    """Soft ambient occlusion and a light-from-above gradient as a vertex colour ("Col"): darker
    towards the ground and on faces looking down; worn chamfers facing up a little lighter."""
    for o in objs:
        me = o.data
        if "Col" not in me.color_attributes:
            me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        attr = me.color_attributes["Col"]
        mw = o.matrix_world
        rot = mw.to_3x3()
        for f in me.polygons:
            n = (rot @ f.normal).normalized()
            for li in f.loop_indices:
                if o in keep:
                    attr.data[li].color = (1, 1, 1, 1)
                    continue
                z = (mw @ me.vertices[me.loops[li].vertex_index].co).z
                t = max(0.0, min(1.0, z / top))
                t = t * t * (3 - 2 * t)
                g = low + (1 - low) * t
                if n.z < -0.4:
                    g *= under
                worn = max(abs(n.x), abs(n.y), abs(n.z)) < 0.93 and n.z > 0.2
                g *= 1.08 if worn else 0.9
                g *= TINT.get(o.name, 1.0)
                attr.data[li].color = (min(1.0, g), min(1.0, g) ** 1.02, min(1.0, g) ** 1.04, 1.0)
        me.color_attributes.active_color = attr
        me.color_attributes.render_color_index = me.color_attributes.find("Col")


def shots(name, views, extra=None):
    """Extra pictures next to the kit's previews."""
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
    cam = s.camera
    for tag, eye, look, lens, sun_turn in views:
        sun.rotation_euler = (math.radians(55), 0, math.radians(sun_turn))
        cam.data.lens = lens
        cam.location = Vector(eye)
        cam.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(folder, f"{name}-{tag}.png")
        bpy.ops.render.render(write_still=True)
        print(f"SUNRISE-MODEL preview {s.render.filepath}")


# --- the bench -----------------------------------------------------------------------------------
SEAT = 0.45          # the seat's top
WIDTH = 1.8          # the seat planks' length
ST = 0.09            # plank thickness
LX = 0.72            # the legs' centres, left and right
LEG = 0.13           # the front legs, square
PX, PY = 0.15, 0.13   # the back posts' cross-section
POST_FOOT_Y = 0.225  # (+Y: the back)
POST_TOP = 0.95 
FRONT_Y = -0.22      # the front legs' centres
SEAT_Y = (-0.30, 0.20)   # the seat's front and back edges


def post_y(z):
    """How far back the posts' middle is at height z: nearly upright under the seat, curving back
    above it (as the reference's posts do)."""
    return POST_FOOT_Y + 0.015 * z + 0.17 * z * z


def post_lean(z):
    return math.atan(0.015 + 0.34 * z)


def bench():
    k.empty_scene()
    rng = random.Random(19)
    wood = shaded_picture_material("bench_rustic_wood", paint_wood("bench_rustic_grain"))
    iron = k.material("bench_rustic_iron", "#7A5A40", "metal", rough=0.35)
    woods, bolts = [], []
    under = SEAT - ST

    # the back posts: from the ground, curving back, to just above the top back plank (their tops
    # cut square and softly rounded), a little thicker at the foot
    for sx in (-1, 1):
        H = POST_TOP + 0.02
        o = plank((PX, PY, H), wood, rng, at=(sx * LX, 0, H / 2 - 0.02), bevel=0.032, segments=2,
                  taper=(2, 1.07, 0.94), zcuts=4)
        for v in o.data.vertices:
            v.co.y += post_y(v.co.z + H / 2 - 0.02)
        woods.append(o)

    # the front legs: thick, square, flaring a little to the foot
    for sx in (-1, 1):
        woods.append(plank((LEG, LEG, under + 0.005), wood, rng, at=(sx * LX, FRONT_Y, (under + 0.005) / 2 - 0.01),
                           bevel=0.03, segments=2, taper=(2, 1.08, 0.95)))

    # the end rails (seat bearers) under the seat, front leg to back post, a little past the front leg
    RH, RW = 0.1, 0.08
    zr = under - RH / 2
    y0, y1 = FRONT_Y - LEG / 2 - 0.03, post_y(zr)
    for sx in (-1, 1):
        woods.append(plank((RW, y1 - y0, RH), wood, rng, at=(sx * LX, (y0 + y1) / 2, zr + 0.002),
                           bevel=0.025, segments=2))
    # an apron under the seat's back edge, post to post
    za = under - 0.045
    woods.append(plank((2 * LX - PX + 0.01, 0.05, 0.09), wood, rng, at=(0, post_y(za) - PY / 2 - 0.02, za),
                       bevel=0.02, segments=2))

    # the seat: three thick planks a finger apart, slightly different lengths, each a touch skewed
    N, GAP = 3, 0.022
    depth = SEAT_Y[1] - SEAT_Y[0]
    pd = (depth - GAP * (N - 1)) / N
    for i in range(N):
        y = SEAT_Y[0] + pd / 2 + i * (pd + GAP)
        L = WIDTH - 0.03 - rng.uniform(0.0, 0.02)
        woods.append(plank((L, pd, ST), wood, rng, at=(rng.uniform(-0.006, 0.006), y, SEAT - ST / 2 + rng.uniform(-0.002, 0)),
                           rot=(rng.uniform(-0.01, 0.01), 0, rng.uniform(-0.004, 0.004)), bevel=0.03, segments=2, sag=0.006, hewn=True))
        # (bolt heads on top of each plank where it sits on the end rails)
        for sx in (-1, 1):
            bolts.append(bolt(iron, (sx * LX + rng.uniform(-0.006, 0.006), y, SEAT + 0.0005), (0, 0, 1), r=0.02, h=0.012, sides=5))

    # the back: two wide planks bolted to the front of the posts, leaning with them
    BH, BT, BL = 0.2, 0.09, 1.70
    for zc in (0.585, 0.815):
        a = post_lean(zc)
        fwd = Vector((0, -math.cos(a), math.sin(a)))   # (the plank's front face's normal)
        c = Vector((0, post_y(zc), zc)) + fwd * (PY / 2 + BT / 2 - 0.006)
        c.x = rng.uniform(-0.012, 0.012)
        woods.append(plank((BL - rng.uniform(0, 0.03), BT, BH), wood, rng, at=c, rot=(-a + rng.uniform(-0.01, 0.01), 0, 0),
                           bevel=0.03, segments=2, hewn=True))
        for sx in (-1, 1):
            # (seen from the front: on the plank's face; from behind: on the post's back)
            bolts.append(bolt(iron, Vector((sx * LX, 0, 0)) + c + fwd * (BT / 2 + 0.0005), fwd))
            bolts.append(bolt(iron, Vector((sx * LX, 0, 0)) + c - fwd * (BT / 2 + PY - 0.006 + 0.0005), -fwd))

    # bolts through the legs into the end rails, from the outside, and through the posts from behind
    for sx in (-1, 1):
        bolts.append(bolt(iron, (sx * (LX + LEG * 0.96 / 2 + 0.0005), FRONT_Y, zr), (sx, 0, 0)))
        bolts.append(bolt(iron, (sx * (LX + PX * 0.99 / 2 + 0.0005), post_y(zr), zr), (sx, 0, 0)))

    occlusion(woods, top=0.95, low=0.44)
    occlusion(bolts, top=0.95, keep=bolts)
    # (finish() moves the pivot to the bottom middle of the bounding box: where the seat ends up from it)
    bpy.context.view_layer.update()
    allp = [ob.matrix_world @ v.co for ob in woods + bolts for v in ob.data.vertices]
    cy = (min(p.y for p in allp) + max(p.y for p in allp)) / 2
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    o = k.finish("bench_rustic", opts, budget=2500, smooth_angle=60)

    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    print(f"SUNRISE-MODEL bench seat_top={SEAT:.3f} seat_depth_centre_y={(SEAT_Y[0] + SEAT_Y[1]) / 2 - cy:.3f} seat_front_y={SEAT_Y[0] - cy:.3f} "
          f"x=({min(p.x for p in pts):.3f},{max(p.x for p in pts):.3f}) y=({min(p.y for p in pts):.3f},{max(p.y for p in pts):.3f}) "
          f"z=({min(p.z for p in pts):.3f},{max(p.z for p in pts):.3f}) origin={tuple(round(v, 3) for v in o.location)}")

    shots("bench_rustic", [
        ("lookout", (-2.15, 2.75, 1.45), (0.25, 0.0, 0.45), 50, 160),   # 09B: from behind, to the left
        ("summit", (-2.2, -3.0, 3.3), (0.0, 0.0, 0.42), 50, 200),     # 09A: from above, in front and to the left
        ("front", (0.9, -2.6, 1.1), (0.0, 0.0, 0.5), 38, 200),
        ("side", (2.6, -0.2, 0.75), (0.0, 0.0, 0.5), 38, 120),
    ])
    # a 1.7 m person-sized box for scale, standing in front of one end
    if opts.preview:
        person = k.box((0.42, 0.26, 1.7), k.material("_scale_person", "#8FA7C8", "cloth"), at=(1.25, -0.75, 0.85), bevel=0.02)
        shots("bench_rustic", [("scale", (-2.2, -3.6, 1.7), (0.3, 0.0, 0.7), 35, 200)])
        bpy.data.objects.remove(person)


bench()
