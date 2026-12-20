"""Lantern Cove's stone ruin arch on the hilltop (section 09, Whispering Heights:
docs/design/lantern-cove/section-09/09A-summit.png and 09B-lookout.png). A Model Script: see
docs/BLENDER.md. Makes:

  ruin_arch_cove   an old round arch of chunky, softly worn, warm cream limestone blocks on two
                   piers; you walk through it along Y. A ruin, not a whole even arch: the left
                   (-X) shoulder is intact and tallest, its spandrel filled and capped by one big
                   long stone, with heart-leaved ivy climbing that pier and draping over the
                   shoulder; the right (+X) shoulder is broken, the ring bare above one tilted
                   stump stone, and a low broken wall of three stepped blocks runs out from that
                   pier's foot. Three low loose stones lie at the feet, outside the passage.
                   Light olive moss sits in the shaded joints and on the capped shoulder.
                   The opening is 1.44 m wide (inside the piers) and 2.56 m high at the crown;
                   a 1.2 x 2.2 m walkway (|x| < 0.6) is kept clear of everything.
                   Origin: the bottom middle of the opening.

Materials (each with its final colours; the game keeps them):
  ruin_cove_stone   pale warm limestone, a painted tiling picture (soft mottling, small pits)
                    times a vertex colour (COLOR_0): ambient occlusion in the joints and at the
                    ground, a top-lit gradient, worn edges lighter, a light olive moss tint in
                    shaded joints and over the capped shoulder
  ruin_cove_moss    ragged light-olive moss strips and cushions on cards that follow the stone
  ruin_cove_ivy     big heart-shaped ivy leaves in soft yellow-greens on cards, back to back,
                    lit as the surface of the ivy's soft mass (custom normals)

Build it:  pwsh -NoProfile -File tools/blender/make-model.ps1 cove_ruin
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
PREVIEWS = os.path.abspath(opts.preview) if opts.preview else None


def lin(hex_colour, light=1.0):
    """#RRGGBB -> 0..1 (r, g, b) for painting (the pictures are sRGB: painted as they show)."""
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return (min(1.0, r * light), min(1.0, g * light), min(1.0, b * light))


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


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
# The layout (metres; X across, the piers on -X and +X; Y the way through; Z up)

R_IN = 0.70          # the ring's inside radius: the opening is 1.40 m between the piers
R_OUT = 1.12         # its outside radius (the ring 0.42 m thick)
SPR = 1.90           # where the ring springs from the piers
PIER_OUT = 1.52      # the piers' outer faces (0.82 m wide: stout, as in 09A/09B)
DEPTH = 0.75         # how deep the piers and ring are (along Y)
GAP = 0.016          # a joint
WALK = 0.6           # the walkway kept clear: |x| < WALK ...
WALK_H = 2.2         # ... below this height


# =============================================================================================
# The stone picture: pale warm limestone, 512 px tiling both ways, one picture a metre

def paint_stone(name, size=512):
    rng = random.Random(9)
    S = size
    c = k.Canvas(S)
    base = np.array(lin("#E1D8C5"))
    c.fill(tuple(base))
    cols = [lin(h) for h in ("#D8CEB9", "#E7E0D1", "#D1C8B4", "#DCD4C2", "#CDC9BE", "#DDD0B7", "#D2CCBE", "#D5CDBA")]

    def w2(fn):
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                fn(dx, dy)

    # broad soft clouds, then smaller ones
    for count, r0, r1, soft in ((40, 50, 110, 1.4), (90, 14, 40, 1.2)):
        for _ in range(count):
            x, y = rng.uniform(0, S), rng.uniform(0, S)
            r = rng.uniform(r0, r1)
            col = rng.choice(cols)
            sq, an = rng.uniform(0.45, 1.0), rng.uniform(0, 3)
            w2(lambda dx, dy, x=x, y=y, r=r, col=col, sq=sq, an=an: c.oval(x + dx, y + dy, r, r * sq, col, soft=r * soft, angle=an))
    # a fine soft grain
    for _ in range(1400):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = tuple(np.clip(base * rng.uniform(0.94, 1.05), 0, 1))
        r = rng.uniform(1.5, 4.0)
        w2(lambda dx, dy, x=x, y=y, col=col, r=r: c.disc(x + dx, y + dy, r, col, soft=3.0))
    # small pits (limestone): a dark dot, a faint light rim below it (lit from above)
    for _ in range(260):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(0.8, 2.6)
        dark = lin("#B3A68F") if rng.random() < 0.7 else lin("#A39580")
        w2(lambda dx, dy, x=x, y=y, r=r: c.disc(x + dx, y + dy - r * 0.6, r * 1.2, lin("#EAE2D3"), soft=2.0))
        w2(lambda dx, dy, x=x, y=y, r=r, dark=dark: c.disc(x + dx, y + dy, r, dark, soft=1.4))
    # grey weathering: a few broader soft grey stains
    for _ in range(9):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(25, 55)
        w2(lambda dx, dy, x=x, y=y, r=r: c.oval(x + dx, y + dy, r, r * 0.6, lin("#CFCBC0"), soft=r * 1.3, angle=0.3))
    # faint greenish lichen patches: a soft stain, then little crusty dots in it
    for _ in range(12):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(10, 24)
        col = lin(rng.choice(("#D0D0AF", "#CACCA6", "#D4D2B4")))
        w2(lambda dx, dy, x=x, y=y, r=r, col=col: c.oval(x + dx, y + dy, r, r * 0.75, col, soft=r * 0.8))
        for _ in range(int(r)):
            a, rr = rng.uniform(0, TAU), r * 0.8 * math.sqrt(rng.random())
            px, py = x + math.cos(a) * rr, y + math.sin(a) * rr * 0.75
            dc = lin(rng.choice(("#BFC296", "#D6D4B6")))
            w2(lambda dx, dy, px=px, py=py, dc=dc: c.disc(px + dx, py + dy, rng.uniform(1.0, 2.4), dc, soft=1.6))
    c.img[..., 3] = 1.0
    _save(c, "cove_ruin_tex_stone")
    return c.image("ruin_cove_stone_pic")


def stone_material():
    """A solid one-sided picture material: the picture times the vertex colour ("Col")."""
    m = bpy.data.materials.new("ruin_cove_stone")
    m.use_nodes = True
    m.use_backface_culling = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = paint_stone("ruin_cove_stone_pic")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs[0].default_value = 1.0
    nt.links.new(tex.outputs["Color"], mx.inputs[6])
    nt.links.new(vc.outputs["Color"], mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.9
    b.inputs["Metallic"].default_value = 0.0
    k._materials["ruin_cove_stone"] = m
    return m


# =============================================================================================
# Blocks: a box with soft rounded (bevelled) edges, its faces a little pillowed, a corner or two
# worn away, then placed (or bent into a wedge for the ring)

STONES = []          # (object, tone)


def block(size, place, rng, mat, bevel=0.06, bulge=0.012, wear=0.03, jitter=0.006, tone=None, name="block"):
    sx, sy, sz = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    bw = min(bevel, 0.32 * min(size))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bw, offset_type="OFFSET", segments=2, profile=0.62, affect="EDGES", clamp_overlap=True)
    bm.normal_update()
    flat = [f for f in bm.faces if max(abs(f.normal.x), abs(f.normal.y), abs(f.normal.z)) > 0.999]
    bmesh.ops.poke(bm, faces=flat, offset=bulge)
    # worn corners: one or two pushed in, softly
    corners = [Vector((ax * sx / 2, ay * sy / 2, az * sz / 2)) for ax in (-1, 1) for ay in (-1, 1) for az in (-1, 1)]
    for cn in rng.sample(corners, rng.choice((1, 2, 2, 3))):
        depth = wear * rng.uniform(0.6, 1.4)
        reach = min(0.2, 0.55 * min(size))
        for v in bm.verts:
            d = (v.co - cn).length
            if d < reach:
                v.co += (-cn).normalized() * depth * (1 - d / reach) ** 2
    for v in bm.verts:
        v.co += Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))) * jitter
    for v in bm.verts:
        v.co = place(v.co)
    bm.normal_update()
    # (the ring's wedge mapping mirrors the block: turn its faces back outwards)
    mid = sum((v.co for v in bm.verts), Vector()) / len(bm.verts)
    if sum(1 for f in bm.faces if f.normal.dot(f.calc_center_median() - mid) < 0) > len(bm.faces) // 2:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.normal_update()
    # box-projected uv in world metres (one picture a metre: 512 px/m), shifted per block
    uvl = bm.loops.layers.uv.new("UVMap")
    ou, ov = rng.random(), rng.random()
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for loop in f.loops:
            p = loop.vert.co
            if ax == 0:
                u, v = p.y, p.z
            elif ax == 1:
                u, v = p.x, p.z
            else:
                u, v = p.x, p.y
            loop[uvl].uv = (u + ou, v + ov)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    if tone is None:
        f = rng.uniform(0.94, 1.04)
        tone = (f * rng.uniform(0.99, 1.02), f, f * rng.uniform(0.96, 1.01))
    STONES.append((o, tone))
    return o


def rect(lo, hi, tilt=(0, 0, 0)):
    """Size and placer for a block filling lo..hi (less a joint), turned a little by tilt."""
    lo, hi = Vector(lo), Vector(hi)
    c = (lo + hi) / 2
    size = tuple(max(0.05, h - l - GAP) for l, h in zip(lo, hi))
    rot = Euler(tilt).to_matrix()

    def place(p):
        return c + rot @ p

    return size, place


def ext_x(z, side):
    """The ring's outside (plus a joint) at height z: x where the spandrel stones must stop."""
    dz = max(0.0, z - SPR)
    r = R_OUT + GAP
    return side * math.sqrt(max(0.0, r * r - dz * dz))


def ext_z(x):
    r = R_OUT + GAP
    return SPR + math.sqrt(max(0.0, r * r - x * x))


def spandrel(lo, hi, side, tilt=(0, 0, 0)):
    """A spandrel stone between the pier's outer face and the ring: its inner side cut to the
    ring's curve (the stone squeezed towards the outer face where the ring is)."""
    size, base = rect(lo, hi, tilt)
    x_out = lo[0] if side < 0 else hi[0]
    x_in = hi[0] if side < 0 else lo[0]

    def place(p):
        q = base(p)
        lim = ext_x(q.z, side)
        lim = min(x_in, lim) if side < 0 else max(x_in, lim)
        f = (lim - x_out) / (x_in - x_out)
        q.x = x_out + (q.x - x_out) * f
        return q

    return size, place


def capstone(lo, hi, tilt=(0, 0, 0)):
    """The big stone lying over the shoulder: its underside cut to sit on the ring."""
    size, base = rect(lo, hi, tilt)
    z_top = hi[2]

    def place(p):
        q = base(p)
        low = max(lo[2], ext_z(q.x) if abs(q.x) < R_OUT + GAP else lo[2])
        f = (z_top - low) / (z_top - lo[2])
        q.z = z_top - (z_top - q.z) * f
        return q

    return size, place


def voussoir(a0, a1, r0, r1, y0, y1, slip=0.0):
    """A wedge stone of the ring between angles a0..a1 (0 = +X, pi = -X) and radii r0..r1."""
    rm = (r0 + r1) / 2
    am = (a0 + a1) / 2
    da = GAP / rm
    arc = (a1 - a0 - da) * rm
    size = (arc, y1 - y0 - GAP, r1 - r0)
    yc = (y0 + y1) / 2

    def place(p):
        r = rm + p.z
        a = am + p.x / rm + slip
        return Vector((r * math.cos(a), yc + p.y, SPR + r * math.sin(a)))

    return size, place


# =============================================================================================
# Ambient occlusion and colour, baked into the vertex colour "Col"

def stone_bvh(extra_ground=True):
    verts, polys = [], []
    for o, _ in STONES:
        base = len(verts)
        verts.extend(v.co.copy() for v in o.data.vertices)
        polys.extend([base + i for i in p.vertices] for p in o.data.polygons)
    if extra_ground:
        base = len(verts)
        verts.extend(Vector(v) for v in ((-12, -12, 0), (12, -12, 0), (12, 12, 0), (-12, 12, 0)))
        polys.append([base, base + 1, base + 2, base + 3])
    return BVHTree.FromPolygons(verts, polys)


def hemisphere(n, seed=3):
    rng = random.Random(seed)
    out = []
    for i in range(n):
        u, v = (i + rng.random()) / n, rng.random()
        r = math.sqrt(u)
        a = TAU * v
        out.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u)))))
    return out


MOSS_TINT = (0.58, 0.70, 0.30)   # (linear: multiplied on the cream gives light olive)


def moss_amount(p, nrm, ao):
    """How much moss on the stone here, 0..1: shaded joints, the capped shoulder, the foot."""
    nz = noise.noise(p * 3.1)
    nz2 = noise.noise(p * 7.3 + Vector((3, 1, 2)))
    clump = max(0.0, min(1.0, 0.55 + 0.9 * nz + 0.3 * nz2))
    joint = smooth((0.76 - ao) / 0.25) * clump
    if p.x > 0:
        joint *= 0.55
    if nrm.y > 0.3:
        joint *= 1.25            # (the back: the shaded side)
    m = joint
    # the capped shoulder (-X): moss over its top and down the ring beside it
    if p.x < -0.35 and p.z > 2.5 and nrm.z > 0.25:
        m = max(m, 0.85 * max(0.0, min(1.0, 0.65 + 0.8 * nz)))
    # the foot: damp, a little green
    if p.z < 0.3:
        m = max(m, 0.55 * (1 - p.z / 0.3) * clump)
    # a few stepped tops on the broken side
    if p.x > 1.3 and nrm.z > 0.6:
        m = max(m, 0.6 * clump)
    return min(0.9, m)


def colour_stones():
    bvh = stone_bvh()
    dirs = hemisphere(20)
    up = Vector((0, 0, 1))
    for o, tone in STONES:
        me = o.data
        if "Col" not in me.color_attributes:
            me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        attr = me.color_attributes["Col"]
        vcol = []
        for v in me.vertices:
            n = v.normal.normalized()
            q = up.rotation_difference(n)
            hit_sum = 0.0
            for d in dirs:
                dw = q @ d
                loc, _, _, dist = bvh.ray_cast(v.co + n * 0.004, dw, 0.3)
                if loc is not None:
                    hit_sum += (1 - dist / 0.3) ** 1.5
            ao = 1 - hit_sum / len(dirs)
            g = 0.50 + 0.50 * ao ** 1.2
            g *= 0.80 + 0.20 * smooth(v.co.z / 2.9)
            if n.z < -0.5:
                g *= 0.84
            # worn edges facing up catch the light; flat faces a little under
            worn = max(abs(n.x), abs(n.y), abs(n.z)) < 0.93 and n.z > 0.15
            g *= 1.0 if worn else 0.92
            m = moss_amount(v.co, n, ao)
            col = [g * t * (1 + (mt - 1) * m) for t, mt in zip(tone, MOSS_TINT)]
            vcol.append(tuple(min(1.0, x) for x in col))
        for poly in me.polygons:
            for li in poly.loop_indices:
                r, g_, b = vcol[me.loops[li].vertex_index]
                attr.data[li].color = (r, g_, b, 1.0)
        me.color_attributes.active_color = attr
        me.color_attributes.render_color_index = me.color_attributes.find("Col")


def white_col(o):
    """Cards don't use the vertex colour, but the joined mesh has one: white, so nothing darkens."""
    me = o.data
    if "Col" not in me.color_attributes:
        me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    attr = me.color_attributes["Col"]
    for d in attr.data:
        d.color = (1, 1, 1, 1)


# =============================================================================================
# The ivy picture: big heart-shaped leaves in soft yellow-greens (1024: four 512 cells)

IVY_DEEP = np.array(lin("#6F8A3E"))
IVY_MID = np.array(lin("#879C4C"))
IVY_LIGHT = np.array(lin("#A5B467"))
IVY_HI = np.array(lin("#B8C27B"))
IVY_VEIN = np.array(lin("#C9CF92"))
IVY_STALK = lin("#7C8644")


def ivy_leaf(c, cx, cy, ang, L, light, rng, flip=False):
    """One heart-shaped ivy leaf, its middle at (cx, cy), its tip along `ang`, about L long.
    light 0..1 (shade to lit). flip: the card hangs upside down (world up = picture down)."""
    ca, sa = math.cos(ang), math.sin(ang)
    R = 0.66 * L
    w = c._window(cx - R, cy - R, cx + R, cy + R, 3)
    if not w:
        return
    xx, yy = w[4] - cx, w[5] - cy
    u = xx * ca + yy * sa
    v = -xx * sa + yy * ca
    a = np.abs(np.arctan2(v, u))
    d = np.hypot(u, v) / L
    ph = rng.uniform(0, TAU)
    # (a broad heart: a soft point at the tip, round shoulders, a notch at the stalk)
    rho = (0.41 + 0.19 * np.exp(-(a / 0.46) ** 2) + 0.06 * np.exp(-((a - 2.2) / 0.6) ** 2)
           - 0.21 * np.exp(-((a - math.pi) / 0.32) ** 2)
           + 0.008 * np.sin(5 * np.arctan2(v, u) + ph))
    alpha = np.clip((rho - d) * L / 1.3 + 0.5, 0, 1)
    # colour: lighter towards the tip and on the leaf's upper side, darker rim
    t_tip = np.clip(u / L + 0.4, 0, 1)
    upper = (yy if not flip else -yy) / R
    lit = np.clip(light * 0.8 + 0.22 * (t_tip - 0.5) + 0.16 * upper + rng.uniform(-0.05, 0.05), 0, 1)[..., None]
    col = np.where(lit < 0.5, IVY_DEEP + (IVY_MID - IVY_DEEP) * (lit / 0.5), IVY_MID + (IVY_LIGHT - IVY_MID) * ((lit - 0.5) / 0.5))
    # a soft sheen across the middle of the lit side
    sheen = np.exp(-((d - 0.2) / 0.16) ** 2) * np.clip(upper + 0.3, 0, 1) * light
    col = col + (IVY_HI - col) * (0.45 * sheen)[..., None]
    edge = np.clip(d / np.maximum(rho, 1e-3), 0, 1)
    col = col * (1 - 0.16 * edge ** 4)[..., None]
    # veins, a little lighter: the middle one and two pairs to the side
    vein = (np.abs(v) < 1.6) & (u > -0.22 * L) & (u < 0.48 * L)
    for b, reach in ((0.95, 0.32), (-0.95, 0.32), (2.05, 0.24), (-2.05, 0.24)):
        cb, sb = math.cos(b), math.sin(b)
        u2 = u * cb + v * sb
        v2 = -u * sb + v * cb
        vein |= (np.abs(v2) < 1.2) & (u2 > 0.02 * L) & (u2 < reach * L)
    col = np.where(vein[..., None], col + (IVY_VEIN - col) * 0.55, col)
    rgba = np.concatenate([np.clip(col, 0, 1), np.ones_like(col[..., :1])], axis=-1).astype(np.float32)
    c._paint(w, alpha, rgba)


def stalk_to(c, x0, y0, cx, cy, ang, L):
    """A short leaf stalk from (x0, y0) to the leaf's notch."""
    nx, ny = cx - math.cos(ang) * 0.23 * L, cy - math.sin(ang) * 0.23 * L
    c.stroke(x0, y0, nx, ny, 5.0, 3.4, IVY_STALK, soft=1.4)


def ivy_clump(seed, shade):
    """One 512 cell: a rounded clump of 8 to 10 big leaves round one point, tips drooping."""
    rng = random.Random(seed)
    c = k.Canvas(512)
    m = 256
    for layer, (count, r0, L0, lt) in enumerate(((5, 128, 182, 0.35), (4, 74, 176, 0.6), (2, 22, 170, 0.85))):
        for i in range(count):
            a = (i + rng.uniform(-0.25, 0.25)) / count * TAU + layer * 0.7
            r = r0 * rng.uniform(0.85, 1.05)
            cx, cy = m + math.cos(a) * r, m + math.sin(a) * r * 0.92
            # (tips point out from the clump, drooping a little)
            out = a
            ang = math.atan2(math.sin(out) - 0.45, math.cos(out))
            L = min(L0 * rng.uniform(0.88, 1.06), (246 - r) / 0.66)
            stalk_to(c, m, m, cx, cy, ang, L)
            light = max(0.0, min(1.0, lt + 0.25 * math.sin(a) + rng.uniform(-0.08, 0.08) - shade))
            ivy_leaf(c, cx, cy, ang, L, light, rng)
    return c.img


def ivy_small(seed):
    """One 512 cell: three or four leaves on a short sprig (edges of the ivy)."""
    rng = random.Random(seed)
    c = k.Canvas(512)
    pts = ((180, 300, 2.4, 190), (330, 320, 0.7, 180), (250, 170, -1.6, 185), (300, 210, -0.5, 150))
    c.stroke(240, 260, 300, 230, 6, 4, IVY_STALK, soft=1.4)
    for x, y, ang, L in pts:
        L = min(L, 230)
        stalk_to(c, 256, 256, x, y, ang, L)
        ivy_leaf(c, x, y, ang, L, rng.uniform(0.55, 0.85) + 0.1 * (y - 256) / 100, rng)
    return c.img


def ivy_trail(seed):
    """One 512 cell: a hanging trail (the card's base, its top in the world, at the picture's
    bottom; it hangs 'up' the picture). Leaves both sides, smaller towards the end."""
    rng = random.Random(seed)
    c = k.Canvas(512)
    pts = [(256, 0)]
    for i in range(5):
        px, py = pts[-1]
        pts.append((px + rng.uniform(-18, 18), py + 96))
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        c.stroke(x0, y0, x1, y1, 6.0, 5.0, IVY_STALK, soft=1.4)
    for i, (px, py) in enumerate(pts[1:]):
        side = -1 if i % 2 else 1
        L = 170 - i * 15
        ang = math.pi / 2 + side * rng.uniform(0.55, 0.95)
        cx = px + side * 0.46 * L * abs(math.cos(ang - math.pi / 2)) + side * 30
        cy = py + 10
        cx = max(0.62 * L, min(512 - 0.62 * L, cx))
        stalk_to(c, px, py, cx, cy, ang, L)
        ivy_leaf(c, cx, cy, ang, L, min(1.0, 0.75 - 0.08 * i + rng.uniform(-0.05, 0.08)), rng, flip=True)
    # the tip
    px, py = pts[-1]
    ivy_leaf(c, px, min(py, 512 - 70), math.pi / 2, 110, 0.45, rng, flip=True)
    return c.img


def atlas(cells, size, name, tag):
    """Four cells into one picture: (0,0) bottom left, (1,0) bottom right, (0,1), (1,1)."""
    half = size // 2
    c = k.Canvas(size)
    for idx, img in enumerate(cells):
        i, j = idx % 2, idx // 2
        c.img[j * half : (j + 1) * half, i * half : (i + 1) * half] = img
    # (straight colour under see-through edges, the cell's own mean colour under the gaps: no
    # dark fringes when the game shrinks the picture)
    rgb, a = c.img[..., :3], c.img[..., 3:4]
    rgb[:] = np.where(a > 1e-3, rgb / np.maximum(a, 1e-3), 0)
    rgb[:] = np.clip(rgb, 0, 1)
    for j in range(2):
        for i in range(2):
            cell = c.img[j * half : (j + 1) * half, i * half : (i + 1) * half]
            solid = cell[..., 3] > 0.5
            mean = cell[..., :3][solid].mean(axis=0) if solid.any() else np.array([0.5, 0.55, 0.3])
            cell[..., :3] = np.where(cell[..., 3:4] > 1e-3, cell[..., :3], mean)
    _save(c, "cove_ruin_tex_" + tag)
    return c.image(name)


def cutout_material(name, image, rough):
    """One-sided picture material cut out at half alpha (a glTF alpha mask)."""
    m = k.picture_material(name, image, cutout=True, rough=rough, two_sided=False)
    nt = m.node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    rnd = nt.nodes.new("ShaderNodeMath")
    rnd.operation = "ROUND"
    nt.links.new(tex.outputs["Alpha"], rnd.inputs[0])
    nt.links.new(rnd.outputs[0], bsdf.inputs["Alpha"])
    m.surface_render_method = "DITHERED"
    return m


# =============================================================================================
# The moss picture: ragged light-olive strips and cushions (512: four 256 cells)

MOSS_DEEP = lin("#71813D")
MOSS_MID = lin("#8A9550")
MOSS_LIGHT = lin("#A2A964")
MOSS_TIP = lin("#B9BC7C")


def moss_cell(seed, kind):
    rng = random.Random(seed)
    c = k.Canvas(256)
    S = 256

    def dab(x, y, r, lit):
        col = mix(MOSS_DEEP, MOSS_MID, lit * 2) if lit < 0.5 else mix(MOSS_MID, MOSS_LIGHT, (lit - 0.5) * 2)
        if kind in ("cushion", "patch"):
            # (cushions face up and read darker in a top light: painted a step lighter)
            lit = min(1.0, lit + 0.2)
            col = mix(MOSS_DEEP, MOSS_MID, lit * 2) if lit < 0.5 else mix(MOSS_MID, MOSS_LIGHT, (lit - 0.5) * 2)
        c.disc(x, y, r, col, soft=2.4)

    if kind in ("strip", "thin"):
        thick = 26 if kind == "strip" else 17
        cy0 = S / 2
        ph = rng.uniform(0, TAU)
        xs = np.linspace(14, S - 14, 60)
        for x in xs:
            t = (x - 14) / (S - 28)
            taper = math.sin(math.pi * t) ** 0.6
            cy = cy0 + 9 * math.sin(t * 5 + ph)
            h = thick * taper * rng.uniform(0.75, 1.25)
            for _ in range(5):
                yy = cy + rng.uniform(-h, h) * 0.8
                lit = 0.35 + 0.5 * (yy - cy + h) / (2 * h + 1e-3) + rng.uniform(-0.1, 0.1)
                dab(x + rng.uniform(-3, 3), yy, rng.uniform(3.5, 7.5) * (0.6 + 0.4 * taper), max(0, min(1, lit)))
        # ragged fringe and light tips
        for _ in range(140):
            x = rng.uniform(20, S - 20)
            t = (x - 14) / (S - 28)
            cy = cy0 + 9 * math.sin(t * 5 + ph)
            h = thick * math.sin(math.pi * t) ** 0.6
            yy = cy + rng.choice((-1, 1)) * h * rng.uniform(0.8, 1.25)
            dab(x, yy, rng.uniform(1.5, 3.2), 0.6 if yy > cy else 0.25)
        for _ in range(90):
            x = rng.uniform(24, S - 24)
            t = (x - 14) / (S - 28)
            cy = cy0 + 9 * math.sin(t * 5 + ph)
            c.disc(x, cy + rng.uniform(0, thick * 0.7), rng.uniform(1.0, 2.2), MOSS_TIP, soft=1.6)
    else:
        # a cushion: lumpy blobs together, ragged edge, lit on top (a little duller: it faces up)
        blobs = [(S / 2 + rng.uniform(-45, 45), S / 2 + rng.uniform(-32, 32), rng.uniform(38, 58)) for _ in range(8 if kind == "cushion" else 5)]
        if kind == "patch":
            blobs = [(S / 2 + (i - 1.5) * 45 + rng.uniform(-8, 8), S / 2 + rng.uniform(-14, 14), rng.uniform(26, 40)) for i in range(4)]
        for bx, by, br in blobs:
            for _ in range(int(br * 2.2)):
                a, r = rng.uniform(0, TAU), br * math.sqrt(rng.random())
                x, y = bx + math.cos(a) * r, by + math.sin(a) * r * 0.85
                if not (12 < x < S - 12 and 12 < y < S - 12):
                    continue
                lit = 0.3 + 0.45 * (y - by + br) / (2 * br) + rng.uniform(-0.12, 0.12)
                dab(x, y, rng.uniform(4, 9), max(0, min(1, lit)))
            # fuzzy fringe: short tufts sticking out round the edge
            for _ in range(int(br * 1.8)):
                a = rng.uniform(0, TAU)
                r0, r1 = br * rng.uniform(0.8, 0.95), br * rng.uniform(1.05, 1.3)
                x0, y0 = bx + math.cos(a) * r0, by + math.sin(a) * r0 * 0.85
                x1, y1 = bx + math.cos(a + rng.uniform(-0.2, 0.2)) * r1, by + math.sin(a) * r1 * 0.85
                if 6 < x1 < S - 6 and 6 < y1 < S - 6:
                    col = mix(MOSS_MID, MOSS_LIGHT, 0.6) if math.sin(a) > 0 else mix(MOSS_DEEP, MOSS_MID, 0.5)
                    c.stroke(x0, y0, x1, y1, rng.uniform(2.6, 4.0), 1.0, tuple(v * 0.9 for v in col), soft=1.4)
            for _ in range(int(br * 1.3)):
                a = rng.uniform(0, TAU)
                x, y = bx + math.cos(a) * br * rng.uniform(0.95, 1.2), by + math.sin(a) * br * 0.85 * rng.uniform(0.95, 1.2)
                if 8 < x < S - 8 and 8 < y < S - 8:
                    dab(x, y, rng.uniform(1.5, 3.5), 0.55 if math.sin(a) > 0 else 0.25)
            for _ in range(int(br)):
                a, r = rng.uniform(0, math.pi), br * 0.8 * math.sqrt(rng.random())
                x, y = bx + math.cos(a) * r, by + math.sin(a) * r * 0.7
                if 10 < x < S - 10 and 10 < y < S - 10:
                    c.disc(x, y, rng.uniform(1.0, 2.2), MOSS_TIP, soft=1.6)
    return c.img


# =============================================================================================
# Cards (as cove_arch.py): back to back, lit as part of a soft mass (custom normals)

class Cards:
    def __init__(self, mat, name, both_sides=True):
        self.mat, self.name, self.both = mat, name, both_sides
        self.verts, self.faces, self.uvs, self.normals = [], [], [], []

    @staticmethod
    def corners(centre, facing, up, w, h, base=0.5):
        n = Vector(facing).normalized()
        u = Vector(up)
        u = u - n * u.dot(n)
        if u.length < 1e-5:
            u = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
            u = u - n * u.dot(n)
        u.normalize()
        r = u.cross(n)
        c = Vector(centre)
        return [c - r * w / 2 - u * h * base, c + r * w / 2 - u * h * base, c + r * w / 2 + u * h * (1 - base), c - r * w / 2 + u * h * (1 - base)]

    def add(self, centre, facing, up, w, h, cell, normal_at, base=0.5, grid=2):
        """A quad card; cell (i, j) of the 2 x 2 picture."""
        pts = self.corners(centre, facing, up, w, h, base)
        ci, cj = cell
        u0, v0 = ci * 0.5 + 0.004, cj * 0.5 + 0.004
        u1, v1 = ci * 0.5 + 0.496, cj * 0.5 + 0.496
        i0 = len(self.verts)
        for p, uv in zip(pts, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
            self.verts.append(tuple(p))
            self.uvs.append(uv)
            self.normals.append(tuple(normal_at(p)))
        self.faces.append((i0, i0 + 1, i0 + 2, i0 + 3))

    def add_grid(self, grid_pts, grid_normals, cell):
        """A card bent to follow a surface: grid_pts[i][j] (i along u, j along v)."""
        nu, nv = len(grid_pts) - 1, len(grid_pts[0]) - 1
        ci, cj = cell
        i0 = len(self.verts)
        for i in range(nu + 1):
            for j in range(nv + 1):
                self.verts.append(tuple(grid_pts[i][j]))
                self.uvs.append((ci * 0.5 + 0.004 + 0.492 * i / nu, cj * 0.5 + 0.004 + 0.492 * j / nv))
                self.normals.append(tuple(grid_normals[i][j]))
        for i in range(nu):
            for j in range(nv):
                a = i0 + i * (nv + 1) + j
                self.faces.append((a, a + nv + 1, a + nv + 2, a + 1))

    def build(self):
        if self.both:
            n_front = len(self.verts)
            for f in list(self.faces):
                a, b, c, d = (Vector(self.verts[i]) for i in f)
                back = -(b - a).cross(d - a).normalized() * 0.001
                i0 = len(self.verts)
                for i in (f[0], f[3], f[2], f[1]):
                    self.verts.append(tuple(Vector(self.verts[i]) + back))
                    self.uvs.append(self.uvs[i])
                    self.normals.append(self.normals[i])
                self.faces.append((i0, i0 + 1, i0 + 2, i0 + 3))
            assert len(self.verts) == 2 * n_front
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        uv = me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = self.uvs[me.loops[li].vertex_index]
        me.shade_smooth()
        me.normals_split_custom_set_from_vertices(self.normals)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.mat)
        white_col(o)
        return o


def in_walkway(p, margin=0.0):
    return abs(p.x) < WALK + margin and p.z < WALK_H + 0.05


# =============================================================================================
# The arch

def build():
    k.empty_scene()
    STONES.clear()
    rng = random.Random(909)
    stone = stone_material()

    # --- the piers: four chunky courses each, one or two stones a course --------------------
    courses = {-1: (0.49, 0.47, 0.47, 0.47), 1: (0.47, 0.49, 0.47, 0.47)}
    joints = {}         # side -> the bed joints' heights
    for side in (-1, 1):
        z = -0.04
        x_in, x_out = side * R_IN, side * PIER_OUT
        lo_x, hi_x = min(x_in, x_out), max(x_in, x_out)
        joints[side] = []
        pattern = ["splitx", "one", "splitx", "splity"] if side < 0 else ["one", "splitx", "splity", "splitx"]
        for i, h in enumerate(courses[side]):
            z0, z1 = z, z + h + (0.04 if i == 0 else 0)
            dx, dy = rng.uniform(-0.012, 0.012), rng.uniform(-0.015, 0.015)
            # (the walkway side never moves in: the inner face stays at R_IN or further out)
            a, b = lo_x + (max(0, dx) if side > 0 else dx), hi_x + (dx if side > 0 else min(0, dx))
            y0, y1 = -DEPTH / 2 + dy, DEPTH / 2 + dy
            tilt = (rng.uniform(-0.012, 0.012), rng.uniform(-0.012, 0.012), rng.uniform(-0.02, 0.02))
            if side > 0 and i == len(courses[side]) - 1:
                tilt = (0.01, -0.03, 0.035)      # (the broken side's top course, a little shifted)
            pat = pattern[i]
            if pat == "one":
                parts = [((a, y0, z0), (b, y1, z1))]
            elif pat == "splitx":
                f = rng.uniform(0.38, 0.6)
                xm = a + (b - a) * f
                parts = [((a, y0, z0), (xm, y1, z1)), ((xm, y0, z0), (b, y1, z1))]
            else:
                f = rng.uniform(0.42, 0.58)
                ym = y0 + (y1 - y0) * f
                parts = [((a, y0, z0), (b, ym, z1)), ((a, ym, z0), (b, y1, z1))]
            for lo, hi in parts:
                size, place = rect(lo, hi, tilt)
                block(size, place, rng, stone, bevel=rng.uniform(0.05, 0.07), name="pier")
            z = z0 + (z1 - z0)
            if i < len(courses[side]) - 1:
                joints[side].append(z)

    # --- the ring: nine wedge stones, the keystone a little bigger ---------------------------
    n = 9
    widths = [rng.uniform(0.9, 1.1) for _ in range(n)]
    tot = sum(widths)
    edges = [0.0]
    for w in widths:
        edges.append(edges[-1] + w / tot * math.pi)
    ring_joints = edges[1:-1]
    for i in range(n):
        a0, a1 = edges[i], edges[i + 1]
        key = i == n // 2
        r1 = R_OUT + (0.04 if key else rng.uniform(-0.025, 0.02))
        y_out = 0.015 if key else rng.uniform(-0.015, 0.015)
        slip = -0.012 if i == 1 else 0.0       # (one stone on the broken side slipped a little)
        size, place = voussoir(a0, a1, R_IN, r1, -DEPTH / 2 + 0.01 - y_out, DEPTH / 2 - 0.01 - y_out, slip=slip)
        block(size, place, rng, stone, bevel=rng.uniform(0.045, 0.06), wear=0.035, name="voussoir")

    # --- the intact shoulder (-X): two spandrel stones and the big cap ---------------------
    size, place = spandrel((-PIER_OUT - 0.01, -DEPTH / 2 - 0.01, SPR), (-1.0, DEPTH / 2 + 0.005, 2.40), -1)
    block(size, place, rng, stone, bevel=0.055, name="spandrel")
    size, place = spandrel((-PIER_OUT + 0.01, -DEPTH / 2 + 0.005, 2.40), (-0.6, DEPTH / 2 + 0.01, 2.80), -1, tilt=(0, 0.015, 0))
    block(size, place, rng, stone, bevel=0.06, name="spandrel")
    size, place = capstone((-PIER_OUT + 0.01, -DEPTH / 2 - 0.035, 2.80), (-0.45, DEPTH / 2 + 0.02, 3.08), tilt=(0.01, -0.03, 0.02))
    block(size, place, rng, stone, bevel=0.075, bulge=0.016, wear=0.045, name="cap")

    # --- the broken shoulder (+X): one stump stone, its top tilted and worn ------------------
    size, place = spandrel((1.0, -DEPTH / 2 + 0.03, SPR), (PIER_OUT - 0.03, DEPTH / 2 - 0.05, 2.24), 1, tilt=(0.02, 0.15, 0.03))
    block(size, place, rng, stone, bevel=0.06, wear=0.06, name="stump")

    # --- the broken wall (+X foot): three stepped blocks ------------------------------------
    walls = (
        ((PIER_OUT, -0.36, -0.05), (1.82, 0.12, 0.38), (0.0, 0.03, 0.05)),
        ((PIER_OUT, -0.32, 0.38), (1.70, 0.06, 0.74), (0.02, -0.03, -0.06)),
        ((PIER_OUT, 0.14, -0.05), (1.72, 0.36, 0.30), (-0.03, 0.05, 0.08)),
    )
    for lo, hi, tilt in walls:
        size, place = rect(lo, hi, tilt)
        block(size, place, rng, stone, bevel=0.06, wear=0.045, name="wall")

    # --- loose low stones, outside the passage ----------------------------------------------
    loose = (
        ((-1.12, -0.74), (0.32, 0.26, 0.20), 0.35),
        ((-1.32, -0.68), (0.26, 0.22, 0.15), -0.6),
        ((1.5, -0.66), (0.24, 0.20, 0.14), 0.9),
    )
    for (x, y), (sx, sy, sz), rz in loose:
        c = Vector((x, y, sz * 0.5 - 0.05))
        rot = Euler((rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), rz)).to_matrix()
        block((sx, sy, sz), lambda p, c=c, rot=rot: c + rot @ p, rng, stone, bevel=0.07, bulge=0.02, wear=0.03, name="loose")

    colour_stones()
    bvh = stone_bvh(extra_ground=False)

    # --- moss: strips in the shaded joints, cushions on the capped shoulder ----------------
    moss_img = atlas([moss_cell(1, "strip"), moss_cell(2, "cushion"), moss_cell(3, "thin"), moss_cell(4, "patch")], 512, "ruin_cove_moss_pic", "moss")
    moss_m = cutout_material("ruin_cove_moss", moss_img, 0.95)
    moss = Cards(moss_m, "moss", both_sides=False)
    up = Vector((0, 0, 1))

    def moss_card(centre, n, along, length, width, cell, nu=3, nv=2, lift=0.009):
        n = Vector(n).normalized()
        t = Vector(along)
        t = (t - n * t.dot(n)).normalized()
        b = n.cross(t)
        pts, nrms, miss = [], [], 0
        for i in range(nu + 1):
            row, nrow = [], []
            for j in range(nv + 1):
                p = Vector(centre) + t * (i / nu - 0.5) * length + b * (j / nv - 0.5) * width
                loc, hn, _, _ = bvh.ray_cast(p + n * 0.12, -n, 0.3)
                if loc is None:
                    miss += 1
                    q, hn = p - n * 0.03, n
                else:
                    q = loc + n * lift
                if in_walkway(q, 0.02):
                    return False
                row.append(q)
                nrow.append((n * 0.5 + Vector(hn) * 0.5 + up * 0.35).normalized())
            pts.append(row)
            nrms.append(nrow)
        if miss > (nu + 1) * (nv + 1) // 2:
            return False
        moss.add_grid(pts, nrms, cell)
        return True

    # bed joints on the piers' faces (more on the -X pier and the back, the shaded side)
    for side in (-1, 1):
        x_mid = side * (R_IN + PIER_OUT) / 2
        for z in joints[side] + [SPR]:
            # (on the lower stone's top edge, just under the joint: where moss grows)
            zm = z - 0.025
            faces = (((0, -1, 0), (1, 0, 0), lambda r: (x_mid + r * 0.18, -DEPTH / 2, zm)),
                     ((0, 1, 0), (1, 0, 0), lambda r: (x_mid + r * 0.18, DEPTH / 2, zm)),
                     ((side, 0, 0), (0, 1, 0), lambda r: (side * PIER_OUT, r * 0.2, zm)))
            for n, along, at in faces:
                p = (0.72 if side < 0 else 0.45) * (1.3 if n[1] > 0 else 1.0)
                if rng.random() < p:
                    cell = rng.choice(((0, 0), (0, 0), (0, 1)))
                    moss_card(at(rng.uniform(-1, 1)), n, along, rng.uniform(0.26, 0.42), rng.uniform(0.13, 0.18), cell, lift=0.012)
    # radial joints of the ring, front and back
    for a in ring_joints:
        for fy in (-1, 1):
            chance = (0.8 if a > math.pi * 0.45 else 0.45) * (1.2 if fy > 0 else 1.0)
            if rng.random() < chance:
                rm = (R_IN + R_OUT) / 2 + rng.uniform(-0.05, 0.05)
                centre = Vector((rm * math.cos(a), fy * DEPTH / 2, SPR + rm * math.sin(a)))
                along = Vector((math.cos(a), 0, math.sin(a)))
                moss_card(centre, (0, fy, 0), along, rng.uniform(0.24, 0.34), rng.uniform(0.11, 0.15), (0, 1), lift=0.012)
    # cushions on the cap and the ring beside it
    def cushion(at, n, along, s, ratio=0.8):
        # (two layers, the upper one smaller and lifted: a fuller, fuzzier cushion)
        if moss_card(at, n, along, s, s * ratio, (1, 0), nu=3, nv=3, lift=0.01):
            moss_card(Vector(at) + Vector(n) * 0.02, n, Vector(along) + Vector((0.3, -0.3, 0)), s * 0.68, s * ratio * 0.68, (1, 1), nu=2, nv=2, lift=0.028)

    for x, y, s in ((-1.3, -0.16, 0.38), (-0.95, 0.16, 0.36), (-0.66, -0.2, 0.28), (-1.2, 0.26, 0.28)):
        cushion((x, y, 3.14), (0, 0, 1), (1, rng.uniform(-0.4, 0.4), 0), s)
    for a in (math.pi * 0.56, math.pi * 0.66, math.pi * 0.44):
        r = R_OUT + 0.06
        centre = Vector((r * math.cos(a), rng.uniform(-0.15, 0.15), SPR + r * math.sin(a)))
        moss_card(centre, (math.cos(a), 0, math.sin(a)), (0, 1, 0), 0.24, 0.17, (1, 1), nu=3, nv=2)
    # the broken side: a little on the stump and the wall's steps
    for x, y, z, s in ((1.3, 0.0, 2.36, 0.26), (1.61, -0.13, 0.82, 0.2), (1.74, -0.12, 0.46, 0.14), (1.61, 0.25, 0.38, 0.16)):
        cushion((x, y, z), (0, 0, 1), (1, 0.3, 0), s)
    # along the foot
    for side in (-1, 1):
        for fy in (-1, 1):
            if rng.random() < (0.8 if side < 0 else 0.5):
                x = side * rng.uniform(R_IN + 0.12, PIER_OUT - 0.12)
                moss_card((x, fy * DEPTH / 2, 0.06), (0, fy, 0), (1, 0, 0), rng.uniform(0.28, 0.4), 0.11, (0, 0))
    print(f"SUNRISE-MODEL moss cards: {len(moss.faces) // 6}")
    moss.build()

    # --- ivy: climbing the -X pier and draping over its shoulder ----------------------------
    ivy_img = atlas([ivy_clump(21, 0.0), ivy_clump(22, 0.32), ivy_trail(23), ivy_small(24)], 1024, "ruin_cove_ivy_pic", "ivy")
    ivy_m = cutout_material("ruin_cove_ivy", ivy_img, 0.82)
    ivy = Cards(ivy_m, "ivy")

    # every stone triangle, for sampling points on the surface
    tris = []
    for o, _ in STONES:
        me = o.data
        me.calc_loop_triangles()
        for lt in me.loop_triangles:
            a, b, c = (me.vertices[i].co.copy() for i in lt.vertices)
            area = lt.area
            if area > 1e-6:
                tris.append((a, b, c, lt.normal.copy(), area))
    cum = np.cumsum([t[4] for t in tris])

    def sample():
        i = int(np.searchsorted(cum, rng.random() * cum[-1]))
        a, b, c, nrm, _ = tris[min(i, len(tris) - 1)]
        r1, r2 = rng.random(), rng.random()
        if r1 + r2 > 1:
            r1, r2 = 1 - r1, 1 - r2
        return a + (b - a) * r1 + (c - a) * r2, nrm

    PIER_C = -(R_IN + PIER_OUT) / 2

    def ivy_density(p, n):
        if n.z < -0.35 or p.z < 0.02 or abs(p.y) > DEPTH / 2 + 0.06:
            return 0.0
        if n.z > 0.5:
            return 0.0           # (lying flat on a top it reads as a thin streak: moss there)
        clump = smooth((noise.noise(p * 2.0 + Vector((5, 2, 1))) + 0.05) / 0.45)
        if p.z < SPR + 0.05 and p.x < -R_IN + 0.02:
            # the pier: all over its outer face, most of its front and back, a little inside
            if n.x < -0.6:
                d = 0.8
            elif abs(n.y) > 0.6:
                d = 0.05 + 0.85 * smooth((-p.x - R_IN - 0.15) / (PIER_OUT - R_IN - 0.15))
                d *= 1.0 if n.y < 0 else 0.4
            elif n.x > 0.6:
                d = 0.3 if abs(p.y) > 0.12 else 0.12
            else:
                d = 0.7
            d *= 0.55 + 0.45 * smooth(p.z / 0.6)
        elif p.z >= SPR - 0.05:
            # the shoulder and the ring towards the crown
            if p.x < -0.55:
                d = 0.85
            else:
                d = smooth((0.1 - p.x) / 0.7) * 0.8
            if n.y > 0.5:
                d *= 0.45
            if n.z > 0.5 and p.x > -0.3:
                d *= 0.6
            if n.x > 0.5 and p.z < 2.6:
                d = 0.0          # (the ring's underside: kept clear)
        else:
            d = 0.0
        return d * (0.08 + 0.92 * clump)

    def soft_normal(n):
        def f(q):
            if q.z < SPR:
                radial = Vector((q.x - PIER_C, q.y * 1.3, 0))
            else:
                radial = Vector((q.x, q.y * 1.3, q.z - SPR))
            if radial.length < 1e-4:
                radial = n.copy()
            return (n * 0.5 + radial.normalized() * 0.5 + up * 0.32).normalized()

        return f

    placed = 0
    tries = 0
    while placed < 125 and tries < 20000:
        tries += 1
        p, n = sample()
        if rng.random() > ivy_density(p, n):
            continue
        # (not inside a joint or under another stone)
        if bvh.ray_cast(p + n * 0.004, n, 0.2)[0] is not None:
            continue
        off = rng.uniform(0.012, 0.035)
        centre = p + n * off
        # (turned a little towards the front or back, the way the arch is seen: no card edge-on)
        # (lying close to the stone, only a little turned: never edge-on from a three-quarter view)
        toward = Vector((0, 1 if p.y > 0 else -1, 0)) * (0.15 if abs(n.y) < 0.5 else 0.0)
        facing = (n + toward + Vector((rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), rng.uniform(0.0, 0.15)))).normalized()
        upv = Vector((rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), 1.0))
        size = rng.uniform(0.38, 0.54)
        under = n.z < -0.2 or (n.y > 0.5 and p.z < 1.2)
        cell = (1, 0) if (under and rng.random() < 0.75) or rng.random() < 0.15 else rng.choice(((0, 0), (0, 0), (0, 0), (1, 1), (1, 1)))
        ok = False
        for _ in range(4):
            cs = Cards.corners(centre, facing, upv, size, size)
            # (kept inside the stone's outline: no card hanging past a corner, edge-on from the side)
            over_x = min(q.x for q in cs) - (-PIER_OUT - 0.04)
            over_y = max(abs(q.y) for q in cs) - (DEPTH / 2 + 0.06)
            if over_x < 0:
                centre = centre + Vector((-over_x, 0, 0))
            if over_y > 0:
                centre = centre - Vector((0, over_y if centre.y > 0 else -over_y, 0))
            cs = Cards.corners(centre, facing, upv, size, size)
            if not any(in_walkway(q, 0.02) or q.z < 0.0 for q in cs):
                ok = True
                break
            size *= 0.8
        if not ok or size < 0.18:
            continue
        ivy.add(centre, facing, upv, size, size, cell, soft_normal(n))
        placed += 1

    # trails hanging over the shoulder's edges: front, back and the outer face
    trails = [(-1.38, -1), (-1.0, -1), (-0.6, -1), (-1.15, 1)]
    for x, fy in trails:
        top_z = 3.03 if x < -0.5 else ext_z(x) - 0.02
        top = Vector((x + rng.uniform(-0.04, 0.04), fy * (DEPTH / 2 + 0.05), top_z))
        hang = rng.uniform(0.5, 0.85)
        if abs(top.x) < WALK + 0.2:
            hang = min(hang, top.z - (WALK_H + 0.08))
        if hang < 0.25:
            continue
        facing = Vector((rng.uniform(-0.08, 0.08), fy, rng.uniform(0.0, 0.08))).normalized()
        nrm = Vector((0, fy, 0))
        ivy.add(top, facing, Vector((rng.uniform(-0.15, 0.15), 0, -1)), rng.uniform(0.3, 0.38), hang, (0, 1), soft_normal(nrm), base=0.0)
    # leaves spilling over the cap's front and back edges (tipped forward, so seen, not edge-on)
    for x, fy in ((-1.3, -1), (-0.85, -1), (-1.05, 1)):
        at = Vector((x, fy * (DEPTH / 2 + 0.06), 2.93))
        ivy.add(at, Vector((0, fy, 0.55)), Vector((rng.uniform(-0.3, 0.3), 0, 1)), 0.44, 0.44, rng.choice(((0, 0), (1, 1))), soft_normal(Vector((0, fy, 0.5))))
    print(f"SUNRISE-MODEL cards: ivy {len(ivy.faces)}, moss {len(moss.faces)} quads")
    ivy.build()

    # --- the checks: the walkway clear, the opening's real size -----------------------------
    bad = 0
    min_half = 9.0
    min_top = 9.0
    for o in bpy.context.scene.objects:
        if o.type != "MESH":
            continue
        for v in o.data.vertices:
            p = v.co
            if abs(p.x) < WALK and -0.01 < p.z < WALK_H:
                bad += 1
            if p.z < WALK_H and p.z > 0.02 and abs(p.y) < 0.4:
                min_half = min(min_half, abs(p.x))
            if abs(p.x) < WALK:
                min_top = min(min_top, p.z)
    print(f"SUNRISE-MODEL check: walkway (|x|<{WALK}, z<{WALK_H}) intrusions={bad}; clear width below {WALK_H} m = {2 * min_half:.3f} m; "
          f"clear height over |x|<{WALK} = {min_top:.3f} m; crown (inside) = {SPR + R_IN:.2f} m")

    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("ruin_arch_cove", opts, budget=6000, smooth_angle=60, keep_origin=True)
    extra_views(
        "ruin_arch_cove",
        [
            ("front", (0.0, -6.5, 1.5), (0, 0, 1.45), 40),
            ("lookout", (-1.55, -2.9, 1.35), (0.35, 0.6, 1.75), 24, 215),
            ("above", (2.6, -7.2, 6.4), (0, 0, 1.0), 40, 215),
            ("game", (5.0, -11.0, 7.5), (0, 0, 1.2), 40),
            ("back", (1.5, 6.5, 1.8), (0, 0, 1.4), 40, 35),
            ("ivy", (-2.6, -2.1, 2.0), (-1.0, 0, 1.7), 40, 215),
            ("broken", (3.0, -2.6, 1.6), (1.0, 0, 1.2), 40, 215),
        ],
        figure_at=(0.0, 0.55),
    )


# =============================================================================================
# Extra preview pictures, in a warm low morning sun like 09B, with a 1.7 m person-sized box

def extra_views(name, views, figure_at=None):
    if not PREVIEWS:
        return
    s = bpy.context.scene
    sun = bpy.data.objects.get("sun")
    if sun:
        sun.data.energy = 3.4
        sun.data.color = (1.0, 0.9, 0.76)
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#E8D9C6")
    bg.inputs["Strength"].default_value = 0.85
    gm = bpy.data.materials.get("_preview_ground")
    if gm:
        next(n for n in gm.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = k.colour("#93AA55")
    if figure_at is not None:
        clay = k.material("_figure", "#D9C2B0", "cloth")
        x, y = figure_at
        k.box((0.45, 0.28, 1.7), clay, at=(x, y, 0.85), bevel=0.05)
    cam = s.camera
    for view in views:
        tag, loc, target, lens = view[:4]
        if sun:
            sun.rotation_euler = (math.radians(52), 0, math.radians(view[4] if len(view) > 4 else 35))
        cam.data.lens = lens
        cam.location = loc
        cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(PREVIEWS, f"{name}-{tag}.png")
        bpy.ops.render.render(write_still=True)
        print(f"SUNRISE-MODEL preview {s.render.filepath}")


build()
