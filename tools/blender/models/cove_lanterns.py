"""Lantern Cove's garden lanterns (section 05: docs/design/lantern-cove/section-05/, pictures
05A-garden.png and 05C-pergola.png). A Model Script: see docs/BLENDER.md. Makes:

  lantern_post_garden   a short garden lantern on a chunky square wooden post, 1.2 m above the ground (5 cm more in it): a square
                        head whose glass widens towards the top, a bar down each pane, a flat
                        overhanging eave, a pyramid roof and an acorn finial. Pivot: the middle, at ground level.
  lantern_hanging       a six-sided lantern hanging from a ring and two chain links, 0.62 m in all:
                        a faceted dome, an eave, glass widening towards the top, a tray and a drop.
                        Pivot: the TOP of the ring (where it hangs); it hangs down (-Z).
  lantern_wall          a square lantern under a curled iron bracket on a round wall plate, 0.45 m.
                        Pivot: the middle of the wall plate's back (Y = 0); it sticks out along +Y.

The glass is "window_glass" (the game warms it at sunset and lights it at night): warm amber,
a painted glow brighter low in the middle (a flame), slightly lit by day.

Build them:  tools\\blender\\make-model.ps1 cove_lanterns
"""

import math
import os
import random
import sys
from types import SimpleNamespace

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi


# ---------------------------------------------------------------------------
# Materials

def lin(h):
    return k.colour(h)[:3]


def glass_material():
    """Warm amber glass with a painted glow: brighter low in the middle, deeper amber at the edges."""
    c = k.Canvas(128)  # (in its own pixels: 0-128)
    c.fill(lin("#E9A458"))
    for i, (rx, ry, col) in enumerate(((60, 66, "#F2B76C"), (48, 56, "#F7C47C"), (38, 46, "#FAD08E"),
                                       (28, 34, "#FDDFA8"), (19, 24, "#FFEDC6"), (11, 15, "#FFF6E0"))):
        c.oval(64, 54, rx, ry, lin(col), soft=40 - 5 * i)
    img = c.image("lantern_glass_glow")
    m = bpy.data.materials.new("window_glass")
    m.use_nodes = True
    m.use_backface_culling = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 0.55
    b.inputs["Roughness"].default_value = 0.65
    m.roughness = 0.65
    return m


def wood_material():
    """The post's wood: warm mid-brown with long darker and lighter streaks and a knot or two (tiles)."""
    rng = random.Random(11)
    c = k.Canvas(256)  # (in its own pixels: 0-256)
    c.fill(lin("#B88A5C"))
    for _ in range(40):
        x = rng.uniform(0, 256)
        tone = rng.choice(("#A57650", "#AA7B53", "#C49568", "#CCA073", "#956842"))
        w = rng.uniform(2, 7)
        y0, y1 = rng.uniform(-30, 100), rng.uniform(160, 290)
        drift = rng.uniform(-5, 5)

        def s(dx, x=x, tone=tone, w=w, y0=y0, y1=y1, drift=drift):
            c.stroke(x + dx, y0, x + dx + drift, y1, w, w * 0.6, lin(tone), soft=8)
        k._wrapped(c, s)
    for _ in range(2):
        x, y = rng.uniform(30, 225), rng.uniform(40, 215)
        c.oval(x, y, 7, 14, lin("#8A5A3A"), soft=8)
        c.oval(x, y, 3, 6, lin("#5E3A24"), soft=5)
    return k.picture_material("post_wood", c.image("post_wood_grain"), cutout=False, rough=0.8, two_sided=False)


def box_uv(o, per_m=2.0):
    """UVs by box projection (grain runs up the post): 1 picture per 1/per_m metres."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        for lp in f.loops:
            p = lp.vert.co
            if abs(n.z) > max(abs(n.x), abs(n.y)):
                lp[uv].uv = (p.x * per_m, p.y * per_m)
            elif abs(n.x) > abs(n.y):
                lp[uv].uv = (p.y * per_m + 0.37, p.z * per_m)
            else:
                lp[uv].uv = (p.x * per_m + 0.11, p.z * per_m)
    bm.to_mesh(o.data)
    bm.free()


# ---------------------------------------------------------------------------
# Shapes for the lantern heads. N sides; f = the flat half-width (the middle of a side to the axis).

def corner(N, f):
    return f / math.cos(math.pi / N)


def ring(profile, mat, N, at=(0, 0, 0), bevel=0.0):
    """Spin an N-sided shape from (flat half-width, z) points, its sides square to X and Y."""
    o = k.lathe([(corner(N, f), z) for f, z in profile], mat, at=at, sides=N, rot=(0, 0, math.pi / N))
    return k._bevel(o, bevel, 1) if bevel else o


def corners(N, f, z, cx=0.0, cy=0.0):
    return [Vector((cx + corner(N, f) * math.cos(math.pi / N + i * TAU / N), cy + corner(N, f) * math.sin(math.pi / N + i * TAU / N), z)) for i in range(N)]


def panes(N, f0, f1, z0, z1, mat, cx=0.0, cy=0.0):
    """The glass: one quad a side (UV 0-1 each, so every pane shows the whole glow)."""
    lo, hi = corners(N, f0, z0, cx, cy), corners(N, f1, z1, cx, cy)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for i in range(N):
        j = (i + 1) % N
        vs = [bm.verts.new(p) for p in (lo[i], lo[j], hi[j], hi[i])]
        face = bm.faces.new(vs)
        for lp, t in zip(face.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            lp[uv].uv = t
    me = bpy.data.meshes.new("panes")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("panes", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def bars(N, f0, f1, z0, z1, mat, r, mid_r=0.0, cx=0.0, cy=0.0):
    """Corner bars standing just proud of the glass; and a thinner bar down the middle of each pane."""
    lo, hi = corners(N, f0 + r * 0.6, z0, cx, cy), corners(N, f1 + r * 0.6, z1, cx, cy)
    for a, b in zip(lo, hi):
        k.tube([a, b], [r, r], mat, sides=4)
    if mid_r:
        for i in range(N):
            j = (i + 1) % N
            a, b = (lo[i] + lo[j]) / 2, (hi[i] + hi[j]) / 2
            k.tube([a, b], [mid_r, mid_r], mat, sides=4)


def head(z0, N, f_bot, f_top, h, iron, bronze, glass, eave, roof_h, dome=False, mid=True, bar_r=0.008, scale=1.0, tray=0.03):
    """A lantern head from its tray's bottom (z0) up to the top of its roof; returns that top.
    f_bot / f_top: the glass's half-width at its foot and top (it widens upwards)."""
    s = scale
    # the tray under the glass: a thick plate with a moulded edge, the glass sits in it
    t = 0.032 * s
    ring([(0, z0), (f_bot + (tray - 0.008) * s, z0), (f_bot + tray * s, z0 + t * 0.45), (f_bot + tray * s, z0 + t),
          (0, z0 + t)], iron, N, bevel=0.004 * s)
    g0 = z0 + t
    g1 = g0 + h
    panes(N, f_bot, f_top, g0, g1, glass)
    bars(N, f_bot, f_top, g0, g1, iron, bar_r * s, bar_r * 0.6 * s if mid else 0.0)
    # a band round the top of the glass
    b = 0.022 * s
    ring([(0, g1 - 0.004 * s), (f_top + 0.012 * s, g1 - 0.004 * s), (f_top + 0.012 * s, g1 + b), (0, g1 + b)], iron, N, bevel=0.003 * s)
    # the eave: a flat skirt overhanging the glass, then the roof
    e0 = g1 + b
    et = 0.016 * s
    if dome:
        prof = [(0, e0), (eave - 0.006 * s, e0), (eave, e0 + 0.004 * s), (eave, e0 + et), (eave * 0.9, e0 + et + 0.004 * s)]
        for i in range(1, 6):
            a = i / 6 * math.pi / 2
            prof.append((eave * 0.84 * math.cos(a), e0 + et + roof_h * math.sin(a) ** 0.6))
        # (a rounded dome; its top flattens under the collar)
        prof = [p for p in prof if p[0] >= 0.045 * s or p[0] == 0]
        prof += [(0.045 * s, e0 + et + roof_h), (0, e0 + et + roof_h)]
        ring(prof, bronze, N, bevel=0.003 * s)
    else:
        ring([(0, e0), (eave - 0.006 * s, e0), (eave, e0 + 0.004 * s), (eave, e0 + et), (eave * 0.86, e0 + et + 0.006 * s),
              (eave * 0.52, e0 + et + roof_h * 0.55), (0.03 * s, e0 + et + roof_h), (0, e0 + et + roof_h)], bronze, N, bevel=0.003 * s)
    return e0 + et + roof_h


def drop(z_top, N, iron, bronze, s=1.0, f=0.05):
    """Under the tray: a small stepped collar and a drop knob."""
    ring([(0, z_top - 0.022 * s), (f * 0.55 * s, z_top - 0.022 * s), (f * 0.8 * s, z_top - 0.006 * s), (f * 0.8 * s, z_top), (0, z_top)], iron, N, bevel=0.002 * s)
    k.lathe([(0, z_top - 0.07 * s), (0.008 * s, z_top - 0.068 * s), (0.016 * s, z_top - 0.056 * s), (0.017 * s, z_top - 0.044 * s),
             (0.01 * s, z_top - 0.032 * s), (0.007 * s, z_top - 0.022 * s), (0, z_top - 0.022 * s)], bronze, sides=8)


def stage(o, name, size, setup=None, lift=0.0, turn=0.0, front=(0.3, -1.0, 0.2)):
    """Preview pictures: the model moved to stand on the preview ground (the .glb is already written),
    a day and night picture as usual, the night one again with the game's night glow, and a front view."""
    if not opts.preview:
        return
    o.rotation_euler = (0, 0, turn)
    pts = [o.matrix_world @ v.co for v in o.data.vertices]
    lo_z = min(p.z for p in pts)
    o.location.z += lift - lo_z
    if setup:
        setup(o)
    folder = os.path.abspath(opts.preview)
    k.preview(o, name, folder, Vector((size.x, size.y, size.z + lift)))
    glass = bpy.data.materials["window_glass"]
    bsdf = next(n for n in glass.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    s = bpy.context.scene
    bsdf.inputs["Emission Strength"].default_value = 3.0
    s.render.filepath = os.path.join(folder, f"{name}-night.png")
    bpy.ops.render.render(write_still=True)
    # a close front view by day
    bsdf.inputs["Emission Strength"].default_value = 0.55
    sun = s.objects["sun"]
    sun.data.energy = 3.5
    sun.data.color = (1.0, 0.96, 0.9)
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#BFD9EA")
    bg.inputs["Strength"].default_value = 0.9
    cam = s.camera
    h = size.z + lift
    target = Vector((0, 0, lift + size.z * 0.5))
    look = Vector(front).normalized()
    cam.location = target + look * (size.length * 1.9)
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    s.render.filepath = os.path.join(folder, f"{name}-front.png")
    bpy.ops.render.render(write_still=True)
    print(f"SUNRISE-MODEL preview {s.render.filepath} (h {h:.2f})")


def finish(name, budget, keep_origin, smooth_angle=35):
    quiet = SimpleNamespace(out=opts.out, preview=None)
    o = k.finish(name, quiet, budget=budget, smooth_angle=smooth_angle, keep_origin=keep_origin)
    pts = [v.co for v in o.data.vertices]
    lo = [round(min(p[i] for p in pts), 3) for i in range(3)]
    hi = [round(max(p[i] for p in pts), 3) for i in range(3)]
    print(f"SUNRISE-MODEL {name} bounds (Blender x, y, z) from {lo} to {hi}")
    return o


def size_of(o):
    pts = [v.co for v in o.data.vertices]
    return Vector((max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts), max(p.z for p in pts) - min(p.z for p in pts)))


def metals():
    iron = k.material("lantern_iron", "#5A4130", "metal", rough=0.55, metal=0.35)
    bronze = k.material("lantern_bronze", "#6F4E34", "metal", rough=0.6, metal=0.3)
    return iron, bronze


# ---------------------------------------------------------------------------
# 1. The garden post lantern

def post_lantern(name):
    k.empty_scene()
    wood = wood_material()
    iron, bronze = metals()
    glass = glass_material()

    # the post: chunky, square, softly bevelled, a little into the ground
    P = 0.14
    top = 0.6
    post = k.box((P, P, top + 0.05), wood, at=(0, 0, (top - 0.05) / 2), bevel=0.012, segments=2)
    box_uv(post)
    # a wider capital the lantern sits on, chamfered under
    cap = k.box((P + 0.04, P + 0.04, 0.045), wood, at=(0, 0, top + 0.0225), bevel=0.012, segments=2)
    box_uv(cap)
    # a little iron socket between the capital and the lantern
    ring([(0, top + 0.045), (0.072, top + 0.045), (0.072, top + 0.064), (0.064, top + 0.074), (0, top + 0.074)], iron, 4, bevel=0.003)

    S = 1.2
    z = head(top + 0.074, 4, 0.105, 0.15, 0.24, iron, bronze, glass, eave=0.195, roof_h=0.09, mid=True, bar_r=0.009, tray=0.04, scale=S)
    # neck, a little cap and the acorn finial
    ring([(0, z - 0.002), (0.034, z - 0.002), (0.034, z + 0.022), (0, z + 0.022)], iron, 4, bevel=0.003)
    ring([(0, z + 0.022), (0.048, z + 0.022), (0.048, z + 0.033), (0.03, z + 0.04), (0, z + 0.04)], bronze, 4, bevel=0.002)
    f0 = z + 0.04
    k.lathe([(0, f0), (0.014, f0), (0.023, f0 + 0.013), (0.028, f0 + 0.03), (0.023, f0 + 0.048), (0.013, f0 + 0.063),
             (0.005, f0 + 0.074), (0, f0 + 0.077)], bronze, sides=8)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    o = finish(name, 1500, keep_origin=True)  # (the pivot at ground level: the post goes 5 cm into the ground)
    stage(o, name, size_of(o))


# ---------------------------------------------------------------------------
# 2. The hanging lantern: hooked at (0, 0, 0), hanging down

def hanging_lantern(name):
    k.empty_scene()
    iron, bronze = metals()
    glass = glass_material()
    N = 6
    # the ring it hangs by (its top at 0), two chain links, the collar
    k.torus(0.026, 0.0055, iron, at=(0, 0, -0.0315), rot=(math.pi / 2, 0, 0), sides=14, ring_sides=5)
    k.torus(0.018, 0.0045, iron, at=(0, 0, -0.072), rot=(math.pi / 2, 0, math.pi / 2), sides=10, ring_sides=4)
    k.torus(0.018, 0.0045, iron, at=(0, 0, -0.103), rot=(math.pi / 2, 0, 0), sides=10, ring_sides=4)
    top = -0.12
    # the lantern: build it from its foot up, so that its top lands at `top`
    s = 1.0
    h = 0.24
    roof_h = 0.1
    total = 0.032 + h + 0.022 + 0.016 + roof_h  # (what head() stacks)
    collar = 0.04
    z0 = top - collar - total
    zt = head(z0, N, 0.1, 0.125, h, iron, bronze, glass, eave=0.165, roof_h=roof_h, dome=True, mid=False, bar_r=0.008, scale=s)
    # the collar on the dome: a stepped cap with a loop the chain goes through
    ring([(0, zt - 0.004), (0.054, zt - 0.004), (0.056, zt + 0.004), (0.048, zt + 0.012), (0.03, zt + 0.018), (0.024, zt + 0.02),
          (0.024, zt + 0.03), (0.03, zt + 0.032), (0.026, zt + 0.037), (0, zt + 0.037)], bronze, N, bevel=0.002)
    k.torus(0.012, 0.0045, iron, at=(0, 0, top + 0.002 - 0.004), rot=(math.pi / 2, 0, math.pi / 2), sides=10, ring_sides=4)
    drop(z0, N, iron, bronze, s=1.6, f=0.075)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    o = finish(name, 1500, keep_origin=True)

    def beam(o):
        wood = k.material("_preview_beam", "#9A6A44", "wood")
        bpy.ops.mesh.primitive_cube_add(size=1)
        b = bpy.context.object
        b.scale = (0.9, 0.14, 0.16)
        b.location = (0, 0, o.location.z + 0.08)
        b.data.materials.append(wood)
    sz = size_of(o)
    stage(o, name, Vector((sz.x, sz.y, sz.z + 0.17)), setup=beam, lift=0.08)


# ---------------------------------------------------------------------------
# 3. The wall lantern: the wall plate's back at Y = 0, the lantern out along +Y

def wall_lantern(name):
    k.empty_scene()
    iron, bronze = metals()
    glass = glass_material()
    # the wall plate: a round rosette, domed, with a raised rim
    plate = k.lathe([(0, 0), (0.044, 0), (0.046, 0.006), (0.042, 0.011), (0.032, 0.013), (0.024, 0.018), (0.014, 0.021), (0, 0.022)],
                    iron, sides=16, rot=(-math.pi / 2, 0, 0))
    plate.scale = (1, 1, 1.25)  # (taller than wide, like the picture's)
    # the arm: out of the plate and up, over the top into a scroll that curls back in
    cy = 0.185  # where the lantern hangs (its axis), under the scroll's middle
    sc, R = (0.185, 0.105), 0.055  # the scroll's middle (y, z) and its outer radius
    a0 = math.radians(160)
    p3 = Vector((sc[0] + R * math.cos(a0), sc[1] + R * math.sin(a0)))
    tan = Vector((math.sin(a0), -math.cos(a0)))  # (the way the scroll sets off, turning clockwise)
    p0 = Vector((0.02, -0.01))
    p1, p2 = p0 + Vector((0.075, 0.0)), p3 - tan * 0.07
    path, radii = [], []
    for i in range(8):  # (out of the plate level, then sweeping up into the scroll)
        t = i / 8
        q = (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3
        path.append((0, q.x, q.y))
        radii.append(0.012 - 0.0025 * t)
    for i in range(25):
        t = i / 24
        a = a0 - math.radians(400) * t  # over the top, down the far side and back in
        r = R * (1 - 0.72 * t)
        path.append((0, sc[0] + r * math.cos(a), sc[1] + r * math.sin(a)))
        radii.append(0.0095 - 0.004 * t)
    k.tube(path, radii, iron, sides=8, up=(1, 0, 0))  # (up = X: the arm lies in the YZ plane, so its rings never flip; shades round: this model smooths up to 50 degrees)
    k.sphere(0.0075, iron, at=path[-1], segments=8, rings=5)
    # a hook from the bottom of the arm's crest down to the lantern's ring
    k.tube([(0, cy, 0.08), (0, cy, 0.066)], [0.0045, 0.0045], iron, sides=6)
    k.torus(0.009, 0.0035, iron, at=(0, cy, 0.06), rot=(math.pi / 2, 0, 0), sides=10, ring_sides=4)
    # the lantern: square, its top (finial ring) at 0.02, hanging down
    s = 0.62
    h = 0.15
    roof_h = 0.06
    total = (0.032 + 0.022 + 0.016) * s + h + roof_h
    z0 = 0.05 - 0.03 - total
    # (head() builds round the Z axis; build it there, then move it out to the hook)
    before = set(bpy.context.scene.objects)
    zt = head(z0, 4, 0.06, 0.077, h, iron, bronze, glass, eave=0.108, roof_h=roof_h, mid=True, bar_r=0.0085, scale=s)
    ring([(0, zt - 0.002), (0.018, zt - 0.002), (0.018, zt + 0.014), (0, zt + 0.014)], iron, 4, bevel=0.002)
    ring([(0, zt + 0.014), (0.026, zt + 0.014), (0.026, zt + 0.02), (0.016, zt + 0.026), (0, zt + 0.026)], bronze, 4, bevel=0.0015)
    drop(z0, 4, iron, bronze, s=0.85, f=0.075)
    for ob in set(bpy.context.scene.objects) - before:
        ob.location.y += cy
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    o = finish(name, 1500, keep_origin=True, smooth_angle=50)

    def wall(o):
        plaster = k.material("_preview_wall", "#EFE0C6", "stone")
        bpy.ops.mesh.primitive_cube_add(size=1)
        b = bpy.context.object
        b.scale = (1.2, 0.06, 1.4)
        b.location = (0, 0.03, 0.55)
        b.data.materials.append(plaster)
    stage(o, name, size_of(o), setup=wall, lift=0.35, turn=math.pi, front=(1.0, -0.75, 0.15))


post_lantern("lantern_post_garden")
hanging_lantern("lantern_hanging")
wall_lantern("lantern_wall")
