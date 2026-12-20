"""Lantern Cove's garden dining set, under the pergola (section 05: its picture
docs/design/lantern-cove/section-05/05C-pergola.png, the table and chairs). A Model Script:
see docs/BLENDER.md. Makes:

  garden_table_rustic   a sturdy plank table, 1.6 x 0.85 m, its top 0.75 m up: four thick planks
                        a finger apart with worn round edges, an apron under them, chunky square
                        legs joined by an H of stretchers; warm honey wood with painted grain. On
                        it: a woven plaid runner (cream, dusty pink bands, thin rose lines) down the
                        middle, hanging over both ends with a fringe, and a cream jug of pink roses
  garden_chair_ladder   the chair to match: a plank seat 0.45 m up, a ladder back (a top rail and
                        two slats, gently bowed) to 0.95 m on raked back posts, chunky legs,
                        stretchers, dark iron pegs at the joints. Its front faces +Y (Blender)

How they're made (docs/ASSET_GUIDELINES.md):
- every wooden part is a box with its edges chamfered, then given weighted normals (flat faces stay
  flat, the chamfers shade round: the game-art "chamfer + weighted normals" way);
- the wood is one painted picture (honey, darker grain lines, lighter streaks, a few knots), on
  each part at 512 px a metre with its grain running along the part's length, each part from its
  own place in the picture;
- a vertex colour darkens the wood towards the ground and under things (soft ambient occlusion,
  light from above), multiplied into the wood's colour (the .glb's COLOR_0);
- the runner and the jug share one picture (the plaid on the left, the jug's glaze on the right).

Materials: wood_rustic, cloth_runner (runner, fringe and jug), rose_blooms_own, rose_leaves_own
(both keep their own painted colours), iron_pegs (the chair).

Build them:  tools\\blender\\make-model.ps1 cove_dining
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
FRONT = 1  # (the chair's front: +Y)


def lin(h, light=1.0):
    return tuple(min(1.0, c * light) for c in k.colour(h)[:3])


# --- weighted normals after the kit's smoothing ------------------------------------------
_kit_tidy = k._tidy


def _tidy_weighted(o, smooth_angle):
    _kit_tidy(o, smooth_angle)
    mod = o.modifiers.new("weighted", "WEIGHTED_NORMAL")
    mod.mode = "FACE_AREA"
    mod.weight = 50
    mod.keep_sharp = True
    if "hard" in o.vertex_groups:  # (only the hard things: wood and iron; the flowers, cloth and jug keep their soft shading)
        mod.vertex_group = "hard"
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=mod.name)


k._tidy = _tidy_weighted


# --- pictures ------------------------------------------------------------------------------

def _wrapped(c, fn):
    for dx in (-c.size, 0, c.size):
        fn(dx)


def paint_wood(name, seed=3, size=512):
    """Honey wood that tiles both ways, its grain running up the picture (v): broad soft bands of
    lighter and darker wood, fine darker grain lines, light streaks, a few knots."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    base, dark, light = np.array(lin("#CCA06F")), np.array(lin("#9B7049")), np.array(lin("#E9C796"))
    c.fill(tuple(base))

    def wavy(x0, width, col, periods, amp, phase, soft):
        steps = 32
        for i in range(steps):
            y0, y1 = S * i / steps, S * (i + 1) / steps
            xa = x0 + amp * math.sin(TAU * periods * i / steps + phase)
            xb = x0 + amp * math.sin(TAU * periods * (i + 1) / steps + phase)
            w = width * (0.8 + 0.2 * math.sin(TAU * 2 * i / steps + phase * 3))
            _wrapped(c, lambda dx: c.stroke(xa + dx, y0 - 2, xb + dx, y1 + 2, w, w, tuple(col), soft=soft))

    # broad bands (the planks' slow changes of tone)
    for _ in range(9):
        t = rng.uniform(-0.12, 0.14)
        col = base + ((light if t > 0 else dark) - base) * abs(t) * 1.6
        wavy(rng.uniform(0, S), rng.uniform(30, 90), col, 1, rng.uniform(4, 14), rng.uniform(0, TAU), 14.0)
    # fine darker grain lines, some in close pairs
    for _ in range(22):
        x = rng.uniform(0, S)
        col = base + (dark - base) * rng.uniform(0.2, 0.45)
        per, amp, ph = rng.choice((1, 1, 2)), rng.uniform(2, 9), rng.uniform(0, TAU)
        wavy(x, rng.uniform(1.4, 3.6), col, per, amp, ph, 1.6)
        if rng.random() < 0.35:
            wavy(x + rng.uniform(4, 8), rng.uniform(1.2, 2.4), col, per, amp, ph, 1.6)
    # light streaks (where the grain catches the light)
    for _ in range(14):
        col = base + (light - base) * rng.uniform(0.3, 0.6)
        wavy(rng.uniform(0, S), rng.uniform(2, 7), col, rng.choice((1, 2)), rng.uniform(2, 8), rng.uniform(0, TAU), 2.5)
    # knots: a dark eye in a lighter ring, the grain swelling round it
    for _ in range(2):
        x, y = rng.uniform(0, S), rng.uniform(S * 0.15, S * 0.85)
        rx, ry = rng.uniform(5, 7), rng.uniform(10, 14)
        _wrapped(c, lambda dx: c.oval(x + dx, y, rx * 2.2, ry * 1.9, tuple(base + (dark - base) * 0.25), soft=6.0))
        _wrapped(c, lambda dx: c.oval(x + dx, y, rx * 1.4, ry * 1.25, tuple(base + (light - base) * 0.4), soft=3.0))
        _wrapped(c, lambda dx: c.oval(x + dx, y, rx, ry * 0.8, tuple(base + (dark - base) * 0.5), soft=4.0))
    # a faint fibre texture (along the grain)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    fibre = 0.5 + 0.5 * np.sin(xx * 1.7 + np.sin(yy * TAU / S * 3) * 3.0)
    c.img[..., :3] *= (0.97 + 0.04 * fibre)[..., None]
    c.img[..., :3] *= 1.12  # (the vertex colour takes about this much off everywhere but worn top edges)
    c.img[..., 3] = 1.0
    return c.image(name)


PLAID_U = (0.02, 0.72)    # (the runner's part of the cloth picture, across)
GLAZE_U = (0.78, 0.98)    # (the jug's part)
FRINGE_UV = (0.75, 0.5)   # (a cream spot for the fringe)


def paint_cloth(name, size=512):
    """The runner and the jug, one picture. Left: a woven plaid that repeats every 128 px up the
    picture (the runner tiles along its length): cream, broad dusty-pink bands both ways (deeper
    where they cross), thin rose lines, a fine weave. Right: the jug's cream glaze, a little
    darker towards its foot and inside, lighter round its shoulder."""
    rng = random.Random(9)
    c = k.Canvas(size)
    S = size
    img = c.img
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    cream, pink, deep, rose = (np.array(lin(h)) for h in ("#F5EBDC", "#EDB0B5", "#E1909C", "#D0687A"))

    # the plaid (period across: the runner's width holds three; period up: 128 px)
    x0, x1 = PLAID_U[0] * S, PLAID_U[1] * S
    px = (xx - x0) / (x1 - x0) * 2.0 + 0.0    # (two repeats across the runner)
    py = yy / (S / 3.0)                        # (three repeats up the picture)

    def bands(t):
        p = np.mod(t, 1.0)
        broad = sum(np.clip((0.028 - np.abs(p - q)) / 0.008 + 0.5, 0, 1) for q in (0.42, 0.58))
        thin = sum(np.clip((0.009 - np.abs(p - q)) / 0.005 + 0.5, 0, 1) for q in (0.5, 0.06, 0.94))
        pale = np.clip((0.12 - np.abs(p - 0.5)) / 0.012 + 0.5, 0, 1) * 0.22
        return broad, np.clip(thin, 0, 1), pale

    bx, tx, ax = bands(px)
    by, ty, ay = bands(py)
    col = np.broadcast_to(cream, xx.shape + (3,)).copy()
    for b in (ax, ay):
        col = col * (1 - b[..., None]) + pink * b[..., None]
    for b in (bx, by):
        col = col * (1 - 0.75 * b[..., None]) + pink * (0.75 * b[..., None])
    both = (bx * by)[..., None]
    col = col * (1 - 0.7 * both) + deep * (0.7 * both)
    for t in (tx, ty):
        col = col * (1 - 0.85 * t[..., None]) + rose * (0.85 * t[..., None])
    weave = 0.5 + 0.5 * np.sin(xx * 2.6) * np.sin(yy * 2.6)
    col *= (0.94 + 0.06 * weave)[..., None]
    img[..., :3] = col

    # the glaze
    g0, g1 = int(GLAZE_U[0] * S) - 6, S
    glaze, glaze_dk, glaze_lt = np.array(lin("#F1E6D2")), np.array(lin("#D2C2A6")), np.array(lin("#FBF5EA"))
    v = yy[:, g0:g1] / S
    # (v: the jug's profile from its foot (0) over its rim (0.62) and down inside (1))
    shade = np.clip(1 - v / 0.12, 0, 1) * 0.6 + np.clip((v - 0.66) / 0.2, 0, 1) * 0.8
    hi = np.exp(-((v - 0.42) / 0.12) ** 2) * 0.55
    gcol = np.broadcast_to(glaze, v.shape + (3,)).copy()
    gcol = gcol * (1 - shade[..., None]) + glaze_dk * shade[..., None]
    gcol = gcol * (1 - hi[..., None]) + glaze_lt * hi[..., None]
    img[:, g0:g1, :3] = gcol
    for _ in range(14):  # (soft brush patches in the glaze)
        x, y = rng.uniform(g0 + 8, g1 - 8), rng.uniform(0, S)
        cc = tuple(glaze + ((glaze_lt if rng.random() < 0.5 else glaze_dk) - glaze) * rng.uniform(0.15, 0.35))
        c.oval(x, y, rng.uniform(10, 25), rng.uniform(20, 40), cc, soft=12.0)
    # the fringe's cream
    fx = int(FRINGE_UV[0] * S)
    img[:, fx - 6 : fx + 6, :3] = cream * 0.96
    img[..., 3] = 1.0
    return c.image(name)


def paint_roses(name, size=256):
    """Four rose heads seen from above (one in each quarter): soft pink cups of petals curling round a
    darker heart, from pale blush to deeper pink."""
    rng = random.Random(21)
    c = k.Canvas(size)
    H = size / 2
    tones = [("#F2B9C0", "#D97F92", "#FBE3E2"), ("#EFA3B2", "#C9667E", "#F8D2D6"),
             ("#F7D6D0", "#E2A2A6", "#FFF1EA")]
    for q, (mid, dark, light) in enumerate(tones):
        cx, cy = H * (q % 2) + H / 2, H * (q // 2) + H / 2
        mid_c, dark_c, light_c = np.array(lin(mid)), np.array(lin(dark)), np.array(lin(light))
        R = H * 0.49
        c.disc(cx, cy, R, tuple(dark_c * 0.95), soft=2.0)
        c.disc(cx, cy, R * 0.97, tuple(mid_c), soft=2.0)
        # rings of petals, outer to inner, each a cupped crescent: shadow below, lit lip above
        n_rings = 6
        for i in range(n_rings):
            t = i / n_rings
            r = R * (0.92 - 0.8 * t)
            petals = 5 if i < 3 else 3
            off = rng.uniform(0, TAU)
            for p in range(petals):
                a = off + p / petals * TAU
                pr = r * (0.62 if i < 3 else 0.75)
                px, py = cx + math.cos(a) * (r - pr) * 0.8, cy + math.sin(a) * (r - pr) * 0.8
                c.oval(px, py, pr, pr * 0.85, tuple(mid_c + (dark_c - mid_c) * (0.35 + 0.5 * t)), soft=2.5, angle=a)
                c.oval(px + math.cos(a) * pr * 0.18, py + math.sin(a) * pr * 0.18, pr * 0.82, pr * 0.62,
                       tuple(mid_c + (light_c - mid_c) * (0.7 - 0.4 * t)), soft=2.5, angle=a)
        # the heart: a tight dark swirl
        for j in range(10):
            a0 = j * 0.9
            r0 = R * 0.2 * (1 - j / 12)
            c.stroke(cx + math.cos(a0) * r0, cy + math.sin(a0) * r0, cx + math.cos(a0 + 1.6) * r0 * 0.7,
                     cy + math.sin(a0 + 1.6) * r0 * 0.7, 3.0, 1.2, tuple(dark_c * 0.85), soft=1.5)
    # the last quarter: a mass of rose leaves (the posy's bed, under and between the blooms)
    x0, y0 = H, H
    c.img[int(y0):, int(x0):, :3] = lin("#4E7434")
    c.img[int(y0):, int(x0):, 3] = 1.0
    for _ in range(60):
        x, y = x0 + rng.uniform(4, H - 4), y0 + rng.uniform(4, H - 4)
        L = rng.uniform(14, 24)
        t = rng.uniform(0.8, 1.2)
        c.leaf(x, y, rng.uniform(0, TAU), L, L * 0.65, lin("#4A7032", t), lin("#9DC060", t))
    return c.image(name)


def paint_rose_leaves(name, size=256):
    """A sprig of rose leaves (cut out): a stem up the middle, pairs of serrated oval leaflets and one
    at the tip, fresh yellow-green in the light to deeper green at their foot."""
    c = k.Canvas(size)
    S = size
    stem = lin("#5E7A3A")
    c.stroke(S * 0.5, 0, S * 0.5, S * 0.86, 5.0, 2.5, stem, soft=1.5)
    base, tip = lin("#5C8A3A"), lin("#AECB68")
    for y, a, L in ((0.12, 0.62, 0.42), (0.36, 0.58, 0.4), (0.58, 0.52, 0.34)):
        for side in (-1, 1):
            ang = math.pi / 2 - side * (math.pi / 2 - a)
            c.leaf(S * 0.5, S * y, ang, S * L, S * L * 0.72, base, tip)
    c.leaf(S * 0.5, S * 0.7, math.pi / 2, S * 0.29, S * 0.22, base, tip)
    return c.image(name)


# --- materials -------------------------------------------------------------------------------

def shaded_picture_material(name, image, kind="wood", two_sided=False):
    """A solid picture material whose colour is the picture times the vertex colour (soft
    occlusion): what the glTF exporter writes as a base-colour texture plus COLOR_0."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not two_sided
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


# --- helpers for parts ---------------------------------------------------------------------

def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def wood_uv(o, rng, scale=1.0):
    """The wood picture at 512 px a metre, its grain along the part's longest side, each part from
    its own place in the picture; end grain gets the picture across it."""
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
            uvl.data[li].uv = (p[p_] * scale + ou, p[q_] * scale + ov)


def plank(size, mat, rng, at, rot=(0, 0, 0), bevel=0.012, segments=1, bow=0.0, cuts=0):
    """A wooden part: a box with chamfered edges, the wood picture along it. bow: the middle pushed
    out along Y by that much (a curved back slat; `cuts` loops across it to bend)."""
    o = k.box(size, mat, at=(0, 0, 0), bevel=0, segments=1)
    if cuts:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        edges = [e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > 1e-4]
        bmesh.ops.subdivide_edges(bm, edges=edges, cuts=cuts, use_grid_fill=True)
        bm.to_mesh(o.data)
        bm.free()
    k._bevel(o, bevel, segments)
    o.modifiers["bevel"].limit_method = "ANGLE" if not cuts else "ANGLE"
    o.modifiers["bevel"].angle_limit = math.radians(50)
    apply_mods(o)
    if bow:
        half = size[0] / 2
        for v in o.data.vertices:
            t = v.co.x / half
            v.co.y += bow * (1 - t * t)
    wood_uv(o, rng)
    hard(o)
    TINT[o.name] = rng.uniform(0.92, 1.05)  # (each part a slightly different tone)
    o.location = at
    o.rotation_euler = rot
    return o


TINT = {}


def hard(o):
    o.vertex_groups.new(name="hard").add(list(range(len(o.data.vertices))), 1.0, "REPLACE")


def uv_fill(o, uv):
    me = o.data
    uvl = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    for d in uvl.data:
        d.uv = uv


def uv_remap(o, u_range, v_scale=1.0, v_shift=0.0):
    me = o.data
    for d in me.uv_layers[0].data:
        u, v = d.uv
        d.uv = (u_range[0] + u * (u_range[1] - u_range[0]), v * v_scale + v_shift)


def occlusion(objs, top, low=0.6, under=0.78, keep=()):
    """Soft ambient occlusion and a light-from-above gradient as a vertex colour ("Col"): darker
    towards the ground and on faces looking down. Parts in `keep` stay white (their own colours)."""
    woods_set = set(o for o in objs if o not in keep and "hard" in o.vertex_groups)
    for o in objs:
        me = o.data
        if "Col" not in me.color_attributes:
            me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        attr = me.color_attributes["Col"]
        mw = o.matrix_world
        rot = mw.to_3x3()
        for f in me.polygons:
            nz = (rot @ f.normal).normalized().z
            for li in f.loop_indices:
                if o in keep:
                    attr.data[li].color = (1, 1, 1, 1)
                    continue
                z = (mw @ me.vertices[me.loops[li].vertex_index].co).z
                t = max(0.0, min(1.0, z / top))
                t = t * t * (3 - 2 * t)
                g = low + (1 - low) * t
                if nz < -0.4:
                    g *= under
                if o in woods_set:
                    # (worn edges lighter: the chamfers facing up catch the light; flat faces a little under it)
                    n = (rot @ f.normal).normalized()
                    worn = max(abs(n.x), abs(n.y), abs(n.z)) < 0.93 and n.z > 0.2
                    g *= 1.0 if worn else 0.89
                g *= TINT.get(o.name, 1.0)
                attr.data[li].color = (g, g ** 1.06, g ** 1.15, 1.0)
        me.color_attributes.active_color = attr
        me.color_attributes.render_color_index = me.color_attributes.find("Col")


def peg(mat, at, normal, r=0.009):
    """A dark iron peg head (a dowel's end), a low dome on the surface."""
    n = Vector(normal).normalized()
    o = k.lathe([(r, -0.002), (r * 0.8, 0.004), (0, 0.006)], mat, sides=6, name="peg")
    o.location = Vector(at)
    o.rotation_euler = Vector((0, 0, 1)).rotation_difference(n).to_euler()
    uv_fill(o, (0.5, 0.5))
    hard(o)
    return o


def shots(name, views):
    """Extra pictures next to the kit's previews: the kit's camera looks from one side only."""
    folder = os.path.abspath(opts.preview) if opts.preview else None
    if not folder:
        return
    s = bpy.context.scene
    sun = bpy.data.objects["sun"]
    sun.data.energy = 3.5
    sun.data.color = (1.0, 0.93, 0.82)
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#BFD9EA")
    bg.inputs["Strength"].default_value = 0.9
    cam = s.camera
    for tag, eye, look, lens, sun_turn in views:
        sun.rotation_euler = (math.radians(50), 0, math.radians(sun_turn))
        cam.data.lens = lens
        cam.location = Vector(eye)
        cam.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(folder, f"{name}-{tag}.png")
        bpy.ops.render.render(write_still=True)
        print(f"SUNRISE-MODEL preview {s.render.filepath}")


# --- the table ---------------------------------------------------------------------------------
TOP = 0.75
L_TOP, W_TOP = 1.6, 0.85


def table():
    k.empty_scene()
    rng = random.Random(7)
    wood = shaded_picture_material("wood_rustic", paint_wood("wood_rustic_grain"))
    cloth = shaded_picture_material("cloth_runner", paint_cloth("cloth_runner_plaid"), kind="cloth", two_sided=True)
    blooms = k.picture_material("rose_blooms_own_table", paint_roses("rose_blooms_pic"), cutout=False, rough=0.85, two_sided=False)
    leaves = k.picture_material("rose_leaves_own_table", paint_rose_leaves("rose_leaves_pic"), cutout=True, rough=0.8)
    woods, soft = [], []

    # the top: four thick planks, a finger apart, each a little different
    T, GAP, N = 0.06, 0.009, 4
    pw = (W_TOP - GAP * (N - 1)) / N
    for i in range(N):
        y = -W_TOP / 2 + pw / 2 + i * (pw + GAP)
        woods.append(plank((L_TOP + rng.uniform(-0.012, 0.0), pw, T + rng.uniform(-0.003, 0.0)), wood, rng,
                           at=(rng.uniform(-0.006, 0.006), y, TOP - T / 2 + rng.uniform(-0.002, 0.0)),
                           rot=(rng.uniform(-0.006, 0.006), 0, rng.uniform(-0.004, 0.004)), bevel=0.014, segments=2))
    # the apron under the top, set in from the edges
    LX, LY, LEG = 0.64, 0.3, 0.095
    under = TOP - T
    AH = 0.1
    for sy in (-1, 1):
        woods.append(plank((2 * LX, 0.032, AH), wood, rng, at=(0, sy * (LY + LEG / 2 - 0.02), under - AH / 2), bevel=0.008))
    for sx in (-1, 1):
        woods.append(plank((0.032, 2 * LY, AH), wood, rng, at=(sx * (LX + LEG / 2 - 0.02), 0, under - AH / 2), bevel=0.008))
    # chunky legs, a touch thicker at the top
    for sx in (-1, 1):
        for sy in (-1, 1):
            woods.append(plank((LEG, LEG, under + 0.004), wood, rng, at=(sx * LX, sy * LY, under / 2 - 0.002),
                               rot=(0, 0, rng.uniform(-0.02, 0.02)), bevel=0.014, segments=2))
    # an H of stretchers: one along each end, one down the middle between them
    SZ = 0.16
    for sx in (-1, 1):
        woods.append(plank((0.055, 2 * LY, 0.07), wood, rng, at=(sx * LX, 0, SZ), bevel=0.01))
    woods.append(plank((2 * LX, 0.06, 0.065), wood, rng, at=(0, 0, SZ + 0.01), bevel=0.01))

    # the runner: down the middle, over both ends, a fringe at each foot
    RW, DROP, LIFT = 0.36, 0.3, 0.004
    xe = L_TOP / 2 + 0.012
    half = [(-xe, TOP - DROP), (-xe + 0.002, TOP - DROP * 0.6), (-xe + 0.001, TOP - 0.02), (-xe + 0.008, TOP + LIFT - 0.003),
            (-xe + 0.03, TOP + LIFT)]
    mids = [(-0.45, TOP + LIFT), (-0.15, TOP + LIFT + 0.001), (0.15, TOP + LIFT + 0.001), (0.45, TOP + LIFT)]
    path2 = half + mids + [(-x, z) for x, z in reversed(half)]
    path = [Vector((x, 0.0, z)) for x, z in path2]
    widths = []
    for p in path:
        hang = max(0.0, (TOP - p.z) / DROP)
        widths.append(RW * (1 + 0.05 * hang))
    run = k.ribbon(path, widths, cloth, side=(0, 1, 0), name="runner")
    total = sum((b - a).length for a, b in zip(path, path[1:]))
    # (u across the plaid's part; v along it, so the plaid's checks come out square)
    px_per_m = (PLAID_U[1] - PLAID_U[0]) * 512 / RW
    uv_remap(run, PLAID_U, v_scale=total * px_per_m / 512)
    soft.append(run)
    # (the fringe: short twisted threads under each foot)
    for sx in (-1, 1):
        for i in range(20):
            t = (i + 0.5) / 20
            y = -RW * 1.05 / 2 + RW * 1.05 * t
            a = Vector((sx * xe, y, TOP - DROP + 0.002))
            b = a + Vector((sx * rng.uniform(0.002, 0.006), rng.uniform(-0.004, 0.004), -rng.uniform(0.03, 0.04)))
            f = k.tube([a, b], [0.0055, 0.0042], cloth, sides=3, name="fringe")
            uv_fill(f, FRINGE_UV)
            soft.append(f)

    # the jug: a round belly, a waist, a flared lip with a spout, a looped handle
    Z0 = TOP + LIFT + 0.001
    prof = [(0, 0), (0.05, 0), (0.058, 0.006), (0.07, 0.03), (0.078, 0.07), (0.074, 0.105), (0.06, 0.135),
            (0.046, 0.158), (0.046, 0.172), (0.055, 0.19), (0.06, 0.196), (0.054, 0.198), (0.047, 0.188),
            (0.039, 0.168), (0.0, 0.16)]
    jug = k.lathe(prof, cloth, at=(0, 0, Z0), sides=16, name="jug")
    lengths = [0.0]
    for a, b in zip(prof, prof[1:]):
        lengths.append(lengths[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    # (the spout: the lip pulled out and up towards +X)
    for v in jug.data.vertices:
        if v.co.z > 0.17:
            ang = math.atan2(v.co.y, v.co.x)
            w = max(0.0, math.cos(ang)) ** 6
            v.co.x += 0.022 * w * (v.co.z - 0.17) / 0.028
            v.co.z += 0.008 * w * (v.co.z - 0.17) / 0.028
    uv_remap(jug, GLAZE_U, v_scale=1.0)
    soft.append(jug)
    hp = [(-0.05, 0, 0.172), (-0.085, 0, 0.168), (-0.1, 0, 0.13), (-0.09, 0, 0.085), (-0.072, 0, 0.06)]
    handle = k.tube([Vector((x, y, z + Z0)) for x, y, z in hp], [0.011, 0.012, 0.012, 0.011, 0.01], cloth, sides=6, flatten=0.6, up=(0, 1, 0), name="handle")
    uv_fill(handle, (0.88, 0.4))
    soft.append(handle)

    # the posy: a dome of roses over the jug's mouth, sprigs of leaves round it and between
    C = Vector((0.0, 0.0, Z0 + 0.2))
    spots = [(90, 0, 0.038)]
    spots += [(57, a * 60 + 20, 0.037) for a in range(6)]
    spots += [(22, a * 40 + 5, 0.036) for a in range(9)]
    # (the bed of leaves under them: a dome, so there are no holes between the blooms)
    bed = k.lathe([(0.0, 0.0), (0.044, 0.005), (0.075, 0.03), (0.088, 0.055), (0.075, 0.085), (0.0, 0.095)], blooms,
                  at=C - Vector((0, 0, 0.04)), sides=10, uv="flat", name="bed")
    for dd in bed.data.uv_layers[0].data:
        x, y = dd.uv
        dd.uv = (0.75 + x / 0.2 * 0.45, 0.75 + y / 0.2 * 0.45)
    roses = [bed]
    for q, (elev, az, r) in enumerate(spots):
        e, a = math.radians(elev + rng.uniform(-6, 6)), math.radians(az + rng.uniform(-10, 10))
        d = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
        R = 0.105
        pos = C + d * R * (1.02 if elev < 30 else 1.0) - Vector((0, 0, 0.04))
        prof_r = [(0, -0.5 * r), (0.7 * r, -0.38 * r), (0.98 * r, -0.04 * r), (0.95 * r, 0.26 * r), (0.62 * r, 0.47 * r), (0.0, 0.55 * r)]
        o = k.lathe(prof_r, blooms, at=pos, sides=9, wave=(5, 0.07), uv="flat", name="rose")
        o.rotation_euler = Vector((0, 0, 1)).rotation_difference(d).to_euler()
        quad = rng.randrange(3)
        qu, qv = (quad % 2) * 0.5, (quad // 2) * 0.5
        for dd in o.data.uv_layers[0].data:
            x, y = dd.uv
            dd.uv = (qu + 0.25 + x / (2.15 * r) * 0.5, qv + 0.25 + y / (2.15 * r) * 0.5)
        roses.append(o)
    # (leaf sprigs: out between the lower roses, arching down; a few tucked up between the upper ones)
    for i in range(9):
        a = math.radians(i * 40 + 25 + rng.uniform(-8, 8))
        out = Vector((math.cos(a), math.sin(a), 0))
        base = C + out * 0.05 - Vector((0, 0, 0.06))
        p1 = base + out * 0.08 + Vector((0, 0, 0.02))
        p2 = base + out * 0.15 - Vector((0, 0, 0.02 + rng.uniform(0, 0.03)))
        side = (-out.y, out.x, 0)
        lf = k.ribbon([base, p1, p2], [0.1, 0.11, 0.1], leaves, side=side, name="leaf")
        roses.append(lf)
    for i in range(5):  # (a few more peeping out between the upper roses)
        a = math.radians(i * 72 + 50)
        out = Vector((math.cos(a), math.sin(a), 0))
        base = C + out * 0.06 + Vector((0, 0, 0.0))
        tip = base + out * 0.08 + Vector((0, 0, 0.05))
        lf = k.ribbon([base, tip], [0.07, 0.065], leaves, side=(-out.y, out.x, 0), name="leaf")
        roses.append(lf)

    # (the jug and its posy a little larger than life, as in the picture: the table's centrepiece)
    for o in [jug, handle] + roses:
        o.scale = (1.2, 1.2, 1.2)
        o.location = Vector((0, 0, Z0)) + (o.location - Vector((0, 0, Z0))) * 1.2
    occlusion(woods, top=TOP, low=0.58)
    occlusion(soft, top=TOP, low=0.9, keep=[o for o in soft if o.name.startswith("fringe")])
    occlusion(roses, top=TOP, keep=roses)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_table_rustic", opts, budget=3500, smooth_angle=60)
    shots("garden_table_rustic", [
        ("front", (0.6, -2.3, 1.45), (0.0, 0.0, 0.62), 40, 20),
        ("close", (0.35, -0.75, 1.15), (0.0, 0.0, 0.88), 40, 20),
        ("end", (2.3, 0.6, 1.2), (0.0, 0.0, 0.55), 40, 60),
        ("game", (3.2, -5.5, 5.0), (0.0, 0.0, 0.4), 35, 20),
    ])


# --- the chair -----------------------------------------------------------------------------------
SEAT = 0.45


def chair():
    k.empty_scene()
    rng = random.Random(11)
    wood = shaded_picture_material("wood_rustic", paint_wood("wood_rustic_grain"))
    iron = k.material("iron_pegs", "#4A3B30", "painted", rough=0.7)
    woods, pegs = [], []
    F = FRONT
    W, D, LEG = 0.47, 0.45, 0.06
    LX, LY = W / 2 - LEG / 2 - 0.012, D / 2 - LEG / 2 - 0.012
    ST = 0.035  # (the seat planks' thickness)
    under = SEAT - ST
    RAKE = math.radians(9)

    # front legs
    for sx in (-1, 1):
        woods.append(plank((LEG, LEG, under), wood, rng, at=(sx * LX, F * LY, under / 2), bevel=0.01, segments=2))
    # back legs: straight up to the seat, then raked back posts to 0.95 m
    back_y = -F * LY
    d = Vector((0, -F * math.sin(RAKE), math.cos(RAKE)))
    rx = -math.asin(-F * math.sin(RAKE))
    post_len = (0.95 - under) / math.cos(RAKE)
    for sx in (-1, 1):
        woods.append(plank((LEG, LEG, under + 0.03), wood, rng, at=(sx * LX, back_y, (under + 0.03) / 2), bevel=0.01))
        foot = Vector((sx * LX, back_y, under))
        woods.append(plank((LEG, LEG * 0.95, post_len), wood, rng, at=foot + d * (post_len / 2), rot=(rx, 0, 0), bevel=0.012, segments=2))
    # the seat: three planks side to side, small gaps, a rounded front edge
    N, GAP = 3, 0.008
    pd = (D + 0.02 - GAP * (N - 1)) / N
    for i in range(N):
        y = -(D + 0.02) / 2 + pd / 2 + i * (pd + GAP)
        woods.append(plank((W + 0.02, pd, ST), wood, rng, at=(0, y, SEAT - ST / 2 + rng.uniform(-0.0015, 0)),
                           rot=(0, rng.uniform(-0.006, 0.006), 0), bevel=0.012))
    # the seat's apron
    AH = 0.06
    for sy in (-1, 1):
        woods.append(plank((2 * LX, 0.024, AH), wood, rng, at=(0, sy * LY, under - AH / 2), bevel=0.006))
    for sx in (-1, 1):
        woods.append(plank((0.024, 2 * LY, AH), wood, rng, at=(sx * LX, 0, under - AH / 2), bevel=0.006))
    # stretchers: low along each side, a little higher across the front
    for sx in (-1, 1):
        woods.append(plank((0.03, 2 * LY, 0.04), wood, rng, at=(sx * LX, 0, 0.13), bevel=0.007))
    woods.append(plank((2 * LX, 0.03, 0.04), wood, rng, at=(0, F * LY, 0.2), bevel=0.007))
    # the ladder back: two slats and a deeper top rail, gently bowed, between the posts
    rail_w = 2 * LX + LEG * 0.2
    for t, h in ((0.38, 0.075), (0.62, 0.075), (0.9, 0.1)):
        c = Vector((0, back_y, under)) + d * (post_len * t)
        woods.append(plank((rail_w, 0.026, h), wood, rng, at=c, rot=(rx, 0, 0), bevel=0.008, segments=2 if h > 0.08 else 1,
                           bow=-F * 0.018, cuts=2))
        # (iron pegs through the posts into each rail, seen from the front)
        nrm = Euler((rx, 0, 0)).to_matrix() @ Vector((0, F, 0))
        for sx in (-1, 1):
            pegs.append(peg(iron, Vector((sx * LX, 0, 0)) + c + nrm * (LEG / 2 + 0.0005), nrm))
    # (pegs through the front legs into the apron, from the sides and the front)
    for sx in (-1, 1):
        pegs.append(peg(iron, (sx * (LX + LEG / 2 + 0.0005), F * LY, under - AH / 2), (sx, 0, 0)))
        pegs.append(peg(iron, (sx * LX, F * (LY + LEG / 2 + 0.0005), under - AH / 2), (0, F, 0)))
        pegs.append(peg(iron, (sx * (LX + LEG / 2 + 0.0005), back_y, under - AH / 2), (sx, 0, 0)))

    occlusion(woods, top=0.95, low=0.6)
    occlusion(pegs, top=0.95, keep=pegs)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_chair_ladder", opts, budget=1500, smooth_angle=60)
    shots("garden_chair_ladder", [
        ("front", (0.9 * 1, 1.6 * F, 1.05), (0.0, 0.0, 0.48), 40, 200),
        ("side", (1.7, 0.2, 0.75), (0.0, 0.0, 0.48), 40, 120),
        ("game", (2.0, 3.4 * F, 3.2), (0.0, 0.0, 0.4), 35, 200),
    ])
    dining_set()


def dining_set():
    """One more picture: the table with four chairs round it, from about where the reference looks."""
    if not opts.preview:
        return
    folder = os.path.dirname(os.path.abspath(opts.out))
    bpy.ops.import_scene.gltf(filepath=os.path.join(folder, "garden_table_rustic.glb"))
    ch = bpy.data.objects["garden_chair_ladder"]
    spots = [(-0.4, -0.66, 0), (0.4, -0.66, 0.05), (-0.4, 0.66, math.pi), (0.4, 0.66, math.pi - 0.06)]
    for i, (x, y, turn) in enumerate(spots):
        o = ch if i == 0 else ch.copy()
        if i:
            bpy.context.scene.collection.objects.link(o)
        o.location = (x, y, 0)
        o.rotation_euler = (0, 0, turn)
    shots("cove_dining_set", [("view", (2.4, -3.0, 1.9), (0.0, 0.0, 0.5), 35, 20)])


table()
chair()
