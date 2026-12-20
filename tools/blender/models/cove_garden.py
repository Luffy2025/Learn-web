"""Lantern Cove's front garden (section 05: docs/design/lantern-cove/section-05/brief.md, its pictures
05A-garden.png and 05B-terrace.png). A Model Script: see docs/BLENDER.md. Makes:

  garden_stone_seat     a curved seat of warm buff dressed-stone blocks round the courtyard's west side:
                        a 0.45 m seat ledge (two courses of facing blocks under thick seat slabs), a 0.9 m
                        back wall of stacked blocks in courses with offset joints, chunky end stones, two
                        plump linen cushions leaning on the back and a pink-and-cream plaid throw with a
                        fringe draped over the seat's front edge (about 4.4 m across)

Each block is its own irregular stone: a box whose corners are nudged (a sloped top, a slight taper),
its edges worn round, then wobbled a little; painted buff stone (soft patches, specks) seen from the
side each face looks to most, every block a different part of the picture. A dark mortar core behind
the blocks makes the joints read as joints. The cushions are pillows (two puffed sheets meeting at a
seam), the throw a draped sheet with folds and a fringe; both from one painted cloth picture (linen on
the left half, the plaid on the right).

Put by name only (registry "tray": false). (The garden keeps the existing fountain, kit.fountain.)

Build them:  tools\\blender\\make-model.ps1 cove_garden
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()

C = (0.0, 2.5)      # (the point the seat's curve hugs: 2.5 m in front of its back)
SPAN = 0.9          # (radians either side of the middle)


def lin(h, light=1.0):
    """A picture's colour: the hex as it is (pictures are stored as sRGB, so no conversion)."""
    return tuple(min(1.0, int(h[i:i + 2], 16) / 255 * light) for i in (1, 3, 5))


def at(r, phi, z):
    return Vector((C[0] + r * math.sin(phi), C[1] - r * math.cos(phi), z))


# --- the pictures ----------------------------------------------------------------------

def soft_blobs(img, rng, n, rmin, rmax, colours, strength, stretch=1.6, x0=0, x1=None):
    """Soft round patches of paint (a gaussian fall-off, no hard edge), wrapping round the picture's
    edges so it tiles; only inside columns x0..x1."""
    S = img.shape[0]
    x1 = x1 or img.shape[1]
    W = x1 - x0
    yy, xx = np.mgrid[0:S, 0:W].astype(np.float32)
    for _ in range(n):
        cx, cy = rng.uniform(0, W), rng.uniform(0, S)
        rx = rng.uniform(rmin, rmax)
        ry = rx / rng.uniform(1.0, stretch)
        a = rng.uniform(-0.5, 0.5)
        dx = np.mod(xx - cx + W / 2, W) - W / 2
        dy = np.mod(yy - cy + S / 2, S) - S / 2
        u = (dx * math.cos(a) + dy * math.sin(a)) / rx
        v = (-dx * math.sin(a) + dy * math.cos(a)) / ry
        w = (np.exp(-(u * u + v * v) * 2.0) * strength * rng.uniform(0.5, 1.0))[..., None]
        col = np.array(colours[rng.randrange(len(colours))], np.float32)
        img[:, x0:x1, :3] = img[:, x0:x1, :3] * (1 - w) + col * w


def paint_stone(name, seed, size=512):
    """Warm buff sandstone that repeats both ways: soft patches of cream, honey and a little grey,
    small brush dabs, fine pits and specks. No cracks drawn: the joints carry the drawing."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    base, light, cream, honey, grey, dark = (np.array(lin(x)) for x in ("#D2B587", "#E6D2AA", "#DDC499", "#C9A06C", "#BCAA8A", "#AF9268"))
    c.fill(tuple(base))
    soft_blobs(c.img, rng, 26, 60, 150, (light, cream, honey, grey, dark), 0.7)
    soft_blobs(c.img, rng, 60, 14, 40, (light, cream, honey, dark), 0.45, stretch=2.6)
    soft_blobs(c.img, rng, 90, 4, 10, (light, dark, honey), 0.5, stretch=1.8)
    for _ in range(90):  # (pits and specks)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = tuple(base + ((dark if rng.random() < 0.6 else light) - base) * rng.uniform(0.3, 0.55))
        c.disc(x, y, rng.uniform(0.8, 2.0), col, soft=1.2)
    c.img[..., 3] = 1.0
    return c.image(name)


def paint_cloth(name, size=512):
    """One picture for the soft things. Left half: cream linen (a fine weave, soft patches, a darker
    seam line round its edge). Right half, lower: the throw's plaid (cream, broad dusty-pink bands,
    thin rose lines, darker where they cross). Right half, top strip: the fringe's cream."""
    rng = random.Random(5)
    c = k.Canvas(size)
    S = size
    H = S // 2
    img = c.img
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)

    # linen
    linen, linen_dk, linen_lt = (np.array(lin(x)) for x in ("#DDC8A2", "#C2A97F", "#EBDDC0"))
    img[:, :H, :3] = linen
    soft_blobs(img, rng, 30, 30, 80, (linen_lt, linen_dk), 0.45, x1=H)
    weave = (0.5 + 0.5 * np.sin(xx[:, :H] * 1.9)) * 0.5 + (0.5 + 0.5 * np.sin(yy[:, :H] * 2.1)) * 0.5
    img[:, :H, :3] *= (0.93 + 0.07 * weave)[..., None]
    edge = np.minimum(np.minimum(xx[:, :H], H - 1 - xx[:, :H]), np.minimum(yy[:, :H], S - 1 - yy[:, :H]))
    seam = np.clip(1 - edge / 7.0, 0, 1) ** 1.5
    img[:, :H, :3] *= (1 - 0.22 * seam)[..., None]

    # plaid
    cream, pink, rose = (np.array(lin(x)) for x in ("#EFE1CA", "#DE9C8C", "#BE6259"))
    px, py = xx[:, H:] - H, yy[:, H:]

    def bands(t, period):
        p = np.mod(t, period) / period
        broad = np.clip(1 - np.abs(p - 0.3) / 0.15, 0, 1) ** 0.5
        thin = np.clip(1 - np.abs(p - 0.72) / 0.018, 0, 1) + np.clip(1 - np.abs(p - 0.78) / 0.018, 0, 1)
        return broad, np.clip(thin, 0, 1)

    bx, tx = bands(px, 128.0)
    by, ty = bands(py, 128.0)
    col = np.broadcast_to(cream, px.shape + (3,)).copy()
    for b in (bx, by):
        col = col * (1 - 0.8 * b[..., None]) + pink * (0.8 * b[..., None])
    both = (bx * by)[..., None]
    col = col * (1 - 0.18 * both)
    for t in (tx, ty):
        col = col * (1 - 0.85 * t[..., None]) + rose * (0.85 * t[..., None])
    wv = 0.5 + 0.5 * np.sin(px * 2.3) * np.sin(py * 2.3)
    col *= (0.95 + 0.05 * wv)[..., None]
    img[:, H:, :3] = col
    img[int(S * 0.9):, H:, :3] = cream * 0.97  # (the fringe)
    img[..., 3] = 1.0
    return c.image(name)


# --- shapes ----------------------------------------------------------------------------

def finish_mesh(bm, mat, name):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def block(rng, r, phi, z0, L, D, H, mat, bevel=0.05, segments=2, top_flat=False, wobble=0.01, show=("front", "top")):
    """One dressed stone: length L along the curve, depth D (front towards the middle), height H,
    standing on z0, its middle at radius r. Corners nudged (a sloped top, a slight taper), the edges
    worn round (not the foot's: it sits on the stone below, hidden), its big faces kept flat with a
    slight swell, then wobbled a little. back: its back face is seen too (the wall's)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    tilt = rng.uniform(-0.018, 0.018) * (0.3 if top_flat else 1.0)
    for v in bm.verts:
        x, y, z = v.co
        nx = x * L + rng.uniform(-0.02, 0.02) * L
        ny = y * D + rng.uniform(-0.012, 0.012)
        if z > 0:
            nz = H / 2 + (rng.uniform(-0.004, 0.004) if top_flat else rng.uniform(-0.018, 0.012) * min(1.0, H / 0.2)) + tilt * x * 2
            nx *= rng.uniform(0.97, 1.0)
            ny *= rng.uniform(0.96, 1.0)
        else:
            nz = -H / 2
        nx *= (r - ny) / r  # (cut to the curve: a little longer at the back than at the front)
        v.co = Vector((nx, ny, nz))
    bw = min(bevel, H * 0.32, D * 0.3, L * 0.25)
    foot = -H / 2 + 1e-4
    edges = [e for e in bm.edges if not all(v.co.z < foot for v in e.verts)]
    bmesh.ops.bevel(bm, geom=edges, offset=bw, offset_type="OFFSET",
                    segments=segments, profile=0.6, affect="EDGES", clamp_overlap=True)
    # (the foot can't be seen: away with it)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.99], context="FACES_ONLY")
    # (the big faces: a ring just inside their edge keeps them flat, swelled a touch)
    bm.normal_update()
    big = []
    for want in [{"front": (0, 1, 0), "top": (0, 0, 1), "back": (0, -1, 0)}[w] for w in show]:
        f = max(bm.faces, key=lambda f: f.normal.dot(Vector(want)) * 10 + f.calc_area())
        if f.normal.dot(Vector(want)) > 0.9:
            big.append(f)
    if big:
        bmesh.ops.inset_individual(bm, faces=big, thickness=bw * 0.9, depth=0.004)
    seed = rng.uniform(0, 100)
    for v in bm.verts:
        if v.co.z < foot:
            continue  # (its foot stays flat on what it sits on)
        n = noise.noise_vector(Vector((v.co.x * 3.0 + seed, v.co.y * 3.0, v.co.z * 3.0)))
        w = wobble * (0.3 if top_flat else 1.0)
        v.co += Vector((n.x * w, n.y * w, n.z * w * (0.25 if top_flat else 0.5)))
    o = finish_mesh(bm, mat, "stone")
    o.location = at(r, phi, z0 + H / 2)
    o.rotation_euler = (0, 0, phi + rng.uniform(-0.02, 0.02))
    o["uv_shift"] = (rng.random(), rng.random())
    return o


def course(rng, r, D, z0, H, lengths, mat, phase=0.0, gap=0.022, span=SPAN, ends=None, **kw):
    """A course of blocks along the curve at radius r, lengths picked from `lengths`; `phase`
    (0 to 1) starts it with a part block so the joints are offset from the course below.
    ends: (L, D, r) of a bigger end stone at each end (the seat's corners)."""
    arc = 2 * span * r
    s = 0.0
    out = []
    first = True
    end_len = ends[0] if ends else 0.0
    s = end_len + gap if ends else 0.0
    stop = arc - (end_len + gap if ends else 0.0)
    while s < stop - 1e-3:
        L = rng.uniform(*lengths)
        if first and phase:
            L = max(0.18, L * phase)
        first = False
        if stop - (s + L) < lengths[0] * 0.6:
            L = stop - s
        phi = -span + (s + L / 2) / r
        out.append(block(rng, r + rng.uniform(-0.008, 0.008), phi, z0, L - gap, D, H + rng.uniform(-0.012, 0.008), mat, **kw))
        s += L + gap
    if ends:
        eL, eD, er = ends
        for sgn in (-1, 1):
            phi = sgn * (span - eL / 2 / r)
            out.append(block(rng, er, phi, z0, eL, eD, H, mat, **kw))
    return out


def core(mat, profile, n=8, span=SPAN):
    """The dark mortar behind the blocks: a profile (radius, height) swept along the curve."""
    bm = bmesh.new()
    rings = []
    for i in range(n + 1):
        phi = -span + 0.02 + (2 * span - 0.04) * i / n
        rings.append([bm.verts.new(at(r, phi, z)) for r, z in profile])
    m = len(profile)
    for i in range(n):
        for j in range(m):
            j2 = (j + 1) % m
            bm.faces.new((rings[i][j], rings[i][j2], rings[i + 1][j2], rings[i + 1][j]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish_mesh(bm, mat, "core")


def cushion(rng, r, phi, mat, W=0.46, T=0.27, lean=0.42, turn=0.0, roll=0.0, squash=1.0, n=7):
    """A plump square cushion: two puffed sheets meeting at a pinched seam, corners a little
    pointed and drooping, leaning back on the wall."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    grid = {}
    for side in (1, -1):
        for i in range(n + 1):
            for j in range(n + 1):
                u, v = -1 + 2 * i / n, -1 + 2 * j / n
                if side == -1 and (i in (0, n) or j in (0, n)):
                    grid[(side, i, j)] = grid[(1, i, j)]
                    continue
                # (the edges pull in between the corners, as a stuffed cushion does)
                pinch = 1 - 0.16 * (1 - u * u) * (abs(v) ** 4)
                pinch_v = 1 - 0.16 * (1 - v * v) * (abs(u) ** 4)
                x = u * W / 2 * pinch_v
                z = v * W / 2 * pinch
                # (a domed puff, fullest in the middle, easing to the seam: a stuffed cushion, not a slab)
                puff = (math.cos(u * math.pi / 2) * math.cos(v * math.pi / 2)) ** 0.42
                y = side * T / 2 * puff * squash
                sag = -0.025 * (1 - v) * 0.5 * (u * u)  # (the lower corners droop a little)
                grid[(side, i, j)] = bm.verts.new((x, y, z + sag))
    for side in (1, -1):
        for i in range(n):
            for j in range(n):
                q = [grid[(side, i, j)], grid[(side, i + 1, j)], grid[(side, i + 1, j + 1)], grid[(side, i, j + 1)]]
                if side == 1:
                    q.reverse()
                bm.faces.new(q)
    # picture: x, z mapped over the linen half (its darker edge falls on the seam)
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv].uv = (0.01 + 0.48 * (co.x / W + 0.5), 0.02 + 0.96 * (co.z / W + 0.5))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    seed = rng.uniform(0, 50)
    for v in bm.verts:
        nv = noise.noise_vector(Vector((v.co.x * 4 + seed, v.co.y * 4, v.co.z * 4)))
        v.co += nv * 0.006
    o = finish_mesh(bm, mat, "cushion")
    # (stand it on the seat, tipped back against the wall)
    half = W / 2 * (1.0 - (1 - squash) * 0.8)
    base = at(r, phi, 0.45 + math.cos(lean) * half + 0.02)
    o.location = base
    o.rotation_euler = (lean, roll, phi + turn)
    o.scale = (1.0 + (1 - squash) * 0.6, 1.0, 1.0 - (1 - squash) * 0.8)
    return o


def throw(rng, phi_c, mat, width=0.56, n_w=14):
    """The plaid throw: lying on the seat from near the back, over the front edge in a soft roll,
    hanging nearly to the ground, folds growing as it falls; a fringe along its foot."""
    # (the path from its top end to its foot, in (radius, height))
    path = [(2.34, 0.468), (2.22, 0.47), (2.1, 0.472), (1.99, 0.474), (1.93, 0.47), (1.89, 0.455), (1.865, 0.425),
            (1.855, 0.38), (1.85, 0.32), (1.845, 0.26), (1.838, 0.2), (1.83, 0.14)]
    dist = [0.0]
    for a, b in zip(path, path[1:]):
        dist.append(dist[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    total = dist[-1]
    t_axis = Vector((math.cos(phi_c), math.sin(phi_c), 0))
    in_axis = Vector((-math.sin(phi_c), math.cos(phi_c), 0))  # (towards the middle: the seat's front)
    centre = at(0, phi_c, 0)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rows = []
    for k_, (r, z) in enumerate(path):
        hang = max(0.0, (0.45 - z) / 0.32)  # (0 on the seat, 1 at its foot)
        row = []
        for i in range(n_w + 1):
            w = -width / 2 + width * i / n_w
            d = dist[k_]
            # (soft folds, running a little on the slant, deeper as it falls)
            fold = math.sin(w / width * math.pi * 3.4 + d * 4.0 + 0.7) * 0.7 + math.sin(w / width * math.pi * 6.5 - d * 6.0 + 2.1) * 0.3
            edge = (abs(w) / (width / 2)) ** 3
            out = fold * (0.004 + 0.075 * hang) - 0.05 * hang * edge  # (its sides swing back towards the seat)
            p = centre - in_axis * r + t_axis * w * (1 + 0.05 * hang)
            p += in_axis * out
            # (on the seat: lying in loose ripples, a ridge up where it bunches before the edge)
            lying = 0.0 if hang > 0 else (0.008 + 0.008 * fold + 0.018 * math.exp(-((r - 2.0) / 0.06) ** 2) * (1 - edge))
            p.z = z + lying - 0.045 * hang * hang * (w / width + 0.5)  # (one corner hangs lower)
            # (the hanging foot swings slightly to one side)
            p += t_axis * 0.03 * hang * hang
            row.append(bm.verts.new(p))
        rows.append(row)
    for j in range(len(path) - 1):
        for i in range(n_w):
            f = bm.faces.new((rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]))
            for loop, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                loop[uv].uv = (0.5 + 0.49 * a / n_w, 0.02 + 0.86 * dist[b] / total)
    # (the fringe: little twisted tassels under its foot)
    foot = rows[-1]
    for i in range(19):
        t = 0.02 + 0.96 * i / 18
        a = foot[0].co.lerp(foot[-1].co, t)
        # (follow the folded foot)
        j = min(n_w - 1, int(t * n_w))
        a = foot[j].co.lerp(foot[j + 1].co, t * n_w - j)
        L = rng.uniform(0.055, 0.075)
        sway = t_axis * rng.uniform(-0.012, 0.012) + in_axis * rng.uniform(0.0, 0.012)
        b = a + Vector((0, 0, -L)) + sway
        wv = t_axis * 0.01
        q = [bm.verts.new(a - wv), bm.verts.new(a + wv), bm.verts.new(b + wv * 0.4), bm.verts.new(b - wv * 0.4)]
        f = bm.faces.new(q)
        for loop, (uu, vv) in zip(f.loops, ((0.6, 0.93), (0.62, 0.93), (0.62, 0.98), (0.6, 0.98))):
            loop[uv].uv = (uu + 0.3 * t, vv)
    return finish_mesh(bm, mat, "throw")


def box_uv(o, tile, shift):
    """Each face shows the stone picture from the side it faces most, in the stone's own frame
    (so a turned block's grain runs along it), from its own part of the picture."""
    me = o.data
    uvl = me.uv_layers.new(name="UVMap")
    for f in me.polygons:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            u, v = [(p.y, p.z), (p.x, p.z), (p.x, p.y)][ax]
            uvl.data[li].uv = (u / tile + shift[0], v / tile + shift[1])


def top_light(o):
    """Light from above, as a painting has it: each stone a touch darker low down and on faces
    looking down, its top as painted (a vertex colour the stone material multiplies by)."""
    me = o.data
    attr = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    zs = [v.co.z for v in me.vertices]
    lo, hi = min(zs), max(zs)
    for f in me.polygons:
        face = 0.9 + 0.1 * f.normal.z  # (up: 1, sides: 0.9, down: 0.8)
        for li in f.loop_indices:
            t = (me.vertices[me.loops[li].vertex_index].co.z - lo) / max(hi - lo, 1e-6)
            g = min(1.0, (0.84 + 0.16 * t ** 0.7) * face + 0.02)
            attr.data[li].color = (g, g, g, 1.0)


def plain_colour(o):
    """The same colour layer on the other parts (white: unchanged), so joining keeps it whole."""
    attr = o.data.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    for d in attr.data:
        d.color = (1.0, 1.0, 1.0, 1.0)


def use_colour_layer(m):
    """The stone material multiplies its picture by the colour layer."""
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1.0
    nt.links.new(tex.outputs["Color"], mix.inputs[6])
    nt.links.new(vc.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])


# --- the seat --------------------------------------------------------------------------

def stone_seat(name, seed):
    """The seat's front faces +Y (the courtyard); it curves round a point 2.5 m in front of it."""
    k.empty_scene()
    rng = random.Random(seed)
    stone = k.picture_material("stone", paint_stone("stone_seat_stone", seed), cutout=False, rough=0.92, two_sided=False)
    mortar = k.material("stone_mortar", "#8E7A5C", "stone", rough=1.0)
    cloth = k.picture_material("cloth", paint_cloth("stone_seat_cloth"), cutout=False, rough=0.95, two_sided=True)

    stones = []
    # the seat ledge: two courses of facing blocks, thick seat slabs on top (0.45 m), big end stones
    R_FACE, D_FACE = 2.07, 0.26
    stones += course(rng, R_FACE, D_FACE, 0.0, 0.19, (0.42, 0.68), stone, phase=0.0, ends=(0.42, 0.62, 2.21), bevel=0.04, show=("front",))
    stones += course(rng, R_FACE, D_FACE, 0.19, 0.17, (0.4, 0.66), stone, phase=0.55, ends=(0.42, 0.62, 2.21), bevel=0.04, show=("front",))
    stones += course(rng, 2.2, 0.62, 0.36, 0.09, (0.62, 0.86), stone, phase=0.0, gap=0.018, top_flat=True, bevel=0.035, ends=(0.44, 0.64, 2.21), show=("top",))
    # the back wall: courses of blocks, offset joints; the top course bigger and rounder
    R_WALL, D_WALL = 2.68, 0.34
    stones += course(rng, R_WALL, D_WALL, 0.0, 0.24, (0.7, 1.0), stone, phase=0.0, segments=1, bevel=0.04, show=())
    stones += course(rng, R_WALL, D_WALL, 0.24, 0.22, (0.7, 1.0), stone, phase=0.5, segments=1, bevel=0.04, show=())
    stones += course(rng, R_WALL, D_WALL, 0.46, 0.15, (0.36, 0.6), stone, phase=0.3, bevel=0.04, show=("front",))
    stones += course(rng, R_WALL, D_WALL, 0.61, 0.14, (0.34, 0.58), stone, phase=0.7, bevel=0.04, show=("front",))
    stones += course(rng, R_WALL + 0.01, D_WALL + 0.04, 0.75, 0.17, (0.5, 0.72), stone, phase=0.45, bevel=0.06, wobble=0.014, show=("front", "top"))
    for o in stones:
        box_uv(o, 0.85, o["uv_shift"])
        del o["uv_shift"]
        top_light(o)
    # the mortar behind them (an L: under the seat, inside the wall)
    core(mortar, [(2.0, 0.0), (2.0, 0.42), (2.6, 0.42), (2.6, 0.88), (2.78, 0.88), (2.78, 0.0)])

    # two cushions leaning on the back, the throw over the front edge between them
    cushion(rng, 2.33, 0.34, cloth, lean=0.38, turn=-0.1, roll=0.1)
    cushion(rng, 2.33, -0.36, cloth, lean=0.26, turn=0.1, roll=-0.07, squash=0.88)
    throw(rng, 0.1, cloth)
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and "Col" not in o.data.color_attributes:
            plain_colour(o)
    use_colour_layer(stone)

    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=5000, smooth_angle=50)
    shots(name)


def shots(name):
    """Extra pictures from the front (only when SEAT_SHOTS names a folder): the preview camera looks
    at the back."""
    folder = os.environ.get("SEAT_SHOTS")
    if not folder:
        return
    s = bpy.context.scene
    sun = bpy.data.objects["sun"]
    sun.data.energy = 3.5
    sun.data.color = (1.0, 0.93, 0.82)
    sun.rotation_euler = (math.radians(50), 0, math.radians(200))
    bg = s.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#BFD9EA")
    bg.inputs["Strength"].default_value = 0.9
    cam = s.camera
    o = bpy.data.objects[name]
    lo = min((o.matrix_world @ v.co).y for v in o.data.vertices)
    for tag, eye, look, lens in (
        ("front", (1.3, 3.7, 1.55), (0.0, -0.1, 0.4), 32),
        ("close", (0.5, 1.5, 1.0), (0.35, -0.35, 0.5), 30),
        ("side", (-3.6, 1.2, 1.3), (0.0, 0.0, 0.4), 35),
        ("top", (0.0, 0.3, 6.0), (0.0, 0.0, 0.0), 35),
    ):
        cam.data.lens = lens
        cam.location = Vector(eye)
        cam.rotation_euler = (Vector(look) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = os.path.join(folder, f"{name}-{tag}.png")
        bpy.ops.render.render(write_still=True)
    print("SUNRISE-MODEL shots in", folder, "lowest y", lo)


stone_seat("garden_stone_seat", seed=97)
